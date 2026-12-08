import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
} from "node:fs";
import nodeModule from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { BUNDLED_ASSETS } from "./bundle-assets.mjs";
import { findPublicDeclarations } from "./public-declarations.mjs";

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const distDir = join(packageRoot, "dist");
const packageJson = JSON.parse(
  readFileSync(join(packageRoot, "package.json"), "utf8"),
);

if (Object.keys(packageJson.dependencies ?? {}).length > 0) {
  throw new Error("Bundled CLI must not declare runtime dependencies");
}

// Throws if a public declaration is missing or imports outside the package.
findPublicDeclarations(distDir);

for (const asset of [
  "main.js",
  "commands/onboard/templates/CLAUDE.md",
  "commands/try/templates/CLAUDE.md",
  ...BUNDLED_ASSETS.map(({ name, marker }) => join(name, marker)),
]) {
  if (!existsSync(join(distDir, asset))) {
    throw new Error(`Bundled CLI runtime asset is missing: dist/${asset}`);
  }
}

const smokeTmpDir = mkdtempSync(join(tmpdir(), "meticulous-cli-verify-"));
const smokeEnv = {
  ...process.env,
  METICULOUS_DISABLE_SENTRY: "true",
  // ci-info treats CI=false as not CI, so main.js enables the cache.
  CI: "false",
  TMPDIR: smokeTmpDir,
  TEMP: smokeTmpDir,
  TMP: smokeTmpDir,
};
delete smokeEnv.NODE_COMPILE_CACHE;
delete smokeEnv.NODE_DISABLE_COMPILE_CACHE;
try {
  const result = spawnSync(
    process.execPath,
    [join(packageRoot, "bin", "meticulous"), "--help"],
    { encoding: "utf8", env: smokeEnv },
  );

  if (
    result.status !== 0 ||
    !result.stdout.startsWith("meticulous <command>")
  ) {
    throw new Error(
      `Bundled CLI smoke test failed:\n${result.stderr || result.stdout}`,
    );
  }

  // dist/main.js must enable the compile cache before it loads the index
  // bundle; if the bundle loads first, nothing worth caching is left and the
  // cache stays empty.
  const compileCacheDir = join(smokeTmpDir, "node-compile-cache");
  if (
    typeof nodeModule.enableCompileCache === "function" &&
    !(
      existsSync(compileCacheDir) &&
      readdirSync(compileCacheDir, { recursive: true }).some((entry) =>
        statSync(join(compileCacheDir, String(entry))).isFile(),
      )
    )
  ) {
    throw new Error(
      "dist/main.js did not write a compile cache for the CLI bundle outside CI",
    );
  }
} finally {
  rmSync(smokeTmpDir, { force: true, recursive: true });
}
