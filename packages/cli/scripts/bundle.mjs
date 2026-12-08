import { cpSync, existsSync, readdirSync, rmSync } from "node:fs";
import { builtinModules, createRequire } from "node:module";
import { basename, dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { BUNDLED_ASSETS } from "./bundle-assets.mjs";
import { findPublicDeclarations } from "./public-declarations.mjs";

const require = createRequire(import.meta.url);
const packageRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const distDir = join(packageRoot, "dist");

// Shared by the index bundle and the dist/main.js entrypoint.
const commonBuildOptions = {
  absWorkingDir: packageRoot,
  bundle: true,
  format: "cjs",
  legalComments: "external",
  // Node prints the whole source line of an uncaught error to stderr, so keep
  // minified lines short.
  lineLimit: 1000,
  // Identifiers are not minified: that made startup slower, not faster, in our
  // measurements.
  minifySyntax: true,
  minifyWhitespace: true,
  outdir: "dist",
  platform: "node",
  sourcemap: true,
  sourcesContent: false,
  target: "node18",
};

const result = await build({
  ...commonBuildOptions,
  entryPoints: [{ in: "src/index.ts", out: "index" }],
  // Read by src/bundled-assets.ts to locate the assets copied below.
  define: { "process.env.METICULOUS_CLI_BUNDLED": '"true"' },
  // Keeps function and class names in stack traces.
  keepNames: true,
  metafile: true,
  plugins: [
    {
      // esbuild only tree-shakes ES modules reached through `import`. Workspace
      // packages are published as tsc CommonJS, whose `require()`s pull each
      // dependency's whole CommonJS build into the bundle. Bundling them from
      // src/ instead lets their imports resolve to ESM builds. Packages
      // without a matching src/ file (replay-debugger-ui) stay on dist/.
      name: "workspace-sources",
      setup(build) {
        build.onResolve(
          { filter: /^@alwaysmeticulous\// },
          async ({ path, kind, resolveDir, importer, pluginData }) => {
            if (pluginData === "workspace-sources:resolved") {
              return undefined;
            }
            const resolved = await build.resolve(path, {
              importer,
              kind,
              pluginData: "workspace-sources:resolved",
              resolveDir,
            });
            if (
              resolved.errors.length > 0 ||
              resolved.path.includes(`${sep}node_modules${sep}`)
            ) {
              return undefined;
            }
            const match = /^(.*)[\\/]dist[\\/](.*)\.js$/u.exec(resolved.path);
            const source = [".ts", ".tsx"]
              .map((extension) =>
                match == null
                  ? null
                  : join(match[1], "src", `${match[2]}${extension}`),
              )
              .find((candidate) => candidate != null && existsSync(candidate));
            return source == null
              ? undefined
              : { path: source, sideEffects: resolved.sideEffects };
          },
        );
      },
    },
    {
      // Both packages expose ESM entrypoints to `import`, but their CommonJS
      // entrypoints bundle more reliably for a CommonJS executable.
      name: "commonjs-entrypoints",
      setup(build) {
        // Send every yargs import, including from dependencies, to the CLI's
        // own CommonJS yargs so the bundle holds one copy. Newer yargs majors
        // are ESM-only and rely on import.meta, which is empty in a CommonJS
        // bundle.
        build.onResolve({ filter: /^yargs(?:\/.*)?$/ }, ({ path }) => ({
          path: require.resolve(path),
        }));
        build.onResolve({ filter: /^prettier$/ }, () => ({
          path: join(packageRoot, "scripts", "prettier-shim.ts"),
        }));
        build.onResolve({ filter: /^chromium-bidi(?:\/.*)?$/ }, () => ({
          path: join(packageRoot, "scripts", "chromium-bidi-shim.ts"),
        }));
        build.onResolve({ filter: /^pac-proxy-agent(?:\/.*)?$/ }, () => ({
          path: join(packageRoot, "scripts", "pac-proxy-agent-shim.ts"),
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
});

const optionalRuntimeImports = new Set([
  // Optional performance/platform enhancements. Their callers all fall back
  // when these modules are absent.
  "cpu-features",
  "bufferutil",
  "utf-8-validate",
  "./crypto/build/Release/sshcrypto.node",
  // debug's colour detection; pnpm-workspace.yaml removes it with the
  // `debug>supports-color` override and debug catches the failed require.
  "supports-color",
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

const yargsCopies = new Set(
  Object.keys(result.metafile.inputs).flatMap((input) => {
    const match = /^(.*\/node_modules\/yargs)\//.exec(input);
    return match == null ? [] : [match[1]];
  }),
);

if (yargsCopies.size > 1) {
  throw new Error(
    `CLI bundle includes more than one yargs:\n${[...yargsCopies]
      .map((copy) => `  ${copy}`)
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

// The pac-proxy-agent shim above is matched by import path, so the PAC chain
// could return through another importer without this check.
const pacInputs = Object.keys(result.metafile.inputs).filter((input) =>
  /node_modules\/(?:pac-proxy-agent|pac-resolver|degenerator|@tootallnate\/quickjs-emscripten)\//.test(
    input,
  ),
);
if (pacInputs.length > 0) {
  throw new Error(
    `CLI bundle includes the PAC proxy chain:\n${pacInputs
      .map((input) => `  ${input}`)
      .join("\n")}`,
  );
}

// bin/meticulous, CI configs and scripts run dist/main.js directly, so it stays
// the CLI entrypoint. It holds only the pre-load setup and requires the index
// bundle, so the CLI's code lives once.
await build({
  ...commonBuildOptions,
  entryPoints: [{ in: "src/cli-entrypoint.ts", out: "main" }],
  external: ["./index"],
});

// tsc emits a declaration for every source file, but the published types only
// need those reachable from dist/index.d.ts; the code itself is in the bundle.
// Runs before the assets are copied in, so it only removes tsc output. Maps are
// left alone: package.json `files` already keeps them out of the package.
const publicDeclarations = findPublicDeclarations(distDir);
for (const entry of readdirSync(distDir, { recursive: true })) {
  const path = join(distDir, entry);
  if (entry.endsWith(".d.ts") && !publicDeclarations.has(path)) {
    rmSync(path);
  }
}

for (const { name, source } of BUNDLED_ASSETS) {
  cpSync(join(packageRoot, source), join(distDir, name), { recursive: true });
}
