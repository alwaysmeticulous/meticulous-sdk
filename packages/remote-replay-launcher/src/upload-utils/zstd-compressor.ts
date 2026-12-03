import { once } from "events";
import {
  createZstdCompressStream,
  ZstdFirstFrameFilter,
} from "@alwaysmeticulous/common";

/** Output buffer size; matches the uploader's smallest part sizes better than zlib's 16KiB. */
const OUTPUT_CHUNK_SIZE = 1024 * 1024;

export interface ZstdCompressorOptions {
  /**
   * Receives compressed bytes in order. May return a promise to apply
   * backpressure: no more output is read until it settles.
   */
  onOutput: (compressed: Buffer) => void | Promise<void>;
  level: number;
}

/**
 * Compresses a byte stream into one zstd frame on libuv's thread pool, with
 * the same `write` / `end` / `destroy` shape as {@link ParallelDeflater}.
 *
 * The output must stay a single frame: Node's zstd decoder, which reads these
 * archives, stops at the end of the first frame. That rules out compressing
 * segments in parallel the way `ParallelDeflater` does, and Node's built-in
 * multithreaded zstd (`ZSTD_c_nbWorkers`) fails when used as a stream.
 * Node can also append an empty frame after the real one (depending on how
 * the last input and output line up), so output after the first frame is
 * dropped once it is confirmed empty.
 */
export class ZstdCompressor {
  private readonly stream: ReturnType<typeof createZstdCompressStream>;
  private readonly finished: Promise<void>;
  private outputChain: Promise<void> = Promise.resolve();
  private readonly firstFrame = new ZstdFirstFrameFilter();

  constructor(options: ZstdCompressorOptions) {
    this.stream = createZstdCompressStream({
      level: options.level,
      chunkSize: OUTPUT_CHUNK_SIZE,
    });
    this.stream.on("data", (compressed: Buffer) => {
      this.stream.pause();
      this.outputChain = this.outputChain
        .then(() => {
          const kept = this.firstFrame.push(compressed);
          return kept.length > 0 ? options.onOutput(kept) : undefined;
        })
        .then(
          () => {
            this.stream.resume();
          },
          (error: unknown) => {
            this.stream.destroy(
              error instanceof Error ? error : new Error(String(error)),
            );
          },
        );
    });
    this.finished = once(this.stream, "end").then(() => undefined);
    // Awaited in `end`; this only stops an early failure from being reported
    // as an unhandled rejection before then.
    this.finished.catch(() => undefined);
  }

  /**
   * Adds input. Returns a promise only when the caller should wait before
   * writing more.
   */
  write(chunk: Buffer): Promise<void> | undefined {
    if (this.stream.destroyed) {
      throw this.stream.errored ?? new Error("ZstdCompressor is destroyed");
    }
    if (this.stream.write(chunk)) {
      return undefined;
    }
    return once(this.stream, "drain").then(() => undefined);
  }

  /** Compresses any remaining input and waits until all output is emitted. */
  async end(): Promise<void> {
    this.stream.end();
    await this.finished;
    await this.outputChain;
    this.firstFrame.assertComplete();
  }

  async destroy(): Promise<void> {
    this.stream.destroy();
    await this.outputChain;
  }
}
