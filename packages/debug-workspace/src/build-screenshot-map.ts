import { existsSync, readdirSync } from "fs";
import { join } from "path";
import chalk from "chalk";
import { DEBUG_DATA_DIRECTORY } from "./debug-constants";
import type { CarriedForwardScreenshot } from "./extract-screenshot-dom-files";
import { readReplayTimeline } from "./replay-walk";
import { screenshotIdentifierToFilename } from "./screenshot-identifier";

export interface ScreenshotMapEntry {
  replayId: string;
  replayRole: string;
  filename: string;
  virtualTimeStart: number | null;
  virtualTimeEnd: number | null;
  eventNumber: number | null;
  /** Name of the `before.dom` HTML file in the replay's `screenshots/`, or `null` if missing. */
  htmlFilename: string | null;
  /**
   * Set when the replay never took this screenshot and the slot holds a copy of an earlier capture
   * in the same replay: that capture's filename. Its image and DOM show the earlier state.
   */
  carriedForwardFrom?: string;
}

interface TimelineEntry {
  kind: string;
  virtualTimeStart?: number;
  virtualTimeEnd?: number;
  data?: {
    identifier?: {
      type?: string;
      eventNumber?: number;
      logicVersion?: number | null;
      variant?: string | null;
    };
    message?: string;
    warning?: string;
    [key: string]: unknown;
  };
}

export const buildScreenshotMap = (
  workspaceDir: string,
  carriedForward: CarriedForwardScreenshot[],
): Record<string, ScreenshotMapEntry> => {
  const map: Record<string, ScreenshotMapEntry> = {};
  const carriedForwardByKey = new Map(
    carriedForward.map((c) => [
      `${c.replayRole}/${c.replayId}/${c.filename}`,
      c,
    ]),
  );

  for (const subDir of ["head", "base", "other"]) {
    const subDirPath = join(
      workspaceDir,
      DEBUG_DATA_DIRECTORY,
      "replays",
      subDir,
    );
    if (!existsSync(subDirPath)) {
      continue;
    }

    for (const replayId of readdirSync(subDirPath)) {
      const timeline = readReplayTimeline(join(subDirPath, replayId));
      if (timeline == null) {
        continue;
      }

      const screenshotsDir = join(subDirPath, replayId, "screenshots");

      for (const entry of timeline) {
        const e = entry as TimelineEntry;
        if (e.kind !== "screenshot" || !e.data?.identifier) {
          continue;
        }

        const filename = screenshotIdentifierToFilename(e.data.identifier);
        if (!filename) {
          continue;
        }

        const baseName = filename.endsWith(".png")
          ? filename.slice(0, -".png".length)
          : filename;
        const htmlFilename = `${baseName}.html`;
        const htmlExists = existsSync(join(screenshotsDir, htmlFilename));

        const key = `${subDir}/${replayId}/${filename}`;
        const carriedForwardFrom =
          carriedForwardByKey.get(key)?.carriedForwardFrom;
        map[key] = {
          replayId,
          replayRole: subDir,
          filename,
          virtualTimeStart: e.virtualTimeStart ?? null,
          virtualTimeEnd: e.virtualTimeEnd ?? null,
          eventNumber: e.data.identifier.eventNumber ?? null,
          htmlFilename: htmlExists ? htmlFilename : null,
          ...(carriedForwardFrom != null ? { carriedForwardFrom } : {}),
        };
      }
    }
  }
  const timelineMappedCount = Object.keys(map).length;

  // A carried-forward slot has no screenshot in its replay's timeline.
  let carriedForwardOnlyCount = 0;
  for (const [key, c] of carriedForwardByKey) {
    if (map[key] != null) {
      continue;
    }
    map[key] = {
      replayId: c.replayId,
      replayRole: c.replayRole,
      filename: c.filename,
      virtualTimeStart: null,
      virtualTimeEnd: null,
      eventNumber: null,
      htmlFilename: c.htmlFilename,
      carriedForwardFrom: c.carriedForwardFrom,
    };
    carriedForwardOnlyCount++;
  }

  if (timelineMappedCount > 0 || carriedForwardOnlyCount > 0) {
    const carriedSuffix =
      carriedForwardOnlyCount > 0
        ? ` (+${carriedForwardOnlyCount} carried-forward without a timestamp)`
        : "";
    console.log(
      chalk.green(
        `  Mapped ${timelineMappedCount} screenshot(s) to virtual timestamps${carriedSuffix}`,
      ),
    );
  }
  return map;
};
