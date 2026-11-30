import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { AgenticChangedFile } from "./source-backend";

const execFileAsync = promisify(execFile);
const MAX_COMMAND_BUFFER = 100 * 1024 * 1024;
export const MAX_STDERR_BYTES = 64 * 1024;

export const runGit = async (cwd: string, args: string[]): Promise<string> => {
  const { stdout } = await execFileAsync("git", args, {
    cwd,
    encoding: "utf8",
    maxBuffer: MAX_COMMAND_BUFFER,
  });
  return stdout;
};

/**
 * Git pathspecs matching exactly `path`: not as a glob (`src/[id].ts`), and
 * not the files under a directory of that name.
 */
export const exactPathspec = (path: string): string[] => [
  `:(literal)${path}`,
  `:(exclude,literal)${path}/`,
];

/** The paths git would commit, sorted: tracked or not ignored, and not deleted. */
export const listCommittablePaths = async (cwd: string): Promise<string[]> => {
  const [paths, deleted] = await Promise.all([
    runGit(cwd, [
      "ls-files",
      "--cached",
      "--others",
      "--exclude-standard",
      "-z",
    ]),
    runGit(cwd, ["ls-files", "--deleted", "-z"]),
  ]);
  const deletedPaths = new Set(splitNull(deleted));
  return splitNull(paths)
    .filter((path) => !deletedPaths.has(path))
    .sort((a, b) => a.localeCompare(b));
};

export const splitNull = (value: string): string[] =>
  value.split("\0").filter((entry) => entry !== "");

export const parseNameStatus = (output: string): AgenticChangedFile[] => {
  const fields = splitNull(output);
  const files: AgenticChangedFile[] = [];
  for (let index = 0; index < fields.length; index += 2) {
    const status = fields[index];
    const filename = fields[index + 1];
    if (status == null || filename == null) {
      continue;
    }
    files.push({
      filename,
      status:
        status === "A" ? "added" : status === "D" ? "removed" : "modified",
    });
  }
  return files;
};

export const isNotFound = (error: unknown): boolean =>
  asRecord(error)?.["code"] === "ENOENT";

const asRecord = (value: unknown): Record<string, unknown> | null =>
  typeof value === "object" && value != null
    ? (value as Record<string, unknown>)
    : null;
