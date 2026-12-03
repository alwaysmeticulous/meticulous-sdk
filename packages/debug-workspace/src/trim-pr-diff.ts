import { existsSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import chalk from "chalk";
import { parseDiffPath } from "./parse-pr-diff";

export const PR_DIFF_FILE = "pr-diff.txt";
export const PR_DIFF_OMITTED_FILE = "pr-diff.omitted.txt";

const MAX_KEPT_SECTION_LINES = 3000;
const TRIMMED_HEADER_MARKER = "# Files moved to pr-diff.omitted.txt";

// Files no one reads to understand a UI change, which can each be megabytes
// of diff: lockfiles, minified and generated code, snapshots, build output.
const GENERATED_FILE = new RegExp(
  [
    /(?:^|\/)(?:pnpm-lock\.yaml|package-lock\.json|yarn\.lock|bun\.lockb?|npm-shrinkwrap\.json|Cargo\.lock|poetry\.lock|Gemfile\.lock|composer\.lock|go\.sum|uv\.lock)$/
      .source,
    /\.min\.(?:js|css)$/.source,
    /\.(?:map|snap)$/.source,
    /(?:^|\/)(?:__snapshots__|__generated__|generated|dist)\//.source,
    /\.generated\.[^/]+$/.source,
    /(?:^|\/)gql\/(?:graphql|gql|fragment-masking)\.ts$/.source,
  ].join("|"),
);

/**
 * Moves generated files (lockfiles, generated code, snapshots) and any file
 * with a diff over `MAX_KEPT_SECTION_LINES` lines out of `pr-diff.txt` into
 * `pr-diff.omitted.txt`, listing them at the top of `pr-diff.txt`, so reading
 * or grepping the PR diff doesn't return megabytes of generated code.
 */
export const trimPrDiff = (debugDataDir: string): void => {
  const prDiffPath = join(debugDataDir, PR_DIFF_FILE);
  if (!existsSync(prDiffPath)) {
    return;
  }
  const diff = readFileSync(prDiffPath, "utf8");
  if (diff.startsWith(TRIMMED_HEADER_MARKER)) {
    return;
  }

  const kept: string[] = [];
  const omitted: string[] = [];
  const omittedSummary: string[] = [];
  for (const section of splitIntoFileSections(diff)) {
    const path = getSectionPath(section);
    const lineCount = section.length;
    const isGenerated = path != null && GENERATED_FILE.test(path);
    if (!isGenerated && lineCount <= MAX_KEPT_SECTION_LINES) {
      kept.push(...section);
      continue;
    }
    omitted.push(...section);
    omittedSummary.push(
      `#   ${path ?? "?"} (${lineCount} lines, ${isGenerated ? "generated" : "too large"})`,
    );
  }
  if (omittedSummary.length === 0) {
    return;
  }

  writeFileSync(
    join(debugDataDir, PR_DIFF_OMITTED_FILE),
    omitted.join("\n") + "\n",
  );
  writeFileSync(
    prDiffPath,
    [
      `${TRIMMED_HEADER_MARKER} (generated, or over ${MAX_KEPT_SECTION_LINES} lines of diff):`,
      ...omittedSummary,
      "",
      ...kept,
    ].join("\n"),
  );
  console.log(
    chalk.green(
      `  Moved ${omittedSummary.length} generated or very large file(s) out of pr-diff.txt`,
    ),
  );
};

/**
 * `pr-diff.txt` as kept by `trimPrDiff`: generated and very large files are
 * left out, only listed in its `#` header before the first file.
 */
export const readKeptPrDiff = (debugDataDir: string): string | null => {
  const prDiffPath = join(debugDataDir, PR_DIFF_FILE);
  return existsSync(prDiffPath) ? readFileSync(prDiffPath, "utf8") : null;
};

/** The whole PR diff, including the files `trimPrDiff` moved out. */
export const readFullPrDiff = (debugDataDir: string): string | null => {
  const prDiffPath = join(debugDataDir, PR_DIFF_FILE);
  if (!existsSync(prDiffPath)) {
    return null;
  }
  const omittedPath = join(debugDataDir, PR_DIFF_OMITTED_FILE);
  const omitted = existsSync(omittedPath)
    ? readFileSync(omittedPath, "utf8")
    : "";
  return `${readFileSync(prDiffPath, "utf8")}\n${omitted}`;
};

const splitIntoFileSections = (diff: string): string[][] => {
  const sections: string[][] = [];
  for (const line of diff.split("\n")) {
    if (line.startsWith("diff --git ") || sections.length === 0) {
      sections.push([line]);
    } else {
      sections[sections.length - 1].push(line);
    }
  }
  if (sections.length > 0) {
    const last = sections[sections.length - 1];
    if (last[last.length - 1] === "") {
      last.pop();
    }
  }
  return sections;
};

const getSectionPath = (section: string[]): string | null => {
  let basePath: string | null = null;
  for (const line of section) {
    if (line.startsWith("+++ ")) {
      return parseDiffPath(line.slice(4), "b/") ?? basePath;
    }
    if (line.startsWith("--- ")) {
      basePath = parseDiffPath(line.slice(4), "a/");
    }
    if (line.startsWith("@@")) {
      break;
    }
  }
  const header = /^diff --git a\/(.+) b\/(.+)$/.exec(section[0] ?? "");
  return header?.[2] ?? basePath;
};
