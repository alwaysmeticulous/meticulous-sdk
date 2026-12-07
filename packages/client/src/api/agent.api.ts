import {
  type ReplayDiffScopeOptions,
  replayDiffScopeParams,
} from "./agent-replay-diff-scope";
import type {
  ScreenshotIdentifier,
  SessionContext,
  TestRunStatus,
} from "@alwaysmeticulous/api";
import { maybeEnrichFetchError } from "../errors";
import type { MeticulousClient } from "../types/client.types";

// ---------------------------------------------------------------------------
// Non-visual check report types
// ---------------------------------------------------------------------------

export type TestRunCheckType = "custom" | "builtin";

export interface TestRunCheckReport {
  text: string;
  /**
   * Present when the report is too large to return inline — a presigned URL
   * to download the full report, since `text` above is a short notice rather
   * than the report itself in that case.
   */
  url?: string;
}

/**
 * On a `custom` check, the customer's own reported error text; on a
 * `builtin` check, a classified code (`execution-error`, `computation-error`,
 * or a raw Temporal terminal status) rather than internal error text.
 */
export type TestRunCheckReportResponse =
  | { status: "processing" }
  | { status: "failed"; reason: string }
  | ({ status: "complete" } & TestRunCheckReport);

export const getTestRunCheckReport = async (
  client: MeticulousClient,
  testRunId: string,
  checkId: string,
  options: { checkType?: TestRunCheckType } = {},
): Promise<TestRunCheckReportResponse> => {
  const params: Record<string, string> = {};
  if (options.checkType != null && options.checkType !== "builtin") {
    params.checkType = options.checkType;
  }
  const { data } = await client
    .get(`agent/test-runs/${testRunId}/checks/${encodeURIComponent(checkId)}`, {
      params,
    })
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

/** One check that has reported results for a test run so far. */
export interface TestRunCheckAvailableId {
  checkType: TestRunCheckType;
  checkId: string;
}

export const getTestRunCheckAvailableIds = async (
  client: MeticulousClient,
  testRunId: string,
): Promise<TestRunCheckAvailableId[]> => {
  const { data } = await client
    .get(`agent/test-runs/${testRunId}/checks`)
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

// ---------------------------------------------------------------------------
// Diffs Summary types
// ---------------------------------------------------------------------------

/**
 * The review decision for a difference.
 *
 * An agent's decision is the same decision a human's is: an agent `rejected`
 * blocks the pull request identically. An agent can only produce `accepted` or
 * `ignored` on a project that allows agents to approve and ignore diffs, and
 * never over a human rejection. Nothing here says who decided; read
 * `isAgentAuthored` on the decision for that.
 */
export type DiffDecisionState =
  | "accepted"
  | "ignored"
  | "rejected"
  | "unreviewed";

/**
 * @deprecated Legacy v1/v2 nested response shape. v3 returns a flat list of
 * {@link DiffsSummaryDiff} entries.
 */
export interface DiffsSummaryScreenshot {
  screenshotName: string;
  /**
   * Global 1-based rank across all differences. By default the selection-priority
   * order; with `orderByReplayDiffs` it's re-sequenced so a replay diff's
   * differences are consecutive.
   *
   * @deprecated Present only in v1/v2 responses. In v3, array order conveys
   * priority.
   */
  index: number;
  /**
   * @deprecated Present only in v1/v2 responses. Every v3 entry is a difference.
   */
  outcome: string;
  userVisibleOutcome: string;
  mismatchFraction: number | null;
  /** Present only when `includeDomDiffIds` is set. */
  domDiffIds?: string;
  /** Present when `includeSimilarGroupId` is set. */
  similarGroupId?: string;
  /**
   * Whether this screenshot is part of the selected representative subset in
   * legacy nested responses. Current responses use `selectionApplied` metadata.
   */
  isSelected?: boolean;
  /** The review decision for this difference. Present with `includeReviews`. */
  decision?: DiffDecisionState;
  /** Number of open review comments. Present with `includeReviews`. */
  openComments?: number;
}

/**
 * @deprecated Legacy v1/v2 nested response shape. v3 returns a flat list of
 * {@link DiffsSummaryDiff} entries.
 */
export interface DiffsSummaryReplayDiff {
  replayDiffId: string;
  baseReplayId?: string;
  headReplayId?: string;
  screenshots: DiffsSummaryScreenshot[];
}

/** A screenshot difference in the order it should be reviewed. */
export interface DiffsSummaryDiff {
  replayDiffId: string;
  screenshotName: string;
  /** Present only when `includeMismatchFraction` is set. */
  mismatchFraction?: number;
  /** Present only when `includeDomDiffIds` is set. */
  domDiffIds?: string;
  /**
   * Present when `includeSimilarGroupId` is set, or when filtering by
   * `similarGroupId`. The Similar-group id (same value as the `group` query
   * param on a shared gallery link).
   */
  similarGroupId?: string;
  /** Present only when `includeReviews` is set. */
  decision?: DiffDecisionState;
  /** Number of open review comments. Present with `includeReviews`. */
  openComments?: number;
  /** Present only when `includeReplayIds` is set. */
  baseReplayId?: string;
  /** Present only when `includeReplayIds` is set. */
  headReplayId?: string;
}

export interface DiffsSummaryOptions {
  includeReplayIds?: boolean;
  /** Include the fraction of screenshot pixels that differ. Default false. */
  includeMismatchFraction?: boolean;
  /** Include the `domDiffIds` field on each screenshot. Default false. */
  includeDomDiffIds?: boolean;
  /**
   * Include the `similarGroupId` field on each screenshot. Default false.
   * Implied when {@link similarGroupId} is set.
   */
  includeSimilarGroupId?: boolean;
  /**
   * Return only differences in this Similar group (the `group` query param on
   * a shared gallery link). Intersects with the `only*` filters. Always
   * returns every matching difference — never subject to the representative
   * subset cap.
   */
  similarGroupId?: string;
  /**
   * Return all screenshot diffs instead of only the selected representative
   * subset.
   */
  includeAllDiffs?: boolean;
  /**
   * Order the returned list by replay diff (a replay diff's differences are
   * consecutive) instead of by global priority order. Array order is the only
   * signal — there is no `index` field.
   */
  orderByReplayDiffs?: boolean;
  /**
   * Include review metadata (`decision` and `openComments`) on each screenshot.
   * Default false. Replies do not contribute to the comment count.
   */
  includeReviews?: boolean;
  /** @deprecated Use `includeReviews`. */
  includeReviewDecisions?: boolean;
  /**
   * Return only differences still awaiting review (decision `unreviewed`).
   * Default false.
   *
   * The `only*` filters are additive: when several are set, differences matching
   * any of them are returned, so combining them widens the result rather than
   * narrowing it.
   */
  onlyUnreviewed?: boolean;
  /**
   * Return only rejected differences. Additive with the other `only*` filters
   * (see {@link onlyUnreviewed}). Default false.
   */
  onlyRejected?: boolean;
  /**
   * Return only differences with one or more open review comments. Additive
   * with the other `only*` filters (see {@link onlyUnreviewed}). Default false.
   */
  onlyWithComments?: boolean;
}

/**
 * Aggregate counts for a test run's diffs, computed live from the backend (no
 * diffs-summary computation needed). The decision buckets partition the
 * deduplicated differences: `numApproved + numIgnored + numRejected +
 * numUnreviewed === numDiffs`.
 */
export interface DiffsSummaryCountsResponse {
  /** Executed replay comparisons (excludes RSE-skipped / carried-forward and hidden). */
  numReplays: number;
  /** Deduplicated user-visible differences (one per `effectiveDiffHash`). */
  numDiffs: number;
  numApproved: number;
  numIgnored: number;
  /** Rejected by a human or an agent — both block the check identically. */
  numRejected: number;
  numUnreviewed: number;
  /**
   * Differences with one or more open review comments. Cuts across the decision
   * buckets rather than partitioning them.
   */
  numWithOpenComments: number;
}

/**
 * Why a `failed` response has no data. The first three are business reasons
 * determined while waiting for the test run to finish; the rest are
 * Temporal's own terminal execution status, surfaced as-is because the
 * computation's own code never ran (so there's nothing more specific to
 * report):
 * - `test-run-not-ready`: retained for response compatibility with older
 *   servers. Current servers transparently re-arm the next bounded wait
 *   segment and answer `pending` instead of surfacing this reason.
 * - `test-run-unavailable`: the test run became a base run, or was aborted
 *   or skipped, while waiting for it to finish.
 * - `computation-error`: the computation itself failed (a genuine bug),
 *   after exhausting its retries.
 * - `TIMED_OUT` / `TERMINATED` / `CANCELLED`: the computation hit its own
 *   execution timeout, or was terminated/cancelled directly (e.g. by an
 *   operator) — rather than failing through its own code path.
 *
 * A `failed` response never has a computation still running behind it, so
 * stop polling when you get one.
 */
export type DiffsSummaryFailureReason =
  | "test-run-not-ready"
  | "test-run-unavailable"
  | "computation-error"
  | "TIMED_OUT"
  | "TERMINATED"
  | "CANCELLED";

export interface DiffsSummaryResponse {
  /**
   * `pending` — computation queued; `processing` — the test run or summary
   * computation is still running; poll again; `complete` — `data` is
   * populated; `failed` — no result exists and nothing is still computing
   * one, see `reason`. Stop polling on `failed`.
   */
  status: "pending" | "processing" | "complete" | "failed";
  data?: DiffsSummaryDiff[];
  /**
   * Present on `pending`/`processing` responses; says whether the wait is for
   * the test run itself to finish or for the summary computation that
   * follows it.
   */
  message?: string;
  /**
   * Present on complete responses; true when only a subset of selected
   * representative diffs is returned.
   */
  selectionApplied?: boolean;
  /**
   * How many diffs matched the query before representative selection — i.e. the
   * number `includeAllDiffs` would have returned. Present on complete responses
   * from backends that report it (absent from older ones).
   */
  numMatchingDiffs?: number;
  /**
   * Present on complete responses from backends that report it: true when
   * the project has turned off asking agents to credit Meticulous on commits.
   */
  disableAgentCoAuthorCredit?: boolean;
  /** Present only when `status` is `failed`. */
  reason?: DiffsSummaryFailureReason;
}

export interface AgentDiffCommentReply {
  id: string;
  author?: string;
  /**
   * Whether an agent wrote this. A project-token agent has no `author` to give
   * it away and the text carries no marker, so this is the only thing
   * distinguishing an agent's comment from a human's.
   */
  isAgentAuthored: boolean;
  text: string;
}

export interface AgentDiffComment {
  id: string;
  author?: string;
  /** See {@link AgentDiffCommentReply.isAgentAuthored}. */
  isAgentAuthored: boolean;
  text: string;
  x: number;
  y: number;
  replies: AgentDiffCommentReply[];
  isResolved?: boolean;
}

export interface GetDiffCommentsOptions extends ReplayDiffScopeOptions {
  includeResolved?: boolean;
}

export interface AgentDiffCommentMutationResponse {
  commentId: string;
}

/** Omits `commentId` for an approval given without a reason. */
export interface AgentApproveDiffResponse {
  commentId?: string;
}

export type AgentDiffVerdict = "approve" | "reject" | "ignore";

/**
 * One diff of a batch {@link reviewDiffs} call. A reject or ignore needs
 * `reason`, `x` and `y`; an approval takes them all or none. `reportFlake` is
 * an ignore's.
 */
export interface AgentDiffBatchItem {
  replayDiffId: string;
  screenshotName: string;
  reason?: string;
  x?: number;
  y?: number;
  reportFlake?: boolean;
}

/** One entry per diff of a batch, in request order. */
export type AgentDiffBatchResponse = Array<{
  replayDiffId: string;
  screenshotName: string;
  commentId?: string;
}>;

export interface AgentDiffCommentCoordinates {
  /** Required approximate normalized horizontal image coordinate (0..1). */
  x: number;
  /** Required approximate normalized vertical image coordinate (0..1). */
  y: number;
}

/**
 * The agent diffs-summary API contract version this client speaks. Sent on
 * every request so the backend can apply version-appropriate defaults; older
 * backends ignore it. Bump when the client adopts a new default contract.
 *
 * - v1 (no clientVersion sent): behaves as if `--includeDomDiffIds` and
 *   `--includeAllDiffs` were always on — the full set of diffs including
 *   `domDiffIds`. This is the implicit behaviour for pre-versioning clients.
 * - v2: introduces `--includeDomDiffIds` / `--includeAllDiffs` as opt-in flags
 *   (default off), so the response defaults to the curated selected subset
 *   with `domDiffIds` omitted.
 * - v3: returns a flat ordered list without `index` or `outcome`, and makes
 *   `mismatchFraction` opt-in.
 * - v4: returns all diffs up to five and a selected representative subset
 *   above that unless `includeAllDiffs` is explicit; removes per-row
 *   `isSelected` and adds response-level `selectionApplied` metadata.
 */
export const DIFFS_SUMMARY_CLIENT_VERSION = 4;

// ---------------------------------------------------------------------------
// Screenshot DOM Diff types
// ---------------------------------------------------------------------------

export interface ScreenshotDomDiffResponse {
  diffs: Array<{ index: number; content: string }>;
  totalDiffs: number;
}

// ---------------------------------------------------------------------------
// Screenshot JS coverage types
// ---------------------------------------------------------------------------

export type CompactRange = [startLineInc: number, endLineInc: number];
export type FileWithCompactRanges = [filePath: string, ranges: CompactRange[]];

export interface TestRunForCommitResponse {
  /**
   * The id of the most recent user-visible test run for the commit, including
   * one still in progress (`ExecutionError`/`Aborted`/`Skipped` runs are
   * skipped), or `null` if the project has no such run. For a pull request
   * lookup, the run the PR reports, whatever its status.
   */
  testRunId: string | null;
  /**
   * The matched run's status (`null` iff `testRunId` is null). An in-progress
   * status lets the caller decide whether to wait for the run to finish.
   */
  status: TestRunStatus | null;
}

/** The reply to {@link promoteSessions}. */
export interface PromoteSessionsResponse {
  /** Sessions appended to the project's selected set by this call. */
  promotedSessionIds: string[];
  /** Sessions the selected set already held, left untouched. */
  alreadySelectedSessionIds: string[];
  /**
   * A new run completing the commit's base run with the promoting run's
   * replays of the promoted sessions. The commit resolves to it once it has
   * finished post-processing. Null when nothing was newly promoted, or when
   * building it failed after the promotion had committed.
   */
  updatedBaseTestRunId: string | null;
  notes: string[];
}

/** The reply to {@link completeBaseRun}. */
export interface CompleteBaseRunResponse {
  testRunId: string;
  /**
   * The run's status as read when the request was served. Scheduling replays
   * doesn't itself move the status. Coverage is ready only once this is
   * `Success` or `Failure` and `unexecutedSessionCount` is `0`.
   */
  status: TestRunStatus;
  /**
   * Configured sessions still without a result after this call. Stays above
   * `0` with `sessionsScheduled: 0` either because earlier-scheduled work is
   * still in flight, or because what remains is
   * {@link unobtainableSessionCount}.
   */
  unexecutedSessionCount: number;
  /**
   * How many of {@link unexecutedSessionCount} can never gain a result: the
   * chunk covering the session finished without reporting one, and nothing
   * will re-append it. Replaying more cannot reduce it, so "as complete as it
   * can get" is `unexecutedSessionCount === unobtainableSessionCount`, not
   * `0`.
   */
  unobtainableSessionCount: number;
  /**
   * Distinct sessions newly scheduled. `0` means either the run already
   * replayed its whole selected set, or every remaining session is covered by
   * work from an earlier call. The operation is idempotent — a repeat is a
   * no-op, not an error — and it retries sessions whose earlier chunks
   * concluded with `ExecutionError`.
   */
  sessionsScheduled: number;
  /** Distinct sessions in the run's selected set. */
  configuredSessionCount: number;
  /**
   * Configured sessions this run never replayed because another run already
   * had a replay for them on the same build with the same replay settings.
   * Their coverage counts towards this run's total once the run's
   * post-processing has folded it in; until then they are part of
   * {@link unexecutedSessionCount}.
   */
  reusedSessionCount: number;
  /**
   * Configured sessions another test run is replaying right now, on the same
   * build with the same replay settings. This run leaves them to that one
   * rather than replaying the same session twice, so they are not scheduled
   * here — but they are not {@link unobtainableSessionCount} either: they gain
   * a result when the other run finishes, and become
   * {@link reusedSessionCount}. Until then they are part of
   * {@link unexecutedSessionCount}.
   */
  inFlightElsewhereSessionCount: number;
}

export interface TestRunJsCoverageResponse {
  /**
   * Executed line ranges per file across the whole test run, keyed by
   * repo-relative path (from the precomputed, repo-mapped coverage.json).
   */
  files: FileWithCompactRanges[];
}

/**
 * What a test-run getter answers while the run it was asked about hasn't
 * finished — the same `{ status: "processing" }` shape the diffs-summary and
 * check-report getters return while their result is still being computed.
 * Poll again; a run that finishes without the result answers with an error
 * rather than this. `message` names the run and its status.
 */
export interface TestRunProcessingResponse {
  status: "processing";
  message: string;
}

export const isTestRunProcessingResponse = (
  value: unknown,
): value is TestRunProcessingResponse =>
  typeof value === "object" &&
  value !== null &&
  (value as TestRunProcessingResponse).status === "processing";

/**
 * The agent test-run js-coverage API contract version this client speaks. Sent
 * on every request so the backend knows to serve the V2 per-file response
 * ({@link TestRunJsCoverageResponseV2}); older backends that don't
 * understand it fall back to the legacy {@link TestRunJsCoverageResponse}, and
 * pre-versioning clients (which send nothing) still get the legacy shape.
 *
 * - v1 (no clientVersion sent): legacy `files: [path, executedRanges][]`,
 *   including files with no executed coverage.
 * - v2: per-file objects carrying only the requested columns
 *   (executed/executable/uncovered ranges, coverage percentage), files with no
 *   value in any requested column dropped unless `includeAllFiles`, plus
 *   `prDiffOnly`/`globFilter`. At least one column must be requested.
 * - v3: a request naming no `limit` is paginated to the backend's default page
 *   size rather than returning every row. Only the *default* changed, so v3 is
 *   what opts a client in: a v2 client keeps receiving the whole set, and
 *   either version may pass `limit`/`offset` explicitly (`limit: 0` = no
 *   limit). Also adds `includeLineCounts`, `orderBy`/`order`, and a repeatable
 *   `globFilter`.
 * - v4: a run that hasn't finished yet answers 200 with a
 *   {@link TestRunProcessingResponse} instead of HTTP 409, so the response
 *   type is a union the caller must narrow (see
 *   {@link isTestRunProcessingResponse}). Below v4 the 409 is unchanged,
 *   since a client that doesn't narrow would read the coverage as empty.
 */
export const TESTRUN_JS_COVERAGE_CLIENT_VERSION = 4;

/**
 * As {@link TESTRUN_JS_COVERAGE_CLIENT_VERSION}, for
 * `GET test-runs/:id/js-coverage-summary` and
 * `GET test-runs/:id/js-coverage-diff`. Neither route had a contract to
 * negotiate before the processing response, so both start at v1.
 *
 * - v0 (no clientVersion sent): what every published CLI sends; an unfinished
 *   run is HTTP 409.
 * - v1: an unfinished run is 200 with a {@link TestRunProcessingResponse}.
 * - v2: a per-file `js-coverage-diff` response carries the diff's one-line
 *   summary in `notes`.
 */
export const TESTRUN_COVERAGE_AGGREGATE_CLIENT_VERSION = 2;

/**
 * The contract version this client speaks for
 * `GET test-runs/:id/diffs-summary/counts`.
 *
 * - v0 (no clientVersion sent): what every published CLI sends; an unfinished
 *   run is HTTP 409. It used to answer with its live, partial counts — withheld
 *   on every version now, since a partial tally is indistinguishable from a
 *   finished run's, so v0 loses a result it was never meant to be served
 *   rather than keeping it.
 * - v1: an unfinished run is 200 with a {@link TestRunProcessingResponse}.
 */
export const DIFFS_SUMMARY_COUNTS_CLIENT_VERSION = 1;

/**
 * The contract version this client speaks for
 * `GET replay-diffs/:id/js-coverage-diff`. Its own constant rather than
 * {@link TESTRUN_JS_COVERAGE_CLIENT_VERSION}: that versions the test-run
 * coverage response's shape and columns, and this route shares none of it.
 *
 * - v0 (no clientVersion sent): every differing file, as before. What every
 *   published CLI sends, so it keeps the unpaged behaviour it was written for.
 * - v1: a request naming no `limit` is paginated to the backend's default page
 *   size, and the response carries `totalFiles`. Only the *default* changed —
 *   either version may pass `limit`/`offset` explicitly (`limit: 0` = all).
 * - v2: a replay diff whose base or head replay hasn't finished answers 200
 *   with a {@link TestRunProcessingResponse} instead of HTTP 404, so the
 *   response type is a union the caller must narrow. Below v2 the 409 a
 *   current backend sends for that state keeps an unaware client from reading
 *   the diff as empty.
 * - v3: the response carries the diff's one-line summary (files added,
 *   removed and modified) in `notes`.
 */
export const REPLAY_DIFF_JS_COVERAGE_DIFF_CLIENT_VERSION = 3;

/**
 * The contract version this client speaks for `GET replays/:id/js-coverage`.
 *
 * - v0 (no clientVersion sent): what every published CLI sends; a replay that
 *   hasn't finished is HTTP 409 (formerly 404, "no coverage artifact").
 * - v1: an unfinished replay is 200 with a {@link TestRunProcessingResponse}.
 */
export const REPLAY_JS_COVERAGE_CLIENT_VERSION = 1;

/** Which columns/rows the V2 test-run coverage response should carry. */
export interface TestRunJsCoverageOptions {
  /**
   * Return every file regardless of the requested columns (otherwise a file is
   * dropped unless a requested column has a value for it).
   */
  includeAllFiles?: boolean;
  /**
   * Keep only repo file paths matching any of these gitignore-style globs.
   * A bare string is accepted for backwards compatibility.
   */
  globFilter?: string | string[];
  includeExecutedRanges?: boolean;
  includeExecutableRanges?: boolean;
  includeUncoveredRanges?: boolean;
  /**
   * Add `executedLines`/`executableLines`/`uncoveredLines` counts — the same
   * lines the ranges describe, counted, and orders of magnitude smaller.
   */
  includeLineCounts?: boolean;
  includeCoveragePercentage?: boolean;
  /** Scope coverage to the PR diff (coverage.pr.json) instead of the whole run. */
  prDiffOnly?: boolean;
  /**
   * Scope coverage to the expanded edited lines
   * (`coverage.expanded-edited-lines.json.gz`). Runs that have no
   * expanded-edited-lines coverage fail with HTTP 404 instead of falling back
   * to the PR diff; request `prDiffOnly` for that.
   */
  expandedEditedLines?: boolean;
  /** Order rows by this field; defaults to `repoFilePath`. */
  orderBy?: CoverageOrderByField;
  /**
   * Sort direction. Defaults to ascending for `repoFilePath` and descending
   * for the numeric fields, so ordering by one of those surfaces the files
   * worth looking at first.
   */
  order?: "asc" | "desc";
  /** Maximum rows; `0` means no limit. Omitted means the backend's default page. */
  limit?: number;
  /** Rows to skip before `limit`. */
  offset?: number;
  /**
   * Additional test run IDs whose coverage is unioned with `testRunId`'s —
   * e.g. to show a run's normal coverage plus the coverage of a few extra
   * runs. Must belong to the same project as `testRunId`.
   */
  unionTestRunIds?: string[];
}

/**
 * A per-file row in the V2 test-run coverage response. `repoFilePath` is
 * always present; each other field is included only when the caller opted into
 * it, in this declaration order. Ranges are repo-relative and normalized.
 */
export interface TestRunCoverageFile {
  repoFilePath: string;
  executedRanges?: CompactRange[];
  /** Statically-executable lines unioned with executed lines (executed ⊆ executable). */
  executableRanges?: CompactRange[];
  /** executable − executed. */
  uncoveredRanges?: CompactRange[];
  /** The same lines `executedRanges` describes, counted (`includeLineCounts`). */
  executedLines?: number;
  /** The same lines `executableRanges` describes, counted (`includeLineCounts`). */
  executableLines?: number;
  /** `executableLines - executedLines` (`includeLineCounts`). */
  uncoveredLines?: number;
  /** `100 × |executed| / |executable|`, in 0–100; `null` when no executable lines. */
  coveragePercentage?: number | null;
}

export interface TestRunJsCoverageResponseV2 {
  files: TestRunCoverageFile[];
  notes?: AgentResponseNotes;
  /**
   * How many files matched before `limit`/`offset` were applied, so a caller
   * can tell a page from the whole set. Equal to `files.length` when nothing
   * was paginated away.
   */
  totalFiles: number;
}

/**
 * Free-text caveats about an otherwise-normal response, written by the backend
 * and relayed to stderr by the CLI (`logResponseNotes`) — e.g. that a base
 * run's coverage is real but covers fewer sessions than its selected set.
 *
 * Always optional, and never load-bearing: anything a caller must act on is in
 * the response body proper or is an error. A response with nothing to remark on
 * omits the field, so an older CLI simply prints nothing.
 */
export type AgentResponseNotes = string[];

/**
 * Whether `executedRanges` should be requested/printed when the caller didn't
 * explicitly ask for it — true unless another column flag was explicitly set,
 * preserving the historical default of executed ranges for a bare invocation.
 * Shared by {@link getTestRunJsCoverage}, {@link getProjectJsCoverage}, and the
 * CLI's `determineColumns` (`public_packages/cli/src/commands/agent/coverage-columns.util.ts`).
 */
export const shouldDefaultToExecutedRanges = (
  columnFlags: Pick<
    TestRunJsCoverageOptions,
    | "includeExecutedRanges"
    | "includeExecutableRanges"
    | "includeUncoveredRanges"
    | "includeLineCounts"
    | "includeCoveragePercentage"
  >,
): boolean =>
  columnFlags.includeExecutedRanges ||
  !(
    columnFlags.includeExecutableRanges ||
    columnFlags.includeUncoveredRanges ||
    columnFlags.includeLineCounts ||
    columnFlags.includeCoveragePercentage
  );

/** The per-file fields a coverage request can be ordered by. */
export const COVERAGE_ORDER_BY_FIELDS = [
  "repoFilePath",
  "executedLines",
  "executableLines",
  "uncoveredLines",
  "coveragePercentage",
] as const;

export type CoverageOrderByField = (typeof COVERAGE_ORDER_BY_FIELDS)[number];

/**
 * Which columns/rows the project coverage response should carry. A subset of
 * {@link TestRunJsCoverageOptions}: there is no `prDiffOnly` (a project has no
 * PR) and no `unionTestRunIds` (the run is resolved server-side). OAuth users
 * may pass `project` to override their configured default project; project API
 * tokens derive the project from the token.
 */
export interface ProjectJsCoverageOptions {
  project?: string;
  includeAllFiles?: boolean;
  globFilter?: string | string[];
  includeExecutedRanges?: boolean;
  includeExecutableRanges?: boolean;
  includeUncoveredRanges?: boolean;
  includeLineCounts?: boolean;
  includeCoveragePercentage?: boolean;
  orderBy?: CoverageOrderByField;
  order?: "asc" | "desc";
  limit?: number;
  offset?: number;
}

export interface ProjectJsCoverageResponse {
  /**
   * The test run the project's coverage was resolved to (the project's latest
   * successful run — the same one the webapp's project coverage view uses), or
   * `null` when the project has no such run. `files` is empty when `null`.
   */
  testRunId: string | null;
  /**
   * The resolved run's commit — so a caller can tell this coverage may
   * describe an older commit than the one they actually asked about (this
   * endpoint always resolves the project's own latest successful run, not
   * any particular commit). Absent when `testRunId` is `null`.
   */
  commitSha?: string;
  files: TestRunCoverageFile[];
  notes?: AgentResponseNotes;
  /** As {@link TestRunJsCoverageResponseV2.totalFiles}; `0` when no run resolved. */
  totalFiles: number;
}

/**
 * A test run's aggregate coverage, over every file the run has coverage for.
 *
 * Use this rather than summing {@link TestRunCoverageFile} rows: the per-file
 * response drops files with no value in the requested columns, so an aggregate
 * built from those rows leaves the zero-coverage files out of its own
 * denominator and overstates coverage. These are the numbers the webapp's
 * coverage view shows.
 */
export interface TestRunJsCoverageSummaryResponse {
  testRunId: string;
  /** The run's own commit. */
  commitSha: string;
  /**
   * The commit the source maps were built at, which the coverage line numbers
   * reference — on a PR run the merge commit, not `commitSha`.
   */
  executionSha: string;
  /** Files the run has coverage rows for, zero-coverage files included. */
  files: number;
  /**
   * Files whose source could not be parsed, so every line in them counts as
   * executable. Absent when none failed.
   */
  filesFailedToParse?: number;
  executedLines: number;
  /**
   * Statically-classified executable lines unioned with the executed lines,
   * summed over every file — the same definition as the per-file
   * `executableRanges` column.
   */
  executableLines: number;
  /** `executableLines - executedLines`. */
  uncoveredLines: number;
  /**
   * `100 × executedLines / executableLines`, or `null` when the run has no
   * executable lines at all.
   */
  coveragePercentage: number | null;
  /**
   * The optimistic end of the range the webapp displays: the same percentage
   * with the assumed-executable lines of files that failed to parse excluded
   * from the denominator. Absent when no file failed to parse (it would equal
   * `coveragePercentage`), and when the discount leaves nothing to divide by.
   */
  coveragePercentageMax?: number;
}

export interface ProjectJsCoverageSummaryResponse {
  /**
   * Totals for the project's latest successful test run, or `null` when the
   * project has no such run.
   */
  summary: TestRunJsCoverageSummaryResponse | null;
}

export interface ReplayJsCoverageResponse {
  /**
   * Executed line ranges for a single replay (whole replay, or one screenshot),
   * keyed by repo-relative path. Source-map paths that don't resolve to a repo
   * file are dropped. `null` only when a specific screenshot has no coverage.
   */
  files: FileWithCompactRanges[] | null;
}

export interface CoverageFileDiff {
  /** Repo-relative file path. */
  filePath: string;
  status: "added" | "removed" | "modified";
  baseRanges: CompactRange[];
  headRanges: CompactRange[];
}

/**
 * How a head run's coverage differs from a base run's, over executed lines.
 *
 * `uniqueLinesAdded`/`regressedLines` are the two directions of the symmetric
 * difference, so `headExecutedLines - baseExecutedLines` always equals
 * `uniqueLinesAdded - regressedLines`.
 */
export interface CoverageDiffDelta {
  /** Files whose executed lines differ at all. */
  files: number;
  filesAdded: number;
  filesRemoved: number;
  filesModified: number;
  baseExecutedLines: number;
  headExecutedLines: number;
  /** Lines executed at head that base never executed. */
  uniqueLinesAdded: number;
  /** Lines base executed that head no longer does. */
  regressedLines: number;
}

/**
 * Whole-test-run coverage diff: a head run against the base run it was compared
 * against.
 *
 * The two sides are different commits whenever the change altered anything, so
 * the same line-shift caveat as {@link ReplayDiffJsCoverageDiffResponse}
 * applies — see {@link TestRunJsCoverageDiffResponse.baseExecutionSha}. In a
 * file the change edited, a `modified` entry may be the lines having moved
 * rather than its coverage having changed; `added`/`removed` entries are
 * unaffected.
 */
export interface TestRunJsCoverageDiffResponse {
  /** The run the diff is for (the head side). */
  testRunId: string;
  /** The run it compares against — `testRunId`'s own base run. */
  baseTestRunId: string;
  /** The commit the head side's line numbers reference. */
  executionSha: string;
  /**
   * The commit the base side's line numbers reference. Differs from
   * `executionSha` for any run whose change actually altered something, so a
   * file the change edited has its lines shifted and its ranges differ whether
   * or not its coverage did. Only edited files are affected — every other file
   * has identical line numbers on both sides — and `filesAdded`/`filesRemoved`
   * never are, since whether a file executed anything doesn't depend on where
   * its lines sit.
   */
  baseExecutionSha: string;
  /**
   * Per-file executed-line differences; files that match exactly are absent.
   * A page of them, ordered by repo path. Absent entirely when `summaryOnly`
   * was requested.
   */
  diff?: CoverageFileDiff[];
  /**
   * Differing files before `limit`/`offset`, so a page can be told from the
   * whole set. Absent alongside `diff` when `summaryOnly` was requested.
   */
  totalFiles?: number;
  /** Aggregate difference, over every file — not only the ones in `diff`. */
  delta: CoverageDiffDelta;
  notes?: AgentResponseNotes;
}

export interface TestRunJsCoverageDiffOptions {
  globFilter?: string | string[];
  /**
   * Ask for `delta` alone, leaving `diff` off the response. The per-file list
   * is the bulk of this response on a large repo, and it isn't computed at all
   * when this is set.
   */
  summaryOnly?: boolean;
  /**
   * Page of the per-file diff. Absent means the backend's default page size;
   * `0` means every differing file.
   */
  limit?: number;
  offset?: number;
}

/**
 * How a test run's coverage differs from that of the base run it was compared
 * against, so the base is not a
 * parameter. Rejected for a base run, which has no base of its own.
 */
export const getTestRunJsCoverageDiff = async (
  client: MeticulousClient,
  testRunId: string,
  options?: TestRunJsCoverageDiffOptions,
): Promise<TestRunJsCoverageDiffResponse | TestRunProcessingResponse> => {
  const params: Record<string, string | string[]> = {
    clientVersion: String(TESTRUN_COVERAGE_AGGREGATE_CLIENT_VERSION),
  };
  const globs = (
    typeof options?.globFilter === "string"
      ? [options.globFilter]
      : (options?.globFilter ?? [])
  ).filter((glob) => glob !== "");
  if (globs.length > 0) {
    params.globFilter = globs;
  }
  if (options?.summaryOnly) {
    params.summaryOnly = "true";
  }
  if (options?.limit != null) {
    params.limit = String(options.limit);
  }
  if (options?.offset != null) {
    params.offset = String(options.offset);
  }
  const { data } = await client
    .get(`agent/test-runs/${testRunId}/js-coverage-diff`, { params })
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

export interface ReplayDiffJsCoverageDiffResponse {
  /**
   * Base/head executed line ranges and their diff, all keyed by repo-relative
   * path. Source-map paths that don't resolve to a repo file (e.g. a file
   * deleted at head, or third-party code) are dropped.
   */
  base: FileWithCompactRanges[] | null;
  head: FileWithCompactRanges[] | null;
  /**
   * Per-file coverage diff, computed over base/head *before* empty rows are
   * dropped, whereas the returned `base`/`head` arrays drop files with no
   * executed ranges unless `includeAllFiles`. So a `diff` entry can reference a
   * file absent from `base`/`head` (e.g. a file executed only on head is
   * `added` in `diff` but its empty base row is dropped from `base`); don't
   * assume every `diff.filePath` is present in both arrays.
   */
  diff: CoverageFileDiff[];
  /**
   * Differing files before `limit`/`offset`, so a page can be told from the
   * whole diff. Absent from an older backend that doesn't page this route.
   * Only `diff` is paged; `base`/`head` carry no page of their own.
   */
  totalFiles?: number;
  /**
   * Status breakdown over the whole diff, not the returned page. Absent from an
   * older backend, in which case the returned rows are the whole diff and can
   * be counted directly.
   */
  filesAdded?: number;
  filesRemoved?: number;
  filesModified?: number;
  notes?: AgentResponseNotes;
}

// ---------------------------------------------------------------------------
// Screenshot URLs types
// ---------------------------------------------------------------------------

export interface ScreenshotUrlsResponse {
  outcome: string;
  before?: string;
  after?: string;
  diffImage?: string;
}

/**
 * The contract version this client speaks for
 * `GET replay-diffs/:id/screenshots/:name/image-urls`.
 *
 * - v0 (no clientVersion sent): a lone screenshot's `before`/`after` URL is
 *   also returned as `screenshot`, which older CLIs read.
 * - v1: no `screenshot` field.
 */
export const IMAGE_URLS_CLIENT_VERSION = 1;

// ---------------------------------------------------------------------------
// Timeline types (timeline, timeline-diff, event, event-diff)
// ---------------------------------------------------------------------------

/**
 * v1 (no clientVersion): flat rows of both timelines. v2: kind-aware alignment
 * with event ids, row filters and paging.
 */
export const TIMELINE_DIFF_CLIENT_VERSION = 2;

export const MAX_TIMELINE_LIMIT = 1000;

export const TIMELINE_DISPLAY_KINDS = [
  "user",
  "network",
  "asset",
  "websocket",
  "screenshot",
  "url",
  "subframe",
  "console",
  "log",
  "error",
  "timeout",
  "warning",
  "storage",
  "limit",
  "container",
  "backend",
] as const;

export type TimelineDisplayKind = (typeof TIMELINE_DISPLAY_KINDS)[number];

export type TimelineDiffStatus = "identical" | "added" | "removed" | "changed";

export interface TimelineRow {
  eventId: string;
  timeMs: number;
  kind: TimelineDisplayKind;
  /** Absent for screenshots, whose eventId is already their name. */
  description?: string;
  /** How many identical events the row stands for; omitted when one. */
  count?: number | undefined;
}

export interface TimelineDiffEntry extends TimelineRow {
  diff: TimelineDiffStatus;
  changes?: string[];
}

/** `notes` carry the event counts and replay ids; the CLI relays them to stderr. */
export interface ReplayTimelineResponse {
  entries: TimelineRow[];
  notes?: AgentResponseNotes;
}

export interface TimelineDiffResponse {
  entries: TimelineDiffEntry[];
  notes?: AgentResponseNotes;
}

/** One recorded target element, aligned against the replay's matched path. */
export interface PathAlignmentRow {
  /** `-` a target element the matcher skipped, `+` an extra replay element. */
  marker: " " | "-" | "+";
  /**
   * The target element (the replay's, on a `+` row), with everything the
   * matcher compares, as it compares it:
   * `button:nth(1).btn[type="submit"] text="Save" firstText[0]="Save" (unscored: #save)`.
   * `:nth` is the 0-based index among element siblings. `unscored:` holds
   * what's recorded but not scored: the id only narrows the search, and the
   * other attributes in it aren't compared. Values are normalized
   * as the matcher normalizes them, including the project's configured
   * attribute-value patterns. An id or attribute value with no stable
   * identity is left as `[id]` / `[name]`; a value over 200 characters is cut
   * short, ending in its full length and a hash.
   */
  element: string;
  /**
   * `12.9/24: nthChild 1, tagName 1, attributes 10, text 0`: below the
   * maximum, what each component the target has scored.
   */
  score?: string;
  /** The replay element paired with `element`, when it differs from it. */
  matched?: string;
  narrowing?: string;
}

export interface UserEventDetails {
  type: string;
  originalEventIndex?: number;
  result: "success" | "failed" | "warning";
  matchType?: string;
  /** On a rejected match, that of the closest candidate turned down. */
  confidence?: number;
  pathMatchScore?: number;
  maxPathMatchScore?: number;
  isCachedSelectorMatch?: boolean;
  waitedForTarget?: boolean;
  selectorPatchCount?: number;
  input?: UserEventInput;
  coordinates?: { x: number; y: number };
  boundingBox?: { left: number; top: number; width: number; height: number };
  cursorMovedTo?: { x: number; y: number };
  /** The recorded target, in the same form as {@link PathAlignmentRow.element}. */
  target?: string;
  match?: string;
  /** Placed relative to the matched element (`the match's ancestor body`). */
  elementAtCoordinates?: string;
  /**
   * 0-based child indices from `<body>` down to the element at the
   * coordinates, with a `0` entry for each shadow root crossed.
   */
  elementAtCoordinatesPath?: number[];
  obscuredBy?: string;
  /**
   * 0-based child indices from `<body>` down to the element that obscured
   * the press, with a `0` entry for each shadow root crossed.
   */
  obscuredByPath?: number[];
  clickedOnContainingAncestor?: boolean;
  /** Elements from `<body>` down to the recorded target, not counting shadow or iframe roots. */
  targetDepth?: number;
  /** Elements from `<body>` down to the matched element, not counting shadow or iframe roots. */
  matchDepth?: number;
  path?: PathAlignmentRow[];
  error?: { name: string; message: string };
}

/** The recorded event's inputs, only those set or not at their default. */
export interface UserEventInput {
  key?: string;
  modifiers?: string[];
  button?: number;
  clickCount?: number;
  deltaX?: number;
  deltaY?: number;
  scrollTop?: number;
  scrollLeft?: number;
  inputType?: string;
  data?: string;
  value?: string;
  innerWidth?: number;
  innerHeight?: number;
}

/** The `user` entry that ends a replay at its maximum duration. */
export interface ReplayStoppedDetails {
  type: "reached-max-duration";
  maxDurationMs: number;
}

export interface NetworkEventDetails {
  method: string;
  url: string;
  operationName?: string;
  requestBody?: string;
  /** Stubbed requests: the request headers matching reads; it ignores the rest. */
  identityHeaders?: Record<string, string>;
  outcome: string;
  classification?: "fullMatch" | "partialMatch" | "noMatch";
  matchIndex?: MatchIndexSummary;
  matchedRequest?: {
    method: string;
    url: string;
    operationName?: string;
    requestBody?: string;
    identityHeaders?: Record<string, string>;
    /** `seq:3` from the request index, else `<time of day> #<occurrence>`. */
    recording?: string;
  };
  repairSource?: string;
  transformationsApplied?: string[];
  status?: number;
  responseMimeType?: string;
  /** The headers served: the recording's, or the custom response's. */
  responseHeaders?: Record<string, string>;
  responseBody?: string;
  /** Asset loads only. */
  responseSize?: number;
  contentHash?: string;
  /** Stubbed requests: the recorded latency replay reproduced, in replay time. */
  durationMs?: number;
  /** Asset loads: the wall-clock time the load took. */
  loadTimeMs?: number;
  numChunks?: number;
  completed?: boolean;
}

export interface MatchIndexSummary {
  decision:
    | "matched"
    | "donor-matched"
    | "donor-overlaid"
    | "partial-match"
    | "no-match";
  tiers?: string[];
  reason?: string;
  detail?: string;
}

export interface MessageEventDetails {
  type?: string;
  message: string;
  /** Source-mapped where the replay mapped it. */
  stack?: string;
  location?: string;
  timeoutInMs?: number;
  urls?: string[];
  urlsThatHadPerformanceEntries?: string[];
  resourceTypes?: string[];
}

export interface ScreenshotEventDetails {
  screenshotName: string;
  identifier: ScreenshotIdentifier;
  /** How the replay diff found it changed, as its timeline-diff row says. */
  change?: string;
  mismatchFraction?: number;
  /** Counted since the page loaded (a full-page navigation resets them). */
  numReactCommits?: number;
  numReactComponents?: number;
  numReactComponentRenders?: number;
}

export interface UrlEventDetails {
  url: string;
  urlPattern?: string;
  status?: number;
  requestHeaders?: Record<string, string>;
  responseHeaders?: Record<string, string>;
}

export interface StorageEventDetails {
  storageType: "localStorage" | "sessionStorage";
  key: string;
  found?: boolean;
  value?: string;
}

export interface LimitEventDetails {
  entryKind: string;
  limit: number;
  numOmitted?: number;
}

export interface ContainerLogDetails {
  severity?: string;
  stream?: string;
  source?: string;
  message: string;
  stackTrace?: string;
}

export interface BackendRequestDetails {
  method: string;
  path: string;
  query?: string;
  technology: string;
  outcome: string;
  status?: number;
  matchTier?: string;
}

/** One section per display kind, named after it. */
export interface TimelineEventDetails {
  eventId: string;
  timeMs: number;
  /**
   * Event diffs only: the click, key press or screenshot, shared by both
   * replays, the event follows (`after user:12`, or `start`).
   */
  segment?: string;
  kind: TimelineDisplayKind;
  entryKind: string;
  user?: UserEventDetails | ReplayStoppedDetails;
  network?: NetworkEventDetails;
  websocket?: Record<string, unknown>;
  screenshot?: ScreenshotEventDetails;
  url?: UrlEventDetails;
  message?: MessageEventDetails;
  warning?: Record<string, unknown>;
  storage?: StorageEventDetails;
  limit?: LimitEventDetails;
  container?: ContainerLogDetails;
  backend?: BackendRequestDetails;
}

/** One field of an event's details, compared between base and head. */
export interface TimelineEventFieldDiff {
  /** `identical`, `changed`, or `removed` / `added` when only base / head has it. */
  diff: TimelineDiffStatus;
  /** Its path in the event's details, e.g. `user.confidence`, `user.path[27]`. */
  field: string;
  base?: unknown;
  head?: unknown;
}

export interface TimelineEventDiffResponse {
  eventId: string;
  fields: TimelineEventFieldDiff[];
  notes?: AgentResponseNotes;
}

export interface TimelineFilterOptions {
  /** Display kinds to include, or "all"; defaults to the curated high-signal set. */
  kinds?: TimelineDisplayKind[] | "all" | undefined;
  sinceMs?: number | undefined;
  untilMs?: number | undefined;
  /** Only the window between the previous screenshot and this one. */
  screenshotName?: string | undefined;
}

export interface TimelinePagingOptions {
  /** Rows per page; the backend defaults to 100. */
  limit?: number | undefined;
  offset?: number | undefined;
}

export interface TimelineOptions
  extends TimelineFilterOptions, TimelinePagingOptions {}

export interface TimelineDiffOptions
  extends TimelineOptions, ReplayDiffScopeOptions {
  /** Return identical rows too, instead of only differences plus context. */
  includeIdenticalEvents?: boolean | undefined;
}

export interface TimelineEventDiffOptions extends ReplayDiffScopeOptions {
  /** Return the identical fields too, not only those that differ. */
  includeIdenticalFields?: boolean | undefined;
}

// ---------------------------------------------------------------------------
// Structured session data types
// ---------------------------------------------------------------------------

export interface StructuredSessionSummary {
  sessionId: string;
  startUrl: string;
  viewport?: { width: number; height: number };
  eventCount: number;
  totalDurationMs: number;
  networkRequestCount: number;
  pageNavigations: string[];
}

export interface StructuredUserEvent {
  index: number;
  type: string;
  selector: string;
  timestampMs: number;
  coordinates?: { x: number; y: number };
}

export interface NetworkRequestSummaryEntry {
  order: number;
  method: string;
  url: string;
  status: number;
  contentType: string | null;
  timeMs: number;
}

export interface NetworkRequestEntry {
  order: number;
  startedDateTime: string;
  request: {
    method: string;
    url: string;
    headers: Array<{ name: string; value: string }>;
    queryString: Array<{ name: string; value: string }>;
    postData?: { mimeType: string; text?: string };
  };
  response: {
    status: number;
    headers: Array<{ name: string; value: string }>;
    content: { mimeType: string; text?: string; encoding?: string };
  };
  timeMs: number;
}

export interface SessionStorageSnapshot {
  cookies: Array<{
    name: string;
    domain: string | null;
    path?: string;
    sameSite?: string;
    secure?: boolean;
    httpOnly?: boolean;
  }>;
  localStorage: Array<{ key: string; value: string }>;
  sessionStorage?: Array<{ key: string; value: string }>;
  indexedDb?: Array<{
    databaseName: string;
    objectStoreName: string;
    entryCount: number;
  }>;
}

export interface UrlHistoryEntry {
  timestampMs: number;
  url: string;
  urlPattern?: string;
}

export interface WebSocketSummaryEntry {
  connectionId: number;
  url: string;
  eventCount: number;
}

export interface StructuredSessionDataResponse {
  summary: StructuredSessionSummary;
  userEvents: StructuredUserEvent[];
  networkRequests: {
    summary: NetworkRequestSummaryEntry[];
    entries: NetworkRequestEntry[];
  };
  storage: SessionStorageSnapshot;
  urlHistory: UrlHistoryEntry[];
  context: SessionContext | null;
  webSockets?: {
    summary: WebSocketSummaryEntry[];
    connections: Array<{
      connectionId: number;
      url: string;
      events: unknown[];
    }>;
  };
}

// ---------------------------------------------------------------------------
// Telemetry types
// ---------------------------------------------------------------------------

export type AgentFeature = "debug-replay-diff" | "debug-replay";

// ---------------------------------------------------------------------------
// Feedback types
// ---------------------------------------------------------------------------

export type AgentFeedbackOutcome = "helped" | "neutral" | "hindered";

export interface AgentFeedbackResponse {
  feedbackId: string;
}

// ---------------------------------------------------------------------------
// API methods
// ---------------------------------------------------------------------------

export const trackAgentFeatureUsage = async ({
  client,
  feature,
  project,
}: {
  client: MeticulousClient;
  feature: AgentFeature;
  project: string | undefined;
}): Promise<void> => {
  await client
    .post(
      "agent/telemetry",
      { feature },
      project ? { params: { project } } : undefined,
    )
    .catch(() => {
      // Telemetry is best-effort — never fail the command
    });
};

/**
 * Submit free-form feedback about Meticulous to the Meticulous team. Unlike
 * telemetry, errors propagate to the caller instead of being swallowed.
 */
export const submitAgentFeedback = async ({
  client,
  message,
  outcome,
  testRunId,
  skill,
  agentName,
  agentModel,
  project,
}: {
  client: MeticulousClient;
  message: string;
  outcome?: AgentFeedbackOutcome | undefined;
  testRunId?: string | undefined;
  skill?: string | undefined;
  agentName?: string | undefined;
  agentModel?: string | undefined;
  project?: string | undefined;
}): Promise<AgentFeedbackResponse> => {
  const { data } = await client
    .post(
      "agent/feedback",
      {
        message,
        ...(outcome != null ? { outcome } : {}),
        ...(testRunId != null ? { testRunId } : {}),
        ...(skill != null ? { skill } : {}),
        ...(agentName != null ? { agentName } : {}),
        ...(agentModel != null ? { agentModel } : {}),
      },
      project ? { params: { project } } : undefined,
    )
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

export const getTestRunDiffsSummary = async (
  client: MeticulousClient,
  testRunId: string,
  options?: DiffsSummaryOptions,
): Promise<DiffsSummaryResponse> => {
  const params: Record<string, string> = {
    clientVersion: String(DIFFS_SUMMARY_CLIENT_VERSION),
  };
  if (options?.includeReplayIds) {
    params.includeReplayIds = "true";
  }
  if (options?.includeMismatchFraction) {
    params.includeMismatchFraction = "true";
  }
  if (options?.includeDomDiffIds) {
    params.includeDomDiffIds = "true";
  }
  if (options?.includeSimilarGroupId || options?.similarGroupId) {
    params.includeSimilarGroupId = "true";
  }
  if (options?.similarGroupId) {
    params.similarGroupId = options.similarGroupId;
  }
  if (options?.includeAllDiffs) {
    params.includeAllDiffs = "true";
  }
  if (options?.orderByReplayDiffs) {
    params.orderByReplayDiffs = "true";
  }
  if (options?.includeReviews || options?.includeReviewDecisions) {
    params.includeReviews = "true";
  }
  if (options?.onlyUnreviewed) {
    params.onlyUnreviewed = "true";
  }
  if (options?.onlyRejected) {
    params.onlyRejected = "true";
  }
  if (options?.onlyWithComments) {
    params.onlyWithComments = "true";
  }
  const { data } = await client
    .get(`agent/test-runs/${testRunId}/diffs-summary`, { params })
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return normalizeDiffsSummaryResponse(
    data as DiffsSummaryResponse | LegacyDiffsSummaryResponse,
    options,
  );
};

interface LegacyDiffsSummaryResponse extends Omit<
  DiffsSummaryResponse,
  "data"
> {
  data?: DiffsSummaryReplayDiff[];
}

const normalizeDiffsSummaryResponse = (
  response: DiffsSummaryResponse | LegacyDiffsSummaryResponse,
  options: DiffsSummaryOptions | undefined,
): DiffsSummaryResponse => {
  const { data, ...metadata } = response;
  if (data == null) {
    return response as DiffsSummaryResponse;
  }
  // A v3+ backend already returns the flat shape, with mismatchFraction
  // already projected server-side (the request carried includeMismatchFraction)
  // — nothing left to normalize.
  if (data.length === 0 || !("screenshots" in data[0])) {
    return normalizeCurrentDiffsResponse(
      metadata,
      data as CompatibilityDiff[],
      options,
    );
  }
  // Legacy (pre-v3) backend: predates clientVersion gating entirely, so this
  // path exists only until every backend a published client might talk to is
  // on v3+ — remove once that's true (or, if self-hosted/enterprise backends
  // can stay on older versions indefinitely, keep it and drop this note).
  const entries = (data as DiffsSummaryReplayDiff[])
    .flatMap((replayDiff) =>
      replayDiff.screenshots.map((screenshot) => ({
        index: screenshot.index,
        diff: {
          replayDiffId: replayDiff.replayDiffId,
          screenshotName: screenshot.screenshotName,
          ...(options?.includeMismatchFraction &&
          screenshot.mismatchFraction != null
            ? { mismatchFraction: screenshot.mismatchFraction }
            : {}),
          ...(screenshot.domDiffIds != null
            ? { domDiffIds: screenshot.domDiffIds }
            : {}),
          ...(screenshot.similarGroupId != null
            ? { similarGroupId: screenshot.similarGroupId }
            : {}),
          ...(screenshot.isSelected != null
            ? { isSelected: screenshot.isSelected }
            : {}),
          ...(screenshot.decision != null
            ? { decision: screenshot.decision }
            : {}),
          ...(screenshot.openComments != null
            ? { openComments: screenshot.openComments }
            : {}),
          ...(replayDiff.baseReplayId != null
            ? { baseReplayId: replayDiff.baseReplayId }
            : {}),
          ...(replayDiff.headReplayId != null
            ? { headReplayId: replayDiff.headReplayId }
            : {}),
        } satisfies CompatibilityDiff,
      })),
    )
    .sort((a, b) => a.index - b.index);
  return normalizeCurrentDiffsResponse(
    metadata,
    entries.map(({ diff }) => diff),
    options,
  );
};

interface CompatibilityDiff extends DiffsSummaryDiff {
  isSelected?: boolean;
}

/**
 * Mirrors the backend's `DEFAULT_REPRESENTATIVE_SELECTION_THRESHOLD` for the
 * old-backend shim below. Kept in sync by hand since the client and backend
 * are separate packages.
 */
const LEGACY_REPRESENTATIVE_SELECTION_THRESHOLD = 5;

const normalizeCurrentDiffsResponse = (
  metadata: Omit<DiffsSummaryResponse, "data">,
  data: CompatibilityDiff[],
  options: DiffsSummaryOptions | undefined,
): DiffsSummaryResponse => {
  const isOldBackend = metadata.selectionApplied == null;
  const canCapToRepresentativeSubset =
    isOldBackend &&
    options?.includeAllDiffs !== true &&
    // onlyRejected/onlyWithComments always return every matching difference —
    // never subject to the representative-subset cap (see the backend's
    // agent.diffs-summary.utils.ts) — so an old backend's response to either
    // is already complete and must not be re-capped here.
    options?.onlyRejected !== true &&
    options?.onlyWithComments !== true &&
    data.length > LEGACY_REPRESENTATIVE_SELECTION_THRESHOLD &&
    // Only cap when every row reports isSelected. A partially-present field
    // would otherwise arm the filter below and then silently drop rows where
    // it happens to be missing — requiring it on every row is the safe
    // direction: worst case we skip capping, never wrongly drop a diff.
    data.every((diff) => diff.isSelected != null);
  let selectedData = data;
  let cappingApplied = false;
  if (canCapToRepresentativeSubset) {
    const selected = data.filter((diff) => diff.isSelected === true);
    // Mirror the backend's onlyUnreviewed fallback: if every representative
    // diff has already been reviewed away, the intersection is empty — fall
    // back to every matching difference rather than reporting a false
    // "nothing left".
    if (selected.length > 0) {
      selectedData = selected;
      cappingApplied = selected.length < data.length;
    }
  }
  const selectionApplied =
    metadata.selectionApplied ?? (cappingApplied || undefined);
  // Only report a matching count we actually know: from the backend, or — when
  // this client did the capping itself — the pre-cap set it capped.
  const numMatchingDiffs =
    metadata.numMatchingDiffs ?? (cappingApplied ? data.length : undefined);
  return {
    ...metadata,
    ...(selectionApplied != null ? { selectionApplied } : {}),
    ...(numMatchingDiffs != null ? { numMatchingDiffs } : {}),
    data: selectedData.map(({ isSelected: _isSelected, ...diff }) => diff),
  };
};

export const getDiffComments = async (
  client: MeticulousClient,
  replayDiffId: string,
  screenshotName: string,
  options: GetDiffCommentsOptions = {},
): Promise<AgentDiffComment[]> => {
  const params = replayDiffScopeParams(options);
  if (options.includeResolved) {
    params.includeResolved = "true";
  }
  const { data } = await client
    .get(
      `agent/replay-diffs/${replayDiffId}/screenshots/${encodeURIComponent(screenshotName)}/comments`,
      { params },
    )
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

/** Record an agent review rejecting one screenshot difference. */
export const rejectDiff = async ({
  client,
  replayDiffId,
  screenshotName,
  reason,
  x,
  y,
}: {
  client: MeticulousClient;
  replayDiffId: string;
  screenshotName: string;
  reason: string;
  x: number;
  y: number;
}): Promise<AgentDiffCommentMutationResponse> => {
  const { data } = await client
    .post(
      `agent/replay-diffs/${replayDiffId}/screenshots/${encodeURIComponent(screenshotName)}/reject`,
      { reason, x, y },
    )
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

/**
 * Record an agent review approving one screenshot difference. `reason`, `x`
 * and `y` are optional but all-or-nothing: the coordinates place the reason's
 * comment.
 */
export const approveDiff = async ({
  client,
  replayDiffId,
  screenshotName,
  reason,
  x,
  y,
}: {
  client: MeticulousClient;
  replayDiffId: string;
  screenshotName: string;
  reason?: string | undefined;
  x?: number | undefined;
  y?: number | undefined;
}): Promise<AgentApproveDiffResponse> => {
  const { data } = await client
    .post(
      `agent/replay-diffs/${replayDiffId}/screenshots/${encodeURIComponent(screenshotName)}/approve`,
      {
        ...(reason != null ? { reason } : {}),
        ...(x != null ? { x } : {}),
        ...(y != null ? { y } : {}),
      },
    )
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

/**
 * Record an agent review ignoring one screenshot difference, optionally also
 * reporting it to Meticulous as a likely replay-engine flake.
 */
export const ignoreDiff = async ({
  client,
  replayDiffId,
  screenshotName,
  reason,
  x,
  y,
  reportFlake,
}: {
  client: MeticulousClient;
  replayDiffId: string;
  screenshotName: string;
  reason: string;
  x: number;
  y: number;
  reportFlake?: boolean;
}): Promise<AgentDiffCommentMutationResponse> => {
  const { data } = await client
    .post(
      `agent/replay-diffs/${replayDiffId}/screenshots/${encodeURIComponent(screenshotName)}/ignore`,
      { reason, x, y, ...(reportFlake ? { reportFlake } : {}) },
    )
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

/**
 * Record one agent verdict on several screenshot differences of one test run,
 * all or nothing.
 */
export const reviewDiffs = async ({
  client,
  verdict,
  diffs,
}: {
  client: MeticulousClient;
  verdict: AgentDiffVerdict;
  diffs: AgentDiffBatchItem[];
}): Promise<AgentDiffBatchResponse> => {
  const { data } = await client
    .post(`agent/replay-diffs/${verdict}`, { diffs })
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

/** Start a review comment thread on one screenshot difference. */
export const createDiffComment = async ({
  client,
  replayDiffId,
  screenshotName,
  text,
  x,
  y,
}: {
  client: MeticulousClient;
  replayDiffId: string;
  screenshotName: string;
  text: string;
  x: number;
  y: number;
}): Promise<AgentDiffCommentMutationResponse> => {
  const { data } = await client
    .post(
      `agent/replay-diffs/${replayDiffId}/screenshots/${encodeURIComponent(screenshotName)}/comments`,
      { text, x, y },
    )
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

/** Reply to an existing root review comment. */
export const replyToDiffComment = async ({
  client,
  commentId,
  text,
}: {
  client: MeticulousClient;
  commentId: string;
  text: string;
}): Promise<AgentDiffCommentMutationResponse> => {
  const { data } = await client
    .post(`agent/diff-comments/${commentId}/replies`, {
      text,
    })
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

// Aggregate diff counts (replays, deduplicated differences, decision breakdown)
// for a test run. Computed live server-side once the run has finished — until
// then it answers `processing`, like the diffs-summary does — and returns just
// the numbers rather than the full list.
export const getTestRunDiffsSummaryCounts = async (
  client: MeticulousClient,
  testRunId: string,
): Promise<DiffsSummaryCountsResponse | TestRunProcessingResponse> => {
  const { data } = await client
    .get(`agent/test-runs/${testRunId}/diffs-summary/counts`, {
      params: { clientVersion: String(DIFFS_SUMMARY_COUNTS_CLIENT_VERSION) },
    })
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

export const getScreenshotDomDiff = async (
  client: MeticulousClient,
  replayDiffId: string,
  screenshotName: string,
  context?: string,
): Promise<ScreenshotDomDiffResponse> => {
  const params: Record<string, string> = {};
  if (context != null) {
    params.context = context;
  }
  const { data } = await client
    .get(
      `agent/replay-diffs/${replayDiffId}/screenshots/${encodeURIComponent(screenshotName)}/dom-diff`,
      { params },
    )
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

// ---------------------------------------------------------------------------
// Identity and project selection
//
// The `agent/*` counterparts of the older `oauth/*` endpoints. Those remain the
// mechanism the CLI resolves a default project through on every OAuth call;
// these are only ever hit when the *user* asks who they are or which project
// they are pointed at, which is what makes them measurable as operations.
// ---------------------------------------------------------------------------

export interface AgentWhoamiResponse {
  authenticatedVia: "oauth" | "project-api-token";
  email?: string;
  firstName?: string;
  lastName?: string;
  isAdmin?: boolean;
  organizations?: { name: string; role: string | null }[];
  /** `"organization/name"` slug, or `null` for a user with no default project. */
  selectedProject: string | null;
}

export interface AgentProjectListItem {
  id: string;
  name: string;
  organization: { name: string };
}

export interface AgentCurrentProjectResponse {
  /** `"organization/name"` slug. */
  project: string;
  projectId: string;
  /**
   * Whether the project came from the user's stored default, was auto-picked
   * because it's the caller's only accessible project (no preference stored
   * yet, but `set_project`/`auth set-project` can still change it), or came
   * from the token.
   */
  source: "user-default" | "auto-picked" | "api-token";
}

export interface AgentSetProjectResponse {
  /** `"organization/name"` slug. */
  project: string;
  projectId: string;
}

export const getAgentWhoami = async (
  client: MeticulousClient,
): Promise<AgentWhoamiResponse> => {
  const { data } = await client.get("agent/whoami").catch((error) => {
    throw maybeEnrichFetchError(error);
  });
  return data;
};

export const getAgentProjects = async (
  client: MeticulousClient,
): Promise<AgentProjectListItem[]> => {
  const { data } = await client.get("agent/projects").catch((error) => {
    throw maybeEnrichFetchError(error);
  });
  return data;
};

export const getAgentCurrentProject = async (
  client: MeticulousClient,
): Promise<AgentCurrentProjectResponse> => {
  const { data } = await client.get("agent/project").catch((error) => {
    throw maybeEnrichFetchError(error);
  });
  return data;
};

export const setAgentCurrentProject = async (
  client: MeticulousClient,
  project: string,
): Promise<AgentSetProjectResponse> => {
  const { data } = await client
    .put<AgentSetProjectResponse, { project: string }>("agent/project", {
      project,
    })
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

// Resolves the latest test run for a commit so the current checkout can be
// mapped to a test run (e.g. before requesting js-coverage). Returns
// `{ testRunId: null }` when the project has no matching run. The project
// comes from the token; OAuth user tokens may pass `project` to override
// which project this call targets, falling back to the caller's stored
// default project when omitted.
export const getTestRunForCommit = async (
  client: MeticulousClient,
  commitSha: string,
  options?: { project?: string | undefined },
): Promise<TestRunForCommitResponse> => {
  const params: Record<string, string> = { commitSha };
  if (options?.project != null) {
    params.project = options.project;
  }
  const { data } = await client
    .get("agent/test-runs", { params })
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

// {@link getTestRunForCommit} for a pull request's head commit: resolves
// exactly as that commit's SHA would. `prNumber` is the hosting provider's
// PR/MR number. Returns `{ testRunId: null }` when the project has no such
// pull request or no usable run on its head. Project selection as for
// {@link getTestRunForCommit}.
export const getTestRunForPullRequest = async (
  client: MeticulousClient,
  prNumber: number,
  options?: { project?: string | undefined },
): Promise<TestRunForCommitResponse> => {
  const params: Record<string, string> = { prNumber: String(prNumber) };
  if (options?.project != null) {
    params.project = options.project;
  }
  const { data } = await client
    .get("agent/test-runs", { params })
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

/** The project a test run belongs to, once a caller-named project was checked against it. */
export interface AgentTestRunProject {
  projectId: string;
  /** `org/project`. */
  project: string;
}

/**
 * Checks that `project` names the project `testRunId` belongs to, for a
 * command given both. Rejects with HTTP 400 and reason `project-mismatch`
 * (see {@link TEST_RUN_PROJECT_MISMATCH_REASON}) when it names another one.
 */
export const assertTestRunInProject = async (
  client: MeticulousClient,
  testRunId: string,
  project: string,
): Promise<AgentTestRunProject> => {
  const { data } = await client
    .get(`agent/test-runs/${testRunId}/project`, { params: { project } })
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

export const TEST_RUN_PROJECT_MISMATCH_REASON = "project-mismatch";

/**
 * Schedules the selected sessions a base run hasn't replayed yet, so its
 * coverage comes to describe its commit. Returns as soon as the work is
 * scheduled — poll the run to wait for it.
 */
export const completeBaseRun = async (
  client: MeticulousClient,
  testRunId: string,
): Promise<CompleteBaseRunResponse> => {
  const { data } = await client
    .post(`agent/test-runs/${testRunId}/complete-base-run`)
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

// Adds the sessions a pinned-session run (`trigger-test-run --sessionIds`)
// replayed to the project's selected set; all of its sessions when
// `sessionIds` is omitted.
export const promoteSessions = async (
  client: MeticulousClient,
  testRunId: string,
  sessionIds?: string[],
): Promise<PromoteSessionsResponse> => {
  const { data } = await client
    .post(`agent/test-runs/${testRunId}/promote-sessions`, {
      ...(sessionIds != null ? { sessionIds } : {}),
    })
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

// Returns the whole test run's coverage from the precomputed, repo-mapped
// coverage.json (keyed by repo-relative path). Sends `clientVersion` so the
// backend serves the V2 per-file response carrying the requested columns
// (executed/executable/uncovered ranges, coverage percentage), optionally
// scoped to the PR diff and/or filtered by a glob.
export const getTestRunJsCoverage = async (
  client: MeticulousClient,
  testRunId: string,
  options?: TestRunJsCoverageOptions,
): Promise<TestRunJsCoverageResponseV2 | TestRunProcessingResponse> => {
  const params: Record<string, string | string[]> = {
    clientVersion: String(TESTRUN_JS_COVERAGE_CLIENT_VERSION),
  };
  // The V2 endpoint requires at least one column and 400s otherwise; default
  // to executed ranges so a bare `getTestRunJsCoverage(client, testRunId)`
  // keeps returning executed ranges rather than erroring.
  const includeExecutedRanges = shouldDefaultToExecutedRanges(options ?? {});
  if (options?.includeAllFiles) {
    params.includeAllFiles = "true";
  }
  appendCoverageColumnParams(params, options, includeExecutedRanges);
  appendCoverageOrderingParams(params, options);
  if (options?.prDiffOnly) {
    params.prDiffOnly = "true";
  }
  if (options?.expandedEditedLines) {
    params.expandedEditedLines = "true";
  }
  if (options?.unionTestRunIds != null && options.unionTestRunIds.length > 0) {
    params.unionTestRunIds = options.unionTestRunIds.join(",");
  }
  const { data } = await client
    .get(`agent/test-runs/${testRunId}/js-coverage`, { params })
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

// Returns whole-project coverage: the backend resolves the project's latest
// successful test run (the same run the webapp's "View coverage & snapshots"
// uses) and serves its whole-run coverage. The response echoes the resolved
// `testRunId` (null when the project has no such run). Mirrors
// getTestRunJsCoverage's per-file V2 columns, minus prDiffOnly/union. The
// project comes from the token; OAuth user tokens may pass `project` to
// override their configured default project.
export const getProjectJsCoverage = async (
  client: MeticulousClient,
  options?: ProjectJsCoverageOptions,
): Promise<ProjectJsCoverageResponse> => {
  const params: Record<string, string | string[]> = {
    clientVersion: String(TESTRUN_JS_COVERAGE_CLIENT_VERSION),
  };
  const includeExecutedRanges = shouldDefaultToExecutedRanges(options ?? {});
  if (options?.project != null && options.project !== "") {
    params.project = options.project;
  }
  if (options?.includeAllFiles) {
    params.includeAllFiles = "true";
  }
  appendCoverageColumnParams(params, options, includeExecutedRanges);
  appendCoverageOrderingParams(params, options);
  const { data } = await client
    .get("agent/projects/js-coverage", { params })
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

/**
 * The `globFilter` and column params shared by the test-run and project
 * coverage requests. `globFilter` goes over as an array, which the client
 * serializes as a repeated param.
 */
const appendCoverageColumnParams = (
  params: Record<string, string | string[]>,
  options: ProjectJsCoverageOptions | TestRunJsCoverageOptions | undefined,
  includeExecutedRanges: boolean,
): void => {
  const globs = (
    typeof options?.globFilter === "string"
      ? [options.globFilter]
      : (options?.globFilter ?? [])
  ).filter((glob) => glob !== "");
  if (globs.length > 0) {
    params.globFilter = globs;
  }
  if (includeExecutedRanges) {
    params.includeExecutedRanges = "true";
  }
  if (options?.includeExecutableRanges) {
    params.includeExecutableRanges = "true";
  }
  if (options?.includeUncoveredRanges) {
    params.includeUncoveredRanges = "true";
  }
  if (options?.includeLineCounts) {
    params.includeLineCounts = "true";
  }
  if (options?.includeCoveragePercentage) {
    params.includeCoveragePercentage = "true";
  }
};

// `limit` is sent whenever given, 0 included — that is how a caller asks for
// every row now that a v3 request with no limit is paginated by default.
const appendCoverageOrderingParams = (
  params: Record<string, string | string[]>,
  options: ProjectJsCoverageOptions | TestRunJsCoverageOptions | undefined,
): void => {
  if (options?.orderBy != null) {
    params.orderBy = options.orderBy;
  }
  if (options?.order != null) {
    params.order = options.order;
  }
  if (options?.limit != null) {
    params.limit = String(options.limit);
  }
  if (options?.offset != null) {
    params.offset = String(options.offset);
  }
};

// The run's aggregate coverage totals. A separate endpoint rather than a mode
// on js-coverage: it takes none of that endpoint's columns/filters (an
// aggregate over a filtered subset of files is exactly the mistake it exists to
// prevent) and reads the much smaller precomputed coverage-stats artifact. Only
// `unionTestRunIds` changes the numbers, validated as on the per-file path.
export const getTestRunJsCoverageSummary = async (
  client: MeticulousClient,
  testRunId: string,
  options?: { unionTestRunIds?: string[] },
): Promise<TestRunJsCoverageSummaryResponse | TestRunProcessingResponse> => {
  const params: Record<string, string> = {
    clientVersion: String(TESTRUN_COVERAGE_AGGREGATE_CLIENT_VERSION),
  };
  if (options?.unionTestRunIds != null && options.unionTestRunIds.length > 0) {
    params.unionTestRunIds = options.unionTestRunIds.join(",");
  }
  const { data } = await client
    .get(`agent/test-runs/${testRunId}/js-coverage-summary`, { params })
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

// The aggregate counterpart of getProjectJsCoverage: totals for the project's
// latest successful test run, resolved server-side. `summary` is null when the
// project has no such run.
export const getProjectJsCoverageSummary = async (
  client: MeticulousClient,
  options?: { project?: string | undefined },
): Promise<ProjectJsCoverageSummaryResponse> => {
  const params: Record<string, string> = {};
  if (options?.project != null && options.project !== "") {
    params.project = options.project;
  }
  const { data } = await client
    .get("agent/projects/js-coverage-summary", { params })
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

// Plain coverage for a single replay. Omit screenshotName for the whole replay.
// Repo file paths always resolve against the run that executed the replay as its
// head (its source maps were built at that run's commit). testRunId, when given,
// gates membership (the replay must belong to that run, head or base) and
// disambiguates: if the replay was that run's head, paths resolve against it —
// useful when a head replay belongs to several runs (e.g. proxy / copied diffs).
// When omitted, the execution run is inferred from replay-diffs and must be
// unique (restricted to user-visible runs).
export const getReplayJsCoverage = async (
  client: MeticulousClient,
  replayId: string,
  // Selects *which* coverage to fetch (a single screenshot vs. the whole
  // replay), so it's a positional argument distinct from the `options` that
  // shape the response. Omit for the whole replay.
  screenshotName?: string,
  options?: {
    testRunId?: string | undefined;
    // Return every file; by default files with no executed ranges are dropped.
    includeAllFiles?: boolean | undefined;
    globFilter?: string | string[] | undefined;
  },
): Promise<ReplayJsCoverageResponse | TestRunProcessingResponse> => {
  const path =
    screenshotName != null
      ? `agent/replays/${replayId}/screenshots/${encodeURIComponent(screenshotName)}/js-coverage`
      : `agent/replays/${replayId}/js-coverage`;
  const params: Record<string, string | string[]> = {
    clientVersion: String(REPLAY_JS_COVERAGE_CLIENT_VERSION),
  };
  if (options?.testRunId != null) {
    params.testRunId = options.testRunId;
  }
  if (options?.includeAllFiles) {
    params.includeAllFiles = "true";
  }
  const globs = (
    typeof options?.globFilter === "string"
      ? [options.globFilter]
      : (options?.globFilter ?? [])
  ).filter((glob) => glob !== "");
  if (globs.length > 0) {
    params.globFilter = globs;
  }
  const { data } = await client.get(path, { params }).catch((error) => {
    throw maybeEnrichFetchError(error);
  });
  return data;
};

// Coverage *diff* for a replay diff (base vs head). `globFilter` scopes
// base/head/diff to matching repo paths; `includeAllFiles` keeps base/head rows
// with no executed ranges (dropped by default).
export const getReplayDiffJsCoverage = async (
  client: MeticulousClient,
  replayDiffId: string,
  // Selects *which* diff to fetch (a single screenshot vs. the whole replay),
  // so it's a positional argument distinct from the `options` that shape the
  // response. Omit for the whole-replay diff.
  screenshotName?: string,
  options?: {
    includeAllFiles?: boolean | undefined;
    globFilter?: string | string[] | undefined;
    /** Page of the per-file diff; `0` for every differing file. */
    limit?: number | undefined;
    offset?: number | undefined;
  },
): Promise<ReplayDiffJsCoverageDiffResponse | TestRunProcessingResponse> => {
  const path =
    screenshotName != null
      ? `agent/replay-diffs/${replayDiffId}/screenshots/${encodeURIComponent(screenshotName)}/js-coverage-diff`
      : `agent/replay-diffs/${replayDiffId}/js-coverage-diff`;
  const params: Record<string, string | string[]> = {
    clientVersion: String(REPLAY_DIFF_JS_COVERAGE_DIFF_CLIENT_VERSION),
  };
  if (options?.includeAllFiles) {
    params.includeAllFiles = "true";
  }
  if (options?.limit != null) {
    params.limit = String(options.limit);
  }
  if (options?.offset != null) {
    params.offset = String(options.offset);
  }
  const globs = (
    typeof options?.globFilter === "string"
      ? [options.globFilter]
      : (options?.globFilter ?? [])
  ).filter((glob) => glob !== "");
  if (globs.length > 0) {
    params.globFilter = globs;
  }
  const { data } = await client.get(path, { params }).catch((error) => {
    throw maybeEnrichFetchError(error);
  });
  return data;
};

export const getScreenshotUrls = async (
  client: MeticulousClient,
  replayDiffId: string,
  screenshotName: string,
  scope: ReplayDiffScopeOptions = {},
): Promise<ScreenshotUrlsResponse> => {
  const { data } = await client
    .get(
      `agent/replay-diffs/${replayDiffId}/screenshots/${encodeURIComponent(screenshotName)}/image-urls`,
      {
        params: {
          clientVersion: String(IMAGE_URLS_CLIENT_VERSION),
          ...replayDiffScopeParams(scope),
        },
      },
    )
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

export const getTimelineDiff = async (
  client: MeticulousClient,
  replayDiffId: string,
  options: TimelineDiffOptions = {},
): Promise<TimelineDiffResponse> => {
  const params: Record<string, string> = {
    clientVersion: String(TIMELINE_DIFF_CLIENT_VERSION),
    ...timelineQueryParams(options),
    ...replayDiffScopeParams(options),
  };
  if (options.includeIdenticalEvents) {
    params.includeIdenticalEvents = "true";
  }
  const { data } = await client
    .get(`agent/replay-diffs/${replayDiffId}/timeline-diff`, { params })
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

export const getReplayTimeline = async (
  client: MeticulousClient,
  replayId: string,
  options: TimelineOptions = {},
): Promise<ReplayTimelineResponse> => {
  const { data } = await client
    .get(`agent/replays/${replayId}/timeline`, {
      params: timelineQueryParams(options),
    })
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

export const getTimelineEvent = async (
  client: MeticulousClient,
  replayId: string,
  eventId: string,
): Promise<TimelineEventDetails> => {
  const { data } = await client
    .get(
      `agent/replays/${replayId}/timeline/events/${encodeURIComponent(eventId)}`,
    )
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

export const getTimelineEventDiff = async (
  client: MeticulousClient,
  replayDiffId: string,
  eventId: string,
  options: TimelineEventDiffOptions = {},
): Promise<TimelineEventDiffResponse> => {
  const { data } = await client
    .get(
      `agent/replay-diffs/${replayDiffId}/timeline-diff/events/${encodeURIComponent(eventId)}`,
      {
        params: {
          ...(options.includeIdenticalFields
            ? { includeIdenticalFields: "true" }
            : {}),
          ...replayDiffScopeParams(options),
        },
      },
    )
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

const timelineQueryParams = (
  options: TimelineOptions,
): Record<string, string> => {
  const params: Record<string, string> = {};
  if (options.kinds === "all") {
    params.kinds = "all";
  } else if (options.kinds != null && options.kinds.length > 0) {
    params.kinds = options.kinds.join(",");
  }
  if (options.sinceMs != null) {
    params.sinceMs = String(options.sinceMs);
  }
  if (options.untilMs != null) {
    params.untilMs = String(options.untilMs);
  }
  if (options.screenshotName != null) {
    params.screenshotName = options.screenshotName;
  }
  if (options.limit != null) {
    params.limit = String(options.limit);
  }
  if (options.offset != null) {
    params.offset = String(options.offset);
  }
  return params;
};

export const getStructuredSessionData = async (
  client: MeticulousClient,
  sessionId: string,
): Promise<StructuredSessionDataResponse> => {
  const { data } = await client
    .get(`agent/sessions/${sessionId}/structured-data`)
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};

/**
 * How a session's row came to exist, derived from its id suffix. Mirrors
 * webapp-backend's `AgentSessionStatus` (agent.types.ts) — kept as a literal
 * union here rather than imported, since `public_packages` can't depend on
 * webapp-backend.
 */
export type SessionStatus = "original" | "patched" | "sliced" | "mutated";

/**
 * Why the recorder gave up on a session before it finished normally. Mirrors
 * `SessionAbandonmentReasonEnum` in `packages/session-payload-api` (a private
 * package `public_packages` can't depend on) — keep the two in sync.
 */
export type SessionAbandonmentReason =
  | "payload_size"
  | "max_uploads"
  | "max_session_time"
  | "user_requested"
  | "error_creating_payload"
  | "superseded_by_native_recorder"
  | "ingestion_size_limit";

/**
 * What recorded a session. Mirrors `SessionSource` in
 * `packages/session-payload-api` (a private package `public_packages` can't
 * depend on) — keep the two in sync.
 */
export type SessionSource =
  | "unknown"
  | "snippet"
  | "cli"
  | "cli-login-flow"
  | "cli-login-flow-application-storage"
  | "crawler"
  | "agentic-session-generation"
  | "agentic-crawler";

/** One row of the recent-sessions listing. */
export interface SessionListItem {
  id: string;
  /**
   * When this session entry was created, as an ISO-8601 string — the stored
   * row timestamp and the basis of the newest-first ordering. Equal to
   * `recordedAt` for an original session; for a non-original session it's
   * when that row itself was produced, so it can be later than `recordedAt`.
   */
  createdAt: string;
  /**
   * When the session was originally recorded, as an ISO-8601 string. For a
   * non-original session (patched, sliced, or mutated) this is the root
   * session's recording time; otherwise it equals `createdAt`.
   */
  recordedAt: string;
  /**
   * The identity that recorded the session (email, falling back to a user
   * id). Omitted if neither was set.
   */
  recordedBy?: string;
  /**
   * How this session's row came to exist. Omitted when
   * `excludeSyntheticSessions` is set (every row is then `original`).
   */
  status?: SessionStatus;
  /**
   * The session's duration in seconds, computed from its first and last
   * recorded user event with a timestamp. Included only when
   * `includeDurationSeconds` is set and a duration could be computed (e.g.
   * omitted for sessions recorded before this was tracked).
   */
  durationSeconds?: number;
  /**
   * The number of recorded user events. Included only when
   * `includeNumberUserEvents` is set.
   */
  numberUserEvents?: number;
  /**
   * The number of recorded URL visits, including the initial URL and repeated
   * visits. Included only when `includeNumberUrlsVisited` is set.
   */
  numberUrlsVisited?: number;
  /** The session's start URL. Included only when `includeStartUrl` is set. */
  startUrl?: string;
  /**
   * The reason the recorder gave up on the session before it finished normally
   * (meaning the recording is incomplete). Included only when
   * `includeAbandonedReason` is set, and then only for abandoned sessions.
   */
  abandonedReason?: SessionAbandonmentReason;
  /**
   * What recorded the session: `snippet` for the customer's own users,
   * `agentic-session-generation` for an Agent swarm run, and so on. Included
   * only when `includeSource` is set.
   */
  source?: SessionSource;
  /**
   * When the session entered the selected set and stayed in it through the
   * point `selectedSet` asked about, as an ISO-8601 string — the selection
   * cycle that added it. Included whenever `includeSelectedSince` is set; when
   * the entrance can't be dated it carries one of the
   * {@link SelectedSinceUnknown} sentinels instead of a timestamp.
   */
  selectedSince?: string;
  /**
   * The coverage this session added over everything picked before it, at its
   * own step in the selection's greedy pick order. Included only when
   * `includeAdditionalCoverage` is set, and then only for entries that have a
   * figure. The unit is the same for every row and is named in the response's
   * `notes`.
   */
  additionalCoverage?: number;
}

/**
 * What `selectedSince` says when a session's entrance into the selected set
 * can't be dated, in place of a timestamp.
 *
 * - `unknown:added-after-last-cycle` — no selection cycle holds the session, so
 *   it entered after the newest one. Usually a selected slot promoted in place
 *   onto a patched session after its cycle ran, so the cycle still names the
 *   pre-promotion session; a manual edit to the set looks the same. Only the
 *   current set reports this. Ordering by `selectedSince` treats it as the most
 *   recent entrance of all, which is what it is.
 * - `unknown:before-selection-history` — it is in every cycle the project has,
 *   so it entered before the recorded history begins.
 * - `unknown:scan-budget-exhausted` — it is in every cycle the server scanned,
 *   which stopped at its cycle budget short of the start of history. The
 *   entrance is older than that scan; on a long-lived project the most stably
 *   selected sessions land here.
 * - `unknown:not-added-by-a-cycle` — the previous name for
 *   `added-after-last-cycle`, kept here only so code built against an earlier
 *   `@alwaysmeticulous/client` that exhaustively matches this union still
 *   compiles. The API never returns it; a session that would have reported it
 *   now reports `added-after-last-cycle` instead. Remove in a future major
 *   version.
 */
export type SelectedSinceUnknown =
  `unknown:${(typeof SELECTED_SINCE_UNKNOWN_REASONS)[number]}`;

/**
 * Kept as a value, not just a union, so a caller can enumerate the cases —
 * and so the backend's own copy (`agent.types.ts`) has something to be checked
 * against rather than two hand-written lists that drift silently.
 */
export const SELECTED_SINCE_UNKNOWN_REASONS = [
  "added-after-last-cycle",
  "before-selection-history",
  "scan-budget-exhausted",
  /** @deprecated superseded by `added-after-last-cycle`; never returned by the API. */
  "not-added-by-a-cycle",
] as const;

/** The orders {@link getSessions} can return rows in. */
export const SESSIONS_ORDER_BY_FIELDS = [
  "createdAt",
  "rank",
  "selectedSince",
  "additionalCoverage",
] as const;

export type SessionsOrderByField = (typeof SESSIONS_ORDER_BY_FIELDS)[number];

export interface SessionsResponse {
  /** The project's most recently recorded sessions, newest first. */
  sessions: SessionListItem[];
  notes?: AgentResponseNotes;
}

// Lists the project's most recently created sessions, newest first.
// An API token defaults to its own project and may pass `project` to target
// another in its cross-project scope; an OAuth user token may pass `project`,
// falling back to the caller's stored default project when omitted.
//
// `limit` is always applied (server-side default 100, max 1000), so a response
// never exceeds `limit` rows regardless of the filters; `offset` may page
// arbitrarily far (offset + limit is not capped).
//
// `selectedSet` narrows the listing to the project's selected set, live or as
// of a past instant; `includeSelectedSince` (only valid alongside it) adds each
// session's entrance time into that set, and `orderBy` (likewise for its
// selected-set-only values) orders the listing by the selection's own pick order
// or by that entrance time.
export const getSessions = async (
  client: MeticulousClient,
  options?: {
    project?: string | undefined;
    createdSince?: string | undefined;
    createdUntil?: string | undefined;
    recordedSince?: string | undefined;
    recordedUntil?: string | undefined;
    recordedBy?: string | undefined;
    excludeSyntheticSessions?: boolean | undefined;
    excludeAgentReviewSessions?: boolean | undefined;
    requireInitialNavigationResponse?: boolean | undefined;
    visitedUrlFilter?: string | undefined;
    /**
     * Restrict to the project's selected set: `true` (or `"current"`) for the
     * set as it stands now, or an ISO-8601 date/datetime for the set as of
     * that point.
     */
    selectedSet?: string | true | undefined;
    includeDurationSeconds?: boolean | undefined;
    includeNumberUserEvents?: boolean | undefined;
    includeNumberUrlsVisited?: boolean | undefined;
    includeStartUrl?: boolean | undefined;
    includeAbandonedReason?: boolean | undefined;
    includeSource?: boolean | undefined;
    /** Only valid alongside `selectedSet`; the server rejects it otherwise. */
    includeSelectedSince?: boolean | undefined;
    /** Only valid alongside `selectedSet`; the server rejects it otherwise. */
    includeAdditionalCoverage?: boolean | undefined;
    /**
     * Which order to return the sessions in. Defaults to `createdAt`. `rank`,
     * `selectedSince` and `additionalCoverage` are only valid alongside
     * `selectedSet`; the server rejects them otherwise.
     */
    orderBy?: SessionsOrderByField | undefined;
    /**
     * Direction for `orderBy`, overriding its default — descending for
     * `createdAt`, `selectedSince` and `additionalCoverage`, ascending for
     * `rank`.
     */
    order?: "asc" | "desc" | undefined;
    limit?: number | undefined;
    offset?: number | undefined;
    signal?: AbortSignal | undefined;
  },
): Promise<SessionsResponse> => {
  const params: Record<string, string> = {};
  if (options?.project != null) {
    params.project = options.project;
  }
  if (options?.createdSince != null) {
    params.createdSince = options.createdSince;
  }
  if (options?.createdUntil != null) {
    params.createdUntil = options.createdUntil;
  }
  if (options?.recordedSince != null) {
    params.recordedSince = options.recordedSince;
  }
  if (options?.recordedUntil != null) {
    params.recordedUntil = options.recordedUntil;
  }
  if (options?.recordedBy != null) {
    params.recordedBy = options.recordedBy;
  }
  if (options?.excludeSyntheticSessions) {
    params.excludeSyntheticSessions = "true";
  }
  if (options?.excludeAgentReviewSessions) {
    params.excludeAgentReviewSessions = "true";
  }
  if (options?.requireInitialNavigationResponse) {
    params.requireInitialNavigationResponse = "true";
  }
  if (options?.visitedUrlFilter != null) {
    params.visitedUrlFilter = options.visitedUrlFilter;
  }
  if (options?.selectedSet != null) {
    params.selectedSet =
      options.selectedSet === true ? "current" : options.selectedSet;
  }
  if (options?.includeDurationSeconds) {
    params.includeDurationSeconds = "true";
  }
  if (options?.includeNumberUserEvents) {
    params.includeNumberUserEvents = "true";
  }
  if (options?.includeNumberUrlsVisited) {
    params.includeNumberUrlsVisited = "true";
  }
  if (options?.includeStartUrl) {
    params.includeStartUrl = "true";
  }
  if (options?.includeAbandonedReason) {
    params.includeAbandonedReason = "true";
  }
  if (options?.includeSource) {
    params.includeSource = "true";
  }
  if (options?.includeSelectedSince) {
    params.includeSelectedSince = "true";
  }
  if (options?.includeAdditionalCoverage) {
    params.includeAdditionalCoverage = "true";
  }
  if (options?.orderBy != null) {
    params.orderBy = options.orderBy;
  }
  if (options?.order != null) {
    params.order = options.order;
  }
  if (options?.limit != null) {
    params.limit = String(options.limit);
  }
  if (options?.offset != null) {
    params.offset = String(options.offset);
  }
  const { data } = await client
    .get("agent/sessions", {
      params,
      ...(options?.signal == null ? {} : { signal: options.signal }),
    })
    .catch((error) => {
      throw maybeEnrichFetchError(error);
    });
  return data;
};
