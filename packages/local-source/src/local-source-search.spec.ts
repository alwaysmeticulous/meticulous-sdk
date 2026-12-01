import { execFile } from "node:child_process";
import {
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  MAX_FALLBACK_SEARCH_FILE_BYTES,
  searchWithoutRipgrep,
} from "./fallback-search";
import { LocalSourceBackend } from "./local-source-backend";
import {
  LINE_TRUNCATED_MARKER,
  MAX_SEARCH_LINE_BYTES,
  toRepoPath,
  truncateLine,
} from "./ripgrep-search";
import type * as runCommand from "./run-command";
import { runGit } from "./run-command";

vi.mock("./run-command", async (importOriginal) => {
  const actual = await importOriginal<typeof runCommand>();
  return { ...actual, runGit: vi.fn(actual.runGit) };
});

const execFileAsync = promisify(execFile);

describe("LocalSourceBackend.searchCode", () => {
  let rootDir: string;
  let outsideDir: string;
  let backend: LocalSourceBackend;

  beforeEach(async () => {
    rootDir = await mkdtemp(join(tmpdir(), "local-source-search-"));
    outsideDir = await mkdtemp(join(tmpdir(), "local-source-outside-"));
    await git(rootDir, ["init"]);
    await mkdir(join(rootDir, "src/lib"), { recursive: true });
    await writeFile(join(rootDir, "src/app.ts"), "const a = 1;\nneedle();\n");
    await writeFile(
      join(rootDir, "src/lib/util.ts"),
      "export const needle = 2;\n",
    );
    await writeFile(join(rootDir, ".gitignore"), "ignored.txt\nvendor/\n");
    await writeFile(join(rootDir, "ignored.txt"), "SECRET=hunter2\n");
    await writeFile(join(outsideDir, "secret.txt"), "SECRET=outside\n");
    await symlink(outsideDir, join(rootDir, "linked"));
    await git(rootDir, ["add", "-A"]);
    backend = new LocalSourceBackend(rootDir);
    vi.mocked(runGit).mockClear();
  });

  afterEach(async () => {
    await rm(rootDir, { recursive: true, force: true });
    await rm(outsideDir, { recursive: true, force: true });
  });

  it("answers a search of an ignored file like one that doesn't match, without asking git per match", async () => {
    await backend.searchCode({ pattern: "warm-up" });
    vi.mocked(runGit).mockClear();
    const paths = Array<string>(256).fill("ignored.txt");

    const timed = async (pattern: string) => {
      const startedAt = performance.now();
      const result = await backend.searchCode({ pattern, paths });
      return { result, ms: performance.now() - startedAt };
    };
    const matching = await timed("SECRET=h");
    const missing = await timed("SECRET=q");

    expect(matching.result).toEqual({ matches: [], truncated: false });
    expect(missing.result).toEqual(matching.result);
    expect(runGit).not.toHaveBeenCalled();
    expect(matching.ms).toBeLessThan(missing.ms + 50);
  });

  it("refuses .git, a symlinked directory, and paths reached through one", async () => {
    await writeFile(join(rootDir, ".git/config"), "token = ghp_secret\n", {
      flag: "a",
    });
    for (const paths of [
      [".git/config"],
      [".git"],
      ["linked"],
      ["linked/secret.txt"],
      ["src/../linked"],
    ]) {
      await expect(
        backend.searchCode({ pattern: "ghp_secret|SECRET", paths }),
      ).resolves.toEqual({ matches: [], truncated: false });
    }
  });

  it("passes each path to ripgrep once, and only servable ones", async () => {
    const argsFile = join(rootDir, "args.txt");
    const recorder = await fakeRipgrep(
      `printf '%s\\n' "$@" > ${argsFile}\nexit 1`,
    );
    backend = new LocalSourceBackend(rootDir, "HEAD", recorder);

    await backend.searchCode({
      pattern: "needle",
      paths: [
        "./src/",
        "src",
        "src/app.ts",
        "src/lib",
        "ignored.txt",
        "linked",
      ],
    });

    const args = (await readFile(argsFile, "utf8")).trim().split("\n");
    expect(args.slice(args.indexOf("--") + 1)).toEqual(["src"]);
  });

  it("fixes ripgrep's path separator and ignores the developer's ripgrep config", async () => {
    const argsFile = join(rootDir, "args.txt");
    const recorder = await fakeRipgrep(
      `printf '%s\\n' "$@" > ${argsFile}\nexit 1`,
    );
    backend = new LocalSourceBackend(rootDir, "HEAD", recorder);

    await backend.searchCode({ pattern: "needle" });

    const args = (await readFile(argsFile, "utf8")).trim().split("\n");
    expect(args).toContain("--no-config");
    expect(args[args.indexOf("--path-separator") + 1]).toBe("/");
  });

  it("names a match by its repository path, whatever separator ripgrep prints", () => {
    expect(toRepoPath(".\\src\\lib\\util.ts", "win32")).toBe("src/lib/util.ts");
    expect(toRepoPath("./src/lib/util.ts", "linux")).toBe("src/lib/util.ts");
    expect(toRepoPath("src/a\\b.ts", "linux")).toBe("src/a\\b.ts");
  });

  it("cuts long matched and context lines", async () => {
    const long = `needle ${"x".repeat(MAX_SEARCH_LINE_BYTES * 4)}`;
    await writeFile(
      join(rootDir, "src/bundle.js"),
      [long, "next", long, ...Array<string>(50).fill(long)].join("\n"),
    );
    await git(rootDir, ["add", "src/bundle.js"]);

    const result = await backend.searchCode({
      pattern: "^needle",
      paths: ["src/bundle.js"],
      contextLines: 1,
      maxMatches: 1,
    });

    expect(result.matches).toHaveLength(1);
    const [match] = result.matches;
    expect(match?.line.endsWith(LINE_TRUNCATED_MARKER)).toBe(true);
    expect(Buffer.byteLength(match?.line ?? "")).toBeLessThanOrEqual(
      MAX_SEARCH_LINE_BYTES + Buffer.byteLength(LINE_TRUNCATED_MARKER),
    );
    expect(match?.before).toEqual([]);
    expect(match?.after).toEqual(["next"]);

    const withoutContext = await backend.searchCode({
      pattern: "^next",
      paths: ["src/bundle.js"],
    });
    expect(withoutContext.matches).toEqual([
      {
        path: "src/bundle.js",
        lineNumber: 2,
        line: "next",
        before: [],
        after: [],
      },
    ]);
  });

  describe("without ripgrep", () => {
    beforeEach(() => {
      backend = new LocalSourceBackend(rootDir, "HEAD", "missing-ripgrep");
    });

    it("skips binary files and files too large to search, and cuts long lines", async () => {
      await writeFile(
        join(rootDir, "src/binary.bin"),
        Buffer.concat([Buffer.from("needle\n"), Buffer.from([0, 1, 2])]),
      );
      await writeFile(
        join(rootDir, "src/huge.ts"),
        `needle\n${"y".repeat(MAX_FALLBACK_SEARCH_FILE_BYTES)}\n`,
      );
      await writeFile(
        join(rootDir, "src/long.ts"),
        `needle${"z".repeat(MAX_SEARCH_LINE_BYTES * 2)}\n`,
      );
      await git(rootDir, ["add", "-A"]);

      const result = await backend.searchCode({ pattern: "needle" });

      expect(result.matches.map(({ path }) => path).sort()).toEqual([
        "src/app.ts",
        "src/lib/util.ts",
        "src/long.ts",
      ]);
      const longMatch = result.matches.find(
        ({ path }) => path === "src/long.ts",
      );
      expect(longMatch?.line.endsWith(LINE_TRUNCATED_MARKER)).toBe(true);
    });

    it("checks the timeout within a file, not only between files", async () => {
      await writeFile(
        join(rootDir, "src/many-lines.ts"),
        "line\n".repeat(10_000),
      );
      let now = 0;
      vi.spyOn(Date, "now").mockImplementation(() => now++);
      await expect(
        searchWithoutRipgrep({
          pattern: "never-matches",
          caseInsensitive: false,
          files: ["src/many-lines.ts"],
          paths: ["."],
          absolutePath: () => join(rootDir, "src/many-lines.ts"),
          maxMatches: 10,
          timeoutMs: 3,
        }),
      ).rejects.toThrow(
        "The search took too long; narrow the pattern or the paths",
      );
      vi.mocked(Date.now).mockRestore();
    });
  });

  it("never reports ripgrep's output when it fails", async () => {
    const failing = await fakeRipgrep(
      "echo 'rg: /Users/someone/.aws/credentials: No such file' >&2\nexit 2",
    );
    backend = new LocalSourceBackend(rootDir, "HEAD", failing);

    const error = await backend
      .searchCode({ pattern: "needle", paths: ["src"] })
      .catch((caught: unknown) => caught);

    expect(error).toMatchObject({
      message: "The search failed",
      response: { status: 400, data: { message: "The search failed" } },
    });
  });

  it("stops ripgrep after the timeout", async () => {
    const pidFile = join(rootDir, "pid.txt");
    const slow = await fakeRipgrep(`echo $$ > ${pidFile}\nexec sleep 30`);
    backend = new LocalSourceBackend(rootDir, "HEAD", slow, {
      timeoutMs: 1_000,
    });

    const startedAt = Date.now();
    await expect(
      backend.searchCode({ pattern: "needle" }),
    ).rejects.toMatchObject({
      message: "The search took too long; narrow the pattern or the paths",
      response: { status: 400 },
    });
    expect(Date.now() - startedAt).toBeLessThan(5_000);
    const pid = Number((await readFile(pidFile, "utf8")).trim());
    expect(() => process.kill(pid, 0)).toThrow();
  });

  it("stops after too many matches, served or not", async () => {
    await mkdir(join(rootDir, "vendor"));
    await writeFile(join(rootDir, "vendor/kept.ts"), "needle\n");
    await git(rootDir, ["add", "-f", "vendor/kept.ts"]);
    for (let index = 0; index < 20; index++) {
      await writeFile(join(rootDir, `vendor/hidden-${index}.ts`), "needle\n");
    }
    backend = new LocalSourceBackend(rootDir, "HEAD", "rg", {
      maxScannedMatches: 5,
    });

    const result = await backend.searchCode({
      pattern: "needle",
      paths: ["vendor"],
    });

    expect(result.truncated).toBe(true);
    expect(result.matches.every(({ path }) => path === "vendor/kept.ts")).toBe(
      true,
    );
  });

  const fakeRipgrep = async (body: string): Promise<string> => {
    const path = join(outsideDir, `fake-rg-${Math.random()}.sh`);
    await writeFile(path, `#!/bin/sh\n${body}\n`);
    await chmod(path, 0o755);
    return path;
  };
});

describe("truncateLine", () => {
  it("keeps a line that fits whole", () => {
    const fits = "x".repeat(MAX_SEARCH_LINE_BYTES);
    expect(truncateLine(fits)).toBe(fits);
    expect(truncateLine(`${fits}y`)).toBe(`${fits}${LINE_TRUNCATED_MARKER}`);
    expect(
      Buffer.byteLength(truncateLine("é".repeat(MAX_SEARCH_LINE_BYTES))),
    ).toBe(MAX_SEARCH_LINE_BYTES + Buffer.byteLength(LINE_TRUNCATED_MARKER));
  });
});

const git = async (cwd: string, args: string[]): Promise<void> => {
  await execFileAsync("git", args, { cwd });
};
