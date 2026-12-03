import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { readFullPrDiff, trimPrDiff } from "../trim-pr-diff";

const fileDiff = (path: string, addedLines: number) =>
  [
    `diff --git a/${path} b/${path}`,
    `--- a/${path}`,
    `+++ b/${path}`,
    `@@ -1,0 +1,${addedLines} @@`,
    ...Array.from({ length: addedLines }, (_, i) => `+line ${i}`),
  ].join("\n");

describe("trimPrDiff", () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "met-trim-pr-diff-"));
    mkdirSync(dir, { recursive: true });
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it("moves generated and very large files out, and lists them", () => {
    const diff = [
      fileDiff("src/Button.tsx", 3),
      fileDiff("pnpm-lock.yaml", 5),
      fileDiff("src/__generated__/types.ts", 2),
      fileDiff("src/huge.ts", 3001),
    ].join("\n");
    writeFileSync(join(dir, "pr-diff.txt"), `${diff}\n`);

    trimPrDiff(dir);
    trimPrDiff(dir);

    const trimmed = readFileSync(join(dir, "pr-diff.txt"), "utf8");
    expect(trimmed).toContain("+++ b/src/Button.tsx");
    expect(trimmed).not.toContain("+++ b/pnpm-lock.yaml");
    expect(readFileSync(join(dir, "pr-diff.omitted.txt"), "utf8")).toContain(
      "+++ b/pnpm-lock.yaml",
    );
    expect(readFullPrDiff(dir)).toContain("+++ b/src/huge.ts");
  });

  it("leaves a diff with nothing to move untouched", () => {
    const diff = `${fileDiff("src/Button.tsx", 3)}\n`;
    writeFileSync(join(dir, "pr-diff.txt"), diff);

    trimPrDiff(dir);

    expect(readFileSync(join(dir, "pr-diff.txt"), "utf8")).toBe(diff);
  });
});
