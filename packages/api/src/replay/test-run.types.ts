import type { Project } from "../project.types";
import type { S3Location } from "../s3.types";
import type { ScreenshotDiffOptions } from "../sdk-bundle-api/sdk-to-bundle/screenshotting-options";

/**
 * Relevance of a session
 */
export enum SessionRelevance {
  IsPrAuthor = "is-pr-author", // Recent session recorded from the author of the PR. This is used to tag sessions before they are executed.
  IsPrAuthorRelevant = "is-pr-author-relevant", // Recent session recorded from the author of the PR, but relevant to the PR
  IsPrAuthorNotRelevant = "is-pr-author-not-relevant", // Recent session recorded from the author of the PR, but not relevant to the PR
  IsRelevantBeta = "is-relevant-beta", // Similar to IsRelevant, but used by beta relevance algorithm for A/B testing and internal evaluation
  IsRelevant = "is-relevant",
  NotRelevant = "not-relevant",
  MaybeRelevant = "maybe-relevant",
}

export const isPrAuthorRelevance = (
  relevance: SessionRelevance | null | undefined,
): boolean => {
  if (!relevance) {
    return false;
  }

  return (
    relevance === SessionRelevance.IsPrAuthor ||
    relevance === SessionRelevance.IsPrAuthorRelevant ||
    relevance === SessionRelevance.IsPrAuthorNotRelevant
  );
};

/**
 * Why a session carries the `relevanceToPR` it does, and therefore why it was
 * kept for execution or dropped. Snapshotted onto the test case alongside
 * `relevanceToPR` so that the mix of sessions we actually replay can be
 * reported directly, rather than re-derived from the MaybeRelevant sampling
 * percentage.
 *
 * Reasons are mutually exclusive: exactly one applies to a given session.
 *
 * - `direct_coverage`: the session's coverage-source replay covered an edited
 *   line (IsRelevant).
 * - `stylesheet_sibling_coverage`: the session's coverage-source replay covered
 *   the co-located sibling source file of a changed stylesheet (e.g.
 *   `foo.component.ts` for `foo.component.scss`) without covering any directly
 *   edited line (IsRelevant).
 * - `html_template_sibling_coverage`: the same signal for a changed HTML
 *   template (e.g. `foo.component.ts` for `foo.component.html`) (IsRelevant).
 * - `internationalization_sibling_coverage`: the same signal for a changed
 *   component-co-located internationalization catalog (e.g. `Foo.tsx` for
 *   `Foo.i18n.yml`) (IsRelevant).
 * - `mapped_sidecar_coverage`: the session's coverage-source replay covered a
 *   changed sidecar file's *own* mapped lines — the file is in the coverage
 *   index, so no sibling was needed — and covered no other edited file
 *   (IsRelevant). Distinguished from `direct_coverage` so the sessions this
 *   mechanism adds can be weighed against the spray it avoids.
 * - `relevant_side_effect`: a file matching the "relevant" patterns (server
 *   config, migration, infra) forced every session relevant (IsRelevant).
 * - `mark_all_maybe_relevant`: a change with no precise line coverage to anchor
 *   on forced every session to MaybeRelevant.
 * - `no_coverage_or_not_chosen`: the session was not in the selected covering
 *   set and no mark-all signal fired (NotRelevant).
 * - `failed_in_coverage_source`: scheduled in the coverage source but produced
 *   no diff/result, so it likely failed there (NotRelevant).
 * - `new_relative_to_coverage_source`: absent from the coverage source
 *   entirely, so relevance is unknown and we run it (IsRelevant).
 * - `unknown_in_tiered_coverage`: the coverage source's tiered coverage lists
 *   the session but holds no usable coverage of it (never measured, or its
 *   measurement could not be moved to the source's commit), so relevance is
 *   unknown and we run it (IsRelevant).
 * - `flag_override_source_relevance`: a `_ff` session in the golden set with
 *   no replay of its own in the coverage source took the coverage-derived
 *   relevance of the session it was minted from.
 * - `previous_pr_run_relevance`: no coverage-derived relevance, so instead of
 *   `failed_in_coverage_source` / `new_relative_to_coverage_source` it stays
 *   IsRelevant because the previous run on the same pull request executed it
 *   as relevant.
 * - `refinement_blast_radius_union`: promoted by agentic RSE refinement's
 *   sampled wider-blast-radius union (IsRelevant).
 * - `pre_annotated`: carried an upstream `relevanceToPR` annotation that takes
 *   precedence over coverage-derived relevance.
 * - `session_rule`: selected by a checked-in path-triggered session rule
 *   (IsRelevant).
 * - `rse_skipped_sampling`: relevance never ran, and an operator load-shedding
 *   override marked the session MaybeRelevant so the standard sampling would
 *   shed it (MaybeRelevant).
 * - `coverage_curve_cap`: dropped by a cap derived from the greedy prefix that
 *   reaches 95% of the golden set's own coverage curve (NotRelevant). Either
 *   relevance never ran and the session sits outside that prefix, so the
 *   RSE-skip cap dropped it (the prefix is those session ids; `rankPosition`
 *   is not a dense 1..N, and sessions inside the prefix stay unannotated); or
 *   relevance ran, but the counted IsRelevant sessions alone exceeded the
 *   executed-sessions cap (the prefix's length, floor 50), so this session was
 *   one of the excess relabelled NotRelevant.
 * - `direct_feature_flag`: a `_ff` extra minted because the coverage-source
 *   replay recorded a detected flag (IsRelevant). Stamped at mint time, after
 *   Relevant Session Execution has already emitted its selection mix.
 */
export type SessionRelevanceReason =
  | "direct_coverage"
  | "stylesheet_sibling_coverage"
  | "html_template_sibling_coverage"
  | "internationalization_sibling_coverage"
  | "mapped_sidecar_coverage"
  | "relevant_side_effect"
  | "mark_all_maybe_relevant"
  | "no_coverage_or_not_chosen"
  | "failed_in_coverage_source"
  | "new_relative_to_coverage_source"
  | "unknown_in_tiered_coverage"
  | "flag_override_source_relevance"
  | "previous_pr_run_relevance"
  | "refinement_blast_radius_union"
  | "pre_annotated"
  | "session_rule"
  | "rse_skipped_sampling"
  | "coverage_curve_cap"
  | "direct_feature_flag";

export interface TestCase {
  sessionId: string;
  relevanceToPR?: SessionRelevance;
  title?: string;
  options?: TestCaseReplayOptions;

  /**
   * 1-indexed session-selection rank (1 = highest value) snapshotted at test-run
   * creation time. Used to prioritize MaybeRelevant sessions when sampling.
   */
  rankPosition?: number;

  /**
   * Why `relevanceToPR` holds the value it does. Set by the paths that
   * derive relevance from coverage, and on a `_ff` extra minted because the
   * coverage-source replay recorded the flag. Test cases annotated elsewhere
   * (e.g. the IsPrAuthor family) leave it undefined.
   */
  relevanceReason?: SessionRelevanceReason;

  /**
   * Set when this follow-up run reuses the previous run's replays instead of
   * executing the session. The copied diff is the result. Absent when the
   * session is executed or dropped by relevance sampling.
   */
  adopted?: AdoptedReplay;
}

/**
 * Provenance for a session whose replays were reused from an earlier run on
 * the same pull request. The frame SHAs are the commits those replays were
 * executed on, which may be older than `fromTestRunId` when that run adopted
 * them in turn.
 */
export interface AdoptedReplay {
  headReplayId: string;
  baseReplayId: string;
  fromTestRunId: string;
  replayDiffId: string;
  headFrameExecutionSha: string;
  baseFrameExecutionSha: string;
  /** 1-indexed hop count of this adoption (1 = copied from an executed donor). */
  hopCount?: number;
  /** Test run that originally executed `headReplayId`. */
  originHeadTestRunId?: string;
  /** Base test run that originally executed `baseReplayId`. */
  originBaseTestRunId?: string;
  /** Epoch ms when the origin head test run executed. */
  originExecutedAt?: number;
}

export interface TestCaseReplayOptions extends Partial<ScreenshotDiffOptions> {
  appUrl?: string | null | undefined;

  /**
   * If present will run the session against a local server serving up previously snapshotted assets (HTML, JS, CSS etc.) from the specified prior replay, instead of against a URL.
   */
  simulationIdForAssets?: string | undefined;

  /**
   * If true, no auxiliary viewport screenshots are taken for this session,
   * even when the test run's screenshotting options configure them.
   */
  disableAuxiliaryViewportScreenshots?: boolean | undefined;
}

/**
 * `PreProcessing` = the test run is undergoing some pre-processing before it can be executed.
 *
 * `Scheduled` = the test run has been created, and a cloud replay job has been queued to run it. It will switch to Running soon.
 *
 * `Running` = a worker is actively running the test run.
 *
 * `Partial` = some sessions have completed but more can be added on demand. Used for lazy session execution
 * where push test runs act as session pools — sessions are only executed when a PR needs them.
 *
 * `PostProcessing` = the replays have completed and the test run is being post-processed. This is only used for session selection runs.
 *
 * `Failure` = completed, and at least one replay had notable differences - a diff, missing-head or different-size (see has-notable-differences.ts in the main repo)
 *
 * `Success` = completed, and no replays had notable differences
 *
 * `Aborted` = the test run was stopped before it could complete because a newer
 * commit superseded it on the same pull request; a replacement run is expected.
 *
 * `Skipped` = the test run was deliberately not executed (for example, because
 * no base test run was available to compare against). Distinct from `Aborted`:
 * nothing is expected to replace this run automatically.
 *
 * `ExecutionError` = the test run failed fatally, and didn't complete. To get accurate results it'll need to be re-run. The test run may shortly switch back
 * into 'Running' in this case, if the worker retries it.
 *
 * `Deferred` = created but deliberately not executed, because the project only
 * executes once per pull request and this pull request has already had a run
 * execute. It carries what it needs to execute later, pending a user decision to
 * reuse an earlier commit's results or run again. Unlike `Skipped` it may still
 * execute; unlike `Partial` it is not session-pool behaviour.
 *
 * `ResultsReused` = a `Deferred` run showing the results of an earlier executed
 * run on the same pull request, read from the pinned source it links to.
 */
export type TestRunStatus =
  | "PreProcessing"
  | "Scheduled"
  | "Running"
  | "Partial"
  | "PostProcessing"
  | "Success"
  | "Failure"
  | "Aborted"
  | "Skipped"
  | "ExecutionError"
  | "Deferred"
  | "ResultsReused";

/**
 * Execution of a chunk of a test run chunk.
 *
 * The values and their meanings are the same as for {@link TestRunStatus}, except
 * it's not possible for a test run chunk to be in the `PostProcessing` status.
 */
export type TestRunChunkStatus = Omit<TestRunStatus, "PostProcessing">;

export type TestCaseResultStatus = "pass" | "fail" | "flake";

export interface TestCaseResult extends TestCase {
  headReplayId: string;

  /**
   * A test case is marked as a flake if there were screenshot comparison failures,
   * but for every one of those failures regenerating the screenshot on head sometimes gave
   * a different screenshot to the original screenshot taken on head.
   */
  result: TestCaseResultStatus;
}

export interface AppContainerLogsLocations {
  signedBaseUrl: string;
  pods: Array<{ podName: string; chunkKeys: string[] }>;
}

export interface TestRunDataLocations {
  coverage: S3Location;
  coverageStats: S3Location;
  /**
   * PR-scoped coverage (keyed by repo file path, carrying PR-edited line
   * ranges). Omitted for callers without code-data access — a restricted-admin
   * OAuth caller without membership on the project — mirroring the webapp's
   * prMode coverage gate. Also omitted when the project disables source-code
   * access, except for the test run's own workflow.
   */
  coveragePr?: S3Location;
  coverageStatsPr?: S3Location;
  /**
   * Expanded-edited-lines-scoped coverage (same format as `coveragePr` /
   * `coverageStatsPr`, with replaced declarations swapped for their usage
   * sites). Minted on put; on get, only present when the S3 object exists and
   * the caller has code-data access.
   */
  coverageExpandedEditedLines?: S3Location;
  coverageStatsExpandedEditedLines?: S3Location;
  /**
   * Expanded-edited-lines counterparts of `coverageReplaysByFilePr`,
   * `coverageScreenshotReplaysByFilePr` and `coverageByReplayPr`. Same
   * presence rules as `coverageExpandedEditedLines`.
   */
  coverageReplaysByFileExpandedEditedLines?: S3Location;
  coverageScreenshotReplaysByFileExpandedEditedLines?: S3Location;
  coverageByReplayExpandedEditedLines?: S3Location;
  /**
   * Legacy full v1 mapped artifact. No longer minted on put for new runs
   * (workers write v2 instead). On get, only present when the S3 object
   * exists (older runs); omitted for v2-only runs so downloaders that pull
   * every returned location do not 404.
   */
  coverageReplaysByFile?: S3Location;
  coverageReplaysByFilePr?: S3Location;
  /**
   * `coverage-replays-by-file.v2.json.gz`: full mapped artifact for new runs.
   * Same line-level index as the legacy v1 key, but replay sets store indices
   * into a shared `replayIds` dictionary.
   */
  coverageReplaysByFileV2?: S3Location;
  coverageReplaysByFileUnmapped?: S3Location;
  coverageScreenshotReplaysByFile?: S3Location;
  coverageScreenshotReplaysByFilePr?: S3Location;
  coverageScreenshotReplaysByFileUnmapped?: S3Location;
  coverageByReplayPr?: S3Location;
  /**
   * `coverage-backend.json.gz`: which of the run's covered lines came from the
   * app's server-side execution, keyed by repo file path — `coverage.json` is a
   * union of both surfaces and carries no origin of its own. Only present for a
   * run that collected backend coverage.
   */
  coverageBackend?: S3Location;
  /** Per-replay breakdown of {@link TestRunDataLocations.coverageBackend}. */
  coverageBackendByReplay?: S3Location;
  diversityByReplay?: S3Location;
  relevantReplayContexts: S3Location;
  /**
   * `coverage-replays-by-feature-flag.json.gz`: replays keyed by each
   * customer feature flag they recorded on `replay-context`, whether or not
   * this run overrode it. `byFlag` is empty when no replay recorded a flag.
   * Minted on put. On get, only present when the S3 object exists.
   */
  coverageReplaysByFeatureFlag?: S3Location;
  appContainerLogs?: AppContainerLogsLocations;
}

/** `GET test-runs/:id/data`: the run's artifact locations. */
export interface TestRunData extends TestRunDataLocations {
  /** The run the locations are for: resolved server-side for `latest`. */
  testRunId: string;
}

export interface TestRun {
  id: string;
  status: TestRunStatus;
  project: Project;
  /** The commit the run tested. */
  commitSha?: string;
  configData: {
    testCases?: TestCase[];
    /**
     * A session-pool base run executes its sessions on demand for other test
     * runs (lazy session execution) rather than representing a change of its
     * own, so it never has diffs or a PR of its own — but it can settle into
     * `Success`/`Failure` without ever reaching `status: "Partial"`, so this
     * must be checked independently of status.
     *
     * `isSessionPool` is also set on a main-branch push run that happens to
     * trigger eager session selection (`forceEagerExecution`) — that run
     * represents a change of its own (its own commit, its own diffs), reusable
     * as a base only as a side effect of having already replayed those
     * sessions, so it must not be treated as one: a caller should only treat
     * `isSessionPool: true` as a base run when `forceEagerExecution` is not
     * also `true`.
     */
    arguments?: {
      isSessionPool?: boolean;
      forceEagerExecution?: boolean;
    };
  };
  resultData?: {
    results?: TestCaseResult[];
  };
  url: string;
}

/**
 * Whether a run is a session-pool base being reused for another test run's
 * lazy session execution, rather than one that executed its own eager golden
 * set. `isSessionPool` is also set on a main-branch push run that happens to
 * trigger eager session selection (`forceEagerExecution`) — that run
 * represents a change of its own (its own commit, its own diffs), reusable as
 * a base only as a side effect of having already replayed those sessions, so
 * it's excluded here.
 *
 * Takes a minimal structural shape (not `TestRun["configData"]` itself) so
 * both the public `TestRun` type here and the backend's internal, richer
 * config-data type can share this one implementation.
 */
export const isNonEagerSessionPool = (
  configData:
    | { arguments?: { isSessionPool?: boolean; forceEagerExecution?: boolean } }
    | null
    | undefined,
): boolean => {
  const args = configData?.arguments;
  return args?.isSessionPool === true && args.forceEagerExecution !== true;
};

/**
 * Whether a run's configData marks it as a session-pool run at all, with no
 * exception for one that also triggered eager session selection
 * (`forceEagerExecution`) — unlike {@link isNonEagerSessionPool}. Used by
 * reads where a run's own diffs/checks/PR-diff-scoped coverage never exist
 * once it's reused as a pool, eager or not: `test-run-diffs`, `test-run-check`,
 * and `js-coverage --prDiffOnly`.
 */
export const isSessionPool = (
  configData:
    | { arguments?: { isSessionPool?: boolean; forceEagerExecution?: boolean } }
    | null
    | undefined,
): boolean => configData?.arguments?.isSessionPool === true;

/**
 * Whether a run is a session-pool base that is still `Partial`: it executes its
 * sessions on demand for other PRs (lazy session execution) rather than
 * representing a change of its own, so it doesn't reach a pass/fail verdict
 * until some head requests sessions on it.
 *
 * Narrower than a session-pool check, which also matches a pool that has since
 * settled into `Success`/`Failure`. Settling is not completion: a run's
 * verdict covers whatever subset has been requested so far.
 */
export const isBaseRun = (status: TestRunStatus): boolean =>
  status === "Partial";

/**
 * Whether a run is a base run for the reads where a session-pool run has no
 * meaningful diffs/checks/PR-diff of its own to serve, whether or not it also
 * triggered eager session selection: a `Partial` run, or any `isSessionPool`
 * one (which can settle into `Success`/`Failure` without ever going `Partial`).
 */
export const isBaseOrAnySessionPoolRun = (
  status: TestRunStatus,
  configData:
    | { arguments?: { isSessionPool?: boolean; forceEagerExecution?: boolean } }
    | null
    | undefined,
): boolean => isBaseRun(status) || isSessionPool(configData);

/**
 * Result of resolving the "effective" test run for a (potentially network
 * patched) test run.
 *
 * When network patching (session repair) is enabled, completing the original
 * test run may trigger a hidden patching test run whose results are merged into
 * a separate merged test run. The merged test run is the one surfaced in the
 * Meticulous UI, so custom check results must be reported against it rather than
 * the original run.
 */
export interface TestRunNetworkPatchingResult {
  /**
   * The test run that custom check results should be reported against. Equal to
   * the requested test run id when no network patching applies, otherwise the
   * merged test run id once it has been created.
   */
  effectiveTestRunId: string;

  /**
   * True while a session-repair (network patching) run and/or its merged test
   * run is still expected or in progress. Clients should keep polling while this
   * is true, and report against `effectiveTestRunId` once it is false.
   */
  isNetworkPatchingInProgress: boolean;
}
