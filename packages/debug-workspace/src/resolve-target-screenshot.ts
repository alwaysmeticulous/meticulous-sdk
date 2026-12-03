import { existsSync, readFileSync } from "fs";
import { join } from "path";
import { DEBUG_DATA_DIRECTORY } from "./debug-constants";
import {
  screenshotIdentifierToBackendName,
  screenshotIdentifierToFilename,
  type ScreenshotIdentifier,
} from "./screenshot-identifier";

/**
 * The targeted screenshot's on-disk filename (e.g. `final-state-v3.png`) in a
 * replay diff. The target can be that filename, with or without `.png`, or the
 * backend's name for it (`end-state`, `after-event-552`), as cloud runs pass.
 * Returns `undefined` rather than any name that could leave its directory.
 */
export const resolveTargetScreenshotFilename = (
  workspaceDir: string,
  replayDiffId: string,
  target: string,
): string | undefined => {
  const identifier = findTargetScreenshotIdentifier(
    workspaceDir,
    replayDiffId,
    target,
  );
  const filename =
    identifier != null
      ? screenshotIdentifierToFilename(identifier)
      : target.endsWith(".png")
        ? target
        : `${target}.png`;
  return filename != null && isPlainFileName(filename) ? filename : undefined;
};

/** The identifier of the replay diff's screenshot the target names, if any. */
export const findTargetScreenshotIdentifier = (
  workspaceDir: string,
  replayDiffId: string,
  target: string,
): ScreenshotIdentifier | undefined =>
  readScreenshotDiffIdentifiers(workspaceDir, replayDiffId).find(
    (identifier) => {
      const filename = screenshotIdentifierToFilename(identifier);
      return (
        filename === target ||
        filename === `${target}.png` ||
        screenshotIdentifierToBackendName(identifier) === target
      );
    },
  );

const readScreenshotDiffIdentifiers = (
  workspaceDir: string,
  replayDiffId: string,
): ScreenshotIdentifier[] => {
  const diffPath = join(
    workspaceDir,
    DEBUG_DATA_DIRECTORY,
    "diffs",
    `${replayDiffId}.json`,
  );
  if (!existsSync(diffPath)) {
    return [];
  }
  try {
    const raw = JSON.parse(readFileSync(diffPath, "utf8")) as {
      data?: {
        screenshotDiffResults?: Array<{ identifier?: ScreenshotIdentifier }>;
      };
    };
    return (raw.data?.screenshotDiffResults ?? []).flatMap((result) =>
      result.identifier != null ? [result.identifier] : [],
    );
  } catch {
    return [];
  }
};

const isPlainFileName = (name: string): boolean =>
  name.length > 0 && name !== "." && name !== ".." && !/[/\\\0]/.test(name);
