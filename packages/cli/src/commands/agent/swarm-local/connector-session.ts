import {
  type AppChannel,
  CONTROL_CHANNEL,
  type HelloMessage,
  isAppChannel,
  isSupportedRelayProtocolVersion,
  parseRelayMessage,
  type ProgressMessage,
  refuseUnsupportedLocalBrowserMessage,
  type RelayFrame,
  type RelayMessage,
  SOURCE_CHANNEL,
  type SourceRequestMessage,
} from "@alwaysmeticulous/agent-swarm-relay-protocol";
import type { SourceBackend } from "@alwaysmeticulous/local-source";
import type { ForwardAllowlist, HostLookup } from "./forward-allowlist";
import { PortForwarder } from "./port-forwarder";
import {
  RelayConnection,
  type RelayConnectionEnd,
  type RelayTimings,
} from "./relay-connection";
import { createSourceRequestHandler } from "./source-request-handler";

const DEFAULT_STOP_CONNECT_WAIT_MS = 5_000;

/** How a session stopped. */
export type ConnectorSessionEnd =
  /** The worker or the relay says the run is over. */
  | { kind: "run-ended"; outcome?: string }
  /** The worker asked to stop the run. */
  | { kind: "worker-cancelled"; reason: string }
  /**
   * The developer stopped the connector, e.g. with Ctrl-C. `cancelSent` is
   * false when the relay couldn't be reached to tell the worker.
   */
  | { kind: "interrupted"; reason: string; cancelSent: boolean }
  /** The connection to the relay ended before the run did. */
  | { kind: "relay"; end: Exclude<RelayConnectionEnd, { kind: "run-ended" }> }
  /** The worker speaks a protocol version this CLI doesn't. */
  | { kind: "incompatible-worker"; message: string };

interface ConnectorSessionEvents {
  onConnected?: (reconnected: boolean) => void;
  onDisconnected?: (info: { message: string; deadlineMs: number }) => void;
  onWorkerConnected?: () => void;
  onWorkerDisconnected?: (deadlineMs: number | undefined) => void;
  onProgress?: (progress: ProgressMessage) => void;
  onBlockedLocalPort?: (port: number) => void;
  /** `--verbose` lines: forwarded connections and source reads. */
  onVerbose?: (line: string) => void;
  onRelayError?: (message: string) => void;
}

/**
 * One connected run's connector: serves the worker's `source` and `app/<id>`
 * traffic over the relay until the run ends, refusing the reserved
 * local-browser messages.
 */
export class ConnectorSession {
  private readonly relay: RelayConnection;
  private readonly forwarder: PortForwarder;
  private readonly handleSource: ReturnType<typeof createSourceRequestHandler>;
  private readonly ended: Promise<ConnectorSessionEnd>;
  private resolveEnded!: (end: ConnectorSessionEnd) => void;
  private endedWith: ConnectorSessionEnd | null = null;
  private stopping = false;
  /** Both the worker's `hello` and the relay's `peer-status` announce it. */
  private workerConnected = false;

  constructor(
    private readonly options: {
      relayUrl: string;
      connectorToken: string;
      hello: HelloMessage;
      allowlist: ForwardAllowlist;
      sourceBackend: SourceBackend;
      events?: ConnectorSessionEvents;
      maxConcurrentStreams?: number;
      lookup?: HostLookup;
      timings?: RelayTimings;
    },
  ) {
    this.ended = new Promise((resolve) => {
      this.resolveEnded = resolve;
    });
    const events = options.events ?? {};
    this.relay = new RelayConnection({
      url: options.relayUrl,
      token: options.connectorToken,
      hello: options.hello,
      ...(options.timings == null ? {} : { timings: options.timings }),
      events: {
        onFrame: (frame) => this.onFrame(frame),
        onConnected: (reconnected) => events.onConnected?.(reconnected),
        onDisconnected: (info) => {
          this.forwarder.closeAll();
          this.workerConnected = false;
          events.onDisconnected?.(info);
        },
        onEnd: (end) => this.onRelayEnd(end),
      },
    });
    const relay = this.relay;
    this.forwarder = new PortForwarder({
      allowlist: options.allowlist,
      sender: {
        send: (channel, message) => relay.send(channel, message),
        sendData: (channel, data) => relay.sendData(channel, data),
        get bufferedAmount() {
          return relay.bufferedAmount;
        },
      },
      ...(options.maxConcurrentStreams == null
        ? {}
        : { maxConcurrentStreams: options.maxConcurrentStreams }),
      ...(options.lookup == null ? {} : { lookup: options.lookup }),
      ...(events.onVerbose == null ? {} : { log: events.onVerbose }),
      ...(events.onBlockedLocalPort == null
        ? {}
        : { onBlockedLocalPort: events.onBlockedLocalPort }),
    });
    this.handleSource = createSourceRequestHandler({
      backend: options.sourceBackend,
      ...(events.onVerbose == null ? {} : { log: events.onVerbose }),
    });
  }

  get openStreamCount(): number {
    return this.forwarder.openStreamCount;
  }

  /** Connects, and resolves once the run is over or the connector stops. */
  run(): Promise<ConnectorSessionEnd> {
    this.relay.start();
    return this.ended;
  }

  /** The backend reports the run finished, e.g. before the worker ever connected. */
  markRunEnded(): void {
    this.finish({ kind: "run-ended" });
  }

  /**
   * Stops the connector: asks the worker to cancel the run, unless it's
   * already over, then closes every forwarded connection and the relay.
   */
  async stop(reason: string): Promise<void> {
    if (this.endedWith != null || this.stopping) {
      return;
    }
    this.stopping = true;
    this.forwarder.closeAll();
    // A stop during the handshake or a reconnect still owes the worker a
    // cancel, or the run carries on until it times out.
    const cancelSent =
      (await this.relay.waitUntilConnected(
        this.options.timings?.stopConnectWaitMs ?? DEFAULT_STOP_CONNECT_WAIT_MS,
      )) && this.relay.send(CONTROL_CHANNEL, { type: "cancel", reason });
    if (cancelSent) {
      await this.relay.flush(1_000);
    }
    this.finish({ kind: "interrupted", reason, cancelSent });
  }

  private onFrame(frame: RelayFrame): void {
    if (this.endedWith != null || this.stopping) {
      return;
    }
    if (frame.kind === "data") {
      if (isAppChannel(frame.channel)) {
        this.forwarder.onData(frame.channel, frame.data);
      }
      return;
    }
    const parsed = parseRelayMessage(frame.channel, frame.message);
    if (!parsed.ok) {
      this.options.events?.onRelayError?.(
        `Ignored an invalid message on ${frame.channel}: ${parsed.error}`,
      );
      return;
    }
    const refusal = refuseUnsupportedLocalBrowserMessage(parsed.parsed);
    if (refusal != null) {
      this.relay.send(refusal.channel, refusal.message, frame.requestId);
      return;
    }
    this.onMessage(parsed.parsed, frame.requestId);
  }

  private onMessage(relayMessage: RelayMessage, requestId: number): void {
    if (isAppStreamMessage(relayMessage)) {
      this.forwarder.onMessage(relayMessage.channel, relayMessage.message);
      return;
    }
    if (relayMessage.channel === CONTROL_CHANNEL) {
      this.onControl(relayMessage.message);
      return;
    }
    if (
      relayMessage.channel === SOURCE_CHANNEL &&
      relayMessage.message.type === "request"
    ) {
      void this.onSourceRequest(relayMessage.message, requestId);
    }
  }

  private onControl(
    message: Extract<RelayMessage, { channel: "control" }>["message"],
  ): void {
    const events = this.options.events ?? {};
    switch (message.type) {
      case "hello":
        if (message.role !== "worker") {
          return;
        }
        if (!isSupportedRelayProtocolVersion(message.protocolVersion)) {
          this.relay.send(CONTROL_CHANNEL, {
            type: "cancel",
            reason: `The connector doesn't support protocol version ${message.protocolVersion}`,
          });
          this.finish({
            kind: "incompatible-worker",
            message: `This run's worker speaks protocol version ${message.protocolVersion}, which this CLI doesn't support: upgrade @alwaysmeticulous/cli`,
          });
          return;
        }
        this.onWorkerConnected();
        return;
      case "heartbeat":
        this.relay.send(CONTROL_CHANNEL, {
          type: "heartbeat-ack",
          sentAtMs: message.sentAtMs,
        });
        return;
      case "progress":
        if (message.blockedLocalPort != null) {
          events.onBlockedLocalPort?.(message.blockedLocalPort);
        }
        events.onProgress?.(message);
        return;
      case "cancel":
        this.finish({ kind: "worker-cancelled", reason: message.reason });
        return;
      case "run-ended":
        this.finish({ kind: "run-ended", outcome: message.outcome });
        return;
      case "peer-status":
        if (message.peer !== "worker") {
          return;
        }
        if (message.state === "disconnected") {
          this.forwarder.closeAll();
          this.workerConnected = false;
          events.onWorkerDisconnected?.(message.reconnectDeadlineMs);
        } else if (message.state === "connected") {
          this.onWorkerConnected();
        }
        return;
      case "relay-error":
        events.onRelayError?.(
          `The relay refused a message: ${message.message}`,
        );
        return;
      case "heartbeat-ack":
      case "launch-browser":
      case "browser-launched":
      case "close-browser":
      case "kill-browser":
      case "browser-error":
        return;
    }
  }

  private onWorkerConnected(): void {
    this.relay.notePaired();
    if (this.workerConnected) {
      return;
    }
    this.workerConnected = true;
    this.options.events?.onWorkerConnected?.();
  }

  private async onSourceRequest(
    request: SourceRequestMessage,
    requestId: number,
  ): Promise<void> {
    const response = await this.handleSource(request);
    if (this.endedWith == null) {
      this.relay.send(SOURCE_CHANNEL, response, requestId);
    }
  }

  private onRelayEnd(end: RelayConnectionEnd): void {
    if (end.kind === "run-ended") {
      this.finish({ kind: "run-ended" });
      return;
    }
    if (end.kind === "closed") {
      return;
    }
    this.finish({ kind: "relay", end });
  }

  private finish(end: ConnectorSessionEnd): void {
    if (this.endedWith != null) {
      return;
    }
    this.endedWith = end;
    this.forwarder.closeAll();
    this.relay.close();
    this.resolveEnded(end);
  }
}

const isAppStreamMessage = (
  relayMessage: RelayMessage,
): relayMessage is Extract<RelayMessage, { channel: AppChannel }> =>
  isAppChannel(relayMessage.channel);
