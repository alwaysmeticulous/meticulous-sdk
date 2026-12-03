import { copyFileSync, existsSync, mkdirSync } from "fs";
import { join } from "path";
import { getMeticulousLocalDataDir } from "@alwaysmeticulous/common";
import chalk from "chalk";
import { DEBUG_DATA_DIRECTORY } from "./debug-constants";
import type { DebugContext } from "./debug.types";
import { resolveTargetScreenshotFilename } from "./resolve-target-screenshot";

export const SCREENSHOT_IMAGES_DIRECTORY = "screenshot-images";

/**
 * Copies the targeted screenshot's head and base PNGs from the downloaded
 * replays into `screenshot-images/<role>-<replayId>-<filename>`, so a layout
 * or pixel-only difference can be looked at. Only the targeted screenshot's:
 * a replay's full set runs to ~100 MB.
 */
export const copyTargetScreenshotImages = (
  debugContext: DebugContext,
  workspaceDir: string,
): string[] => {
  const target = debugContext.screenshot;
  if (!target) {
    return [];
  }
  const outDir = join(
    workspaceDir,
    DEBUG_DATA_DIRECTORY,
    SCREENSHOT_IMAGES_DIRECTORY,
  );

  const copied: string[] = [];
  for (const diff of debugContext.replayDiffs) {
    const filename = resolveTargetScreenshotFilename(
      workspaceDir,
      diff.id,
      target,
    );
    if (filename == null) {
      continue;
    }
    for (const [role, replayId] of [
      ["head", diff.headReplayId],
      ["base", diff.baseReplayId],
    ] as const) {
      const source = join(
        getMeticulousLocalDataDir(),
        "replays",
        replayId,
        "screenshots",
        filename,
      );
      if (!existsSync(source)) {
        continue;
      }
      mkdirSync(outDir, { recursive: true });
      const target = `${role}-${replayId}-${filename}`;
      copyFileSync(source, join(outDir, target));
      copied.push(
        `${DEBUG_DATA_DIRECTORY}/${SCREENSHOT_IMAGES_DIRECTORY}/${target}`,
      );
    }
  }
  if (copied.length > 0) {
    console.log(
      chalk.green(
        `  Copied ${copied.length} image(s) of the targeted screenshot to ${SCREENSHOT_IMAGES_DIRECTORY}/`,
      ),
    );
  }
  return copied;
};
