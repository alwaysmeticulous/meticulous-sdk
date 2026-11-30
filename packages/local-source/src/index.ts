export {
  fileChangesLookupFromJson,
  fileChangesLookupToJson,
  normalizeRepoPath,
  type FileChangesLookup,
  type FileChangesLookupJson,
} from "./file-changes";
export {
  resolveLocalGitState,
  resolveLocalRepoRoot,
  type LocalGitState,
} from "./git-state";
export { LocalSourceBackend } from "./local-source-backend";
export type {
  AgenticChangedFile,
  AgenticChangedFilesUnavailableReason,
  AgenticRepoSearchMatch,
  SourceBackend,
  SourceFileResult,
  SourceSearchResult,
  SourceTreeEntry,
} from "./source-backend";
