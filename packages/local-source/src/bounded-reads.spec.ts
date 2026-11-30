import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { readLineRange } from "./bounded-reads";

describe("readLineRange", () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "bounded-reads-"));
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it("selects and truncates lines as a whole-file read does", async () => {
    const lines = [
      "first",
      "",
      // Longer than one read chunk, with multibyte characters across its edges.
      "é".repeat(40_000),
      "mid 🙂 line",
      ...Array.from({ length: 200 }, (_, index) => `line ${index}`),
    ];
    const contents = [`${lines.join("\n")}\n`, lines.join("\n"), ""];

    for (const [index, fullContent] of contents.entries()) {
      const path = join(dir, `${index}.txt`);
      await writeFile(path, fullContent);
      const allLines = fullContent.split("\n");
      for (const startLine of [1, 2, 3, 4, 150, 204, 205, 400]) {
        for (const endLine of [undefined, 1, 3, 4, 150, 204, 205, 1000]) {
          for (const maxBytes of [undefined, 1, 5, 6, 80_005, 80_020, 1e7]) {
            const expected = allLines
              .slice(startLine - 1, endLine ?? allLines.length)
              .join("\n");
            const { content } = await readLineRange(
              path,
              startLine - 1,
              endLine ?? Infinity,
              maxBytes,
            );
            expect(truncate(content, maxBytes)).toEqual(
              truncate(expected, maxBytes),
            );
          }
        }
      }
    }
  }, 30_000);

  it("counts lines as repo-server does once it reads to the end", async () => {
    for (const [content, lineCount] of [
      ["", 0],
      ["a", 1],
      ["a\n", 1],
      ["a\n\n", 2],
      ["a\nb", 2],
      [`${"x".repeat(70_000)}\nb\n`, 2],
    ] as const) {
      const path = join(dir, "count.txt");
      await writeFile(path, content);
      await expect(
        readLineRange(path, 5, Infinity, undefined),
      ).resolves.toEqual({ content: "", lineCount });
    }
    await writeFile(join(dir, "long.txt"), "a\nb\nc\n");
    await expect(
      readLineRange(join(dir, "long.txt"), 0, 1, undefined),
    ).resolves.toEqual({ content: "a" });
  });
});

/** How `readFile` cuts its content to `maxBytes`. */
const truncate = (content: string, maxBytes: number | undefined) => {
  if (maxBytes == null || Buffer.byteLength(content) <= maxBytes) {
    return { content, truncated: false };
  }
  return {
    content: Buffer.from(content)
      .subarray(0, maxBytes)
      .toString("utf8")
      .replace(/\uFFFD$/, ""),
    truncated: true,
  };
};
