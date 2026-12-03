import { existsSync, readFileSync } from "fs";
import { join } from "path";
import type { ReplaySettingsComparison } from "./compare-replay-settings.types";

const MAX_VALUE_LENGTH = 200;
const MAX_LISTED_DIFFERENCES = 60;

// Values that differ between any two replays, or that are compared elsewhere
// (`meticulousSha` in context.json, the replayed session in replayComparison),
// so listing them would bury the settings that matter.
const IGNORED_TOP_LEVEL_KEYS: ReadonlySet<string> = new Set([
  "appUrl",
  "backendReplaySidecarUrl",
  "baseCommitSha",
  "chromeExecutablePath",
  "commitDate",
  "commitSha",
  "companionAssetsReplayInfo",
  "cookiesFile",
  "dependencies",
  "generatedBy",
  "gitRef",
  "logLevel",
  "meticulousSha",
  "originalAppUrl",
  "outputDir",
  "projectId",
  "recordingId",
  "replayId",
  "retryNumber",
  "session",
  "simulationProxyUrl",
  "testRunId",
]);

// Run and replay IDs nested in other settings, e.g. `screenshottingOptions.compareTo.testRunId`.
const IGNORED_LEAF_KEYS: ReadonlySet<string> = new Set([
  "baseReplayId",
  "baseTestRunId",
  "replayDiffId",
  "replayId",
  "testRunId",
]);

/**
 * Compares the settings head and base were replayed with, from each replay's
 * `launchBrowserAndReplayParams.json`, and lists the feature-flag overrides
 * Meticulous applied to each (e.g. for a `_ff` session copy).
 */
export const compareReplaySettings = (
  headReplayDir: string,
  baseReplayDir: string,
): ReplaySettingsComparison | null => {
  const head = readParams(headReplayDir);
  const base = readParams(baseReplayDir);
  if (head == null || base == null) {
    return null;
  }

  const headFlagOverrides = readFlagOverrides(head);
  const baseFlagOverrides = readFlagOverrides(base);
  const headFlat = flatten(head);
  const baseFlat = flatten(base);
  const differingSettings = [
    ...new Set([...headFlat.keys(), ...baseFlat.keys()]),
  ]
    .filter((key) => headFlat.get(key) !== baseFlat.get(key))
    .sort();

  const lines = [
    "Replay settings of head vs base, from each replay's launchBrowserAndReplayParams.json.",
    "Values that differ between any two replays (IDs, app URL, paths, commit SHAs, Meticulous's",
    "script URLs) are left out; the Meticulous versions are compared in context.json.",
    "",
    "== Feature-flag overrides Meticulous applied (customerFeatureFlagOverrides)",
    `head: ${formatOverrides(headFlagOverrides)}`,
    `base: ${formatOverrides(baseFlagOverrides)}`,
    "",
    `== Settings that differ (${differingSettings.length})`,
    ...(differingSettings.length === 0
      ? ["none"]
      : differingSettings
          .slice(0, MAX_LISTED_DIFFERENCES)
          .map(
            (key) =>
              `${key}: head=${formatValue(headFlat.get(key))} base=${formatValue(baseFlat.get(key))}`,
          )),
    ...(differingSettings.length > MAX_LISTED_DIFFERENCES
      ? [`... ${differingSettings.length - MAX_LISTED_DIFFERENCES} more`]
      : []),
  ];
  return { lines, differingSettings, headFlagOverrides, baseFlagOverrides };
};

const readParams = (replayDir: string): Record<string, unknown> | null => {
  const path = join(replayDir, "launchBrowserAndReplayParams.json");
  if (!existsSync(path)) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(readFileSync(path, "utf8"));
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

const readFlagOverrides = (
  params: Record<string, unknown>,
): Record<string, unknown> | null => {
  const overrides = params.customerFeatureFlagOverrides;
  return isRecord(overrides) && Object.keys(overrides).length > 0
    ? overrides
    : null;
};

const formatOverrides = (overrides: Record<string, unknown> | null): string =>
  overrides == null
    ? "none"
    : Object.entries(overrides)
        .map(([flag, value]) => `${flag}=${JSON.stringify(value)}`)
        .join(", ");

/** Leaf values by dotted path, as JSON. Arrays are compared whole. */
const flatten = (params: Record<string, unknown>): Map<string, string> => {
  const result = new Map<string, string>();
  const visit = (value: unknown, path: string): void => {
    if (isRecord(value)) {
      for (const [key, child] of Object.entries(value)) {
        visit(child, path ? `${path}.${key}` : key);
      }
      return;
    }
    if (IGNORED_LEAF_KEYS.has(path.slice(path.lastIndexOf(".") + 1))) {
      return;
    }
    result.set(path, JSON.stringify(value) ?? "undefined");
  };
  for (const [key, value] of Object.entries(params)) {
    if (!IGNORED_TOP_LEVEL_KEYS.has(key)) {
      visit(value, key);
    }
  }
  return result;
};

const formatValue = (json: string | undefined): string => {
  if (json == null) {
    return "(unset)";
  }
  return json.length > MAX_VALUE_LENGTH
    ? `${json.slice(0, MAX_VALUE_LENGTH)}...`
    : json;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
