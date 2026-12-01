import type * as Client from "@alwaysmeticulous/client";
import type * as Common from "@alwaysmeticulous/common";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type MockInstance,
  vi,
} from "vitest";
import type { SwarmLocalSummary } from "../run-outcome";
import {
  createOutput,
  isSwarmLocalInvocation,
  swarmLocalCommand,
} from "../swarm-local.command";

vi.mock("../../../../command-utils/sentry.utils", () => ({
  wrapHandler: (fn: (...args: unknown[]) => Promise<unknown>) => fn,
}));

const mocks = vi.hoisted(() => ({
  logNotice: vi.fn(),
  createClientWithOAuth: vi.fn(),
}));

vi.mock("@alwaysmeticulous/common", async (importOriginal) => ({
  ...(await importOriginal<typeof Common>()),
  logNotice: mocks.logNotice,
}));

vi.mock("@alwaysmeticulous/client", async (importOriginal) => ({
  ...(await importOriginal<typeof Client>()),
  createClientWithOAuth: mocks.createClientWithOAuth,
}));

const summary: SwarmLocalSummary = {
  outcome: "failed",
  exitCode: 1,
  message: "1 of 2 flows failed.",
  agenticRunId: "run-1",
  runUrl: "https://app.example.test/runs/run-1",
  status: "succeeded",
  flows: [
    { caseIndex: 0, title: "Sign in", status: "pass" },
    {
      caseIndex: 1,
      title: "Check out",
      status: "fail",
      outcomeSummary: "The pay button does nothing",
    },
  ],
  blockedLocalPorts: [5173],
};

const noCounts: Client.AgentSwarmCaseCounts = {
  total: 0,
  pass: 0,
  fail: 0,
  blocked: 0,
  skipped: 0,
  notStarted: 0,
  running: 0,
};

describe("swarm-local command", () => {
  let logSpy: MockInstance<(...args: unknown[]) => void>;
  const stdout = () => logSpy.mock.calls.map((call) => call.join(" "));

  beforeEach(() => {
    logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    mocks.logNotice.mockReset();
    mocks.createClientWithOAuth.mockReset();
  });

  afterEach(() => {
    logSpy.mockRestore();
  });

  it("is hidden from help", () => {
    expect(swarmLocalCommand.describe).toBe(false);
  });

  it.each<[string[], boolean]>([
    [["agent", "swarm-local", "--bogus"], true],
    [["agent", "swarm-local"], true],
    [["agent", "test-runs", "--bogus"], false],
    [["agent"], false],
    [["swarm-local"], false],
  ])("recognises %j as this command: %s", (args, expected) => {
    expect(isSwarmLocalInvocation(args)).toBe(expected);
  });

  describe("--json", () => {
    it("prints only the summary on stdout, as one JSON document", () => {
      const output = createOutput(true);
      output.notice("✓ Signed in as dev@example.test (acme/web)");
      output.result(summary, false);

      expect(mocks.logNotice).toHaveBeenCalledWith(
        "✓ Signed in as dev@example.test (acme/web)",
      );
      expect(logSpy).toHaveBeenCalledTimes(1);
      expect(JSON.parse(stdout().join("\n"))).toEqual(summary);
    });
  });

  describe("human output", () => {
    it("lists the flows, any blocked ports and the outcome", () => {
      createOutput(false).result(summary, false);
      expect(stdout().slice(0, 4)).toEqual([
        "  ✓ Sign in",
        "  ✗ Check out: The pay button does nothing",
        "blocked port 5173; rerun with --allowPort 5173",
        "1 of 2 flows failed. Details: https://app.example.test/runs/run-1",
      ]);
    });

    it("skips the flows when their progress was already shown", () => {
      createOutput(false).result(summary, true);
      expect(stdout().slice(0, 2)).toEqual([
        "blocked port 5173; rerun with --allowPort 5173",
        "1 of 2 flows failed. Details: https://app.example.test/runs/run-1",
      ]);
    });

    it("ends with the run id and offers to continue from a completed run", () => {
      createOutput(false).result(
        {
          ...summary,
          counts: { ...noCounts, total: 2, pass: 1, fail: 1 },
        },
        true,
      );
      const footer = stdout().slice(2);
      expect(footer[0]).toContain("run-1");
      expect(footer.join("\n")).toContain("--continueFrom run-1");
    });

    it("doesn't offer to continue when every flow passed", () => {
      createOutput(false).result(
        {
          ...summary,
          outcome: "passed",
          exitCode: 0,
          message: "All 2 flows passed.",
          counts: { ...noCounts, total: 2, pass: 2 },
          blockedLocalPorts: [],
        },
        true,
      );
      expect(stdout()).toEqual([
        "All 2 flows passed. Details: https://app.example.test/runs/run-1",
        expect.stringContaining('get_agent_swarm_run(swarmRunId="run-1")'),
      ]);
    });

    it("doesn't offer to continue from a run that didn't complete", () => {
      createOutput(false).result(
        {
          outcome: "incomplete",
          exitCode: 2,
          message: "The run didn't finish.",
          agenticRunId: summary.agenticRunId,
          runUrl: summary.runUrl,
        },
        false,
      );
      const footer = stdout().slice(1);
      expect(footer[0]).toContain("run-1");
      expect(footer.join("\n")).not.toContain("--continueFrom run-1");
    });
  });

  describe("handler", () => {
    const runHandler = (args: Record<string, unknown>) =>
      (
        swarmLocalCommand as unknown as {
          handler: (args: unknown) => Promise<number>;
        }
      ).handler({
        network: "mocks",
        ssr: false,
        json: false,
        verbose: false,
        ...args,
      });

    it("refuses a dev command after `--` as not yet supported, before signing in", async () => {
      await expect(
        runHandler({
          appUrl: "http://localhost:3000",
          _: ["agent", "swarm-local", "pnpm", "dev"],
        }),
      ).rejects.toMatchObject({
        exitCode: 3,
        message: expect.stringContaining("not yet supported"),
      });
      expect(mocks.createClientWithOAuth).not.toHaveBeenCalled();
    });

    it("refuses --ssr as not yet supported", async () => {
      await expect(
        runHandler({ appUrl: "http://localhost:3000", ssr: true }),
      ).rejects.toMatchObject({ exitCode: 3 });
    });

    it("refuses an --appUrl off this machine before signing in or calling the API", async () => {
      await expect(
        runHandler({ appUrl: "https://staging.example.com" }),
      ).rejects.toMatchObject({
        exitCode: 3,
        message: expect.stringContaining("must be served on this machine"),
      });
      expect(mocks.createClientWithOAuth).not.toHaveBeenCalled();
    });
  });
});
