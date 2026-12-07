import { execFile } from "node:child_process";
import { mkdtemp, mkdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LocalSourceBackend } from "./local-source-backend";

const execFileAsync = promisify(execFile);

describe("LocalSourceBackend", () => {
  let rootDir: string;
  let backend: LocalSourceBackend;

  beforeEach(async () => {
    rootDir = await mkdtemp(join(tmpdir(), "local-source-backend-"));
    await git(rootDir, ["init"]);
    await git(rootDir, ["config", "user.email", "test@example.com"]);
    await git(rootDir, ["config", "user.name", "Test"]);
    await mkdir(join(rootDir, "src"));
    await writeFile(join(rootDir, "src/base.ts"), "export const base = 1;\n");
    await writeFile(join(rootDir, "README.md"), "original\n");
    await git(rootDir, ["add", "."]);
    await git(rootDir, ["commit", "-m", "base"]);
    await git(rootDir, ["tag", "base"]);

    await writeFile(
      join(rootDir, "src/committed.ts"),
      "export const committed = true;\n",
    );
    await git(rootDir, ["add", "."]);
    await git(rootDir, ["commit", "-m", "head"]);
    await writeFile(join(rootDir, "src/base.ts"), "export const base = 2;\n");
    await writeFile(
      join(rootDir, "src/untracked.ts"),
      "export const needle = true;\n",
    );
    backend = new LocalSourceBackend(rootDir, "base");
  });

  afterEach(async () => {
    await rm(rootDir, { recursive: true, force: true });
  });

  it("combines committed, dirty tracked, and untracked changes", async () => {
    await expect(backend.changedFiles()).resolves.toEqual({
      files: [
        { filename: "src/base.ts", status: "modified" },
        { filename: "src/committed.ts", status: "added" },
        { filename: "src/untracked.ts", status: "added" },
      ],
    });

    const changes = await backend.fileChanges();
    expect(changes.kind).toBe("loaded");
    if (changes.kind === "loaded") {
      expect(changes.byPath.get("src/base.ts")).toContain(
        "-export const base = 1;",
      );
      expect(changes.byPath.get("src/committed.ts")).toContain(
        "+export const committed = true;",
      );
      expect(changes.byPath.get("src/untracked.ts")).toContain(
        "+export const needle = true;",
      );
      for (const diff of changes.byPath.values()) {
        expect(diff.startsWith("@@")).toBe(true);
      }
    }
  });

  it("shares the diff across a burst of calls, then reads it again", async () => {
    const startedAt = Date.now();
    const now = vi.spyOn(Date, "now").mockReturnValue(startedAt);
    try {
      const first = await backend.fileChanges();
      await writeFile(join(rootDir, "README.md"), "edited\n");
      await expect(backend.fileChanges()).resolves.toBe(first);

      now.mockReturnValue(startedAt + 60_000);
      const later = await backend.fileChanges();
      expect(
        later.kind === "loaded" && later.byPath.get("README.md"),
      ).toContain("+edited");
    } finally {
      now.mockRestore();
    }
  });

  it("reads, searches, lists directories, and lists source files", async () => {
    await expect(
      backend.readFile({ path: "src/untracked.ts", startLine: 1, endLine: 1 }),
    ).resolves.toMatchObject({
      kind: "found",
      content: "export const needle = true;",
    });

    await expect(
      backend.searchCode({ pattern: "needle", contextLines: 1 }),
    ).resolves.toMatchObject({
      matches: [
        {
          path: "src/untracked.ts",
          lineNumber: 1,
          line: "export const needle = true;",
        },
      ],
      truncated: false,
    });
    await expect(backend.listDir({ path: "src" })).resolves.toMatchObject({
      entries: [
        { path: "src/base.ts", type: "blob" },
        { path: "src/committed.ts", type: "blob" },
        { path: "src/untracked.ts", type: "blob" },
      ],
      truncated: false,
    });
    await expect(backend.listSourceFiles()).resolves.toEqual({
      paths: [
        "README.md",
        "src/base.ts",
        "src/committed.ts",
        "src/untracked.ts",
      ],
      truncated: false,
    });
  });

  it("searches source files when ripgrep is not installed", async () => {
    backend = new LocalSourceBackend(rootDir, "base", "missing-ripgrep");

    await expect(
      backend.searchCode({
        pattern: "NEEDLE",
        caseInsensitive: true,
        contextLines: 1,
      }),
    ).resolves.toMatchObject({
      matches: [
        {
          path: "src/untracked.ts",
          lineNumber: 1,
          line: "export const needle = true;",
        },
      ],
      truncated: false,
    });
  });

  it("matches a catastrophic pattern in linear time when ripgrep is not installed", async () => {
    await writeFile(join(rootDir, "src/slow.ts"), `${"a".repeat(30)}!\n`);
    backend = new LocalSourceBackend(rootDir, "base", "missing-ripgrep");

    const startedAt = Date.now();
    const result = await backend.searchCode({ pattern: "^(a+)+$" });

    expect(result).toEqual({ matches: [], truncated: false });
    expect(Date.now() - startedAt).toBeLessThan(1_000);
  });

  it("rejects an invalid pattern as a bad request with JavaScript's error when ripgrep is not installed", async () => {
    backend = new LocalSourceBackend(rootDir, "base", "missing-ripgrep");
    const { message } = javaScriptRegExpError("(") as Error;

    await expect(backend.searchCode({ pattern: "(" })).rejects.toMatchObject({
      message,
      response: { status: 400, data: { message } },
    });
  });

  it("rejects a pattern RE2 can't run, as ripgrep does, when ripgrep is not installed", async () => {
    backend = new LocalSourceBackend(rootDir, "base", "missing-ripgrep");

    await expect(
      backend.searchCode({ pattern: "needle(?=;)" }),
    ).rejects.toMatchObject({ response: { status: 400 } });
  });

  it("treats a leading dash as pattern text and stops after the result limit", async () => {
    await writeFile(join(rootDir, "src/flag-a.ts"), "// --strict\n");
    await writeFile(join(rootDir, "src/flag-b.ts"), "// --strict\n");

    const result = await backend.searchCode({
      pattern: "--strict",
      maxMatches: 1,
    });

    expect(result.matches).toHaveLength(1);
    expect(result.matches[0]).toMatchObject({ line: "// --strict" });
    expect(result.truncated).toBe(true);
  });

  it("never serves ignored files, even when asked for them by name", async () => {
    await writeFile(join(rootDir, ".gitignore"), ".env.local\n");
    await writeFile(join(rootDir, ".env.local"), "SECRET=needle\n");
    backend = new LocalSourceBackend(rootDir, "base");

    await expect(backend.readFile({ path: ".env.local" })).resolves.toEqual({
      kind: "missing",
    });
    const search = await backend.searchCode({
      pattern: "needle",
      paths: [".env.local", "src"],
    });
    expect(search.matches.map(({ path }) => path)).toEqual([
      "src/untracked.ts",
    ]);
  });

  describe("secret files git would commit", () => {
    const secrets = [
      ".env",
      "apps/web/.env.production",
      "apps/api/.ENV.Production",
      "certs/server.pem",
      "certs/SERVER.PEM",
      "certs/server.key",
      "deploy/id_ed25519",
      "deploy/ID_RSA",
    ];
    const templates = [
      "apps/web/.env.example",
      "apps/api/.env.local.EXAMPLE",
      "deploy/id_ed25519.pub",
      "deploy/id_rsa.PUB",
    ];

    beforeEach(async () => {
      for (const path of [...secrets, ...templates]) {
        await mkdir(join(rootDir, path, ".."), { recursive: true });
        await writeFile(join(rootDir, path), "TOKEN=needle\n");
      }
    });

    it("reads them as missing, and serves templates and public keys", async () => {
      for (const path of secrets) {
        await expect(backend.readFile({ path })).resolves.toEqual({
          kind: "missing",
        });
      }
      for (const path of templates) {
        await expect(backend.readFile({ path })).resolves.toMatchObject({
          kind: "found",
          content: "TOKEN=needle\n",
        });
      }
    });

    it("leaves them out of listings", async () => {
      const { paths } = await backend.listSourceFiles();
      expect(paths).toEqual(expect.arrayContaining(templates));
      expect(paths.filter((path) => secrets.includes(path))).toEqual([]);

      const { entries } = await backend.listDir({ recursive: true });
      expect(entries.filter(({ path }) => secrets.includes(path))).toEqual([]);
      await expect(backend.listDir({ path: "certs" })).resolves.toEqual({
        entries: [],
        truncated: false,
      });
    });

    it("never searches them, even when asked for them by name", async () => {
      for (const searchCommand of ["rg", "missing-ripgrep"]) {
        backend = new LocalSourceBackend(rootDir, "base", searchCommand);
        const search = await backend.searchCode({
          pattern: "TOKEN=needle",
          paths: [...secrets, "."],
        });
        expect(search.matches.map(({ path }) => path).sort()).toEqual(
          [...templates].sort(),
        );
      }
    });

    it("leaves them out of the changed files and the diff, even when tracked", async () => {
      await git(rootDir, ["add", "-f", ".env"]);

      const { files } = await backend.changedFiles();
      expect(files.map(({ filename }) => filename)).toEqual(
        expect.arrayContaining(templates),
      );
      expect(
        files.filter(({ filename }) => secrets.includes(filename)),
      ).toEqual([]);
      const changes = await backend.fileChanges();
      expect(changes.kind).toBe("loaded");
      if (changes.kind === "loaded") {
        expect(
          [...changes.byPath.keys()].filter((path) => secrets.includes(path)),
        ).toEqual([]);
      }
    });

    it("does not follow a symlink to one", async () => {
      await symlink("../.env", join(rootDir, "src/settings.txt"));
      await git(rootDir, ["add", "src/settings.txt"]);
      backend = new LocalSourceBackend(rootDir, "base");

      await expect(
        backend.readFile({ path: "src/settings.txt" }),
      ).resolves.toEqual({ kind: "missing" });
      const { paths } = await backend.listSourceFiles();
      expect(paths).not.toContain("src/settings.txt");
    });
  });

  describe("files a filter driver decrypts in the checkout", () => {
    const decrypted = ["secrets/prod.yaml", "secrets/staging.yaml"];

    beforeEach(async () => {
      await writeFile(
        join(rootDir, ".gitattributes"),
        "secrets/** filter=git-crypt diff=git-crypt\n*.bin filter=lfs diff=lfs merge=lfs -text\n",
      );
      await git(rootDir, ["config", "filter.git-crypt.clean", "cat"]);
      await git(rootDir, ["config", "filter.git-crypt.smudge", "cat"]);
      await mkdir(join(rootDir, "secrets"));
      await writeFile(join(rootDir, "secrets/prod.yaml"), "TOKEN=needle\n");
      await git(rootDir, ["add", ".gitattributes", "secrets/prod.yaml"]);
      await git(rootDir, ["commit", "-m", "encrypted"]);
      await writeFile(join(rootDir, "secrets/staging.yaml"), "TOKEN=needle\n");
      await writeFile(join(rootDir, "src/data.bin"), "TOKEN=needle\n");
      backend = new LocalSourceBackend(rootDir, "base");
    });

    it("reads them as missing, but serves LFS files", async () => {
      for (const path of decrypted) {
        await expect(backend.readFile({ path })).resolves.toEqual({
          kind: "missing",
        });
      }
      await expect(
        backend.readFile({ path: "src/data.bin" }),
      ).resolves.toMatchObject({ kind: "found", content: "TOKEN=needle\n" });
    });

    it("still refuses them after a path whose filter attribute is empty", async () => {
      await writeFile(
        join(rootDir, ".gitattributes"),
        "a-empty.txt filter=\nsecrets/** filter=git-crypt diff=git-crypt\n",
      );
      await writeFile(join(rootDir, "a-empty.txt"), "TOKEN=needle\n");
      const { paths } = await backend.listSourceFiles();
      expect(paths).toContain("src/data.bin");
      expect(paths.filter((path) => decrypted.includes(path))).toEqual([]);
    });

    it("leaves them out of listings and searches", async () => {
      const { paths } = await backend.listSourceFiles();
      expect(paths).toContain("src/data.bin");
      expect(paths.filter((path) => decrypted.includes(path))).toEqual([]);
      await expect(backend.listDir({ path: "secrets" })).resolves.toEqual({
        entries: [],
        truncated: false,
      });
      for (const searchCommand of ["rg", "missing-ripgrep"]) {
        backend = new LocalSourceBackend(rootDir, "base", searchCommand);
        const search = await backend.searchCode({
          pattern: "TOKEN=needle",
          paths: [...decrypted, "."],
        });
        expect(search.matches.map(({ path }) => path)).toEqual([
          "src/data.bin",
        ]);
      }
    });

    it("leaves them out of the changed files, the diff and the untracked files", async () => {
      const { files } = await backend.changedFiles();
      expect(files.map(({ filename }) => filename)).toContain("src/data.bin");
      expect(
        files.filter(({ filename }) => decrypted.includes(filename)),
      ).toEqual([]);
      const changes = await backend.fileChanges();
      if (changes.kind !== "loaded") {
        throw new Error("Expected file changes to load");
      }
      expect(
        [...changes.byPath.keys()].filter((path) => decrypted.includes(path)),
      ).toEqual([]);
      await expect(backend.untrackedFiles()).resolves.toEqual([
        "src/data.bin",
        "src/untracked.ts",
      ]);
    });

    it("refuses one created after the first read", async () => {
      await backend.listSourceFiles();
      await writeFile(join(rootDir, "secrets/new.yaml"), "TOKEN=needle\n");
      await expect(
        backend.readFile({ path: "secrets/new.yaml" }),
      ).resolves.toEqual({ kind: "missing" });
    });
  });

  it("does not follow a symlink to an ignored file in the repository", async () => {
    await writeFile(join(rootDir, ".gitignore"), ".env\n");
    await writeFile(join(rootDir, ".env"), "SECRET=needle\n");
    await symlink("../.env", join(rootDir, "src/env-link"));
    await git(rootDir, ["add", ".gitignore", "src/env-link"]);

    for (const searchCommand of ["rg", "missing-ripgrep"]) {
      backend = new LocalSourceBackend(rootDir, "base", searchCommand);
      await expect(backend.readFile({ path: "src/env-link" })).resolves.toEqual(
        { kind: "missing" },
      );
      const search = await backend.searchCode({
        pattern: "SECRET",
        paths: ["src/env-link", "src"],
      });
      expect(search.matches).toEqual([]);
    }
  });

  it("does not serve an ignored file through a symlinked directory", async () => {
    await mkdir(join(rootDir, "secrets"));
    await writeFile(join(rootDir, "secrets/key"), "SECRET=needle\n");
    await writeFile(join(rootDir, ".gitignore"), "secrets/\n");
    await symlink("secrets", join(rootDir, "docs"));
    await git(rootDir, ["add", ".gitignore", "docs"]);
    backend = new LocalSourceBackend(rootDir, "base");

    await expect(backend.readFile({ path: "docs/key" })).resolves.toEqual({
      kind: "missing",
    });
  });

  it("does not serve an ignored file through a tracked directory replaced by a symlink", async () => {
    await mkdir(join(rootDir, "config"));
    await writeFile(join(rootDir, "config/app.ts"), "export const app = 1;\n");
    await writeFile(join(rootDir, ".gitignore"), "secrets/\n");
    await git(rootDir, ["add", ".gitignore", "config"]);
    await git(rootDir, ["commit", "-m", "config"]);
    await mkdir(join(rootDir, "secrets"));
    await writeFile(join(rootDir, "secrets/app.ts"), "SECRET=needle\n");

    for (const searchCommand of ["rg", "missing-ripgrep"]) {
      await rm(join(rootDir, "config"), { recursive: true, force: true });
      await mkdir(join(rootDir, "config"));
      await writeFile(
        join(rootDir, "config/app.ts"),
        "export const app = 1;\n",
      );
      backend = new LocalSourceBackend(rootDir, "base", searchCommand);
      await expect(
        backend.readFile({ path: "config/app.ts" }),
      ).resolves.toMatchObject({ kind: "found" });

      await rm(join(rootDir, "config"), { recursive: true });
      await symlink("secrets", join(rootDir, "config"));
      await expect(
        backend.readFile({ path: "config/app.ts" }),
      ).resolves.toEqual({ kind: "missing" });
      for (const paths of [undefined, ["config"], ["config/app.ts"]]) {
        const search = await backend.searchCode({
          pattern: "SECRET",
          ...(paths != null && { paths }),
        });
        expect(search.matches).toEqual([]);
      }
      await expect(
        new LocalSourceBackend(rootDir, "base", searchCommand).readFile({
          path: "config/app.ts",
        }),
      ).resolves.toEqual({ kind: "missing" });
    }
  });

  it("never puts ignored content reached through a symlink in file changes", async () => {
    await mkdir(join(rootDir, "config"));
    await writeFile(join(rootDir, "config/app.ts"), "export const app = 1;\n");
    await writeFile(join(rootDir, ".gitignore"), "secrets/\n");
    await git(rootDir, ["add", ".gitignore", "config"]);
    await git(rootDir, ["commit", "-m", "config"]);
    await mkdir(join(rootDir, "secrets"));
    await writeFile(join(rootDir, "secrets/app.ts"), "SECRET=needle\n");
    await rm(join(rootDir, "config"), { recursive: true });
    await symlink("secrets", join(rootDir, "config"));
    await symlink("secrets", join(rootDir, "linked-dir"));
    await symlink("secrets/app.ts", join(rootDir, "linked-file"));
    backend = new LocalSourceBackend(rootDir, "base");

    const changes = await backend.fileChanges();
    if (changes.kind !== "loaded") {
      throw new Error("Expected file changes to load");
    }
    expect(changes.byPath.get("linked-file")).toContain("+secrets/app.ts");
    for (const diff of changes.byPath.values()) {
      expect(diff).not.toContain("SECRET");
    }
  });

  it("diffs a symlink named like a tracked directory as itself", async () => {
    await mkdir(join(rootDir, "config"));
    await writeFile(join(rootDir, "config/app.ts"), "export const app = 1;\n");
    await git(rootDir, ["add", "config"]);
    await git(rootDir, ["commit", "-m", "config"]);
    await rm(join(rootDir, "config"), { recursive: true });
    await symlink("src/base.ts", join(rootDir, "config"));
    backend = new LocalSourceBackend(rootDir, "HEAD");

    const changes = await backend.fileChanges();
    if (changes.kind !== "loaded") {
      throw new Error("Expected file changes to load");
    }
    expect(changes.byPath.get("config/app.ts")).toBe(
      "@@ -1 +0,0 @@\n-export const app = 1;\n",
    );
    expect(changes.byPath.get("config")).toBe(
      "@@ -0,0 +1 @@\n+src/base.ts\n\\ No newline at end of file\n",
    );
  });

  it("diffs a path with glob characters as only that path", async () => {
    await writeFile(join(rootDir, "src/[id].ts"), "export const id = 1;\n");
    await writeFile(join(rootDir, "src/i.ts"), "export const i = 1;\n");
    await git(rootDir, ["add", "src"]);
    await git(rootDir, ["commit", "-m", "glob"]);
    await writeFile(join(rootDir, "src/[id].ts"), "export const id = 2;\n");
    await writeFile(join(rootDir, "src/i.ts"), "export const i = 2;\n");
    backend = new LocalSourceBackend(rootDir, "HEAD");

    const changes = await backend.fileChanges();
    if (changes.kind !== "loaded") {
      throw new Error("Expected file changes to load");
    }
    expect(changes.byPath.get("src/[id].ts")).toBe(
      "@@ -1 +1 @@\n-export const id = 1;\n+export const id = 2;\n",
    );
  });

  it("follows a tracked directory replaced by a symlink to a servable directory", async () => {
    await rm(join(rootDir, "src"), { recursive: true });
    await mkdir(join(rootDir, "lib"));
    await writeFile(join(rootDir, "lib/base.ts"), "export const base = 2;\n");
    await symlink("lib", join(rootDir, "src"));
    backend = new LocalSourceBackend(rootDir, "base");

    await expect(backend.readFile({ path: "src/base.ts" })).resolves.toEqual({
      kind: "found",
      content: "export const base = 2;\n",
      truncated: false,
      sizeBytes: 23,
    });
  });

  it("follows a symlink to a servable file in the repository", async () => {
    await symlink("base.ts", join(rootDir, "src/base-link.ts"));
    backend = new LocalSourceBackend(rootDir, "base");

    await expect(
      backend.readFile({ path: "src/base-link.ts" }),
    ).resolves.toMatchObject({
      kind: "found",
      content: "export const base = 2;\n",
    });
  });

  it("lists only the paths it would read", async () => {
    const outsideDir = await mkdtemp(join(tmpdir(), "local-source-outside-"));
    try {
      await writeFile(join(outsideDir, "secret.txt"), "outside\n");
      await writeFile(join(rootDir, ".gitignore"), ".env\nsecrets/\n");
      await writeFile(join(rootDir, ".env"), "SECRET=needle\n");
      await mkdir(join(rootDir, "secrets"));
      await writeFile(join(rootDir, "secrets/key"), "SECRET=needle\n");
      await symlink("../.env", join(rootDir, "src/env-link"));
      await symlink("../secrets", join(rootDir, "src/secrets-link"));
      await symlink(
        join(outsideDir, "secret.txt"),
        join(rootDir, "src/out-link"),
      );
      await symlink("base.ts", join(rootDir, "src/base-link.ts"));
      await git(rootDir, ["add", ".gitignore", "src"]);
      backend = new LocalSourceBackend(rootDir, "base");

      const servable = [
        ".gitignore",
        "README.md",
        "src/base-link.ts",
        "src/base.ts",
        "src/committed.ts",
        "src/untracked.ts",
      ];
      await expect(backend.listSourceFiles()).resolves.toEqual({
        paths: servable,
        truncated: false,
      });
      await expect(
        backend.listDir({ path: "src", recursive: true }),
      ).resolves.toEqual({
        entries: servable
          .filter((path) => path.startsWith("src/"))
          .map((path) => ({ path, type: "blob" })),
        truncated: false,
      });
      await expect(backend.listDir({})).resolves.toEqual({
        entries: [
          { path: ".gitignore", type: "blob" },
          { path: "README.md", type: "blob" },
          { path: "src", type: "tree" },
        ],
        truncated: false,
      });
      for (const path of servable) {
        await expect(backend.readFile({ path })).resolves.toMatchObject({
          kind: "found",
        });
      }
    } finally {
      await rm(outsideDir, { recursive: true, force: true });
    }
  });

  it("does not list a tracked directory replaced by a symlink to an ignored one", async () => {
    await mkdir(join(rootDir, "config"));
    await writeFile(join(rootDir, "config/app.ts"), "export const app = 1;\n");
    await writeFile(join(rootDir, ".gitignore"), "secrets/\n");
    await git(rootDir, ["add", ".gitignore", "config"]);
    await git(rootDir, ["commit", "-m", "config"]);
    await mkdir(join(rootDir, "secrets"));
    await writeFile(join(rootDir, "secrets/app.ts"), "SECRET=needle\n");
    await rm(join(rootDir, "config"), { recursive: true });
    await symlink("secrets", join(rootDir, "config"));
    backend = new LocalSourceBackend(rootDir, "base");

    const { paths } = await backend.listSourceFiles();
    expect(paths.filter((path) => path.startsWith("config"))).toEqual([]);
    const { entries } = await backend.listDir({});
    expect(entries.map(({ path }) => path)).not.toContain("config");
  });

  it("rejects a startLine past the end of the file as repo-server does", async () => {
    await writeFile(join(rootDir, "src/two.ts"), "one\ntwo\n");
    await writeFile(join(rootDir, "src/empty.ts"), "");
    backend = new LocalSourceBackend(rootDir, "base");

    await expect(
      backend.readFile({ path: "src/two.ts", startLine: 2 }),
    ).resolves.toMatchObject({ kind: "found", content: "two\n" });
    for (const [path, startLine, lineCount] of [
      ["src/two.ts", 3, 2],
      ["src/two.ts", 50, 2],
      ["src/empty.ts", 1, 0],
    ] as const) {
      const message = `startLine ${startLine} exceeds the file's ${lineCount} lines`;
      await expect(
        backend.readFile({ path, startLine, maxBytes: 1 }),
      ).rejects.toMatchObject({
        message,
        response: { status: 400, data: { message } },
      });
    }
    await expect(backend.readFile({ path: "src/empty.ts" })).resolves.toEqual({
      kind: "found",
      content: "",
      truncated: false,
      sizeBytes: 0,
    });
    const message = "endLine must be greater than or equal to startLine";
    await expect(
      backend.readFile({ path: "src/two.ts", startLine: 2, endLine: 1 }),
    ).rejects.toMatchObject({
      message,
      response: { status: 400, data: { message } },
    });
  });

  it("serves a file created after the first read, but never an ignored one", async () => {
    await expect(
      backend.readFile({ path: "src/base.ts" }),
    ).resolves.toMatchObject({ kind: "found" });
    await writeFile(
      join(rootDir, "src/created.ts"),
      "export const fresh = 1;\n",
    );
    await writeFile(join(rootDir, ".gitignore"), ".env.local\n");
    await writeFile(join(rootDir, ".env.local"), "SECRET=fresh\n");

    await expect(
      backend.readFile({ path: "src/created.ts" }),
    ).resolves.toMatchObject({
      kind: "found",
      content: "export const fresh = 1;\n",
    });
    await expect(backend.readFile({ path: ".env.local" })).resolves.toEqual({
      kind: "missing",
    });
    const search = await backend.searchCode({
      pattern: "fresh",
      paths: [".env.local", "src"],
    });
    expect(search.matches.map(({ path }) => path)).toEqual(["src/created.ts"]);
  });

  it("reads line ranges and byte limits as a whole-file read does", async () => {
    const lines = [
      "first",
      "",
      "é".repeat(40_000),
      "mid 🙂 line",
      ...Array.from({ length: 200 }, (_, index) => `line ${index}`),
    ];
    const contents = {
      "src/newline.txt": `${lines.join("\n")}\n`,
      "src/no-newline.txt": lines.join("\n"),
      "src/empty.txt": "",
    };
    for (const [path, content] of Object.entries(contents)) {
      await writeFile(join(rootDir, path), content);
    }
    backend = new LocalSourceBackend(rootDir, "base");

    for (const [path, fullContent] of Object.entries(contents)) {
      for (const startLine of [undefined, 3, 205]) {
        for (const endLine of [undefined, 4, 205]) {
          for (const maxBytes of [undefined, 6, 80_020]) {
            const input = {
              ...(startLine != null && { startLine }),
              ...(endLine != null && { endLine }),
              ...(maxBytes != null && { maxBytes }),
            };
            const expected = wholeFileRead(fullContent, input);
            await ("error" in expected
              ? expect(backend.readFile({ path, ...input })).rejects.toThrow(
                  expected.error,
                )
              : expect(backend.readFile({ path, ...input })).resolves.toEqual(
                  expected,
                ));
          }
        }
      }
    }
  }, 30_000);

  it("keeps only hunk headers for diffs past the total budget", async () => {
    const bigLines = (count: number) =>
      Array.from({ length: count }, (_, index) => `${index} ${"x".repeat(90)}`);
    await writeFile(
      join(rootDir, "a-big.txt"),
      `${bigLines(90_000).join("\n")}\n`,
    );
    await writeFile(
      join(rootDir, "b-big.txt"),
      `${bigLines(90_000).join("\n")}\n`,
    );
    await writeFile(join(rootDir, "c-small.txt"), "small\n");
    backend = new LocalSourceBackend(rootDir, "base");

    const changes = await backend.fileChanges();
    if (changes.kind !== "loaded") {
      throw new Error("Expected file changes to load");
    }
    expect(changes.byPath.get("a-big.txt")).toBe(
      `@@ -0,0 +1,90000 @@\n${bigLines(90_000)
        .map((line) => `+${line}\n`)
        .join("")}`,
    );
    expect(changes.byPath.get("b-big.txt")).toBe("@@ -0,0 +1,90000 @@");
    expect(changes.byPath.get("c-small.txt")).toBe("@@ -0,0 +1 @@\n+small\n");
    expect(changes.byPath.get("src/base.ts")).toContain(
      "-export const base = 1;",
    );
  }, 30_000);

  describe("with git config that rewrites diffs", () => {
    const previousExternalDiff = process.env["GIT_EXTERNAL_DIFF"];

    beforeEach(async () => {
      await writeFile(
        join(rootDir, ".gitattributes"),
        "*.enc diff=sopsdiffer\n",
      );
      await writeFile(join(rootDir, "config.enc"), "ENC[original]\n");
      await git(rootDir, ["add", ".gitattributes", "config.enc"]);
      await git(rootDir, ["commit", "-m", "encrypted"]);
      await writeFile(join(rootDir, "config.enc"), "ENC[changed]\n");
      await writeFile(join(rootDir, "new.enc"), "ENC[new]\n");
      await git(rootDir, [
        "config",
        "diff.sopsdiffer.textconv",
        "echo DECRYPTED; :",
      ]);
      await git(rootDir, ["config", "diff.external", "echo EXTERNAL; :"]);
      await git(rootDir, ["config", "color.ui", "always"]);
      await git(rootDir, ["config", "color.diff", "always"]);
      process.env["GIT_EXTERNAL_DIFF"] = "echo ENV_EXTERNAL; :";
      backend = new LocalSourceBackend(rootDir, "base");
    });

    afterEach(() => {
      if (previousExternalDiff == null) {
        delete process.env["GIT_EXTERNAL_DIFF"];
      } else {
        process.env["GIT_EXTERNAL_DIFF"] = previousExternalDiff;
      }
    });

    it("lists the changed files", async () => {
      await expect(backend.changedFiles()).resolves.toEqual({
        files: [
          { filename: ".gitattributes", status: "added" },
          { filename: "config.enc", status: "added" },
          { filename: "src/base.ts", status: "modified" },
          { filename: "src/committed.ts", status: "added" },
          { filename: "new.enc", status: "added" },
          { filename: "src/untracked.ts", status: "added" },
        ],
      });
    });

    it("serves git's raw, uncolored patch of the stored bytes", async () => {
      const changes = await backend.fileChanges();
      if (changes.kind !== "loaded") {
        throw new Error("Expected file changes to load");
      }
      expect(changes.byPath.get("config.enc")).toBe(
        "@@ -0,0 +1 @@\n+ENC[changed]\n",
      );
      expect(changes.byPath.get("new.enc")).toBe("@@ -0,0 +1 @@\n+ENC[new]\n");
      expect(changes.byPath.get("src/base.ts")).toBe(
        "@@ -1 +1 @@\n-export const base = 1;\n+export const base = 2;\n",
      );
      expect(changes.byPath.get("src/untracked.ts")).toBe(
        "@@ -0,0 +1 @@\n+export const needle = true;\n",
      );
    });
  });

  it("does not follow a symlink out of the repository", async () => {
    const outsideDir = await mkdtemp(join(tmpdir(), "local-source-outside-"));
    try {
      await writeFile(join(outsideDir, "secret.txt"), "outside needle\n");
      await symlink(
        join(outsideDir, "secret.txt"),
        join(rootDir, "src/link.txt"),
      );
      backend = new LocalSourceBackend(rootDir, "base");

      await expect(backend.readFile({ path: "src/link.txt" })).resolves.toEqual(
        { kind: "missing" },
      );
    } finally {
      await rm(outsideDir, { recursive: true, force: true });
    }
  });
});

/** `readFile`'s result worked out from the whole file, for comparison. */
const wholeFileRead = (
  fullContent: string,
  input: { startLine?: number; endLine?: number; maxBytes?: number },
) => {
  const { startLine, endLine } = input;
  if (startLine != null && endLine != null && endLine < startLine) {
    return { error: "endLine must be greater than or equal to startLine" };
  }
  const lineCount =
    fullContent === "" ? 0 : fullContent.replace(/\n$/, "").split("\n").length;
  if (startLine != null && startLine > lineCount) {
    return {
      error: `startLine ${startLine} exceeds the file's ${lineCount} lines`,
    };
  }
  const lines = fullContent.split("\n");
  let content = lines
    .slice((input.startLine ?? 1) - 1, input.endLine ?? lines.length)
    .join("\n");
  const { maxBytes } = input;
  const truncated = maxBytes != null && Buffer.byteLength(content) > maxBytes;
  if (truncated) {
    content = Buffer.from(content)
      .subarray(0, maxBytes)
      .toString("utf8")
      .replace(/\uFFFD$/, "");
  }
  return {
    kind: "found",
    content,
    truncated,
    sizeBytes: Buffer.byteLength(fullContent),
  };
};

const javaScriptRegExpError = (pattern: string): unknown => {
  try {
    new RegExp(pattern);
  } catch (error) {
    return error;
  }
  throw new Error(`Expected ${pattern} to be an invalid RegExp`);
};

const git = async (cwd: string, args: string[]): Promise<void> => {
  await execFileAsync("git", args, { cwd });
};
