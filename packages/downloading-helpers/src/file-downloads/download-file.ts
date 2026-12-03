import { createWriteStream, existsSync } from "fs";
import { mkdir, rm, writeFile } from "fs/promises";
import { dirname, isAbsolute, relative, resolve } from "path";
import type { Readable, Stream } from "stream";
import { finished, Transform } from "stream";
import { pipeline } from "stream/promises";
import { promisify } from "util";
import type { InflateRaw as InflateRawStream } from "zlib";
import {
  constants as zlibConstants,
  createGunzip,
  createInflateRaw,
} from "zlib";
import axios from "axios";
import axiosRetry from "axios-retry";
import type { TarDeploymentArchiveType } from "@alwaysmeticulous/api";
import { createTarArchiveDecompression } from "@alwaysmeticulous/common";
import { InflateRaw } from "fast-zlib";
import pLimit from "p-limit";
import { Parser as TarParser, extract as tarExtract } from "tar";
import type {
  DownloadProgressBar,
  TrackedDownloadStream,
} from "./download-progress";
import { createDownloadProgressBar } from "./download-progress";
import { createPresignedUrlRetryConfig } from "./presigned-url-retry";
import { safeExtractZip } from "./safe-extract-zip";

const promisifiedFinished = promisify(finished);

/**
 * Larger buffer sizes reduce the number of syscalls and context switches
 * in the streaming pipeline, improving throughput for large (>1GB) files.
 */
const STREAMING_HIGH_WATER_MARK = 256 * 1024;

export interface DownloadFileOptions {
  firstDataTimeoutInMs?: number;
  downloadCompleteTimeoutInMs?: number;
  maxDownloadContentRetries?: number;
  downloadContentRetryDelay?: number;
  /** Defaults to true. Turn off for callers that download many small files. */
  showProgressBar?: boolean;
}

/**
 * Warning: this function is not thread safe. Do not try downloading a file to a path that may already be in use by another process.
 *
 * (for example most downloads are generally done at the test run level rather than the replay level)
 */
export const downloadFile = async (
  fileUrl: string,
  path: string,
  opts: DownloadFileOptions = {},
): Promise<void> => {
  // Using the same timeout as the standard client in meticulous-sdk/packages/client/src/client.ts
  const firstDataTimeoutInMs = opts.firstDataTimeoutInMs ?? 60_000;
  const downloadCompleteTimeoutInMs =
    opts.downloadCompleteTimeoutInMs ?? 120_000;
  const maxDownloadContentRetries = opts.maxDownloadContentRetries ?? 3;
  const downloadContentRetryDelay = opts.downloadContentRetryDelay ?? 1000;

  const client = axios.create({ timeout: firstDataTimeoutInMs });
  axiosRetry(
    client,
    createPresignedUrlRetryConfig({ shouldResetTimeout: true }),
  );
  const source = axios.CancelToken.source();

  const response = await client.request({
    method: "GET",
    url: fileUrl,
    responseType: "stream",
    cancelToken: source.token,
  });

  const contentLength = parseInt(
    String(response.headers["content-length"] ?? "0"),
    10,
  );

  const progressBar = createDownloadProgressBar({
    enabled: opts.showProgressBar ?? true,
  });
  const progress = progressBar.trackStream(contentLength);

  const writer = createWriteStream(path);
  (response.data as Stream).pipe(progress.stream).pipe(writer);
  const timeoutId = setTimeout(() => {
    const error = `Download timed out after ${downloadCompleteTimeoutInMs}ms`;
    source.cancel(error);
    writer.destroy(new Error(error));
  }, downloadCompleteTimeoutInMs);

  try {
    await promisifiedFinished(writer);
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    progressBar.stop();
  } catch (err) {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    progressBar.stop();

    await new Promise((resolve) => writer.close(resolve));

    if (existsSync(path)) {
      // If we errored at this stage and not earlier then we've likely already written to and corrupted the file,
      // so let's delete it.
      await rm(path);
    }

    if (maxDownloadContentRetries === 0) {
      throw err;
    }

    // Let's try again after a short delay
    await new Promise((resolve) =>
      setTimeout(resolve, downloadContentRetryDelay),
    );
    await downloadFile(fileUrl, path, {
      ...opts,
      firstDataTimeoutInMs,
      downloadCompleteTimeoutInMs,
      maxDownloadContentRetries: maxDownloadContentRetries - 1,
    });
  }
};

/**
 * Download a file from a URL and extract it to a directory.
 * The zip file will be deleted after extraction, keeping only the extracted files.
 * __Warning__: this function is not thread safe.
 *
 * @param fileUrl The URL of the file to download.
 * @param tmpZipFilePath The path to save the downloaded file. Do not try downloading a file to a
 * `tmpZipFilePath` that may already be in use by another process b/c this can corrupt the data.
 * @param extractPath The path to a directory which we will extract files from a gzip into.
 * Do not try extracting to a dir that may already be in use by another process b/c overlapping
 * file names can cause data corruption.
 * @param extractTimeoutInMs The timeout for the zip extraction, in milliseconds.
 * @param downloadFileOptions Options forwarded to the underlying {@link downloadFile} call.
 * @returns The list of the extracted files.
 */
export const downloadAndExtractFile: (
  fileUrl: string,
  tmpZipFilePath: string,
  extractPath: string,
  extractTimeoutInMs?: number,
  downloadFileOptions?: DownloadFileOptions,
) => Promise<string[]> = async (
  fileUrl,
  tmpZipFilePath,
  extractPath,
  extractTimeoutInMs = 300_000,
  downloadFileOptions = {},
) => {
  await downloadFile(fileUrl, tmpZipFilePath, downloadFileOptions);
  const entries: string[] = [];

  const abortController = new AbortController();
  const extractPromise = safeExtractZip(tmpZipFilePath, {
    dir: extractPath,
    onEntry: (entry) => entries.push(entry.fileName),
    signal: abortController.signal,
  });
  // The archive is deleted once extraction has stopped reading it, not when we
  // stop waiting for it. Deleting it on a timeout would race yauzl's own close
  // of the same file, and the entries still in flight would keep landing in
  // `extractPath` under a caller that has already been told this failed —
  // hence the abort, which stops the extraction rather than orphaning it.
  const removeArchive = extractPromise
    .catch(() => undefined)
    .then(() => rm(tmpZipFilePath, { force: true }))
    .catch(() => undefined);

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      extractPromise,
      new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          abortController.abort();
          reject(
            new Error(`Zip extraction timed out after ${extractTimeoutInMs}ms`),
          );
        }, extractTimeoutInMs);
      }),
    ]);
  } finally {
    clearTimeout(timeoutId);
  }
  await removeArchive;

  return entries;
};

export interface StreamDownloadAndExtractTarOptions {
  firstDataTimeoutInMs?: number;
  /** Caps each attempt, including the request's own retries. */
  totalTimeoutInMs?: number;
  /**
   * Retries of a first-data timeout, or of a failure after the response has
   * started: mid-stream, or while decompressing or extracting. Any other failed
   * request is retried with backoff by {@link createPresignedUrlRetryConfig}
   * instead, and not again here.
   */
  maxRetries?: number;
  /** Delay before each of the `maxRetries` retries. */
  retryDelay?: number;
  /**
   * Number of concurrent file writes to issue during extraction. Defaults to
   * `1` (strictly sequential, same behaviour as `tar.extract`).
   *
   * Raising this lets many `open`/`write`/`close` syscalls be in flight at
   * once, which is only meaningful when the destination filesystem has
   * non-trivial per-op latency (e.g. NFS / EFS over TLS). On local SSDs the
   * default of 1 is already fine.
   *
   * When > 1, the implementation switches from `tar.extract` to a `Parser`-
   * based path that buffers each entry body in memory and dispatches writes
   * via a concurrency-limited pool. Worst-case memory usage is bounded by
   * `extractConcurrency * max_entry_size` plus whatever is currently queued.
   */
  extractConcurrency?: number;
}

/**
 * Streams a raw-deflated tar blob from a URL directly through inflate and
 * tar extraction without writing the archive to disk first.
 *
 * This eliminates the temp file that the legacy `downloadAndExtractTar` used,
 * halving disk I/O and allowing download and extraction to overlap. Uses
 * fast-zlib for decompression and tuned buffer sizes for better throughput
 * on large (>1GB) files.
 *
 * Use this for blobs produced by `MultipartCompressingUploader` (raw deflate,
 * no gzip header). For gzip-wrapped tarballs (`tar.create({ gzip: true })`,
 * `tar -czf`, `Content-Encoding: gzip`) use {@link streamDownloadAndExtractTarGz}.
 *
 * __Warning__: this function is not thread safe. Do not extract to a
 * directory that may already be in use by another process.
 *
 * @param fileUrl The URL of the deflated tar blob to download.
 * @param extractPath The directory to extract tar entries into.
 * @param opts Timeout, retry, and buffer configuration.
 * @returns The list of extracted file paths.
 */
export const streamDownloadAndExtractTar = (
  fileUrl: string,
  extractPath: string,
  opts: StreamDownloadAndExtractTarOptions = {},
): Promise<string[]> =>
  streamDownloadAndExtractTarImpl(
    fileUrl,
    extractPath,
    createFastInflateRawStream,
    opts,
  );

/**
 * Same as {@link streamDownloadAndExtractTar} but expects a gzip-wrapped
 * tarball (the format produced by `tar.create({ gzip: true })`,
 * `tar -czf foo.tar.gz`, or any HTTP body served with
 * `Content-Encoding: gzip`).
 *
 * Uses Node's built-in `zlib.createGunzip()`; throughput is lower than the
 * raw-deflate path because gunzip runs on the libuv thread pool, but for the
 * sizes we use this on (customer-uploaded source archives, typically tens of
 * MB) it's fine.
 *
 * @param fileUrl The URL of the gzipped tar blob to download.
 * @param extractPath The directory to extract tar entries into.
 * @param opts Timeout, retry, and buffer configuration.
 * @returns The list of extracted file paths.
 */
export const streamDownloadAndExtractTarGz = (
  fileUrl: string,
  extractPath: string,
  opts: StreamDownloadAndExtractTarOptions = {},
): Promise<string[]> =>
  streamDownloadAndExtractTarImpl(
    fileUrl,
    extractPath,
    () => createGunzip({ chunkSize: STREAMING_HIGH_WATER_MARK }),
    opts,
  );

const streamDownloadAndExtractTarImpl = async (
  fileUrl: string,
  extractPath: string,
  decompressFactory: () => Transform,
  opts: StreamDownloadAndExtractTarOptions,
): Promise<string[]> => {
  const firstDataTimeoutInMs = opts.firstDataTimeoutInMs ?? 60_000;
  const totalTimeoutInMs = opts.totalTimeoutInMs ?? 3_600_000;
  const maxRetries = opts.maxRetries ?? 3;
  const retryDelay = opts.retryDelay ?? 1000;
  const extractConcurrency = Math.max(1, opts.extractConcurrency ?? 1);

  for (let attempt = 0; ; attempt++) {
    const abortController = new AbortController();
    const timeoutId = setTimeout(() => {
      abortController.abort(
        new Error(
          `Streaming download and extraction timed out after ${totalTimeoutInMs}ms`,
        ),
      );
    }, totalTimeoutInMs);
    let responseReceived = false;

    try {
      const client = axios.create({ timeout: firstDataTimeoutInMs });
      axiosRetry(
        client,
        createPresignedUrlRetryConfig({ shouldResetTimeout: true }),
      );

      await mkdir(extractPath, { recursive: true });

      const response = await client.request({
        method: "GET",
        url: fileUrl,
        responseType: "stream",
        signal: abortController.signal,
      });
      responseReceived = true;

      if (extractConcurrency > 1) {
        return await extractTarWithParallelWrites({
          sourceStream: response.data as Readable,
          extractPath,
          concurrency: extractConcurrency,
          abortSignal: abortController.signal,
          decompressFactory,
        });
      }

      const entries: string[] = [];
      await pipeline(
        response.data as Readable,
        decompressFactory(),
        tarExtract({
          cwd: extractPath,
          // Skip the per-entry `utimes` call. The asset server doesn't care
          // about mtime, and on high-latency filesystems this is one full RPC
          // saved per file.
          noMtime: true,
          onReadEntry: (entry) => entries.push(entry.path),
        }),
        { signal: abortController.signal },
      );

      return entries;
    } catch (error) {
      const wasAbortedBeforeCleanup = abortController.signal.aborted;
      const reasonBeforeCleanup = abortController.signal.reason;
      abortController.abort();
      await rm(extractPath, { recursive: true, force: true }).catch(() => {});

      if (
        !isRetriedByOuterLoop(error, responseReceived) ||
        attempt >= maxRetries
      ) {
        const errToThrow =
          wasAbortedBeforeCleanup && reasonBeforeCleanup instanceof Error
            ? reasonBeforeCleanup
            : error instanceof Error
              ? error
              : new Error(String(error));
        throw errToThrow;
      }

      await new Promise((resolve) => setTimeout(resolve, retryDelay));
    } finally {
      clearTimeout(timeoutId);
    }
  }
};

export interface StreamDownloadAndInflateTarOptions {
  firstDataTimeoutInMs?: number;
  /** Caps each attempt, including the request's own retries. */
  totalTimeoutInMs?: number;
  /**
   * Retries of a first-data timeout, or of a failure after the response has
   * started: mid-stream, or while inflating or writing. Any other failed
   * request is retried with backoff by {@link createPresignedUrlRetryConfig}
   * instead, and not again here.
   */
  maxRetries?: number;
  /** Delay before each of the `maxRetries` retries. */
  retryDelay?: number;
  /**
   * Bar to report compressed bytes into as they arrive. Pass the same bar to
   * several concurrent calls to render them as one aggregate bar; the caller
   * owns it and is responsible for stopping it.
   */
  progressBar?: DownloadProgressBar;
  /**
   * Inflate on libuv's thread pool (Node's async zlib) instead of
   * synchronously on the main thread. Set this when running many downloads
   * concurrently: synchronous inflate serializes all of them on one core,
   * while the thread pool inflates up to `UV_THREADPOOL_SIZE` (default 4)
   * streams at once. `inflateMs` is not measured in this mode and stays 0.
   */
  inflateOnThreadPool?: boolean;
  /**
   * How the blob is compressed. Defaults to `tar.d`. A `tar.zst` blob is
   * always decompressed on the thread pool, so `inflateMs` stays 0.
   */
  archiveType?: TarDeploymentArchiveType;
}

/**
 * Byte counts and decompression cost for a single
 * {@link streamDownloadAndInflateTar} call.
 *
 * By default inflation runs synchronously on the main thread, so comparing
 * `inflateMs` against the call's total wall time tells you whether a slow
 * download was decompression-bound (ratio near 1) or network-bound (ratio
 * near 0).
 *
 * Counts cover the attempt that succeeded only; a retried attempt starts from
 * zero.
 */
export interface InflateTarDownloadStats {
  /** Deflated bytes received over the wire. */
  compressedBytes: number;
  /** Bytes written to the output `.tar` after inflation. */
  inflatedBytes: number;
  /**
   * Cumulative wall time spent inside synchronous inflate calls. Always 0
   * with `inflateOnThreadPool`, where inflation happens off the main thread.
   */
  inflateMs: number;
}

/**
 * Streams a raw-deflated tar blob from a URL, inflates it, and writes the
 * result as a plain `.tar` file at `outputTarFilePath` — without extracting
 * any entries.
 *
 * This is useful when callers need to inspect or re-process the archive
 * themselves. The download and inflate steps are fully pipelined so the
 * inflated bytes are written as they arrive, with no intermediate temp file.
 *
 * __Warning__: this function is not thread safe. Do not write to a path that
 * may already be in use by another process.
 *
 * @param fileUrl The URL of the deflated tar blob to download.
 * @param outputTarFilePath Destination path for the inflated `.tar` file.
 * @param opts Timeout and retry configuration.
 * @returns Byte counts and decompression cost for the successful attempt.
 */
export const streamDownloadAndInflateTar = async (
  fileUrl: string,
  outputTarFilePath: string,
  opts: StreamDownloadAndInflateTarOptions = {},
): Promise<InflateTarDownloadStats> => {
  const firstDataTimeoutInMs = opts.firstDataTimeoutInMs ?? 60_000;
  const totalTimeoutInMs = opts.totalTimeoutInMs ?? 600_000;
  const maxRetries = opts.maxRetries ?? 3;
  const retryDelay = opts.retryDelay ?? 1000;

  for (let attempt = 0; ; attempt++) {
    const abortController = new AbortController();
    const timeoutId = setTimeout(() => {
      abortController.abort(
        new Error(
          `Streaming download and inflate timed out after ${totalTimeoutInMs}ms`,
        ),
      );
    }, totalTimeoutInMs);
    let progress: TrackedDownloadStream | undefined;
    let responseReceived = false;

    try {
      const client = axios.create({ timeout: firstDataTimeoutInMs });
      axiosRetry(
        client,
        createPresignedUrlRetryConfig({ shouldResetTimeout: true }),
      );

      await mkdir(dirname(outputTarFilePath), { recursive: true });

      const response = await client.request({
        method: "GET",
        url: fileUrl,
        responseType: "stream",
        signal: abortController.signal,
      });
      responseReceived = true;

      const stats: InflateTarDownloadStats = {
        compressedBytes: 0,
        inflatedBytes: 0,
        inflateMs: 0,
      };
      progress = opts.progressBar?.trackStream(
        parseInt(String(response.headers["content-length"] ?? "0"), 10),
      );
      const zstdDecompression =
        opts.archiveType === "tar.zst"
          ? createTarArchiveDecompression("tar.zst", {
              chunkSize: STREAMING_HIGH_WATER_MARK,
            })
          : undefined;
      const threadPoolInflate =
        zstdDecompression == null && opts.inflateOnThreadPool
          ? createThreadPoolInflateRawStream()
          : undefined;
      const output = createWriteStream(outputTarFilePath, {
        highWaterMark: STREAMING_HIGH_WATER_MARK,
      });
      await pipeline(
        [
          response.data as Readable,
          ...(progress ? [progress.stream] : []),
          ...(zstdDecompression?.transforms ?? [
            threadPoolInflate ?? createFastInflateRawStream(stats),
          ]),
          output,
        ],
        { signal: abortController.signal },
      );

      if (zstdDecompression) {
        stats.compressedBytes = zstdDecompression.compressedBytes();
        stats.inflatedBytes = output.bytesWritten;
      } else if (threadPoolInflate) {
        stats.compressedBytes = threadPoolInflate.bytesWritten;
        stats.inflatedBytes = output.bytesWritten;
      }
      return stats;
    } catch (error) {
      progress?.rollback();
      const wasAbortedBeforeCleanup = abortController.signal.aborted;
      const reasonBeforeCleanup = abortController.signal.reason;
      abortController.abort();
      await rm(outputTarFilePath, { force: true }).catch(() => {});

      if (
        !isRetriedByOuterLoop(error, responseReceived) ||
        attempt >= maxRetries
      ) {
        const errToThrow =
          wasAbortedBeforeCleanup && reasonBeforeCleanup instanceof Error
            ? reasonBeforeCleanup
            : error instanceof Error
              ? error
              : new Error(String(error));
        throw errToThrow;
      }

      await new Promise((resolve) => setTimeout(resolve, retryDelay));
    } finally {
      clearTimeout(timeoutId);
    }
  }
};

/**
 * axios-retry never retries a timed-out request (`ECONNABORTED`), so a
 * first-data timeout is left to the tar downloaders' outer loop. Other request
 * failures have already been retried with backoff.
 */
const isRetriedByOuterLoop = (
  error: unknown,
  responseReceived: boolean,
): boolean =>
  responseReceived ||
  (axios.isAxiosError(error) && error.code === "ECONNABORTED");

const DEFAULT_FILE_MODE = 0o644;

/**
 * Parallel-write tar extraction.
 *
 * We use `tar.Parser` (read-only) instead of `tar.extract` (unpack+write) so
 * we can own the file-write step. Each entry body is buffered in memory and
 * dispatched through a `p-limit` pool so that many `open`/`write`/`close`
 * syscalls can be in flight at once.
 *
 * Rationale: on local disks tar.extract is already fast because writes hit
 * the page cache at microsecond latency. On shared network filesystems
 * (EFS / NFS over TLS) each per-file syscall is a separate RPC with
 * millisecond RTT, and the serial pipeline in tar.extract caps throughput at
 * ~1/RTT files/sec. Fan-out here hides that latency.
 *
 * Memory: buffers at most `concurrency * max_entry_size` + pending-queue.
 * Per-parent-dir `mkdir` calls are memoized to avoid redundant RPCs.
 *
 * Non-File / non-Directory entries (symlinks, device files, pax headers)
 * are skipped — deployment asset archives don't contain them in practice.
 */
const extractTarWithParallelWrites = async ({
  sourceStream,
  extractPath,
  concurrency,
  abortSignal,
  decompressFactory,
}: {
  sourceStream: Readable;
  extractPath: string;
  concurrency: number;
  abortSignal: AbortSignal;
  decompressFactory: () => Transform;
}): Promise<string[]> => {
  const limit = pLimit(concurrency);
  const mkdirCache = new Set<string>();
  const pendingWrites: Promise<void>[] = [];
  const entries: string[] = [];
  let firstError: Error | null = null;

  const recordError = (err: unknown): void => {
    if (firstError == null) {
      firstError = err instanceof Error ? err : new Error(String(err));
    }
  };

  const throwIfAborted = (): void => {
    if (!abortSignal.aborted) {
      return;
    }
    const reason = abortSignal.reason;
    throw reason instanceof Error
      ? reason
      : new Error(String(reason ?? "aborted"));
  };

  const ensureDir = async (dir: string): Promise<void> => {
    if (mkdirCache.has(dir)) {
      return;
    }
    // fs.promises.mkdir doesn't accept an AbortSignal, so we settle for
    // refusing to issue new mkdirs once the outer timeout has fired.
    throwIfAborted();
    await mkdir(dir, { recursive: true });
    mkdirCache.add(dir);
  };
  mkdirCache.add(extractPath);

  const resolveSafeTarget = (entryPath: string): string | null => {
    const target = resolve(extractPath, entryPath);
    const rel = relative(extractPath, target);
    if (rel === "" || rel.startsWith("..") || isAbsolute(rel)) {
      return null;
    }
    return target;
  };

  const parser = new TarParser({
    onReadEntry: (entry) => {
      const target = resolveSafeTarget(entry.path);
      if (target == null) {
        entry.resume();
        return;
      }

      // Only record entries we're going to materialize on disk. The serial
      // `tar.extract` path's entries list reflects what's written, and callers
      // iterate it expecting every path to exist — symlinks, device nodes and
      // pax headers are silently skipped below, so they must not appear here.
      if (
        entry.type !== "Directory" &&
        entry.type !== "File" &&
        entry.type !== "OldFile" &&
        entry.type !== "ContiguousFile"
      ) {
        entry.resume();
        return;
      }

      entries.push(entry.path);

      if (entry.type === "Directory") {
        pendingWrites.push(
          // Swallow here (after recording) so the promise settles as
          // fulfilled. Re-throwing would leave an unhandled rejection sitting
          // in `pendingWrites` until `Promise.allSettled` runs after the
          // pipeline drains, which in Node 15+ terminates the process.
          // `firstError` is re-thrown below once all writes settle.
          limit(() => ensureDir(target)).catch((err) => {
            recordError(err);
          }),
        );
        entry.resume();
        return;
      }

      const chunks: Buffer[] = [];
      entry.on("data", (chunk: Buffer) => chunks.push(chunk));
      entry.on("error", (err) => recordError(err));
      entry.on("end", () => {
        const content = chunks.length === 1 ? chunks[0] : Buffer.concat(chunks);
        const mode =
          entry.mode != null && entry.mode > 0 ? entry.mode : DEFAULT_FILE_MODE;
        pendingWrites.push(
          // See the equivalent comment on the Directory branch above:
          // we must not let this reject or Node will kill the process with
          // an unhandled rejection before allSettled attaches a handler.
          limit(async () => {
            await ensureDir(dirname(target));
            // Passing the abort signal to writeFile means that if the outer
            // totalTimeoutInMs fires while writes are draining (common on
            // stalled EFS), the in-flight fs call rejects promptly instead
            // of blocking past the timeout window.
            await writeFile(target, content, { mode, signal: abortSignal });
          }).catch((err) => {
            recordError(err);
          }),
        );
      });
    },
  });

  await pipeline(sourceStream, decompressFactory(), parser, {
    signal: abortSignal,
  });

  // The pipeline resolves as soon as Parser has consumed all input bytes; the
  // file writes scheduled above may still be outstanding. Drain them before
  // returning so the caller sees a fully-materialized directory.
  //
  // We race the drain against the abort signal so that a totalTimeoutInMs
  // firing during the drain phase (e.g. stuck writes on EFS) bubbles out
  // promptly. Without this, `abortSignal` is only wired to the `pipeline`
  // call and has no effect on pending `writeFile`s that are queued in
  // `p-limit`, letting the function run past its timeout.
  await raceAgainstAbort(Promise.allSettled(pendingWrites), abortSignal).then(
    (settled) => {
      for (const result of settled) {
        if (result.status === "rejected") {
          recordError(result.reason);
        }
      }
    },
  );

  if (firstError != null) {
    throw firstError as Error;
  }

  return entries;
};

/**
 * Races `promise` against the abort signal, rejecting with the signal's
 * reason if it fires before the promise settles. Used to enforce an upper
 * bound on phases that can't otherwise be cancelled (e.g. a pool of
 * in-flight fs writes on a stalled network filesystem).
 */
const raceAgainstAbort = <T>(
  promise: Promise<T>,
  abortSignal: AbortSignal,
): Promise<T> => {
  if (abortSignal.aborted) {
    const reason = abortSignal.reason;
    return Promise.reject(
      reason instanceof Error ? reason : new Error(String(reason ?? "aborted")),
    );
  }
  return new Promise<T>((resolve, reject) => {
    const onAbort = (): void => {
      const reason = abortSignal.reason;
      reject(
        reason instanceof Error
          ? reason
          : new Error(String(reason ?? "aborted")),
      );
    };
    abortSignal.addEventListener("abort", onAbort, { once: true });
    promise.then(
      (value) => {
        abortSignal.removeEventListener("abort", onAbort);
        resolve(value);
      },
      (err) => {
        abortSignal.removeEventListener("abort", onAbort);
        reject(err instanceof Error ? err : new Error(String(err)));
      },
    );
  });
};

/**
 * Wraps fast-zlib's synchronous InflateRaw in a Transform stream with
 * a tuned highWaterMark for better large-file throughput.
 *
 * fast-zlib processes chunks synchronously via zlib's _processChunk, so the
 * time spent inflating can be measured; concurrent streams share the main
 * thread (see {@link createThreadPoolInflateRawStream} for the alternative).
 *
 * When `stats` is supplied, byte counts and inflate time are accumulated into
 * it as the stream runs, letting callers attribute a slow download between the
 * network and decompression.
 */
const createFastInflateRawStream = (
  stats?: InflateTarDownloadStats,
): Transform => {
  const inflate = new InflateRaw();
  let inflateClosed = false;
  const closeInflateOnce = (): void => {
    if (inflateClosed) {
      return;
    }
    inflateClosed = true;
    inflate.close();
  };
  return new Transform({
    highWaterMark: STREAMING_HIGH_WATER_MARK,
    transform(chunk: Buffer, _encoding: BufferEncoding, callback) {
      try {
        const startedAt = performance.now();
        const result = inflate.process(chunk);
        recordInflateStats(stats, startedAt, chunk.length, result.length);
        if (result.length > 0) {
          this.push(result);
        }
        callback();
      } catch (err) {
        callback(err as Error);
      }
    },
    flush(callback) {
      try {
        const startedAt = performance.now();
        const result = inflate.process(Buffer.alloc(0), zlibConstants.Z_FINISH);
        recordInflateStats(stats, startedAt, 0, result.length);
        if (result.length > 0) {
          this.push(result);
        }
        closeInflateOnce();
        callback();
      } catch (err) {
        callback(err as Error);
      }
    },
    destroy(_err, callback) {
      closeInflateOnce();
      callback(_err);
    },
  });
};

/**
 * Node's async raw inflate, which runs each chunk on libuv's thread pool.
 *
 * The output chunk size is raised from zlib's 16 KiB default to match the
 * pipeline's high-water mark: with 16 KiB chunks the per-chunk thread-pool
 * hop nearly doubled the CPU spent inflating a deployment archive, while at
 * 256 KiB it costs no more than the synchronous path.
 */
const createThreadPoolInflateRawStream = (): InflateRawStream =>
  createInflateRaw({ chunkSize: STREAMING_HIGH_WATER_MARK });

const recordInflateStats = (
  stats: InflateTarDownloadStats | undefined,
  inflateStartedAt: number,
  compressedBytes: number,
  inflatedBytes: number,
): void => {
  if (!stats) {
    return;
  }
  stats.inflateMs += performance.now() - inflateStartedAt;
  stats.compressedBytes += compressedBytes;
  stats.inflatedBytes += inflatedBytes;
};
