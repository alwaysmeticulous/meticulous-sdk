import type {
  SourceRequestMessage,
  SourceResponseMessage,
} from "@alwaysmeticulous/agent-swarm-relay-protocol";
import {
  type FileChangesLookupJson,
  fileChangesLookupToJson,
  type SourceBackend,
} from "@alwaysmeticulous/local-source";
import { createSourceFilePager } from "./source-file-pages";

/**
 * Bounds on what one `source` request can return, on top of the
 * repository-only, read-only rules `LocalSourceBackend` already enforces.
 */
export const SOURCE_LIMITS = {
  maxReadBytes: 512 * 1024,
  maxSearchMatches: 500,
  maxSearchContextLines: 20,
  maxListEntries: 5_000,
  /** Leaves headroom under the relay's 2 MiB message limit. */
  maxResponseBytes: 1_900_000,
  /** Requests served at once; the rest wait their turn. */
  maxConcurrentRequests: 8,
  /** Requests waiting beyond which more are refused as busy, to be retried. */
  maxQueuedRequests: 64,
} as const;

/**
 * Answers the worker's `source` requests from the local checkout. Every
 * method is read-only, and the backend serves only files git would commit
 * under the repository root.
 */
export const createSourceRequestHandler = ({
  backend,
  log,
  maxConcurrentRequests = SOURCE_LIMITS.maxConcurrentRequests,
  maxQueuedRequests = SOURCE_LIMITS.maxQueuedRequests,
}: {
  backend: SourceBackend;
  /** Every path read, search and listing, for `--verbose`. */
  log?: (line: string) => void;
  maxConcurrentRequests?: number;
  maxQueuedRequests?: number;
}) => {
  let active = 0;
  const waiting: (() => void)[] = [];
  const pageSourceFiles = createSourceFilePager({
    maxPageBytes: SOURCE_LIMITS.maxResponseBytes,
  });
  return async (
    request: SourceRequestMessage,
  ): Promise<SourceResponseMessage> => {
    if (active >= maxConcurrentRequests) {
      if (waiting.length >= maxQueuedRequests) {
        // `failed` is retried by the worker, unlike a refusal.
        return {
          type: "response",
          ok: false,
          error: {
            code: "failed",
            message: "The connector is busy with other source requests",
          },
        };
      }
      await new Promise<void>((resolve) => waiting.push(resolve));
    } else {
      active++;
    }
    try {
      return await serve(backend, pageSourceFiles, request, log);
    } finally {
      const next = waiting.shift();
      if (next == null) {
        active--;
      } else {
        next();
      }
    }
  };
};

type SourceFilePager = ReturnType<typeof createSourceFilePager>;

const serve = async (
  backend: SourceBackend,
  pageSourceFiles: SourceFilePager,
  request: SourceRequestMessage,
  log: ((line: string) => void) | undefined,
): Promise<SourceResponseMessage> => {
  log?.(describeRequest(request));
  let result: unknown;
  try {
    result = await callBackend(backend, pageSourceFiles, request);
  } catch (error) {
    return {
      type: "response",
      ok: false,
      error: backendError(error, request, log),
    };
  }
  const size = jsonBytes(result);
  if (size > SOURCE_LIMITS.maxResponseBytes) {
    const fitted = fitUnnarrowableResult(request, result, size);
    if (fitted != null) {
      log?.(
        `Source: shortened the ${request.method} result from ${size} bytes to fit the relay`,
      );
      return { type: "response", ok: true, result: fitted };
    }
    return {
      type: "response",
      ok: false,
      error: {
        code: "failed",
        message: `The ${request.method} result is ${size} bytes, over the connector's ${SOURCE_LIMITS.maxResponseBytes}-byte limit; narrow the request`,
      },
    };
  }
  return { type: "response", ok: true, result };
};

const callBackend = async (
  backend: SourceBackend,
  pageSourceFiles: SourceFilePager,
  request: SourceRequestMessage,
): Promise<unknown> => {
  switch (request.method) {
    case "changedFiles":
      return backend.changedFiles();
    case "fileChanges":
      return fileChangesLookupToJson(await backend.fileChanges());
    case "readFile":
      return backend.readFile({
        ...withoutUndefined(request.params),
        maxBytes: Math.min(
          request.params.maxBytes ?? SOURCE_LIMITS.maxReadBytes,
          SOURCE_LIMITS.maxReadBytes,
        ),
      });
    case "searchCode":
      return backend.searchCode({
        ...withoutUndefined(request.params),
        maxMatches: Math.min(
          request.params.maxMatches ?? SOURCE_LIMITS.maxSearchMatches,
          SOURCE_LIMITS.maxSearchMatches,
        ),
        ...(request.params.contextLines == null
          ? {}
          : {
              contextLines: Math.min(
                request.params.contextLines,
                SOURCE_LIMITS.maxSearchContextLines,
              ),
            }),
      });
    case "listDir":
      return backend.listDir({
        ...withoutUndefined(request.params),
        maxEntries: Math.min(
          request.params.maxEntries ?? SOURCE_LIMITS.maxListEntries,
          SOURCE_LIMITS.maxListEntries,
        ),
      });
    case "listSourceFiles":
      return request.params == null
        ? backend.listSourceFiles()
        : pageSourceFiles(backend, request.params.cursor);
  }
};

type SourceError = Extract<SourceResponseMessage, { ok: false }>["error"];

/**
 * Only the backend's own messages about the request reach the worker. Any
 * other error, such as a file system or git failure, can name absolute paths
 * or quote git's output, so the worker gets a generic message and the details
 * stay in the local log.
 */
const backendError = (
  error: unknown,
  request: SourceRequestMessage,
  log: ((line: string) => void) | undefined,
): SourceError => {
  const message = (
    error instanceof Error ? error.message : String(error)
  ).slice(0, 4096);
  if (isBadRequest(error)) {
    return { code: "bad-request", message };
  }
  if (message.startsWith("Path is outside the repository")) {
    return { code: "not-allowed", message };
  }
  log?.(`Source: the ${request.method} request failed: ${message}`);
  return { code: "failed", message: failedMessage(error, request) };
};

const ERROR_CODE_REASONS: Record<string, string> = {
  EACCES: "permission denied",
  EPERM: "permission denied",
  ENOENT: "not found",
  EISDIR: "is a directory",
  ENOTDIR: "not a directory",
  EMFILE: "too many open files",
  ENFILE: "too many open files",
};

const failedMessage = (
  error: unknown,
  request: SourceRequestMessage,
): string => {
  const code =
    typeof error === "object" && error != null
      ? (error as { code?: unknown }).code
      : undefined;
  const reason = typeof code === "string" ? ERROR_CODE_REASONS[code] : null;
  const path =
    request.method === "readFile" || request.method === "listDir"
      ? request.params.path
      : undefined;
  return `The ${request.method} request failed on the developer's machine${
    path == null ? "" : ` for ${path}`
  }${reason == null ? "" : `: ${reason}`}`;
};

/**
 * `LocalSourceBackend` marks a request it can't serve as asked, such as an
 * invalid pattern or a line range past the end of the file, with the shape of
 * an HTTP client's 400.
 */
const isBadRequest = (error: unknown): boolean => {
  if (typeof error !== "object" || error == null) {
    return false;
  }
  const response = (error as { response?: unknown }).response;
  return (
    typeof response === "object" &&
    response != null &&
    (response as { status?: unknown }).status === 400
  );
};

const jsonBytes = (value: unknown): number =>
  Buffer.byteLength(JSON.stringify(value) ?? "");

/**
 * `fileChanges` and an unpaged `listSourceFiles` take no parameters, so an
 * oversized result can't be narrowed by the worker: shorten it to fit
 * instead, or return null when that isn't possible.
 */
const fitUnnarrowableResult = (
  request: SourceRequestMessage,
  result: unknown,
  size: number,
): unknown => {
  switch (request.method) {
    case "fileChanges":
      return fitFileChanges(result as FileChangesLookupJson, size);
    case "listSourceFiles":
      return fitSourceFiles(result as { paths: string[]; truncated: boolean });
    default:
      return null;
  }
};

/**
 * Cuts the largest diffs down to their `@@` hunk headers until the lookup
 * fits, so every changed path and its edited line ranges still arrive. The
 * agents can read a cut file whole with `readFile`.
 */
const fitFileChanges = (
  lookup: FileChangesLookupJson,
  size: number,
): FileChangesLookupJson | null => {
  if (lookup.kind !== "loaded") {
    return null;
  }
  const byPath = { ...lookup.byPath };
  const largestFirst = Object.keys(byPath).sort(
    (a, b) => (byPath[b]?.length ?? 0) - (byPath[a]?.length ?? 0),
  );
  let remaining = size;
  for (const path of largestFirst) {
    if (remaining <= SOURCE_LIMITS.maxResponseBytes) {
      break;
    }
    const diff = byPath[path] ?? "";
    const headersOnly = hunkHeadersOf(diff);
    byPath[path] = headersOnly;
    remaining -= jsonBytes(diff) - jsonBytes(headersOnly);
  }
  return remaining <= SOURCE_LIMITS.maxResponseBytes
    ? { kind: "loaded", byPath }
    : null;
};

const hunkHeadersOf = (diff: string): string =>
  diff
    .split("\n")
    .filter((line) => line.startsWith("@@"))
    .join("\n");

/** Keeps the first paths that fit, and marks the listing truncated. */
const fitSourceFiles = (listing: {
  paths: string[];
  truncated: boolean;
}): { paths: string[]; truncated: boolean } => {
  const budget =
    SOURCE_LIMITS.maxResponseBytes - jsonBytes({ paths: [], truncated: true });
  const paths: string[] = [];
  let used = 0;
  for (const path of listing.paths) {
    const cost = jsonBytes(path) + 1;
    if (used + cost > budget) {
      break;
    }
    paths.push(path);
    used += cost;
  }
  return { paths, truncated: true };
};

type WithoutUndefined<T> = {
  [K in keyof T as undefined extends T[K] ? never : K]: T[K];
} & {
  [K in keyof T as undefined extends T[K] ? K : never]?: Exclude<
    T[K],
    undefined
  >;
};

/** Zod types optional fields as `T | undefined`; the backend's inputs don't accept `undefined`. */
const withoutUndefined = <T extends object>(value: T): WithoutUndefined<T> =>
  Object.fromEntries(
    Object.entries(value).filter(([, field]) => field !== undefined),
  ) as WithoutUndefined<T>;

const describeRequest = (request: SourceRequestMessage): string => {
  switch (request.method) {
    case "changedFiles":
      return "Source: listed changed files";
    case "fileChanges":
      return "Source: read the diff";
    case "readFile": {
      const { path, startLine, endLine } = request.params;
      const range =
        startLine == null && endLine == null
          ? ""
          : `:${startLine ?? 1}-${endLine ?? ""}`;
      return `Source: read ${path}${range}`;
    }
    case "searchCode":
      return `Source: searched for ${JSON.stringify(request.params.pattern)}${
        request.params.paths == null
          ? ""
          : ` in ${request.params.paths.join(", ")}`
      }`;
    case "listDir":
      return `Source: listed ${request.params.path ?? "/"}${request.params.recursive === true ? " recursively" : ""}`;
    case "listSourceFiles":
      return request.params?.cursor == null
        ? "Source: listed source files"
        : "Source: sent the next page of source files";
  }
};
