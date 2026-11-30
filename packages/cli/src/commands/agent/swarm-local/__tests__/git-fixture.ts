import { execFile } from "node:child_process";
import { mkdtemp, mkdir, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export const git = async (cwd: string, args: string[]): Promise<string> => {
  const { stdout } = await execFileAsync("git", args, { cwd });
  return stdout.trim();
};

/**
 * A repository with a `main` base commit and a `feature` branch that adds
 * `src/feature.ts`, plus an uncommitted edit and an ignored secret.
 */
export const createGitFixture = async (): Promise<{
  rootDir: string;
  baseSha: string;
  cleanup: () => Promise<void>;
}> => {
  const rootDir = await realpath(
    await mkdtemp(join(tmpdir(), "swarm-local-git-")),
  );
  await git(rootDir, ["init", "--initial-branch=main"]);
  await git(rootDir, ["config", "user.email", "test@example.com"]);
  await git(rootDir, ["config", "user.name", "Test"]);
  await git(rootDir, ["config", "commit.gpgsign", "false"]);
  await mkdir(join(rootDir, "src"));
  await writeFile(join(rootDir, ".gitignore"), ".env\n");
  await writeFile(join(rootDir, "src/app.ts"), "export const app = 1;\n");
  await git(rootDir, ["add", "."]);
  await git(rootDir, ["commit", "-m", "base"]);
  const baseSha = await git(rootDir, ["rev-parse", "HEAD"]);

  await git(rootDir, ["checkout", "-b", "feature"]);
  await writeFile(
    join(rootDir, "src/feature.ts"),
    "export const feature = 'needle';\n",
  );
  await git(rootDir, ["add", "."]);
  await git(rootDir, ["commit", "-m", "Add the feature"]);
  await writeFile(join(rootDir, "src/app.ts"), "export const app = 2;\n");
  await writeFile(join(rootDir, ".env"), "SECRET=hunter2\n");

  return {
    rootDir,
    baseSha,
    cleanup: () => rm(rootDir, { recursive: true, force: true }),
  };
};
