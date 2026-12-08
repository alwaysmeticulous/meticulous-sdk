# @alwaysmeticulous/common

## 3.18.0

### Minor Changes

- [#20512](https://github.com/alwaysmeticulous/meticulous/pull/20512) [`b4ba136`](https://github.com/alwaysmeticulous/meticulous/commit/b4ba1363b07231188be36c8197705dd948e275c2) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Over the CDP pipe (its default), `launchBrowserTiedToThisProcess` now rejects a failed launch with a `BrowserLaunchError` whose `stderr` holds the browser's output up to the failure, which Puppeteer leaves out of pipe launch errors; `getBrowserLaunchStderr(error)` reads it from a failed launch over either the pipe or a debugging port. It also kills the helpers a crashed browser leaves in its process group, as the debugging-port watchdog already does.

### Patch Changes

- [#20512](https://github.com/alwaysmeticulous/meticulous/pull/20512) [`b4ba136`](https://github.com/alwaysmeticulous/meticulous/commit/b4ba1363b07231188be36c8197705dd948e275c2) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `launchBrowserTiedToThisProcess` now types its options as the given `launch` function's options, so any of them can be passed on their own (e.g. only `headless`), and misspelled ones are rejected. Over the CDP pipe, a browser that doesn't answer on the pipe within the launch `timeout` (default 30 s) is now killed and the launch rejected, as it already was over a debugging port.

## 3.17.0

### Minor Changes

- [#20463](https://github.com/alwaysmeticulous/meticulous/pull/20463) [`9b6568d`](https://github.com/alwaysmeticulous/meticulous/commit/9b6568d3feea5e74bba372410665eb7c3356a65c) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Chrome launched by `meticulous record`, the login capture and the step-through debugger now exits when the CLI process dies, even when it is killed with SIGKILL, instead of running on in the background. Adds `launchBrowserTiedToThisProcess` to `@alwaysmeticulous/common`.

### Patch Changes

- [#20592](https://github.com/alwaysmeticulous/meticulous/pull/20592) [`62ebdfb`](https://github.com/alwaysmeticulous/meticulous/commit/62ebdfbd4c0b09b5c8e73c751931de4715da418c) Thanks [@narobertson42](https://github.com/narobertson42)! - The published packages no longer include compiled tests, and the CLI no longer ships its source maps, which shrinks the CLI download by about a third.

- [#20167](https://github.com/alwaysmeticulous/meticulous/pull/20167) [`138b98c`](https://github.com/alwaysmeticulous/meticulous/commit/138b98cc68746fb715ff39167b94728c40ef63b6) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Download recorded session data zstd-compressed on Node 22.15 and later: about 40% fewer bytes than gzip and faster to decode. Older Node keeps requesting gzip. Adds `decompressZstd` to `@alwaysmeticulous/common`.

## 3.16.0

### Minor Changes

- [#20096](https://github.com/alwaysmeticulous/meticulous/pull/20096) [`3a948ee`](https://github.com/alwaysmeticulous/meticulous/commit/3a948eee2284b2a3c458a47e38480791abce218e) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Honour a request `timeout` longer than 5 minutes. Undici's default headers and body timeouts used to fail such requests after 5 minutes with `fetch failed`, and the client then retried them.

- [#20134](https://github.com/alwaysmeticulous/meticulous/pull/20134) [`d53d432`](https://github.com/alwaysmeticulous/meticulous/commit/d53d4323e041ce295f39ae155d22e3f203839e7e) Thanks [@narobertson42](https://github.com/narobertson42)! - Add the `tar.zst` deployment archive type and teach the archive readers to decompress it. Nothing uploads `tar.zst` yet.

### Patch Changes

- [#20139](https://github.com/alwaysmeticulous/meticulous/pull/20139) [`7c892ee`](https://github.com/alwaysmeticulous/meticulous/commit/7c892ee19bb9a0eaea997afcf15a4230f7b93e48) Thanks [@narobertson42](https://github.com/narobertson42)! - Add `ZstdFirstFrameFilter`, which keeps only the first zstd frame of a compressor's output and checks that anything after it is an empty frame.

## 3.12.0

### Minor Changes

- [#18110](https://github.com/alwaysmeticulous/meticulous/pull/18110) [`b1fad61`](https://github.com/alwaysmeticulous/meticulous/commit/b1fad616e14c04f1c3780937a240c760222a4b75) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Share the `meticulous try` candidate pull request scorer through `@alwaysmeticulous/common/candidate-prs`.

- [#19172](https://github.com/alwaysmeticulous/meticulous/pull/19172) [`7ac7fff`](https://github.com/alwaysmeticulous/meticulous/commit/7ac7fff8549289a5cc96b94572977204c3b9ba95) Thanks [@narobertson42](https://github.com/narobertson42)! - Add the optional `s3ObjectsHash` field to `RecordedSession`: the session's data version, returned by `GET sessions/:id`.

## 3.9.0

### Patch Changes

- [#17269](https://github.com/alwaysmeticulous/meticulous/pull/17269) [`edc03ae`](https://github.com/alwaysmeticulous/meticulous/commit/edc03ae79409eb4e76d28317c867bed0a60b8511) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `executeWithRetry` takes an optional `signal`: once it aborts, no further attempt starts and a pending backoff ends at once instead of holding the process for up to the rest of the wait. The client passes a request's abort signal through, so a request aborted while waiting to retry rejects immediately.

- [#17179](https://github.com/alwaysmeticulous/meticulous/pull/17179) [`b94a43e`](https://github.com/alwaysmeticulous/meticulous/commit/b94a43ee58672f8f5f25623ad875622693830d6a) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - The git diff the CLI computes for a custom test-run trigger (and for `local relevant-sessions`) now has a fixed format, whatever the user's git config: `a/`/`b/` path prefixes even with `diff.noprefix` or `diff.mnemonicPrefix`, paths from the repo root even with `diff.relative`, unquoted non-ASCII paths, no colour, external diff or textconv driver, submodule bumps as file sections even with `diff.submodule`, and renames paired however many files changed. It is no longer trimmed, and no longer fails past 1 MiB. `--gitDiffOutput` and `--gitDiffFile` now say how to compute a diff the same way.

## 3.8.0

### Patch Changes

- [#17196](https://github.com/alwaysmeticulous/meticulous/pull/17196) [`0a5a386`](https://github.com/alwaysmeticulous/meticulous/commit/0a5a386af577efebbc71583a13c70ffd7845e11a) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `defaultShouldRetry` and `isLostConnectionError` now treat `EPIPE` as a lost connection, so a request written to a keep-alive connection the server had already closed is retried instead of failing with `TypeError: fetch failed`. This happened to the first request after a long-running command sat idle. `EPIPE` usually means such a stale connection, though a server can also cause it by rejecting a request before reading its whole body; retrying is reasonable either way.

## 3.7.0

### Minor Changes

- [#17128](https://github.com/alwaysmeticulous/meticulous/pull/17128) [`1816951`](https://github.com/alwaysmeticulous/meticulous/commit/18169516e72102ebbf6548cc41f7234568872be3) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `isGitCommitSha` (also importable from `@alwaysmeticulous/common/git-commit-sha`), accepting full or abbreviated SHA-1 and SHA-256 commit SHAs, which narrows to the new branded `GitCommitSha` type. The known sentinel commit SHAs (`SESSION_SELECTION_TEST_RUN_COMMIT_SHA`, `EXPERIMENT_TEST_RUN_COMMIT_SHA`, `SENTINEL_COMMIT_SHAS`) are now exported from `@alwaysmeticulous/common`.

  `DebugContext.commitSha` and `baseCommitSha` in `@alwaysmeticulous/debug-workspace` are now typed `GitCommitSha`, so a context must come from `resolveDebugContext` or have its SHAs checked with `isGitCommitSha` or the new `toGitCommitSha`. `meticulous debug` drops a commit SHA that isn't one when it loads the debug context, logging the rejected value (sentinels are dropped silently, and a `-snapshot-<id>` suffix is stripped so the underlying commit is used), so it never reaches git or the workspace's `context.json`; an invalid base commit SHA now falls back to the merge-base for the PR diff. The git commands it runs also pass `--end-of-options`. `isValidGitCommitSha` is deprecated in favour of `isGitCommitSha` from `@alwaysmeticulous/common`.

## 3.4.0

### Patch Changes

- [#16425](https://github.com/alwaysmeticulous/meticulous/pull/16425) [`431c0f2`](https://github.com/alwaysmeticulous/meticulous/commit/431c0f25d979dc83b4eecc1ff95a08f02f1adc22) Thanks [@linpengzhang](https://github.com/linpengzhang)! - `createClient` and `createClientWithOAuth` accept an optional undici `dispatcher`, so a client can send its requests through its own connection pool (for example, one connection) instead of the process-wide one. A caller-supplied dispatcher replaces the default `HTTP(S)_PROXY` handling for that client's requests.

## 3.3.0

### Patch Changes

- [#15972](https://github.com/alwaysmeticulous/meticulous/pull/15972) [`c74d9f9`](https://github.com/alwaysmeticulous/meticulous/commit/c74d9f922ad40d98e797576dd8750369cb62aff9) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent` and `download` commands deprecate `--verbose` in favour of the global `--logLevel`, which they now default to `warn`: pass `--logLevel info` to see more logs. They also write every log line to stderr at any level, so stdout only carries the command's result. `--verbose` keeps working, with a deprecation notice, and an explicit `--logLevel` still takes precedence over it. The OAuth login's sign-in URL, device code and success message are now always printed to stderr, whatever the log level. Debug logs name the local data dir and auth source once instead of on every request, and `test-run-for-commit`, `submit-feedback` and `upload-build` no longer log a labelled copy of the id they print.

## 3.1.0

### Patch Changes

- [#15702](https://github.com/alwaysmeticulous/meticulous/pull/15702) [`1d8d246`](https://github.com/alwaysmeticulous/meticulous/commit/1d8d246cff84357a39e3636e7b10d6cc0df4525d) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `getVirtualTimeOrder`, the stable order of replay timeline entries by virtual time, also exported as `@alwaysmeticulous/common/virtual-time-order`.

## 2.347.0

### Minor Changes

- [#14884](https://github.com/alwaysmeticulous/meticulous/pull/14884) [`0e6c244`](https://github.com/alwaysmeticulous/meticulous/commit/0e6c244478e7947d38f312b15c63693352db4a7a) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Upgrade to puppeteer-core 25.10.0 and `@puppeteer/browsers` 3.2.2 (Chrome for
  Testing 152), which drops the unmaintained `extract-zip` dependency.

  **Breaking:** `ensureBrowser()` moved from `@alwaysmeticulous/common` to the new
  `@alwaysmeticulous/browser-installer` package, along with the puppeteer
  dependencies, so `@alwaysmeticulous/common` and the packages built on it (such
  as `@alwaysmeticulous/client`) still install and run on Node.js 18+.
  `@alwaysmeticulous/browser-installer`, `@alwaysmeticulous/record` and
  `@alwaysmeticulous/replay-orchestrator-launcher` now require Node.js 22.12 or
  newer. Chrome downloads keep honouring `HTTP_PROXY` / `HTTPS_PROXY`.

  The `meticulous` CLI bundles its dependencies and still runs on Node.js 18+,
  including `simulate`, `replay`, `record` and the replay debugger.

## 2.343.0

### Patch Changes

- [#14335](https://github.com/alwaysmeticulous/meticulous/pull/14335) [`d3e4881`](https://github.com/alwaysmeticulous/meticulous/commit/d3e488113feffb7b4f7907d9e8c57182a3b29b5b) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `meticulous ci upload-assets`, `upload-container`, and `run-with-uploaded-asset-chunks` `--json` results now include `cliVersion` on every outcome. When a deployment was created they also include `sourceDeploymentId`, and a created test run includes `testRunUrl`.

  An explicit `--logLevel` is now honoured with `--json` on those three commands, instead of being forced to `warn`. Their log lines go to stderr, so stdout still carries only the JSON result.

## 2.341.0

### Patch Changes

- [#13702](https://github.com/alwaysmeticulous/meticulous/pull/13702) [`03e7e22`](https://github.com/alwaysmeticulous/meticulous/commit/03e7e22f534d2b1ca7b1dcd3cb66fa73e7637ae8) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Keep waiting for a test run when the trigger call loses its connection, rather
  than failing the upload. A slow trigger is usually ended by the edge severing
  the connection at its own response deadline, which surfaces as a socket error
  or an aborted request with no status code to read — so the retry that exists
  for gateway timeouts never fired, and CI reported a failure for a test run the
  backend went on to create.

  The wait is now paced by one schedule instead of two nested ones: trigger calls
  opt out of the client's own quick retries, which previously ran inside each of
  the slow schedule's attempts and exhausted it before it had waited at all.
  Callers can control this per request via `RequestConfig.retry`. The chunked
  asset-upload path, which had no slow schedule at all, now shares it too.

## 2.338.0

### Minor Changes

- [#13380](https://github.com/alwaysmeticulous/meticulous/pull/13380) [`70c1858`](https://github.com/alwaysmeticulous/meticulous/commit/70c1858df2915bd3f19bb17b3976ac91b06aff85) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Support puppeteer-core 25's Chrome-for-Testing revision layout when resolving which Chrome build to install, alongside the existing 24.x layout. `ensureBrowser()` now throws instead of silently installing the latest stable Chrome when no pinned revision can be resolved. `record()` now awaits `executablePath()`, which puppeteer-core 25 returns as a `Promise`.

## 2.336.0

### Patch Changes

- [#12959](https://github.com/alwaysmeticulous/meticulous/pull/12959) [`eae72ee`](https://github.com/alwaysmeticulous/meticulous/commit/eae72ee83b3e39a41ecef63fab4f9d9773a45f48) Thanks [@dennysem](https://github.com/dennysem)! - Default the local data dir to a directory under `os.tmpdir()` when running on a serverless platform, so the SDK works on Vercel and AWS Lambda without configuration.

  `getMeticulousLocalDataDir()` previously defaulted to `$HOME/.meticulous`, falling back to `<cwd>/.meticulous`. Both sit inside the deployment on Vercel, Lambda and the platforms built on Lambda (Netlify Functions, SAM), where the filesystem is mounted read-only apart from `os.tmpdir()`. The first thing to need that directory is the SDK bundle download in `fetchAsset`, so the resulting `mkdir` failure took out backend recording entirely rather than degrading it — and because callers wrap recorder init in a try/catch so it can never break a boot, it did so silently: a successful boot and a completely broken one produced the same logs at the default log level.

  The new default is used only when neither an explicit dir nor `METICULOUS_DIR` is set, and only when `VERCEL` or `AWS_LAMBDA_FUNCTION_NAME` is present in the environment, so nothing that already configures a data dir changes — including the cloud replay pods and the source-map workflow, which both set `METICULOUS_DIR` explicitly. `VERCEL` is checked separately from the Lambda variables because Vercel does not guarantee those across its compute options.

  Note that a serverless `os.tmpdir()` is per-instance and ephemeral: it survives warm invocations, so the bundle is fetched once per execution environment rather than once per request, but every cold start pays that download. Setting `METICULOUS_PRELOADED_SNIPPETS_DIR` to a build-time copy of the bundles avoids it, as it already does for the cloud replay worker.

## 2.333.1

### Patch Changes

- [#12849](https://github.com/alwaysmeticulous/meticulous/pull/12849) [`a275471`](https://github.com/alwaysmeticulous/meticulous/commit/a275471c200f7bc0c63a1002d65cdfdf7681b3df) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - No-op patch release of every public package.

## 2.332.0

### Minor Changes

- [#12686](https://github.com/alwaysmeticulous/meticulous/pull/12686) [`a6943e7`](https://github.com/alwaysmeticulous/meticulous/commit/a6943e7d1519193a2958a3129091f6bc80abe8a4) Thanks [@calebgcc](https://github.com/calebgcc)! - Add an option to capture deterministic viewport screenshots after recorded page scrolls reveal new regions.

## 2.326.0

### Minor Changes

- [#12083](https://github.com/alwaysmeticulous/meticulous/pull/12083) [`f1c9afa`](https://github.com/alwaysmeticulous/meticulous/commit/f1c9afaf7d88f35487ed7e625dccebc930a90ee2) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - `ensureBrowser` now honours an optional `METICULOUS_CHROME_BUILD_ID` environment variable, which overrides the Chrome-for-Testing version otherwise taken from the puppeteer-core pin. Unset by default, so behaviour is unchanged unless explicitly opted in.

### Patch Changes

- [#12150](https://github.com/alwaysmeticulous/meticulous/pull/12150) [`e31cd70`](https://github.com/alwaysmeticulous/meticulous/commit/e31cd700185109bf0591167fa0a28c7dfda25742) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - `ensureBrowser` now honours `PUPPETEER_EXECUTABLE_PATH` when set to an existing binary, skipping the `@puppeteer/browsers` download/install path. This unblocks arm64 cloud-replay workers that bake Chrome for Testing outside puppeteer and point at it via that env var.

## 2.324.0

### Patch Changes

- [#11890](https://github.com/alwaysmeticulous/meticulous/pull/11890) [`daf7259`](https://github.com/alwaysmeticulous/meticulous/commit/daf72590468aee89a73dea858d003efe41385b75) Thanks [@claude](https://github.com/apps/claude)! - Bump the pinned `puppeteer-core` version from `24.14.0` to `24.42.0`, so the published packages install Chrome for Testing `147.0.7727.57` instead of `138.0.7204.157`. This matches the Chrome version already used by Meticulous's cloud replay infrastructure, keeping local recording/replay/debugging behavior consistent with cloud test runs.

## 2.323.0

### Patch Changes

- [#11718](https://github.com/alwaysmeticulous/meticulous/pull/11718) [`54741e1`](https://github.com/alwaysmeticulous/meticulous/commit/54741e1ab73a0e2ffa40e59eb7a0f8340b309095) Thanks [@OCzarnecki](https://github.com/OCzarnecki)! - Removed the unused `COMMON_CHROMIUM_FLAGS` export. It was a stale duplicate of the flag list actually used when launching Chromium for replays and crawls, and had drifted out of sync with it.

- [#11675](https://github.com/alwaysmeticulous/meticulous/pull/11675) [`8346ef7`](https://github.com/alwaysmeticulous/meticulous/commit/8346ef7ff80d1e24f1ce692a61789083a0cb187e) Thanks [@sesajad](https://github.com/sesajad)! - Name the cause in `executeWithRetry`'s retry warning. The retried error was only surfaced if every attempt failed, so a request that eventually succeeded — or one whose failure was swallowed by a caller — logged `Operation failed, retrying in 889ms (attempt 2 of 4)` with no indication of what went wrong.

## 2.321.0

### Patch Changes

- [#11571](https://github.com/alwaysmeticulous/meticulous/pull/11571) [`064702f`](https://github.com/alwaysmeticulous/meticulous/commit/064702f02963eff44863ea6676c015e60e5276c1) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add open review-comment counts to test-run diffs and add diff-comments CLI/MCP retrieval with nested replies, with resolved comments available on request. Share exact JSON serialization between CLI and MCP outputs.

## 2.310.0

### Patch Changes

- [#11163](https://github.com/alwaysmeticulous/meticulous/pull/11163) [`0d35d4d`](https://github.com/alwaysmeticulous/meticulous/commit/0d35d4d136ea4b0d5a7c0395189203e5831b6081) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Retry transient OpenSSL handshake errors (`ERR_SSL_PACKET_LENGTH_TOO_LONG`, `ERR_SSL_WRONG_VERSION_NUMBER`) in the shared HTTP retry helper, so clients recover from brief TLS/proxy glitches instead of failing on the first attempt.

## 2.301.0

### Minor Changes

- [#10213](https://github.com/alwaysmeticulous/meticulous/pull/10213) [`230db8c`](https://github.com/alwaysmeticulous/meticulous/commit/230db8ce6628ac7728497fe4f10d2e3d25387b5f) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - feat(agent): split custom test-run triggering into `agent upload-build` and `agent trigger-test-run`

  A build can now be registered once (`meticulous agent upload-build`, returning a `deploymentId`) and re-triggered against any base (`meticulous agent trigger-test-run --deploymentId …`), instead of the fused `ci upload-*` custom-trigger flags (now deprecated). Both agent commands wait for the run by default and print only essential output unless `--verbose` is passed; opt out of waiting with `--dontWaitForTestRunToComplete`. Adds the `uploadBuild`/`triggerTestRun` launcher helpers, the `agent*` client methods, and the `getStashCreateSha`/`getUntrackedFiles` git helpers.

  Also removes the `withUncommittedChanges` field from the deployment/test-run API surface (`@alwaysmeticulous/client`, `@alwaysmeticulous/remote-replay-launcher`, `@alwaysmeticulous/api`). It carried no behaviour the diff's presence didn't already convey — whether a run includes uncommitted changes is inferred from the uploaded git diff — so the redundant, foot-gun-prone flag is gone.

## 2.300.0

### Minor Changes

- [#10377](https://github.com/alwaysmeticulous/meticulous/pull/10377) [`df7aad6`](https://github.com/alwaysmeticulous/meticulous/commit/df7aad61870c8d6a1a64daa62f444256c78b7740) Thanks [@phreppo](https://github.com/phreppo)! - Add `sessionDescription` to custom-check snapshots. Each `Snapshot` now carries the session's short, human-readable description (what the user was doing in the session), or `null` when the session has no description. It is populated at replay time from data already in memory, so custom checks can label sessions in their reports without an extra lookup.

## 2.299.0

### Patch Changes

- [#10371](https://github.com/alwaysmeticulous/meticulous/pull/10371) [`ae52f77`](https://github.com/alwaysmeticulous/meticulous/commit/ae52f77bf4b3541da7c2eeb6fa10345c660d0c2c) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Improvements to replay downloading

## 2.298.0

### Patch Changes

- [#1237](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1237) [`5f5122a`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/5f5122a7e69d2f0b80dfb26bf883acc9e5e3743d) Thanks [@Genora51](https://github.com/Genora51)! - Retry backoff

## 2.293.0

### Minor Changes

- [#1219](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1219) [`762b5c7`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/762b5c7aa30b9f031164b5fb1594d79d313a5ce4) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - feat(cli): add agent JS coverage commands and resolve test runs by commit

## 2.290.3

### Patch Changes

- [#1199](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1199) [`09b9e8b`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/09b9e8bcd3b613fac3afcf778365d63051d8e557) Thanks [@Genora51](https://github.com/Genora51)! - Remove Bitbucket Pipelines `BITBUCKET_COMMIT` auto-detection for commit SHA resolution. Commit SHA is now always inferred via `git rev-parse HEAD` when not explicitly provided.

  For Bitbucket Pipelines pull-request builds, checkout the PR source tip at the start of your pipeline step (before building): `git reset --hard "$BITBUCKET_COMMIT"`. Bitbucket merges the destination branch into the source branch during Build Setup; Meticulous does not support testing that ephemeral merge commit.

## 2.287.1

### Patch Changes

- [#1176](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1176) [`57dddad`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/57dddad0861feb9f0bfc8947621106298cfe36b7) Thanks [@Genora51](https://github.com/Genora51)! - Auto-detect BitBucket SHAs

## 2.283.1

### Patch Changes

- [#1149](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1149) [`15ec7cc`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/15ec7cc7012bd641a80a140773c76f69c030daf0) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Patched a potential security vulnerability
