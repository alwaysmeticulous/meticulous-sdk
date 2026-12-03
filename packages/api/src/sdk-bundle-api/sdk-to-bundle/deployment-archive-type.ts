/**
 * Type of asset bundle used for static and companion asset deployments.
 *
 * zip: regular zip file.
 *
 * tar.d: tarball, further compressed using the (raw) deflate algorithm.
 *        this nonstandard format was chosen because it achieved the best
 *        benchmark results for round-robbin compression -> upload ->
 *        download -> decompression.
 *
 * tar.zst: tarball compressed with zstd. Smaller than `tar.d` and faster to
 *          compress and decompress. Clients only upload it to a backend whose
 *          `request-multipart-asset-upload` accepts it.
 */
export type DeploymentArchiveType = "zip" | "tar.d" | "tar.zst";

/** The archive types that hold a tarball, i.e. everything but `zip`. */
export type TarDeploymentArchiveType = Exclude<DeploymentArchiveType, "zip">;
