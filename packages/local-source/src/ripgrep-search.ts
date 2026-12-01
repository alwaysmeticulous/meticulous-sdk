import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { truncateToBytes } from "./bounded-reads";
import type { RipgrepEvent } from "./search-request";

/**
 * Paths come back as the snapshot names them (`/`-separated, even on
 * Windows), and the developer's own ripgrep config can't change what is
 * searched or how it is printed.
 */
const RIPGREP_FIXED_ARGS = ["--no-config", "--path-separator", "/"];

/** `./src/a.ts` (or `.\src\a.ts` on Windows) is `src/a.ts`. */
export const toRepoPath = (
  path: string,
  platform: NodeJS.Platform = process.platform,
): string =>
  (platform === "win32" ? path.replace(/\\/g, "/") : path).replace(/^\.\//, "");

/** Search results cut longer lines, so one minified line can't fill a response. */
export const MAX_SEARCH_LINE_BYTES = 2048;
export const LINE_TRUNCATED_MARKER = " […line truncated]";

export const truncateLine = (line: string): string => {
  if (line.length <= MAX_SEARCH_LINE_BYTES / 3) {
    return line;
  }
  // Each UTF-16 unit takes at least one byte, so the cut is within this prefix.
  const { content, truncated } = truncateToBytes(
    line.slice(0, MAX_SEARCH_LINE_BYTES + 1),
    MAX_SEARCH_LINE_BYTES,
  );
  return truncated ? `${content}${LINE_TRUNCATED_MARKER}` : content;
};

export interface RawSearchMatch {
  path: string;
  lineNumber: number;
  line: string;
}

/** Why ripgrep could not finish; the message never carries ripgrep's own output. */
export class RipgrepSearchError extends Error {
  override name = "RipgrepSearchError";

  constructor(readonly reason: "timed-out" | "failed") {
    super(
      reason === "timed-out"
        ? "The search took too long; narrow the pattern or the paths"
        : "The search failed",
    );
  }
}

/**
 * Runs ripgrep over `paths` and keeps the matches `isServable` accepts, up to
 * `maxMatches` of them. It stops early, as truncated, once `maxScannedMatches`
 * matches have been seen whether served or not, and kills ripgrep after
 * `timeoutMs`. Rejects with the spawn error when ripgrep isn't installed.
 */
export const searchWithRipgrep = async ({
  command,
  cwd,
  args,
  paths,
  isServable,
  maxMatches,
  maxScannedMatches,
  timeoutMs,
}: {
  command: string;
  cwd: string;
  args: string[];
  paths: string[];
  isServable: (path: string) => boolean;
  maxMatches: number;
  maxScannedMatches: number;
  timeoutMs: number;
}): Promise<{ matches: RawSearchMatch[]; truncated: boolean }> => {
  const child = spawn(
    command,
    [...RIPGREP_FIXED_ARGS, ...args, "--", ...paths],
    {
      cwd,
      stdio: ["ignore", "pipe", "ignore"],
    },
  );
  const exit = new Promise<number | null>((resolveExit, reject) => {
    child.once("error", reject);
    child.once("close", resolveExit);
  });
  void exit.catch(() => undefined);
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    child.kill("SIGKILL");
  }, timeoutMs);
  const output = createInterface({ input: child.stdout, crlfDelay: Infinity });
  const matches: RawSearchMatch[] = [];
  let scanned = 0;
  let truncated = false;

  try {
    for await (const line of output) {
      const event = JSON.parse(line) as RipgrepEvent;
      if (event.type !== "match") {
        continue;
      }
      scanned++;
      const rawPath = event.data.path.text;
      const path = rawPath == null ? undefined : toRepoPath(rawPath);
      const text = event.data.lines.text;
      if (path != null && text != null && isServable(path)) {
        if (matches.length === maxMatches) {
          truncated = true;
          break;
        }
        matches.push({
          path,
          lineNumber: event.data.line_number,
          line: truncateLine(text.replace(/\r?\n$/, "")),
        });
      }
      if (scanned >= maxScannedMatches) {
        truncated = true;
        break;
      }
    }
    if (truncated) {
      child.kill("SIGKILL");
    }
    const exitCode = await exit;
    if (timedOut) {
      throw new RipgrepSearchError("timed-out");
    }
    if (!truncated && exitCode !== 0 && exitCode !== 1) {
      throw new RipgrepSearchError("failed");
    }
    return { matches, truncated };
  } catch (error) {
    child.kill("SIGKILL");
    await exit.catch(() => undefined);
    throw error;
  } finally {
    clearTimeout(timer);
  }
};
