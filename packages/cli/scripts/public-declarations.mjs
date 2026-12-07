import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";

// Returns every declaration file reachable from dist/index.d.ts, the package's
// `types` entry. Consumers get no dependencies installed, so each of them may
// only import other declarations within the package: throws if one imports
// from outside it or is missing.
export const findPublicDeclarations = (distDir) => {
  const pending = [join(distDir, "index.d.ts")];
  const visited = new Set();
  while (pending.length > 0) {
    const declarationPath = pending.pop();
    if (visited.has(declarationPath)) {
      continue;
    }
    visited.add(declarationPath);
    const source = readFileSync(declarationPath, "utf8");
    for (const [, specifier] of source.matchAll(
      /\b(?:from\s+|import\()["']([^"']+)["']/gu,
    )) {
      if (!specifier.startsWith(".")) {
        throw new Error(
          `Bundled CLI public types import "${specifier}" from ${declarationPath}`,
        );
      }
      pending.push(
        join(
          dirname(declarationPath),
          `${specifier.replace(/\.js$/u, "")}.d.ts`,
        ),
      );
    }
  }
  return visited;
};
