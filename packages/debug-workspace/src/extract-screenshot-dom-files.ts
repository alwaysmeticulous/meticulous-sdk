import { existsSync, readdirSync, writeFileSync } from "fs";
import { join } from "path";
import chalk from "chalk";
import { DEBUG_DATA_DIRECTORY } from "./debug-constants";
import {
  discoverReplayDirs,
  readReplayTimeline,
  readScreenshotMetadata,
  type ReplayDir,
  type Role,
} from "./replay-walk";
import { screenshotIdentifierToBaseName } from "./screenshot-identifier";

/**
 * A screenshot the replay never took, whose slot was filled with a copy of an earlier capture
 * (`carriedForwardFrom`, in the same replay).
 */
export interface CarriedForwardScreenshot {
  replayRole: Role;
  replayId: string;
  filename: string;
  htmlFilename: string | null;
  carriedForwardFrom: string;
}

/**
 * Extract each `*.metadata.json`'s `before.dom` into `<name>.html`,
 * prefixed with a one-line `<!-- screenshot=... url=... vt=... -->` header
 * (plus `carriedForwardFrom=...` for carried-forward copies).
 */
export const extractScreenshotDomFiles = (
  workspaceDir: string,
): CarriedForwardScreenshot[] => {
  const carriedForward: CarriedForwardScreenshot[] = [];
  const debugDataDir = join(workspaceDir, DEBUG_DATA_DIRECTORY);
  const replaysDir = join(debugDataDir, "replays");
  const replayDirs = discoverReplayDirs(replaysDir);
  if (replayDirs.length === 0) {
    return carriedForward;
  }

  let extractedCount = 0;
  let skippedMalformedCount = 0;

  for (const replayDir of replayDirs) {
    const screenshotsDir = join(replayDir.path, "screenshots");
    if (!existsSync(screenshotsDir)) {
      continue;
    }

    const virtualTimeByName = readTimelineVirtualTimes(replayDir.path);

    for (const filename of readdirSync(screenshotsDir)) {
      if (!filename.endsWith(".metadata.json")) {
        continue;
      }
      const baseName = filename.slice(0, -".metadata.json".length);

      const metadata = readScreenshotMetadata(join(screenshotsDir, filename));
      if (metadata == null) {
        logMalformed(replayDir, filename);
        skippedMalformedCount++;
        continue;
      }

      const url = metadata.before?.routeData?.url ?? null;
      const virtualTime = virtualTimeByName.get(baseName) ?? null;
      const carriedForwardFrom =
        typeof metadata.carriedForwardFrom === "string"
          ? metadata.carriedForwardFrom
          : null;
      const beforeDom = metadata.before?.dom;
      if (carriedForwardFrom != null) {
        carriedForward.push({
          replayRole: replayDir.role,
          replayId: replayDir.replayId,
          filename: `${baseName}.png`,
          htmlFilename:
            typeof beforeDom === "string" ? `${baseName}.html` : null,
          carriedForwardFrom,
        });
      }

      if (typeof beforeDom === "string") {
        writeFileSync(
          join(screenshotsDir, `${baseName}.html`),
          renderWithHeader({
            dom: beforeDom,
            baseName,
            url,
            virtualTime,
            carriedForwardFrom,
          }),
        );
        extractedCount++;
      }
    }
  }

  if (extractedCount > 0) {
    console.log(
      chalk.green(
        `  Extracted ${extractedCount} screenshot DOM snapshot(s) to screenshots/*.html`,
      ),
    );
  }
  if (skippedMalformedCount > 0) {
    console.log(
      chalk.yellow(
        `  Skipped ${skippedMalformedCount} malformed screenshot metadata file(s)`,
      ),
    );
  }
  return carriedForward;
};

const renderWithHeader = ({
  dom,
  baseName,
  url,
  virtualTime,
  carriedForwardFrom,
}: {
  dom: string;
  baseName: string;
  url: string | null;
  virtualTime: number | null;
  carriedForwardFrom: string | null;
}): string => {
  const headerParts: string[] = [`screenshot=${baseName}`];
  if (url != null) {
    headerParts.push(`url=${url}`);
  }
  if (virtualTime != null) {
    headerParts.push(`vt=${virtualTime}`);
  }
  if (carriedForwardFrom != null) {
    headerParts.push(`carriedForwardFrom=${carriedForwardFrom}`);
  }
  const header = `<!-- ${headerParts.join(" ")} -->\n`;
  return header + dom;
};

const readTimelineVirtualTimes = (replayDir: string): Map<string, number> => {
  const map = new Map<string, number>();
  const timeline = readReplayTimeline(replayDir);
  if (timeline == null) {
    return map;
  }
  for (const entry of timeline) {
    if (entry.kind !== "screenshot" || !entry.data?.identifier) {
      continue;
    }
    const name = screenshotIdentifierToBaseName(entry.data.identifier);
    if (name == null || entry.virtualTimeStart == null) {
      continue;
    }
    map.set(name, entry.virtualTimeStart);
  }
  return map;
};

const logMalformed = (replayDir: ReplayDir, filename: string): void => {
  console.warn(
    chalk.yellow(
      `  Warning: Could not parse ${replayDir.role}/${replayDir.replayId}/screenshots/${filename}`,
    ),
  );
};
