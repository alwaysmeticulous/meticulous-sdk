import { cpSync, writeFileSync } from "node:fs";
import { builtinModules, createRequire } from "node:module";
import { basename, dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { BUNDLED_ASSETS } from "./bundle-assets.mjs";

const require = createRequire(import.meta.url);
const packageRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const distDir = join(packageRoot, "dist");

const result = await build({
  absWorkingDir: packageRoot,
  bundle: true,
  entryPoints: [{ in: "src/index.ts", out: "index" }],
  // Read by src/bundled-assets.ts to locate the assets copied below.
  define: { "process.env.METICULOUS_CLI_BUNDLED": '"true"' },
  format: "cjs",
  keepNames: true,
  legalComments: "external",
  metafile: true,
  outdir: "dist",
  platform: "node",
  plugins: [
    {
      // Both packages expose ESM entrypoints to `import`, but their CommonJS
      // entrypoints bundle more reliably for a CommonJS executable.
      name: "commonjs-entrypoints",
      setup(build) {
        build.onResolve({ filter: /^yargs$/ }, () => ({
          path: require.resolve("yargs"),
        }));
        build.onResolve({ filter: /^prettier$/ }, () => ({
          path: join(packageRoot, "scripts", "prettier-shim.ts"),
        }));
        build.onResolve({ filter: /^chromium-bidi(?:\/.*)?$/ }, () => ({
          path: join(packageRoot, "scripts", "chromium-bidi-shim.ts"),
        }));
        build.onResolve(
          { filter: /^puppeteer-core(?:\/.*)?$/ },
          ({ path }) => ({
            // Force imports from workspace packages to the CLI's own copy so
            // the bundle contains exactly one puppeteer-core.
            path: require.resolve(path),
          }),
        );
        build.onResolve(
          { filter: /^(?:bufferutil|cpu-features|utf-8-validate)$/ },
          ({ path }) => ({
            // ws and ssh2 treat these native acceleration modules as optional
            // and fall back to JavaScript/Node implementations.
            external: true,
            path,
          }),
        );
      },
    },
  ],
  sourcemap: true,
  sourcesContent: false,
  target: "node18",
});

const optionalRuntimeImports = new Set([
  // Optional performance/platform enhancements. Their callers all fall back
  // when these modules are absent.
  "cpu-features",
  "bufferutil",
  "utf-8-validate",
  "./crypto/build/Release/sshcrypto.node",
]);
const nodeBuiltins = new Set([
  ...builtinModules,
  ...builtinModules.map((module) => `node:${module}`),
]);
const unresolvedImports = Object.values(result.metafile.outputs)
  .flatMap((output) => output.imports)
  .filter(
    ({ external, path }) =>
      external && !nodeBuiltins.has(path) && !optionalRuntimeImports.has(path),
  );

if (unresolvedImports.length > 0) {
  throw new Error(
    `CLI bundle has unresolved runtime imports:\n${unresolvedImports
      .map(({ path, kind }) => `  ${path} (${kind})`)
      .join("\n")}`,
  );
}

// The CLI is published, so it must not ship code from private workspace
// packages, above all @alwaysmeticulous/agentic-session-generation-worker,
// which holds the Agent swarm prompts. Only meticulous has a private packages/
// next to public_packages/; meticulous-sdk mirrors public_packages/ as its own
// packages/, so this check must not run there.
const workspaceDir = dirname(packageRoot);
const privatePackagesDir =
  basename(workspaceDir) === "public_packages"
    ? join(workspaceDir, "..", "packages") + sep
    : null;
const privateInputs =
  privatePackagesDir == null
    ? []
    : Object.keys(result.metafile.inputs).filter((input) =>
        resolve(packageRoot, input).startsWith(privatePackagesDir),
      );

if (privateInputs.length > 0) {
  throw new Error(
    `CLI bundle includes code from private packages/:\n${privateInputs
      .map((input) => `  ${input}`)
      .join("\n")}`,
  );
}

// bin/meticulous, CI configs and scripts run dist/main.js directly, so it stays
// the CLI entrypoint; the code itself lives once, in the index bundle.
writeFileSync(
  join(distDir, "main.js"),
  '"use strict";\nrequire("./index.js").main();\n',
);

for (const { name, source } of BUNDLED_ASSETS) {
  cpSync(join(packageRoot, source), join(distDir, name), { recursive: true });
}
