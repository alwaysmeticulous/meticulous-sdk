import { existsSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { DEBUG_DATA_DIRECTORY } from "./debug-constants";
import type { DebugContext } from "./debug.types";
import type { DomDiffMap } from "./fetch-dom-diffs";
import type { ScreenshotMapEntry } from "./build-screenshot-map";
import { resolveTargetScreenshotFilename } from "./resolve-target-screenshot";
import {
  screenshotIdentifierToFilename,
  type ScreenshotIdentifier,
} from "./screenshot-identifier";

export const SCREENSHOT_MAP_FILE = "screenshot-map.tsv";

const MAX_INLINE_ENTRIES = 20;

/**
 * Writes every screenshot of every replay to `screenshot-map.tsv`, one line
 * each: a replay can have hundreds, which made `context.json` too large to
 * read in one go.
 */
export const writeScreenshotMapTsv = (
  workspaceDir: string,
  screenshotMap: Record<string, ScreenshotMapEntry>,
): void => {
  const entries = Object.values(screenshotMap);
  if (entries.length === 0) {
    return;
  }
  const lines = [
    "role\treplayId\tfilename\tvirtualTimeStart\tvirtualTimeEnd\teventNumber\thtmlFilename\tcarriedForwardFrom",
    ...entries.map((entry) =>
      [
        entry.replayRole,
        entry.replayId,
        entry.filename,
        entry.virtualTimeStart ?? "",
        entry.virtualTimeEnd ?? "",
        entry.eventNumber ?? "",
        entry.htmlFilename ?? "",
        entry.carriedForwardFrom ?? "",
      ].join("\t"),
    ),
  ];
  writeFileSync(
    join(workspaceDir, DEBUG_DATA_DIRECTORY, SCREENSHOT_MAP_FILE),
    lines.join("\n") + "\n",
  );
};

/**
 * The screenshots worth having in `context.json`: the targeted one, or else
 * those the replay diffs report as differing.
 */
export const selectRelevantScreenshots = (
  screenshotMap: Record<string, ScreenshotMapEntry>,
  debugContext: DebugContext,
  workspaceDir: string,
): Record<string, ScreenshotMapEntry> => {
  const target = debugContext.screenshot;
  const relevant = target
    ? readTargetScreenshotKeys(debugContext, workspaceDir, target)
    : readDifferingScreenshotFilenames(debugContext, workspaceDir);
  const keyOf = (entry: ScreenshotMapEntry): string =>
    target ? `${entry.replayId}/${entry.filename}` : entry.filename;
  return Object.fromEntries(
    Object.entries(screenshotMap)
      .filter(([, entry]) => relevant.has(keyOf(entry)))
      .slice(0, MAX_INLINE_ENTRIES),
  );
};

/** `<replayId>/<filename>` of the target in each replay of each replay diff. */
const readTargetScreenshotKeys = (
  debugContext: DebugContext,
  workspaceDir: string,
  target: string,
): Set<string> =>
  new Set(
    debugContext.replayDiffs.flatMap((diff) => {
      const filename = resolveTargetScreenshotFilename(
        workspaceDir,
        diff.id,
        target,
      );
      return filename != null
        ? [
            `${diff.headReplayId}/${filename}`,
            `${diff.baseReplayId}/${filename}`,
          ]
        : [];
    }),
  );

const readDifferingScreenshotFilenames = (
  debugContext: DebugContext,
  workspaceDir: string,
): Set<string> => {
  const filenames = new Set<string>();
  for (const diff of debugContext.replayDiffs) {
    const summaryPath = join(
      workspaceDir,
      DEBUG_DATA_DIRECTORY,
      "diffs",
      `${diff.id}.summary.json`,
    );
    if (!existsSync(summaryPath)) {
      continue;
    }
    try {
      const results = JSON.parse(readFileSync(summaryPath, "utf8")) as Array<{
        identifier?: ScreenshotIdentifier;
        outcome?: string;
      }>;
      for (const result of results) {
        const filename =
          result.identifier != null
            ? screenshotIdentifierToFilename(result.identifier)
            : undefined;
        if (filename != null && result.outcome !== "no-diff") {
          filenames.add(filename);
        }
      }
    } catch {
      // A malformed summary only costs the inline entries.
    }
  }
  return filenames;
};

/**
 * With a screenshot targeted, only its DOM diffs: every DOM diff is listed in
 * the per-pair `dom-diffs/*.summary.txt`.
 */
export const selectRelevantDomDiffs = (
  domDiffMap: DomDiffMap,
  debugContext: DebugContext,
  workspaceDir: string,
): DomDiffMap => {
  const target = debugContext.screenshot;
  if (!target) {
    return domDiffMap;
  }
  // Keyed `<head>-vs-<base>/<on-disk basename>`, as `fetchDomDiffs` writes them.
  const keys = new Set(
    debugContext.replayDiffs.flatMap((diff) => {
      const filename = resolveTargetScreenshotFilename(
        workspaceDir,
        diff.id,
        target,
      );
      return filename != null
        ? [
            `${diff.headReplayId}-vs-${diff.baseReplayId}/${filename.replace(/\.png$/, "")}`,
          ]
        : [];
    }),
  );
  return Object.fromEntries(
    Object.entries(domDiffMap).filter(([key]) => keys.has(key)),
  );
};
