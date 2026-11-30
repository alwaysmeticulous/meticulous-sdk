import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import type { RipgrepEvent } from "./search-request";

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
  const child = spawn(command, [...args, "--", ...paths], {
    cwd,
    stdio: ["ignore", "pipe", "ignore"],
  });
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
      const path = event.data.path.text?.replace(/^\.\//, "");
      const text = event.data.lines.text;
      if (path != null && text != null && isServable(path)) {
        if (matches.length === maxMatches) {
          truncated = true;
          break;
        }
        matches.push({
          path,
          lineNumber: event.data.line_number,
          line: text.replace(/\r?\n$/, ""),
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
