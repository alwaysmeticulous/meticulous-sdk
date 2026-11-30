import { readFile } from "node:fs/promises";
import type { RawSearchMatch } from "./ripgrep-search";
import { RipgrepSearchError } from "./ripgrep-search";
import {
  asBadRequest,
  compileSearchPattern,
  isInSearchPaths,
} from "./search-request";

/** Searches `files` under `paths` one by one, for when ripgrep isn't installed. */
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
  const matches: RawSearchMatch[] = [];

  for (const path of files) {
    if (!isInSearchPaths(path, paths)) {
      continue;
    }
    if (Date.now() > deadline) {
      throw asBadRequest(new RipgrepSearchError("timed-out"));
    }
    const lines = (await readFile(absolutePath(path), "utf8")).split("\n");
    for (const [index, rawLine] of lines.entries()) {
      const line = rawLine.replace(/\r$/, "");
      if (pattern.matcher(line).find()) {
        if (matches.length === maxMatches) {
          return { matches, truncated: true };
        }
        matches.push({ path, lineNumber: index + 1, line });
      }
    }
  }
  return { matches, truncated: false };
};
