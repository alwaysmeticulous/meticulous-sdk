import type { FileChangesLookup } from "./file-changes";

export interface AgenticChangedFile {
  filename: string;
  status?: string;
  /** Present only when the project declares a path scope and this file is outside it. */
  outOfProjectScope?: boolean;
  /**
   * Present only when change analysis leaves this file out of the preplan as
   * another application's: outside the project's monorepo path lists, and
   * neither a lockfile nor a build input. A narrower subset of
   * `outOfProjectScope`, which the root planner only labels: these files are
   * safe to drop because no app under test is built from them.
   */
  outOfPreplanScope?: boolean;
}

/**
 * Why a changed-file listing has no files. `no-pull-request`: the commit has
 * no pull request, so there is no diff by design; `no-base`: the pull request
 * has no resolvable base; `diff-unavailable`: the diff could not be read, or
 * the PR lookup was inconclusive (several PRs, skip label, provider error);
 * `source-access-disabled`: the project or deployment withholds source.
 */
export type AgenticChangedFilesUnavailableReason =
  | "no-pull-request"
  | "no-base"
  | "diff-unavailable"
  | "source-access-disabled";

export interface AgenticRepoSearchMatch {
  path: string;
  lineNumber: number;
  line: string;
  before: string[];
  after: string[];
}

export interface SourceFileResult {
  kind: "found" | "missing";
  content?: string;
  truncated?: boolean;
  sizeBytes?: number;
  reason?: "blobUnavailable";
}

export interface SourceSearchResult {
  matches: AgenticRepoSearchMatch[];
  truncated: boolean;
}

export interface SourceTreeEntry {
  path: string;
  type: "blob" | "tree" | "commit";
}

export interface SourceBackend {
  changedFiles: () => Promise<{
    files: AgenticChangedFile[] | null;
    unavailableReason?: AgenticChangedFilesUnavailableReason;
  }>;
  fileChanges: () => Promise<FileChangesLookup>;
  readFile: (input: {
    path: string;
    startLine?: number;
    endLine?: number;
    maxBytes?: number;
  }) => Promise<SourceFileResult>;
  searchCode: (input: {
    pattern: string;
    paths?: string[];
    caseInsensitive?: boolean;
    contextLines?: number;
    maxMatches?: number;
  }) => Promise<SourceSearchResult>;
  listDir: (input: {
    path?: string;
    recursive?: boolean;
    maxEntries?: number;
  }) => Promise<{ entries: SourceTreeEntry[]; truncated: boolean }>;
  listSourceFiles: () => Promise<{ paths: string[]; truncated: boolean }>;
}
