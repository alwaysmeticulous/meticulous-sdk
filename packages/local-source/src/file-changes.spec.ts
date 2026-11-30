import { describe, expect, it } from "vitest";
import {
  fileChangesLookupFromJson,
  fileChangesLookupToJson,
  normalizeRepoPath,
} from "./file-changes";

describe("normalizeRepoPath", () => {
  it("strips a leading slash so tool paths match bulk keys", () => {
    expect(normalizeRepoPath("/src/a.ts")).toBe("src/a.ts");
    expect(normalizeRepoPath("src/a.ts")).toBe("src/a.ts");
  });
});

describe("fileChangesLookup JSON", () => {
  it("round-trips a loaded lookup through JSON", () => {
    const lookup = {
      kind: "loaded" as const,
      byPath: new Map([["src/a.ts", "@@ -1 +1 @@"]]),
    };

    const json = JSON.parse(
      JSON.stringify(fileChangesLookupToJson(lookup)),
    ) as ReturnType<typeof fileChangesLookupToJson>;

    expect(json).toEqual({
      kind: "loaded",
      byPath: { "src/a.ts": "@@ -1 +1 @@" },
    });
    expect(fileChangesLookupFromJson(json)).toEqual(lookup);
  });

  it("keeps an unavailable lookup as is", () => {
    expect(fileChangesLookupToJson({ kind: "unavailable" })).toEqual({
      kind: "unavailable",
    });
  });
});
