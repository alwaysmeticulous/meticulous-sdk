import type {
  AgentSwarmCaseCounts,
  AgentSwarmRunResponse,
  AgentSwarmRunStatus,
} from "@alwaysmeticulous/client";

/**
 * `agent swarm-local` exits with a code a coding agent can act on without
 * parsing its output.
 */
export const SWARM_LOCAL_EXIT_CODES = {
  passed: 0,
  failed: 1,
  /**
   * A flow was blocked, the run didn't finish, or it couldn't start right now
   * (another run starting, a connected-run limit, or the service unavailable):
   * try again later.
   */
  incomplete: 2,
  /** A usage or preflight error: nothing was tested. */
  usage: 3,
} as const;

type SwarmLocalOutcome =
  | "passed"
  | "not-testable"
  | "failed"
  | "blocked"
  | "incomplete"
  | "cancelled";

interface SwarmLocalFlow {
  caseIndex: number;
  title: string;
  status: string;
  blockedBy?: string;
  outcomeSummary?: string;
}

/** The final summary: one line in human mode, this object with `--json`. */
export interface SwarmLocalSummary {
  outcome: SwarmLocalOutcome;
  exitCode: number;
  message: string;
  agenticRunId: string;
  runUrl: string;
  status?: AgentSwarmRunStatus;
  counts?: AgentSwarmCaseCounts;
  flows?: SwarmLocalFlow[];
  /** `localhost` ports the browser needed but the connector didn't forward. */
  blockedLocalPorts?: number[];
}

/**
 * Maps how the run ended to the exit code. Any failed flow wins, since it's
 * the most actionable; then anything short of every flow passing is a 2.
 */
export const summariseRun = ({
  agenticRunId,
  runUrl,
  result,
  interruption,
  blockedLocalPorts,
}: {
  agenticRunId: string;
  runUrl: string;
  /** Null when no finished result could be read. */
  result: AgentSwarmRunResponse | null;
  /** Why the connector stopped before the run ended on its own, if it did. */
  interruption?: { outcome: "cancelled" | "incomplete"; message: string };
  blockedLocalPorts: number[];
}): SwarmLocalSummary => {
  const base = {
    agenticRunId,
    runUrl,
    ...(blockedLocalPorts.length > 0 ? { blockedLocalPorts } : {}),
  };
  if (result == null) {
    return {
      ...base,
      outcome: interruption?.outcome ?? "incomplete",
      exitCode: SWARM_LOCAL_EXIT_CODES.incomplete,
      message: interruption?.message ?? "The run didn't finish.",
    };
  }
  const withResult = {
    ...base,
    status: result.run.status,
    ...(result.counts == null ? {} : { counts: result.counts }),
    flows: result.cases.map(toFlow),
  };
  const counts = result.counts;
  const total = counts?.total ?? result.cases.length;

  if (counts != null && counts.fail > 0) {
    return {
      ...withResult,
      outcome: "failed",
      exitCode: SWARM_LOCAL_EXIT_CODES.failed,
      message: `${counts.fail} of ${total} ${plural(total, "flow")} failed.`,
    };
  }
  if (interruption != null) {
    return {
      ...withResult,
      outcome: interruption.outcome,
      exitCode: SWARM_LOCAL_EXIT_CODES.incomplete,
      message: interruption.message,
    };
  }
  if (result.run.status !== "succeeded") {
    return {
      ...withResult,
      outcome: result.run.status === "cancelled" ? "cancelled" : "incomplete",
      exitCode: SWARM_LOCAL_EXIT_CODES.incomplete,
      message: `The run ${describeStatus(result.run.status)}${
        result.run.errorMessage == null ? "." : `: ${result.run.errorMessage}`
      }`,
    };
  }
  if (result.notTestable != null) {
    return {
      ...withResult,
      outcome: "not-testable",
      exitCode: SWARM_LOCAL_EXIT_CODES.passed,
      message: `Nothing to test: ${result.notTestable.reason}`,
    };
  }
  if (counts == null || total === 0) {
    return {
      ...withResult,
      outcome: "incomplete",
      exitCode: SWARM_LOCAL_EXIT_CODES.incomplete,
      message: "The run finished without running any flows.",
    };
  }
  if (counts.blocked > 0) {
    return {
      ...withResult,
      outcome: "blocked",
      exitCode: SWARM_LOCAL_EXIT_CODES.incomplete,
      message: `${counts.blocked} of ${total} ${plural(total, "flow")} ${counts.blocked === 1 ? "was" : "were"} blocked.`,
    };
  }
  const unfinished = counts.running + counts.notStarted;
  if (unfinished > 0) {
    return {
      ...withResult,
      outcome: "incomplete",
      exitCode: SWARM_LOCAL_EXIT_CODES.incomplete,
      message: `${unfinished} of ${total} ${plural(total, "flow")} didn't finish.`,
    };
  }
  return {
    ...withResult,
    outcome: "passed",
    exitCode: SWARM_LOCAL_EXIT_CODES.passed,
    message:
      counts.skipped > 0
        ? `${counts.pass} of ${total} ${plural(total, "flow")} passed; ${counts.skipped} skipped.`
        : total === 1
          ? "The 1 flow passed."
          : `All ${total} flows passed.`,
  };
};

const toFlow = (testCase: AgentSwarmRunResponse["cases"][number]) => ({
  caseIndex: testCase.caseIndex,
  title: testCase.title,
  status: testCase.status,
  ...(testCase.blockedBy == null ? {} : { blockedBy: testCase.blockedBy }),
  ...(testCase.outcomeSummary == null
    ? {}
    : { outcomeSummary: testCase.outcomeSummary }),
});

const describeStatus = (status: AgentSwarmRunStatus): string => {
  switch (status) {
    case "scheduled":
    case "running":
      return "is still running";
    case "succeeded":
      return "succeeded";
    case "failed":
      return "failed";
    case "timedOut":
      return "timed out";
    case "cancelled":
      return "was cancelled";
  }
};

const plural = (count: number, noun: string): string =>
  count === 1 ? noun : `${noun}s`;
