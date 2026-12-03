import { describe, expect, it } from "vitest";
import { annotatePrDiffWithCoverage } from "../annotate-pr-diff-coverage";

const PR_DIFF = [
  "diff --git a/src/List.tsx b/src/List.tsx",
  "--- a/src/List.tsx",
  "+++ b/src/List.tsx",
  "@@ -10,3 +10,3 @@",
  " const a = 1;",
  "-const b = old();",
  "+const b = renderNew();",
  " const c = 3;",
  "diff --git a/src/List.test.tsx b/src/List.test.tsx",
  "--- a/src/List.test.tsx",
  "+++ b/src/List.test.tsx",
  "@@ -1,0 +1,1 @@",
  "+it('renders')",
  "diff --git a/src/Old.tsx b/src/Old.tsx",
  "--- a/src/Old.tsx",
  "+++ /dev/null",
  "@@ -1,1 +0,0 @@",
  "-export const Old = 1;",
].join("\n");

describe("annotatePrDiffWithCoverage", () => {
  it("marks each changed line with whether it ran, for browser files only", () => {
    const lines = annotatePrDiffWithCoverage({
      prDiff: PR_DIFF,
      head: new Map([["src/List.tsx", [[11, 11]]]]),
      base: new Map(),
      isBrowserFile: (path) => !path.includes(".test."),
    });

    expect(lines).toEqual([
      "      diff --git a/src/List.tsx b/src/List.tsx",
      "      --- a/src/List.tsx",
      "      +++ b/src/List.tsx",
      "      @@ -10,3 +10,3 @@",
      "       const a = 1;",
      "no    -const b = old();",
      "ran   +const b = renderNew();",
      "       const c = 3;",
      "      diff --git a/src/Old.tsx b/src/Old.tsx",
      "      --- a/src/Old.tsx",
      "      +++ /dev/null",
      "      @@ -1,1 +0,0 @@",
      "?     -export const Old = 1;",
    ]);
  });
});
