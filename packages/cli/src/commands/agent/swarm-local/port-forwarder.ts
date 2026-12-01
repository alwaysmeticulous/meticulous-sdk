import { connect as netConnect, type Socket } from "node:net";
import type {
  AppChannel,
  AppCloseMessage,
  AppMessage,
} from "@alwaysmeticulous/agent-swarm-relay-protocol";
import {
  decideForwardTarget,
  type ForwardAddress,
  type ForwardAllowlist,
  type HostLookup,
} from "./forward-allowlist";

/** What the forwarder needs from the relay connection. */
export interface StreamSender {
  send: (channel: AppChannel, message: AppMessage) => void;
  sendData: (channel: AppChannel, data: Uint8Array) => void;
  /** Bytes queued for the relay but not yet sent. */
  readonly bufferedAmount: number;
}

const DEFAULT_MAX_CONCURRENT_STREAMS = 64;

/** Keeps every data frame well under the relay's message size limit. */
const MAX_DATA_FRAME_BYTES = 256 * 1024;
const CONNECT_TIMEOUT_MS = 10_000;
/** Local sockets pause above this much unsent relay data, and resume below the low mark. */
const RELAY_HIGH_WATER_BYTES = 8 * 1024 * 1024;
const RELAY_LOW_WATER_BYTES = 1024 * 1024;
const DRAIN_POLL_MS = 25;

interface Stream {
  host: string;
  port: number;
  socket: Socket | null;
  /** The local socket still connecting, so closing the stream can abort it. */
  connecting: Socket | null;
  /** Bytes from the worker before the local socket connected. */
  pending: Buffer[];
  /** The worker sent `end` before the local socket connected. */
  pendingEnd: boolean;
  closed: boolean;
}

/**
 * Connects each `app/<id>` stream the worker opens to an allowed port on this
 * machine, then copies bytes both ways without reading them, so HTTP,
 * WebSocket upgrades and TLS all pass through unchanged.
 */
export class PortForwarder {
  private readonly streams = new Map<AppChannel, Stream>();
  private readonly pausedSockets = new Set<Socket>();
  private drainTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly options: {
      allowlist: ForwardAllowlist;
      sender: StreamSender;
      maxConcurrentStreams?: number;
      lookup?: HostLookup;
      /** Every forwarded connection and refusal, for `--verbose`. */
      log?: (line: string) => void;
      onBlockedLocalPort?: (port: number) => void;
    },
  ) {}

  get openStreamCount(): number {
    return this.streams.size;
  }

  onMessage(channel: AppChannel, message: AppMessage): void {
    switch (message.type) {
      case "open":
        void this.open(channel, message.host, message.port);
        return;
      case "end":
        this.onWorkerEnd(channel);
        return;
      case "close":
        this.onWorkerClose(channel);
        return;
      case "opened":
        return;
    }
  }

  onData(channel: AppChannel, data: Uint8Array): void {
    const stream = this.streams.get(channel);
    if (stream == null || stream.closed) {
      return;
    }
    const bytes = Buffer.from(data);
    if (stream.socket == null) {
      stream.pending.push(bytes);
      return;
    }
    stream.socket.write(bytes);
  }

  /** Closes every local connection, e.g. when the relay connection drops. */
  closeAll(): void {
    for (const [channel, stream] of this.streams) {
      stream.closed = true;
      destroySockets(stream);
      this.streams.delete(channel);
    }
    this.pausedSockets.clear();
    this.stopDrainTimer();
  }

  private async open(
    channel: AppChannel,
    host: string,
    port: number,
  ): Promise<void> {
    const existing = this.streams.get(channel);
    if (existing != null) {
      // Matches the relay, which drops a stream opened twice at both ends.
      this.options.log?.(`Closed ${channel}: opened twice`);
      this.finish(channel, existing, {
        type: "close",
        reason: "error",
        message: "Stream opened twice",
      });
      return;
    }
    const maxStreams =
      this.options.maxConcurrentStreams ?? DEFAULT_MAX_CONCURRENT_STREAMS;
    if (this.streams.size >= maxStreams) {
      this.options.log?.(
        `Refused ${host}:${port}: ${maxStreams} connections are already open`,
      );
      this.options.sender.send(channel, {
        type: "close",
        reason: "stream-limit",
        message: `The connector allows at most ${maxStreams} connections at once`,
      });
      return;
    }
    const stream: Stream = {
      host,
      port,
      socket: null,
      connecting: null,
      pending: [],
      pendingEnd: false,
      closed: false,
    };
    this.streams.set(channel, stream);

    const decision = await decideForwardTarget(
      this.options.allowlist,
      { host, port },
      this.options.lookup,
    );
    if (stream.closed) {
      return;
    }
    if (!decision.allowed) {
      this.options.log?.(`Refused ${host}:${port}: ${decision.reason}`);
      if (decision.blockedLocalPort != null) {
        this.options.onBlockedLocalPort?.(decision.blockedLocalPort);
      }
      this.finish(channel, stream, {
        type: "close",
        reason: "not-allowed",
        message: decision.reason,
      });
      return;
    }
    this.connect(channel, stream, decision.addresses);
  }

  private connect(
    channel: AppChannel,
    stream: Stream,
    addresses: ForwardAddress[],
  ): void {
    const [first, ...rest] = addresses;
    if (first == null) {
      this.finish(channel, stream, {
        type: "close",
        reason: "refused",
        message: `Nothing is listening on ${stream.host}:${stream.port}`,
      });
      return;
    }
    const socket = netConnect({
      host: first.address,
      port: stream.port,
      family: first.family,
      // The worker's side decides when the stream is done writing.
      allowHalfOpen: true,
    });
    stream.connecting = socket;
    socket.setNoDelay(true);
    socket.setTimeout(CONNECT_TIMEOUT_MS);
    let connected = false;

    socket.once("timeout", () => {
      if (!connected) {
        socket.destroy(new Error("connect timed out"));
      }
    });
    socket.once("connect", () => {
      connected = true;
      stream.connecting = null;
      socket.setTimeout(0);
      if (stream.closed) {
        socket.destroy();
        return;
      }
      stream.socket = socket;
      this.options.log?.(
        `Forwarding ${stream.host}:${stream.port} to ${first.address}:${stream.port} (${channel})`,
      );
      this.options.sender.send(channel, { type: "opened" });
      for (const bytes of stream.pending) {
        socket.write(bytes);
      }
      stream.pending = [];
      if (stream.pendingEnd) {
        socket.end();
      }
    });
    socket.on("data", (data: Buffer) => {
      if (stream.closed) {
        return;
      }
      for (
        let offset = 0;
        offset < data.byteLength;
        offset += MAX_DATA_FRAME_BYTES
      ) {
        this.options.sender.sendData(
          channel,
          data.subarray(offset, offset + MAX_DATA_FRAME_BYTES),
        );
      }
      this.applyBackpressure(socket);
    });
    socket.once("end", () => {
      if (!stream.closed) {
        this.options.sender.send(channel, { type: "end" });
      }
      // An app that has finished sending is done with the connection (a
      // server closing an idle keep-alive one), so it closes and the worker
      // hears `close` rather than holding a dead connection open.
      socket.end();
    });
    socket.once("error", (error: NodeJS.ErrnoException) => {
      if (connected || stream.closed) {
        this.finish(channel, stream, {
          type: "close",
          reason: "error",
          message: error.message,
        });
        return;
      }
      socket.destroy();
      if (rest.length > 0 && isRetryableConnectError(error)) {
        this.connect(channel, stream, rest);
        return;
      }
      this.options.log?.(
        `Could not connect to ${stream.host}:${stream.port}: ${error.message}`,
      );
      this.finish(channel, stream, {
        type: "close",
        reason: error.code === "ECONNREFUSED" ? "refused" : "error",
        message:
          error.code === "ECONNREFUSED"
            ? `Nothing is listening on ${stream.host}:${stream.port}`
            : error.message,
      });
    });
    socket.once("close", () => {
      this.pausedSockets.delete(socket);
      if (connected) {
        this.finish(channel, stream, { type: "close", reason: "closed" });
      }
    });
  }

  private onWorkerEnd(channel: AppChannel): void {
    const stream = this.streams.get(channel);
    if (stream == null || stream.closed) {
      return;
    }
    if (stream.socket == null) {
      stream.pendingEnd = true;
      return;
    }
    stream.socket.end();
  }

  private onWorkerClose(channel: AppChannel): void {
    const stream = this.streams.get(channel);
    if (stream == null) {
      return;
    }
    stream.closed = true;
    this.streams.delete(channel);
    destroySockets(stream);
  }

  /** Tells the worker the stream is gone, once, and forgets it. */
  private finish(
    channel: AppChannel,
    stream: Stream,
    message: AppCloseMessage,
  ): void {
    if (stream.closed) {
      return;
    }
    stream.closed = true;
    if (this.streams.get(channel) === stream) {
      this.streams.delete(channel);
    }
    destroySockets(stream);
    this.options.sender.send(channel, message);
  }

  private applyBackpressure(socket: Socket): void {
    if (this.options.sender.bufferedAmount <= RELAY_HIGH_WATER_BYTES) {
      return;
    }
    socket.pause();
    this.pausedSockets.add(socket);
    this.drainTimer ??= setInterval(() => {
      if (this.options.sender.bufferedAmount > RELAY_LOW_WATER_BYTES) {
        return;
      }
      for (const paused of this.pausedSockets) {
        paused.resume();
      }
      this.pausedSockets.clear();
      this.stopDrainTimer();
    }, DRAIN_POLL_MS);
  }

  private stopDrainTimer(): void {
    if (this.drainTimer != null) {
      clearInterval(this.drainTimer);
      this.drainTimer = null;
    }
  }
}

const destroySockets = (stream: Stream): void => {
  stream.connecting?.destroy();
  stream.connecting = null;
  stream.socket?.destroy();
};

const isRetryableConnectError = (error: NodeJS.ErrnoException): boolean =>
  error.code === "ECONNREFUSED" ||
  error.code === "EADDRNOTAVAIL" ||
  error.code === "EAFNOSUPPORT" ||
  error.code === "ENETUNREACH";
