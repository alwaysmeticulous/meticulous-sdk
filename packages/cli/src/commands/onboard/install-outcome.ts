import { execFileSync } from "child_process";
import { existsSync, readFileSync } from "fs";
import { dirname, join, relative, resolve, sep } from "path";

export const BACKEND_RECORDER_PACKAGE =
  "@alwaysmeticulous/backend-recorder-launcher";

/** The repo as it stood just before the install agent launched. */
export interface RepoSnapshot {
  head: string | null;
  status: string | null;
}

/**
 * What the install agent left behind, so the next steps describe it rather
 * than assume a committed branch: a headless run cannot run git or the
 * package manager, so it may leave edits uncommitted and an import whose
 * package was never added.
 */
export interface InstallOutcome {
  /**
   * `"uncommitted"`: HEAD did not move but the working tree changed.
   * `"unknown"`: anything else (it committed, made no change, or git failed).
   */
  changes: "uncommitted" | "unknown";
  /**
   * Packages whose source imports the backend recorder launcher without
   * listing it as a dependency, with the command that adds it.
   */
  missingBackendRecorderDependency: Array<{
    packageDir: string;
    installCommand: string;
  }>;
}

export const snapshotRepo = (projectRoot: string): RepoSnapshot => ({
  head: git(projectRoot, ["rev-parse", "HEAD"]),
  status: git(projectRoot, ["status", "--porcelain"]),
});

export const detectInstallOutcome = (options: {
  projectRoot: string;
  before: RepoSnapshot;
  backendRecordingEnabled: boolean;
}): InstallOutcome => {
  const { projectRoot, before } = options;
  const after = snapshotRepo(projectRoot);
  const uncommitted =
    before.head !== null &&
    after.head === before.head &&
    before.status !== null &&
    after.status !== null &&
    after.status !== before.status;

  return {
    changes: uncommitted ? "uncommitted" : "unknown",
    missingBackendRecorderDependency: options.backendRecordingEnabled
      ? findMissingBackendRecorderDependency(projectRoot)
      : [],
  };
};

/**
 * Source files (tracked or new, never ignored) that name the launcher, grouped
 * by their nearest package.json, keeping the packages that do not list it.
 */
const findMissingBackendRecorderDependency = (
  projectRoot: string,
): InstallOutcome["missingBackendRecorderDependency"] => {
  const files = git(projectRoot, [
    "grep",
    "--untracked",
    "-l",
    "-F",
    BACKEND_RECORDER_PACKAGE,
    "--",
    ...SOURCE_GLOBS,
    // Agent skills and docs the integration setup copies in quote the
    // package; they are not app code.
    ":!.claude/**",
    ":!.agents/**",
    ":!.cursor/**",
    ":!.codex/**",
  ]);
  if (!files) {
    return [];
  }

  const root = resolve(projectRoot);
  const packageDirs = new Set<string>();
  for (const file of files.split("\n").filter(Boolean)) {
    const packageDir = nearestPackageDir(root, dirname(join(root, file)));
    if (packageDir && !listsDependency(packageDir)) {
      packageDirs.add(packageDir);
    }
  }

  return [...packageDirs].sort().map((packageDir) => ({
    packageDir: relative(root, packageDir) || ".",
    installCommand: installCommandFor(root, packageDir),
  }));
};

const SOURCE_GLOBS = [
  "*.ts",
  "*.tsx",
  "*.mts",
  "*.cts",
  "*.js",
  "*.jsx",
  "*.mjs",
  "*.cjs",
];

const DEPENDENCY_FIELDS = [
  "dependencies",
  "devDependencies",
  "optionalDependencies",
] as const;

const nearestPackageDir = (root: string, start: string): string | null => {
  let dir = start;
  while (dir === root || dir.startsWith(root + sep)) {
    if (existsSync(join(dir, "package.json"))) {
      return dir;
    }
    if (dir === root) {
      return null;
    }
    dir = dirname(dir);
  }
  return null;
};

const listsDependency = (packageDir: string): boolean => {
  try {
    const manifest = JSON.parse(
      readFileSync(join(packageDir, "package.json"), "utf8"),
    ) as Record<string, unknown>;
    return DEPENDENCY_FIELDS.some((field) => {
      const deps = manifest[field];
      return (
        typeof deps === "object" &&
        deps !== null &&
        BACKEND_RECORDER_PACKAGE in deps
      );
    });
  } catch {
    // An unreadable manifest is not ours to report on.
    return true;
  }
};

/** Lockfiles in the order a package directory's own one wins over the repo's. */
const LOCKFILE_COMMANDS: Array<[lockfile: string, command: string]> = [
  ["pnpm-lock.yaml", "pnpm add"],
  ["yarn.lock", "yarn add"],
  ["bun.lock", "bun add"],
  ["bun.lockb", "bun add"],
  ["package-lock.json", "npm install"],
];

const installCommandFor = (root: string, packageDir: string): string => {
  const add = packageManagerAdd(root, packageDir);
  const where = relative(root, packageDir);
  const install = `${add} ${BACKEND_RECORDER_PACKAGE}@latest`;
  return where ? `cd ${where} && ${install}` : install;
};

const packageManagerAdd = (root: string, packageDir: string): string => {
  let dir = packageDir;
  for (;;) {
    for (const [lockfile, command] of LOCKFILE_COMMANDS) {
      if (existsSync(join(dir, lockfile))) {
        return command;
      }
    }
    if (dir === root) {
      return "npm install";
    }
    dir = dirname(dir);
  }
};

const git = (projectRoot: string, args: string[]): string | null => {
  try {
    return execFileSync("git", args, {
      cwd: projectRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    // git grep exits 1 when nothing matches; every other failure is also
    // "nothing we can say".
    return null;
  }
};
