import { readFile, realpath, stat } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { readHunks, readLineRange, truncateToBytes } from "./bounded-reads";
import { withoutUnservablePaths } from "./content-filters";
import { hasSymlinkComponent, pathsThroughSymlinks } from "./symlinks";
import { normalizeRepoPath, type FileChangesLookup } from "./file-changes";
import {
  type RawSearchMatch,
  RipgrepSearchError,
  searchWithRipgrep,
  truncateLine,
} from "./ripgrep-search";
import {
  exactPathspec,
  isCommittablePath,
  isNotFound,
  isTrackedPath,
  listCommittablePaths,
  listUntrackedPaths,
  runGit,
  parseNameStatus,
  RAW_DIFF_OPTIONS,
} from "./run-command";
import {
  normalizeSearchPath,
  ripgrepSearchPaths,
  type ServableSnapshot,
  toServableSnapshot,
} from "./search-paths";
import { asBadRequest, compileSearchPattern } from "./search-request";
import { searchWithoutRipgrep } from "./fallback-search";
import { isSecretPath } from "./secret-paths";
import type {
  AgenticChangedFile,
  AgenticRepoSearchMatch,
  SourceBackend,
  SourceSearchResult,
  SourceTreeEntry,
} from "./source-backend";

const DEFAULT_MAX_MATCHES = 100;
const MAX_SOURCE_FILES = 100_000;
/** Comfortably above the CLI connector's response limit, which shortens diffs further. */
const MAX_FILE_CHANGES_BYTES = 16 * 1024 * 1024;
const SNAPSHOT_MAX_AGE_MS = 5_000;

export interface SearchLimits {
  /** How long one search may run before it is stopped. */
  timeoutMs: number;
  /** Matches seen, served or not, after which a search stops as truncated. */
  maxScannedMatches: number;
}

const DEFAULT_SEARCH_LIMITS: SearchLimits = {
  timeoutMs: 20_000,
  maxScannedMatches: 10_000,
};

export class LocalSourceBackend implements SourceBackend {
  private fileChangesPromise: Promise<FileChangesLookup> | undefined;
  private fileChangesAtMs = 0;
  private servablePathsPromise: Promise<Set<string>> | undefined;
  private refusedPaths = new Set<string>();
  private snapshot:
    | { promise: Promise<ServableSnapshot>; takenAtMs: number }
    | undefined;
  private readonly searchLimits: SearchLimits;

  constructor(
    private readonly rootDir: string,
    private readonly baseRef = "HEAD",
    private readonly searchCommand = "rg",
    searchLimits: Partial<SearchLimits> = {},
  ) {
    this.searchLimits = { ...DEFAULT_SEARCH_LIMITS, ...searchLimits };
  }

  async changedFiles(): Promise<{ files: AgenticChangedFile[] }> {
    const [diffOutput, untracked] = await Promise.all([
      runGit(this.rootDir, [
        "diff",
        "--name-status",
        "--no-renames",
        ...RAW_DIFF_OPTIONS,
        "-z",
        this.baseRef,
      ]),
      listUntrackedPaths(this.rootDir),
    ]);
    const files = parseNameStatus(diffOutput);
    const knownPaths = new Set(files.map(({ filename }) => filename));
    for (const filename of untracked) {
      if (!knownPaths.has(filename)) {
        files.push({ filename, status: "added" });
      }
    }
    const servable = new Set(
      await withoutUnservablePaths(
        this.rootDir,
        files.map(({ filename }) => filename),
      ),
    );
    return { files: files.filter(({ filename }) => servable.has(filename)) };
  }

  /**
   * The untracked files git would commit that the run serves, whole: often
   * scratch files the developer didn't mean to share.
   */
  async untrackedFiles(): Promise<string[]> {
    return withoutUnservablePaths(
      this.rootDir,
      await listUntrackedPaths(this.rootDir),
    );
  }

  fileChanges() {
    if (
      this.fileChangesPromise == null ||
      Date.now() - this.fileChangesAtMs > SNAPSHOT_MAX_AGE_MS
    ) {
      this.fileChangesAtMs = Date.now();
      this.fileChangesPromise = this.loadFileChanges().catch((error) => {
        this.fileChangesAtMs = 0;
        throw error;
      });
    }
    return this.fileChangesPromise;
  }

  async readFile(input: {
    path: string;
    startLine?: number;
    endLine?: number;
    maxBytes?: number;
  }) {
    const { startLine, endLine, maxBytes } = input;
    if (startLine != null && endLine != null && endLine < startLine) {
      throw asBadRequest(
        new Error("endLine must be greater than or equal to startLine"),
      );
    }
    const absolutePath = this.absolutePath(input.path);
    if (!(await this.isServable(input.path))) {
      return { kind: "missing" as const };
    }
    let sizeBytes: number;
    try {
      const stats = await stat(absolutePath);
      if (!stats.isFile()) {
        return { kind: "missing" as const };
      }
      sizeBytes = stats.size;
    } catch (error) {
      if (isNotFound(error)) {
        return { kind: "missing" as const };
      }
      throw error;
    }
    const range = await readLineRange(
      absolutePath,
      (startLine ?? 1) - 1,
      endLine ?? Infinity,
      maxBytes,
    );
    if (
      startLine != null &&
      range.lineCount != null &&
      startLine > range.lineCount
    ) {
      throw asBadRequest(
        new Error(
          `startLine ${startLine} exceeds the file's ${range.lineCount} lines`,
        ),
      );
    }
    return {
      kind: "found" as const,
      ...truncateToBytes(range.content, maxBytes),
      sizeBytes,
    };
  }

  async searchCode(input: {
    pattern: string;
    paths?: string[];
    caseInsensitive?: boolean;
    contextLines?: number;
    maxMatches?: number;
  }): Promise<SourceSearchResult> {
    const requested = (input.paths ?? ["."]).map(normalizeSearchPath);
    requested.forEach((path) => this.absolutePath(path));
    const snapshot = await this.servableSnapshot();
    const maxMatches = input.maxMatches ?? DEFAULT_MAX_MATCHES;
    const contextLines = input.contextLines ?? 0;
    const paths = await ripgrepSearchPaths(this.rootDir, requested, snapshot);
    if (paths.length === 0) {
      return { matches: [], truncated: false };
    }
    let found: { matches: RawSearchMatch[]; truncated: boolean };
    try {
      found = await searchWithRipgrep({
        command: this.searchCommand,
        cwd: this.rootDir,
        args: [
          "--json",
          "--hidden",
          "--glob",
          "!.git",
          ...(input.caseInsensitive ? ["--ignore-case"] : []),
          "--regexp",
          input.pattern,
        ],
        paths,
        isServable: (path) => snapshot.files.has(path),
        maxMatches,
        maxScannedMatches: this.searchLimits.maxScannedMatches,
        timeoutMs: this.searchLimits.timeoutMs,
      });
    } catch (error) {
      if (!isNotFound(error)) {
        if (
          !(error instanceof RipgrepSearchError) ||
          error.reason === "failed"
        ) {
          // Report an invalid pattern, but never ripgrep's own output.
          compileSearchPattern(input.pattern, input.caseInsensitive);
        }
        throw asBadRequest(
          error instanceof RipgrepSearchError
            ? error
            : new RipgrepSearchError("failed"),
        );
      }
      found = await searchWithoutRipgrep({
        pattern: input.pattern,
        caseInsensitive: input.caseInsensitive,
        files: snapshot.files,
        paths: requested,
        absolutePath: (path) => this.absolutePath(path),
        maxMatches,
        timeoutMs: this.searchLimits.timeoutMs,
      });
    }
    return this.buildSearchResult(found, contextLines);
  }

  async listDir(input: {
    path?: string;
    recursive?: boolean;
    maxEntries?: number;
  }): Promise<{ entries: SourceTreeEntry[]; truncated: boolean }> {
    const requestedPath = normalizeRepoPath(input.path ?? "").replace(
      /\/+$/,
      "",
    );
    this.absolutePath(requestedPath);
    const prefix = requestedPath === "" ? "" : `${requestedPath}/`;
    const entries = new Map<string, SourceTreeEntry>();
    for (const file of await this.servableSourcePaths()) {
      if (!file.startsWith(prefix)) {
        continue;
      }
      const rest = file.slice(prefix.length);
      if (rest === "") {
        continue;
      }
      if (input.recursive) {
        entries.set(file, { path: file, type: "blob" });
        continue;
      }
      const [first, ...remaining] = rest.split("/");
      const path = `${prefix}${first}`;
      entries.set(path, {
        path,
        type: remaining.length === 0 ? "blob" : "tree",
      });
    }
    const sorted = [...entries.values()].sort((a, b) =>
      a.path.localeCompare(b.path),
    );
    const maxEntries = input.maxEntries ?? sorted.length;
    return {
      entries: sorted.slice(0, maxEntries),
      truncated: sorted.length > maxEntries,
    };
  }

  async listSourceFiles() {
    const paths = await this.servableSourcePaths();
    return {
      paths: paths.slice(0, MAX_SOURCE_FILES),
      truncated: paths.length > MAX_SOURCE_FILES,
    };
  }

  private async loadFileChanges() {
    const { files } = await this.changedFiles();
    const byPath = new Map<string, string>();
    let remainingBytes = MAX_FILE_CHANGES_BYTES;
    for (const { filename, status } of files) {
      const untracked =
        status === "added" && !(await isTrackedPath(this.rootDir, filename));
      const { hunks, bytes } = await readHunks({
        cwd: this.rootDir,
        args: untracked
          ? [
              "diff",
              "--no-index",
              "--binary",
              ...RAW_DIFF_OPTIONS,
              "--",
              "/dev/null",
              filename,
            ]
          : [
              "diff",
              "--binary",
              ...RAW_DIFF_OPTIONS,
              this.baseRef,
              "--",
              ...exactPathspec(filename),
            ],
        // `git diff --no-index` exits 1 when the files differ.
        allowedExitCodes: untracked ? [0, 1] : [0],
        budgetBytes: remainingBytes,
      });
      remainingBytes -= bytes;
      byPath.set(normalizeRepoPath(filename), hunks);
    }
    return { kind: "loaded" as const, byPath };
  }

  private async buildSearchResult(
    found: { matches: RawSearchMatch[]; truncated: boolean },
    contextLines: number,
  ): Promise<SourceSearchResult> {
    const contents = new Map<string, string[]>();
    const matches: AgenticRepoSearchMatch[] = [];
    for (const match of found.matches) {
      let lines = contents.get(match.path);
      if (lines == null) {
        lines = (await readFile(this.absolutePath(match.path), "utf8"))
          .split("\n")
          .map(truncateLine);
        contents.set(match.path, lines);
      }
      matches.push({
        ...match,
        before: lines.slice(
          Math.max(0, match.lineNumber - contextLines - 1),
          match.lineNumber - 1,
        ),
        after: lines.slice(match.lineNumber, match.lineNumber + contextLines),
      });
    }
    return { matches, truncated: found.truncated };
  }

  /**
   * The listed paths `readFile` serves, in listing order. Only a path through
   * a symlink can be refused, so only those get the full check.
   */
  private async servableSourcePaths(): Promise<string[]> {
    const paths = await this.sourcePaths();
    const listed = new Set(paths);
    const throughSymlinks = await pathsThroughSymlinks(this.rootDir, paths);
    const servable = await Promise.all(
      throughSymlinks.map((path) =>
        this.isServable(path, (candidate) => listed.has(candidate)),
      ),
    );
    const refused = new Set(throughSymlinks.filter((_, i) => !servable[i]));
    return paths.filter((path) => !refused.has(path));
  }

  /**
   * What a search may read, shared by the searches of the last few seconds so
   * a burst of them lists the repository once. A match is served only if it
   * is here, so serving it costs the same whatever the match.
   */
  private servableSnapshot(): Promise<ServableSnapshot> {
    const now = Date.now();
    if (
      this.snapshot == null ||
      now - this.snapshot.takenAtMs > SNAPSHOT_MAX_AGE_MS
    ) {
      const promise = this.servableSourcePaths().then(toServableSnapshot);
      const snapshot = { promise, takenAtMs: now };
      this.snapshot = snapshot;
      promise.catch(() => {
        if (this.snapshot === snapshot) {
          this.snapshot = undefined;
        }
      });
    }
    return this.snapshot.promise;
  }

  private async sourcePaths(): Promise<string[]> {
    const sourcePaths = await withoutUnservablePaths(
      this.rootDir,
      await listCommittablePaths(this.rootDir),
    );
    this.servablePathsPromise = Promise.resolve(new Set(sourcePaths));
    this.refusedPaths = new Set();
    return sourcePaths;
  }

  /**
   * Only files git would commit are served, as repo-server serves only the
   * pushed tree: never ignored files such as `.env.local`, nor secrets such as
   * an unignored `.env` ({@link isSecretPath}), nor a file whose checkout a
   * filter driver such as git-crypt decrypts, and never a path
   * through a symlink (the file itself or any directory above it) unless the
   * path it resolves to is servable too, so a link can't reach an ignored
   * file or lead out of the repository.
   */
  private async isServable(
    path: string,
    isListed = (candidate: string): boolean | Promise<boolean> =>
      this.isListed(candidate),
  ): Promise<boolean> {
    const normalized = normalizeRepoPath(path);
    const absolutePath = this.absolutePath(normalized);
    if (!(await isListed(normalized))) {
      return false;
    }
    let throughSymlink: boolean;
    let target: string;
    try {
      const [symlinked, real, root] = await Promise.all([
        hasSymlinkComponent(this.rootDir, normalized),
        realpath(absolutePath),
        realpath(this.rootDir),
      ]);
      throughSymlink = symlinked;
      target = relative(root, real);
    } catch (error) {
      if (isNotFound(error)) {
        return false;
      }
      throw error;
    }
    if (
      target === ".." ||
      target.startsWith(`..${sep}`) ||
      isAbsolute(target)
    ) {
      return false;
    }
    // Only a path through a symlink is compared by its resolved name: a
    // regular file's on-disk spelling (case, Unicode form) can differ from
    // the one git lists.
    return (
      !throughSymlink ||
      (target !== "" && isListed(target.split(sep).join("/")))
    );
  }

  /** Whether git would commit `path`, including files created since listing. */
  private async isListed(path: string): Promise<boolean> {
    if (isSecretPath(path)) {
      return false;
    }
    this.servablePathsPromise ??= this.sourcePaths().then(
      (paths) => new Set(paths),
    );
    const servablePaths = await this.servablePathsPromise;
    if (servablePaths.has(path)) {
      return true;
    }
    if (this.refusedPaths.has(path)) {
      return false;
    }
    const listed =
      (await isCommittablePath(this.rootDir, path)) &&
      (await withoutUnservablePaths(this.rootDir, [path])).length === 1;
    if (listed) {
      servablePaths.add(path);
    } else {
      this.refusedPaths.add(path);
    }
    return listed;
  }

  private absolutePath(path: string): string {
    const normalized = normalizeRepoPath(path);
    const absolute = resolve(this.rootDir, normalized);
    const root = resolve(this.rootDir);
    if (absolute !== root && !absolute.startsWith(`${root}${sep}`)) {
      throw new Error(`Path is outside the repository: ${path}`);
    }
    return absolute;
  }
}
