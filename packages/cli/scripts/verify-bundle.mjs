import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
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

const result = spawnSync(
  process.execPath,
  [join(packageRoot, "bin", "meticulous"), "--help"],
  {
    encoding: "utf8",
    env: { ...process.env, METICULOUS_DISABLE_SENTRY: "true" },
  },
);

if (result.status !== 0 || !result.stdout.startsWith("meticulous <command>")) {
  throw new Error(
    `Bundled CLI smoke test failed:\n${result.stderr || result.stdout}`,
  );
}
