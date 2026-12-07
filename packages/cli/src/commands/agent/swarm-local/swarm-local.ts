import {
  type HelloMessage,
  type ProgressMessage,
  RELAY_PROTOCOL_VERSION,
} from "@alwaysmeticulous/agent-swarm-relay-protocol";
import {
  type AgentSwarmRunProcessingResponse,
  type AgentSwarmRunResponse,
  type CreateConnectedAgentSwarmRunParams,
  type CreateConnectedAgentSwarmRunResponse,
  isAgentSwarmRunProcessingResponse,
  isFetchError,
} from "@alwaysmeticulous/client";
import {
  LocalSourceBackend,
  type LocalGitState,
  type SourceBackend,
} from "@alwaysmeticulous/local-source";
import { toAuthFailureCliUserError } from "../../../utils/handle-auth-failure";
import {
  type ConnectorSessionEnd,
  ConnectorSession,
} from "./connector-session";
import {
  createForwardAllowlist,
  type ForwardAllowlist,
  type HostLookup,
  unforwardablePort,
} from "./forward-allowlist";
import { type PreflightApi, runPreflight } from "./preflight";
import type { RelayTimings } from "./relay-connection";
import { type SwarmLocalSummary, summariseRun } from "./run-outcome";
import { createRunProgressNotices } from "./run-progress";
import {
  MAX_DESCRIPTION_LENGTH,
  parseSwarmLocalOptions,
  readDescriptionFile,
  type SwarmLocalOptions,
  SwarmLocalRetryLaterError,
  SwarmLocalUsageError,
} from "./swarm-local-options";

export interface SwarmLocalApi extends PreflightApi {
  createRun: (
    params: CreateConnectedAgentSwarmRunParams,
  ) => Promise<CreateConnectedAgentSwarmRunResponse>;
  getRun: (
    agenticRunId: string,
  ) => Promise<AgentSwarmRunResponse | AgentSwarmRunProcessingResponse>;
}

export interface SwarmLocalOutput {
  /** Progress and diagnostics, on stderr. */
  notice: (line: string) => void;
  /** The final result, on stdout. */
  result: (summary: SwarmLocalSummary, flowsAlreadyShown: boolean) => void;
}

export type StopSignal = "SIGINT" | "SIGTERM" | "SIGHUP";

interface SignalSource {
  on: (signal: StopSignal, handler: () => void) => void;
  off: (signal: StopSignal, handler: () => void) => void;
}

export interface SwarmLocalDeps {
  api: SwarmLocalApi;
  output: SwarmLocalOutput;
  signals: SignalSource;
  repoDir: string;
  cliVersion: string;
  resolveGitState: (repoDir: string) => Promise<LocalGitState>;
  createSourceBackend?: (gitState: LocalGitState) => SourceBackend;
  /** Called on a second stop signal, when cleanly stopping is taking too long. */
  forceExit?: () => void;
  lookup?: HostLookup;
  timings?: RelayTimings;
  /** How often the backend is asked whether the run has finished. */
  statusPollIntervalMs?: number;
  resultPoll?: { intervalMs: number; timeoutMs: number };
}

const STOP_SIGNALS: StopSignal[] = ["SIGINT", "SIGTERM", "SIGHUP"];
const DEFAULT_STATUS_POLL_INTERVAL_MS = 30_000;
const DEFAULT_RESULT_POLL = { intervalMs: 10_000, timeoutMs: 5 * 60_000 };
const TERMINAL_CASE_STATUSES = new Set(["pass", "fail", "blocked", "skipped"]);

/**
 * `meticulous agent swarm-local`: preflight, create a connected run, then
 * serve its worker from this machine until the run ends. Returns the exit
 * code; usage and preflight problems throw `SwarmLocalUsageError`, and a run
 * that can't start yet throws `SwarmLocalRetryLaterError`.
 */
export const runSwarmLocal = async (
  options: SwarmLocalOptions,
  deps: SwarmLocalDeps,
): Promise<number> => {
  const { output } = deps;
  const settings = parseSwarmLocalOptions(options);
  const allowlist = createForwardAllowlist({
    appPort: settings.appPort,
    allowPorts: settings.allowPorts,
    allowHosts: settings.allowHosts,
  });

  const preflight = await runPreflight({
    api: deps.api,
    project: options.project,
    appUrl: settings.appUrl,
    allowlist,
    repoDir: deps.repoDir,
    resolveGitState: deps.resolveGitState,
    reporter: { passed: (line) => output.notice(`✓ ${line}`) },
    ...(deps.lookup ? { lookup: deps.lookup } : {}),
  });
  const { gitState } = preflight;
  if (preflight.untrackedFiles.length > 0) {
    output.notice(describeUntrackedFiles(preflight.untrackedFiles));
  }
  output.notice(
    `The cloud agent can reach everything served on ${describeForwarding(allowlist)}, not just your app's pages: forward only what you're happy for it to read.`,
  );
  const sourceBackend =
    deps.createSourceBackend?.(gitState) ??
    new LocalSourceBackend(gitState.repoRoot, gitState.baseSha);
  const description =
    settings.descriptionFile == null
      ? settings.description
      : await readDescriptionFile({
          path: settings.descriptionFile,
          repoRoot: gitState.repoRoot,
          sourceBackend,
        });
  const intentSource =
    description != null
      ? "description"
      : gitState.commitSubjects.length > 0
        ? "commits"
        : "none";
  if (intentSource === "none") {
    output.notice(
      "No --description and no commits since the base: the agents have only the diff to work out what the change is for.",
    );
  }

  const created = await deps.api
    .createRun({
      projectId: preflight.project.id,
      commitSha: gitState.headSha,
      appUrl: settings.appUrl.href,
      ssr: false,
      local: {
        branch: gitState.branch,
        baseSha: gitState.baseSha,
        dirty: gitState.dirty,
        intentSource,
        network: settings.network,
        maxParallelCases: settings.parallelism,
        maxCases: settings.maxFlows,
      },
      ...(settings.continueFrom == null
        ? {}
        : { continueFrom: settings.continueFrom }),
    })
    .catch(toCreateRunError);
  output.notice(`Run: ${created.runUrl}`);
  for (const warning of created.warnings ?? []) {
    output.notice(warning);
  }
  output.notice(
    "Keep this machine awake and this command running until the run finishes: sleeping or stopping it ends the run. On macOS, run it under `caffeinate -i` to prevent idle sleep (closing the lid still ends the run).",
  );

  const hello: HelloMessage = {
    type: "hello",
    role: "connector",
    protocolVersion: RELAY_PROTOCOL_VERSION,
    clientVersion: deps.cliVersion.slice(0, 64),
    os: process.platform,
    ports: [...allowlist.ports].sort((a, b) => a - b),
    hosts: [...allowlist.hosts].sort(),
    capabilities: [],
    intent: {
      ...(description == null
        ? {}
        : { description: description.slice(0, MAX_DESCRIPTION_LENGTH) }),
      commitSubjects: gitState.commitSubjects
        .slice(0, 50)
        .map((subject) => subject.slice(0, 1024)),
    },
  };

  const blockedLocalPorts = new Set<number>();
  let caseProgressShown = false;
  let workerConnected = false;
  const showRunProgress = createRunProgressNotices({
    parallelism: settings.parallelism,
    notice: output.notice,
  });
  const session = new ConnectorSession({
    relayUrl: created.relayUrl,
    connectorToken: created.connectorToken,
    hello,
    allowlist,
    sourceBackend,
    ...(deps.lookup ? { lookup: deps.lookup } : {}),
    ...(deps.timings ? { timings: deps.timings } : {}),
    events: {
      onConnected: (reconnected) =>
        output.notice(
          reconnected
            ? "Reconnected to the relay."
            : `Connected. Forwarding ${describeForwarding(allowlist)}. Waiting for the cloud worker…`,
        ),
      onDisconnected: ({ message, deadlineMs }) =>
        output.notice(
          `${message}. Reconnecting for up to ${secondsUntil(deadlineMs)}s…`,
        ),
      onWorkerConnected: () => {
        workerConnected = true;
        output.notice("The cloud worker connected.");
      },
      onWorkerDisconnected: (deadlineMs) =>
        output.notice(
          deadlineMs == null
            ? "The cloud worker disconnected; waiting for it to come back…"
            : `The cloud worker disconnected; waiting up to ${secondsUntil(deadlineMs)}s for it to come back…`,
        ),
      onProgress: (progress) => {
        if (isCaseResult(progress)) {
          caseProgressShown = true;
        }
        const line = formatProgress(progress);
        if (line != null) {
          output.notice(line);
        }
      },
      onBlockedLocalPort: (port) => {
        if (blockedLocalPorts.has(port) || unforwardablePort(port) != null) {
          return;
        }
        blockedLocalPorts.add(port);
        output.notice(`blocked port ${port}; rerun with --allowPort ${port}`);
      },
      onRelayError: (message) => output.notice(message),
      ...(options.verbose ? { onVerbose: output.notice } : {}),
    },
  });

  let stopping = false;
  const onStopSignal = () => {
    if (stopping) {
      deps.forceExit?.();
      return;
    }
    stopping = true;
    output.notice("Stopping: cancelling the run and closing connections…");
    void session.stop("The developer stopped the connector");
  };
  for (const signal of STOP_SIGNALS) {
    deps.signals.on(signal, onStopSignal);
  }
  const statusTimer = setInterval(() => {
    void deps.api
      .getRun(created.agenticRunId)
      .then((response) => {
        if (!isAgentSwarmRunProcessingResponse(response)) {
          session.markRunEnded();
        } else if (workerConnected && !stopping) {
          showRunProgress(response.message);
        }
      })
      .catch(() => undefined);
  }, deps.statusPollIntervalMs ?? DEFAULT_STATUS_POLL_INTERVAL_MS);

  let end: ConnectorSessionEnd;
  try {
    end = await session.run();
  } finally {
    clearInterval(statusTimer);
    for (const signal of STOP_SIGNALS) {
      deps.signals.off(signal, onStopSignal);
    }
  }

  const interruption = describeInterruption(end);
  const result = await readResult({
    getRun: () => deps.api.getRun(created.agenticRunId),
    wait: interruption == null || end.kind === "worker-cancelled",
    poll: deps.resultPoll ?? DEFAULT_RESULT_POLL,
    notice: output.notice,
  });
  const summary = summariseRun({
    agenticRunId: created.agenticRunId,
    runUrl: created.runUrl,
    result,
    ...(interruption == null ? {} : { interruption }),
    blockedLocalPorts: [...blockedLocalPorts].sort((a, b) => a - b),
  });
  output.result(summary, caseProgressShown);
  return summary.exitCode;
};

const describeInterruption = (
  end: ConnectorSessionEnd,
): { outcome: "cancelled" | "incomplete"; message: string } | undefined => {
  switch (end.kind) {
    case "run-ended":
      return undefined;
    case "worker-cancelled":
      return {
        outcome: "cancelled",
        message: `The run was cancelled: ${end.reason}`,
      };
    case "interrupted":
      return end.cancelSent
        ? {
            outcome: "cancelled",
            message: "You stopped the connector, so the run was cancelled.",
          }
        : {
            outcome: "incomplete",
            message:
              "You stopped the connector before it reached the relay, so the cloud run couldn't be told to stop; it ends once it times out without the connector.",
          };
    case "incompatible-worker":
      return { outcome: "incomplete", message: end.message };
    case "relay":
      switch (end.end.kind) {
        case "peer-gone":
          return {
            outcome: "incomplete",
            message:
              "The cloud worker disconnected and didn't come back, so the run ended early.",
          };
        case "lost":
          return {
            outcome: "incomplete",
            message: `Lost the connection to the relay for too long (${end.end.message}), so the run ends as disconnected.`,
          };
        case "refused":
          return { outcome: "incomplete", message: `${end.end.message}.` };
        case "closed":
          return { outcome: "incomplete", message: "The connector closed." };
      }
  }
};

const readResult = async ({
  getRun,
  wait,
  poll,
  notice,
}: {
  getRun: () => Promise<
    AgentSwarmRunResponse | AgentSwarmRunProcessingResponse
  >;
  wait: boolean;
  poll: { intervalMs: number; timeoutMs: number };
  notice: (line: string) => void;
}): Promise<AgentSwarmRunResponse | null> => {
  const deadline = Date.now() + (wait ? poll.timeoutMs : 0);
  let announced = false;
  for (;;) {
    try {
      const response = await getRun();
      if (!isAgentSwarmRunProcessingResponse(response)) {
        return response;
      }
      if (wait && !announced) {
        announced = true;
        notice("Waiting for the run's results…");
      }
    } catch (error) {
      if (!wait) {
        return null;
      }
      notice(
        `Could not read the run's results yet: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
    if (Date.now() + poll.intervalMs > deadline) {
      return null;
    }
    await new Promise((resolve) => setTimeout(resolve, poll.intervalMs));
  }
};

const isCaseResult = (progress: ProgressMessage): boolean =>
  progress.caseId != null &&
  progress.status != null &&
  TERMINAL_CASE_STATUSES.has(progress.status);

const formatProgress = (progress: ProgressMessage): string | null => {
  if (progress.text.trim() === "") {
    return null;
  }
  if (!isCaseResult(progress)) {
    return progress.text;
  }
  return `  ${statusGlyph(progress.status ?? "")} ${progress.text}`;
};

export const statusGlyph = (status: string): string => {
  switch (status) {
    case "pass":
      return "✓";
    case "fail":
      return "✗";
    case "blocked":
      return "!";
    default:
      return "-";
  }
};

const describeForwarding = (allowlist: ForwardAllowlist): string => {
  const ports = [...allowlist.ports].sort((a, b) => a - b);
  const targets = ports.map((port) => `localhost:${port}`);
  if (allowlist.hosts.size > 0) {
    targets.push(
      `${[...allowlist.hosts].sort().join(", ")} on ${ports.length === 1 ? "that port" : "those ports"}`,
    );
  }
  return targets.join(", ");
};

const MAX_UNTRACKED_FILES_NAMED = 5;

const describeUntrackedFiles = (paths: string[]): string => {
  const named = paths.slice(0, MAX_UNTRACKED_FILES_NAMED).join(", ");
  const more = paths.length - MAX_UNTRACKED_FILES_NAMED;
  return `The agents can also read ${paths.length} untracked ${paths.length === 1 ? "file" : "files"}: ${named}${more > 0 ? ` and ${more} more` : ""}. Delete, commit or gitignore any you don't want sent to Meticulous.`;
};

const secondsUntil = (deadlineMs: number): number =>
  Math.max(Math.round((deadlineMs - Date.now()) / 1000), 0);

const toCreateRunError = (error: unknown): never => {
  const authFailure = toAuthFailureCliUserError(error);
  if (authFailure != null) {
    throw new SwarmLocalUsageError(authFailure.message);
  }
  if (isFetchError(error)) {
    const status = error.response?.status;
    if (status === 429) {
      throw new SwarmLocalRetryLaterError(
        `Could not start the run right now: ${
          serverMessage(error) ??
          "another connected run is starting for this project, or a connected-run limit is reached; try again in a moment"
        }`,
      );
    }
    if (status != null && status >= 400 && status < 500) {
      throw new SwarmLocalUsageError(
        `Could not start the run: ${serverMessage(error) ?? `HTTP ${status}`}`,
      );
    }
    if (status === 503) {
      throw new SwarmLocalRetryLaterError(
        `Connected runs are unavailable right now: ${serverMessage(error) ?? "try again later"}`,
      );
    }
  }
  throw error;
};

const serverMessage = (error: {
  response?: { data?: unknown } | undefined;
}): string | null => {
  const message = (error.response?.data as { message?: unknown } | undefined)
    ?.message;
  if (typeof message === "string") {
    return message;
  }
  if (Array.isArray(message)) {
    return message.map(String).join("; ");
  }
  return null;
};
