import type { RepoCoverage } from "./fetch-repo-coverage";
import { linesInRanges } from "./line-ranges";
import { parseDiffPath } from "./parse-pr-diff";

const HUNK_HEADER = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/;

export const ANNOTATED_PR_DIFF_LEGEND = [
  "The PR diff (pr-diff.txt, so without the generated or very large files it lists at its top), limited",
  "to files that executed in either replay or otherwise run in the browser, with a coverage column before each line:",
  "  ran   the added line ran in head / the removed line ran in base",
  "  no    it didn't run (a whole file that didn't run is marked `no` throughout)",
  "  ?     coverage unknown: the PR deleted or moved the file, and coverage maps only to head's paths",
  "  blank an unchanged context line",
  "",
];

interface FileState {
  headPath: string | null;
  basePath: string | null;
}

/**
 * The PR diff's browser-code files, each line prefixed with whether it ran in
 * the replay: added lines against head's coverage, removed lines against
 * base's, so the agent can read the changed code and its coverage together.
 */
export const annotatePrDiffWithCoverage = ({
  prDiff,
  head,
  base,
  isBrowserFile,
}: {
  prDiff: string;
  head: RepoCoverage;
  base: RepoCoverage;
  isBrowserFile: (path: string) => boolean;
}): string[] => {
  const out: string[] = [];
  let file: FileState | undefined;
  let fileLines: string[] = [];
  let inHunk = false;
  let headLine = 0;
  let baseLine = 0;

  const flush = (): void => {
    const path = file?.headPath ?? file?.basePath;
    if (path != null && isBrowserFile(path)) {
      out.push(...fileLines);
    }
    fileLines = [];
  };

  for (const line of prDiff.split("\n")) {
    if (line.startsWith("diff --git ")) {
      flush();
      file = { headPath: null, basePath: null };
      inHunk = false;
      fileLines.push(`      ${line}`);
      continue;
    }
    if (file == null) {
      continue;
    }
    const hunk = HUNK_HEADER.exec(line);
    if (hunk) {
      baseLine = Number(hunk[1]);
      headLine = Number(hunk[2]);
      inHunk = true;
      fileLines.push(`      ${line}`);
      continue;
    }
    if (!inHunk) {
      if (line.startsWith("--- ")) {
        file.basePath = parseDiffPath(line.slice(4), "a/");
      } else if (line.startsWith("+++ ")) {
        file.headPath = parseDiffPath(line.slice(4), "b/");
      }
      fileLines.push(`      ${line}`);
      continue;
    }
    if (line.startsWith("+")) {
      fileLines.push(`${mark(head, file.headPath, headLine++)} ${line}`);
    } else if (line.startsWith("-")) {
      const marker =
        file.headPath !== file.basePath
          ? "?    "
          : mark(base, file.basePath, baseLine);
      baseLine++;
      fileLines.push(`${marker} ${line}`);
    } else if (line.startsWith(" ")) {
      headLine++;
      baseLine++;
      fileLines.push(`      ${line}`);
    } else {
      fileLines.push(`      ${line}`);
    }
  }
  flush();
  return out;
};

const mark = (
  coverage: RepoCoverage,
  path: string | null,
  line: number,
): string => {
  const ranges = path != null ? coverage.get(path) : undefined;
  return ranges != null && linesInRanges([line], ranges).length > 0
    ? "ran  "
    : "no   ";
};
