export interface LineDiffResult {
  kind: "compared";
  /** Rendered hunks, base as `-` and head as `+`. Empty when the inputs match. */
  lines: string[];
  baseOnlyCount: number;
  headOnlyCount: number;
  hunkCount: number;
  /** The first line that differs (head's, or base's if head has none there). */
  firstDifference: string | undefined;
}

export type LineDiffOutcome =
  | LineDiffResult
  | { kind: "too-different"; reason: string };
export interface LineOp {
  type: "same" | "base" | "head";
  baseIndex: number;
  headIndex: number;
}
