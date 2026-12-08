import type { ContainerEnvVariable } from "@alwaysmeticulous/client";
import type { CiCommandResult } from "./ci-command-result";

/**
 * The full union of options accepted by {@link triggerTestRun}. The upload mode
 * (static assets vs Docker container) is auto-detected from which inputs are
 * provided: `localImageTag` selects container mode, `appDirectory`/`appZip`
 * select asset mode.
 */
export interface TriggerTestRunOptions {
  apiToken?: string | null | undefined;

  // Git context (custom test run trigger)
  commitSha?: string | undefined;
  baseSha?: string | undefined;
  gitDiffOutput?: string | undefined;
  repoDirectory?: string | undefined;

  // Asset upload mode
  appDirectory?: string | undefined;
  appZip?: string | undefined;
  /** URL rewrite rules as a JSON array string (asset mode only). */
  rewrites?: string | undefined;

  // Container upload mode
  localImageTag?: string | undefined;
  containerPort?: number | undefined;
  containerEnv?: ContainerEnvVariable[] | undefined;
  containerHealthCheckEndpoint?: string | undefined;
  /**
   * Static assets served together with the uploaded container (e.g. a
   * separately-built frontend bundle), matched by `companionAssetsRegex`.
   * Exactly one of `companionAssetsFolder`/`companionAssetsZip`/
   * `companionAssetsPathInImage` may be set.
   */
  companionAssetsFolder?: string | undefined;
  companionAssetsZip?: string | undefined;
  /** A path to a file or directory inside the uploaded image (e.g. `/app/dist`). */
  companionAssetsPathInImage?: string | undefined;
  companionAssetsRegex?: string | undefined;
  /**
   * When no companion assets are given, look inside the image for some (if
   * the project allows it). Defaults to true.
   */
  autoDetectCompanionAssets?: boolean | undefined;

  // Common
  waitForBase: boolean;
  waitForTestRunToComplete: boolean;
  dryRun?: boolean | undefined;
}

export type TriggerTestRunResult = Exclude<
  CiCommandResult,
  { outcome: "failed" }
>;
