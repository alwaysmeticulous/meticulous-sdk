import { Transform } from "stream";
import * as zlib from "zlib";
import { createZstdSingleFrameCheck } from "./zstd-frame-check";
import type {
  DeploymentArchiveType,
  TarDeploymentArchiveType,
} from "@alwaysmeticulous/api";

interface ZstdStreamOptions {
  chunkSize?: number;
  params?: Record<number, number>;
}

/**
 * Node's zstd bindings, added in Node 22.15 / 23.8. Typed by hand because the
 * repo pins `@types/node` to 20, and looked up at runtime because the public
 * packages still run on Node 18.
 */
interface ZstdBindings {
  createZstdCompress: (options?: ZstdStreamOptions) => Transform;
  createZstdDecompress: (options?: ZstdStreamOptions) => Transform;
  zstdDecompress: (
    buf: Buffer,
    callback: (error: Error | null, result: Buffer) => void,
  ) => void;
  constants: {
    ZSTD_c_compressionLevel: number;
    ZSTD_c_checksumFlag: number;
  };
}

const getZstdBindings = (): ZstdBindings | null => {
  const bindings = zlib as unknown as Partial<ZstdBindings>;
  if (
    typeof bindings.createZstdCompress !== "function" ||
    typeof bindings.createZstdDecompress !== "function" ||
    typeof bindings.zstdDecompress !== "function"
  ) {
    return null;
  }
  return bindings as ZstdBindings;
};

const requireZstdBindings = (): ZstdBindings => {
  const bindings = getZstdBindings();
  if (bindings == null) {
    throw new Error(
      `zstd needs Node 22.15 or later; this is Node ${process.versions.node}`,
    );
  }
  return bindings;
};

export const isZstdSupported = (): boolean => getZstdBindings() != null;

export const isTarArchiveType = (
  archiveType: DeploymentArchiveType | undefined,
): archiveType is TarDeploymentArchiveType =>
  archiveType === "tar.d" || archiveType === "tar.zst";

export const createZstdCompressStream = ({
  level,
  chunkSize,
}: {
  level: number;
  chunkSize?: number;
}): Transform => {
  const bindings = requireZstdBindings();
  return bindings.createZstdCompress({
    ...(chunkSize != null ? { chunkSize } : {}),
    params: {
      [bindings.constants.ZSTD_c_compressionLevel]: level,
      // S3 checksums the upload and tar has its own header checksums.
      [bindings.constants.ZSTD_c_checksumFlag]: 0,
    },
  });
};

export interface TarArchiveDecompression {
  /** Splice these, in order, between the archive bytes and the tar reader. */
  transforms: Transform[];
  /** Archive bytes read so far. */
  compressedBytes: () => number;
}

/** Turns a `tar.d` or `tar.zst` deployment archive back into a plain tar. */
export const createTarArchiveDecompression = (
  archiveType: TarDeploymentArchiveType,
  options: { chunkSize?: number } = {},
): TarArchiveDecompression => {
  let compressedBytes = 0;
  const counter = new Transform({
    transform(chunk: Buffer, _encoding, callback) {
      compressedBytes += chunk.length;
      callback(null, chunk);
    },
  });
  const result = (transforms: Transform[]): TarArchiveDecompression => ({
    transforms: [counter, ...transforms],
    compressedBytes: () => compressedBytes,
  });
  switch (archiveType) {
    case "tar.d":
      return result([zlib.createInflateRaw(options)]);
    case "tar.zst":
      return result([
        createZstdSingleFrameCheck(),
        createZstdDecompressStream(options),
      ]);
    default: {
      const unknownType: never = archiveType;
      throw new Error(`Unknown tar archive type: ${String(unknownType)}`);
    }
  }
};

/** Decompresses on libuv's thread pool. */
const createZstdDecompressStream = ({
  chunkSize,
}: { chunkSize?: number } = {}): Transform =>
  requireZstdBindings().createZstdDecompress(
    chunkSize != null ? { chunkSize } : {},
  );

/** Decompresses a zstd buffer on libuv's thread pool. */
export const decompressZstd = async (input: Buffer): Promise<Buffer> => {
  const bindings = requireZstdBindings();
  return await new Promise<Buffer>((resolve, reject) => {
    bindings.zstdDecompress(input, (error, result) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(result);
    });
  });
};
