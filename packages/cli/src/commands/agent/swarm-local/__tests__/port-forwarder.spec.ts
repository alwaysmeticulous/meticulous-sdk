import { once } from "node:events";
import type * as net from "node:net";
import {
  connect,
  createServer,
  type AddressInfo,
  type Server,
  Socket,
} from "node:net";
import type {
  AppChannel,
  AppMessage,
} from "@alwaysmeticulous/agent-swarm-relay-protocol";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createForwardAllowlist } from "../forward-allowlist";
import { PortForwarder, type StreamSender } from "../port-forwarder";
import { waitFor } from "./fake-relay";

vi.mock("node:net", async (importOriginal) => {
  const actual = await importOriginal<typeof net>();
  return { ...actual, connect: vi.fn(actual.connect) };
});

class RecordingSender implements StreamSender {
  readonly messages: Array<{ channel: AppChannel; message: AppMessage }> = [];
  readonly data = new Map<AppChannel, Buffer[]>();
  bufferedAmount = 0;

  send(channel: AppChannel, message: AppMessage): void {
    this.messages.push({ channel, message });
  }

  sendData(channel: AppChannel, data: Uint8Array): void {
    const chunks = this.data.get(channel) ?? [];
    chunks.push(Buffer.from(data));
    this.data.set(channel, chunks);
  }

  messagesFor(channel: AppChannel): AppMessage[] {
    return this.messages
      .filter((entry) => entry.channel === channel)
      .map((entry) => entry.message);
  }

  bytesFor(channel: AppChannel): Buffer {
    return Buffer.concat(this.data.get(channel) ?? []);
  }
}

const listen = async (
  onConnection: (socket: Socket) => void,
  host: string,
  sockets: Set<Socket>,
): Promise<{ server: Server; port: number }> => {
  const server = createServer({ allowHalfOpen: true }, (socket) => {
    sockets.add(socket);
    socket.once("close", () => sockets.delete(socket));
    onConnection(socket);
  });
  server.listen(0, host);
  await once(server, "listening");
  return { server, port: (server.address() as AddressInfo).port };
};

/** Replies with everything it received, upper-cased, once the client ends. */
const upperCaseOnEnd = (socket: Socket) => {
  const chunks: Buffer[] = [];
  socket.on("data", (chunk: Buffer) => chunks.push(chunk));
  socket.on("end", () => {
    socket.end(
      Buffer.concat(chunks).toString("latin1").toUpperCase(),
      "latin1",
    );
  });
};

describe("PortForwarder", () => {
  let servers: Server[];
  let serverSockets: Set<Socket>;
  let sender: RecordingSender;
  let forwarder: PortForwarder | null;

  beforeEach(() => {
    servers = [];
    serverSockets = new Set();
    sender = new RecordingSender();
    forwarder = null;
    vi.mocked(connect).mockClear();
  });

  afterEach(async () => {
    forwarder?.closeAll();
    for (const socket of serverSockets) {
      socket.destroy();
    }
    await Promise.all(
      servers.map((server) => new Promise((resolve) => server.close(resolve))),
    );
  });

  const startServer = async (
    onConnection: (socket: Socket) => void,
    host = "127.0.0.1",
  ) => {
    const started = await listen(onConnection, host, serverSockets);
    servers.push(started.server);
    return started.port;
  };

  const createForwarder = (
    ports: number[],
    options: Partial<ConstructorParameters<typeof PortForwarder>[0]> = {},
  ) => {
    const [appPort, ...allowPorts] = ports;
    forwarder = new PortForwarder({
      allowlist: createForwardAllowlist({
        appPort: appPort ?? 1,
        allowPorts,
        allowHosts: [],
      }),
      sender,
      ...options,
    });
    return forwarder;
  };

  it("connects an allowed stream and passes bytes both ways unchanged", async () => {
    const port = await startServer(upperCaseOnEnd);
    const forwarder = createForwarder([port]);

    forwarder.onMessage("app/1", { type: "open", host: "127.0.0.1", port });
    // Sent before the local socket connects, so it has to be queued.
    forwarder.onData("app/1", Buffer.from("get /\r\n"));
    forwarder.onMessage("app/1", { type: "end" });

    await waitFor(() =>
      sender.messagesFor("app/1").some((message) => message.type === "close"),
    );
    expect(sender.messagesFor("app/1")).toEqual([
      { type: "opened" },
      { type: "end" },
      { type: "close", reason: "closed" },
    ]);
    expect(sender.bytesFor("app/1").toString()).toBe("GET /\r\n");
    expect(forwarder.openStreamCount).toBe(0);
  });

  it("passes binary data through byte for byte", async () => {
    const received: Buffer[] = [];
    const port = await startServer((socket) => {
      socket.on("data", (chunk: Buffer) => received.push(chunk));
      socket.on("end", () => socket.end(Buffer.from([0, 255, 13, 10, 0])));
    });
    const forwarder = createForwarder([port]);
    const payload = Buffer.from(Array.from({ length: 256 }, (_, i) => i));

    forwarder.onMessage("app/1", { type: "open", host: "localhost", port });
    await waitFor(() => sender.messagesFor("app/1").length > 0);
    forwarder.onData("app/1", payload);
    forwarder.onMessage("app/1", { type: "end" });

    await waitFor(() =>
      sender.messagesFor("app/1").some((message) => message.type === "close"),
    );
    expect(Buffer.concat(received).equals(payload)).toBe(true);
    expect([...sender.bytesFor("app/1")]).toEqual([0, 255, 13, 10, 0]);
  });

  it("splits large local reads into frames under the relay's size limit", async () => {
    const big = Buffer.alloc(1024 * 1024, 7);
    const port = await startServer((socket) => socket.end(big));
    const forwarder = createForwarder([port]);

    forwarder.onMessage("app/1", { type: "open", host: "127.0.0.1", port });
    await waitFor(() =>
      sender.messagesFor("app/1").some((message) => message.type === "close"),
    );
    expect(sender.messagesFor("app/1")).toEqual([
      { type: "opened" },
      { type: "end" },
      { type: "close", reason: "closed" },
    ]);
    const chunks = sender.data.get("app/1") ?? [];
    expect(Buffer.concat(chunks).equals(big)).toBe(true);
    expect(
      Math.max(...chunks.map((chunk) => chunk.byteLength)),
    ).toBeLessThanOrEqual(256 * 1024);
  });

  it("closes the stream when the app closes an idle connection", async () => {
    let serverSocket: Socket | null = null;
    const port = await startServer((socket) => {
      serverSocket = socket;
    });
    const forwarder = createForwarder([port]);

    forwarder.onMessage("app/1", { type: "open", host: "localhost", port });
    await waitFor(
      () => serverSocket != null && sender.messagesFor("app/1").length > 0,
    );
    // As Node's server does when its keep-alive timeout fires.
    serverSocket!.destroy();

    await waitFor(() =>
      sender.messagesFor("app/1").some((message) => message.type === "close"),
    );
    expect(sender.messagesFor("app/1")).toEqual([
      { type: "opened" },
      { type: "end" },
      { type: "close", reason: "closed" },
    ]);
    expect(forwarder.openStreamCount).toBe(0);
  });

  it("refuses a target outside the allowlist without connecting", async () => {
    const connections = vi.fn();
    const port = await startServer(connections);
    const log = vi.fn();
    const onBlockedLocalPort = vi.fn();
    const forwarder = createForwarder([1], {
      log,
      onBlockedLocalPort,
    });

    forwarder.onMessage("app/1", { type: "open", host: "localhost", port });
    forwarder.onMessage("app/2", { type: "open", host: "10.0.0.1", port });

    await waitFor(() => sender.messages.length === 2);
    expect(sender.messagesFor("app/1")).toEqual([
      {
        type: "close",
        reason: "not-allowed",
        message: `localhost:${port} is not forwarded: rerun with --allowPort ${port}`,
      },
    ]);
    expect(sender.messagesFor("app/2")).toEqual([
      expect.objectContaining({ type: "close", reason: "not-allowed" }),
    ]);
    expect(onBlockedLocalPort).toHaveBeenCalledTimes(1);
    expect(onBlockedLocalPort).toHaveBeenCalledWith(port);
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining(`Refused localhost:${port}`),
    );
    expect(connections).not.toHaveBeenCalled();
    expect(forwarder.openStreamCount).toBe(0);
  });

  it("reports nothing listening on an allowed port as refused", async () => {
    const port = await startServer(() => {});
    await new Promise((resolve) => servers.pop()?.close(resolve));
    const forwarder = createForwarder([port]);

    forwarder.onMessage("app/1", { type: "open", host: "localhost", port });

    await waitFor(() => sender.messages.length > 0);
    expect(sender.messagesFor("app/1")).toEqual([
      {
        type: "close",
        reason: "refused",
        message: `Nothing is listening on localhost:${port}`,
      },
    ]);
  });

  it("falls back to IPv6 loopback when localhost's IPv4 address refuses", async (context) => {
    let port: number;
    try {
      port = await startServer(upperCaseOnEnd, "::1");
    } catch {
      context.skip();
      return;
    }
    const forwarder = createForwarder([port]);

    forwarder.onMessage("app/1", { type: "open", host: "localhost", port });
    await waitFor(() => sender.messagesFor("app/1").length > 0);
    expect(sender.messagesFor("app/1")[0]).toEqual({ type: "opened" });
  });

  it("caps concurrent streams", async () => {
    const port = await startServer(() => {});
    const forwarder = createForwarder([port], { maxConcurrentStreams: 2 });

    forwarder.onMessage("app/1", { type: "open", host: "localhost", port });
    forwarder.onMessage("app/2", { type: "open", host: "localhost", port });
    forwarder.onMessage("app/3", { type: "open", host: "localhost", port });

    expect(sender.messagesFor("app/3")).toEqual([
      {
        type: "close",
        reason: "stream-limit",
        message: "The connector allows at most 2 connections at once",
      },
    ]);
    await waitFor(
      () =>
        sender.messagesFor("app/1").length > 0 &&
        sender.messagesFor("app/2").length > 0,
    );
    expect(forwarder.openStreamCount).toBe(2);

    // A closed stream frees its slot.
    forwarder.onMessage("app/1", { type: "close", reason: "closed" });
    forwarder.onMessage("app/4", { type: "open", host: "localhost", port });
    await waitFor(() => sender.messagesFor("app/4").length > 0);
    expect(sender.messagesFor("app/4")).toEqual([{ type: "opened" }]);
  });

  it("closes a connected stream that's opened again, like the relay does", async () => {
    let serverSocket: Socket | null = null;
    const port = await startServer((socket) => {
      serverSocket = socket;
    });
    const forwarder = createForwarder([port]);

    forwarder.onMessage("app/1", { type: "open", host: "localhost", port });
    await waitFor(
      () => serverSocket != null && sender.messagesFor("app/1").length > 0,
    );
    const ended = once(serverSocket!, "end");
    forwarder.onMessage("app/1", { type: "open", host: "localhost", port });
    await ended;

    expect(sender.messagesFor("app/1")).toEqual([
      { type: "opened" },
      { type: "close", reason: "error", message: "Stream opened twice" },
    ]);
    expect(forwarder.openStreamCount).toBe(0);
  });

  it("aborts a still-pending connect when the stream is opened again, and frees its slot", async () => {
    const port = await startServer(() => {});
    const forwarder = createForwarder([port], { maxConcurrentStreams: 1 });
    // A socket that never connects until the test says so.
    const pending = new Socket();
    vi.mocked(connect).mockImplementationOnce(() => pending);

    forwarder.onMessage("app/1", { type: "open", host: "localhost", port });
    await waitFor(() => vi.mocked(connect).mock.calls.length > 0);
    forwarder.onMessage("app/1", { type: "open", host: "localhost", port });

    expect(pending.destroyed).toBe(true);
    expect(forwarder.openStreamCount).toBe(0);
    // A connect that completes anyway must not resurrect the stream.
    pending.emit("connect");
    expect(sender.messagesFor("app/1")).toEqual([
      { type: "close", reason: "error", message: "Stream opened twice" },
    ]);

    forwarder.onMessage("app/2", { type: "open", host: "localhost", port });
    await waitFor(() => sender.messagesFor("app/2").length > 0);
    expect(sender.messagesFor("app/2")).toEqual([{ type: "opened" }]);
  });

  it("destroys the local socket when the worker closes the stream", async () => {
    let serverSocket: Socket | null = null;
    const port = await startServer((socket) => {
      serverSocket = socket;
    });
    const forwarder = createForwarder([port]);

    forwarder.onMessage("app/1", { type: "open", host: "localhost", port });
    await waitFor(() => serverSocket != null);
    const ended = once(serverSocket!, "end");
    forwarder.onMessage("app/1", { type: "close", reason: "closed" });
    await ended;

    expect(forwarder.openStreamCount).toBe(0);
    expect(sender.messagesFor("app/1")).toEqual([{ type: "opened" }]);
  });

  it("closes every local connection on closeAll", async () => {
    const sockets: Socket[] = [];
    const port = await startServer((socket) => sockets.push(socket));
    const forwarder = createForwarder([port]);

    forwarder.onMessage("app/1", { type: "open", host: "localhost", port });
    forwarder.onMessage("app/2", { type: "open", host: "localhost", port });
    await waitFor(() => sockets.length === 2);
    const ended = Promise.all(sockets.map((socket) => once(socket, "end")));
    forwarder.closeAll();
    await ended;

    expect(forwarder.openStreamCount).toBe(0);
  });

  it("logs every forwarded connection", async () => {
    const port = await startServer(() => {});
    const log = vi.fn();
    const forwarder = createForwarder([port], { log });

    forwarder.onMessage("app/7", { type: "open", host: "localhost", port });
    await waitFor(() => sender.messages.length > 0);

    expect(log).toHaveBeenCalledWith(
      `Forwarding localhost:${port} to 127.0.0.1:${port} (app/7)`,
    );
  });

  it("pauses local reads while the relay is backed up", async () => {
    let serverSocket: Socket | null = null;
    const port = await startServer((socket) => {
      serverSocket = socket;
    });
    const forwarder = createForwarder([port]);

    forwarder.onMessage("app/1", { type: "open", host: "localhost", port });
    await waitFor(() => serverSocket != null && sender.messages.length > 0);

    sender.bufferedAmount = 16 * 1024 * 1024;
    serverSocket!.write("first");
    await waitFor(() => sender.bytesFor("app/1").length > 0);
    serverSocket!.write("second");
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(sender.bytesFor("app/1").toString()).toBe("first");

    sender.bufferedAmount = 0;
    await waitFor(() => sender.bytesFor("app/1").toString() === "firstsecond");
  });
});
