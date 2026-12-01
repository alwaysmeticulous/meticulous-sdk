import { open } from "node:fs/promises";
import type { RawSearchMatch } from "./ripgrep-search";
import { RipgrepSearchError, truncateLine } from "./ripgrep-search";
import { isNotFound } from "./run-command";
import {
  asBadRequest,
  compileSearchPattern,
  isInSearchPaths,
} from "./search-request";

/** Larger files are skipped: ripgrep is needed to search them. */
export const MAX_FALLBACK_SEARCH_FILE_BYTES = 2 * 1024 * 1024;
/** As ripgrep does, a NUL byte this early marks a file as binary. */
const BINARY_SNIFF_BYTES = 8 * 1024;
const LINES_PER_DEADLINE_CHECK = 256;

/**
 * Searches `files` under `paths` one by one, for when ripgrep isn't
 * installed, skipping binary files and those over
 * {@link MAX_FALLBACK_SEARCH_FILE_BYTES}.
 */
export const searchWithoutRipgrep = async ({
  pattern: source,
  caseInsensitive,
  files,
  paths,
  absolutePath,
  maxMatches,
  timeoutMs,
}: {
  pattern: string;
  caseInsensitive: boolean | undefined;
  files: Iterable<string>;
  paths: string[];
  absolutePath: (path: string) => string;
  maxMatches: number;
  timeoutMs: number;
}): Promise<{ matches: RawSearchMatch[]; truncated: boolean }> => {
  const pattern = compileSearchPattern(source, caseInsensitive);
  const deadline = Date.now() + timeoutMs;
  const checkDeadline = () => {
    if (Date.now() > deadline) {
      throw asBadRequest(new RipgrepSearchError("timed-out"));
    }
  };
  const matches: RawSearchMatch[] = [];

  for (const path of files) {
    if (!isInSearchPaths(path, paths)) {
      continue;
    }
    checkDeadline();
    const content = await readSearchableFile(absolutePath(path));
    if (content == null) {
      continue;
    }
    const lines = content.split("\n");
    for (const [index, rawLine] of lines.entries()) {
      if (index > 0 && index % LINES_PER_DEADLINE_CHECK === 0) {
        checkDeadline();
      }
      const line = rawLine.replace(/\r$/, "");
      if (pattern.matcher(line).find()) {
        if (matches.length === maxMatches) {
          return { matches, truncated: true };
        }
        matches.push({ path, lineNumber: index + 1, line: truncateLine(line) });
      }
    }
  }
  return { matches, truncated: false };
};

const readSearchableFile = async (path: string): Promise<string | null> => {
  let handle;
  try {
    handle = await open(path, "r");
  } catch (error) {
    if (isNotFound(error)) {
      return null;
    }
    throw error;
  }
  try {
    const stats = await handle.stat();
    if (!stats.isFile() || stats.size > MAX_FALLBACK_SEARCH_FILE_BYTES) {
      return null;
    }
    const buffer = await handle.readFile();
    if (
      buffer.length > MAX_FALLBACK_SEARCH_FILE_BYTES ||
      buffer.subarray(0, BINARY_SNIFF_BYTES).includes(0)
    ) {
      return null;
    }
    return buffer.toString("utf8");
  } finally {
    await handle.close();
  }
};
