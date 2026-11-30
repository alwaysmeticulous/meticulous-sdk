import { lstat } from "node:fs/promises";
import { resolve } from "node:path";
import { isNotFound } from "./run-command";

const LSTAT_BATCH_SIZE = 256;

/** Whether any component of `path`, from `rootDir` down, is a symlink. */
export const hasSymlinkComponent = async (
  rootDir: string,
  path: string,
): Promise<boolean> => {
  const components = path.split("/").filter((component) => component !== "");
  for (let index = 1; index <= components.length; index++) {
    const stats = await lstat(resolve(rootDir, ...components.slice(0, index)));
    if (stats.isSymbolicLink()) {
      return true;
    }
  }
  return false;
};

/**
 * The paths among `paths` that go through a symlink: the file itself or a
 * directory above it. Each directory is checked once, so this costs one
 * lstat per path and per directory.
 */
export const pathsThroughSymlinks = async (
  rootDir: string,
  paths: string[],
): Promise<string[]> => {
  const isSymlink = async (path: string): Promise<boolean> => {
    try {
      return (await lstat(resolve(rootDir, path))).isSymbolicLink();
    } catch (error) {
      if (isNotFound(error)) {
        return false;
      }
      throw error;
    }
  };
  const directories = new Map<string, Promise<boolean>>();
  const isDirectoryThroughSymlink = (directory: string): Promise<boolean> => {
    if (directory === "") {
      return Promise.resolve(false);
    }
    let result = directories.get(directory);
    if (result == null) {
      result = isDirectoryThroughSymlink(parentOf(directory)).then(
        async (throughParent) => throughParent || isSymlink(directory),
      );
      directories.set(directory, result);
    }
    return result;
  };
  const through: string[] = [];
  for (let index = 0; index < paths.length; index += LSTAT_BATCH_SIZE) {
    const batch = paths.slice(index, index + LSTAT_BATCH_SIZE);
    const flags = await Promise.all(
      batch.map(
        async (path) =>
          (await isDirectoryThroughSymlink(parentOf(path))) || isSymlink(path),
      ),
    );
    through.push(...batch.filter((_, batchIndex) => flags[batchIndex]));
  }
  return through;
};

const parentOf = (path: string): string =>
  path.slice(0, Math.max(0, path.lastIndexOf("/")));
