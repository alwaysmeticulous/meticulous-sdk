import { mkdir } from "fs/promises";
import { pipeline } from "stream/promises";
import type Docker from "dockerode";
import { extract as tarExtract, Parser } from "tar";
import type { ReadEntry } from "tar";

const MAX_READ_FILE_BYTES = 10 * 1024 * 1024;

/**
 * Reads a small regular file out of a created (never started) container.
 * Returns null when the path doesn't exist, isn't a regular file, or is over
 * {@link MAX_READ_FILE_BYTES}.
 */
export const readFileFromContainer = async (
  container: Docker.Container,
  path: string,
): Promise<string | null> => {
  const archive = await getArchiveOrNull(container, path);
  if (archive == null) {
    return null;
  }
  const chunks: Buffer[] = [];
  let foundFile = false;
  const parser = new Parser({
    strict: false,
    onReadEntry: (entry: ReadEntry) => {
      const isSmallFile =
        (entry.type === "File" || entry.type === "OldFile") &&
        entry.size <= MAX_READ_FILE_BYTES;
      if (foundFile || !isSmallFile) {
        entry.resume();
        return;
      }
      foundFile = true;
      entry.on("data", (chunk: Buffer) => chunks.push(chunk));
    },
  });
  await pipeline(archive, parser);
  return foundFile ? Buffer.concat(chunks).toString("utf8") : null;
};

/**
 * Extracts the contents of a directory in a created container into
 * `destination`. Returns false when the directory doesn't exist.
 */
export const extractDirectoryFromContainer = async (
  container: Docker.Container,
  pathInContainer: string,
  destination: string,
): Promise<boolean> => {
  // As in `getTarStreamFromImage`, the trailing `/.` puts the directory's
  // contents at the archive root rather than under its basename.
  const archive = await getArchiveOrNull(
    container,
    `${pathInContainer.replace(/\/+$/, "")}/.`,
  );
  if (archive == null) {
    return false;
  }
  await mkdir(destination, { recursive: true });
  await pipeline(archive, tarExtract({ cwd: destination, noMtime: true }));
  return true;
};

const getArchiveOrNull = async (
  container: Docker.Container,
  path: string,
): Promise<NodeJS.ReadableStream | null> => {
  try {
    return await container.getArchive({ path });
  } catch (error) {
    if (isDockerNotFoundError(error)) {
      return null;
    }
    throw error;
  }
};

const isDockerNotFoundError = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "statusCode" in error &&
  error.statusCode === 404;
