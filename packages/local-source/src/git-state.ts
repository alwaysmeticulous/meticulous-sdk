import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { gitArgs, gitEnv } from "./run-command";

const execFileAsync = promisify(execFile);

const MAX_COMMIT_SUBJECTS = 50;

/** What a local run is testing: the working tree relative to a base commit. */
export interface LocalGitState {
  /** Absolute path of the repository's top level. */
  repoRoot: string;
  headSha: string;
  /** The merge base of HEAD and the base ref: the commit the change is measured against. */
  baseSha: string;
  /** Null on a detached HEAD. */
  branch: string | null;
  /** Whether the working tree has uncommitted or untracked changes. */
  dirty: boolean;
  /** Subjects of the commits between the base and HEAD, newest first. */
  commitSubjects: string[];
}

/**
 * Resolves the git state a local run reports and diffs against. `baseRef`
 * defaults to the remote's default branch, falling back to `main`.
 */
export const resolveLocalGitState = async ({
  repoDir,
  baseRef,
}: {
  repoDir: string;
  baseRef?: string;
}): Promise<LocalGitState> => {
  const repoRoot = await resolveLocalRepoRoot(repoDir);
  const resolvedBaseRef = baseRef ?? (await defaultBaseRef(repoRoot));
  const [headSha, baseSha, branch, status] = await Promise.all([
    git(repoRoot, ["rev-parse", "HEAD"]),
    git(repoRoot, ["merge-base", "HEAD", resolvedBaseRef]),
    git(repoRoot, ["symbolic-ref", "--quiet", "--short", "HEAD"]).catch(
      () => null,
    ),
    git(repoRoot, ["status", "--porcelain", "--untracked-files=normal"]),
  ]);
  const log = await git(repoRoot, [
    "log",
    "--format=%s",
    `--max-count=${MAX_COMMIT_SUBJECTS}`,
    `${baseSha}..HEAD`,
  ]);
  return {
    repoRoot,
    headSha,
    baseSha,
    branch,
    dirty: status !== "",
    commitSubjects: log === "" ? [] : log.split("\n"),
  };
};

export const resolveLocalRepoRoot = (repoDir: string): Promise<string> =>
  git(repoDir, ["rev-parse", "--show-toplevel"]);

const defaultBaseRef = async (repoRoot: string): Promise<string> => {
  const remoteHead = await git(repoRoot, [
    "symbolic-ref",
    "--quiet",
    "--short",
    "refs/remotes/origin/HEAD",
  ]).catch(() => null);
  return remoteHead ?? "main";
};

const git = async (cwd: string, args: string[]): Promise<string> => {
  const { stdout } = await execFileAsync("git", gitArgs(args), {
    cwd,
    env: gitEnv(),
  });
  return stdout.trim();
};
