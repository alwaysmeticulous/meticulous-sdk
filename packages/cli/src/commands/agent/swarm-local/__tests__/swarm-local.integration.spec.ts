import { once } from "node:events";
import { createServer, type Server } from "node:http";
import type { AddressInfo, Socket } from "node:net";
import { join } from "node:path";
import {
  CONTROL_CHANNEL,
  LOCAL_BROWSER_NOT_SUPPORTED_MESSAGE,
  RELAY_CLOSE_CODES,
  RELAY_PROTOCOL_VERSION,
} from "@alwaysmeticulous/agent-swarm-relay-protocol";
import type * as Client from "@alwaysmeticulous/client";
import type {
  AgentSwarmRunProcessingResponse,
  AgentSwarmRunResponse,
} from "@alwaysmeticulous/client";
import { resolveLocalGitState } from "@alwaysmeticulous/local-source";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  type Mock,
  vi,
} from "vitest";
import type { SwarmLocalSummary } from "../run-outcome";
import {
  runSwarmLocal,
  type StopSignal,
  type SwarmLocalApi,
  type SwarmLocalDeps,
} from "../swarm-local";
import {
  type SwarmLocalOptions,
  SwarmLocalRetryLaterError,
  SwarmLocalUsageError,
} from "../swarm-local-options";
import { CONNECTOR_TOKEN, FakeRelay, FakeWorker, waitFor } from "./fake-relay";
import { createGitFixture } from "./git-fixture";

vi.mock("@alwaysmeticulous/client", async (importOriginal) => ({
  ...(await importOriginal<typeof Client>()),
  getStoredOAuthTokens: () => null,
}));

const RUN_ID = "run-1";
const RUN_URL = "https://app.example.test/agent-swarm/run-1";

const finishedRun = (
  counts: Partial<NonNullable<AgentSwarmRunResponse["counts"]>> = { pass: 1 },
  status: AgentSwarmRunResponse["run"]["status"] = "succeeded",
): AgentSwarmRunResponse => {
  const full = {
    pass: 0,
    fail: 0,
    blocked: 0,
    skipped: 0,
    notStarted: 0,
    running: 0,
    ...counts,
  };
  return {
    run: { swarmRunId: RUN_ID, status, commitSha: "head" },
    counts: {
      ...full,
      total: Object.values(full).reduce((sum, count) => sum + count, 0),
    },
    cases: [
      {
        caseIndex: 0,
        status: full.fail > 0 ? "fail" : "pass",
        title: "Check out",
        regressionCount: 0,
        usedSyntheticMockData: false,
        mockedBackend: false,
      },
    ],
  };
};

const PROCESSING: AgentSwarmRunProcessingResponse = {
  status: "processing",
  message: "Still running",
};

class FakeSignals {
  private readonly handlers = new Map<StopSignal, Set<() => void>>();

  on(signal: StopSignal, handler: () => void): void {
    const handlers = this.handlers.get(signal) ?? new Set();
    handlers.add(handler);
    this.handlers.set(signal, handlers);
  }

  off(signal: StopSignal, handler: () => void): void {
    this.handlers.get(signal)?.delete(handler);
  }

  emit(signal: StopSignal): void {
    for (const handler of this.handlers.get(signal) ?? []) {
      handler();
    }
  }

  get listenerCount(): number {
    return [...this.handlers.values()].reduce(
      (sum, handlers) => sum + handlers.size,
      0,
    );
  }
}

describe("agent swarm-local, against a fake relay and worker", () => {
  let fixture: Awaited<ReturnType<typeof createGitFixture>>;
  let app: Server;
  let appPort: number;
  let appSockets: Set<Socket>;
  let relay: FakeRelay;
  let worker: FakeWorker | null;
  let signals: FakeSignals;
  let notices: string[];
  let summaries: SwarmLocalSummary[];
  let runResult: AgentSwarmRunResponse | AgentSwarmRunProcessingResponse;
  let createRun: Mock<SwarmLocalApi["createRun"]>;
  let forceExit: Mock<() => void>;

  beforeAll(async () => {
    fixture = await createGitFixture();
  });

  afterAll(async () => {
    await fixture.cleanup();
  });

  beforeEach(async () => {
    appSockets = new Set();
    app = createServer((request, response) => {
      if (request.url === "/slow") {
        // Held open, to show stopping closes in-flight connections.
        return;
      }
      response.setHeader("Content-Type", "text/plain");
      response.end(`hello from ${request.url}`);
    });
    app.on("connection", (socket) => {
      appSockets.add(socket);
      socket.once("close", () => appSockets.delete(socket));
    });
    app.listen(0, "127.0.0.1");
    await once(app, "listening");
    appPort = (app.address() as AddressInfo).port;
    relay = await FakeRelay.start();
    worker = null;
    signals = new FakeSignals();
    notices = [];
    summaries = [];
    runResult = PROCESSING;
    forceExit = vi.fn<() => void>();
    createRun = vi.fn<SwarmLocalApi["createRun"]>(() =>
      Promise.resolve({
        agenticRunId: RUN_ID,
        runUrl: RUN_URL,
        relayUrl: relay.url,
        connectorToken: CONNECTOR_TOKEN,
        connectorTokenExpiresAt: new Date(Date.now() + 3_600_000).toISOString(),
        organizationName: "acme",
        projectName: "web",
      }),
    );
  });

  afterEach(async () => {
    worker?.close();
    for (const socket of appSockets) {
      socket.destroy();
    }
    await new Promise((resolve) => app.close(resolve));
    await relay.close();
  });

  const api = (): SwarmLocalApi => ({
    whoami: () =>
      Promise.resolve({
        authenticatedVia: "oauth",
        email: "dev@example.test",
        selectedProject: "acme/web",
      }),
    getProject: () =>
      Promise.resolve({
        id: "project-1",
        name: "web",
        organization: { name: "acme" },
        settings: { agentSwarm: { connectedLocalRuns: { enabled: true } } },
      } as never),
    createRun,
    getRun: () => Promise.resolve(runResult),
  });

  const start = (
    overrides: Partial<SwarmLocalOptions> = {},
    depOverrides: Partial<SwarmLocalDeps> = {},
  ): Promise<number> =>
    runSwarmLocal(
      {
        apiToken: undefined,
        project: undefined,
        appUrl: `http://localhost:${appPort}`,
        allowPort: undefined,
        allowHost: undefined,
        description: undefined,
        descriptionFile: undefined,
        continueFrom: undefined,
        network: "mocks",
        parallelism: undefined,
        maxFlows: undefined,
        ssr: false,
        devCommand: undefined,
        json: false,
        verbose: false,
        ...overrides,
      },
      {
        api: api(),
        output: {
          notice: (line) => notices.push(line),
          result: (summary) => summaries.push(summary),
        },
        signals,
        repoDir: fixture.rootDir,
        cliVersion: "9.9.9-test",
        resolveGitState: (repoDir) => resolveLocalGitState({ repoDir }),
        forceExit,
        timings: {
          heartbeatIntervalMs: 50,
          missedHeartbeatsBeforeDisconnect: 40,
          reconnectGraceMs: 3_000,
        },
        statusPollIntervalMs: 60_000,
        resultPoll: { intervalMs: 20, timeoutMs: 2_000 },
        ...depOverrides,
      },
    );

  const connectWorker = async () => {
    await relay.waitForConnector();
    worker = await FakeWorker.connect(relay);
    return worker;
  };

  const endRun = (result: AgentSwarmRunResponse) => {
    runResult = result;
    worker?.send(CONTROL_CHANNEL, { type: "run-ended", outcome: "succeeded" });
  };

  it("creates the run, announces itself, forwards the app and serves source, then exits with the result", async () => {
    const exitCode = start({
      allowPort: [String(appPort + 1)],
      description: "Adds a checkout button",
      verbose: true,
      parallelism: 2,
      maxFlows: 3,
    });
    const worker = await connectWorker();

    expect(createRun).toHaveBeenCalledWith({
      projectId: "project-1",
      commitSha: expect.stringMatching(/^[0-9a-f]{40}$/),
      appUrl: `http://localhost:${appPort}/`,
      ssr: false,
      local: {
        branch: "feature",
        baseSha: fixture.baseSha,
        dirty: true,
        intentSource: "description",
        network: "mocks",
        maxParallelCases: 2,
        maxCases: 3,
      },
    });
    expect(notices).toContain(`Run: ${RUN_URL}`);
    expect(relay.connectorHello).toEqual({
      type: "hello",
      role: "connector",
      protocolVersion: RELAY_PROTOCOL_VERSION,
      clientVersion: "9.9.9-test",
      os: process.platform,
      ports: [appPort, appPort + 1].sort((a, b) => a - b),
      hosts: [],
      capabilities: [],
      intent: {
        description: "Adds a checkout button",
        commitSubjects: ["Add the feature"],
      },
    });

    // The app, over an app stream, byte for byte.
    const fetched = await worker.fetchOverStream(
      { host: "localhost", port: appPort },
      `GET /checkout HTTP/1.1\r\nHost: localhost:${appPort}\r\nConnection: close\r\n\r\n`,
    );
    expect(fetched.messages[0]).toEqual({ type: "opened" });
    expect(fetched.body).toMatch(/^HTTP\/1\.1 200 OK\r\n/);
    expect(fetched.body).toContain("hello from /checkout");

    // Several streams at once.
    const parallel = await Promise.all(
      [1, 2, 3].map((n) =>
        worker.fetchOverStream(
          { host: "127.0.0.1", port: appPort },
          `GET /page-${n} HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n`,
        ),
      ),
    );
    parallel.forEach((result, index) =>
      expect(result.body).toContain(`hello from /page-${index + 1}`),
    );

    // Refusals.
    const remote = await worker.fetchOverStream(
      { host: "169.254.169.254", port: appPort },
      "GET / HTTP/1.1\r\n\r\n",
    );
    expect(remote.messages).toEqual([
      expect.objectContaining({ type: "close", reason: "not-allowed" }),
    ]);
    const unannounced = await worker.fetchOverStream(
      { host: "localhost", port: 1 },
      "GET / HTTP/1.1\r\n\r\n",
    );
    expect(unannounced.messages).toEqual([
      {
        type: "close",
        reason: "not-allowed",
        message: "localhost:1 is not forwarded: rerun with --allowPort 1",
      },
    ]);
    expect(notices).toContain("blocked port 1; rerun with --allowPort 1");
    const inspector = await worker.fetchOverStream(
      { host: "localhost", port: 9229 },
      "GET /json/list HTTP/1.1\r\n\r\n",
    );
    expect(inspector.messages).toEqual([
      {
        type: "close",
        reason: "not-allowed",
        message: expect.not.stringContaining("--allowPort"),
      },
    ]);

    // Source.
    expect(
      await worker.source({
        method: "readFile",
        params: { path: "src/app.ts" },
      }),
    ).toMatchObject({
      type: "response",
      ok: true,
      result: { kind: "found", content: "export const app = 2;\n" },
    });
    expect(await worker.source({ method: "changedFiles" })).toMatchObject({
      ok: true,
      result: {
        files: [
          { filename: "src/app.ts", status: "modified" },
          { filename: "src/feature.ts", status: "added" },
        ],
      },
    });
    expect(
      await worker.source({ method: "readFile", params: { path: "../x" } }),
    ).toMatchObject({ ok: false, error: { code: "not-allowed" } });

    // Local-browser messages are refused, answering the same request.
    expect(
      await worker.control({
        type: "launch-browser",
        launchId: "b1",
        flags: [],
        viewport: { width: 1280, height: 800 },
        headless: true,
      }),
    ).toEqual({
      type: "browser-error",
      launchId: "b1",
      code: "not-supported",
      message: LOCAL_BROWSER_NOT_SUPPORTED_MESSAGE,
    });

    for (const type of ["close-browser", "kill-browser"]) {
      expect(await worker.control({ type, launchId: "b1" })).toMatchObject({
        type: "browser-error",
        code: "not-supported",
      });
    }
    worker.send("cdp/1", { type: "open" }, 99);
    await waitFor(() => worker.messages("cdp/1").length > 0);
    expect(worker.messages("cdp/1")).toEqual([
      {
        type: "close",
        reason: "not-supported",
        message: LOCAL_BROWSER_NOT_SUPPORTED_MESSAGE,
      },
    ]);

    // Heartbeats both ways.
    await waitFor(() =>
      worker
        .messages(CONTROL_CHANNEL)
        .some((message) => (message as { type: string }).type === "heartbeat"),
    );
    worker.send(CONTROL_CHANNEL, { type: "heartbeat", sentAtMs: 42 });
    await waitFor(() =>
      worker
        .messages(CONTROL_CHANNEL)
        .some(
          (message) =>
            (message as { type: string; sentAtMs?: number }).type ===
              "heartbeat-ack" &&
            (message as { sentAtMs: number }).sentAtMs === 42,
        ),
    );

    // Progress, including the worker's own blocked-port report.
    worker.send(CONTROL_CHANNEL, {
      type: "progress",
      stage: "planning",
      text: "Planned 1 flow",
    });
    worker.send(CONTROL_CHANNEL, {
      type: "progress",
      stage: "case",
      text: "Check out",
      caseId: "case-1",
      status: "pass",
    });
    worker.send(CONTROL_CHANNEL, {
      type: "progress",
      stage: "case",
      text: "The browser needed localhost:9229",
      blockedLocalPort: 9229,
    });
    worker.send(CONTROL_CHANNEL, {
      type: "progress",
      stage: "case",
      text: "The browser needed localhost:5432",
      blockedLocalPort: 5432,
    });
    await waitFor(() => notices.includes("  ✓ Check out"));
    expect(notices).toContain("Planned 1 flow");
    await waitFor(() =>
      notices.includes("blocked port 5432; rerun with --allowPort 5432"),
    );
    expect(notices.some((line) => line.includes("--allowPort 9229"))).toBe(
      false,
    );
    expect(
      notices.some(
        (line) =>
          line.includes(`localhost:${appPort},`) &&
          line.includes(`localhost:${appPort + 1}`),
      ),
    ).toBe(true);

    // Verbose logging of connections and reads.
    expect(notices).toContain(
      `Forwarding localhost:${appPort} to 127.0.0.1:${appPort} (app/1)`,
    );
    expect(notices).toContain("Source: read src/app.ts");

    endRun(finishedRun({ pass: 1 }));
    expect(await exitCode).toBe(0);
    expect(summaries).toEqual([
      expect.objectContaining({
        outcome: "passed",
        exitCode: 0,
        agenticRunId: RUN_ID,
        runUrl: RUN_URL,
        blockedLocalPorts: [1, 5432],
      }),
    ]);
    expect(signals.listenerCount).toBe(0);
  });

  it.each<[string, Parameters<typeof finishedRun>, number, string]>([
    ["a failed flow", [{ fail: 1 }], 1, "failed"],
    ["a blocked flow", [{ pass: 1, blocked: 1 }], 2, "blocked"],
    ["a timed-out run", [{ pass: 1 }, "timedOut"], 2, "incomplete"],
  ])("exits for %s", async (_, resultArgs, expectedCode, outcome) => {
    const exitCode = start();
    await connectWorker();
    endRun(finishedRun(...resultArgs));
    expect(await exitCode).toBe(expectedCode);
    expect(summaries[0]).toMatchObject({ outcome, exitCode: expectedCode });
  });

  it("says the worker connected once when both its hello and the relay announce it", async () => {
    const exitCode = start();
    const worker = await connectWorker();
    worker.send(CONTROL_CHANNEL, {
      type: "peer-status",
      peer: "worker",
      state: "connected",
    });
    worker.send(CONTROL_CHANNEL, {
      type: "progress",
      stage: "planning",
      text: "Planned 1 flow",
    });
    await waitFor(() => notices.includes("Planned 1 flow"));
    expect(
      notices.filter((line) => line === "The cloud worker connected."),
    ).toHaveLength(1);

    endRun(finishedRun({ pass: 1 }));
    expect(await exitCode).toBe(0);
  });

  it("shows the run's progress from the status it polls, once the worker connected", async () => {
    const processing = (progress: string): AgentSwarmRunProcessingResponse => ({
      status: "processing",
      message: `Agent swarm run ${RUN_ID} is ${progress}; its results will be available once the run has finished.`,
    });
    runResult = processing("running");
    const exitCode = start({}, { statusPollIntervalMs: 20 });
    await relay.waitForConnector();
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(notices).not.toContain("Planning tests…");

    await connectWorker();
    await waitFor(() => notices.includes("Planning tests…"));
    runResult = processing("running (0/2 cases done)");
    await waitFor(() => notices.includes("Planned 2 flows. Running them…"));
    runResult = processing("running (1/2 cases done)");
    await waitFor(() => notices.includes("1 of 2 flows done."));

    endRun(finishedRun({ pass: 2 }));
    expect(await exitCode).toBe(0);
    expect(notices.filter((line) => line === "Planning tests…")).toHaveLength(
      1,
    );
  });

  it("reconnects with the same token after the relay connection drops, and resends hello", async () => {
    const exitCode = start();
    const worker = await connectWorker();
    void worker
      .fetchOverStream(
        { host: "localhost", port: appPort },
        "GET /slow HTTP/1.1\r\nHost: localhost\r\n\r\n",
      )
      .catch(() => undefined);
    await waitFor(() => appSockets.size === 1);

    relay.dropConnector();
    // The worker hears the connector went, and in-flight local connections close.
    await waitFor(() =>
      worker
        .messages(CONTROL_CHANNEL)
        .some(
          (message) =>
            (message as { type: string }).type === "peer-status" &&
            (message as { state: string }).state === "disconnected",
        ),
    );
    await waitFor(() => appSockets.size === 0);
    await relay.waitForConnector(2);
    expect(relay.connectorHello).toMatchObject({
      role: "connector",
      pairedBefore: true,
    });
    expect(
      notices.some((line) =>
        line.startsWith("The connection to the relay dropped"),
      ),
    ).toBe(true);
    expect(notices).toContain("Reconnected to the relay.");

    const after = await worker.fetchOverStream(
      { host: "localhost", port: appPort },
      "GET /after HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n",
    );
    expect(after.body).toContain("hello from /after");

    endRun(finishedRun({ pass: 1 }));
    expect(await exitCode).toBe(0);
  });

  it("gives up after the grace window when every reconnect drops as soon as it opens, saying so once", async () => {
    const exitCode = start();
    await connectWorker();
    await waitFor(() => notices.includes("The cloud worker connected."));

    relay.dropConnectorOnOpen = true;
    relay.dropConnector();

    expect(await exitCode).toBe(2);
    expect(relay.droppedConnectorConnections).toBeGreaterThanOrEqual(2);
    expect(summaries[0]?.message).toMatch(
      /^Lost the connection to the relay for too long/,
    );
    expect(
      notices.filter((line) => line.includes("Reconnecting for up to")),
    ).toHaveLength(1);
    expect(notices).not.toContain("Reconnected to the relay.");
  });

  it("doesn't claim it was paired when it reconnects before the worker ever connected", async () => {
    const exitCode = start();
    await relay.waitForConnector();
    expect(relay.connectorHello).not.toHaveProperty("pairedBefore");

    relay.dropConnector();
    await relay.waitForConnector(2);
    expect(relay.connectorHello).not.toHaveProperty("pairedBefore");

    await connectWorker();
    endRun(finishedRun({ pass: 1 }));
    expect(await exitCode).toBe(0);
  });

  it("reconnects, rather than ending, when the relay can't confirm the run with Meticulous", async () => {
    const exitCode = start();
    await connectWorker();
    relay.dropConnector(RELAY_CLOSE_CODES["status-unavailable"]);
    await relay.waitForConnector(2);
    expect(
      notices.some((line) =>
        line.startsWith(
          "The relay couldn't confirm with Meticulous that the run is still active",
        ),
      ),
    ).toBe(true);

    endRun(finishedRun({ pass: 1 }));
    expect(await exitCode).toBe(0);
  });

  it("on SIGINT, cancels the run, closes local connections and exits 2", async () => {
    const exitCode = start();
    const worker = await connectWorker();
    void worker
      .fetchOverStream(
        { host: "localhost", port: appPort },
        "GET /slow HTTP/1.1\r\nHost: localhost\r\n\r\n",
      )
      .catch(() => undefined);
    await waitFor(() => appSockets.size === 1);

    signals.emit("SIGINT");

    expect(await exitCode).toBe(2);
    await waitFor(() =>
      worker
        .messages(CONTROL_CHANNEL)
        .some((message) => (message as { type: string }).type === "cancel"),
    );
    expect(worker.messages(CONTROL_CHANNEL)).toContainEqual({
      type: "cancel",
      reason: "The developer stopped the connector",
    });
    await waitFor(() => appSockets.size === 0);
    expect(summaries[0]).toMatchObject({
      outcome: "cancelled",
      exitCode: 2,
      message: "You stopped the connector, so the run was cancelled.",
    });
    expect(signals.listenerCount).toBe(0);
    expect(forceExit).not.toHaveBeenCalled();
  });

  it("on SIGINT during the relay handshake, waits for the connection and still cancels the run", async () => {
    relay.holdUpgrades = true;
    const exitCode = start();
    await waitFor(() => relay.heldUpgradeCount === 1);

    signals.emit("SIGINT");
    await new Promise((resolve) => setTimeout(resolve, 50));
    relay.releaseUpgrades();

    expect(await exitCode).toBe(2);
    await waitFor(() =>
      relay
        .connectorMessages(CONTROL_CHANNEL)
        .some((message) => (message as { type: string }).type === "cancel"),
    );
    expect(relay.connectorMessages(CONTROL_CHANNEL)).toContainEqual({
      type: "cancel",
      reason: "The developer stopped the connector",
    });
    expect(summaries[0]).toMatchObject({
      outcome: "cancelled",
      message: "You stopped the connector, so the run was cancelled.",
    });
  });

  it("on SIGINT when the relay never answers, says the run couldn't be told to stop", async () => {
    relay.holdUpgrades = true;
    const exitCode = start(
      {},
      {
        timings: {
          heartbeatIntervalMs: 50,
          missedHeartbeatsBeforeDisconnect: 40,
          reconnectGraceMs: 3_000,
          stopConnectWaitMs: 100,
        },
      },
    );
    await waitFor(() => relay.heldUpgradeCount === 1);

    signals.emit("SIGINT");

    expect(await exitCode).toBe(2);
    expect(summaries[0]).toMatchObject({
      outcome: "incomplete",
      message: expect.stringContaining("couldn't be told to stop"),
    });
    expect(relay.connectorMessages(CONTROL_CHANNEL)).toEqual([]);
  });

  it("forces an exit on a second stop signal", async () => {
    const exitCode = start();
    await connectWorker();
    signals.emit("SIGTERM");
    signals.emit("SIGTERM");
    expect(forceExit).toHaveBeenCalledTimes(1);
    expect(await exitCode).toBe(2);
  });

  it("waits for the result when the worker cancels the run", async () => {
    const exitCode = start();
    const worker = await connectWorker();
    runResult = finishedRun({ pass: 0 }, "cancelled");
    worker.send(CONTROL_CHANNEL, { type: "cancel", reason: "Out of budget" });
    expect(await exitCode).toBe(2);
    expect(summaries[0]).toMatchObject({
      outcome: "cancelled",
      message: "The run was cancelled: Out of budget",
    });
  });

  it("ends when the backend reports the run finished before the worker connected", async () => {
    runResult = finishedRun({ pass: 2 });
    const exitCode = start({}, { statusPollIntervalMs: 20 });
    expect(await exitCode).toBe(0);
    expect(summaries[0]).toMatchObject({ outcome: "passed" });
  });

  it("shows the warnings the backend returns with the run", async () => {
    createRun.mockResolvedValue({
      agenticRunId: RUN_ID,
      runUrl: RUN_URL,
      relayUrl: relay.url,
      connectorToken: CONNECTOR_TOKEN,
      connectorTokenExpiresAt: new Date(Date.now() + 3_600_000).toISOString(),
      organizationName: "acme",
      projectName: "web",
      warnings: ["This run tests your app signed out."],
    });
    runResult = finishedRun({ pass: 1 });
    const exitCode = start({}, { statusPollIntervalMs: 20 });
    expect(await exitCode).toBe(0);
    expect(notices).toContain("This run tests your app signed out.");
  });

  it("stops with exit 2 when the relay refuses the token", async () => {
    relay.refuseUpgradesWith = 401;
    const exitCode = start();
    expect(await exitCode).toBe(2);
    expect(summaries[0]).toMatchObject({
      outcome: "incomplete",
      message:
        "The relay refused this run's token; it has expired or the run has ended.",
    });
  });

  it("refuses a worker on an unsupported protocol version", async () => {
    const exitCode = start();
    await relay.waitForConnector();
    worker = await FakeWorker.connect(relay);
    worker.send(CONTROL_CHANNEL, {
      type: "hello",
      role: "worker",
      protocolVersion: RELAY_PROTOCOL_VERSION + 1,
      clientVersion: "future-worker",
    });
    expect(await exitCode).toBe(2);
    expect(summaries[0]?.message).toMatch(/protocol version 2/);
  });

  it("fails preflight with exit 3 before creating a run", async () => {
    const error = await start({ appUrl: "http://localhost:1" }).catch(
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(SwarmLocalUsageError);
    expect((error as SwarmLocalUsageError).exitCode).toBe(3);
    expect((error as Error).message).toMatch(/Nothing answered at/);
    expect(createRun).not.toHaveBeenCalled();
  });

  it("refuses a git-ignored --descriptionFile before creating a run", async () => {
    const error = await start({
      descriptionFile: join(fixture.rootDir, ".env"),
    }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(SwarmLocalUsageError);
    expect((error as Error).message).toMatch(/isn't a file git would commit/);
    expect(createRun).not.toHaveBeenCalled();
  });

  it("announces a --descriptionFile from the repository", async () => {
    const exitCode = start({
      descriptionFile: join(fixture.rootDir, "src/feature.ts"),
    });
    await connectWorker();
    expect(relay.connectorHello?.intent).toEqual({
      description: "export const feature = 'needle';\n",
      commitSubjects: ["Add the feature"],
    });
    endRun(finishedRun());
    expect(await exitCode).toBe(0);
  });

  const rejectCreateRun = (status: number, data: unknown) =>
    createRun.mockRejectedValue(
      Object.assign(new Error(`Request failed with status code ${status}`), {
        response: { status, data },
      }),
    );

  it("maps a refused run creation to exit 3", async () => {
    rejectCreateRun(400, { message: "appUrl must be a localhost URL" });
    const error = await start().catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(SwarmLocalUsageError);
    expect((error as SwarmLocalUsageError).exitCode).toBe(3);
    expect((error as Error).message).toBe(
      "Could not start the run: appUrl must be a localhost URL",
    );
  });

  it("maps a 429 while another launch is starting to a try-again exit 2", async () => {
    rejectCreateRun(429, {
      message:
        "Another connected Agent swarm run is starting on this project; try again in a moment",
    });
    const error = await start().catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(SwarmLocalRetryLaterError);
    expect((error as SwarmLocalRetryLaterError).exitCode).toBe(2);
    expect((error as Error).message).toBe(
      "Could not start the run right now: Another connected Agent swarm run is starting on this project; try again in a moment",
    );
    expect(relay.connectorConnections).toBe(0);
  });

  it("explains a 429 without a server message", async () => {
    rejectCreateRun(429, "Too Many Requests");
    const error = await start().catch((caught: unknown) => caught);
    expect((error as SwarmLocalRetryLaterError).exitCode).toBe(2);
    expect((error as Error).message).toMatch(
      /another connected run is starting for this project.*try again in a moment/,
    );
  });

  it("maps a 503 to a try-again exit 2 with the server's message", async () => {
    rejectCreateRun(503, {
      message: "Could not take the launch lock; try again in a moment",
    });
    const error = await start().catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(SwarmLocalRetryLaterError);
    expect((error as SwarmLocalRetryLaterError).exitCode).toBe(2);
    expect((error as Error).message).toBe(
      "Connected runs are unavailable right now: Could not take the launch lock; try again in a moment",
    );
    expect(relay.connectorConnections).toBe(0);
  });
});
