import { Transform } from "stream";

const ZSTD_FRAME_MAGIC = 0xfd2fb528;
/** Magic number plus the frame header descriptor, which sizes the rest. */
const FRAME_HEADER_PREFIX_BYTES = 5;
const BLOCK_HEADER_BYTES = 3;
const CHECKSUM_BYTES = 4;
const RLE_BLOCK = 1;
const RESERVED_BLOCK = 3;

type FrameState =
  | { kind: "header"; part: "prefix" | "rest" | "block"; needed: number }
  | { kind: "skip"; bytes: number; next: "block" | "checksum" | "done" }
  | { kind: "done" };

/**
 * Walks one zstd frame's frame and block headers (RFC 8878 section 3.1.1)
 * without decompressing, so callers can find exactly where the frame ends.
 */
export class ZstdFrameWalker {
  private state: FrameState = {
    kind: "header",
    part: "prefix",
    needed: FRAME_HEADER_PREFIX_BYTES,
  };
  private header = Buffer.alloc(0);
  private hasChecksum = false;
  private contentBlocks = 0;

  get isDone(): boolean {
    this.settle();
    return this.state.kind === "done";
  }

  /** True once a block with content was seen; an empty frame has none. */
  get hasContent(): boolean {
    return this.contentBlocks > 0;
  }

  /**
   * Reads `chunk` from `offset` up to the end of the frame, and returns how
   * many bytes it read. Fewer than offered means the frame ended in `chunk`.
   */
  consume(chunk: Buffer, offset = 0): number {
    let position = offset;
    this.settle();
    while (position < chunk.length && this.state.kind !== "done") {
      if (this.state.kind === "skip") {
        const skipped = Math.min(this.state.bytes, chunk.length - position);
        position += skipped;
        this.state = { ...this.state, bytes: this.state.bytes - skipped };
      } else {
        const take = Math.min(
          this.state.needed - this.header.length,
          chunk.length - position,
        );
        this.header = Buffer.concat([
          this.header,
          chunk.subarray(position, position + take),
        ]);
        position += take;
        if (this.header.length === this.state.needed) {
          const bytes = this.header;
          this.header = Buffer.alloc(0);
          this.state = this.onHeader(this.state.part, bytes);
        }
      }
      this.settle();
    }
    return position - offset;
  }

  /** Leaves a finished skip, so `done` is reached without more input. */
  private settle(): void {
    while (this.state.kind === "skip" && this.state.bytes === 0) {
      this.state =
        this.state.next === "block"
          ? blockHeaderState()
          : this.state.next === "checksum" && this.hasChecksum
            ? { kind: "skip", bytes: CHECKSUM_BYTES, next: "done" }
            : { kind: "done" };
    }
  }

  private onHeader(
    part: "prefix" | "rest" | "block",
    bytes: Buffer,
  ): FrameState {
    switch (part) {
      case "prefix": {
        if (bytes.readUInt32LE(0) !== ZSTD_FRAME_MAGIC) {
          throw new Error("zstd archive doesn't start with a zstd frame");
        }
        const descriptor = bytes.readUInt8(4);
        this.hasChecksum = (descriptor & 0x04) !== 0;
        return {
          kind: "header",
          part: "rest",
          needed: frameHeaderRestBytes(descriptor),
        };
      }
      case "rest": {
        return blockHeaderState();
      }
      case "block": {
        const blockHeader = bytes.readUIntLE(0, BLOCK_HEADER_BYTES);
        const isLastBlock = (blockHeader & 1) === 1;
        const blockType = (blockHeader >> 1) & 0b11;
        const blockSize = blockHeader >> 3;
        if (blockType === RESERVED_BLOCK) {
          throw new Error("zstd archive has a reserved block type");
        }
        if (blockSize > 0) {
          this.contentBlocks++;
        }
        return {
          kind: "skip",
          bytes: blockType === RLE_BLOCK ? 1 : blockSize,
          next: isLastBlock ? "checksum" : "block",
        };
      }
    }
  }
}

const blockHeaderState = (): FrameState => ({
  kind: "header",
  part: "block",
  needed: BLOCK_HEADER_BYTES,
});

/**
 * Passes zstd bytes through unchanged, and fails unless they are exactly one
 * complete zstd frame.
 *
 * Node's decoder neither reports a frame that is cut short (it emits what it
 * has and ends cleanly) nor reads past the first frame, so either would
 * otherwise decode to a tar that looks complete but is missing files.
 */
export const createZstdSingleFrameCheck = (): Transform => {
  const walker = new ZstdFrameWalker();
  return new Transform({
    transform(chunk: Buffer, _encoding, callback) {
      try {
        if (walker.consume(chunk) < chunk.length) {
          throw new Error("zstd archive has bytes after its first frame");
        }
        callback(null, chunk);
      } catch (error) {
        callback(error as Error);
      }
    },
    flush(callback) {
      callback(
        walker.isDone
          ? null
          : new Error("zstd archive ends before the end of its frame"),
      );
    },
  });
};

/**
 * Keeps only the first zstd frame of a compressor's output.
 *
 * Node's zstd compressor can append an empty frame after the real one (for
 * example when the last output fills its buffer exactly), which the archive
 * readers would reject. Anything after the first frame must be empty frames;
 * real content there throws rather than being dropped.
 */
export class ZstdFirstFrameFilter {
  private readonly first = new ZstdFrameWalker();
  private trailing: ZstdFrameWalker | undefined = undefined;

  /** Returns the part of `chunk` that belongs to the first frame. */
  push(chunk: Buffer): Buffer {
    const kept = this.first.isDone ? 0 : this.first.consume(chunk);
    let offset = kept;
    while (offset < chunk.length) {
      this.trailing ??= new ZstdFrameWalker();
      offset += this.trailing.consume(chunk, offset);
      if (this.trailing.hasContent) {
        throw new Error("zstd compressor wrote a second frame with content");
      }
      if (this.trailing.isDone) {
        this.trailing = undefined;
      }
    }
    return chunk.subarray(0, kept);
  }

  /** Throws unless the first frame, and any empty frame after it, ended. */
  assertComplete(): void {
    if (!this.first.isDone || this.trailing !== undefined) {
      throw new Error("zstd compressor output ends inside a frame");
    }
  }
}

/** Frame header bytes after the descriptor, from the descriptor's flags. */
const frameHeaderRestBytes = (descriptor: number): number => {
  const singleSegment = (descriptor & 0x20) !== 0;
  const windowDescriptorBytes = singleSegment ? 0 : 1;
  const dictionaryIdBytes = [0, 1, 2, 4][descriptor & 0b11];
  const contentSizeBytes = [singleSegment ? 1 : 0, 2, 4, 8][descriptor >> 6];
  return windowDescriptorBytes + dictionaryIdBytes + contentSizeBytes;
};
