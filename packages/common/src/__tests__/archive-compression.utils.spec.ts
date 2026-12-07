import { randomBytes } from "crypto";
import { Readable, Writable } from "stream";
import { pipeline } from "stream/promises";
import * as zlib from "zlib";
import { describe, expect, it } from "vitest";
import {
  createTarArchiveDecompression,
  decompressZstd as decompressZstdBuffer,
  isZstdSupported,
} from "../archive-compression.utils";
import { ZstdFirstFrameFilter } from "../zstd-frame-check";

const zstdCompressSync = (input: Buffer): Buffer =>
  (
    zlib as unknown as { zstdCompressSync: (input: Buffer) => Buffer }
  ).zstdCompressSync(input);

const decompressZstd = async (
  archive: Buffer,
  readSize = 64 * 1024,
): Promise<Buffer> => {
  const chunks: Buffer[] = [];
  for (let offset = 0; offset < archive.length; offset += readSize) {
    chunks.push(archive.subarray(offset, offset + readSize));
  }
  const output: Buffer[] = [];
  await pipeline([
    Readable.from(chunks),
    ...createTarArchiveDecompression("tar.zst").transforms,
    new Writable({
      write(chunk: Buffer, _encoding, callback) {
        output.push(chunk);
        callback();
      },
    }),
  ]);
  return Buffer.concat(output);
};

// Node's zstd decoder ends cleanly on a cut-short frame and ignores frames
// after the first, so without a check these decode to a partial tar.
describe.skipIf(!isZstdSupported())("tar.zst decompression", () => {
  const input = Buffer.concat([
    randomBytes(400_000),
    Buffer.alloc(400_000, 7),
    Buffer.from("build ".repeat(50_000)),
  ]);
  const archive = zstdCompressSync(input);
  // Several 128 KiB zstd blocks but only a few KB compressed, so reading it a
  // byte at a time splits every header without being slow.
  const smallInput = Buffer.concat([
    Buffer.alloc(200_000, 7),
    Buffer.from("build ".repeat(40_000)),
    randomBytes(2_000),
  ]);
  const smallArchive = zstdCompressSync(smallInput);

  it("decodes a complete single-frame archive, however it is chunked", async () => {
    expect((await decompressZstd(archive)).equals(input)).toBe(true);
    expect((await decompressZstd(smallArchive, 1)).equals(smallInput)).toBe(
      true,
    );
  });

  it("rejects an archive cut short anywhere, instead of returning a partial tar", async () => {
    for (const length of [0, 4, 9, archive.length >> 1, archive.length - 1]) {
      await expect(decompressZstd(archive.subarray(0, length))).rejects.toThrow(
        "ends before the end of its frame",
      );
    }
  });

  it("rejects an archive with a second frame, instead of dropping its files", async () => {
    const secondFrame = zstdCompressSync(Buffer.from("more files"));
    await expect(
      decompressZstd(Buffer.concat([archive, secondFrame])),
    ).rejects.toThrow("after its first frame");
  });

  // The CLI uploads only what the filter keeps, so a trailing empty frame from
  // Node's compressor must never reach S3, and real content must never be lost.
  it("keeps exactly the first frame when the compressor appends an empty frame, at any split", () => {
    const emptyFrame = zstdCompressSync(Buffer.alloc(0));
    const output = Buffer.concat([smallArchive, emptyFrame, emptyFrame]);
    for (const split of [1, smallArchive.length, smallArchive.length + 3]) {
      const filter = new ZstdFirstFrameFilter();
      const kept = Buffer.concat([
        filter.push(output.subarray(0, split)),
        filter.push(output.subarray(split)),
      ]);
      filter.assertComplete();
      expect(kept.equals(smallArchive)).toBe(true);
    }
  });

  it("refuses to drop a second frame that has content", () => {
    const filter = new ZstdFirstFrameFilter();
    expect(() =>
      filter.push(
        Buffer.concat([smallArchive, zstdCompressSync(Buffer.from("x"))]),
      ),
    ).toThrow("second frame with content");
  });

  it("decompresses a zstd buffer and rejects truncated payloads", async () => {
    const decoded = await decompressZstdBuffer(smallArchive);
    expect(decoded.equals(smallInput)).toBe(true);

    await expect(
      decompressZstdBuffer(smallArchive.subarray(0, smallArchive.length - 4)),
    ).rejects.toThrow();
  });
});
