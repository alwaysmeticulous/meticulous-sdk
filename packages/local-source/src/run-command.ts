import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { AgenticChangedFile } from "./source-backend";

const execFileAsync = promisify(execFile);
export const MAX_COMMAND_BUFFER = 100 * 1024 * 1024;
export const MAX_STDERR_BYTES = 64 * 1024;

/**
 * Settings git reads from the user's config that would change the output we
 * parse or serve, pinned whatever that config says.
 */
const GIT_CONFIG_OVERRIDES = [
  "color.ui=never",
  "color.diff=never",
  "core.quotePath=false",
  "log.showSignature=false",
];
const IGNORED_GIT_ENV = ["GIT_EXTERNAL_DIFF", "GIT_DIFF_OPTS", "GIT_PAGER"];

/** Arguments for `git`, with the config overrides before the subcommand. */
export const gitArgs = (args: string[]): string[] => [
  ...GIT_CONFIG_OVERRIDES.flatMap((setting) => ["-c", setting]),
  ...args,
];

/** The environment for `git`, without variables that change its output. */
export const gitEnv = (): NodeJS.ProcessEnv =>
  Object.fromEntries(
    Object.entries(process.env).filter(
      ([name]) => !IGNORED_GIT_ENV.includes(name),
    ),
  );

/**
 * `git diff` options that make it print git's own patch of the stored bytes:
 * never a textconv filter's output (`sops -d` would send decrypted secrets),
 * an external diff tool's, or colors.
 */
export const RAW_DIFF_OPTIONS = [
  "--no-ext-diff",
  "--no-textconv",
  "--no-color",
];

export const runGit = async (cwd: string, args: string[]): Promise<string> => {
  const { stdout } = await execFileAsync("git", gitArgs(args), {
    cwd,
    env: gitEnv(),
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

/** The untracked paths git would commit: not ignored. */
export const listUntrackedPaths = async (cwd: string): Promise<string[]> =>
  splitNull(
    await runGit(cwd, ["ls-files", "--others", "--exclude-standard", "-z"]),
  );

/** Whether git would commit `path`: tracked, or untracked and not ignored. */
export const isCommittablePath = async (
  cwd: string,
  path: string,
): Promise<boolean> =>
  splitNull(
    await runGit(cwd, [
      "ls-files",
      "--cached",
      "--others",
      "--exclude-standard",
      "-z",
      "--",
      ...exactPathspec(path),
    ]),
  ).includes(path);

export const isTrackedPath = async (
  cwd: string,
  path: string,
): Promise<boolean> =>
  splitNull(
    await runGit(cwd, ["ls-files", "-z", "--", ...exactPathspec(path)]),
  ).includes(path);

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
