import { posix } from "node:path";
import { isNotFound } from "./run-command";
import { hasSymlinkComponent } from "./symlinks";

/** The files `readFile` serves, and every directory holding one of them. */
export interface ServableSnapshot {
  files: ReadonlySet<string>;
  directories: ReadonlySet<string>;
}

export const toServableSnapshot = (paths: string[]): ServableSnapshot => {
  const directories = new Set<string>();
  for (const path of paths) {
    for (
      let slash = path.lastIndexOf("/");
      slash > 0;
      slash = path.lastIndexOf("/", slash - 1)
    ) {
      const directory = path.slice(0, slash);
      if (directories.has(directory)) {
        break;
      }
      directories.add(directory);
    }
  }
  return { files: new Set(paths), directories };
};

/** `src/`, `./src` and `src/lib/..` all name `src`; the root is `.`. */
export const normalizeSearchPath = (path: string): string => {
  const normalized = posix.normalize(path.replace(/^\/+/, "") || ".");
  return normalized.replace(/\/+$/, "") || ".";
};

/**
 * The paths among `requested` ripgrep may be given: a servable file, or a
 * directory holding one that no symlink leads into. ripgrep searches a path
 * named on its command line even when it is ignored, and follows a symlink
 * named there, so nothing else is passed. Paths already covered by another
 * one are dropped.
 */
export const ripgrepSearchPaths = async (
  rootDir: string,
  requested: string[],
  snapshot: ServableSnapshot,
): Promise<string[]> => {
  const unique = [...new Set(requested.map(normalizeSearchPath))];
  if (unique.includes(".")) {
    return snapshot.files.size > 0 ? ["."] : [];
  }
  const allowed = await Promise.all(
    unique.map(async (path) => {
      if (snapshot.files.has(path)) {
        return true;
      }
      if (!snapshot.directories.has(path)) {
        return false;
      }
      try {
        return !(await hasSymlinkComponent(rootDir, path));
      } catch (error) {
        if (isNotFound(error)) {
          return false;
        }
        throw error;
      }
    }),
  );
  const paths = unique.filter((_, index) => allowed[index]);
  const directories = new Set(paths);
  return paths
    .filter((path) => !hasAncestorIn(path, directories))
    .sort((a, b) => a.localeCompare(b));
};

const hasAncestorIn = (path: string, directories: Set<string>): boolean => {
  for (
    let slash = path.lastIndexOf("/");
    slash > 0;
    slash = path.lastIndexOf("/", slash - 1)
  ) {
    if (directories.has(path.slice(0, slash))) {
      return true;
    }
  }
  return false;
};
