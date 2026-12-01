import { spawn } from "node:child_process";
import { createReadStream } from "node:fs";
import { gitArgs, gitEnv, MAX_STDERR_BYTES } from "./run-command";

/**
 * Calls `onPiece` with each run of `chunk` up to a "\n" (excluded), saying
 * whether the run ends its line. Returns false as soon as `onPiece` does.
 */
const forEachPiece = (
  chunk: string,
  onPiece: (piece: string, endsLine: boolean) => boolean,
): boolean => {
  let offset = 0;
  for (;;) {
    const newline = chunk.indexOf("\n", offset);
    if (newline === -1) {
      return offset === chunk.length || onPiece(chunk.slice(offset), false);
    }
    if (!onPiece(chunk.slice(offset, newline), true)) {
      return false;
    }
    offset = newline + 1;
  }
};

/**
 * Returns lines [startIndex, endIndex) of a file joined by "\n", reading
 * only until the end line or until the content passes `maxBytes`, so the
 * result is a prefix of the full selection that is still longer than
 * `maxBytes` whenever the full one is. When it reads to the end, it also
 * returns the file's line count, not counting a final newline as starting
 * a line, as repo-server counts them.
 */
export const readLineRange = async (
  path: string,
  startIndex: number,
  endIndex: number,
  maxBytes: number | undefined,
): Promise<{ content: string; lineCount?: number }> => {
  const selected: string[] = [];
  let selectedBytes = 0;
  let line = "";
  let lineBytes = 0;
  let lineIndex = 0;
  let lineIsEmpty = true;
  const bytesWithLine = () =>
    selectedBytes + (selected.length > 0 ? 1 : 0) + lineBytes;
  const endLine = (): boolean => {
    if (lineIndex >= startIndex && lineIndex < endIndex) {
      selectedBytes = bytesWithLine();
      selected.push(line);
    }
    line = "";
    lineBytes = 0;
    lineIndex += 1;
    lineIsEmpty = true;
    return (
      lineIndex < endIndex && (maxBytes == null || selectedBytes <= maxBytes)
    );
  };
  const onPiece = (piece: string, endsLine: boolean): boolean => {
    const inRange = lineIndex >= startIndex && lineIndex < endIndex;
    lineIsEmpty &&= piece === "";
    if (inRange) {
      line += piece;
      lineBytes += Buffer.byteLength(piece);
    }
    if (endsLine) {
      return endLine();
    }
    if (inRange && maxBytes != null && bytesWithLine() > maxBytes) {
      endLine();
      return false;
    }
    return true;
  };

  const stream = createReadStream(path, { encoding: "utf8" });
  let readToEnd = true;
  try {
    for await (const chunk of stream as AsyncIterable<string>) {
      if (!forEachPiece(chunk, onPiece)) {
        readToEnd = false;
        break;
      }
    }
  } finally {
    stream.destroy();
  }
  if (!readToEnd) {
    return { content: selected.join("\n") };
  }
  const lineCount = lineIndex + (lineIsEmpty ? 0 : 1);
  endLine();
  return { content: selected.join("\n"), lineCount };
};

/** Cuts `content` to `maxBytes`, dropping a character the cut splits. */
export const truncateToBytes = (
  content: string,
  maxBytes: number | undefined,
): { content: string; truncated: boolean } => {
  if (maxBytes == null || Buffer.byteLength(content, "utf8") <= maxBytes) {
    return { content, truncated: false };
  }
  return {
    content: Buffer.from(content)
      .subarray(0, maxBytes)
      .toString("utf8")
      .replace(/\uFFFD$/, ""),
    truncated: true,
  };
};

/**
 * Runs a git diff and returns its hunks from the first `@@` line, as
 * repo-server sends them. Once the hunks pass `budgetBytes`, it keeps only
 * the `@@` header lines, joined by "\n" as the CLI connector shortens an
 * oversized diff, so a huge diff is never held whole. `bytes` is what the
 * full hunks used from the budget (0 when shortened).
 */
export const readHunks = async ({
  cwd,
  args,
  allowedExitCodes,
  budgetBytes,
}: {
  cwd: string;
  args: string[];
  allowedExitCodes: number[];
  budgetBytes: number;
}): Promise<{ hunks: string; bytes: number }> => {
  const child = spawn("git", gitArgs(args), {
    cwd,
    env: gitEnv(),
    stdio: ["ignore", "pipe", "pipe"],
  });
  const exited = new Promise<number | null>((resolveExit, rejectExit) => {
    child.once("error", rejectExit);
    child.once("close", resolveExit);
  });
  void exited.catch(() => undefined);
  let stderr = "";
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (chunk: string) => {
    stderr += chunk.slice(0, MAX_STDERR_BYTES - stderr.length);
  });

  let kept: string[] = [];
  let keptBytes = 0;
  let headersOnly = false;
  let seenHunk = false;
  let line = "";
  let lineBytes = 0;
  const shorten = () => {
    headersOnly = true;
    kept = kept.filter((keptLine) => keptLine.startsWith("@@"));
  };
  const keepsWholeLine = () =>
    (seenHunk && !headersOnly) || line.length < 2 || line.startsWith("@@");
  const endLine = (newline: string) => {
    if (!seenHunk && line.startsWith("@@")) {
      seenHunk = true;
    }
    if (seenHunk && !headersOnly) {
      const bytes = lineBytes + newline.length;
      if (keptBytes + bytes <= budgetBytes) {
        kept.push(line + newline);
        keptBytes += bytes;
      } else {
        shorten();
      }
    }
    if (headersOnly && line.startsWith("@@")) {
      kept.push(line + newline);
    }
    line = "";
    lineBytes = 0;
  };
  const onPiece = (piece: string, endsLine: boolean): boolean => {
    if (keepsWholeLine()) {
      line += piece;
      lineBytes += Buffer.byteLength(piece);
      if (seenHunk && !headersOnly && keptBytes + lineBytes > budgetBytes) {
        shorten();
      }
    }
    if (!keepsWholeLine()) {
      line = line.slice(0, 2);
    }
    if (endsLine) {
      endLine("\n");
    }
    return true;
  };

  child.stdout.setEncoding("utf8");
  for await (const chunk of child.stdout as AsyncIterable<string>) {
    forEachPiece(chunk, onPiece);
  }
  if (line !== "") {
    endLine("");
  }
  const exitCode = await exited;
  if (exitCode == null || !allowedExitCodes.includes(exitCode)) {
    throw new Error(
      `git ${args.join(" ")} exited with ${exitCode}: ${stderr.trim()}`,
    );
  }
  return headersOnly
    ? {
        hunks: kept.map((header) => header.replace(/\n$/, "")).join("\n"),
        bytes: 0,
      }
    : { hunks: kept.join(""), bytes: keptBytes };
};
