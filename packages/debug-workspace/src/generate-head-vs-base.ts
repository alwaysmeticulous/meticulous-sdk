import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import chalk from "chalk";
import { compareReplaySettings } from "./compare-replay-settings";
import { DEBUG_DATA_DIRECTORY } from "./debug-constants";
import type { DebugContext } from "./debug.types";
import type { Comparison, HeadVsBaseMap } from "./generate-head-vs-base.types";
import { diffLines } from "./line-diff";
import type { LineDiffOutcome } from "./line-diff.types";
import { filterLogLine, normalizeLogLineForComparison } from "./log-noise";
import { readReplayedSessionId } from "./session-recordings";

const MAX_DIFF_OUTPUT_LINES = 1500;

/**
 * Writes `head-vs-base/<head>-vs-<base>/` per replay diff: the head-vs-base
 * diffs of the filtered logs, the network log and the events index, with
 * values that differ between any two replays (hosts, hashes, timeline indices,
 * virtual times) ignored, the replay settings that differ, and a summary.
 */
export const generateHeadVsBase = (
  debugContext: DebugContext,
  workspaceDir: string,
): HeadVsBaseMap => {
  const debugDataDir = join(workspaceDir, DEBUG_DATA_DIRECTORY);
  const result: HeadVsBaseMap = {};

  for (const diff of debugContext.replayDiffs) {
    const label = `${diff.headReplayId}-vs-${diff.baseReplayId}`;
    const headReplayDir = join(
      debugDataDir,
      "replays",
      "head",
      diff.headReplayId,
    );
    const baseReplayDir = join(
      debugDataDir,
      "replays",
      "base",
      diff.baseReplayId,
    );
    if (!existsSync(headReplayDir) || !existsSync(baseReplayDir)) {
      continue;
    }
    const outDir = join(debugDataDir, "head-vs-base", label);
    mkdirSync(outDir, { recursive: true });

    const headSessionId = readReplayedSessionId(headReplayDir);
    const baseSessionId = readReplayedSessionId(baseReplayDir);
    const sessionsDiffer =
      headSessionId == null || baseSessionId == null
        ? null
        : headSessionId !== baseSessionId;
    const normalizeTimelineLine = createTimelineLineNormalizer(
      sessionsDiffer === true,
    );
    const comparisons: Comparison[] = [
      {
        fileName: "logs.diff",
        title: "Filtered logs (logs.deterministic.filtered.txt)",
        baseFile: join(baseReplayDir, "logs.deterministic.filtered.txt"),
        headFile: join(headReplayDir, "logs.deterministic.filtered.txt"),
        normalize: normalizeLogLineForComparison,
      },
      {
        fileName: "network.diff",
        title: "Network log (network-log/)",
        baseFile: join(
          debugDataDir,
          "network-log",
          `base-${diff.baseReplayId}.txt`,
        ),
        headFile: join(
          debugDataDir,
          "network-log",
          `head-${diff.headReplayId}.txt`,
        ),
        normalize: normalizeTimelineLine,
        orderWithinSameStart: true,
      },
      {
        fileName: "events.diff",
        title: "Events index (events-index/)",
        baseFile: join(
          debugDataDir,
          "events-index",
          `base-${diff.baseReplayId}.txt`,
        ),
        headFile: join(
          debugDataDir,
          "events-index",
          `head-${diff.headReplayId}.txt`,
        ),
        normalize: normalizeTimelineLine,
        orderWithinSameStart: true,
      },
    ];
    if (sessionsDiffer === true) {
      comparisons.push({
        fileName: "session-requests.diff",
        title: `Recorded requests of the session copies head (${headSessionId}) and base (${baseSessionId}) replayed (session-requests/)`,
        baseFile: join(
          debugDataDir,
          "session-requests",
          `${baseSessionId}.txt`,
        ),
        headFile: join(
          debugDataDir,
          "session-requests",
          `${headSessionId}.txt`,
        ),
        normalize: normalizeRecordedRequestLine,
      });
    }

    const summaryLines = [
      `Head (new code, +) vs base (old code, -): ${label}`,
      "Lines are compared ignoring values that differ between any two replays: hosts, bundle hashes,",
      "build IDs, virtual times, and in network.diff and events.diff the [n] timeline index.",
      ...(sessionsDiffer === true
        ? [
            `Head and base replayed different copies of the session: head ${headSessionId}, base ${baseSessionId}.`,
            "Their recorded responses can differ; see session-requests.diff. Each copy numbers its own",
            "recordings, so network.diff and events.diff also ignore the #<n> recording numbers.",
          ]
        : []),
      "",
    ];
    const differs: Record<string, boolean | null> = {};
    for (const comparison of comparisons) {
      const outcome = compareFiles(comparison);
      differs[comparison.fileName] =
        outcome == null
          ? null
          : outcome.kind === "too-different" || outcome.hunkCount > 0;
      summaryLines.push(...describeOutcome(comparison, outcome));
      if (outcome?.kind === "compared" && outcome.hunkCount > 0) {
        writeFileSync(
          join(outDir, comparison.fileName),
          [
            `${comparison.title}: base (-) vs head (+). Unchanged lines are shown from head.`,
            "",
            ...outcome.lines,
          ].join("\n") + "\n",
        );
      }
    }

    const settings = compareReplaySettings(headReplayDir, baseReplayDir);
    if (settings != null) {
      writeFileSync(
        join(outDir, "replay-settings.txt"),
        settings.lines.join("\n") + "\n",
      );
      summaryLines.push(
        `replay-settings.txt: ${settings.differingSettings.length === 0 ? "no settings differ" : `${settings.differingSettings.length} setting(s) differ: ${settings.differingSettings.slice(0, 8).join(", ")}${settings.differingSettings.length > 8 ? ", ..." : ""}`}`,
      );
      if (
        settings.headFlagOverrides != null ||
        settings.baseFlagOverrides != null
      ) {
        summaryLines.push(
          "  Meticulous overrode feature flags in at least one replay; see replay-settings.txt",
        );
      }
    }
    writeFileSync(join(outDir, "summary.txt"), summaryLines.join("\n") + "\n");

    result[label] = {
      dir: `${DEBUG_DATA_DIRECTORY}/head-vs-base/${label}/`,
      logsDiffer: differs["logs.diff"] ?? null,
      networkDiffers: differs["network.diff"] ?? null,
      eventsDiffer: differs["events.diff"] ?? null,
      sessionsDiffer,
      replaySettingsDiffer:
        settings == null ? null : settings.differingSettings.length > 0,
      featureFlagOverrides:
        settings == null
          ? null
          : {
              head: settings.headFlagOverrides,
              base: settings.baseFlagOverrides,
            },
    };
  }

  const count = Object.keys(result).length;
  if (count > 0) {
    console.log(
      chalk.green(
        `  Generated ${count} head-vs-base comparison(s) in head-vs-base/`,
      ),
    );
  }
  return result;
};

// `#12 @10:00:01.123 ` and `full=12.txt` are positions in each copy, which
// shift when one copy has a request more.
const normalizeRecordedRequestLine = (line: string): string =>
  line.replace(/^#\d+ (\([^)]*\) )?@\S+ /, "").replace(/ full=\d+\.txt$/, "");

// `[231] vt=1234.5 ` prefixes, and recorded times on `rec=#12@10:00:01.123`,
// are positions rather than content, so they shift whenever anything before
// them does. When head and base replayed different session copies, `rec=#<n>` and
// `recorded-same-endpoint=#3,#7` number each copy's own recordings, so one
// extra recording shifts every number after it.
const createTimelineLineNormalizer =
  (sessionsDiffer: boolean) =>
  (line: string): string => {
    const withoutPositions = line
      .replace(/^\[\d+\] vt=\S+ /, "")
      .replace(/(rec=#[^@\s]*)@\S+/g, "$1");
    return filterLogLine(
      sessionsDiffer
        ? withoutPositions
            .replace(/rec=#\d+/g, "rec=#")
            .replace(/(recorded-same-endpoint=\S+)/g, (list) =>
              list.replace(/#\d+/g, "#"),
            )
        : withoutPositions,
    );
  };

const compareFiles = (comparison: Comparison): LineDiffOutcome | null => {
  if (!existsSync(comparison.baseFile) || !existsSync(comparison.headFile)) {
    return null;
  }
  const prepare = (path: string): string[] =>
    comparison.orderWithinSameStart
      ? sortWithinSameStart(readLines(path), comparison.normalize)
      : readLines(path);
  return diffLines({
    base: prepare(comparison.baseFile),
    head: prepare(comparison.headFile),
    normalize: comparison.normalize,
    maxOutputLines: MAX_DIFF_OUTPUT_LINES,
  });
};

const sortWithinSameStart = (
  lines: string[],
  normalize: (line: string) => string,
): string[] => {
  const result: string[] = [];
  let run: string[] = [];
  let runStart: number | null = null;
  const flush = (): void => {
    result.push(
      ...run
        .map((line) => ({ line, key: normalize(line) }))
        .sort((x, y) => x.key.localeCompare(y.key))
        .map(({ line }) => line),
    );
    run = [];
  };
  for (const line of lines) {
    const start = parseStart(line);
    if (start == null || start !== runStart) {
      flush();
    }
    runStart = start;
    run.push(line);
  }
  flush();
  return result;
};

// `[12] vt=336-5567.7 ...` starts at 336.
const parseStart = (line: string): number | null => {
  const match = /^\[\d+\] vt=(-?[\d.]+)/.exec(line);
  return match == null ? null : Number(match[1]);
};

const readLines = (path: string): string[] => {
  const lines = readFileSync(path, "utf8").split("\n");
  if (lines[lines.length - 1] === "") {
    lines.pop();
  }
  return lines;
};

const describeOutcome = (
  comparison: Comparison,
  outcome: LineDiffOutcome | null,
): string[] => {
  if (outcome == null) {
    return [`${comparison.fileName}: not compared (missing for head or base)`];
  }
  if (outcome.kind === "too-different") {
    return [`${comparison.fileName}: not written, ${outcome.reason}`];
  }
  if (outcome.hunkCount === 0) {
    return [`${comparison.fileName}: identical, so not written`];
  }
  return [
    `${comparison.fileName}: ${outcome.hunkCount} hunk(s), ${outcome.baseOnlyCount} line(s) only in base, ${outcome.headOnlyCount} only in head`,
    `  first difference at ${outcome.firstDifference ?? "?"}`,
  ];
};
