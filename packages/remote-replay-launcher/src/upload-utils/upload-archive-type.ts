import type { TarDeploymentArchiveType } from "@alwaysmeticulous/api";
import { isZstdSupported } from "@alwaysmeticulous/common";

/** Set to `deflate` to upload `tar.d` archives even where zstd is available. */
const UPLOAD_COMPRESSION_ENV_VAR = "METICULOUS_UPLOAD_COMPRESSION";

/**
 * zstd archives are smaller and faster to compress and decompress than
 * deflate. Node before 22.15 has no zstd, so those runtimes keep uploading
 * `tar.d`.
 */
export const getPreferredUploadArchiveType = (): TarDeploymentArchiveType =>
  process.env[UPLOAD_COMPRESSION_ENV_VAR] === "deflate" || !isZstdSupported()
    ? "tar.d"
    : "tar.zst";

/**
 * True for the 400 a backend that predates `tar.zst` returns when an upload
 * request names it: its validation only allows `tar.d` and `zip`.
 */
export const isRejectedArchiveTypeError = (error: unknown): boolean =>
  (error as { response?: { status?: number } } | null)?.response?.status ===
  400;
