import { execSync } from "child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { dirname, join } from "path";
import { afterEach, describe, expect, it } from "vitest";
import { detectInstallOutcome, snapshotRepo } from "../install-outcome";

const dirs: string[] = [];

const git = (dir: string, command: string): void => {
  execSync(`git ${command}`, { cwd: dir, stdio: "ignore" });
};

const write = (dir: string, file: string, content: string): void => {
  mkdirSync(dirname(join(dir, file)), { recursive: true });
  writeFileSync(join(dir, file), content);
};

/** A committed Next.js-shaped repo with a pnpm lockfile. */
const makeRepo = (): string => {
  const dir = mkdtempSync(join(tmpdir(), "onboard-outcome-"));
  dirs.push(dir);
  git(dir, "init -q");
  git(dir, "config user.email test@example.com");
  git(dir, "config user.name Test");
  write(
    dir,
    "package.json",
    JSON.stringify({ dependencies: { next: "16.0.0" } }),
  );
  write(dir, "pnpm-lock.yaml", "lockfileVersion: '9.0'\n");
  write(dir, "app/layout.tsx", "export default () => null;\n");
  git(dir, "add -A");
  git(dir, "commit -q -m init");
  return dir;
};

const IMPORT = 'await import("@alwaysmeticulous/backend-recorder-launcher");\n';

afterEach(() => {
  for (const dir of dirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe("detectInstallOutcome", () => {
  it("reports edits the agent left uncommitted", () => {
    const repo = makeRepo();
    const before = snapshotRepo(repo);
    write(repo, "app/layout.tsx", "export default () => <html />;\n");

    const outcome = detectInstallOutcome({
      projectRoot: repo,
      before,
      backendRecordingEnabled: false,
    });

    expect(outcome.changes).toBe("uncommitted");
  });

  it("makes no claim once the agent has committed", () => {
    const repo = makeRepo();
    const before = snapshotRepo(repo);
    write(repo, "app/layout.tsx", "export default () => <html />;\n");
    git(repo, "commit -q -am install");

    const outcome = detectInstallOutcome({
      projectRoot: repo,
      before,
      backendRecordingEnabled: false,
    });

    expect(outcome.changes).toBe("unknown");
  });

  it("ignores changes that were already there before the agent ran", () => {
    const repo = makeRepo();
    write(repo, ".mcp.json", "{}\n");
    const before = snapshotRepo(repo);

    const outcome = detectInstallOutcome({
      projectRoot: repo,
      before,
      backendRecordingEnabled: false,
    });

    expect(outcome.changes).toBe("unknown");
  });

  it("finds a launcher import whose package was never added, with the repo's package manager", () => {
    const repo = makeRepo();
    const before = snapshotRepo(repo);
    write(repo, "instrumentation.ts", IMPORT);

    const outcome = detectInstallOutcome({
      projectRoot: repo,
      before,
      backendRecordingEnabled: true,
    });

    expect(outcome.missingBackendRecorderDependency).toEqual([
      {
        packageDir: ".",
        installCommand:
          "pnpm add @alwaysmeticulous/backend-recorder-launcher@latest",
      },
    ]);
  });

  it("names the workspace package that imports it in a monorepo", () => {
    const repo = makeRepo();
    write(repo, "apps/web/package.json", JSON.stringify({ name: "web" }));
    const before = snapshotRepo(repo);
    write(repo, "apps/web/instrumentation.ts", IMPORT);

    const outcome = detectInstallOutcome({
      projectRoot: repo,
      before,
      backendRecordingEnabled: true,
    });

    expect(outcome.missingBackendRecorderDependency).toEqual([
      {
        packageDir: "apps/web",
        installCommand:
          "cd apps/web && pnpm add @alwaysmeticulous/backend-recorder-launcher@latest",
      },
    ]);
  });

  it("is satisfied once the package is a dependency", () => {
    const repo = makeRepo();
    const before = snapshotRepo(repo);
    write(repo, "instrumentation.ts", IMPORT);
    write(
      repo,
      "package.json",
      JSON.stringify({
        dependencies: {
          next: "16.0.0",
          "@alwaysmeticulous/backend-recorder-launcher": "^3.0.0",
        },
      }),
    );

    const outcome = detectInstallOutcome({
      projectRoot: repo,
      before,
      backendRecordingEnabled: true,
    });

    expect(outcome.missingBackendRecorderDependency).toEqual([]);
  });

  it("does not count agent skills that quote the package name", () => {
    const repo = makeRepo();
    const before = snapshotRepo(repo);
    write(repo, ".claude/skills/meticulous/example.ts", IMPORT);

    const outcome = detectInstallOutcome({
      projectRoot: repo,
      before,
      backendRecordingEnabled: true,
    });

    expect(outcome.missingBackendRecorderDependency).toEqual([]);
  });

  it("skips the dependency check without the backend recorder", () => {
    const repo = makeRepo();
    const before = snapshotRepo(repo);
    write(repo, "instrumentation.ts", IMPORT);

    const outcome = detectInstallOutcome({
      projectRoot: repo,
      before,
      backendRecordingEnabled: false,
    });

    expect(outcome.missingBackendRecorderDependency).toEqual([]);
  });
});
