import type {
  AgentSwarmCaseCounts,
  AgentSwarmRunResponse,
  AgentSwarmRunStatus,
} from "@alwaysmeticulous/client";
import { describe, expect, it } from "vitest";
import { SWARM_LOCAL_EXIT_CODES, summariseRun } from "../run-outcome";

const counts = (
  overrides: Partial<AgentSwarmCaseCounts>,
): AgentSwarmCaseCounts => {
  const base = {
    pass: 0,
    fail: 0,
    blocked: 0,
    skipped: 0,
    notStarted: 0,
    running: 0,
    ...overrides,
  };
  return {
    ...base,
    total:
      base.pass +
      base.fail +
      base.blocked +
      base.skipped +
      base.notStarted +
      base.running,
  };
};

const result = ({
  status = "succeeded",
  caseCounts,
  notTestable,
  errorMessage,
}: {
  status?: AgentSwarmRunStatus;
  caseCounts?: AgentSwarmCaseCounts;
  notTestable?: AgentSwarmRunResponse["notTestable"];
  errorMessage?: string;
}): AgentSwarmRunResponse => ({
  run: {
    swarmRunId: "run-1",
    status,
    commitSha: "abc",
    ...(errorMessage == null ? {} : { errorMessage }),
  },
  ...(caseCounts == null ? {} : { counts: caseCounts }),
  ...(notTestable == null ? {} : { notTestable }),
  cases: [
    {
      caseIndex: 0,
      status: "pass",
      title: "Sign in",
      regressionCount: 0,
      usedSyntheticMockData: false,
      mockedBackend: false,
    },
  ],
});

const summarise = (
  runResult: AgentSwarmRunResponse | null,
  extra: Partial<Parameters<typeof summariseRun>[0]> = {},
) =>
  summariseRun({
    agenticRunId: "run-1",
    runUrl: "https://app.example.test/runs/run-1",
    result: runResult,
    blockedLocalPorts: [],
    ...extra,
  });

describe("summariseRun", () => {
  it.each<[string, AgentSwarmRunResponse | null, string, number, string]>([
    [
      "every flow passed",
      result({ caseCounts: counts({ pass: 3 }) }),
      "passed",
      0,
      "All 3 flows passed.",
    ],
    [
      "passes with skips",
      result({ caseCounts: counts({ pass: 2, skipped: 1 }) }),
      "passed",
      0,
      "2 of 3 flows passed; 1 skipped.",
    ],
    [
      "a flow failed",
      result({ caseCounts: counts({ pass: 1, fail: 1, blocked: 1 }) }),
      "failed",
      1,
      "1 of 3 flows failed.",
    ],
    [
      "a flow was blocked",
      result({ caseCounts: counts({ pass: 1, blocked: 1 }) }),
      "blocked",
      2,
      "1 of 2 flows was blocked.",
    ],
    [
      "flows didn't finish",
      result({ caseCounts: counts({ pass: 1, notStarted: 1, running: 1 }) }),
      "incomplete",
      2,
      "2 of 3 flows didn't finish.",
    ],
    [
      "no flows ran",
      result({ caseCounts: counts({}) }),
      "incomplete",
      2,
      "The run finished without running any flows.",
    ],
    [
      "nothing was testable",
      result({
        notTestable: {
          category: "docs-or-config",
          reason: "Only docs changed",
        },
      }),
      "not-testable",
      0,
      "Nothing to test: Only docs changed",
    ],
    [
      "the run timed out",
      result({ status: "timedOut", caseCounts: counts({ pass: 1 }) }),
      "incomplete",
      2,
      "The run timed out.",
    ],
    [
      "the run failed",
      result({ status: "failed", errorMessage: "Planner crashed" }),
      "incomplete",
      2,
      "The run failed: Planner crashed",
    ],
    [
      "the run was cancelled",
      result({ status: "cancelled" }),
      "cancelled",
      2,
      "The run was cancelled.",
    ],
    ["there's no result", null, "incomplete", 2, "The run didn't finish."],
  ])("%s", (_, runResult, outcome, exitCode, message) => {
    expect(summarise(runResult)).toMatchObject({ outcome, exitCode, message });
  });

  it("reports a failed flow even when the run was interrupted", () => {
    expect(
      summarise(result({ caseCounts: counts({ fail: 1, running: 1 }) }), {
        interruption: { outcome: "cancelled", message: "Stopped by you." },
      }),
    ).toMatchObject({ outcome: "failed", exitCode: 1 });
  });

  it("reports the interruption over an unfinished result", () => {
    expect(
      summarise(result({ caseCounts: counts({ pass: 1 }) }), {
        interruption: {
          outcome: "incomplete",
          message: "Lost the connection.",
        },
      }),
    ).toMatchObject({
      outcome: "incomplete",
      exitCode: 2,
      message: "Lost the connection.",
    });
    expect(
      summarise(null, {
        interruption: { outcome: "cancelled", message: "Stopped by you." },
      }),
    ).toMatchObject({
      outcome: "cancelled",
      exitCode: 2,
      message: "Stopped by you.",
    });
  });

  it("carries the flows, counts, status and blocked ports for --json", () => {
    expect(
      summarise(result({ caseCounts: counts({ pass: 1 }) }), {
        blockedLocalPorts: [5173],
      }),
    ).toEqual({
      agenticRunId: "run-1",
      runUrl: "https://app.example.test/runs/run-1",
      blockedLocalPorts: [5173],
      outcome: "passed",
      exitCode: 0,
      message: "The 1 flow passed.",
      status: "succeeded",
      counts: counts({ pass: 1 }),
      flows: [{ caseIndex: 0, title: "Sign in", status: "pass" }],
    });
  });

  it("uses the documented exit codes", () => {
    expect(SWARM_LOCAL_EXIT_CODES).toEqual({
      passed: 0,
      failed: 1,
      incomplete: 2,
      usage: 3,
    });
  });
});
