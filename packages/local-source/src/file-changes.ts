/**
 * Whole-PR file-changes lookup for one agentic run.
 *
 * `unavailable` is the backend's "no PR/diff" payload (`files: null`). A missing
 * path on a loaded map means the file is unchanged — same as an empty `diff`.
 */
export type FileChangesLookup =
  | { kind: "unavailable" }
  | { kind: "loaded"; byPath: Map<string, string> };

/** {@link FileChangesLookup} as JSON, for sending it between processes. */
export type FileChangesLookupJson =
  | { kind: "unavailable" }
  | { kind: "loaded"; byPath: Record<string, string> };

export const fileChangesLookupToJson = (
  lookup: FileChangesLookup,
): FileChangesLookupJson =>
  lookup.kind === "unavailable"
    ? lookup
    : { kind: "loaded", byPath: Object.fromEntries(lookup.byPath) };

export const fileChangesLookupFromJson = (
  json: FileChangesLookupJson,
): FileChangesLookup =>
  json.kind === "unavailable"
    ? json
    : { kind: "loaded", byPath: new Map(Object.entries(json.byPath)) };

/** Strip a leading slash so `/src/a.ts` and `src/a.ts` hit the same map key. */
export const normalizeRepoPath = (path: string): string =>
  path.replace(/^\/+/, "");
