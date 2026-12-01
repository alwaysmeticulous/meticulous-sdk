import type { IncomingMessage } from "node:http";
import {
  CONTROL_CHANNEL,
  decodeFrame,
  encodeDataFrame,
  encodeMessageFrame,
  type HelloMessage,
  RELAY_HEARTBEAT_INTERVAL_MS,
  RELAY_MISSED_HEARTBEATS_BEFORE_DISCONNECT,
  RELAY_RECONNECT_GRACE_MS,
  type RelayChannel,
  relayDisconnectReasonForCloseCode,
  type RelayFrame,
} from "@alwaysmeticulous/agent-swarm-relay-protocol";
import { type RawData, WebSocket } from "ws";

export interface RelayTimings {
  heartbeatIntervalMs: number;
  missedHeartbeatsBeforeDisconnect: number;
  reconnectGraceMs: number;
  /** How long a stop waits for the connection so it can send `cancel`. */
  stopConnectWaitMs?: number;
}

const DEFAULT_RELAY_TIMINGS: RelayTimings = {
  heartbeatIntervalMs: RELAY_HEARTBEAT_INTERVAL_MS,
  missedHeartbeatsBeforeDisconnect: RELAY_MISSED_HEARTBEATS_BEFORE_DISCONNECT,
  reconnectGraceMs: RELAY_RECONNECT_GRACE_MS,
};

/** Why the connection to the relay ended for good. */
export type RelayConnectionEnd =
  /** The relay ended the run: the worker reported it finished, or the backend says so. */
  | { kind: "run-ended" }
  /** The worker didn't come back within its grace window. */
  | { kind: "peer-gone" }
  /** The relay won't take this connector again, e.g. an expired token. */
  | { kind: "refused"; message: string }
  /** The relay was unreachable for the whole grace window. */
  | { kind: "lost"; message: string }
  /** `close()` was called. */
  | { kind: "closed" };

interface RelayConnectionEvents {
  onFrame: (frame: RelayFrame) => void;
  onConnected: (reconnected: boolean) => void;
  onDisconnected: (info: { message: string; deadlineMs: number }) => void;
  onEnd: (end: RelayConnectionEnd) => void;
}

const MAX_RECONNECT_DELAY_MS = 5_000;
const FIRST_RECONNECT_DELAY_MS = 250;
const HEALTHY_CONNECTION_MS = 5_000;

/**
 * The connector's one WebSocket to the relay. It sends `hello` on every
 * (re)connect, heartbeats while connected, and reconnects with the same token
 * until the relay's grace window runs out. Frames sent while disconnected are
 * dropped: the relay has already told the worker its streams are gone.
 */
export class RelayConnection {
  private ws: WebSocket | null = null;
  private heartbeatTimer: NodeJS.Timeout | null = null;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private healthyTimer: NodeJS.Timeout | null = null;
  private lastHeardAtMs = 0;
  private disconnectedAtMs: number;
  private reconnectAttempts = 0;
  private hasConnected = false;
  private pairedBefore = false;
  private ended = false;

  constructor(
    private readonly options: {
      url: string;
      token: string;
      hello: HelloMessage;
      events: RelayConnectionEvents;
      timings?: RelayTimings;
    },
  ) {
    this.disconnectedAtMs = Date.now();
  }

  private get timings(): RelayTimings {
    return this.options.timings ?? DEFAULT_RELAY_TIMINGS;
  }

  get isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  /** Bytes queued on the socket but not yet sent. */
  get bufferedAmount(): number {
    return this.ws?.bufferedAmount ?? 0;
  }

  start(): void {
    this.connect();
  }

  send(channel: RelayChannel, message: unknown, requestId = 0): boolean {
    return this.sendBytes(encodeMessageFrame({ channel, requestId, message }));
  }

  sendData(channel: RelayChannel, data: Uint8Array): boolean {
    return this.sendBytes(encodeDataFrame({ channel, data }));
  }

  /**
   * Resolves true once the socket is open (`hello` already sent), waiting out
   * a handshake or reconnect in progress, or false after `timeoutMs` or once
   * the connection has ended.
   */
  async waitUntilConnected(timeoutMs: number): Promise<boolean> {
    const deadline = Date.now() + timeoutMs;
    while (!this.isConnected) {
      if (this.ended || Date.now() >= deadline) {
        return false;
      }
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    return true;
  }

  /** Resolves once everything queued so far has been handed to the OS, or after `timeoutMs`. */
  async flush(timeoutMs: number): Promise<void> {
    const deadline = Date.now() + timeoutMs;
    while (this.isConnected && this.bufferedAmount > 0) {
      if (Date.now() >= deadline) {
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
  }

  /**
   * The worker has been paired with this run, so a later `hello` tells the
   * relay to give the worker the reconnect grace if it isn't there.
   */
  notePaired(): void {
    this.pairedBefore = true;
  }

  close(): void {
    if (this.ended) {
      return;
    }
    this.end({ kind: "closed" });
  }

  private sendBytes(bytes: Uint8Array): boolean {
    if (this.ws?.readyState !== WebSocket.OPEN) {
      return false;
    }
    this.ws.send(bytes, { binary: true });
    return true;
  }

  private connect(): void {
    const ws = new WebSocket(this.options.url, {
      headers: { Authorization: `Bearer ${this.options.token}` },
      handshakeTimeout: 10_000,
    });
    this.ws = ws;
    let settled = false;
    const settle = (handle: () => void) => {
      if (settled) {
        return;
      }
      settled = true;
      this.stopHeartbeats();
      this.stopHealthyTimer();
      if (this.ws === ws) {
        this.ws = null;
      }
      if (!this.ended) {
        handle();
      }
    };

    let reconnected = false;
    // A connection that opens and drops straight away (e.g. a proxy that
    // accepts the upgrade) is still the same outage: the backoff and grace
    // window carry on until the relay is heard from or it stays up a while.
    const markHealthy = () => {
      if (this.healthyTimer == null) {
        return;
      }
      this.stopHealthyTimer();
      this.reconnectAttempts = 0;
      if (reconnected) {
        this.options.events.onConnected(true);
      }
    };

    ws.on("open", () => {
      reconnected = this.hasConnected;
      this.hasConnected = true;
      this.lastHeardAtMs = Date.now();
      this.send(
        CONTROL_CHANNEL,
        this.pairedBefore
          ? { ...this.options.hello, pairedBefore: true }
          : this.options.hello,
      );
      this.startHeartbeats(ws);
      if (!reconnected) {
        this.options.events.onConnected(false);
      }
      this.healthyTimer = setTimeout(markHealthy, HEALTHY_CONNECTION_MS);
    });
    ws.on("message", (data: RawData, isBinary: boolean) => {
      this.lastHeardAtMs = Date.now();
      markHealthy();
      if (!isBinary) {
        return;
      }
      let frame: RelayFrame;
      try {
        frame = decodeFrame(new Uint8Array(toBuffer(data)));
      } catch {
        return;
      }
      this.options.events.onFrame(frame);
    });
    ws.on("ping", () => {
      this.lastHeardAtMs = Date.now();
    });
    ws.on("unexpected-response", (request, response: IncomingMessage) => {
      request.destroy();
      settle(() => this.onUpgradeRefused(response.statusCode ?? 0));
    });
    ws.on("close", (code: number) => {
      settle(() => this.onClosed(code));
    });
    ws.on("error", (error: Error) => {
      settle(() => this.scheduleReconnect(error.message));
    });
  }

  private onUpgradeRefused(status: number): void {
    switch (status) {
      case 401:
        this.end({
          kind: "refused",
          message:
            "The relay refused this run's token; it has expired or the run has ended",
        });
        return;
      case 404:
        this.end({
          kind: "refused",
          message: `The relay at ${this.options.url} has no connect endpoint`,
        });
        return;
      case 410:
        this.end({ kind: "run-ended" });
        return;
      case 503:
        this.scheduleReconnect(
          "The relay is at capacity or can't reach Meticulous (HTTP 503)",
        );
        return;
      default:
        this.scheduleReconnect(`The relay answered HTTP ${status}`);
    }
  }

  private onClosed(code: number): void {
    const reason = relayDisconnectReasonForCloseCode(code);
    switch (reason) {
      case "run-ended":
        this.end({ kind: "run-ended" });
        return;
      case "peer-gone":
        this.end({ kind: "peer-gone" });
        return;
      case "replaced":
        this.end({
          kind: "refused",
          message: "Another connector connected to this run with its token",
        });
        return;
      case "token-expired":
        this.end({
          kind: "refused",
          message: "This run's relay token expired",
        });
        return;
      case "unsupported-protocol-version":
        this.end({
          kind: "refused",
          message:
            "The relay doesn't support this CLI's protocol version: upgrade @alwaysmeticulous/cli",
        });
        return;
      case "idle-timeout":
        this.end({
          kind: "refused",
          message: "The relay closed the run after it sat idle",
        });
        return;
      case "protocol-error":
      case "message-too-large":
        this.end({
          kind: "refused",
          message: `The relay closed the connection (${reason})`,
        });
        return;
      case "status-unavailable":
        this.scheduleReconnect(
          "The relay couldn't confirm with Meticulous that the run is still active",
        );
        return;
      case "peer-closed":
      case "heartbeat-timeout":
      case "relay-shutdown":
      case "slow-consumer":
      case null:
        this.scheduleReconnect(
          `The connection to the relay dropped (${reason ?? `code ${code}`})`,
        );
        return;
    }
  }

  private scheduleReconnect(message: string): void {
    const now = Date.now();
    if (this.reconnectAttempts === 0) {
      this.disconnectedAtMs = now;
    }
    const deadlineMs = this.disconnectedAtMs + this.timings.reconnectGraceMs;
    if (now >= deadlineMs) {
      this.end({ kind: "lost", message });
      return;
    }
    if (this.reconnectAttempts === 0 && this.hasConnected) {
      this.options.events.onDisconnected({ message, deadlineMs });
    }
    const delay = Math.min(
      FIRST_RECONNECT_DELAY_MS * 2 ** this.reconnectAttempts,
      MAX_RECONNECT_DELAY_MS,
      Math.max(deadlineMs - now, 0),
    );
    this.reconnectAttempts += 1;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (Date.now() >= deadlineMs) {
        this.end({ kind: "lost", message });
        return;
      }
      this.connect();
    }, delay);
  }

  private startHeartbeats(ws: WebSocket): void {
    const { heartbeatIntervalMs, missedHeartbeatsBeforeDisconnect } =
      this.timings;
    this.heartbeatTimer = setInterval(() => {
      if (
        Date.now() - this.lastHeardAtMs >
        heartbeatIntervalMs * missedHeartbeatsBeforeDisconnect
      ) {
        ws.terminate();
        return;
      }
      this.send(CONTROL_CHANNEL, { type: "heartbeat", sentAtMs: Date.now() });
    }, heartbeatIntervalMs);
  }

  private stopHeartbeats(): void {
    if (this.heartbeatTimer != null) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private stopHealthyTimer(): void {
    if (this.healthyTimer != null) {
      clearTimeout(this.healthyTimer);
      this.healthyTimer = null;
    }
  }

  private end(end: RelayConnectionEnd): void {
    if (this.ended) {
      return;
    }
    this.ended = true;
    this.stopHeartbeats();
    this.stopHealthyTimer();
    if (this.reconnectTimer != null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    const ws = this.ws;
    this.ws = null;
    if (ws != null && ws.readyState === WebSocket.OPEN) {
      ws.close(1000, "connector-closed");
    } else {
      ws?.terminate();
    }
    this.options.events.onEnd(end);
  }
}

const toBuffer = (data: RawData): Buffer => {
  if (Array.isArray(data)) {
    return Buffer.concat(data);
  }
  return Buffer.isBuffer(data) ? data : Buffer.from(data);
};
