import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { gitArgs, gitEnv, MAX_COMMAND_BUFFER } from "./run-command";
import { isSecretPath } from "./secret-paths";

const execFileAsync = promisify(execFile);

/** `filter` values whose checkout holds what git stores, or an LFS object it points to. */
const UNFILTERED_VALUES = new Set(["unspecified", "unset", "lfs"]);

/**
 * `paths` without secrets by name ({@link isSecretPath}) and without files
 * whose checkout a filter driver such as git-crypt decrypts.
 */
export const withoutUnservablePaths = (
  cwd: string,
  paths: string[],
): Promise<string[]> =>
  withoutContentFilteredPaths(
    cwd,
    paths.filter((path) => !isSecretPath(path)),
  );

/**
 * `paths` without those whose `filter` attribute names a clean/smudge driver
 * other than Git LFS. The working tree holds such a file's smudged bytes,
 * which can differ from the ones git stores: git-crypt and transcrypt keep the
 * repository encrypted but the checkout decrypted, so serving the checkout
 * would send the plaintext. A path git doesn't report on is left out too.
 */
const withoutContentFilteredPaths = async (
  cwd: string,
  paths: string[],
): Promise<string[]> => {
  if (paths.length === 0) {
    return paths;
  }
  const run = execFileAsync(
    "git",
    gitArgs(["check-attr", "-z", "--stdin", "filter"]),
    { cwd, env: gitEnv(), encoding: "utf8", maxBuffer: MAX_COMMAND_BUFFER },
  );
  // git exiting early closes stdin; the exit code reports that, not EPIPE.
  run.child.stdin?.on("error", () => undefined);
  run.child.stdin?.end(paths.map((path) => `${path}\0`).join(""));
  // Not `splitNull`: `filter=` reports an empty value, which must keep its place.
  const fields = (await run).stdout.split("\0");
  const unfiltered = new Set<string>();
  for (let index = 0; index + 2 < fields.length; index += 3) {
    const path = fields[index];
    const value = fields[index + 2];
    if (path != null && value != null && UNFILTERED_VALUES.has(value)) {
      unfiltered.add(path);
    }
  }
  return paths.filter((path) => unfiltered.has(path));
};
