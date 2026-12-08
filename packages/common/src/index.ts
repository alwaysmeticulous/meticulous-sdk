export { defer, Deferred, DeferredStatus } from "./defer";
export {
  getMeticulousLocalDataDir,
  runWithLocalDataDir,
  setMeticulousLocalDataDir,
} from "./local-data/local-data";
export {
  METICULOUS_LOGGER_NAME,
  initLogger,
  logNotice,
  logProgress,
  routeLogsToStderr,
  setLogLevel,
} from "./logger/console-logger";
export { DebugLogger } from "./logger/debug-logger";
export type {
  CreateReplayDebuggerFn,
  ReplayDebuggerDependencies,
  ReplayDebuggerOptions,
} from "./types/replay-debugger.types";
export type { RecordedSession } from "./types/session.types";
export {
  DEFAULT_EXECUTION_OPTIONS,
  DEFAULT_SCREENSHOTTING_OPTIONS,
  BASE_SNIPPETS_URL,
  IS_METICULOUS_SUPER_USER,
} from "./constants";
export { getMeticulousVersion } from "./version.utils";
export {
  getCommitSha,
  getCommitDate,
  getLocalBaseSha,
  hasUncommittedChanges,
  getUntrackedFiles,
  getGitDiff,
  getGitDiffArgs,
  execGitDiff,
  RECOMMENDED_GIT_DIFF_COMMAND,
  getStashCreateSha,
} from "./commit-sha.utils";
export {
  isGitCommitSha,
  type GitCommitSha,
  SESSION_SELECTION_TEST_RUN_COMMIT_SHA,
  EXPERIMENT_TEST_RUN_COMMIT_SHA,
  SENTINEL_COMMIT_SHAS,
} from "./git-commit-sha.utils";
export {
  executeWithRetry,
  defaultShouldRetry,
  isLostConnectionError,
  getRetryAfterMs,
  computeRetryDelayMs,
  type RetryOptions,
} from "./http-retry.utils";
export { getErrorCode } from "./error-code.utils";
export { meticulousFetch, type MeticulousFetchOptions } from "./fetch.utils";
export { getVirtualTimeOrder } from "./virtual-time-order.utils";
export {
  createTarArchiveDecompression,
  createZstdCompressStream,
  decompressZstd,
  isTarArchiveType,
  isZstdSupported,
} from "./archive-compression.utils";
export type { TarArchiveDecompression } from "./archive-compression.utils";
export { ZstdFirstFrameFilter } from "./zstd-frame-check";
export {
  BrowserLaunchError,
  getBrowserLaunchStderr,
  launchBrowserTiedToThisProcess,
} from "./browser-lifetime";
