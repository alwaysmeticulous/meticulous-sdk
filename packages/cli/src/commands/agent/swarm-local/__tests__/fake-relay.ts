import { once } from "node:events";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { Duplex } from "node:stream";
import {
  appChannel,
  type AppChannel,
  CONTROL_CHANNEL,
  decodeFrame,
  encodeDataFrame,
  encodeMessageFrame,
  RELAY_CLOSE_CODES,
  RELAY_CONNECT_PATH,
  RELAY_PROTOCOL_VERSION,
  type RelayChannel,
  type RelayFrame,
  SOURCE_CHANNEL,
} from "@alwaysmeticulous/agent-swarm-relay-protocol";
import { type RawData, WebSocket, WebSocketServer } from "ws";

export const CONNECTOR_TOKEN = "connector-token";
export const WORKER_TOKEN = "worker-token";

type Role = "connector" | "worker";

const toBytes = (data: RawData): Uint8Array =>
  new Uint8Array(
    Array.isArray(data)
      ? Buffer.concat(data)
      : Buffer.isBuffer(data)
        ? data
        : Buffer.from(data),
  );

/**
 * A stand-in for the relay service, close enough for the connector: Bearer
 * tokens pick the role, binary frames pass between the peers unchanged, the
 * latest `hello` is replayed to a peer that connects, and the worker's
 * `run-ended` ends both sockets with the run-ended close code.
 */
export class FakeRelay {
  readonly connectorFrames: RelayFrame[] = [];
  connectorConnections = 0;
  /** When set, upgrades are refused with this HTTP status. */
  refuseUpgradesWith: number | null = null;
  /** When true, upgrades wait, mid-handshake, until `releaseUpgrades()`. */
  holdUpgrades = false;
  /** When true, the connector's socket is dropped as soon as it opens, as a bad proxy might. */
  dropConnectorOnOpen = false;
  droppedConnectorConnections = 0;
  private readonly heldUpgrades: Array<{
    upgrade: () => void;
    socket: Duplex;
  }> = [];
  private readonly peers: Partial<Record<Role, WebSocket>> = {};
  private readonly hellos: Partial<Record<Role, Uint8Array>> = {};

  private constructor(
    private readonly server: Server,
    private readonly wss: WebSocketServer,
    readonly url: string,
  ) {}

  static async start(): Promise<FakeRelay> {
    const server = createServer();
    const wss = new WebSocketServer({
      noServer: true,
      maxPayload: 2 * 1024 * 1024,
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const { port } = server.address() as AddressInfo;
    const relay = new FakeRelay(
      server,
      wss,
      `ws://127.0.0.1:${port}${RELAY_CONNECT_PATH}`,
    );
    server.on("upgrade", (request, socket, head) => {
      const role =
        request.headers.authorization === `Bearer ${CONNECTOR_TOKEN}`
          ? "connector"
          : request.headers.authorization === `Bearer ${WORKER_TOKEN}`
            ? "worker"
            : null;
      const status =
        relay.refuseUpgradesWith ??
        (new URL(request.url ?? "/", "http://relay").pathname !==
        RELAY_CONNECT_PATH
          ? 404
          : role == null
            ? 401
            : null);
      if (status != null || role == null) {
        socket.end(`HTTP/1.1 ${status ?? 401} Refused\r\n\r\n`);
        return;
      }
      const upgrade = () =>
        wss.handleUpgrade(request, socket, head, (ws) =>
          relay.onConnection(role, ws),
        );
      if (relay.holdUpgrades) {
        relay.heldUpgrades.push({ upgrade, socket });
        return;
      }
      upgrade();
    });
    return relay;
  }

  get heldUpgradeCount(): number {
    return this.heldUpgrades.length;
  }

  releaseUpgrades(): void {
    this.holdUpgrades = false;
    for (const { upgrade } of this.heldUpgrades.splice(0)) {
      upgrade();
    }
  }

  /** Waits for the connector's next (re)connection. */
  async waitForConnector(connections = 1): Promise<void> {
    await waitFor(
      () =>
        this.connectorConnections >= connections &&
        this.peers.connector?.readyState === WebSocket.OPEN &&
        this.hellos.connector != null,
    );
  }

  /** The hello the connector sent most recently. */
  get connectorHello(): Record<string, unknown> | null {
    const hello = this.hellos.connector;
    if (hello == null) {
      return null;
    }
    const frame = decodeFrame(hello);
    return frame.kind === "message"
      ? (frame.message as Record<string, unknown>)
      : null;
  }

  connectorMessages(channel: RelayChannel): unknown[] {
    return this.connectorFrames
      .filter(
        (frame): frame is Extract<RelayFrame, { kind: "message" }> =>
          frame.kind === "message" && frame.channel === channel,
      )
      .map((frame) => frame.message);
  }

  /** Drops the connector's socket as a network failure would, or closes it with `code`. */
  dropConnector(code?: number): void {
    delete this.hellos.connector;
    if (code == null) {
      this.peers.connector?.terminate();
    } else {
      this.peers.connector?.close(code);
    }
  }

  async close(): Promise<void> {
    for (const { socket } of this.heldUpgrades.splice(0)) {
      socket.destroy();
    }
    for (const ws of this.wss.clients) {
      ws.terminate();
    }
    await new Promise((resolve) => this.wss.close(resolve));
    await new Promise((resolve) => this.server.close(resolve));
  }

  private onConnection(role: Role, ws: WebSocket): void {
    if (role === "connector" && this.dropConnectorOnOpen) {
      this.droppedConnectorConnections += 1;
      ws.terminate();
      return;
    }
    this.peers[role]?.close(RELAY_CLOSE_CODES.replaced);
    this.peers[role] = ws;
    if (role === "connector") {
      this.connectorConnections += 1;
    }
    const other: Role = role === "connector" ? "worker" : "connector";
    const otherHello = this.hellos[other];
    if (otherHello != null) {
      ws.send(otherHello, { binary: true });
    }
    ws.on("message", (data, isBinary) => {
      if (!isBinary) {
        ws.close(RELAY_CLOSE_CODES["protocol-error"]);
        return;
      }
      const bytes = toBytes(data);
      const frame = decodeFrame(bytes);
      if (role === "connector") {
        this.connectorFrames.push(frame);
      }
      const isControl =
        frame.kind === "message" && frame.channel === CONTROL_CHANNEL;
      const type = isControl
        ? (frame.message as { type?: unknown }).type
        : undefined;
      if (type === "hello") {
        this.hellos[role] = bytes;
      }
      this.peers[other]?.send(bytes, { binary: true });
      if (role === "worker" && type === "run-ended") {
        this.endRun();
      }
    });
    ws.on("close", () => {
      if (this.peers[role] !== ws) {
        return;
      }
      delete this.peers[role];
      this.peers[other]?.send(
        encodeMessageFrame({
          channel: CONTROL_CHANNEL,
          message: {
            type: "peer-status",
            peer: role,
            state: "disconnected",
            reconnectDeadlineMs: Date.now() + 90_000,
            reason: "peer-closed",
          },
        }),
        { binary: true },
      );
    });
  }

  private endRun(): void {
    for (const role of ["connector", "worker"] as const) {
      const ws = this.peers[role];
      delete this.peers[role];
      ws?.close(RELAY_CLOSE_CODES["run-ended"]);
    }
  }
}

/** The cloud worker's side: opens `app` streams and makes `source` calls. */
export class FakeWorker {
  readonly frames: RelayFrame[] = [];
  private nextRequestId = 1;
  private nextStreamId = 1;

  private constructor(private readonly ws: WebSocket) {
    ws.on("message", (data) => {
      this.frames.push(decodeFrame(toBytes(data)));
    });
  }

  static async connect(relay: FakeRelay): Promise<FakeWorker> {
    const ws = new WebSocket(relay.url, {
      headers: { Authorization: `Bearer ${WORKER_TOKEN}` },
    });
    const worker = new FakeWorker(ws);
    await once(ws, "open");
    worker.send(CONTROL_CHANNEL, {
      type: "hello",
      role: "worker",
      protocolVersion: RELAY_PROTOCOL_VERSION,
      clientVersion: "fake-worker",
    });
    return worker;
  }

  send(channel: RelayChannel, message: unknown, requestId = 0): void {
    this.ws.send(encodeMessageFrame({ channel, requestId, message }), {
      binary: true,
    });
  }

  sendData(channel: RelayChannel, data: Uint8Array): void {
    this.ws.send(encodeDataFrame({ channel, data }), { binary: true });
  }

  messages(channel: RelayChannel): unknown[] {
    return this.frames
      .filter(
        (frame): frame is Extract<RelayFrame, { kind: "message" }> =>
          frame.kind === "message" && frame.channel === channel,
      )
      .map((frame) => frame.message);
  }

  /** Sends a `source` request and resolves with its response. */
  async source(request: Record<string, unknown>): Promise<unknown> {
    const requestId = this.nextRequestId++;
    this.send(SOURCE_CHANNEL, { type: "request", ...request }, requestId);
    return this.reply(SOURCE_CHANNEL, requestId);
  }

  /** Sends a control message and resolves with the reply carrying its requestId. */
  async control(message: Record<string, unknown>): Promise<unknown> {
    const requestId = this.nextRequestId++;
    this.send(CONTROL_CHANNEL, message, requestId);
    return this.reply(CONTROL_CHANNEL, requestId);
  }

  /**
   * Opens an `app` stream, writes `request`, half-closes, and resolves with
   * every message and byte the connector sent back once it closes or ends.
   */
  async fetchOverStream(
    target: { host: string; port: number },
    request: string,
  ): Promise<{ channel: AppChannel; messages: unknown[]; body: string }> {
    const channel = appChannel(this.nextStreamId++);
    this.send(channel, { type: "open", ...target });
    this.sendData(channel, Buffer.from(request));
    this.send(channel, { type: "end" });
    await waitFor(() =>
      this.messages(channel).some((message) => {
        const type = (message as { type: string }).type;
        return type === "close" || type === "end";
      }),
    );
    const body = Buffer.concat(
      this.frames
        .filter(
          (frame): frame is Extract<RelayFrame, { kind: "data" }> =>
            frame.kind === "data" && frame.channel === channel,
        )
        .map((frame) => Buffer.from(frame.data)),
    ).toString("utf8");
    return { channel, messages: this.messages(channel), body };
  }

  close(): void {
    this.ws.close();
  }

  private async reply(channel: RelayChannel, requestId: number) {
    let reply: unknown;
    await waitFor(() => {
      const frame = this.frames.find(
        (candidate) =>
          candidate.kind === "message" &&
          candidate.channel === channel &&
          candidate.requestId === requestId,
      );
      if (frame?.kind === "message") {
        reply = frame.message;
        return true;
      }
      return false;
    });
    return reply;
  }
}

export const waitFor = async (
  predicate: () => boolean,
  timeoutMs = 5_000,
): Promise<void> => {
  const deadline = Date.now() + timeoutMs;
  while (!predicate()) {
    if (Date.now() > deadline) {
      throw new Error("Timed out waiting for condition");
    }
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
};
