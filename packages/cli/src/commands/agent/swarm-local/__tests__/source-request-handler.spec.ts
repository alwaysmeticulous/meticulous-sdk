import { symlink } from "node:fs/promises";
import { join } from "node:path";
import {
  LocalSourceBackend,
  type SourceBackend,
} from "@alwaysmeticulous/local-source";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type {
  SourceFilesPage,
  SourceRequestMessage,
} from "@alwaysmeticulous/agent-swarm-relay-protocol";
import {
  createSourceRequestHandler,
  SOURCE_LIMITS,
} from "../source-request-handler";
import { createGitFixture } from "./git-fixture";

type SourceRequest = SourceRequestMessage extends infer Message
  ? Message extends SourceRequestMessage
    ? Omit<Message, "type">
    : never
  : never;

/** Fills in each request's `type: "request"`. */
const handlerFor = (
  options: Parameters<typeof createSourceRequestHandler>[0],
) => {
  const handle = createSourceRequestHandler(options);
  return (request: SourceRequest) =>
    handle({ type: "request", ...request } as SourceRequestMessage);
};

describe("createSourceRequestHandler", () => {
  describe("against a real checkout", () => {
    let fixture: Awaited<ReturnType<typeof createGitFixture>>;
    let handle: ReturnType<typeof handlerFor>;
    const log = vi.fn();

    beforeAll(async () => {
      fixture = await createGitFixture();
      await symlink("/etc/hosts", join(fixture.rootDir, "src/escape"));
      handle = handlerFor({
        backend: new LocalSourceBackend(fixture.rootDir, fixture.baseSha),
        log,
      });
    });

    afterAll(async () => {
      await fixture.cleanup();
    });

    it("lists the committed, uncommitted and untracked changes", async () => {
      const response = await handle({ method: "changedFiles" });
      expect(response).toMatchObject({
        type: "response",
        ok: true,
        result: {
          files: expect.arrayContaining([
            { filename: "src/app.ts", status: "modified" },
            { filename: "src/feature.ts", status: "added" },
          ]),
        },
      });
      expect(JSON.stringify(response)).not.toContain(".env");
    });

    it("sends the diff as JSON, not as a Map", async () => {
      const response = await handle({ method: "fileChanges" });
      expect(response).toMatchObject({ ok: true });
      const encoded = JSON.parse(JSON.stringify(response)) as {
        result: { kind: string; byPath: Record<string, string> };
      };
      expect(encoded.result.kind).toBe("loaded");
      expect(encoded.result.byPath["src/app.ts"]).toContain(
        "+export const app = 2;",
      );
    });

    it("reads a working-tree file, including uncommitted edits", async () => {
      expect(
        await handle({ method: "readFile", params: { path: "src/app.ts" } }),
      ).toMatchObject({
        ok: true,
        result: { kind: "found", content: "export const app = 2;\n" },
      });
      expect(log).toHaveBeenCalledWith("Source: read src/app.ts");
    });

    it("logs the line range read", async () => {
      await handle({
        method: "readFile",
        params: { path: "src/app.ts", startLine: 1, endLine: 1 },
      });
      expect(log).toHaveBeenCalledWith("Source: read src/app.ts:1-1");
    });

    it("searches the checkout", async () => {
      const response = await handle({
        method: "searchCode",
        params: { pattern: "needle" },
      });
      expect(response).toMatchObject({
        ok: true,
        result: {
          matches: [expect.objectContaining({ path: "src/feature.ts" })],
        },
      });
      expect(log).toHaveBeenCalledWith('Source: searched for "needle"');
    });

    it("doesn't serve git-ignored files", async () => {
      const read = await handle({
        method: "readFile",
        params: { path: ".env" },
      });
      expect(read).toMatchObject({ ok: true, result: { kind: "missing" } });

      const search = await handle({
        method: "searchCode",
        params: { pattern: "hunter2" },
      });
      expect(search).toMatchObject({ ok: true, result: { matches: [] } });

      for (const listing of [
        await handle({ method: "listSourceFiles" }),
        await handle({ method: "listSourceFiles", params: {} }),
      ]) {
        expect(listing).toMatchObject({
          ok: true,
          result: { paths: expect.arrayContaining(["src/app.ts"]) },
        });
        expect(JSON.stringify(listing)).not.toContain(".env");
      }
    });

    it.each(["../outside.txt", "src/../../outside.txt"])(
      "refuses %s as not-allowed",
      async (path) => {
        expect(
          await handle({ method: "readFile", params: { path } }),
        ).toMatchObject({
          ok: false,
          error: { code: "not-allowed" },
        });
      },
    );

    it("refuses a pattern the search can't run as bad-request", async () => {
      expect(
        await handle({
          method: "searchCode",
          params: { pattern: "app(?=Name)" },
        }),
      ).toMatchObject({ ok: false, error: { code: "bad-request" } });
    });

    it("reads an absolute path as relative to the repository", async () => {
      expect(
        await handle({ method: "readFile", params: { path: "/etc/hosts" } }),
      ).toMatchObject({ ok: true, result: { kind: "missing" } });
    });

    it("doesn't follow a symlink out of the repository", async () => {
      const response = await handle({
        method: "readFile",
        params: { path: "src/escape" },
      });
      expect(JSON.stringify(response)).not.toContain("localhost");
    });
  });

  describe("limits", () => {
    const fakeBackend = (): SourceBackend & {
      [K in keyof SourceBackend]: ReturnType<typeof vi.fn>;
    } => ({
      changedFiles: vi.fn(() => Promise.resolve({ files: [] })),
      fileChanges: vi.fn(() =>
        Promise.resolve({ kind: "unavailable" as const }),
      ),
      readFile: vi.fn(() =>
        Promise.resolve({ kind: "found" as const, content: "" }),
      ),
      searchCode: vi.fn(() =>
        Promise.resolve({ matches: [], truncated: false }),
      ),
      listDir: vi.fn(() => Promise.resolve({ entries: [], truncated: false })),
      listSourceFiles: vi.fn(() =>
        Promise.resolve({ paths: [], truncated: false }),
      ),
    });

    it("caps what the worker asks for", async () => {
      const backend = fakeBackend();
      const handle = handlerFor({ backend });

      await handle({
        method: "readFile",
        params: { path: "a.ts", maxBytes: 100 * 1024 * 1024 },
      });
      await handle({
        method: "searchCode",
        params: { pattern: "x", maxMatches: 100_000, contextLines: 500 },
      });
      await handle({
        method: "listDir",
        params: { recursive: true, maxEntries: 1_000_000 },
      });

      expect(backend.readFile).toHaveBeenCalledWith({
        path: "a.ts",
        maxBytes: SOURCE_LIMITS.maxReadBytes,
      });
      expect(backend.searchCode).toHaveBeenCalledWith({
        pattern: "x",
        maxMatches: SOURCE_LIMITS.maxSearchMatches,
        contextLines: SOURCE_LIMITS.maxSearchContextLines,
      });
      expect(backend.listDir).toHaveBeenCalledWith({
        recursive: true,
        maxEntries: SOURCE_LIMITS.maxListEntries,
      });
    });

    it("applies the caps as defaults and keeps smaller requests", async () => {
      const backend = fakeBackend();
      const handle = handlerFor({ backend });

      await handle({ method: "readFile", params: { path: "a.ts" } });
      await handle({
        method: "searchCode",
        params: { pattern: "x", maxMatches: 3 },
      });

      expect(backend.readFile).toHaveBeenCalledWith({
        path: "a.ts",
        maxBytes: SOURCE_LIMITS.maxReadBytes,
      });
      expect(backend.searchCode).toHaveBeenCalledWith({
        pattern: "x",
        maxMatches: 3,
      });
    });

    it("refuses a result too big for one relay message when the worker can narrow it", async () => {
      const backend = fakeBackend();
      backend.listDir.mockResolvedValue({
        entries: Array.from({ length: 100_000 }, (_, i) => ({
          path: `src/file-${i}.ts`,
          type: "blob",
        })),
        truncated: false,
      });
      const handle = handlerFor({ backend });

      const response = await handle({ method: "listDir", params: {} });
      expect(response).toMatchObject({
        ok: false,
        error: { code: "failed" },
      });
      if (!response.ok) {
        expect(response.error.message).toContain("narrow the request");
      }
    });

    it("truncates a source-file listing too big for one relay message", async () => {
      const backend = fakeBackend();
      const paths = Array.from(
        { length: 200_000 },
        (_, i) => `src/file-${i}.ts`,
      );
      backend.listSourceFiles.mockResolvedValue({ paths, truncated: false });
      const handle = handlerFor({ backend });

      const response = await handle({ method: "listSourceFiles" });
      expect(response).toMatchObject({ ok: true });
      const result = (
        response as { result: { paths: string[]; truncated: boolean } }
      ).result;
      expect(result.truncated).toBe(true);
      expect(result.paths.length).toBeGreaterThan(50_000);
      expect(result.paths).toEqual(paths.slice(0, result.paths.length));
      expect(JSON.stringify(result).length).toBeLessThanOrEqual(
        SOURCE_LIMITS.maxResponseBytes,
      );
    });

    const listAllPages = async (handle: ReturnType<typeof handlerFor>) => {
      const pages: SourceFilesPage[] = [];
      let cursor: string | undefined;
      do {
        const response = await handle({
          method: "listSourceFiles",
          params: cursor == null ? {} : { cursor },
        });
        if (!response.ok) {
          throw new Error(response.error.message);
        }
        const page = response.result as SourceFilesPage;
        expect(JSON.stringify(page).length).toBeLessThanOrEqual(
          SOURCE_LIMITS.maxResponseBytes,
        );
        pages.push(page);
        cursor = page.nextCursor;
      } while (cursor != null);
      return pages;
    };

    it("pages a source-file listing too big for one relay message, listing the repository once", async () => {
      const backend = fakeBackend();
      const paths = Array.from(
        { length: 200_000 },
        (_, i) => `src/file-${i}.ts`,
      );
      backend.listSourceFiles.mockResolvedValue({ paths, truncated: false });
      const handle = handlerFor({ backend });

      const pages = await listAllPages(handle);

      expect(pages.length).toBeGreaterThan(1);
      expect(pages.flatMap((page) => page.paths)).toEqual(paths);
      expect(pages.every((page) => !page.truncated)).toBe(true);
      expect(backend.listSourceFiles).toHaveBeenCalledTimes(1);
    });

    it("answers a listing that fits in one page, and keeps the backend's truncation", async () => {
      const backend = fakeBackend();
      backend.listSourceFiles.mockResolvedValue({
        paths: ["src/a.ts"],
        truncated: true,
      });
      const handle = handlerFor({ backend });

      await expect(listAllPages(handle)).resolves.toEqual([
        { paths: ["src/a.ts"], truncated: true },
      ]);
    });

    it("refuses a cursor for a listing it no longer holds as a bad request", async () => {
      const backend = fakeBackend();
      backend.listSourceFiles.mockResolvedValue({
        paths: Array.from({ length: 200_000 }, (_, i) => `src/file-${i}.ts`),
        truncated: false,
      });

      const first = await handlerFor({ backend })({
        method: "listSourceFiles",
        params: {},
      });
      const { nextCursor } = (first as { result: SourceFilesPage }).result;
      expect(nextCursor).toBeDefined();

      const restarted = handlerFor({ backend });
      for (const cursor of [nextCursor!, "not-a-cursor"]) {
        await expect(
          restarted({ method: "listSourceFiles", params: { cursor } }),
        ).resolves.toMatchObject({
          ok: false,
          error: { code: "bad-request" },
        });
      }
    });

    it("cuts the largest diffs to their hunk headers when the diff is too big, keeping every path", async () => {
      const backend = fakeBackend();
      const bigDiff = [
        "@@ -1,3 +1,3 @@",
        ...Array.from({ length: 60_000 }, (_, i) => `+generated line ${i}`),
        "@@ -90,2 +90,4 @@",
        "+more",
      ].join("\n");
      const smallDiff = "@@ -5,1 +5,1 @@\n-old\n+new";
      backend.fileChanges.mockResolvedValue({
        kind: "loaded",
        byPath: new Map([
          ["src/generated-a.ts", bigDiff],
          ["src/generated-b.ts", `${bigDiff}\n+one more`],
          ["src/app.ts", smallDiff],
        ]),
      });
      const log = vi.fn();
      const handle = handlerFor({ backend, log });

      const response = await handle({ method: "fileChanges" });
      expect(response).toMatchObject({ ok: true });
      const result = (
        response as { result: { byPath: Record<string, string> } }
      ).result;
      expect(Object.keys(result.byPath).sort()).toEqual([
        "src/app.ts",
        "src/generated-a.ts",
        "src/generated-b.ts",
      ]);
      expect(result.byPath["src/generated-b.ts"]).toBe(
        "@@ -1,3 +1,3 @@\n@@ -90,2 +90,4 @@",
      );
      expect(result.byPath["src/generated-a.ts"]).toBe(bigDiff);
      expect(result.byPath["src/app.ts"]).toBe(smallDiff);
      expect(JSON.stringify(result).length).toBeLessThanOrEqual(
        SOURCE_LIMITS.maxResponseBytes,
      );
      expect(log).toHaveBeenCalledWith(
        expect.stringContaining("shortened the fileChanges result"),
      );
    });

    it("leaves diffs local-source already cut to hunk headers as they are", async () => {
      const backend = fakeBackend();
      const backendShortened = "@@ -1,3 +1,3 @@\n@@ -90,2 +90,4 @@";
      const smallDiff = "@@ -5,1 +5,1 @@\n-old\n+new";
      backend.fileChanges.mockResolvedValue({
        kind: "loaded",
        byPath: new Map([
          ["src/generated.ts", backendShortened],
          ["src/app.ts", smallDiff],
        ]),
      });
      const log = vi.fn();

      expect(
        await handlerFor({ backend, log })({ method: "fileChanges" }),
      ).toMatchObject({
        ok: true,
        result: {
          kind: "loaded",
          byPath: {
            "src/generated.ts": backendShortened,
            "src/app.ts": smallDiff,
          },
        },
      });
      expect(log).not.toHaveBeenCalledWith(
        expect.stringContaining("shortened"),
      );

      const bigDiff = [
        "@@ -1,1 +1,1 @@",
        ...Array.from({ length: 120_000 }, (_, i) => `+generated line ${i}`),
      ].join("\n");
      backend.fileChanges.mockResolvedValue({
        kind: "loaded",
        byPath: new Map([
          ["src/generated.ts", backendShortened],
          ["src/big.ts", bigDiff],
          ["src/app.ts", smallDiff],
        ]),
      });
      const response = await handlerFor({ backend, log })({
        method: "fileChanges",
      });
      expect(
        (response as { result: { byPath: Record<string, string> } }).result
          .byPath,
      ).toEqual({
        "src/generated.ts": backendShortened,
        "src/big.ts": "@@ -1,1 +1,1 @@",
        "src/app.ts": smallDiff,
      });
    });

    it.each([
      [
        "whose body repeats the error's name",
        Object.assign(
          new Error("endLine must be greater than or equal to startLine"),
          {
            response: {
              status: 400,
              data: {
                message:
                  "Error: endLine must be greater than or equal to startLine",
              },
            },
          },
        ),
      ],
      [
        "whose body is the plain message",
        Object.assign(
          new Error("endLine must be greater than or equal to startLine"),
          {
            response: {
              status: 400,
              data: {
                message: "endLine must be greater than or equal to startLine",
              },
            },
          },
        ),
      ],
    ])("reports a bad request %s as bad-request", async (_, error) => {
      const backend = fakeBackend();
      backend.readFile.mockRejectedValue(error);
      const handle = handlerFor({ backend });

      expect(
        await handle({
          method: "readFile",
          params: { path: "a.ts", startLine: 9, endLine: 3 },
        }),
      ).toEqual({
        type: "response",
        ok: false,
        error: {
          code: "bad-request",
          message: "endLine must be greater than or equal to startLine",
        },
      });
    });

    it("reports other backend errors as failed, with their details only in the local log", async () => {
      const backend = fakeBackend();
      backend.fileChanges.mockRejectedValue(
        new Error(
          "git diff --binary base -- src/a.ts exited with 128: fatal: unable to access '/Users/alice/.config/git/attributes'",
        ),
      );
      const log = vi.fn();
      const handle = handlerFor({ backend, log });

      expect(await handle({ method: "fileChanges" })).toEqual({
        type: "response",
        ok: false,
        error: {
          code: "failed",
          message: "The fileChanges request failed on the developer's machine",
        },
      });
      expect(log).toHaveBeenCalledWith(
        expect.stringContaining("/Users/alice/.config/git/attributes"),
      );
    });

    it("reports a file system error by its reason and the requested path", async () => {
      const backend = fakeBackend();
      backend.readFile.mockRejectedValue(
        Object.assign(
          new Error(
            "EACCES: permission denied, open '/Users/alice/app/src/a.ts'",
          ),
          { code: "EACCES", path: "/Users/alice/app/src/a.ts" },
        ),
      );
      const handle = handlerFor({ backend });

      expect(
        await handle({ method: "readFile", params: { path: "src/a.ts" } }),
      ).toEqual({
        type: "response",
        ok: false,
        error: {
          code: "failed",
          message:
            "The readFile request failed on the developer's machine for src/a.ts: permission denied",
        },
      });
    });

    it("serves a few requests at once, queues more, and refuses the rest as retriable", async () => {
      const pending: (() => void)[] = [];
      const backend = {
        ...fakeBackend(),
        listSourceFiles: vi.fn(
          () =>
            new Promise<{ paths: string[]; truncated: boolean }>((resolve) => {
              pending.push(() => resolve({ paths: [], truncated: false }));
            }),
        ),
      };
      const handle = handlerFor({
        backend,
        maxConcurrentRequests: 2,
        maxQueuedRequests: 1,
      });

      const responses = Array.from({ length: 4 }, () =>
        handle({ method: "listSourceFiles" }),
      );
      await expect(responses[3]).resolves.toEqual({
        type: "response",
        ok: false,
        error: {
          code: "failed",
          message: "The connector is busy with other source requests",
        },
      });
      expect(backend.listSourceFiles).toHaveBeenCalledTimes(2);

      pending.shift()?.();
      await expect(responses[0]).resolves.toMatchObject({ ok: true });
      await vi.waitFor(() =>
        expect(backend.listSourceFiles).toHaveBeenCalledTimes(3),
      );
      for (const release of pending.splice(0)) {
        release();
      }
      await expect(Promise.all(responses.slice(1, 3))).resolves.toEqual([
        expect.objectContaining({ ok: true }),
        expect.objectContaining({ ok: true }),
      ]);

      await expect(handle({ method: "changedFiles" })).resolves.toMatchObject({
        ok: true,
      });
    });
  });
});
