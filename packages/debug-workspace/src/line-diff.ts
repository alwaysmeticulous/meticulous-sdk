import { diffArrays } from "diff";
import type { LineDiffOutcome, LineOp } from "./line-diff.types";

const DEFAULT_CONTEXT_LINES = 2;
const DIFF_TIMEOUT_MS = 15_000;
/** Header plus a few lines: below this, cutting a hunk short shows nothing useful. */
const MIN_TRUNCATED_HUNK_LINES = 4;

/**
 * Diffs two line lists by a normalized key per line (so values that always
 * differ between replays don't count as differences) and renders the hunks
 * with the original lines, so line numbers, indices and virtual times stay
 * visible.
 */
export const diffLines = ({
  base,
  head,
  normalize,
  contextLines = DEFAULT_CONTEXT_LINES,
  maxOutputLines,
}: {
  base: readonly string[];
  head: readonly string[];
  normalize: (line: string) => string;
  contextLines?: number;
  maxOutputLines: number;
}): LineDiffOutcome => {
  const changes = diffArrays(base.map(normalize), head.map(normalize), {
    timeout: DIFF_TIMEOUT_MS,
  });
  if (changes == null) {
    return {
      kind: "too-different",
      reason: `head and base differ too much to diff within ${DIFF_TIMEOUT_MS / 1000}s`,
    };
  }

  const ops = toLineOps(changes);
  const hunks = groupIntoHunks(ops, contextLines);
  const firstChanged = ops.find((op) => op.type !== "same");
  return {
    kind: "compared",
    lines: renderHunksCapped(
      hunks.map((hunk) => renderHunk(hunk, base, head)),
      maxOutputLines,
    ),
    baseOnlyCount: ops.filter((op) => op.type === "base").length,
    headOnlyCount: ops.filter((op) => op.type === "head").length,
    hunkCount: hunks.length,
    firstDifference:
      firstChanged == null
        ? undefined
        : firstChanged.type === "head"
          ? `head line ${firstChanged.headIndex + 1}: ${head[firstChanged.headIndex]}`
          : `base line ${firstChanged.baseIndex + 1}: ${base[firstChanged.baseIndex]}`,
  };
};

/**
 * Renders hunks in order until the cap. The hunk that crosses the cap is cut
 * short rather than skipped, so the first difference is always visible.
 */
const renderHunksCapped = (
  renderedHunks: string[][],
  maxOutputLines: number,
): string[] => {
  const output: string[] = [];
  for (let index = 0; index < renderedHunks.length; index++) {
    const hunkLines = renderedHunks[index];
    const remaining = maxOutputLines - output.length;
    if (hunkLines.length <= remaining) {
      output.push(...hunkLines);
      continue;
    }
    const budget =
      output.length === 0
        ? Math.max(remaining, MIN_TRUNCATED_HUNK_LINES)
        : remaining;
    const shown =
      budget >= MIN_TRUNCATED_HUNK_LINES
        ? Math.min(budget, hunkLines.length)
        : 0;
    output.push(...hunkLines.slice(0, shown));
    const rest = renderedHunks.slice(index + 1);
    const hiddenLines =
      hunkLines.length -
      shown +
      rest.reduce((sum, lines) => sum + lines.length, 0);
    if (hiddenLines === 0) {
      return output;
    }
    const hiddenHunks = rest.length + (shown === 0 ? 1 : 0);
    const what = [
      ...(shown > 0 && shown < hunkLines.length
        ? ["the rest of the hunk above"]
        : []),
      ...(hiddenHunks > 0 ? [`${hiddenHunks} more hunk(s)`] : []),
    ].join(" and ");
    output.push(
      `... ${hiddenLines} more line(s) not shown: ${what} (output capped at ${maxOutputLines} lines)`,
    );
    return output;
  }
  return output;
};

const toLineOps = (
  changes: ReadonlyArray<{ added: boolean; removed: boolean; count: number }>,
): LineOp[] => {
  const ops: LineOp[] = [];
  let baseIndex = 0;
  let headIndex = 0;
  for (const change of changes) {
    for (let i = 0; i < change.count; i++) {
      if (change.removed) {
        ops.push({ type: "base", baseIndex: baseIndex++, headIndex });
      } else if (change.added) {
        ops.push({ type: "head", baseIndex, headIndex: headIndex++ });
      } else {
        ops.push({
          type: "same",
          baseIndex: baseIndex++,
          headIndex: headIndex++,
        });
      }
    }
  }
  return ops;
};

const groupIntoHunks = (ops: LineOp[], contextLines: number): LineOp[][] => {
  const hunks: LineOp[][] = [];
  let start = -1;
  let end = -1;
  ops.forEach((op, index) => {
    if (op.type === "same") {
      return;
    }
    const from = Math.max(0, index - contextLines);
    const to = Math.min(ops.length - 1, index + contextLines);
    if (start !== -1 && from <= end + 1) {
      end = to;
      return;
    }
    if (start !== -1) {
      hunks.push(ops.slice(start, end + 1));
    }
    start = from;
    end = to;
  });
  if (start !== -1) {
    hunks.push(ops.slice(start, end + 1));
  }
  return hunks;
};

const renderHunk = (
  hunk: LineOp[],
  base: readonly string[],
  head: readonly string[],
): string[] => {
  const first = hunk[0];
  return [
    `@@ base line ${first.baseIndex + 1}, head line ${first.headIndex + 1} @@`,
    ...hunk.map((op) =>
      op.type === "base"
        ? `- ${base[op.baseIndex]}`
        : op.type === "head"
          ? `+ ${head[op.headIndex]}`
          : `  ${head[op.headIndex]}`,
    ),
  ];
};
