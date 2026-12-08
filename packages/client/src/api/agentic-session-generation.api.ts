import type {
  FlagOverrideInjectionRecord,
  SessionRelevance,
  FullStackConfig,
} from "@alwaysmeticulous/api";
import { getErrorCode } from "@alwaysmeticulous/common";
import { isFetchError, maybeEnrichFetchError } from "../errors";
import type { MeticulousClient } from "../types/client.types";
import type {
  ContainerEnvVariable,
  ProjectIdentifier,
} from "./project-deployments.api";
import { projectIdQuery } from "./project-deployments.api";

export interface RequestAgenticInstructionsUploadParams extends ProjectIdentifier {
  size: number;
}

export interface RequestAgenticInstructionsUploadResponse {
  uploadUrl: string;
  /** Server-minted id that ties the uploaded instructions to a later trigger. */
  instructionsId: string;
}

export interface AgenticContainerAppTarget {
  type: "container";
  /** The project-deployment row the upload created. The run is keyed by it. */
  projectDeploymentId: string;
  /**
   * The upload's id, dual-written during the deployment-id transition: a
   * backend not yet running the new launch API requires it and ignores
   * `projectDeploymentId`; the new backend prefers `projectDeploymentId`.
   * Drop once the new backend is deployed and old CLIs have aged out.
   */
  uploadId?: string | undefined;

  backendContainerDeploymentId?: string | undefined;
  /**
   * Staging backend the container reaches itself: its origin is injected into
   * the env var named by `backendUrlEnvVariable`, and any `proxyPaths` are
   * routed by the worker's same-origin app server. Mutually exclusive
   * with `backendContainerDeploymentId` and `enableLocalMocks`.
   */
  backend?: AgenticLiveBackend | undefined;
  /** Frontend runtime env variable receiving the backend origin. Defaults to METICULOUS_BACKEND_URL. */
  backendUrlEnvVariable?: string | undefined;
  /** Loopback fronting-server port when proxyPaths are configured. */
  appPort?: number | undefined;
  enableLocalMocks?: boolean | undefined;
  containerPort?: number | undefined;
  containerEnv?: ContainerEnvVariable[] | undefined;
  containerHealthCheckEndpoint?: string | undefined;
  /**
   * Run full-stack: the databases and services the config declares start
   * beside the container, and its outbound calls are intercepted. Mutually
   * exclusive with `backend`, `backendContainerDeploymentId` and
   * `enableLocalMocks`.
   */
  fullStack?: FullStackConfig | undefined;
}

/** @deprecated Use AgenticLiveBackend. */
export type AgenticAssetsBackend = AgenticLiveBackend;

export interface AgenticLiveBackend {
  url: string;
  /**
   * Login credentials and options for the project's configured login flow,
   * keyed by the camelCased METICULOUS_STAGING_* env var suffix (e.g.
   * METICULOUS_STAGING_TOTP_SECRET becomes totpSecret). Opaque to the CLI and
   * launch API — only the worker's login flow interprets keys, so new login
   * options ship without a CLI release. Every value is treated as a secret.
   */
  loginOptions?: Record<string, string> | undefined;
  proxyPaths?: string[] | undefined;
}

export interface AgenticAssetsAppTarget {
  type: "assets";
  /** The project-deployment row the upload created. The run is keyed by it. */
  projectDeploymentId: string;
  /**
   * The upload's id, dual-written during the deployment-id transition; see
   * `AgenticContainerAppTarget.uploadId`.
   */
  assetsUploadId?: string | undefined;
  backend?: AgenticLiveBackend | undefined;
  /** Backend container deployment in the same project. Mutually exclusive with `backend`. */
  backendContainerDeploymentId?: string | undefined;
  /**
   * Port to serve the uploaded frontend on. Assets targets only; the worker
   * defaults to 8000 when omitted.
   */
  appPort?: number | undefined;
}

/**
 * A build already uploaded with `meticulous agent upload-build`, named by the
 * deployment id it printed. The backend reads whether it is assets or a
 * container (and a container's port, env and health check) from the upload.
 */
export interface AgenticDeploymentAppTarget {
  type: "deployment";
  projectDeploymentId: string;
  /** Container deployments only. */
  enableLocalMocks?: boolean | undefined;
  /**
   * Container deployments only: run full-stack, as for
   * `AgenticContainerAppTarget.fullStack`.
   */
  fullStack?: FullStackConfig | undefined;
}

/**
 * A public HTTPS URL the customer serves itself, loaded directly by the run's
 * browser. No build is uploaded and no deployment row is required.
 */
export interface AgenticUrlAppTarget {
  type: "url";
  url: string;
  /**
   * An explicit base preview URL to compare against, with the launch's
   * baseSha naming the revision it serves. Row-less, like the head URL.
   */
  baseUrl?: string | undefined;
}

export type AgenticAppTarget =
  | AgenticContainerAppTarget
  | AgenticAssetsAppTarget
  | AgenticDeploymentAppTarget
  | AgenticUrlAppTarget;

export interface AgentSwarmEgressRule {
  type: "allow" | "deny";
  domains?: string[];
  ipRanges?: string[];
  ports?: number[];
}

/**
 * Which Agent swarm a run belongs to. `preview-url` runs drive a live preview
 * that serves every path (an assets target whose staging backend proxies `/`)
 * and are configured, reported and superseded apart from regular runs.
 */
export type AgentSwarmRunKind = "regular" | "preview-url" | "full-stack";

export interface CompleteAgenticSessionGenerationParams extends ProjectIdentifier {
  /** `regular` when absent. */
  swarmKind?: AgentSwarmRunKind;
  /** Extra browser egress rules for this launch, after the project's saved rules. */
  egressRules?: AgentSwarmEgressRule[];
  /** Overrides the project's Agent swarm host-rewrite regex for this launch. */
  hostRewriteRegex?: string;
  /**
   * Whether a case blocked on the live backend (for example by a backend setup
   * issue) may retry with mocked API responses. The project's setting when
   * absent.
   */
  mockFallback?: boolean;
  commitSha: string;
  /** Server-minted id of instructions uploaded for this trigger, if any. */
  instructionsId?: string;
  appTarget?: AgenticAppTarget | undefined;
  /**
   * Projects without a hosting provider only: the uploaded source bundle (see
   * `requestAgentSwarmSourceBundleUpload`) the run reads the diff and source
   * from. Requires `baseSha`.
   */
  sourceBundleId?: string;
  /**
   * The revision a URL app target's `baseUrl` serves, or (for projects without
   * a hosting provider) the commit the uploaded source is diffed against.
   */
  baseSha?: string;
  /**
   * Projects without a hosting provider only: the session-replay test run of
   * the head build, whose base build the run compares against.
   */
  headTestRunId?: string;
}

export interface CompleteAgenticSessionGenerationResponse {
  /** The backend-minted id for the launched agentic session generation run. */
  agenticRunId?: string;
  /**
   * The launched run's kind. Absent from backends that predate run kinds,
   * which launch every run as a regular one.
   */
  swarmKind?: AgentSwarmRunKind;
  message?: string;
  /**
   * True when the backend accepted the app target's `fullStack` config. A
   * backend that predates full-stack runs ignores the config and omits this.
   */
  fullStack?: boolean;
}

export const requestAgenticInstructionsUpload = async ({
  client,
  projectId,
  ...body
}: RequestAgenticInstructionsUploadParams & {
  client: MeticulousClient;
}): Promise<RequestAgenticInstructionsUploadResponse> => {
  const { data } = await client.post<RequestAgenticInstructionsUploadResponse>(
    "agentic-session-generation/request-instructions-upload",
    body,
    projectIdQuery(projectId),
  );
  return data;
};

export const completeAgenticSessionGeneration = async ({
  client,
  projectId,
  ...body
}: CompleteAgenticSessionGenerationParams & {
  client: MeticulousClient;
}): Promise<CompleteAgenticSessionGenerationResponse> => {
  const { data } = await client.post<CompleteAgenticSessionGenerationResponse>(
    "agentic-session-generation/launch",
    body,
    projectIdQuery(projectId),
  );
  return data;
};

export type AgenticRunResultCaseOutcome =
  | "pass"
  | "fail"
  | "blocked"
  | "skipped";

export type AgenticRunBlockedBy = "application" | "environment";

export type AgenticRunBlockedReason = "donor-session-missing";

/**
 * Why the independent check found a failure the application blocked was not
 * the pull request's: `existing-bug`, a defect the app already had before the
 * change; `existing-intended`, existing behaviour the source shows is
 * deliberate; `app-prerequisite`, a state or code path the test needed that
 * the app does not have. Judged from the source; nothing reruns the base.
 */
export const AGENTIC_RUN_NOT_CAUSED_BY_CHANGE_REASONS = [
  "existing-bug",
  "existing-intended",
  "app-prerequisite",
] as const;

export type AgenticRunNotCausedByChange =
  (typeof AGENTIC_RUN_NOT_CAUSED_BY_CHANGE_REASONS)[number];

export const AGENTIC_RUN_SETUP_ISSUE_CATEGORIES = [
  "missingTestData",
  "testUserPermissions",
  "featureFlag",
  "authentication",
  "backendError",
  "externalDependency",
  "other",
] as const;

export type AgenticRunSetupIssueCategory =
  (typeof AGENTIC_RUN_SETUP_ISSUE_CATEGORIES)[number];

/**
 * Deployment or project setup that prevented a live-backend case from being
 * evaluated. Present only on blocked cases; product defects and test-harness
 * limitations are not setup issues.
 */
export interface AgenticRunSetupIssue {
  category: AgenticRunSetupIssueCategory;
  /** Concise name of the missing or unhealthy prerequisite. */
  summary: string;
  /** Concrete observation showing that prerequisite prevented the flow. */
  evidence: string;
  /** Action the project owner can take to make the flow testable. */
  suggestedFix: string;
}

/**
 * A live-backend case that the test environment's setup blocked, retried once
 * with the browser's API traffic served from recorded sessions. When
 * `completed`, the case's outcome, steps and evidence are the mocked
 * attempt's, so the backend was not tested; otherwise the mocked attempt
 * produced no report and the case keeps the live attempt's result.
 */
export interface AgenticRunMockFallback {
  completed: boolean;
  /** The blocked live-backend attempt. */
  liveAttempt: {
    outcomeSummary?: string;
    blockedBy?: AgenticRunBlockedBy;
    setupIssue: AgenticRunSetupIssue;
    /**
     * Set when the live attempt ran on this earlier commit: this run skipped
     * the live backend because the case's last mocked retry passed.
     */
    commitSha?: string;
    /**
     * The live attempt's full report (steps, sessions, timeline facts), so its
     * run can still be inspected. Set only when the mocked retry reported and
     * the live attempt ran in this run.
     */
    report?: Omit<AgenticRunResultCase, "mockFallback">;
  };
}

export type AgenticRunResultCaseTag = "happy-path" | "edge-case" | "regression";

export const AGENTIC_RUN_NOT_TESTABLE_CATEGORIES = [
  "infrastructure",
  "build-or-tooling",
  "backend-only",
  "docs-or-config",
  "no-reachable-ui",
  /** The commit under test has no pull request, so there is no diff to review. */
  "no-diff",
] as const;

export type AgenticRunNotTestableCategory =
  (typeof AGENTIC_RUN_NOT_TESTABLE_CATEGORIES)[number];

/** Why a PR review intentionally completed without executing browser flows. */
export interface AgenticRunNotTestable {
  category: AgenticRunNotTestableCategory;
  reason: string;
}

/**
 * Outcome of a single step. A case's outcome is derived from its steps'
 * outcomes: any failed step fails the case, otherwise any blocked step blocks
 * it, otherwise it passes.
 */
export type AgenticRunStepOutcome = Exclude<
  AgenticRunResultCaseOutcome,
  "skipped"
>;

export type AgenticRunStepKind =
  | "navigate"
  | "click"
  | "input"
  | "assert"
  | "other";

/** A rectangle as fractions of an image's width and height. */
export interface AgenticRunChangedRegion {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * The region of a step's screenshot the reviewer should focus on, in CSS
 * pixels relative to the top-left of the viewport screenshot. Inferred by the
 * worker from a live DOM element's bounding box — never supplied as coordinates
 * by the model.
 */
export interface AgenticRunHighlightRegion {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Resolved element-child paths in rrweb's replay document. */
  elementPaths?: number[][];
}

/**
 * The part of a step's URL that is the step's evidence, as a half-open character
 * range `[start, end)`. Offsets are into the sanitized route group, since raw
 * URLs are never persisted.
 */
export interface AgenticRunUrlHighlightRange {
  start: number;
  end: number;
}

/** Timing facts captured by the worker, without screenshots, selectors, or key values. */
export interface AgenticRunPlaybackAction {
  actionId: number;
  kind: string;
  sessionId: string;
  startTimestampMs: number;
  endTimestampMs: number;
}

/** A single step the agent took while running a case. */
export interface AgenticRunResultStep {
  /** What the step did, e.g. "Click the 'Schedule for later' switch". */
  description: string;
  kind?: AgenticRunStepKind;
  /** How the step went. Absent on blobs from older workers. */
  outcome?: AgenticRunStepOutcome;
  /** This leading step only got the app into position for the case. */
  setup?: boolean;
  /**
   * Plain-English explanation of why a failed or blocked step went that way,
   * written for a reader who has not seen the test. Absent on passing steps
   * and on blobs from older workers.
   */
  reason?: string;
  /** Extra detail, e.g. the selector used or the exact text asserted. */
  detail?: string;
  /** Browser actions from the testcase execution that produced this step. */
  actionIds?: number[];
  /** Ordered captured actions; new worker results always include this, including an empty list. */
  playbackActions?: AgenticRunPlaybackAction[];
  /** Recorded session containing the linked actions, when they share one. */
  sessionId?: string;
  /** Epoch timestamp when the first linked action began executing. */
  startTimestampMs?: number;
  /**
   * Epoch timestamp of the frame the step's after evidence was captured from —
   * the one a player must freeze on for `highlightRegion` to ring the element
   * it was measured around. That is the last linked action's post-action
   * capture, or the step's explicit `screenshotPath` when it cites one, since
   * those are taken once the page has settled and can be seconds later.
   */
  endTimestampMs?: number;
  /**
   * Epoch timestamp the step's own actions finished at, present only when
   * `endTimestampMs` was pushed out past them to reach an explicit
   * verification screenshot. Everything between the two is a settle wait the
   * step did not act during, so a player can play the action at its own pace
   * and skip the wait rather than stretching one over the other.
   */
  actionEndTimestampMs?: number;
  /** Screenshot immediately before the first linked browser action. */
  beforeScreenshotPath?: string;
  /** Canonical route group for the pre-action screenshot. */
  beforeScreenshotRouteGroup?: string;
  /**
   * Worker-internal selector choosing the per-step highlight for an explicit
   * before screenshot. Use "none" to explicitly leave a step unhighlighted
   * when the screenshot measured multiple selectors. Removed before the result
   * blob is persisted.
   */
  beforeHighlight?: string;
  /** Screenshot immediately after the last linked browser action. */
  afterScreenshotPath?: string;
  /** Canonical route group for the post-action screenshot. */
  afterScreenshotRouteGroup?: string;
  /** Target region measured in the before frame. */
  beforeHighlightRegion?: AgenticRunHighlightRegion;
  /** Target region measured in the after frame. */
  afterHighlightRegion?: AgenticRunHighlightRegion;
  /**
   * Workdir-relative artifact path of a screenshot taken at this step (as
   * returned by the test facade's `page.screenshot`), e.g.
   * "artifacts/run-3/booked.png". Resolvable to a download URL via the run's
   * `artifactDownloadUrls` GraphQL field once the worker has uploaded it.
   */
  screenshotPath?: string;
  /** Canonical route group for this explicit screenshot. */
  screenshotRouteGroup?: string;
  /**
   * Worker-internal selector choosing the per-step highlight for an explicit
   * result screenshot. Use "none" to explicitly leave a step unhighlighted
   * when the screenshot measured multiple selectors. Removed before the result
   * blob is persisted.
   */
  highlight?: string;
  /**
   * Worker-internal reason a passing or failing assertion is left without a
   * highlight, such as a result that fills the page. Removed before the result
   * blob is persisted.
   */
  noHighlightReason?: string;
  /**
   * Worker-internal substring of the step's URL the model wants highlighted.
   * Resolved into `urlHighlightRange`, then dropped before the blob is persisted.
   */
  urlHighlight?: string;
  /**
   * The part of the URL that is this step's evidence, indexing
   * `afterScreenshotRouteGroup` when present, else `screenshotRouteGroup`.
   */
  urlHighlightRange?: AgenticRunUrlHighlightRange;
  /** SHA-256 of the screenshot bytes, used to identify duplicate evidence. */
  screenshotContentHash?: string;
  /**
   * Legacy alias for `afterHighlightRegion`, retained for v1 readers and
   * explicit screenshots.
   */
  highlightRegion?: AgenticRunHighlightRegion;
  /**
   * @deprecated Prefer `beforeScreenshotPath`. Legacy pre-action screenshot from
   * workers that paired a single action frame with `screenshotPath` instead of
   * emitting `beforeScreenshotPath` / `afterScreenshotPath`.
   */
  legacyActionScreenshotPath?: string;
  /** @deprecated Prefer measuring highlights on `beforeScreenshotPath`. */
  legacyActionScreenshotContentHash?: string;
  /** @deprecated Prefer `beforeHighlightRegion`. */
  legacyActionHighlightRegion?: AgenticRunHighlightRegion;
}

/**
 * How tightly a case exercises this pull request's change, as distinct from
 * behaviour the change did not touch: `high` when the flow is almost entirely
 * about the changed behaviour, `medium` when parts of the flow are unrelated to
 * it, `low` when the flow is unrelated to the change or actively misleading
 * about it.
 */
export type AgenticRunCaseRelevance = "high" | "medium" | "low";

/**
 * A single user flow the agent exercised, with its outcome and the sessions it
 * recorded while running it. One agentic run produces many of these.
 */
export type AgenticCaseProvenance = "new" | "reused" | "repaired";

/**
 * The earlier pull-request case or saved testcase a case started from. A saved
 * testcase sets `testcaseId`, and sets `runId` and `caseIndex` only when it was
 * admitted from an earlier run's case (a human-authored flow's testcase has
 * neither). An earlier run's case always sets `runId` and `caseIndex`.
 */
export interface AgenticRunCaseAdoption {
  testcaseId?: string;
  runId?: string;
  caseIndex?: number;
  title: string;
  pullRequestNumber?: string;
  /** What the case agent changed from it, and why. */
  adaptation?: string;
}

/**
 * Where the mocked API responses backing a case's reported run came from.
 * Computed by the worker by diffing what mock.ts served against the recorded
 * exchanges it loaded — never declared by the agent. Present only on runs that
 * used local mocks and served at least one mocked response.
 */
export interface AgenticRunMockDataProvenance {
  /** Responses byte-equivalent (JSON-normalized) to a loaded recording. */
  recorded: number;
  /** Responses adapted from a loaded recording of the same endpoint. */
  modified: number;
  /** Synthetic responses with no loaded recording of the endpoint at all. */
  generated: number;
  /**
   * Result of the automatic strict recheck the worker runs when a case fails
   * while relying on modified/generated data: the test is re-run serving only
   * unaltered recorded responses. Present only on `fail` cases that used
   * synthetic data.
   */
  strictRecheck?: {
    /** Whether the recheck run executed at all. */
    performed: boolean;
    /**
     * Whether the failure reproduced on recorded-only data. Absent when the
     * recheck could not settle the question (e.g. required requests had no
     * recorded mock in strict mode).
     */
    reproduced?: boolean;
    /** Why the recheck did not run or could not settle the question. */
    note?: string;
  };
}

/**
 * How a backend request in a case's reported run went wrong: an HTTP error
 * response, a network failure before any response, a request that was still
 * open when the run ended, or one that answered unusually slowly.
 */
export type AgenticRunBackendFailureKind =
  | "http-error"
  | "network-error"
  | "hung"
  | "slow";

/** Requests to one endpoint that failed the same way during the reported run. */
export interface AgenticRunBackendFailure {
  kind: AgenticRunBackendFailureKind;
  method: string;
  /** `host/path`, never the query string. */
  endpoint: string;
  /** The HTTP status, for `http-error` and `slow`. */
  status?: number;
  /** The failure text, for `network-error`. */
  error?: string;
  count: number;
  /** Longest time a matching request took or, for `hung`, had been waiting. */
  maxDurationMs?: number;
  /**
   * Set when the failure is the app backend's own account of an outbound call
   * that passed through to a real service, reported from inside the app's
   * process rather than observed by the harness. Absent for the browser's
   * requests, which the harness observed.
   */
  reportedBy?: "app-backend";
}

/**
 * Worker-computed evidence from a case's reported run, never declared by the
 * agent. Lets a reviewer, or the failure checker, tell an application failure
 * from a backend or environment problem that happened during the run.
 */
export interface AgenticRunEvidence {
  /**
   * Data requests that failed, hung, or were very slow, most frequent first.
   * Excludes mock misses and requests the harness refused, which are reported
   * elsewhere. On runs that use local mocks, whose browser responses come from
   * mock.ts, only failures `reportedBy` the app backend are listed.
   */
  backendFailures: AgenticRunBackendFailure[];
  /** Total failing requests, including any beyond those listed. */
  backendFailureCount: number;
  /** Uncaught page errors and console errors/warnings, oldest first. */
  pageErrors: string[];
  /**
   * External hosts the run's egress policy refused on purpose, most refused
   * first. Excludes calls no recording covered (a missing mock, reported as
   * such) and fire-and-forget telemetry nothing on the page depends on.
   */
  blockedHosts?: AgenticRunBlockedHost[];
}

/** What the page asked a blocked host for, by Chromium resource type family. */
export type AgenticRunBlockedResourceKind =
  | "image"
  | "media"
  | "font"
  | "stylesheet"
  | "script"
  | "data"
  | "websocket"
  | "document";

/** One host the run's egress policy refused. */
export interface AgenticRunBlockedHost {
  /** `host[:port]`, never a path: a refused URL can carry an OAuth code. */
  host: string;
  kinds: AgenticRunBlockedResourceKind[];
  count: number;
}

/** How a case run ended mechanically; the verdict is the case's `outcome`. */
export type AgenticTimelineRunStatus =
  | "completed"
  | "failed"
  | "timed-out"
  | "cancelled"
  | "invalid";

/** One browser action the reported run's test performed. */
export interface AgenticTimelineAction {
  actionId: number;
  kind: string;
  detail: string;
  urlBefore: string;
  urlAfter?: string;
  startTimestampMs?: number;
  endTimestampMs?: number;
  sessionId?: string;
  warning?: string;
  error?: string;
  /** Performed by the harness (e.g. an overlay dismissal), not the test. */
  harness?: boolean;
}

export type AgenticTimelineConsoleLevel = "error" | "warn" | "uncaught";

/** One console error/warning or uncaught page error, redacted. */
export interface AgenticTimelineConsoleEntry {
  timestampMs: number;
  level: AgenticTimelineConsoleLevel;
  text: string;
  stack?: string;
  sourceUrl?: string;
  /** Written by the browser itself rather than by a page `console` call. */
  browserAuthored?: boolean;
}

/**
 * Where a request's response came from. `recorded` and `live` are the
 * defaults a request without an annotation takes on a mocked or unmocked side.
 */
export type AgenticTimelineNetworkSource =
  | "recorded"
  | "modified"
  | "generated"
  | "live"
  | "mock-miss"
  | "declined-continued"
  | "passthrough"
  | "refused";

/**
 * A request the in-page recorder's HAR cannot fully describe: an unusual mock
 * source, a harness refusal, or traffic the recorder never sees (documents,
 * refused sockets). Joined onto HAR entries by `(method, url, ordinal)`.
 */
export interface AgenticTimelineNetworkAnnotation {
  method: string;
  url: string;
  /** 0-based occurrence of this `(method, url)` among the side's fetch/XHR requests. */
  ordinal: number;
  startedAtMs?: number;
  durationMs?: number;
  source: AgenticTimelineNetworkSource;
  reason?: string;
  resourceType?: string;
  status?: number;
  outcome?: "finished" | "failed" | "pending";
}

export interface AgenticTimelineRunError {
  timestampMs?: number;
  origin: "test" | "harness";
  message: string;
}

/** Worker-only facts about one side of a case's reported run. */
export interface AgenticSideTimelineFacts {
  startedAtMs: number;
  endedAtMs: number;
  runStatus: AgenticTimelineRunStatus;
  /** Sessions this run recorded; never another attempt's. */
  sessionIds: string[];
  /** Whether mock.ts served this side's API traffic. */
  mocked: boolean;
  actions: AgenticTimelineAction[];
  console: AgenticTimelineConsoleEntry[];
  networkAnnotations: AgenticTimelineNetworkAnnotation[];
  errors: AgenticTimelineRunError[];
}

/**
 * What a case's timeline needs beyond its recorded sessions, which already
 * hold its network traffic and navigations.
 */
export interface AgenticCaseTimelineFacts {
  version: 1;
  /** The reported run. */
  runIndex: number;
  head: AgenticSideTimelineFacts;
  /** Present for base-vs-head cases whose base side ran. */
  base?: AgenticSideTimelineFacts;
}

export type AgenticRunCaseCheckVerdict = Exclude<
  AgenticRunResultCaseOutcome,
  "skipped"
>;

export interface AgenticRunCaseCheckCitation {
  /** Repo-relative source path that grounded the checker's verdict. */
  path: string;
  startLine?: number;
  endLine?: number;
}

/** A tight source range that shows part of an upheld failure's mechanism. */
export interface AgenticRunCaseCheckEvidence {
  path: string;
  startLine: number;
  endLine: number;
  /** Why this range matters to the failure, in one sentence. */
  note: string;
  /**
   * The cited lines as the checker read them, copied by the worker from the
   * readFile output rather than quoted by the model. Absent when the checker
   * never read the whole range.
   */
  snippet?: string;
}

/** One edit the checker proposes to repair an upheld failure. */
export interface AgenticRunCaseCheckFixChange {
  path: string;
  startLine?: number;
  endLine?: number;
  description: string;
  /** Proposed replacement code; never existing code. */
  proposedCode?: string;
  /** Syntax-highlighting language of `proposedCode`, e.g. "tsx". */
  language?: string;
}

export type AgenticRunCaseCheckLinkedToChange = "yes" | "no" | "unclear";

/** Independent source-grounded review of a case originally reported as failed. */
export interface AgenticRunCaseCheck {
  originalOutcome: AgenticRunResultCaseOutcome;
  originalOutcomeSummary?: string;
  verdict: AgenticRunCaseCheckVerdict;
  blockedBy?: AgenticRunBlockedBy;
  /** The checker's confidence in its source-grounded verdict. */
  confidence?: "low" | "medium" | "high";
  /** What would have to be true for the confidence to be higher or lower. */
  confidenceRationale?: string;
  /** Why the original verdict was upheld or overturned. */
  reason: string;
  /** One plain-language sentence naming what is broken, for an upheld failure. */
  headline?: string;
  /** Structured mechanism of an upheld failure. */
  rootCause?: {
    explanation: string;
    evidence: AgenticRunCaseCheckEvidence[];
  };
  /** Structured repair of an upheld failure. */
  fix?: {
    summary: string;
    changes: AgenticRunCaseCheckFixChange[];
  };
  /** How to confirm the fix works, e.g. behaviour to check or tests to run. */
  howToVerify?: string[];
  /** What the source left unsettled about the diagnosis. */
  unconfirmed?: string;
  /**
   * For an upheld failure, whether the checker found the pull request's changes
   * on the failing path. `no` means the failure stands but the change did not
   * cause it — for example a pre-existing bug or an unhealthy backend. Absent on
   * checks written before this field existed.
   */
  linkedToChange?: AgenticRunCaseCheckLinkedToChange;
  /** One sentence on what decided `linkedToChange`. */
  linkedToChangeRationale?: string;
  /**
   * For a verdict of `blocked` by the application, why the failure is not the
   * pull request's. Absent on checks written before this field existed.
   */
  notCausedByChange?: AgenticRunNotCausedByChange;
  /** The defect the app already had, in one sentence, for `existing-bug`. */
  existingBug?: string;
  /**
   * Markdown diagnosis for an upheld failure. Rendered from `rootCause` for
   * checks that have one, so readers that predate it still show guidance.
   */
  diagnosis?: string;
  /**
   * Markdown repair guidance for an upheld failure. Rendered from `fix` for
   * checks that have one, so readers that predate it still show guidance.
   */
  recommendedFix?: string;
  citations?: AgenticRunCaseCheckCitation[];
  revisedStepIndexes?: number[];
  /**
   * On one of a case's `failures`: the id of another failure with the same
   * root cause, whose check carries the diagnosis and fix.
   */
  sameCauseAs?: string;
  model: string;
  /** Present when checking could not complete and the original verdict was kept. */
  error?: string;
}

/**
 * What one failure of a case is: a failed step, a defect visible in a
 * base-vs-head difference, or a defect visible on After alone.
 */
export type AgenticRunCaseFailureKind = "step" | "comparison" | "visual";

/** A range of lines in the pull request's head revision. */
export interface AgenticRunCodeRange {
  path: string;
  startLine: number;
  endLine: number;
}

/**
 * What in the pull request's change produces one or more of a case's
 * failures, as the case agent traced it.
 */
export interface AgenticRunCaseCause {
  /** Stable within the case's result, e.g. `C1`. */
  id: string;
  /** Lines the pull request changed that produce it; the worker checked each touches the diff. */
  changedLines: AgenticRunCodeRange[];
  /** Unchanged lines the mechanism runs through. */
  otherLines?: AgenticRunCodeRange[];
  /** One or two plain sentences: how those lines produce what users see. */
  mechanism: string;
}

/** One place a failure shows: a step and, for a visible defect, the screenshot and mark. */
export interface AgenticRunCaseFailureOccurrence {
  stepIndex: number;
  screenshotName?: string;
  /** The visual review's mark it shows, by `AgenticRunVisualMark.id`. */
  markId?: string;
  /** The comparison difference it shows, 1-based into `visualReview.differences`. */
  difference?: number;
}

/** One thing that failed a case, and the independent check's verdict on it. */
export interface AgenticRunCaseFailure {
  /**
   * Stable within the case's result: the case agent's id (e.g. `F1`) for a
   * failure it reported, `step-<index>` for a failed step none accounts for,
   * or, on older blobs, `comparison-<screenshotName>` or `visual-<finding key>`.
   */
  id: string;
  kind: AgenticRunCaseFailureKind;
  /** The step it failed: the earliest of its occurrences' steps marked fail. */
  stepIndex?: number;
  /** Its screenshot at that step (else its earliest), for a visible defect. */
  screenshotName?: string;
  /** The finding's `key`, for a visual failure on older blobs. */
  visualFindingKey?: string;
  /** What failed, as the case agent reported it. */
  summary: string;
  /** Every place it shows, earliest first; absent on older blobs. */
  occurrences?: AgenticRunCaseFailureOccurrence[];
  /** The `causes` entry that produces it; absent for a functional failure with none. */
  causeId?: string;
  /** `fail` while upheld, including when it was never checked. */
  outcome: AgenticRunCaseCheckVerdict;
  /**
   * Its check's `notCausedByChange` while `outcome` is `blocked`, kept here
   * because `check` never reaches the result blob.
   */
  notCausedByChange?: AgenticRunNotCausedByChange;
  /**
   * Source-sensitive: never in the result blob. Readers join it from the
   * checks artifact or the traces, by `id`.
   */
  check?: AgenticRunCaseCheck;
}

/**
 * How strongly the visual review flags something: `broken` must be failed or
 * explained, `soft` becomes a warning unless failed, and `state` (a loading
 * indicator, error message, empty state or blank region on After alone) must
 * be failed or explained, without judging whether it looks broken.
 */
export type AgenticRunVisualMarkClass = "broken" | "soft" | "state";

/**
 * Where a mark comes from: the defect review saw a defect, one on an area
 * the layout check measured, or a state.
 */
export type AgenticRunVisualMarkSource =
  | "looks-broken"
  | "confirmed-defect"
  | "state";

/** A state an After screenshot shows, reported without judging whether it belongs. */
export type AgenticRunAfterState =
  | "loading-indicator"
  | "error-message"
  | "empty-state"
  | "blank-region";

/** A visual defect the defect review can name on an After screenshot. */
export type AgenticRunVisualDefectKind =
  | "page-overflow"
  | "clipped-text"
  | "overflowing-text"
  | "overlapping-text"
  | "covered-control"
  | "broken-image"
  | "stretched-image"
  | "raw-template-text"
  | "misplaced-element"
  | "near-miss-alignment"
  | "uneven-spacing"
  | "odd-one-out";

/**
 * The case agent's decision on a mark. `failure`: part of one of the case's
 * failures. `intended`: the pull request means it to look this way.
 * `unrelated`: the pull request did not cause it. `unattributed`: it looks
 * broken but the agent could not trace it to the change. `expected`: a state
 * the flow should show.
 */
export type AgenticRunVisualMarkDecision =
  | "failure"
  | "intended"
  | "unrelated"
  | "unattributed"
  | "expected";

/** Why a mark is not the pull request's doing. */
export type AgenticRunUnrelatedReason =
  | "on-pr-base"
  | "environment"
  | "other-commit";

/**
 * The blind second look at an area the first look said looks broken: told
 * neither what was seen there nor anything about the change.
 */
export interface AgenticRunFixedCheck {
  looksBroken: "broken" | "not-broken" | "unclear";
  what: string;
  confidence: "low" | "medium" | "high";
  /** Not broken at medium or high confidence, so the mark may be called intended. */
  cleared: boolean;
}

/** One thing the visual review flagged on the reported run, and what became of it. */
export interface AgenticRunVisualMark {
  /**
   * Stable within the case's result: `checkout#d2` on a difference,
   * `receipt#x1` on a defect, `receipt#s1` on a state, `checkout#m3` on a
   * measurement alone.
   */
  id: string;
  class: AgenticRunVisualMarkClass;
  source: AgenticRunVisualMarkSource;
  /** The defect, state or measured issue kind. */
  kind: string;
  /** What the first look saw, in a product user's terms. */
  summary: string;
  screenshotName: string;
  /** The head screenshot, at its run-wide artifact path. */
  screenshotPath: string;
  /** The comparison difference it is on, 1-based. */
  difference?: number;
  /** The visual finding it is, by `AgenticRunVisualFinding.key`. */
  findingKey?: string;
  /** Other screenshots the same finding is on, joined into this mark. */
  alsoOn?: string[];
  /** Where it is, as fractions of the screenshot. */
  box?: AgenticRunChangedRegion;
  /** Absent on a soft mark the agent did not fail, which became a warning. */
  decision?: AgenticRunVisualMarkDecision;
  failureId?: string;
  reasonCategory?: AgenticRunUnrelatedReason;
  /** The agent's reason for a decision other than failure. */
  reason?: string;
  /** Code the agent cited to show it is intended. */
  code?: AgenticRunCodeRange[];
  fixedCheck?: AgenticRunFixedCheck;
}

/** Something reviewers should look at that does not fail the case. */
export interface AgenticRunCaseWarning {
  summary: string;
  /**
   * `soft-mark`: a mark too weak to fail on. `state`: a state the agent did
   * not call expected. `unattributed`: looks broken, not traced to the
   * change. `unrelated`: no longer written (the change did not cause it, so it
   * is not worth a look); older results may have it. `agent`: the case
   * agent's own. `coverage`: screenshots the
   * visual review did not reach.
   */
  source:
    | "soft-mark"
    | "state"
    | "unattributed"
    | "unrelated"
    | "agent"
    | "coverage";
  stepIndex?: number;
  screenshotName?: string;
  markId?: string;
  /**
   * Where on the screenshot an `agent` warning is, as fractions of it,
   * located from text the agent quoted; a mark's warning is where its mark is.
   */
  box?: AgenticRunChangedRegion;
}

/**
 * Whether the visual review looked at a screenshot of the reported run:
 * `reviewed` by a call of its own, `cached` from an identical earlier one,
 * `noise` (an unchanged DOM settled it), `capped` past the review budget,
 * or `failed`.
 */
export type AgenticRunScreenshotReviewStatus =
  | "reviewed"
  | "cached"
  | "noise"
  | "capped"
  | "failed";

export interface AgenticRunScreenshotCoverage {
  screenshotName: string;
  status: AgenticRunScreenshotReviewStatus;
  /** A screenshot with no base side to compare with. */
  afterOnly?: true;
  /**
   * Reviewed, but the review listed more differences, defects or states than
   * it keeps, so some of what it saw is not among the case's marks.
   */
  partial?: true;
}

/** What one screenshot is inspected for. */
export type AgenticRunInspectionTarget =
  | "difference"
  | "defect"
  | "state"
  | "measurement"
  | "text"
  | "whole";

/** An answer to the case agent's own question about a screenshot. */
export interface AgenticRunVisualInspection {
  screenshotName: string;
  target: AgenticRunInspectionTarget;
  /** The mark id, difference number or text the target names. */
  targetRef?: string;
  question?: string;
  answer: string;
  looksBroken: "yes" | "no" | "unclear";
  confidence: "low" | "medium" | "high";
}

/** One failure's check, as the checks artifact and the traces carry it. */
export interface AgenticRunCaseFailureCheck {
  failureId: string;
  check: AgenticRunCaseCheck;
}

/**
 * The case agent's call on a base-vs-head difference. `unrelated` is a real
 * difference the pull request did not cause (another commit, a flag, the
 * environment); `unattributed` looks broken but could not be traced to the
 * change; `not-comparable` means a side never reached the state under test.
 * Only `regression` fails the case.
 */
export type AgenticRunComparisonVerdict =
  | "regression"
  | "intended-change"
  | "unrelated"
  | "unattributed"
  | "not-comparable";

/**
 * A defect the visual review saw on the After (head) side, in the
 * difference. Older workers wrote the six tags after the defect kinds.
 */
export type AgenticRunComparisonDefect =
  | AgenticRunVisualDefectKind
  | "layout-broken"
  | "text-clipped-or-overlapping"
  | "error-or-empty-state"
  | "stuck-loading"
  | "broken-image"
  | "content-missing";

/** A verdict on one numbered difference of a pair. */
export type AgenticRunComparisonDifferenceVerdictValue = Exclude<
  AgenticRunComparisonVerdict,
  "not-comparable"
>;

export interface AgenticRunComparisonVisualDifference {
  /** One visible difference, in a product user's terms. */
  what: string;
  defect?: AgenticRunComparisonDefect;
  /** Text the vision model saw on After in or next to the difference. */
  anchor?: string;
  /**
   * Where it is on After, as fractions of the screenshot: the changed pixels
   * inside the area the visual review pointed at, else the box of `anchor`.
   * Absent when neither was found.
   */
  box?: AgenticRunChangedRegion;
}

/**
 * The case agent's verdict on one difference of the visual review, by its
 * 1-based position in `visualReview.differences`.
 */
export interface AgenticRunComparisonDifferenceVerdict {
  difference: number;
  verdict: AgenticRunComparisonDifferenceVerdictValue;
}

/**
 * What the vision model saw in a checkpoint pair, before the case agent made
 * its call. Absent on pairs that were never classified.
 */
export interface AgenticRunComparisonVisualReview {
  summary: string;
  differences: AgenticRunComparisonVisualDifference[];
  /**
   * Set when the pair reads as `noise` or `not-comparable`; absent when the
   * vision model saw a real difference, whose verdicts are the case agent's.
   * Older workers also wrote a suggested verdict here.
   */
  suggestedVerdict?: AgenticRunComparisonVerdict | "noise";
  confidence: "low" | "medium" | "high";
}

/**
 * A second vision pass over a difference the visual review flagged but the
 * agent did not call a regression: whether the agent's explanation accounts
 * for what the screenshots show.
 */
export interface AgenticRunComparisonSecondLook {
  agrees: boolean;
  /** Differences the explanation leaves out or contradicts. */
  unaccounted?: string[];
  note?: string;
}

export type AgenticRunComparisonStatus =
  | "identical"
  | "different"
  | "different-size"
  | "missing-on-base"
  | "missing-on-head";

/** @deprecated Superseded by the case-level `AgenticRunComparisonPresentation`. */
export type AgenticRunComparisonDisplay = "video" | "screenshot";

/**
 * How a base-vs-head case is presented by default: base and head recordings
 * played side by side, held together at each checkpoint, or each surfaced
 * difference as base, head and diff screenshots. Viewers can switch between
 * the two.
 */
export type AgenticRunComparisonPresentation =
  | "side-by-side-video"
  | "diff-sequence";

export interface AgenticRunComparisonSide {
  screenshotPath?: string;
  sessionId?: string;
  /** Epoch milliseconds the checkpoint was captured, like step timestamps. */
  timestampMs?: number;
  /** Epoch start of the segment leading to this checkpoint, for synced playback. */
  segmentStartTimestampMs?: number;
  width?: number;
  height?: number;
}

export interface AgenticRunScreenshotComparison {
  /** The `page.screenshot` name both sides captured. */
  screenshotName: string;
  status: AgenticRunComparisonStatus;
  mismatchPixels?: number;
  mismatchFraction?: number;
  diffPath?: string;
  /**
   * The areas the diff marks as changed, as fractions of the diff image,
   * largest first. Computed by the worker when it wrote the diff; absent on
   * blobs from older workers, which a reader can rescan the diff image for.
   */
  regions?: AgenticRunChangedRegion[];
  /**
   * The areas the verdict rests on, as fractions of the diff image: for a
   * regression the differences `differenceVerdicts` calls regressions (all
   * of them when it calls none), for any other change every difference the
   * visual review listed,
   * and none when it is not comparable. Absent when some of those
   * differences could not be placed; readers then show `regions`.
   */
  highlights?: AgenticRunChangedRegion[];
  base: AgenticRunComparisonSide;
  head: AgenticRunComparisonSide;
  /**
   * The pair's verdict. When `differenceVerdicts` is present it is derived
   * from them: a regression if any difference is one.
   */
  verdict: AgenticRunComparisonVerdict;
  explanation: string;
  visualReview?: AgenticRunComparisonVisualReview;
  /**
   * One verdict per difference in `visualReview.differences`; absent when
   * the pair is not-comparable, had no visual review, or on older blobs.
   */
  differenceVerdicts?: AgenticRunComparisonDifferenceVerdict[];
  /** @deprecated Written by older workers, which double-checked dismissals with a second vision pass. */
  secondLook?: AgenticRunComparisonSecondLook;
  /** @deprecated Written by older workers; see `comparisonPresentation`. */
  display?: AgenticRunComparisonDisplay;
}

/**
 * One checkpoint both sides of the reported run were compared at, whether or
 * not it differed. Side-by-side playback holds the two recordings together
 * at each of these. Only one side carries a `screenshotPath`, head's unless
 * the checkpoint is missing on head, so a viewer can show the checkpoint
 * without the agent having reported it as a difference.
 */
export interface AgenticRunComparisonCheckpoint {
  screenshotName: string;
  status: AgenticRunComparisonStatus;
  base: AgenticRunComparisonCheckpointSide;
  head: AgenticRunComparisonCheckpointSide;
  visualReview?: AgenticRunComparisonVisualReview;
}

/** What a base-vs-head case did differently on the base than on the head. */
export type AgenticRunSideDivergenceScope = "actions" | "mocks";

/** One side of a divergence, placed in that side's recording. */
export interface AgenticRunSideDivergenceSpan {
  /** What this side did there, e.g. `click(button[name=save])`. */
  actions: string[];
  sessionId?: string;
  /** Epoch milliseconds, like step and checkpoint timestamps. */
  startTimestampMs?: number;
  endTimestampMs?: number;
}

/**
 * A point where the base run deliberately departed from the head's flow
 * (an `onSide` branch in the test or a mock file), or departed from it
 * without one.
 */
export interface AgenticRunSideDivergence {
  scope: AgenticRunSideDivergenceScope;
  /**
   * The `onSide` reason: why the base could not follow the head. Absent when
   * the sides diverged outside any `onSide` branch.
   */
  reason?: string;
  /** Worker-computed account of how the sides differed. */
  detail: string;
  head?: AgenticRunSideDivergenceSpan;
  base?: AgenticRunSideDivergenceSpan;
  /** The first checkpoint either side captured after the divergence. */
  beforeCheckpoint?: string;
}

export type AgenticRunComparisonCheckpointSide = Pick<
  AgenticRunComparisonSide,
  "sessionId" | "timestampMs" | "screenshotPath"
>;

/**
 * `broken`: something cannot be read or used. `inconsistent`: it works, but
 * is visibly off from its neighbours.
 */
export type AgenticRunVisualFindingTier = "broken" | "inconsistent";

/**
 * A visual defect on one of the case's screenshots, measured by the worker's
 * layout check and confirmed by a vision review. A `broken` one fails the
 * step that took the screenshot and, on a passing case, the case; an
 * `inconsistent` one is only a suggestion.
 */
export interface AgenticRunVisualFinding {
  /**
   * Identifies the same issue on the same element across runs, from its kind
   * and the element's identity, so feedback on it can carry over.
   */
  key: string;
  screenshotName: string;
  /** The head screenshot the finding is on. */
  screenshotPath: string;
  tier: AgenticRunVisualFindingTier;
  /** What the layout check measured, e.g. `clipped-text`. */
  kind: string;
  /** One plain sentence naming what is wrong and where. */
  summary: string;
  /** The area that shows the issue, as fractions of the screenshot. */
  box: AgenticRunChangedRegion;
  /**
   * The base screenshot showed no such issue. False when there was nothing
   * to compare against, so the finding is only known to be on the area the
   * case highlighted.
   */
  newAgainstBase: boolean;
  /**
   * The base screenshot `box` was checked against, set when the finding is
   * new against a base screenshot of the same size, so `box` frames the same
   * area on both.
   */
  baseScreenshotPath?: string;
  /**
   * The 1-based difference, in its screenshot's comparison
   * `visualReview.differences`, that this finding shows.
   */
  difference?: number;
}

export const AGENTIC_RUN_CASE_PROPERTY_KINDS = [
  "becomes-true",
  "stays-true",
] as const;

export type AgenticRunCasePropertyKind =
  (typeof AGENTIC_RUN_CASE_PROPERTY_KINDS)[number];

/**
 * A claim the planner asked a case to try to disprove: something the pull
 * request should make true (`becomes-true`) or must leave true (`stays-true`).
 */
export interface AgenticRunCaseProperty {
  kind: AgenticRunCasePropertyKind;
  /** The claim about user-visible behaviour or layout, in plain language. */
  statement: string;
  /** The observation that would show it false, and the conditions to run it under. */
  disproveBy: string;
}

export const AGENTIC_RUN_PROPERTY_VERDICTS = [
  "held",
  "violated",
  "inconclusive",
] as const;

/**
 * `held`: measured under the conditions it names and not shown false.
 * `violated`: a measurement showed it false. `inconclusive`: the case could
 * not measure it, or what it could measure does not decide it.
 */
export type AgenticRunPropertyVerdict =
  (typeof AGENTIC_RUN_PROPERTY_VERDICTS)[number];

/** The case's verdict on one of its `properties`. */
export interface AgenticRunPropertyResult {
  /** Index into the case's `properties`. */
  propertyIndex: number;
  verdict: AgenticRunPropertyVerdict;
  /** One sentence naming the measured value and the condition behind the verdict. */
  evidence: string;
  /**
   * Indices into the case's `steps` that carry the measurement: a failed step
   * for `violated`, a passing assert step for `held`. May be empty only for
   * `inconclusive`.
   */
  stepIndices: number[];
}

/**
 * What a session's run changed about how the app boots, in a way replay does
 * not reproduce. Names only: header values can be credentials.
 */
export interface AgenticRunCaseAppLoadOverrides {
  /** Headers added to the app's own document requests. */
  navigationRequestHeaders?: string[];
  /** A script ran in each of the app's pages before the page's own scripts. */
  appInitScript?: true;
  /** Paths of the app's own scripts and stylesheets served edited. */
  rewrittenAppResources?: string[];
}

export const AGENTIC_RUN_CRITICAL_FLOW_REPAIR_ACTIONS = [
  "replayed",
  "skipped-relevance",
  "recompile-triggered",
  "repaired-stale",
  "repaired-intended",
  "repaired-superseded",
  "invariant-violation",
  "replay-failed",
  "repair-failed",
  "repair-blocked",
] as const;

export type AgenticRunCriticalFlowRepairAction =
  (typeof AGENTIC_RUN_CRITICAL_FLOW_REPAIR_ACTIONS)[number];

/**
 * Critical flow provenance and repair verdict for a case produced by the
 * critical-flow replay suite. Absent for non-critical-flow cases.
 */
export interface AgenticRunCriticalFlowMetadata {
  flowDescriptionId: string;
  flowLineageId?: string;
  testcaseId?: string;
  flowTitle?: string;
  flowDescription?: string;
  /** Whether the flow is critical; absent in older blobs means critical. */
  isCritical?: boolean;
  repairAction?: AgenticRunCriticalFlowRepairAction;
  /**
   * Proposed replacement flow description when `repairAction` is
   * `"repaired-intended"`; automatically promoted when the PR merges.
   */
  proposedFlowDescription?: string;
}

export interface AgenticRunResultCase {
  /** Short human-readable name of the flow, unique within this run. */
  title: string;
  /**
   * The case of another pull request's run, or the saved testcase, this case
   * started from, with what the case agent changed from it. Absent for a case
   * written from scratch or inherited from an earlier run on this PR.
   */
  adoptedFrom?: AgenticRunCaseAdoption;
  /**
   * How this run came by the case: authored fresh, inherited and re-run
   * unchanged, or inherited and edited. Derived by the worker from the case
   * file's hash — never declared by the agent.
   */
  provenance?: AgenticCaseProvenance;
  /** The kind of flow this case exercises. */
  tag?: AgenticRunResultCaseTag;
  /** Short human-readable name shared by closely related cases. */
  group?: string;
  /** The steps the agent took, in order. */
  steps: AgenticRunResultStep[];
  outcome: AgenticRunResultCaseOutcome;
  /** What prevented verification. Present only when `outcome` is `blocked`. */
  blockedBy?: AgenticRunBlockedBy;
  /** Narrow machine-readable block cause when `outcome` is `blocked`. */
  blockedReason?: AgenticRunBlockedReason;
  /**
   * Why the independent check found the case's failures were not the pull
   * request's. Present only when `outcome` is `blocked` and `blockedBy` is
   * `application`; `existing-bug` when any of its blocked failures is one, so
   * the case found an existing issue rather than one the change caused.
   */
  notCausedByChange?: AgenticRunNotCausedByChange;
  /**
   * Actionable deployment/project setup problem that prevented a live-backend
   * run from evaluating this case. Present only when `outcome` is `blocked`.
   */
  setupIssue?: AgenticRunSetupIssue;
  /**
   * Present when the case was blocked by the live backend's setup and retried
   * against a mocked backend. A completed fallback's outcome, even a pass, says
   * nothing about the backend.
   */
  mockFallback?: AgenticRunMockFallback;
  /**
   * True when this case ran against per-case recorded mocks inside an
   * otherwise live-backend run (for example, saved-flow replay/repair on a
   * staging-backend run): a pass verified the frontend only, not the backend.
   */
  mockedBackend?: boolean;
  /**
   * Concise user-visible account of what happened and, for a non-passing case,
   * the concrete reason. Optional for result blobs written by older workers.
   */
  outcomeSummary?: string;
  /** Evidence-backed explanation of the underlying cause, when established. */
  diagnosis?: string;
  /**
   * Worker-computed provenance of the mocked API data behind the reported run.
   * A pass backed by `generated` data is a weaker claim than one backed by
   * `recorded` data; a fail is annotated with the strict recheck's verdict.
   */
  mockDataProvenance?: AgenticRunMockDataProvenance;
  /**
   * Worker-computed network and console evidence from the reported run.
   * Present only when the case executed a test and the run left evidence.
   */
  runEvidence?: AgenticRunEvidence;
  /**
   * Worker-computed timeline facts of the reported run (actions, console,
   * unusual requests) for each side. Absent for runs from before it existed.
   */
  caseTimeline?: AgenticCaseTimelineFacts;
  /** Sessions recorded while running this case. */
  sessionIds: string[];
  /**
   * Feature flag overrides each cited session's own run forced, keyed by
   * session id then flag name. Worker-computed per run — never declared by the
   * agent. Absent for blobs from older workers and cases whose runs forced no
   * flags.
   */
  featureFlagOverridesBySessionId?: Record<
    string,
    Record<string, string | boolean>
  >;
  /**
   * Per-session forced-flag injection and usage telemetry for each cited
   * session whose run forced flags, keyed by session id (1:1 with
   * `injectionsByReplay` on test runs). Worker-computed per run — never
   * declared by the agent. Absent on blobs from older workers and cases whose
   * runs forced no flags.
   */
  injectionsBySessionId?: Record<string, FlagOverrideInjectionRecord>;
  /**
   * App load overrides each cited session's own run applied, keyed by session id.
   * Replay cannot reproduce them, so these sessions never enter session
   * selection. Worker-computed per run. Absent on blobs from older workers and
   * cases whose runs applied none.
   */
  appLoadOverridesBySessionId?: Record<string, AgenticRunCaseAppLoadOverrides>;
  /** Why this case was worth testing, e.g. which changed code it targets. */
  rationale?: string;
  /**
   * The claims the planner asked this case to try to disprove. Absent for
   * blobs from older workers and cases planned without any.
   */
  properties?: AgenticRunCaseProperty[];
  /**
   * The case agent's verdict on each of `properties`, in property order.
   * Absent when the case has no properties, and may be absent when it was
   * blocked or skipped before it could measure them.
   */
  propertyResults?: AgenticRunPropertyResult[];
  /**
   * The case agent's own judgment of how tightly the flow exercises the pull
   * request's change. Optional: present when self-reported relevance is on.
   */
  relevance?: AgenticRunCaseRelevance;
  /** One sentence backing `relevance`, naming the evidence that decided it. */
  relevanceRationale?: string;
  /**
   * Main-anchored PR relevance annotation assigned by the backend flow run
   * plan for saved-flow replays. Absent for exploratory cases and non-PR runs.
   */
  relevanceToPR?: SessionRelevance;
  /** Machine-readable reason backing `relevanceToPR`. */
  relevanceReason?: string;
  /**
   * True when the planner built the case to carry out a check the pull
   * request description or the project's instructions explicitly asked for,
   * such as an acceptance criterion. Readers show a requested case's outcome
   * whatever its `relevance`. Absent for cases the agent chose itself and for
   * blobs from older workers.
   */
  explicitlyRequested?: boolean;
  /** Independent review of the case agent's original failed verdict. */
  check?: AgenticRunCaseCheck;
  /** Whether the case drove the PR's base deployment alongside its head. */
  compareWithBase?: boolean;
  /**
   * Base-vs-head checkpoint comparisons the case agent surfaced. Noise it
   * judged immaterial is left out.
   */
  comparisons?: AgenticRunScreenshotComparison[];
  /** The reported run's checkpoints in capture order, for synced playback. */
  comparisonCheckpoints?: AgenticRunComparisonCheckpoint[];
  /** The case agent's chosen default presentation of a comparison case. */
  comparisonPresentation?: AgenticRunComparisonPresentation;
  /** Where the base run departed from the head's actions or mock data, and why. */
  sideDivergences?: AgenticRunSideDivergence[];
  /** Visual defects on the reported run's screenshots; absent when none were found. */
  visualFindings?: AgenticRunVisualFinding[];
  /**
   * @deprecated Written by older workers, where the visual review could fail
   * a case on its own. A case now fails only on what its agent reports.
   */
  failedBy?: "visual-review";
  /**
   * Each thing that failed the case, with its own verdict from the
   * independent check. `check` then summarises the first upheld failure.
   */
  failures?: AgenticRunCaseFailure[];
  /** What in the change produces the case's failures; each failure names one by `causeId`. */
  causes?: AgenticRunCaseCause[];
  /** What the visual review flagged on the reported run, with the decision on each. */
  marks?: AgenticRunVisualMark[];
  /** Things reviewers should look at that do not fail the case. */
  warnings?: AgenticRunCaseWarning[];
  /** Whether the visual review looked at each of the reported run's screenshots. */
  visualCoverage?: AgenticRunScreenshotCoverage[];
  /** The case agent's own questions about the reported run's screenshots, answered. */
  inspections?: AgenticRunVisualInspection[];
  /**
   * Sessions recorded on the base deployment, for side-by-side playback only.
   * Never part of `sessionIds`, so they are not replayed or selected.
   */
  baseSessionIds?: string[];
  /**
   * Critical flow provenance and repair verdict for cases produced by the
   * critical-flow replay suite. Absent for non-critical-flow cases.
   */
  criticalFlow?: AgenticRunCriticalFlowMetadata;
  /**
   * Active execution time spent on this case in milliseconds (for generated
   * cases: sum of active attempts including retries, excluding queue waits and
   * failure checks; for saved-flow cases: deterministic browser replay time
   * only). Absent for blobs from older workers, carried-forward or
   * never-started cases, and repaired or donor-expired saved flows.
   */
  durationMs?: number;
  /**
   * @deprecated Legacy workers may have included free-form notes. New workers
   * report step outcomes instead.
   */
  notes?: string;
}

export interface AgenticRunSummaryTakeaway {
  /** Index into the run's `cases` array. */
  caseIndex: number;
  /** Short, agent-written finding grounded in that case's result. */
  text: string;
  /**
   * The finding as a terse claim, like a commit subject, used as its heading
   * where `text` follows as the explanation. Absent from older workers.
   */
  headline?: string;
  /** Index of the step that best demonstrates the finding. */
  stepIndex?: number;
  /** Preferred way to present the evidence in the review overview. */
  media?: "screenshot" | "video";
}

/** A point in an exported flow video where one of its steps begins. */
export interface AgenticRunVideoChapter {
  stepIndex: number;
  /** The step's description, as the video's caption shows it. */
  label: string;
  /** Milliseconds into the exported video. */
  offsetMs: number;
}

/** Durable media generated for the summary's highest-priority flow. */
export interface AgenticRunFeaturedFlowMedia {
  /** Unguessable capability checked by the public media endpoint. */
  token: string;
  /** Workdir-relative artifact paths uploaded beside the result blob. */
  gifPath: string;
  mp4Path: string;
  /** Where each step begins in the video. Absent from older workers. */
  chapters?: AgenticRunVideoChapter[];
}

/** Media rendered for a takeaway after the first, which chose video. */
export interface AgenticRunTakeawayMedia extends AgenticRunFeaturedFlowMedia {
  /** Index into `takeaways`; always 1 or more. */
  takeawayIndex: number;
}

/** Agent-written summary of the completed run. */
export interface AgenticRunSummary {
  takeaways: AgenticRunSummaryTakeaway[];
  /**
   * Best-effort guided playback for the first takeaway. Absent for old blobs,
   * summaries without takeaways, missing recordings, and encoding failures.
   */
  featuredFlowMedia?: AgenticRunFeaturedFlowMedia;
  /** Best-effort playback for later takeaways that chose video. */
  takeawayMedia?: AgenticRunTakeawayMedia[];
  /**
   * Unguessable capability for the takeaways' still screenshots, checked by
   * the public evidence endpoint. Absent from older workers.
   */
  evidenceToken?: string;
}

export type AgentSwarmMemoryCandidateCategory =
  | "app-structure"
  | "navigation"
  | "authentication"
  | "test-data"
  | "networking"
  | "testing-pitfall"
  | "irrelevant-overlay";

export type AgentSwarmMemoryCandidateAudience = "planner" | "case-runner";

/**
 * A bounded, untrusted observation proposed by an Agent swarm agent for
 * possible inclusion in the project's persistent memory.
 */
export interface AgentSwarmMemoryCandidate {
  tip: string;
  category: AgentSwarmMemoryCandidateCategory;
  audiences: AgentSwarmMemoryCandidateAudience[];
  /**
   * Only with category `irrelevant-overlay`: CSS selector for the overlay's
   * dismiss control, so future runs clear it deterministically.
   */
  dismissSelector?: string;
}

/** A memory entry (or `GUIDE.md`) that changed what an agent did. */
export interface AgentSwarmMemoryUse {
  path: string;
  /** One sentence on the work the entry saved the agent; older reports say how it was used. */
  how: string;
  /** Set when the agent cited the entry from a memory__grep result without reading it. */
  via?: "grep" | undefined;
}

/** A change an agent proposed to a memory entry; consolidation decides whether it lands. */
export type AgentSwarmMemoryProposedEdit = (
  | {
      op: "create";
      path: string;
      description: string;
      audiences?: AgentSwarmMemoryCandidateAudience[] | undefined;
      body: string;
      reason: string;
    }
  | {
      op: "update";
      path: string;
      description?: string | undefined;
      body: string;
      reason: string;
    }
  | {
      op: "edit";
      path: string;
      edits: Array<{ oldText: string; newText: string }>;
      reason: string;
    }
  | { op: "delete"; path: string; reason: string }
) & {
  /** The edit's 0-based position among every edit the run accepted, across agents. */
  acceptedSeq?: number | undefined;
};

/** Where an agent's memory report disagreed with what it read. */
export interface AgentSwarmMemoryMismatch {
  kind:
    | "used-not-read"
    | "used-unknown-path"
    | "edit-not-read"
    | "delete-not-read"
    | "edit-missing-path"
    | "edit-not-applicable"
    | "create-existing-path"
    | "invalid-path"
    | "invalid-edit"
    | "guide-edit";
  path: string;
}

/** One agent's memory activity in a run: a planner branch or a testcase. */
export interface AgentSwarmMemoryAgentFeedback {
  agentId: string;
  role: AgentSwarmMemoryCandidateAudience;
  title: string;
  outcome?: string | undefined;
  relevance?: string | undefined;
  reads: string[];
  /** Entry paths the agent's own memory__grep results showed; a use may cite them, an edit may not. */
  grepHits?: string[] | undefined;
  used: AgentSwarmMemoryUse[];
  edits: AgentSwarmMemoryProposedEdit[];
  mismatches: AgentSwarmMemoryMismatch[];
}

/** A run's activity against the file-based project memory it was given. */
export interface AgentSwarmMemoryFeedback {
  snapshotVersion: number;
  agents: AgentSwarmMemoryAgentFeedback[];
}

/** Coarse metadata about how the agentic run itself executed. */
export interface AgenticRunModelUsage {
  /** Provider/model identifier reported by the runtime for this billed usage. */
  model: string;
  inputTokens: number;
  outputTokens: number;
  cacheReadInputTokens: number;
  cacheCreationInputTokens: number;
  /** Provider-reported or locally estimated cost for this model, when known. */
  costUsd?: number;
}

export type AgenticRunModelDegradationReason =
  | "saturated"
  | "circuit_open"
  | "all_open";

/** One non-preferred assignment caused by a serving's capacity or health. */
export interface AgenticRunModelDegradation {
  role: "caseRunner" | "planner" | "checker" | "comparer";
  preferredModel: string;
  model: string;
  reason: AgenticRunModelDegradationReason;
}

export interface AgenticRunMetadata {
  /** ISO timestamp the worker started the run. */
  startedAt?: string;
  /** ISO timestamp the worker finished driving and reported. */
  finishedAt?: string;
  /** The case runner's preferred model, before any failover. */
  model?: string;
  /** Non-preferred assignments caused by capacity or health, deduplicated per role/model. */
  modelDegradations?: AgenticRunModelDegradation[];
  /** Number of runTest invocations across the run. */
  iterations?: number;
  /** Who served each agent role, when the run chose them per role (local runs). */
  models?: AgenticRunRoleModel[];
  /** Where the worker ran; absent on cluster runs reported before this field existed. */
  executionEnvironment?: "cluster" | "local" | "connected";
  /**
   * How a local or connected run was set up; present only when
   * `executionEnvironment` is `local` or `connected`.
   */
  local?: AgenticRunLocalMetadata;
}

/** Stored on the run when it is created, and uploaded again with its result. */
export interface AgenticRunLocalMetadata {
  /** Null on a detached HEAD. */
  branch: string | null;
  /** The commit the change was diffed against. */
  baseSha: string;
  /** Whether the working tree had uncommitted changes. */
  dirty: boolean;
  /** Where the planner's statement of intent came from, standing in for a PR description. */
  intentSource: "description" | "commits" | "none";
  /** `mocks` serves the app's API from recorded sessions; `live` lets it call its own backend. */
  network: "mocks" | "live";
  maxParallelCases: number;
  /** The plan's flow cap; null keeps the default. */
  maxCases: number | null;
}

export interface AgenticRunRoleModel {
  /** E.g. `planner`, `caseRunner`. */
  role: string;
  /** E.g. `openrouter`, `anthropic`. */
  provider: string;
  model: string;
  effort?: string;
  /** Whether a stand-in replaced the role's usual model for lack of a key. */
  fallback?: boolean;
}

export interface CreateLocalAgentSwarmRunParams {
  projectId: string;
  /** The checked-out commit; uncommitted edits ride on top of it. */
  commitSha: string;
  /** The app as this machine reaches it, e.g. `http://localhost:3000`. */
  appUrl: string;
  local: AgenticRunLocalMetadata;
  models: AgenticRunRoleModel[];
  /** Markdown instructions for the agent. */
  instructions?: string;
  /**
   * An earlier local run whose flows this one inherits, or `latest` for the
   * newest successful local run on the same branch.
   */
  continueFrom?: string;
}

export interface CreateLocalAgentSwarmRunResponse {
  agenticRunId: string;
  /** The run's workflow token, for every worker callback. */
  apiToken: string;
  recordingToken: string;
  customHostRewriteRegex?: string;
  organizationName: string;
  projectName: string;
  instructionsUrl?: string;
  projectMemoryUrl?: string;
  /** The run this one inherits from; absent when it starts fresh. */
  baseRunId?: string;
  /** The inherited run's testcases; absent when they could not be fetched. */
  baselineTestcasesUrl?: string;
}

/**
 * Registers a run whose worker the caller runs on their own machine. Needs an
 * OAuth staff session; project API tokens are rejected.
 */
export const createLocalAgentSwarmRun = async ({
  client,
  ...body
}: CreateLocalAgentSwarmRunParams & {
  client: MeticulousClient;
}): Promise<CreateLocalAgentSwarmRunResponse> => {
  const { data } = await client.post<CreateLocalAgentSwarmRunResponse>(
    "internal/agent-swarm-local-runs",
    body,
  );
  return data;
};

export interface CreateConnectedAgentSwarmRunParams {
  /** `org/name`, an id or a name; the caller's default project when omitted. */
  projectId?: string;
  /** The checked-out commit; uncommitted edits ride on top of it. */
  commitSha: string;
  /** The app as this machine serves it, e.g. `http://localhost:3000`. */
  appUrl: string;
  ssr?: boolean;
  local: AgenticRunLocalMetadata;
  /** Markdown instructions for the agent. */
  instructions?: string;
  /**
   * An earlier connected run whose flows this one inherits, or `latest` for
   * the newest successful connected run on the same branch.
   */
  continueFrom?: string;
}

export interface CreateConnectedAgentSwarmRunResponse {
  agenticRunId: string;
  /** The run's page in the web app. */
  runUrl: string;
  /** The relay's connect URL (`wss://…/v1/connect`). */
  relayUrl: string;
  /** Presented as `Authorization: Bearer` when dialling `relayUrl`. */
  connectorToken: string;
  connectorTokenExpiresAt: string;
  organizationName: string;
  projectName: string;
  /** The run this one inherits from; absent when it starts fresh. */
  baseRunId?: string;
  /** Lines to show the user before the run starts; absent when none. */
  warnings?: string[];
}

/**
 * Starts an Agent swarm run whose worker runs in the Meticulous cloud and
 * reaches this machine's app and checkout through the relay, by way of the
 * returned connector token. Needs a project member's OAuth login, or a project
 * API token on a project without enterprise-grade security.
 */
export const createConnectedAgentSwarmRun = async ({
  client,
  projectId,
  ...body
}: CreateConnectedAgentSwarmRunParams & {
  client: MeticulousClient;
}): Promise<CreateConnectedAgentSwarmRunResponse> => {
  const { data } = await client.post<CreateConnectedAgentSwarmRunResponse>(
    "agentic-session-generation/connected-runs",
    body,
    {
      ...projectIdQuery(projectId),
      // Every attempt the server receives creates a run, even one that then
      // fails or times out, so only a connection that never opened is retried.
      retry: { shouldRetry: isConnectionNeverOpenedError },
    },
  );
  return data;
};

const CONNECTION_NEVER_OPENED_ERROR_CODES = new Set([
  "ECONNREFUSED",
  "ENOTFOUND",
  "UND_ERR_CONNECT_TIMEOUT",
]);

const isConnectionNeverOpenedError = (error: unknown): boolean => {
  const code = getErrorCode(error);
  return code != null && CONNECTION_NEVER_OPENED_ERROR_CODES.has(code);
};

export type AgenticRunTraceEventKind =
  | "system-prompt"
  | "user-prompt"
  | "assistant"
  | "reasoning"
  | "tool-use"
  | "tool-result"
  | "result"
  | "error";

export interface AgenticRunTraceEvent {
  timestamp: string;
  kind: AgenticRunTraceEventKind;
  text: string;
  toolName?: string;
  toolUseId?: string;
  isError?: boolean;
  /**
   * Chars of text the run left out of {@link text}, when it recorded the
   * event as a size-only placeholder (e.g. untraced reasoning).
   */
  omittedChars?: number;
}

export interface AgenticRunTraceUsage {
  status: "success" | "error" | "unknown";
  stopReason?: string;
  durationMs: number;
  numTurns: number;
  inputTokens: number;
  outputTokens: number;
  cacheReadInputTokens: number;
  cacheCreationInputTokens: number;
  totalCostUsd: number;
  /** Per-model token buckets when the runtime reported more than one model. */
  models?: AgenticRunModelUsage[];
}

export interface AgenticRunTrace {
  events: AgenticRunTraceEvent[];
  truncated: boolean;
  /** Terminal status and model usage reported by this SDK query. */
  usage?: AgenticRunTraceUsage;
}

export interface AgenticRunCaseTrace extends AgenticRunTrace {
  caseIndex: number;
  caseTitle: string;
  /** Source-sensitive checker result, present only in the private traces blob. */
  check?: AgenticRunCaseCheck;
  /** Each checked failure's own check, when the case's failures were checked one by one. */
  failureChecks?: AgenticRunCaseFailureCheck[];
}

/** What one node of an Agent swarm run's tree was assigned to do. */
export type AgenticRunTreeBranch =
  | {
      type: "plan";
      objective: string;
      scope: string;
      rationale: string;
      priority: "high" | "medium" | "low";
    }
  | {
      type: "testcase";
      title: string;
      scope: string[];
      priority: "high" | "medium" | "low";
      rationale?: string;
    }
  | { type: "inherited"; title: string; rationale?: string };

/**
 * One node of an Agent swarm run's tree. Its transcript is stored once: the
 * root's is `AgenticRunTraces.planner`, a node that produced a case has it
 * under that case in `AgenticRunTraces.cases`, any other node carries it here.
 */
export interface AgenticRunTreeNode {
  nodeId: string;
  /** Absent on the root. */
  parentNodeId?: string;
  /** Every branch the node was assigned, oldest first; the last is current. */
  branches: AgenticRunTreeBranch[];
  /** How the node's plan branch ended, when it ended as a plan. */
  planOutcome?: {
    outcome: "done" | "nothing-to-test" | "blocked";
    description: string;
  };
  /** Index into `AgenticRunTraces.cases`' `caseIndex` of the case it produced. */
  caseIndex?: number;
  trace?: AgenticRunTrace;
}

export type AgenticRunPreplanDecision =
  | "direct_executed"
  | "fallback"
  | "skipped";

/**
 * Push-time change-analysis pre-planner trace and the worker's direct
 * execution decision, embedded alongside the worker's own traces without
 * mutating `planner.usage`.
 */
export interface AgenticRunPreplanTrace {
  decision: AgenticRunPreplanDecision;
  /**
   * Why direct execution ran, fell back to the root planner, or was skipped
   * (e.g. `"eligible"`, `"nothing_to_test"`, `"stale_pr_context"`,
   * `"planner_inputs_mismatch"`, `"full_suite_covered"`).
   */
  reason: string;
  /** True when the run inherited testcases or retired flows from a prior run. */
  inherited?: boolean;
  /** True when direct execution ended the run nothing-to-test. */
  concludedNotTestable?: boolean;
  /**
   * Pre-planner (or combined EEL+pre-plan) conversation transcript and total
   * loop usage; omitted when `preplan-trace.json` could not be fetched.
   */
  trace?: AgenticRunTrace;
  /**
   * Phase 2 (proposed-suite) incremental usage when `combinedWithEel` is
   * `true` and Phase 2 started, separated from `trace.usage` so consumers can
   * attribute only the pre-plan's own spend without double-counting EEL.
   */
  phaseTwoUsage?: AgenticRunTraceUsage;
  /** Index into `trace.events` where Phase 2 started on combined runs. */
  phaseBoundaryEventIndex?: number;
  llmModel?: string;
  llmRoute?: "openrouter" | "bedrock";
  combinedWithEel?: boolean;
  startedAtMs?: number;
  endedAtMs?: number;
  durationMs?: number;
  wrapUpReason?: string;
  errorMessage?: string;
  /** Present when the preplan came from another project in a shared group. */
  sharedFromProjectId?: string;
}

/** Transcripts of the run's agents: the root node and each case's node. */
export interface AgenticRunTraces {
  planner: AgenticRunTrace;
  cases: AgenticRunCaseTrace[];
  /** The tree of nodes, when the run's worker built one. */
  nodes?: AgenticRunTreeNode[];
  /** Independent verification traces for cases originally reported as failed. */
  checks?: AgenticRunCaseTrace[];
  /**
   * Push-time change-analysis pre-planner trace and worker direct-execution
   * decision, when `preplan-trace.json` was available or direct execution ran.
   */
  preplan?: AgenticRunPreplanTrace;
}

/**
 * `checks.json`: the `check` of each `traces.checks` entry, so readers of the
 * failure verdicts don't download the transcripts.
 */
export interface AgenticRunChecksBlob {
  version: number;
  checks: Array<{
    caseIndex: number;
    check: AgenticRunCaseCheck;
    failureChecks?: AgenticRunCaseFailureCheck[];
  }>;
}

/** How a case came to know a seeded export, before or without using it. */
export type AgenticRunProjectFilesDiscovery =
  /** Read any line of a file that exports, imports or lists (utils/index.ts) it. */
  | "file"
  /** Read a comment that names it. */
  | "comment"
  /** Read code that references it. */
  | "usage"
  /** Wrote a case module that references it. */
  | "wrote";

/** One `case__run` of a case, with the seeded exports its modules held. */
export interface AgenticRunProjectFilesRun {
  /** The run's `runStatus` (`completed`, `failed`, `invalid`, ...), or `error`. */
  status: string;
  /** Why an `invalid` run was rejected before the page ran. */
  rejection?: string;
  /** Export ids the case modules imported. */
  imported: string[];
  /** Export ids the case modules referenced beyond the import: the "used" set. */
  used: string[];
}

export interface AgenticRunProjectFilesCase {
  caseIndex: number;
  title: string;
  /** Self-reported PR relevance; high and medium count as relevant in usage rollups. */
  relevance?: AgenticRunCaseRelevance;
  outcome?: AgenticRunResultCaseOutcome;
  blockedBy?: AgenticRunBlockedBy;
  setupIssueCategory?: AgenticRunSetupIssueCategory;
  /** The case agent's active time and spend, from its trace usage. */
  durationMs?: number;
  costUsd?: number;
  /** Per export id, every way the case discovered it. */
  discovered: Record<string, AgenticRunProjectFilesDiscovery[]>;
  /** In order; the last is the case's final run. */
  runs: AgenticRunProjectFilesRun[];
  /** `workdir__read` calls per seeded path. */
  reads: Record<string, number>;
  /** Failed runs whose output names each seeded util file. */
  utilErrors: Record<string, number>;
  moduleWrites: number;
  /** Writes whose module still carries a `declare` statement. */
  writesKeepingDeclarations: number;
  /** Seconds from the case's start to its first `case__run`. */
  firstRunSeconds?: number;
}

/**
 * `project-files-usage.json` (version 2): per case, which exports of the
 * seeded project files it discovered, used, and used in its final run, with
 * its outcome, time and cost. An export id is `<seeded path>#<name>`.
 */
export interface AgenticRunProjectFilesUsage {
  version: 2;
  /** Hash of every seeded file's path and contents. */
  projectFilesHash: string;
  seeded: string[];
  /** Every export id the run's seeded files offered: the denominator. */
  exports: string[];
  cases: AgenticRunProjectFilesCase[];
}

export interface AgenticRunCoverageFile {
  /** Repo-relative post-edit path. */
  path: string;
  /**
   * Edited lines the coverage tool could observe (this file's denominator), as
   * inclusive [start, end] line ranges.
   */
  executableEditedRanges: Array<[number, number]>;
  /**
   * Executable-edited lines the run covered (a subset of
   * `executableEditedRanges`), as inclusive [start, end] line ranges.
   */
  coveredEditedRanges: Array<[number, number]>;
}

/**
 * Edit-coverage for the run: how much of the PR's changed code the produced
 * sessions exercised. Omitted entirely when coverage could not be measured
 * (e.g. the app under test served no source maps).
 *
 * The canonical, non-redundant coverage shape (structurally the `EditCoverage`
 * produced by `@alwaysmeticulous/coverage-utils`): only the executable and
 * covered edited ranges are carried per file; aggregate counts, the fraction,
 * and residual-uncovered ranges are all DERIVED by consumers, never stored.
 */
export interface AgenticRunCoverage {
  perFile: AgenticRunCoverageFile[];
  /** Edited files with no coverage data at all (unmappable / not loaded). */
  unobservedFiles: string[];
}

/**
 * The `{ cases, coverage, runMetadata, traces, summary }` document stored in S3
 * for one run — everything about a run that is too big to belong on its row.
 * Uploaded by the worker straight to a presigned URL; read back by the webapp
 * via the run's `resultBlobUrl`, and by the backend for its coverage.
 */
export interface AgenticRunResultBlob {
  /**
   * Format version of this document, so a reader holding only the bytes can
   * tell whether it can parse them. `AGENTIC_RESULT_VERSION` in
   * `@alwaysmeticulous/common-utils` is the current value and documents when to
   * bump it; absent means the blob predates versioning and reads as version 1.
   */
  version: number;
  cases: AgenticRunResultCase[];
  /** Edit-coverage for the run; omitted when coverage could not be measured. */
  coverage?: AgenticRunCoverage;
  /** How the run itself executed (timing, model, iterations), when known. */
  runMetadata?: AgenticRunMetadata;
  /** Planner and per-case agent transcripts, when captured by the worker. */
  traces?: AgenticRunTraces;
  /** Agent-written takeaways grounded in completed cases. */
  summary?: AgenticRunSummary;
  /** Untrusted project-memory observations proposed during this run. */
  memoryCandidates?: AgentSwarmMemoryCandidate[];
  /**
   * Which memory entries the run's agents read and used, and the changes they
   * proposed. Present only when the run was given file-based project memory.
   */
  memoryFeedback?: AgentSwarmMemoryFeedback;
  /** Present when the agent determined no browser flow can exercise the change. */
  notTestable?: AgenticRunNotTestable;
  /**
   * Flows the pull request stopped testing, on this commit or an earlier one,
   * because they blocked on consecutive commits. Absent when there are none.
   */
  retiredTestcases?: AgenticRunRetiredTestcase[];
}

/** A flow a pull request retired because it kept blocking. */
export interface AgenticRunRetiredTestcase {
  title: string;
  /** What blocked its last run, when known. */
  blockedBy?: "application" | "environment";
  /** Why its last run was blocked, when known. */
  summary?: string;
}

export interface ReportAgenticRunResultResponse {
  message?: string;
  /**
   * Whether the backend actually stored the result on a run record. False when
   * the report could not be correlated to a run or the run already had a
   * terminal result (the response is still a 200 so terminal reports never
   * fail the worker).
   */
  recorded?: boolean;
}

export type AgenticResultArtifactKind =
  | "review"
  | "coverage"
  | "traces"
  | "checks"
  | "case_coverage"
  | "plan"
  | "project-files-usage"
  | "flowReplay"
  | "flow-selection"
  | "login_seed";

export interface RequestAgenticResultUploadParams extends ProjectIdentifier {
  /** The agentic run id the backend minted at launch (env `AGENTIC_RUN_ID`). */
  agenticRunId: string;
  /** A typed result artifact. The server derives its S3 key from this value. */
  kind: AgenticResultArtifactKind;
  /**
   * Size in bytes of the blob about to be PUT (after any `Content-Encoding`),
   * signed into the URL.
   */
  size: number;
}

export interface RequestAgenticResultUploadResponse {
  uploadUrl: string;
}

export interface GetAgenticFlowReplayResultParams extends ProjectIdentifier {
  /** The agentic run id the backend minted at launch (env `AGENTIC_RUN_ID`). */
  agenticRunId?: string;
}

export interface GetAgenticFlowReplayResultResponse {
  /** Presigned S3 download URL for `flow_replay.json`. */
  url: string;
}

/**
 * Fetches a presigned download URL for the run's `flow_replay.json`
 * artifact, or returns `null` when the artifact has not been uploaded yet
 * (HTTP 404).
 */
export const getAgenticFlowReplayResult = async ({
  client,
  projectId,
  agenticRunId,
  signal,
}: GetAgenticFlowReplayResultParams & {
  client: MeticulousClient;
  signal?: AbortSignal | undefined;
}): Promise<GetAgenticFlowReplayResultResponse | null> => {
  const { data } = await client
    .get<GetAgenticFlowReplayResultResponse>(
      "agentic-session-generation/flow-replay-result",
      {
        params: {
          ...(projectId ? { projectId } : {}),
          ...(agenticRunId == null ? {} : { agenticRunId }),
        },
        signal,
      },
    )
    .catch((error) => {
      if (isFetchError(error) && error.response?.status === 404) {
        return { data: null };
      }
      throw maybeEnrichFetchError(error);
    });
  return data;
};

export interface GetAgenticLoginSeedParams extends ProjectIdentifier {
  /** The agentic run id the backend minted at launch (env `AGENTIC_RUN_ID`). */
  agenticRunId?: string;
}

export interface GetAgenticLoginSeedResponse {
  /** Presigned S3 download URL for `login_seed.json`. */
  url: string;
}

/**
 * Fetches a presigned download URL for the run's `login_seed.json`
 * artifact, or returns `null` when the artifact has not been uploaded yet
 * (HTTP 404).
 */
export const getAgenticLoginSeed = async ({
  client,
  projectId,
  agenticRunId,
  signal,
}: GetAgenticLoginSeedParams & {
  client: MeticulousClient;
  signal?: AbortSignal | undefined;
}): Promise<GetAgenticLoginSeedResponse | null> => {
  const { data } = await client
    .get<GetAgenticLoginSeedResponse>("agentic-session-generation/login-seed", {
      params: {
        ...(projectId ? { projectId } : {}),
        ...(agenticRunId == null ? {} : { agenticRunId }),
      },
      signal,
    })
    .catch((error) => {
      if (isFetchError(error) && error.response?.status === 404) {
        return { data: null };
      }
      throw maybeEnrichFetchError(error);
    });
  return data;
};

/**
 * Requests a presigned URL for the run's result blob, so the worker PUTs the
 * payload straight to S3 rather than sending it through the API. The key is
 * derived server-side from the run, so the caller never names its destination.
 * Followed by {@link completeAgenticRunResult} once the PUT succeeds.
 */
export const requestAgenticResultUpload = async ({
  client,
  projectId,
  signal,
  ...body
}: RequestAgenticResultUploadParams & {
  client: MeticulousClient;
  signal?: AbortSignal | undefined;
}): Promise<RequestAgenticResultUploadResponse> => {
  const { data } = await client.post<RequestAgenticResultUploadResponse>(
    "agentic-session-generation/request-result-upload",
    body,
    {
      ...projectIdQuery(projectId),
      ...(signal == null ? {} : { signal }),
    },
  );
  return data;
};

export interface RequestAgenticBackendSpansUploadsParams extends ProjectIdentifier {
  /** The agentic run id the backend minted at launch (env `AGENTIC_RUN_ID`). */
  agenticRunId: string;
  /** Sessions the run recorded whose server spans it is about to upload. */
  sessionIds: string[];
}

export interface RequestAgenticBackendSpansUploadsResponse {
  /** A presigned PUT URL per session; each takes gzipped JSON. */
  uploads: Record<string, { url: string }>;
}

/**
 * Presigned PUTs for the server spans of sessions the run recorded on a
 * backend whose interceptor keeps them, stored beside each session's data.
 */
export const requestAgenticBackendSpansUploads = async ({
  client,
  projectId,
  ...body
}: RequestAgenticBackendSpansUploadsParams & {
  client: MeticulousClient;
}): Promise<RequestAgenticBackendSpansUploadsResponse> => {
  const { data } = await client.post<RequestAgenticBackendSpansUploadsResponse>(
    "agentic-session-generation/request-backend-spans-uploads",
    body,
    projectIdQuery(projectId),
  );
  return data;
};

export interface CompleteAgenticRunResultParams extends ProjectIdentifier {
  /** The agentic run id the blob was keyed on when its upload was presigned. */
  agenticRunId: string;
  /** Every session produced across the run (the union of all cases' sessions). */
  sessionIds: string[];
  /**
   * Sessions recorded on the base deployment by base-vs-head cases. Kept apart
   * from `sessionIds` so they are never replayed or selected.
   */
  baseSessionIds?: string[];
  /** Whether the run intentionally completed without browser-exercisable cases. */
  notTestable?: boolean;
  /**
   * Whether the run reported any case at all. Only used to tag the run's
   * telemetry, so the coverage numbers measured asynchronously can be averaged
   * over the runs that produced test flows.
   */
  hasTestFlows?: boolean;
  /**
   * Whether the run inherited testcases from an earlier run. Only used to tag
   * the coverage telemetry measured asynchronously, which the worker's own
   * `inherited_cases` tag cannot reach.
   */
  inheritedCases?: boolean;
  /**
   * The worker is still rendering the summary's featured-flow media and will
   * send it with {@link attachAgenticFeaturedFlowMedia}. The run's workflow
   * token stays valid until then, and the completion webhook waits for it.
   */
  featuredFlowMediaPending?: boolean;
}

/**
 * Points a run at the result blob the worker has already uploaded. Everything
 * else the run records — its commit and app URL — the backend wrote at launch.
 */
export const completeAgenticRunResult = async ({
  client,
  projectId,
  ...body
}: CompleteAgenticRunResultParams & {
  client: MeticulousClient;
}): Promise<ReportAgenticRunResultResponse> => {
  const { data } = await client.post<ReportAgenticRunResultResponse>(
    "agentic-session-generation/complete-result",
    body,
    projectIdQuery(projectId),
  );
  return data;
};

export interface AttachAgenticFeaturedFlowMediaParams extends ProjectIdentifier {
  /** The agentic run id the backend minted at launch (env `AGENTIC_RUN_ID`). */
  agenticRunId: string;
  /**
   * The rendered media, already uploaded with the run's artifacts. Omitted when
   * rendering failed, which still ends the wait.
   */
  featuredFlowMedia?: AgenticRunFeaturedFlowMedia;
  /** Videos rendered for later takeaways, already uploaded the same way. */
  takeawayMedia?: AgenticRunTakeawayMedia[];
}

/**
 * Ends the wait a `featuredFlowMediaPending` result started: adds the media to
 * the reported summary, refreshes what shows it, and revokes the run's
 * workflow token. `recorded: false` when the run was not waiting for media,
 * for example because the backend gave up on it.
 */
export const attachAgenticFeaturedFlowMedia = async ({
  client,
  projectId,
  ...body
}: AttachAgenticFeaturedFlowMediaParams & {
  client: MeticulousClient;
}): Promise<ReportAgenticRunResultResponse> => {
  const { data } = await client.post<ReportAgenticRunResultResponse>(
    "agentic-session-generation/attach-featured-flow-media",
    body,
    projectIdQuery(projectId),
  );
  return data;
};

/**
 * Lifecycle state of one case in a run's progress snapshot: `not-started` and
 * `running` while the case is still in flight, then its outcome
 * (`pass`/`fail`/`blocked`) once it has reported.
 */
export type AgenticRunProgressCaseStatus =
  | "not-started"
  | "running"
  | AgenticRunResultCaseOutcome;

/**
 * One case in a run's progress snapshot. Planning metadata is present from the
 * moment the plan is submitted; `steps`/`sessionIds`/`outcome` only appear once
 * the case has reported (at which point `status` carries the outcome).
 */
export interface AgenticRunProgressCase {
  title: string;
  status: AgenticRunProgressCaseStatus;
  tag?: AgenticRunResultCaseTag;
  group?: string;
  rationale?: string;
  steps?: AgenticRunResultStep[];
  sessionIds?: string[];
  outcome?: AgenticRunResultCaseOutcome;
}

export interface ReportAgenticRunFailureParams extends ProjectIdentifier {
  /** The agentic run id the backend minted at launch (env `AGENTIC_RUN_ID`). */
  agenticRunId: string;
  /** The error that killed the run. */
  errorMessage: string;
  /**
   * `infrastructureInterrupted` when the worker's pod was terminated under it
   * (SIGTERM). Defaults to `error`.
   */
  failureKind?: "error" | "infrastructureInterrupted";
}

/**
 * The worker's dying report: moves the run to a terminal `failed` status with
 * the error that killed it, so a crash surfaces immediately instead of the run
 * sitting `scheduled`/`running` until the backend's staleness reaper times it
 * out. An unmatched or already-terminal report is still a 200 (`recorded:
 * false`) — the worker is about to exit and can do nothing with an error.
 */
export const reportAgenticRunFailure = async ({
  client,
  projectId,
  ...body
}: ReportAgenticRunFailureParams & {
  client: MeticulousClient;
}): Promise<ReportAgenticRunResultResponse> => {
  const { data } = await client.post<ReportAgenticRunResultResponse>(
    "agentic-session-generation/report-failure",
    body,
    projectIdQuery(projectId),
  );
  return data;
};

/**
 * The throttled, last-value-wins JSON the worker overwrites at
 * `{prefix}/{projectId}/{runId}/review_progress.json` from the moment its plan exists
 * until it reports its terminal result (which stays authoritative).
 */
export interface AgenticRunProgressSnapshot {
  cases: AgenticRunProgressCase[];
}

export interface RequestAgenticProgressUploadParams extends ProjectIdentifier {
  /** The agentic run id the backend minted at launch (env `AGENTIC_RUN_ID`). */
  agenticRunId: string;
}

export interface RequestAgenticProgressUploadResponse {
  uploadUrl: string;
}

/**
 * Requests a presigned upload URL for the run's progress snapshot. Deliberately
 * takes no path: there is exactly one snapshot per run and the backend derives
 * its key, so no part of the destination is caller-controlled. The worker calls
 * this once at startup and again whenever the URL's credentials expire mid-run;
 * the first call also moves the run's status from `scheduled` to `running`.
 */
export const requestAgenticProgressUpload = async ({
  client,
  projectId,
  ...body
}: RequestAgenticProgressUploadParams & {
  client: MeticulousClient;
}): Promise<RequestAgenticProgressUploadResponse> => {
  const { data } = await client.post<RequestAgenticProgressUploadResponse>(
    "agentic-session-generation/request-progress-upload",
    body,
    projectIdQuery(projectId),
  );
  return data;
};

export interface GetAgenticPreplanStatusResponse {
  /** The planning run the worker is (or was) waiting for, if one exists. */
  runId: string | null;
  /** The planning run's status; null when no planning run exists. */
  status:
    | "scheduled"
    | "running"
    | "succeeded"
    | "failed"
    | "timedOut"
    | "cancelled"
    | null;
  /** Presigned download of the standalone plan, only once succeeded. */
  planUrl?: string | undefined;
}

/**
 * Point-in-time preplan status an execution worker polls while it
 * bounded-waits for the planning run its launch handed it. The backend
 * resolves the planning run from the calling run's own (project, commit).
 */
export const getAgenticPreplanStatus = async ({
  client,
  projectId,
  signal,
}: ProjectIdentifier & {
  client: MeticulousClient;
  /** Aborts the poll request (deadline or cancellation). */
  signal?: AbortSignal | undefined;
}): Promise<GetAgenticPreplanStatusResponse> => {
  const { data } = await client.get<GetAgenticPreplanStatusResponse>(
    "agentic-session-generation/preplan-status",
    {
      params: projectId ? { projectId } : {},
      signal,
    },
  );
  return data;
};

export interface AgenticChangeAnalysisLoopResult {
  outcome: "success" | "bailed" | "skipped";
  /** Why the loop bailed or skipped; null on success. */
  skipReason: string | null;
  /** Presigned download of the loop's envelope; null when it wrote none. */
  envelopeUrl: string | null;
}

export interface AgenticChangeAnalysisPreplanResult extends AgenticChangeAnalysisLoopResult {
  /**
   * Presigned download of `preplan-trace.json`; null (or unset from an
   * older backend) when none was written.
   */
  traceUrl?: string | null;
}

/**
 * How far a running change analysis has got towards its preplan:
 * - `before_suite`: the suite step has not started.
 * - `suite`: the suite step started `suiteElapsedMs` ago.
 * - `preplan_written`: the preplan, with or without a suite, was written
 *   `writtenElapsedMs` ago; the analysis is ready once its other steps
 *   finish.
 */
export type AgenticChangeAnalysisPreplanProgress =
  | { phase: "before_suite" }
  | { phase: "suite"; suiteElapsedMs: number }
  | { phase: "preplan_written"; writtenElapsedMs: number };

export type GetAgenticChangeAnalysisResponse =
  | {
      status: "ready";
      headSha: string;
      baseSha: string;
      expandedEditedLines: AgenticChangeAnalysisLoopResult;
      customerFlags: AgenticChangeAnalysisLoopResult;
      /**
       * The preplan step's result; its envelope is `preplan.json`. Null when
       * the analysis records no preplan step.
       */
      preplan: AgenticChangeAnalysisPreplanResult | null;
      /**
       * Whether a preplan refresh for the pair is running now. Only set when
       * asked for with `includePreplanRefreshStatus` and the pair has a
       * written preplan; unset too when the backend could not tell in time,
       * or predates the field.
       */
      preplanRefreshRunning?: boolean;
    }
  | {
      status: "processing";
      /**
       * How far the pair has got towards its preplan. Only set when asked
       * for with `includePreplanProgress`; unset too when the backend could
       * not tell in time, or predates the field.
       */
      preplanProgress?: AgenticChangeAnalysisPreplanProgress;
    }
  | {
      status: "unavailable";
      reason:
        | "source_access_disabled"
        | "no_base_sha"
        | "not_started"
        | "ended_without_result";
    };

/**
 * Point-in-time change analysis (expanded edited lines, customer flags and
 * the preplan) for the calling run's own commit pair, which the backend
 * resolves from the run. `processing` means it is still running;
 * `unavailable` means none is coming.
 */
export const getAgenticChangeAnalysis = async ({
  client,
  projectId,
  signal,
  includePreplanRefreshStatus,
  includePreplanProgress,
}: ProjectIdentifier & {
  client: MeticulousClient;
  /** Aborts the poll request (deadline or cancellation). */
  signal?: AbortSignal | undefined;
  /** Asks for `preplanRefreshRunning`, which costs the backend a Temporal call. */
  includePreplanRefreshStatus?: boolean | undefined;
  /** Asks for `preplanProgress`, which costs the backend an S3 metadata read. */
  includePreplanProgress?: boolean | undefined;
}): Promise<GetAgenticChangeAnalysisResponse> => {
  const { data } = await client.get<GetAgenticChangeAnalysisResponse>(
    "agentic-session-generation/change-analysis",
    {
      params: {
        ...(projectId ? { projectId } : {}),
        ...(includePreplanRefreshStatus === true
          ? { includePreplanRefreshStatus: "true" }
          : {}),
        ...(includePreplanProgress === true
          ? { includePreplanProgress: "true" }
          : {}),
      },
      signal,
    },
  );
  return data;
};

export interface IsAgenticRunCancelledParams extends ProjectIdentifier {
  /** The agentic run id the backend minted at launch (env `AGENTIC_RUN_ID`). */
  agenticRunId: string;
  /**
   * Optional worker pod role (e.g. `"flow-replay"`), so secondary pods can
   * poll cancellation without refreshing the primary pod's heartbeat.
   */
  role?: string;
}

export interface IsAgenticRunCancelledResponse {
  /**
   * `true` once the run has been cancelled (e.g. superseded by a newer run for
   * the same PR).
   */
  cancelled: boolean;
}

/**
 * Returns whether the run has been cancelled — a point-in-time query the worker
 * polls throughout its run. On the first `true` the worker aborts its agent and
 * exits without reporting a result; the run's terminal `cancelled` status was
 * already set by whoever requested the cancellation.
 */
export const isAgenticRunCancelled = async ({
  client,
  projectId,
  agenticRunId,
  role,
  signal,
}: IsAgenticRunCancelledParams & {
  client: MeticulousClient;
  signal?: AbortSignal | undefined;
}): Promise<IsAgenticRunCancelledResponse> => {
  const { data } = await client.get<IsAgenticRunCancelledResponse>(
    "agentic-session-generation/run-cancelled",
    {
      params: {
        ...(projectId ? { projectId } : {}),
        agenticRunId,
        ...(role ? { role } : {}),
      },
      signal,
    },
  );
  return data;
};

export interface ReserveAgenticTotpSlotParams extends ProjectIdentifier {
  /** The agentic run whose workflow token is making the reservation. */
  agenticRunId: string;
  /** Optional UUID identifying one generation, reused across polls and cancellation. */
  reservationId?: string;
  /**
   * Which MFA submission this reservation is for, starting at 1. Later
   * attempts queue ahead of first attempts, since that run is already part-way
   * through sign-in.
   */
  attempt?: number;
}

export type ReserveAgenticTotpSlotResponse = {
  /** Echoed by backends that honor the per-generation reservation. */
  reservationId?: string;
} & (
  | { reserved: true }
  | {
      reserved: false;
      /** When to call again; keep calling to hold the run's place in the queue. */
      retryAfterMs: number;
      /** Runs ahead of this one. Absent from backends without the queue. */
      queuePosition?: number;
      /** Lower bound on the remaining wait. Absent from backends without the queue. */
      estimatedWaitMs?: number;
    }
);

/**
 * Reserves the project's next TOTP submission window, queueing runs in arrival
 * order. A used slot expires on its own because releasing it would allow
 * another worker to reuse the code.
 */
export const reserveAgenticTotpSlot = async ({
  client,
  projectId,
  ...body
}: ReserveAgenticTotpSlotParams & {
  client: MeticulousClient;
}): Promise<ReserveAgenticTotpSlotResponse> => {
  const { data } = await client.post<ReserveAgenticTotpSlotResponse>(
    "agentic-session-generation/totp-slot",
    body,
    projectIdQuery(projectId),
  );
  return data;
};

export interface CancelAgenticTotpSlotWaitParams extends ProjectIdentifier {
  /** The queued agentic run that has stopped waiting. */
  agenticRunId: string;
  /** The UUID supplied when reserving, if any. */
  reservationId?: string;
}

/**
 * Removes a run from the TOTP wait queue. This does not release an acquired
 * slot, because its code may already have been submitted.
 */
export const cancelAgenticTotpSlotWait = async ({
  client,
  projectId,
  ...body
}: CancelAgenticTotpSlotWaitParams & {
  client: MeticulousClient;
}): Promise<void> => {
  await client.post(
    "agentic-session-generation/totp-slot/cancel",
    body,
    projectIdQuery(projectId),
  );
};

export interface RequestAgenticTestcasesUploadParams extends ProjectIdentifier {
  /** The agentic run id the backend minted at launch (env `AGENTIC_RUN_ID`). */
  agenticRunId: string;
  /** Bundle size in bytes. */
  size: number;
}

export interface RequestAgenticTestcasesUploadResponse {
  uploadUrl: string;
}

/**
 * Requests a presigned upload URL for the run's testcase bundle — the verbatim
 * code of every testcase, which the next run on the same PR inherits as
 * its baseline. Deliberately takes no path: there is exactly one bundle per run
 * and the backend derives its key, so no part of the destination is
 * caller-controlled.
 */
export const requestAgenticTestcasesUpload = async ({
  client,
  projectId,
  ...body
}: RequestAgenticTestcasesUploadParams & {
  client: MeticulousClient;
}): Promise<RequestAgenticTestcasesUploadResponse> => {
  const { data } = await client.post<RequestAgenticTestcasesUploadResponse>(
    "agentic-session-generation/request-testcases-upload",
    body,
    projectIdQuery(projectId),
  );
  return data;
};

export interface AgenticArtifactUploadFile {
  /**
   * Workdir-relative artifact path, e.g. "artifacts/run-3/booked.png". Must
   * stay inside the artifacts directory (no ".." segments).
   */
  path: string;
  /** File size in bytes. */
  size: number;
}

export interface RequestAgenticArtifactUploadsParams extends ProjectIdentifier {
  /** The agentic run id the backend minted at launch (env `AGENTIC_RUN_ID`). */
  agenticRunId: string;
  files: AgenticArtifactUploadFile[];
}

export interface RequestAgenticArtifactUploadsResponse {
  uploads: Array<{ path: string; uploadUrl: string }>;
}

/**
 * Requests presigned upload URLs for run artifacts (the screenshots the agent
 * took while driving), stored next to the run's result blob. The worker calls
 * this just before reporting the result, so the report's `screenshotPath`
 * references resolve for readers.
 */
export const requestAgenticArtifactUploads = async ({
  client,
  projectId,
  ...body
}: RequestAgenticArtifactUploadsParams & {
  client: MeticulousClient;
}): Promise<RequestAgenticArtifactUploadsResponse> => {
  const { data } = await client.post<RequestAgenticArtifactUploadsResponse>(
    "agentic-session-generation/request-artifact-uploads",
    body,
    projectIdQuery(projectId),
  );
  return data;
};

export interface GetAgenticRunCoverageParams extends ProjectIdentifier {
  /** The agentic run id the backend minted at launch. */
  agenticRunId: string;
}

export interface GetAgenticRunCoverageResponse {
  /**
   * The run's edit-coverage, read out of its result blob. `null` when the run has
   * no result yet or measured no coverage at all (e.g. the app under test served
   * no source maps) — distinct from a measured-but-empty `perFile`, which must
   * not be read as "the agent covered nothing".
   */
  coverage: AgenticRunCoverage | null;
}

/**
 * Reads one agentic run's edit-coverage. The counterpart to
 * `GET /api/agent/test-runs/:id/js-coverage` for the normal test run, so the two
 * can be compared over a shared denominator without either caller touching S3.
 *
 * Gated on source-code access like the other coverage reads: per-file ranges name
 * the project's changed source paths.
 */
export const getAgenticRunCoverage = async ({
  client,
  projectId,
  agenticRunId,
}: GetAgenticRunCoverageParams & {
  client: MeticulousClient;
}): Promise<GetAgenticRunCoverageResponse> => {
  const { data } = await client.get<GetAgenticRunCoverageResponse>(
    `agentic-session-generation/runs/${agenticRunId}/js-coverage`,
    {
      params: projectId ? { projectId } : {},
    },
  );
  return data;
};

export interface SearchRecordedRequestsParams extends ProjectIdentifier {
  source?: "browser" | "backend";

  method: string;
  /**
   * Absolute URL of the request to look for. Only its path reaches the fuzzy
   * hash, but a relative URL cannot be parsed, so callers resolve it first.
   */
  url: string;
  /** Request body, when there is one. Only its structure affects matching. */
  body?: string;
  /** Page size, capped at 20. */
  limit?: number;
  /** Zero-based page offset. */
  offset?: number;
  /** Narrows a shape search to a candidate session printed by an earlier page. */
  sessionId?: string;
  /** Narrows a shape search to a candidate hash printed by an earlier page. */
  hash?: string;
  /** Returns the complete selected request document, including bodies. */
  includeDetails?: boolean;
  /**
   * `endpoint` also lists recordings of the same endpoint or GraphQL operation
   * whatever their body, after every exact and near match. Omitted or `exact`
   * searches by shape only. Backends that predate it ignore it.
   */
  match?: "exact" | "endpoint";
  /** With `match: "endpoint"`, searches one GraphQL operation by name. */
  operationName?: string;
}

/** Details available only when the recorded document is small enough to read. */
export interface RecordedRequestDetails {
  method: string;
  url: string;
  responseStatus: number;
  mimeType: string;
  requestBodySize: number;
  responseBodySize: number;
}

/**
 * Why a recording matched: its whole shape (`exact`), its shape with one path
 * segment wildcarded (`near`), or only its endpoint or GraphQL operation
 * (`endpoint`), so its body may differ from the query's.
 */
export type RecordedRequestMatchTier = "exact" | "near" | "endpoint";

/** One recorded request whose fuzzy hash matched. */
export interface RecordedRequestMatch {
  sessionId: string;
  hash: string;
  /** True when only a one-segment wildcard shape matched. */
  nearMatch?: boolean;
  inferred?: boolean;
  /** Set only on `match: "endpoint"` searches. */
  matchTier?: RecordedRequestMatchTier;
  /** When the corpus row was written; set only on `match: "endpoint"` searches. */
  recordedAt?: string;
  /**
   * The recording's compact request shape (body keys and leaves, query
   * params, GraphQL fields and variables, each value with a volatility class),
   * set on `endpoint`-tier matches so a caller can say how it differs from the
   * request searched for. Null when the corpus row has none.
   */
  requestFeatures?: Record<string, unknown> | null;

  /** Full stored document size, including request and response bodies. */
  size: number;
  /** Null when the document exceeds the broad-search detail-read limit. */
  details: RecordedRequestDetails | null;
  /** Complete exchange, returned only for an exact `includeDetails` selection. */
  request?: RecordedRequestDocument;
}

export interface SearchRecordedRequestsResponse {
  matches: RecordedRequestMatch[];
  /** Offset for the next page, or null when this was the final page. */
  nextOffset: number | null;
}

/**
 * Finds recorded requests across the project whose fuzzy hash matches the given
 * one — the same corpus and hashing network patching uses to find a fresh
 * response for a stale request.
 *
 * Matching is forgiving about values and strict about structure: only the method,
 * the normalised path, and either the GraphQL operation names / variable names /
 * field paths or the top-level body keys are hashed. Values and query strings are
 * not, so an exemplar with placeholder ids still matches.
 */
export const searchRecordedRequests = async ({
  client,
  projectId,
  ...body
}: SearchRecordedRequestsParams & {
  client: MeticulousClient;
}): Promise<SearchRecordedRequestsResponse> => {
  const { data } = await client.post<SearchRecordedRequestsResponse>(
    "agentic-session-generation/recorded-requests/search",
    body,
    projectIdQuery(projectId),
  );
  return data;
};

export interface GetRecordedRequestParams extends ProjectIdentifier {
  sessionId: string;
  hash: string;
}

/** A stored request, with enough of the exchange to rebuild its HAR entry. */
export interface RecordedRequestDocument {
  sessionId: string;
  hash: string;
  method: string;
  url: string;
  headers: Array<{ name: string; value: string }>;
  /** PollyJS can record an object value here, e.g. for `?obj[key]=1`. */
  queryString: Array<{ name: string; value: object | string }>;
  postData?: { mimeType: string; text?: string };
  response: {
    status: number;
    headers: Array<{ name: string; value: string }>;
    content: { mimeType: string; text?: string; encoding?: string };
    /**
     * Whether `content.text` is the whole response body, as for `HarResponse._bodyComplete` in
     * @alwaysmeticulous/api. Absent when unknown: requests stored before the field existed, and
     * single operations of a batch whose response was cut off.
     */
    _bodyComplete?: boolean;
  };
}

export type GetRecordedRequestResponse =
  | { kind: "found"; request: RecordedRequestDocument }
  | { kind: "missing" }
  | { kind: "too-large"; size: number; maxSize: number };

/**
 * Reads one recorded request in full, addressed by the session that recorded it
 * and its hash. `kind: "missing"` when the payload is gone — the index row can
 * outlive the stored object — and `kind: "too-large"` when reading it into the
 * backend process would exceed the safety limit.
 */
export const getRecordedRequest = async ({
  client,
  projectId,
  sessionId,
  hash,
}: GetRecordedRequestParams & {
  client: MeticulousClient;
}): Promise<GetRecordedRequestResponse> => {
  const { data } = await client.get<GetRecordedRequestResponse>(
    `agentic-session-generation/recorded-requests/${encodeURIComponent(
      sessionId,
    )}/${encodeURIComponent(hash)}`,
    { params: { ...(projectId ? { projectId } : {}) } },
  );
  return data;
};

/** A case another pull request's Agent swarm run wrote, passed and kept the files of. */
export interface AgentSwarmPriorCaseSummary {
  runId: string;
  caseIndex: number;
  title: string;
  outcome: "pass";
  /** Why that run thought the case was worth testing. */
  flowSummary: string | null;
  /** The path it opened first: its entry path, or its starting surface. */
  entryPath: string | null;
  /** Repo files of the diff regions that run assigned the case. */
  scopeFiles: string[];
  /**
   * The recorded sessions its testcase loads. A session since deleted or
   * expired leaves its setup unable to load the data it relied on.
   */
  sessionIds: string[];
  commitSha: string;
  createdAt: string;
  /**
   * Whether the case passed against a mocked backend: its run mocked the
   * app's backend, or the case passed only on its retry with mocks.
   */
  usedLocalMocks: boolean | null;
  /** Never a pull request closed without merging. */
  pullRequest: {
    number: string;
    title: string | null;
    /** Not merged means still open, or of unknown state. */
    merged: boolean;
  } | null;
}

export interface AgentSwarmPriorCaseMatch extends AgentSwarmPriorCaseSummary {
  /** The search's relevant sessions this case's testcase loads, most relevant first. */
  matchedSessionIds: string[];
  /** The search's scope files this case's diff regions were also in, sorted. */
  sharedScopeFiles: string[];
}

export interface SearchAgentSwarmPriorCasesParams extends ProjectIdentifier {
  /**
   * The sessions relevant to the run's change right now, most relevant
   * first, from its relevant-sessions lookup. When given, only cases whose
   * testcase loads one of them qualify.
   */
  sessionIds?: string[];
  /**
   * The path the new case opens first: its entry path, or its starting
   * surface. Breaks ties, and qualifies cases when no sessions are given.
   */
  startPath?: string;
  /**
   * The new case's scope: the diff regions it targets, e.g.
   * `src/Dashboard.tsx:42-58`. Cases whose own scope shares more of its
   * files rank higher among those citing as many relevant sessions.
   */
  scope?: string[];
  /** The device the new case runs on; laptop when omitted. */
  device?: string;
  limit?: number;
}

/**
 * Passing cases of other pull requests' runs on the same device whose flow
 * cites one of `sessionIds` (or, with none, that start on the same route as
 * `startPath`), best first.
 */
export const searchAgentSwarmPriorCases = async ({
  client,
  projectId,
  ...body
}: SearchAgentSwarmPriorCasesParams & {
  client: MeticulousClient;
}): Promise<AgentSwarmPriorCaseMatch[]> => {
  const { data } = await client.post<{ cases: AgentSwarmPriorCaseMatch[] }>(
    "agentic-session-generation/prior-cases/search",
    body,
    projectIdQuery(projectId),
  );
  return data.cases;
};

export type GetAgentSwarmPriorCaseResponse =
  | {
      status: "found";
      priorCase: AgentSwarmPriorCaseSummary;
      /**
       * Repo files the case's run executed, at that run's commit, from its
       * per-case coverage. Empty when that coverage can't be read.
       */
      coveredFiles: string[];
      /** The format of the `testcases.json` the entry came from. */
      testcasesFormatVersion: number;
      /** That run's persisted testcase entry, unchanged and unvalidated. */
      testcase: unknown;
    }
  | { status: "missing" };

/** One prior case with its persisted files, to start a new case from. */
export const getAgentSwarmPriorCase = async ({
  client,
  projectId,
  runId,
  caseIndex,
}: ProjectIdentifier & {
  client: MeticulousClient;
  runId: string;
  caseIndex: number;
}): Promise<GetAgentSwarmPriorCaseResponse> => {
  const { data } = await client.get<GetAgentSwarmPriorCaseResponse>(
    `agentic-session-generation/prior-cases/${encodeURIComponent(
      runId,
    )}/${caseIndex}`,
    { params: { ...(projectId ? { projectId } : {}) } },
  );
  return data;
};
