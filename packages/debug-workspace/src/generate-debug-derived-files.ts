import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import chalk from "chalk";
import { DEBUG_DATA_DIRECTORY } from "./debug-constants";
import type {
  FormatDetail,
  PositionedTimelineEntry,
  TimelineEntry,
} from "./debug.types";
import {
  createDetailFormatter,
  formatNetworkEntry,
  formatTimelineEntry,
  formatVt,
  getScreenshotIdentifierString,
  getUnmatchedRequest,
  toSingleTextLine,
  truncate,
} from "./format-timeline-entry";
import {
  createSessionRecordingsLoader,
  describeRecordedEndpoint,
  type SessionRecordings,
} from "./session-recordings";
import {
  discoverReplayDirs,
  inVirtualTimeOrder,
  readReplayTimeline,
  type ReplayDir,
} from "./replay-walk";

const NETWORK_KINDS = new Set([
  "pollyReplay",
  "passedThroughNetworkRequest",
  "assetLoadNetworkRequest",
  "customResponseOverrideNetworkRequest",
]);

const MAX_LOG_MSG_LENGTH = 200;
const EVENTS_BEFORE_SCREENSHOT = 30;
const EVENTS_AFTER_SCREENSHOT = 10;

export const generateDebugDerivedFiles = (workspaceDir: string): void => {
  const debugDataDir = join(workspaceDir, DEBUG_DATA_DIRECTORY);
  const replaysDir = join(debugDataDir, "replays");

  if (!existsSync(replaysDir)) {
    return;
  }

  const replayDirs = discoverReplayDirs(replaysDir, {
    requireTimeline: true,
  });
  if (replayDirs.length === 0) {
    return;
  }

  console.log(chalk.cyan("  Generating debug derived files..."));
  const loadSessionRecordings = createSessionRecordingsLoader(debugDataDir);

  for (const replayDir of replayDirs) {
    const timelineEntries = readReplayTimeline(replayDir.path);

    if (timelineEntries) {
      generateTimelineNdjson(replayDir, timelineEntries);
      // In virtual time order, so a replay stored in that order and one stored
      // in the order its entries were reported line up, but numbered by
      // position in the file, like stored indices and `timeline.ndjson`.
      const entries = inVirtualTimeOrder(timelineEntries);
      const recordings = loadSessionRecordings(replayDir.path);
      const formatDetail = createDetailFormatter(recordings);
      generateEventsIndex(debugDataDir, replayDir, entries, formatDetail);
      generateNetworkLog(
        debugDataDir,
        replayDir,
        entries,
        recordings,
        formatDetail,
      );
      generateScreenshotTimelineContext(
        debugDataDir,
        replayDir,
        entries,
        formatDetail,
      );
    }

    generateVtProgression(debugDataDir, replayDir);
    generateLogsIndex(debugDataDir, replayDir);
  }
};

// Replays from before 3 April 2026 only ship the legacy `timeline.json`;
// derive the ndjson form for them so the greppable layout is the same for
// every replay in the workspace.
const generateTimelineNdjson = (
  replayDir: ReplayDir,
  entries: TimelineEntry[],
): void => {
  const ndjsonPath = join(replayDir.path, "timeline.ndjson");
  if (existsSync(ndjsonPath)) {
    return;
  }
  const lines = entries.map((entry) => JSON.stringify(entry)).join("\n") + "\n";
  writeFileSync(ndjsonPath, lines, "utf-8");
};

const generateEventsIndex = (
  debugDataDir: string,
  replayDir: ReplayDir,
  entries: PositionedTimelineEntry[],
  formatDetail: FormatDetail,
): void => {
  const lines = entries.map(({ entry, fileIndex }) =>
    formatTimelineEntry(entry, fileIndex, formatDetail),
  );

  const outDir = join(debugDataDir, "events-index");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(
    join(outDir, `${replayDir.role}-${replayDir.replayId}.txt`),
    lines.join("\n") + "\n",
    "utf-8",
  );
};

const generateNetworkLog = (
  debugDataDir: string,
  replayDir: ReplayDir,
  entries: PositionedTimelineEntry[],
  recordings: SessionRecordings | null,
  formatDetail: FormatDetail,
): void => {
  const lines = entries
    .filter(({ entry }) => NETWORK_KINDS.has(entry.kind))
    .map(({ entry, fileIndex }) => {
      const line = formatNetworkEntry(entry, fileIndex, formatDetail);
      const unmatched = getUnmatchedRequest(entry);
      return unmatched != null && recordings != null
        ? `${line} ${describeRecordedEndpoint(recordings, unmatched.method, unmatched.url)}`
        : line;
    });

  if (lines.length === 0) {
    return;
  }

  const outDir = join(debugDataDir, "network-log");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(
    join(outDir, `${replayDir.role}-${replayDir.replayId}.txt`),
    lines.join("\n") + "\n",
    "utf-8",
  );
};

const generateVtProgression = (
  debugDataDir: string,
  replayDir: ReplayDir,
): void => {
  const logsPath = join(replayDir.path, "logs.ndjson");
  if (!existsSync(logsPath)) {
    return;
  }

  const content = readFileSync(logsPath, "utf-8");
  const vtValues: number[] = [];

  for (const line of content.split("\n")) {
    if (!line.trim()) {
      continue;
    }
    try {
      const entry = JSON.parse(line);
      if (entry.type === "virtual-time-change" && entry.virtualTime != null) {
        vtValues.push(entry.virtualTime);
      }
    } catch {
      // skip malformed lines
    }
  }

  if (vtValues.length === 0) {
    return;
  }

  const outDir = join(debugDataDir, "vt-progression");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(
    join(outDir, `${replayDir.role}-${replayDir.replayId}.txt`),
    vtValues.join("\n") + "\n",
    "utf-8",
  );
};

const generateLogsIndex = (
  debugDataDir: string,
  replayDir: ReplayDir,
): void => {
  const logsPath = join(replayDir.path, "logs.ndjson");
  if (!existsSync(logsPath)) {
    return;
  }

  const content = readFileSync(logsPath, "utf-8");
  const lines: string[] = [];
  let lastVt = 0;
  let lineIndex = 0;

  for (const rawLine of content.split("\n")) {
    if (!rawLine.trim()) {
      continue;
    }

    let entry: Record<string, unknown>;
    try {
      entry = JSON.parse(rawLine);
    } catch {
      lineIndex++;
      continue;
    }

    if (entry.type === "virtual-time-change" && entry.virtualTime != null) {
      const newVt = Number(entry.virtualTime);
      lines.push(
        `[${lineIndex}] vt=${lastVt} [virtual-time-change -> ${newVt}]`,
      );
      lastVt = newVt;
    } else {
      const source = entry.source ?? "?";
      const type = entry.type ?? "?";
      const msg = toSingleTextLine(
        truncate(String(entry.message ?? ""), MAX_LOG_MSG_LENGTH),
      );
      lines.push(
        `[${lineIndex}] vt=${lastVt} source=${source} type=${type} msg=${msg}`,
      );
    }

    lineIndex++;
  }

  if (lines.length === 0) {
    return;
  }

  const outDir = join(debugDataDir, "logs-index");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(
    join(outDir, `${replayDir.role}-${replayDir.replayId}.txt`),
    lines.join("\n") + "\n",
    "utf-8",
  );
};

const generateScreenshotTimelineContext = (
  debugDataDir: string,
  replayDir: ReplayDir,
  entries: PositionedTimelineEntry[],
  formatDetail: FormatDetail,
): void => {
  const screenshotPositions = entries.flatMap(({ entry }, position) =>
    entry.kind === "screenshot" ? [position] : [],
  );

  if (screenshotPositions.length === 0) {
    return;
  }

  const outDir = join(debugDataDir, "screenshot-timeline-context");
  mkdirSync(outDir, { recursive: true });

  for (const screenshotPosition of screenshotPositions) {
    const { entry: screenshotEntry, fileIndex: screenshotFileIndex } =
      entries[screenshotPosition];
    const identifier = getScreenshotIdentifierString(screenshotEntry);

    const surrounding = entries.slice(
      Math.max(0, screenshotPosition - EVENTS_BEFORE_SCREENSHOT),
      screenshotPosition + EVENTS_AFTER_SCREENSHOT + 1,
    );

    const lines: string[] = [];
    lines.push(
      `Screenshot: ${identifier} (timeline.ndjson index ${screenshotFileIndex}, vt=${formatVt(screenshotEntry)})`,
    );
    lines.push(
      `Showing the ${EVENTS_BEFORE_SCREENSHOT} events before and ${EVENTS_AFTER_SCREENSHOT} after it in virtual time order; [n] is each event's index in timeline.ndjson`,
    );
    lines.push("");

    for (const { entry, fileIndex } of surrounding) {
      const prefix = fileIndex === screenshotFileIndex ? ">>>" : "   ";
      lines.push(
        `${prefix} ${formatTimelineEntry(entry, fileIndex, formatDetail)}`,
      );
    }

    const filename = identifier
      ? `${replayDir.role}-${replayDir.replayId}-${identifier}.txt`
      : `${replayDir.role}-${replayDir.replayId}-idx${screenshotFileIndex}.txt`;

    writeFileSync(join(outDir, filename), lines.join("\n") + "\n", "utf-8");
  }
};
