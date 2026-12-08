# @alwaysmeticulous/cli

## 3.18.0

### Minor Changes

- [#20861](https://github.com/alwaysmeticulous/meticulous/pull/20861) [`bb95098`](https://github.com/alwaysmeticulous/meticulous/commit/bb950989395be4c7db88e9235b51be3e63af546d) Thanks [@alexivanov](https://github.com/alexivanov)! - `ci upload-container` can now find companion assets inside the uploaded image when none are given. Today it recognises a built Next.js app (`.next/BUILD_ID`) and serves its `.next/static` for `^<basePath>/_next/static/`. It only does so for projects where Meticulous has turned this on (`autoDetectCompanionAssets` in the `registry/auth` response, which older backends don't send). Pass `--no-autoDetectCompanionAssets` (or `autoDetectCompanionAssets: false` to `uploadContainer`) to opt out. Explicit `--companionAssets*` flags still take precedence. If detection or the extra upload fails, the container is uploaded without companion assets, as before.

- [#20351](https://github.com/alwaysmeticulous/meticulous/pull/20351) [`6ce4c5b`](https://github.com/alwaysmeticulous/meticulous/commit/6ce4c5b83ab3534ec2341578b8ec072c58db94b5) Thanks [@alexivanov](https://github.com/alexivanov)! - `meticulous onboard` now installs Meticulous in Next.js App Router apps instead of stopping at an unsupported-SSR warning. When it finds an App Router app (a root layout and no `pages/` directory) it also installs the Meticulous backend recorder on the Next.js server (`instrumentation.ts`, `serverExternalPackages`, session-id header, `upload-container` CI), so replays can answer the server's own data fetches. The recorder is only imported where it records, so production servers never load it. Pass `--no-backend` to skip the backend recorder, or `--backend` to add it to a Next.js Pages Router app. Nuxt, Remix and SvelteKit with SSR still need a guided install.

### Patch Changes

- [#20735](https://github.com/alwaysmeticulous/meticulous/pull/20735) [`dd77e48`](https://github.com/alwaysmeticulous/meticulous/commit/dd77e48dc8fa100ae59d8924b29a525ae56d396c) Thanks [@narobertson42](https://github.com/narobertson42)! - The CLI bundle now includes workspace packages from their TypeScript sources, so unused code in their dependencies is tree-shaken. `dist/index.js` shrinks by about 2.3 MB (minified) and every command starts about 65 ms faster. `initSentry` no longer tries to register Sentry's ESM loader hook, which CommonJS programs never need.

- [#20715](https://github.com/alwaysmeticulous/meticulous/pull/20715) [`7f9d07a`](https://github.com/alwaysmeticulous/meticulous/commit/7f9d07ae0392980ea420a51ad422d2a0d5fd831c) Thanks [@narobertson42](https://github.com/narobertson42)! - The CLI now caches compiled code on disk outside CI (Node 22.1 and later), so repeat runs start faster. Set `NODE_DISABLE_COMPILE_CACHE=1` to turn it off, or `NODE_COMPILE_CACHE=<dir>` to choose the folder or to turn it on in CI.

- [#20818](https://github.com/alwaysmeticulous/meticulous/pull/20818) [`7713038`](https://github.com/alwaysmeticulous/meticulous/commit/77130386ec18e903c1e68d310984eeb40974fe03) Thanks [@Que3216](https://github.com/Que3216)! - `meticulous onboard`'s replay-tuning guidance now points to the admin-only `features.enableNextPrerenderRevalidate` project setting, instead of a Meticulous-side feature flag, for re-rendering Next.js prerendered pages during replay.

- [#20776](https://github.com/alwaysmeticulous/meticulous/pull/20776) [`ce1be32`](https://github.com/alwaysmeticulous/meticulous/commit/ce1be327966ef10696ffbbfcc27e3f90b42338c4) Thanks [@alexivanov](https://github.com/alexivanov)! - `meticulous onboard` now has SSR apps build their server code with source maps (for example `experimental.serverSourceMaps` for Next.js, with the `.map` files copied into a standalone build), so Meticulous can attribute the server-side code each replay runs to the repository's source files.

## 3.17.0

### Minor Changes

- [#20115](https://github.com/alwaysmeticulous/meticulous/pull/20115) [`3132a40`](https://github.com/alwaysmeticulous/meticulous/commit/3132a4001527a5e1532ec55796bac74b2e91261d) Thanks [@dennysem](https://github.com/dennysem)! - `ci agent-test` can launch the full-stack Agent swarm with `--fullStackConfig` (inline YAML or JSON) or `--fullStackConfigFile`: the container's components, the services such as a database to start beside them, and how their outbound calls are handled. It needs `--localImageTag` or the `--deploymentId` of an uploaded container, and can't be combined with `--backendUrl`, `--enableLocalMocks` or `--previewUrlAgentSwarm`. Its runs are a third Agent swarm kind, `full-stack`, reported apart from the regular and preview URL runs: `agent agent-swarm-run` and `agent agent-swarm-run-case` take `--swarmKind full-stack`, and the client's `AgentSwarmRunKind` gains `"full-stack"`. The launch API's `container` and `deployment` app targets gain an optional `fullStack`, and a server that runs it answers with `swarmKind: "full-stack"`; the CLI warns when a server that predates full-stack runs launched a regular run instead. Older clients send no config, so their launches are unchanged; an older CLI reads a full-stack run as it reads a regular one, apart from the `swarmKind` it prints.

- [#20736](https://github.com/alwaysmeticulous/meticulous/pull/20736) [`439430c`](https://github.com/alwaysmeticulous/meticulous/commit/439430cba36cdd176726ce12af73c04065148312) Thanks [@OCzarnecki](https://github.com/OCzarnecki)! - `ci agent-test` takes `--neverFallBackToLocalMocks`: every Agent swarm case stays on the live backend, so a case that gets blocked on it (for example by a backend setup issue) stays blocked instead of retrying against mocked API responses. Without it, the project's Agent swarm setting decides, as before. The launch API and `generateSessions` gain an optional `mockFallback` that overrides that setting for the launch; older clients don't send it, so their launches are unchanged.

### Patch Changes

- [#20463](https://github.com/alwaysmeticulous/meticulous/pull/20463) [`9b6568d`](https://github.com/alwaysmeticulous/meticulous/commit/9b6568d3feea5e74bba372410665eb7c3356a65c) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Chrome launched by `meticulous record`, the login capture and the step-through debugger now exits when the CLI process dies, even when it is killed with SIGKILL, instead of running on in the background. Adds `launchBrowserTiedToThisProcess` to `@alwaysmeticulous/common`.

- [#20705](https://github.com/alwaysmeticulous/meticulous/pull/20705) [`539cedc`](https://github.com/alwaysmeticulous/meticulous/commit/539cedc5d5caf9e4934e416da8088ebb100226c0) Thanks [@narobertson42](https://github.com/narobertson42)! - Bundle a single copy of yargs: the unused `@puppeteer/browsers` CLI module no longer pulls a second yargs 18 tree (yargs-parser, cliui, string-width, wrap-ansi and friends) into the CLI bundle.

- [#20697](https://github.com/alwaysmeticulous/meticulous/pull/20697) [`8eb5819`](https://github.com/alwaysmeticulous/meticulous/commit/8eb5819ea74b490f34f85ce59c549cf36f3c0d53) Thanks [@narobertson42](https://github.com/narobertson42)! - The CLI bundle no longer includes the PAC proxy resolver (a JavaScript engine plus parser, about 1.6 MB, 8% of the bundle). `HTTPS_PROXY` / `HTTP_PROXY` with an `http://`, `https://` or `socks://` proxy, and `NO_PROXY`, work as before. A `pac+…` proxy URL, which was never documented, now fails with an error saying it is not supported.

- [#20707](https://github.com/alwaysmeticulous/meticulous/pull/20707) [`c8bff8d`](https://github.com/alwaysmeticulous/meticulous/commit/c8bff8de98e3c9a189c8829cef54111742099039) Thanks [@narobertson42](https://github.com/narobertson42)! - Ships a smaller CLI that starts faster: the bundled `dist/index.js` is now whitespace- and syntax-minified (20.1 MB to 13.8 MB; function names in stack traces are kept), and the package only publishes the type declarations its `types` entry reaches (4 files instead of 257).

- [#20708](https://github.com/alwaysmeticulous/meticulous/pull/20708) [`779a5c3`](https://github.com/alwaysmeticulous/meticulous/commit/779a5c3814bc1b64244b0d74df598f1222fa0044) Thanks [@narobertson42](https://github.com/narobertson42)! - The CLI's interactive prompts now use the modular `@inquirer/*` prompts instead of `inquirer` 8, which drops rxjs, lodash and chardet from the CLI bundle (about 0.85 MB smaller). Pressing Ctrl-C at any prompt now exits with code 130 and prints nothing more. Before, some prompts exited with code 0, and the project and app pickers printed "User force closed the prompt" and exited with code 1.

  Without an interactive terminal, `meticulous debug clean` now exits 1 and says to pass `--all`, instead of printing the prompt and stopping without deleting anything.

- [#20585](https://github.com/alwaysmeticulous/meticulous/pull/20585) [`7ceaed1`](https://github.com/alwaysmeticulous/meticulous/commit/7ceaed182ae5961d1a39944e090236c436faad5f) Thanks [@narobertson42](https://github.com/narobertson42)! - The `replay --debugger` step-through UI is now built with Vite (React and Tailwind 4) into three static files (218 KB), replacing the Next.js static export (432 KB). It is served by Node's built-in `http` module on `127.0.0.1` instead of Express, which drops Express from the CLI bundle. The UI behaves the same; its violet accents follow Tailwind 4's palette.

- [#20720](https://github.com/alwaysmeticulous/meticulous/pull/20720) [`367f619`](https://github.com/alwaysmeticulous/meticulous/commit/367f619f51d89fef67a554bf90c98d5d48f5a44b) Thanks [@Genora51](https://github.com/Genora51)! - Refresh `replay --debugger` with Meticulous’s dark theme, a compact event timeline, and a dedicated view for the next event’s JSON. Each row makes clear whether its action plays that event or pauses before it. The full debugger state remains available on demand.

- [#20592](https://github.com/alwaysmeticulous/meticulous/pull/20592) [`62ebdfb`](https://github.com/alwaysmeticulous/meticulous/commit/62ebdfbd4c0b09b5c8e73c751931de4715da418c) Thanks [@narobertson42](https://github.com/narobertson42)! - The published packages no longer include compiled tests, and the CLI no longer ships its source maps, which shrinks the CLI download by about a third.

- [#19958](https://github.com/alwaysmeticulous/meticulous/pull/19958) [`635cc96`](https://github.com/alwaysmeticulous/meticulous/commit/635cc9636878fe042bd20d1f2348b4ac7663aa39) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `meticulous agent swarm-local` shares less from your machine:

  - It never serves files that a filter driver such as git-crypt or transcrypt decrypts in your checkout, nor more kinds of credential files (cloud CLI credentials, kubeconfigs, Apple `.p8` keys, `secrets.yml` and others).
  - It never forwards the Node.js inspector, Chrome remote debugging or Docker Engine API ports, and never suggests `--allowPort` for them.
  - Before the run starts, it lists the untracked files the agents can read and reminds you that the agent can reach everything served on the forwarded ports.

## 3.16.0

### Patch Changes

- [#19906](https://github.com/alwaysmeticulous/meticulous/pull/19906) [`551de3a`](https://github.com/alwaysmeticulous/meticulous/commit/551de3a6e3e0e76aaf457600020c7ae13179ca01) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `network-log/` marks GraphQL requests whose served response lacks fields the query selects (`missing-fields=Query.user.newField,...`), usually because a query the PR changed was served an older recording of the same operation. Only fields every response must contain are listed: fields under a directive (`@include`, `@skip`, `@defer`, ...) or under a type condition the object's `__typename` doesn't match are not, and persisted queries without query text, responses with `errors` and recordings of a different operation aren't checked. The workspace instructions explain that behaviour depending on those fields can't be verified from the replay.

- [#19795](https://github.com/alwaysmeticulous/meticulous/pull/19795) [`0acdbc4`](https://github.com/alwaysmeticulous/meticulous/commit/0acdbc4663dce030ee8eff67c8d76210e44c8de2) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Debug workspaces now compare head and base for you and give more detail on requests and coverage:
  - New `head-vs-base/<head>-vs-<base>/`: diffs of the two replays' filtered logs, network log and events index that ignore what differs between any two replays (hosts, IPs, bundle hashes, build IDs, timeline indices, virtual times), the replay settings that differ, the feature-flag overrides each replay got, and, when head and base replayed different copies of the session, a diff of their recorded requests.
  - Recorded requests are numbered in the order they started (`#<n>` in `session-requests/`, `rec=#<n>` in `network-log/`). They used to be labelled with Polly's `_order`, which only counts repeats of an identical request, so most recordings were `#0` and a different recording served in head and base looked the same.
  - The filtered logs also strip private replay host IPs, short bundle hashes and build IDs.
  - `network-log/` says what differs between a request and the recording a loose match served (`differs=`), why the match index relaxed or declined a match (`why=`), for a request that got no recording (`NO-RECORDING`) which recordings of the same endpoint the session has, and marks a request that failed during recording and was failed the same way in replay as `RECORDED-FAILURE`.
  - `session-requests/` shows 300 characters of each body, and writes the full, pretty-printed bodies of longer ones to `session-requests/<sessionId>/<n>.txt`.
  - New `coverage-diff/<head>-vs-<base>.pr-diff.txt`: the PR diff with each changed line marked as run or not. Tests, stories, configs and type declarations that neither replay executed are no longer reported as "not executed".
  - Generated and very large files are moved out of `pr-diff.txt` into `pr-diff.omitted.txt`.
  - The targeted screenshot's head and base images are copied to `screenshot-images/`. A screenshot can be targeted by its file name or by the name the Meticulous API uses (e.g. `end-state`, `after-event-552`).
  - `context.json` only maps the targeted (or differing) screenshots; every screenshot is in `screenshot-map.tsv`. It also has `headVsBase` and `screenshotImages`.
  - The workspace instructions document the formats of `mapped-coverage.json` and the stylesheet content in screenshot metadata.
  - WebSocket and EventSource URLs in session summaries and the events index have their query values and token-like path segments redacted.
  - `writeContextJson` callbacks (of `generateDebugWorkspace` and `runDebugPipeline`) get a new last argument with the head-vs-base results and screenshot image paths.

- [#19566](https://github.com/alwaysmeticulous/meticulous/pull/19566) [`3eec41b`](https://github.com/alwaysmeticulous/meticulous/commit/3eec41be9f77f645ed4ed0332254217cd210dc43) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Upgrade to puppeteer-core 25.18.1 and `@puppeteer/browsers` 3.2.7, so local replays and recordings
  download Chrome for Testing 157.0.8103.78 (was 156.0.8078.47), matching cloud replays.

## 3.15.0

### Patch Changes

- [#19775](https://github.com/alwaysmeticulous/meticulous/pull/19775) [`514608e`](https://github.com/alwaysmeticulous/meticulous/commit/514608e1c33557fa9b553f6f32ac909a4c223490) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `meticulous agent swarm-local` keeps reconnecting, rather than reporting the run finished, when the relay closes its connection because it couldn't confirm with Meticulous that the run is still active, and says so.

- [#19792](https://github.com/alwaysmeticulous/meticulous/pull/19792) [`02e3f2d`](https://github.com/alwaysmeticulous/meticulous/commit/02e3f2d37f45d2347e6f2533813395e8405dcd5b) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `meticulous agent swarm-local`'s "keep this machine awake" notice now suggests running it under `caffeinate -i` on macOS to prevent idle sleep.

- [#19771](https://github.com/alwaysmeticulous/meticulous/pull/19771) [`5d07a3c`](https://github.com/alwaysmeticulous/meticulous/commit/5d07a3c62dd6c646ee27410dfb420f3963f3e65b) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `meticulous agent swarm-local` now closes a forwarded connection as soon as your local app closes it, so the cloud worker never sends a request on a connection your app has already dropped.

- [#19829](https://github.com/alwaysmeticulous/meticulous/pull/19829) [`e3df481`](https://github.com/alwaysmeticulous/meticulous/commit/e3df481f04ccbd457228d62f40f50474f1507478) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `meticulous agent swarm-local` now runs every planned flow at once by default: `--parallelism` defaults to, and accepts up to, 8 (was 4), the most flows a run plans. Pass a lower `--parallelism` if your dev server or machine struggles with several flows loading it at once.

- [#19815](https://github.com/alwaysmeticulous/meticulous/pull/19815) [`0c46dfd`](https://github.com/alwaysmeticulous/meticulous/commit/0c46dfdec57597e2a1958510d43df8d461657c64) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `meticulous agent swarm-local` now ends its summary with the run id, how to inspect the run with the Meticulous MCP, and how to rerun with `--continueFrom`. `agent agent-swarm-run` and `agent agent-swarm-run-case` now say to look up such a run by that id with `--swarmRunId`.

- [#19789](https://github.com/alwaysmeticulous/meticulous/pull/19789) [`8a52c31`](https://github.com/alwaysmeticulous/meticulous/commit/8a52c31530616e92265d22a131589ae0ba5425b0) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `meticulous agent swarm-local` now sends the repository's file listing in pages when the cloud asks for it that way, so Agent swarm can measure edit coverage on large repositories instead of working from a listing cut short to fit one message. It still lists only the files it would serve, and lists them once per request rather than once per page.

- [#19752](https://github.com/alwaysmeticulous/meticulous/pull/19752) [`0624353`](https://github.com/alwaysmeticulous/meticulous/commit/06243530564cad96d2a1a2f9bef4493bd1ef1f03) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `meticulous agent swarm-local` no longer sends Sentry trace headers (`sentry-trace`, `baggage`) with its check that your local app is up.

- [#19937](https://github.com/alwaysmeticulous/meticulous/pull/19937) [`2bfb0c0`](https://github.com/alwaysmeticulous/meticulous/commit/2bfb0c046f32aed7e3d31143cfec5382813c88d6) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `meticulous agent swarm-local` now shows progress while a run is in flight: when it's planning, how many flows it planned, and how many are done. It no longer suggests rerunning with `--continueFrom` when every flow passed.

- [#19774](https://github.com/alwaysmeticulous/meticulous/pull/19774) [`8ddf29c`](https://github.com/alwaysmeticulous/meticulous/commit/8ddf29cf2a26d89065fa1167ff5acf750c2d3710) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `meticulous agent swarm-local` fixes:
  - Code search works on Windows and ignores your own ripgrep config (`RIPGREP_CONFIG_PATH`).
  - Search results cut lines longer than 2 KB, so a match in a minified bundle no longer fails the whole search.
  - Without ripgrep, search skips binary files and files over 2 MB, and stops on time even within one large file.
  - The diff the agents read stays up to date with your edits instead of being fixed at the first read.
  - A connection to the relay that drops as soon as it opens no longer restarts the reconnect window each time, or repeats the "Reconnecting" notice.
  - Sentry error reports no longer include option values such as `--apiToken` or `--description`.

- [#19773](https://github.com/alwaysmeticulous/meticulous/pull/19773) [`716d8a5`](https://github.com/alwaysmeticulous/meticulous/commit/716d8a50783e686b9a9fa23379d5c4a8b6b97926) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `meticulous agent swarm-local` now sends git's raw diff of your files whatever your git config says: it no longer runs `textconv` filters (such as `sops -d`, which sent decrypted secrets), external diff tools or colors. It also never serves more files that usually hold credentials, such as `*.env`, `.envrc`, `.dev.vars`, `.npmrc`, `.netrc`, `.git-credentials`, Terraform state and variables, service-account JSON, keystores and SSH keys under custom names, and no longer sends local file paths or git's error output to the cloud when a source request fails.

- [#19732](https://github.com/alwaysmeticulous/meticulous/pull/19732) [`beb60af`](https://github.com/alwaysmeticulous/meticulous/commit/beb60af42248260ca65af381281b05ad0ba20dfa) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `meticulous agent swarm-local` now says "The cloud worker connected." once instead of twice.

## 3.14.1

### Patch Changes

- [#19681](https://github.com/alwaysmeticulous/meticulous/pull/19681) [`ac6c1ee`](https://github.com/alwaysmeticulous/meticulous/commit/ac6c1ee08cd862635051672b3534deaa61981581) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Harden code search over a local checkout (used by `meticulous agent swarm-local`). `LocalSourceBackend.searchCode` now only hands ripgrep the requested paths that are servable files, or directories holding them that no symlink leads into, and passes each once. Matches are checked against the cached list of servable files, so a search costs the same whether or not it matches something it won't serve. A search stops after 20 seconds or 10,000 matches (served or not), and a failure is reported without ripgrep's own output. The connector now serves at most 8 source requests at once, queues up to 64 more, and asks the worker to retry beyond that.

- [#19680](https://github.com/alwaysmeticulous/meticulous/pull/19680) [`82ffa12`](https://github.com/alwaysmeticulous/meticulous/commit/82ffa1266b38e05f016ec74538d6ac143e2db63f) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `agent swarm-local --network`: say that mocks mode sends responses recorded in your project's sessions to your local app, and that a connected run never gets recorded cookies, storage, logins, Auth0 tokens or session custom data.

- [#19679](https://github.com/alwaysmeticulous/meticulous/pull/19679) [`ebbc88f`](https://github.com/alwaysmeticulous/meticulous/commit/ebbc88f9fa172219229c4173758fe6b8e9853bb8) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `meticulous agent swarm-local` shows any warnings the backend returns when it creates the run, such as a run started with a project API token not getting the project's shared login settings. The client adds `warnings` to `CreateConnectedAgentSwarmRunResponse`.

## 3.14.0

### Minor Changes

- [#19490](https://github.com/alwaysmeticulous/meticulous/pull/19490) [`b7cb1c8`](https://github.com/alwaysmeticulous/meticulous/commit/b7cb1c8b7a3f84288effdeef3c1b2d9039234fe9) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add `meticulous agent swarm-local`, a hidden preview command that runs Agent swarm in the cloud against an app served on this machine. `--appUrl` must be on localhost, a `*.localhost` name, 127.0.0.1 or `[::1]`. It checks the login, project and app first, creates a connected run, then serves the run's source requests from the local checkout and forwards the cloud browser's connections to the app's port and each `--allowPort` (loopback only, plus `--allowHost` names that resolve to loopback) until the run ends. It exits 0 when every flow passed, 1 when any failed, 2 when any was blocked, the run didn't finish or it couldn't start yet (another connected run starting on the project, a connected-run limit reached, or the service briefly unavailable), and 3 for usage and preflight errors; `--json` prints the final summary on stdout. The client adds `createConnectedAgentSwarmRun`; local-source adds `fileChangesLookupToJson` and `fileChangesLookupFromJson`.

### Patch Changes

- [#19538](https://github.com/alwaysmeticulous/meticulous/pull/19538) [`2000f09`](https://github.com/alwaysmeticulous/meticulous/commit/2000f09673b96d6089a4c2a58ee0844c1811d4a0) Thanks [@alexivanov](https://github.com/alexivanov)! - Report the external hosts Agent swarm's egress policy blocked on purpose: `AgenticRunEvidence.blockedHosts` and `AgentSwarmRunEvidence.blockedHosts` (with the new `AgenticRunBlockedHost` and `AgenticRunBlockedResourceKind` types), and `runEvidence.blockedHosts[i]` lines in `meticulous agent agent-swarm-run-case`.

## 3.13.0

### Minor Changes

- [#19322](https://github.com/alwaysmeticulous/meticulous/pull/19322) [`5fe16d8`](https://github.com/alwaysmeticulous/meticulous/commit/5fe16d8b03d5f913b80ba9bbe3644bc2d6675cbe) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Agent swarm: mark a blocked case whose failure already existed in the app before the pull request as an existing issue. The client adds an optional `existingIssue` to case summaries and case responses, `notCausedByChange` and `existingBug` to failure checks, and `notCausedByChange` to result cases and failures. `agent agent-swarm-run` adds a trailing `existingIssue` column, and `agent agent-swarm-run-case` prints `existingIssue`, `check.notCausedByChange` and `check.existingBug` when present.

- [#19414](https://github.com/alwaysmeticulous/meticulous/pull/19414) [`aa45985`](https://github.com/alwaysmeticulous/meticulous/commit/aa459857c0dcc6598905dab18b471da43efe8557) Thanks [@Genora51](https://github.com/Genora51)! - Add CI OIDC token exchange support (`exchangeCiOidcToken`, `requestGitHubActionsOidcToken`, `resolveCiOidcAccessToken`), automatic CI OIDC fallback in `resolveAuthToken`, and the `meticulous auth exchange-oidc` CLI command.

### Patch Changes

- [#19387](https://github.com/alwaysmeticulous/meticulous/pull/19387) [`621995e`](https://github.com/alwaysmeticulous/meticulous/commit/621995e8164a906309854992cbd156c454c13878) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add an optional `mockedBackend` flag to `AgenticRunResultCase` and `AgentSwarmCaseResponse` to mark live-backend cases that executed against recorded mocks (either mock-fallback retries or saved flows replayed on mocks), and update `agent agent-swarm-run` help text accordingly.

- [#19292](https://github.com/alwaysmeticulous/meticulous/pull/19292) [`b5199fe`](https://github.com/alwaysmeticulous/meticulous/commit/b5199fe741ed0b8348f0336d918c33ebc5fed0e1) Thanks [@narobertson42](https://github.com/narobertson42)! - `meticulous onboard` links to the All sessions view of the project's Sessions tab, and its bundled docs call the project's selected sessions the Golden set.

## 3.12.0

### Minor Changes

- [#18364](https://github.com/alwaysmeticulous/meticulous/pull/18364) [`207f426`](https://github.com/alwaysmeticulous/meticulous/commit/207f426056918e94958a365e1e26f49b82fed0f3) Thanks [@dennysem](https://github.com/dennysem)! - `meticulous agent agent-swarm-run` and `agent-swarm-run-case` take `--swarmKind` (`regular` or `preview-url`) to pick which of a commit's Agent swarm runs to read; without it they return the regular run, or the preview URL run when the commit has no regular one. Their run reports its `swarmKind`, and `meticulous agent agent-swarm-runs` gains a `swarmKind` column. The client's `AgentSwarmRunInfo`, `AgentSwarmRunListItem` and `AgentSwarmRunTarget` gain `swarmKind`, typed by the new `AgentSwarmRunKind`.

- [#18860](https://github.com/alwaysmeticulous/meticulous/pull/18860) [`9dbf832`](https://github.com/alwaysmeticulous/meticulous/commit/9dbf832b8717b2d0be0e2f900404effa967e3c60) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Add `meticulous agent test-run-replays` and the client's `getTestRunReplays`: list every session a test run replayed, with its result and its head replay, base replay and replay diff ids. Sessions whose screenshots all matched are listed too, so a run with no differences still names the replays to pass to `agent timeline`, `agent dom` or `agent timeline-diff`. Paged with `--limit` / `--offset`, and blocks until the run has finished unless `--dontWaitForTestRunToComplete` is passed. Needs a backend that serves `GET agent/test-runs/:id/replays`; an older one answers 404.

- [#18066](https://github.com/alwaysmeticulous/meticulous/pull/18066) [`1ebaa92`](https://github.com/alwaysmeticulous/meticulous/commit/1ebaa92dcbfe23db259dbd7371ceee52194b478f) Thanks [@sesajad](https://github.com/sesajad)! - Add `ci agent-test --hostRewriteRegex` and launch API support for overriding the project's Agent swarm custom host rewrite regex.

- [#17830](https://github.com/alwaysmeticulous/meticulous/pull/17830) [`7f5277d`](https://github.com/alwaysmeticulous/meticulous/commit/7f5277d6e80a496c947f92d389e822ab08042f71) Thanks [@Genora51](https://github.com/Genora51)! - Add `meticulous download coverage`, which writes a test run's line coverage as an LCOV file and a table of which case hit which lines. `--scope=executed` (the default) includes the cases the run replayed. `--scope=selected-set` includes every configured session, and `--latestForProject` selects the run the project coverage page uses.

- [#18365](https://github.com/alwaysmeticulous/meticulous/pull/18365) [`f071905`](https://github.com/alwaysmeticulous/meticulous/commit/f0719051049a808212bfda2d3aacfba49f9ea4d7) Thanks [@dennysem](https://github.com/dennysem)! - Add `meticulous ci agent-test --previewUrlAgentSwarm`, which launches the preview-URL Agent swarm: agents test the live preview at `--backendUrl`, which serves every path, backend included. It runs beside the regular Agent swarm, with its own settings, status check and pull request comment. `--assetsDir` is optional with the flag (a placeholder is uploaded), and `--backendProxyPaths` defaults to `/`. The launch request takes a `swarmKind`, which the response echoes; the CLI warns when a backend that predates it launched a regular run instead, and `--json` prints `swarmKind` when the backend reports it.

- [#18549](https://github.com/alwaysmeticulous/meticulous/pull/18549) [`ed3ebcc`](https://github.com/alwaysmeticulous/meticulous/commit/ed3ebccee04e4c688ee32cef580bb5f6c1247ab3) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Remove secure tunnels. Meticulous no longer runs tests through a tunnel, and tunnel test runs were already rejected by the backend. `ci run-with-tunnel` (and its `run-all-tests-in-cloud` alias) and `ci start-tunnel` now fail straight away with migration guidance. `executeRemoteTestRun` and `TunnelData` are removed from `@alwaysmeticulous/remote-replay-launcher`, and `executeSecureTunnelTestRun` from `@alwaysmeticulous/client` / `@alwaysmeticulous/api`. Use `ci upload-assets` for static builds or `ci upload-container` for apps that need a server instead. The onboarding agents and docs shipped with `meticulous onboard` now recommend those.

- [#17978](https://github.com/alwaysmeticulous/meticulous/pull/17978) [`51eaf31`](https://github.com/alwaysmeticulous/meticulous/commit/51eaf310a88eeeaf3acab5ac0b90bd5117212083) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent dom-diff`, `image-urls`, `image-files`, `diff-comments`, `timeline-diff` and `timeline-event-diff` accept optional `--project` and `--testRunId`. The replay diff ID already identifies both, so they are only checked against it. The matching client functions accept the same two options.

- [#17983](https://github.com/alwaysmeticulous/meticulous/pull/17983) [`8803e0a`](https://github.com/alwaysmeticulous/meticulous/commit/8803e0afb0386abf4b6e1bd5a4753d87f779414e) Thanks [@sesajad](https://github.com/sesajad)! - Add repeatable `ci agent-test --egressRule` options and launch API support for extra per-run Agent swarm browser egress rules.

### Patch Changes

- [#18110](https://github.com/alwaysmeticulous/meticulous/pull/18110) [`b1fad61`](https://github.com/alwaysmeticulous/meticulous/commit/b1fad616e14c04f1c3780937a240c760222a4b75) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Share the `meticulous try` candidate pull request scorer through `@alwaysmeticulous/common/candidate-prs`.

- [`e4e0520`](https://github.com/alwaysmeticulous/meticulous/commit/e4e052007eb53a738309376dfb794deb1aeae38f) Thanks [@phreppo](https://github.com/phreppo)! - `meticulous agent complete-base-run` now reports the backend's per-project daily limit on completing base runs as a plain error message, instead of an unexpected failure.

- [#19047](https://github.com/alwaysmeticulous/meticulous/pull/19047) [`e790169`](https://github.com/alwaysmeticulous/meticulous/commit/e7901691eadc4c59e67d0174de6ac4629c1a3912) Thanks [@phreppo](https://github.com/phreppo)! - `agent complete-base-run --help` now says when not to use the command: PR test runs never need it, and it shouldn't run in CI on every commit, since completing a base run costs a full replay of its selected set. For a recurring whole-commit figure, run it on a schedule or read `agent js-coverage --latestForProject`.

- [#18520](https://github.com/alwaysmeticulous/meticulous/pull/18520) [`b0eb7b3`](https://github.com/alwaysmeticulous/meticulous/commit/b0eb7b3967fff34c267a220f8493a928fa838709) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - `@alwaysmeticulous/public-prompts/onboard` exports `inlineImportedDocConstants`, which inlines the constants a Meticulous docs module imports so an agent reads the same content the docs site renders. `meticulous onboard` now takes it from there; its behaviour is unchanged.

- [#18316](https://github.com/alwaysmeticulous/meticulous/pull/18316) [`1ffbc15`](https://github.com/alwaysmeticulous/meticulous/commit/1ffbc154fcee5958c731b2984c395900a50abac5) Thanks [@calebgcc](https://github.com/calebgcc)! - `meticulous onboard`'s codebase review now records whether the server runs as CommonJS or ES modules, and treats postgres.js as always needing the backend recorder's wrapper. pg and ioredis count as recorded automatically only when a CommonJS server loads them with `require`.

- [#18872](https://github.com/alwaysmeticulous/meticulous/pull/18872) [`bd553b2`](https://github.com/alwaysmeticulous/meticulous/commit/bd553b27f8a2a25af38f33443c6fa4f3e4854355) Thanks [@narobertson42](https://github.com/narobertson42)! - Raise the allowance of `agent promote-sessions`: up to 100 sessions per call, and up to 10% of the project's selected-set size or 100 sessions between two session selections, whichever is larger.

- [#17984](https://github.com/alwaysmeticulous/meticulous/pull/17984) [`c845cd2`](https://github.com/alwaysmeticulous/meticulous/commit/c845cd2e4f4d86a3147162100285645fc904ed32) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent sessions --visitedUrlFilter` documents that the glob is matched against the whole URL, scheme included, so it should start with `*` to match part of one. `agent sessions` now also prints the backend's notes when the first page is empty.

## 3.11.0

### Minor Changes

- [#17689](https://github.com/alwaysmeticulous/meticulous/pull/17689) [`fd06dd3`](https://github.com/alwaysmeticulous/meticulous/commit/fd06dd344b159f15de673548cad4487a3cfd008a) Thanks [@adrikoz](https://github.com/adrikoz)! - Harden `meticulous crawl`:
  - New `--project <id | org/proj | proj>` flag chooses which project sessions are recorded into (one-off override of the OAuth default; must match a project-scoped API token's project).
  - New repeatable `--allowedPathPrefix <path>` flag restricts the crawl to URLs under the given path prefix(es) on the start URL's origin.
  - `crawl` now exits non-zero when the crawler crashes before finishing. Sessions recorded before the crash are still listed and written to `--outputFile` (which now includes a `crawlerFailed` field), but no test run is created.
  - Stopping a crawl (session cap, timeout or Ctrl+C) now shuts the browser down gracefully after a short flush delay, so sessions in flight are no longer lost.
  - Fixed an unhandled `Target closed` rejection that could kill the crawler mid-run on pages with iframes or popups.

- [#17591](https://github.com/alwaysmeticulous/meticulous/pull/17591) [`166f0b7`](https://github.com/alwaysmeticulous/meticulous/commit/166f0b78f33802cccd752952f6bad585ec3279d4) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add optional commit-upload deduplication support so repeat CI asset and container uploads for the same commit within a short window can reuse an existing healthy deployment and test run instead of re-uploading artifacts.

- [#17620](https://github.com/alwaysmeticulous/meticulous/pull/17620) [`8f6ae99`](https://github.com/alwaysmeticulous/meticulous/commit/8f6ae99147399e84b1492a024f038b0744f1ae44) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - When a test run trigger hits a GitHub server error and the server schedules a retry, report it as a skip that says the run will be created once GitHub recovers (rather than once the rate limit resets), with the `--json` skip reason `github_server_error_retry_scheduled`. Older clients keep working: clients from 3.1.0 report the same retry as a rate-limit skip, and older clients are answered with a placeholder test run instead.

### Patch Changes

- [#17353](https://github.com/alwaysmeticulous/meticulous/pull/17353) [`78c51f8`](https://github.com/alwaysmeticulous/meticulous/commit/78c51f811b985790e47a588a8bd0d2cf6d46152a) Thanks [@sesajad](https://github.com/sesajad)! - Allow `ci agent-test --previewUrl` to launch Agent swarm against a hosted frontend URL directly, without uploading a build.

- [#17295](https://github.com/alwaysmeticulous/meticulous/pull/17295) [`0068fd5`](https://github.com/alwaysmeticulous/meticulous/commit/0068fd5042b0110d8bd8490128e13f5da3157bf9) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Upgrade to puppeteer-core 25.16.0 and `@puppeteer/browsers` 3.2.6, so local replays and recordings
  download Chrome for Testing 156.0.8078.47 (was 154.0.8037.57), matching cloud replays.

  `@alwaysmeticulous/browser-installer` no longer depends on puppeteer-core at runtime: the Chrome
  build it installs is now a constant in the package.

  `@alwaysmeticulous/record` still depends on puppeteer-core, which since 25.13 depends on
  `chromium-bidi@157.0.8090-0`. From 157.0.8080-0 onwards, chromium-bidi is published without npm
  provenance (earlier versions had it), so pnpm projects with `trustPolicy: no-downgrade` reject it
  with `ERR_PNPM_TRUST_DOWNGRADE`. Puppeteer only loads chromium-bidi when launching Chrome with
  `protocol: "webDriverBiDi"`, which Meticulous never does. If your project hits this, either add
  `chromium-bidi@157.0.8090-0` to `trustPolicyExclude`, or remove the package with the pnpm override
  `"chromium-bidi": "-"` (the override isn't safe if you bundle puppeteer-core with esbuild, because
  esbuild follows puppeteer's import of chromium-bidi).

- [#17364](https://github.com/alwaysmeticulous/meticulous/pull/17364) [`c25728c`](https://github.com/alwaysmeticulous/meticulous/commit/c25728c4b8f5e1653912bacf93116907771256b0) Thanks [@sesajad](https://github.com/sesajad)! - Allow `ci agent-test --previewUrl --basePreviewUrl --baseSha` to launch Agent swarm comparing an explicit pair of hosted preview URLs.

## 3.10.0

### Minor Changes

- [#17298](https://github.com/alwaysmeticulous/meticulous/pull/17298) [`eb2c588`](https://github.com/alwaysmeticulous/meticulous/commit/eb2c5883b55d502bb2233ac66ae0a0143e6d494f) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous agent test-runs` takes `--testRunIds` to list just those test runs, and `getTestRuns` takes the matching `testRunIds` option. Each must be a pull request test run of the project; the call fails, naming them, if any ID isn't one.

- [#17314](https://github.com/alwaysmeticulous/meticulous/pull/17314) [`1e2bb96`](https://github.com/alwaysmeticulous/meticulous/commit/1e2bb969e908efe9b5e5949febd3d61cf89cf1bb) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - `meticulous try`: concurrent trials in different repositories no longer interfere. The agent now runs with its own Meticulous data dir, so its commands always use the trial project's token instead of your login's default project, and the API and snippets URLs the trial was created with are pinned. New `meticulous try preflight` checks this from the agent's shell before any upload, and `meticulous try free-port` replaces fixed ports. Docker containers and images are named per trial, and build slots are split between trials building on the same machine.

### Patch Changes

- [#17487](https://github.com/alwaysmeticulous/meticulous/pull/17487) [`f473a3c`](https://github.com/alwaysmeticulous/meticulous/commit/f473a3c238d9d784b850ff58c9110cbf016c2f35) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Revert the GitHub server-error retry wording: a scheduled trigger retry is again reported only as a GitHub rate-limit retry, and the `github_server_error_retry_scheduled` skip reason is removed.

- [#17330](https://github.com/alwaysmeticulous/meticulous/pull/17330) [`a484dc4`](https://github.com/alwaysmeticulous/meticulous/commit/a484dc4351fd6d4fed8d9421057ee7f0ac7d6279) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - `meticulous try`: the trial project's cloud test-run limit is now 200 per hour (was 20), and the agent's playbook says so.

- [#17310](https://github.com/alwaysmeticulous/meticulous/pull/17310) [`a7a3d0e`](https://github.com/alwaysmeticulous/meticulous/commit/a7a3d0ee41f47cefa5a3fcf02314ed3f540c9b1f) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - `meticulous try` now has the agent start `meticulous try prewarm` in the background as soon as phase 1 (build & serve) finishes, rather than during phase 3's cloud wait, so the slot worktrees are checked out while sessions are being recorded and phase 3's own build no longer waits on them.

- [#17346](https://github.com/alwaysmeticulous/meticulous/pull/17346) [`5f1d25c`](https://github.com/alwaysmeticulous/meticulous/commit/5f1d25c1109a854d39b9d11f1ecd59ee8a47d7aa) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - `meticulous try`: `try results` no longer reports every backtest done while backtesters are still building, and looks up recorded test runs the listings miss. The playbook's replay check now replays an older session, reads the cloud run's server logs and gives the same-build comparison a no-op diff so it really compares; recordings use a desktop viewport and never drive the page through `eval`; cleanup waits until after the final report.

## 3.9.0

### Minor Changes

- [#17286](https://github.com/alwaysmeticulous/meticulous/pull/17286) [`a767155`](https://github.com/alwaysmeticulous/meticulous/commit/a767155e0470d57bed9c82fd9bfe3a24c26eb383) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Speed up `meticulous try` on large codebases. Build slots now lease a small pool of warm worktrees (`slot-<n>`) instead of each backtested PR creating its own, and `slot acquire --sha` leases the free worktree closest in history to the commit about to be built, so checkouts switch in place and rebuilds stay incremental. A brand-new worktree seeds its `node_modules` by copying them from an existing checkout whose install matches the commit (copy-on-write where the filesystem supports it), so the install is skipped outright. The new `meticulous try snapshot-build` command moves a build's output out of the worktree (an instant rename) so uploads no longer hold a build slot. Build recipes gain `cacheEnv` for sharing content-hash-keyed build caches (e.g. Turborepo, Nx) across every build, and the agent playbook now insists on per-package scoped build commands in monorepos. Worktree checkouts run with one `checkout.workers` per core, and the new `meticulous try prewarm` command creates every missing slot worktree concurrently ahead of the backtests, so checkout time is paid once, in parallel, during otherwise idle phases.

### Patch Changes

- [#17179](https://github.com/alwaysmeticulous/meticulous/pull/17179) [`b94a43e`](https://github.com/alwaysmeticulous/meticulous/commit/b94a43ee58672f8f5f25623ad875622693830d6a) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - The git diff the CLI computes for a custom test-run trigger (and for `local relevant-sessions`) now has a fixed format, whatever the user's git config: `a/`/`b/` path prefixes even with `diff.noprefix` or `diff.mnemonicPrefix`, paths from the repo root even with `diff.relative`, unquoted non-ASCII paths, no colour, external diff or textconv driver, submodule bumps as file sections even with `diff.submodule`, and renames paired however many files changed. It is no longer trimmed, and no longer fails past 1 MiB. `--gitDiffOutput` and `--gitDiffFile` now say how to compute a diff the same way.

- [#17239](https://github.com/alwaysmeticulous/meticulous/pull/17239) [`22ef511`](https://github.com/alwaysmeticulous/meticulous/commit/22ef51159642abf78c955e8fa57adadfa7792e77) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - `meticulous try` now asks on a re-run whether to continue with the existing `.meticulous-try/` workspace; answering no removes it and starts from scratch in a brand-new trial project.

## 3.8.0

### Patch Changes

- [#17215](https://github.com/alwaysmeticulous/meticulous/pull/17215) [`16e3da1`](https://github.com/alwaysmeticulous/meticulous/commit/16e3da16e4820bbe3c89acad45bdbffd3e3e50d1) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - `meticulous try`: with `--printOnly`, the printed Claude Code command now puts the directory the `meticulous` binary was run from back on `PATH`, so the agent's `meticulous …` commands work when the CLI was run through npx rather than installed globally. `meticulous try cleanup` now also removes the `.meticulous-try/` entry that `try` added to the repo's root `.gitignore` (or the `.gitignore` itself, if `try` created it and git does not track it).

## 3.7.0

### Patch Changes

- [#17128](https://github.com/alwaysmeticulous/meticulous/pull/17128) [`1816951`](https://github.com/alwaysmeticulous/meticulous/commit/18169516e72102ebbf6548cc41f7234568872be3) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `isGitCommitSha` (also importable from `@alwaysmeticulous/common/git-commit-sha`), accepting full or abbreviated SHA-1 and SHA-256 commit SHAs, which narrows to the new branded `GitCommitSha` type. The known sentinel commit SHAs (`SESSION_SELECTION_TEST_RUN_COMMIT_SHA`, `EXPERIMENT_TEST_RUN_COMMIT_SHA`, `SENTINEL_COMMIT_SHAS`) are now exported from `@alwaysmeticulous/common`.

  `DebugContext.commitSha` and `baseCommitSha` in `@alwaysmeticulous/debug-workspace` are now typed `GitCommitSha`, so a context must come from `resolveDebugContext` or have its SHAs checked with `isGitCommitSha` or the new `toGitCommitSha`. `meticulous debug` drops a commit SHA that isn't one when it loads the debug context, logging the rejected value (sentinels are dropped silently, and a `-snapshot-<id>` suffix is stripped so the underlying commit is used), so it never reaches git or the workspace's `context.json`; an invalid base commit SHA now falls back to the merge-base for the PR diff. The git commands it runs also pass `--end-of-options`. `isValidGitCommitSha` is deprecated in favour of `isGitCommitSha` from `@alwaysmeticulous/common`.

- [#17123](https://github.com/alwaysmeticulous/meticulous/pull/17123) [`2f888df`](https://github.com/alwaysmeticulous/meticulous/commit/2f888dfe4a4d963efabbbec326747629609b9810) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - `meticulous try`:
  - Refers to commands as `npx @alwaysmeticulous/cli …` in its output, errors and help text.
  - Runs every recording browser headless; only `try login` opens a visible browser, for the user to log in.
  - Asks before starting Claude Code, so the summary stays on screen until the user is ready.
  - `try cleanup` now removes the whole `.meticulous-try/` workspace and returns immediately, deleting files in the background. `--keepWorkspace` keeps the previous behaviour of only removing the worktrees and saved login state.
  - Lighter backtests: each PR builds base then head in one worktree switched in place, skipping the second install when no lockfile changed; installs and builds share a few build slots (`try slot`, `--buildSlots` to override); Claude Code and everything it starts run at low CPU priority (`--no-lowPriority` to turn off); the backtest and recording subagents run on Sonnet.
  - Early findings: the agent reports the first two PRs as soon as they finish (`try results --waitFor`), then the full report.
  - The report links each PR once, to its run, and ends with the bugs found, each linked directly (Agent swarm case, replay diff, or recorded session). Bugs the agent notices while recording are kept in `recording-bugs/` and reported too.
  - New phase after recording: the agent checks that the recorded sessions replay cleanly (locally, then by replaying the same build twice in the cloud and expecting no diffs). If they do not, it adjusts the build or app until they do and saves any code change with `try replay-fix save`; every backtest applies it to both base and head with `try replay-fix apply`.

## 3.6.0

### Minor Changes

- [#17065](https://github.com/alwaysmeticulous/meticulous/pull/17065) [`6ea9951`](https://github.com/alwaysmeticulous/meticulous/commit/6ea9951a885052fb707e28fd6e373bf47d06638b) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - `meticulous ci agent-test` can run Agent swarm on a project with no connected GitHub, GitLab or Bitbucket repository: `--uploadSource` (on by default for such projects) uploads the source of `--baseSha..--commitSha` from `--repoDirectory` as a git bundle of the two trees, and `--headTestRunId` names the session-replay test run to compare against. `--deploymentId` reuses a build uploaded with `meticulous agent upload-build`, `--repoDirectory` can now be combined with `--commitSha`, a launched run prints `Agent swarm run: <id>`, and `--json` prints the result as JSON.

- [#17065](https://github.com/alwaysmeticulous/meticulous/pull/17065) [`6ea9951`](https://github.com/alwaysmeticulous/meticulous/commit/6ea9951a885052fb707e28fd6e373bf47d06638b) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Add `meticulous try`: with only a Meticulous login, creates a trial project and has Claude Code build the app, record sessions and backtest Meticulous against recently merged PRs. Adds the `selfOnboard` client function.

- [#17065](https://github.com/alwaysmeticulous/meticulous/pull/17065) [`6ea9951`](https://github.com/alwaysmeticulous/meticulous/commit/6ea9951a885052fb707e28fd6e373bf47d06638b) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - `meticulous agent trigger-test-run` takes `--baseTestRunId` to compare against a specific test run, `--gitDiffFile` to read the diff from a file, and accepts `--commitSha` alongside `--deploymentId` as the deployment's commit. On a project with no connected repository, omitting both `--baseSha` and `--baseTestRunId` triggers a baseline run that later runs on that commit compare against.

- [#17065](https://github.com/alwaysmeticulous/meticulous/pull/17065) [`6ea9951`](https://github.com/alwaysmeticulous/meticulous/commit/6ea9951a885052fb707e28fd6e373bf47d06638b) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - `meticulous try` handles apps behind a login: the agent picks how to sign in (a dev auth bypass, a browser login, test credentials or a token) and pauses once for the user. New `meticulous try login` opens a browser for the user to log in and saves its cookies and local storage as a storage state; `meticulous record session --storageState <file>` starts recordings signed in with it.

- [#17065](https://github.com/alwaysmeticulous/meticulous/pull/17065) [`6ea9951`](https://github.com/alwaysmeticulous/meticulous/commit/6ea9951a885052fb707e28fd6e373bf47d06638b) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - `meticulous crawl` can now run unattended: `--headless` runs the browser headless, `--nonInteractive` never waits for input (skipping the manual login pause, and exiting with code 2 if every page the crawl reached had a login-like URL or was on another origin), `--storageState` loads cookies and local storage from a Playwright storage state or a cookie array so signed-in pages can be crawled, and `--outputFile` writes the recorded session ids as JSON. `meticulous record session` gains `--headless` for use with `--remoteDebuggingPort`.

### Patch Changes

- [#17100](https://github.com/alwaysmeticulous/meticulous/pull/17100) [`5e8b50b`](https://github.com/alwaysmeticulous/meticulous/commit/5e8b50b1a635acef3ace4b63a7cbde12fac08cc7) Thanks [@alexivanov](https://github.com/alexivanov)! - `meticulous debug` now only passes a commit SHA to git when it is a hex git object id, and runs git without a shell. Replays whose commit SHA is not a valid object id skip the project repo worktree and PR diff.

- [#16928](https://github.com/alwaysmeticulous/meticulous/pull/16928) [`01b64ff`](https://github.com/alwaysmeticulous/meticulous/commit/01b64ffd853f366769b0dff26aa1a3ec2614b025) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - A 401/403 for a request sent without credentials now says why none was sent (not logged in, stored login expired, revoked or removed mid-command, or its refresh failed, with the refresh error) and leads with `meticulous auth login`, offering `--apiToken` / `METICULOUS_API_TOKEN` only for CI and other unattended use. For commands that authenticate with an API token only, it says when your stored login was not used (asking for `--apiToken` / `METICULOUS_API_TOKEN`) or has expired. It no longer claims an API token is "probably missing".

  A 401/403 for a request that did carry a credential now fails every CLI command with an auth error saying that credential was rejected or lacks access, with advice for the kind of credential sent (your login or an API token), instead of a raw request error and the `--help` tip. The client throws these as `RejectedCredentialsError` (with `credentialKind`, and the message `maybeEnrichFetchError` already gave such errors), exported alongside `isRejectedCredentialsError`. The tunnel client's authentication errors use the same guidance.

- [#17031](https://github.com/alwaysmeticulous/meticulous/pull/17031) [`b3b222b`](https://github.com/alwaysmeticulous/meticulous/commit/b3b222b34e2acb9df5ce5acb0a6d8f5c14edd6dc) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - When a test run trigger hit a GitHub server error and the server scheduled a retry, say the run will be created once GitHub recovers rather than once the rate limit resets, and report it in `--json` output with the skip reason `github_server_error_retry_scheduled`.

## 3.5.0

### Minor Changes

- [#16463](https://github.com/alwaysmeticulous/meticulous/pull/16463) [`8d20748`](https://github.com/alwaysmeticulous/meticulous/commit/8d20748db16fb260438293c12661f7261920570a) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous agent approve-diff`, `reject-diff` and `ignore-diff` take `--diffs`,
  a JSON array of up to 100 diffs of one test run, each with the fields a single
  diff takes. The batch is recorded all or nothing, and outputs one row per diff.
  The client adds `reviewDiffs` and `MAX_AGENT_DIFF_DECISION_BATCH_SIZE`.

### Patch Changes

- [#16417](https://github.com/alwaysmeticulous/meticulous/pull/16417) [`0baa953`](https://github.com/alwaysmeticulous/meticulous/commit/0baa9533a3e3c7de6e1958ea12d7b596d97190ac) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `agent test-run-diffs` no longer asks agents to credit Meticulous as a co-author when the project has turned on the "Don't ask agents to add Meticulous as co-author on commits" setting, which the backend now reports as `disableAgentCoAuthorCredit` on complete `getTestRunDiffsSummary` responses. `meticulous agent --help` no longer includes the co-author instruction, since it can't know the project's setting.

- [#16839](https://github.com/alwaysmeticulous/meticulous/pull/16839) [`4503be5`](https://github.com/alwaysmeticulous/meticulous/commit/4503be5c46e191cd38bf64e32c7cb75d86edf7d4) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Agent swarm base-vs-head comparisons can now be judged `unrelated` (a real difference the pull request did not cause) or `not-comparable` (the two sides never showed the same state), as well as `regression` or `intended-change`. The client adds the `AgenticRunComparisonVisualReview` and `AgenticRunComparisonSecondLook` types (with `AgenticRunComparisonDefect` and `AgenticRunComparisonVisualDifference`) for the vision model's read of a checkpoint pair and its second look at the agent's explanation, and `AgentSwarmComparison.secondLookDisagreement`. `meticulous agent agent-swarm-run-case --help` describes the new verdicts and `secondLookDisagreement`.

- [#16617](https://github.com/alwaysmeticulous/meticulous/pull/16617) [`6dd0fcd`](https://github.com/alwaysmeticulous/meticulous/commit/6dd0fcd24b84ea4fcc185e8c062fc91770032010) Thanks [@narobertson42](https://github.com/narobertson42)! - Session summaries of an auxiliary-viewport copy (session ID suffix `_aux<hash>`) now say so, like the other copies Meticulous derives from a recording.

- [#16461](https://github.com/alwaysmeticulous/meticulous/pull/16461) [`af7f818`](https://github.com/alwaysmeticulous/meticulous/commit/af7f8183ef234fee59a307c0d9623289bb42396a) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Debug workspaces now index the session's recorded requests and say more about replayed user events:
  - New `session-requests/<sessionId>.txt`: one line per recorded request in recorded order, keyed by
    the `#<order>` that `network-log/` shows as `rec=#<order>`, with the full URL, GraphQL operation,
    status, response size, Meticulous-patched responses, and the start of the request and response
    bodies. It ends with the requests recorded more than once with the same method, URL and body.
  - Session summaries of a session Meticulous derived from a recording (patched, sliced, mutated,
    feature-flag override or mobile variant) start with what Meticulous changed.
  - `events-index/` lines for replayed user events show the key of keyboard events, how confidently
    the target was matched, why a failed event failed, and the target element.
  - `network-log/` and `events-index/` no longer cut URLs short, and `events-index/` and `logs-index/`
    no longer contain control characters.
  - `coverage-diff/` is built from the replay diff's coverage as Meticulous maps it to repo paths (the
    same as `agent js-coverage-diff --replayDiffId`), for the whole replay and the targeted screenshot,
    instead of matching the PR's paths to the bundle's source paths itself, which missed files a
    bundler places under a different directory. It lists repo files only, and is no longer generated
    for `debug replay <id> --baseReplayId <id>`, which has no replay diff.
  - `context.json` has `meticulousBuildsDiffer`, set when head and base were replayed by different
    versions of Meticulous.
  - `accuracy.json`, which current replays don't include, is no longer documented.

- [#14366](https://github.com/alwaysmeticulous/meticulous/pull/14366) [`4ce314c`](https://github.com/alwaysmeticulous/meticulous/commit/4ce314ca0693e0d0b1bd6df1d192278ac4c501bf) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Handle test runs that were deliberately not executed. A run that was deferred
  (because the pull request has already been tested on an earlier commit), or that
  reuses an earlier commit's results, now stops waiters promptly and explains the
  decision to make and where to make it, instead of hanging or reading as a pass.
  Clients now declare test-run status contract v2; older clients keep receiving a
  status they understand.

## 3.4.0

### Patch Changes

- [#16342](https://github.com/alwaysmeticulous/meticulous/pull/16342) [`a4c49e7`](https://github.com/alwaysmeticulous/meticulous/commit/a4c49e7c2ab0994f3983bc0bd1f38564c8e8652a) Thanks [@OCzarnecki](https://github.com/OCzarnecki)! - `meticulous onboard` now sets up feature flag overrides as described in [Testing Feature Flags with Meticulous](https://app.meticulous.ai/docs/how-to/testing-feature-flags), rather than only recording flag values. The install agent wraps the helper your app reads flags through so it asks `getFlagOverride` first (or layers `getAllFlagOverrides` over a flag map built in one place), consumes the override to match the helper's shape (on/off gate, value-read or equality-check), and records the value it actually returns with `recordFeatureFlag`. Flags your server resolves while rendering are pointed at the `meticulous_flag_overrides` cookie, read only when `METICULOUS_BUILD` is set so a production deployment ignores that cookie, with turning on cookie delivery listed as a manual step in the PR. Defaulting new flags to on stays an optional follow-up and is not applied.

## 3.3.0

### Minor Changes

- [#15972](https://github.com/alwaysmeticulous/meticulous/pull/15972) [`c74d9f9`](https://github.com/alwaysmeticulous/meticulous/commit/c74d9f922ad40d98e797576dd8750369cb62aff9) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent` and `download` commands deprecate `--verbose` in favour of the global `--logLevel`, which they now default to `warn`: pass `--logLevel info` to see more logs. They also write every log line to stderr at any level, so stdout only carries the command's result. `--verbose` keeps working, with a deprecation notice, and an explicit `--logLevel` still takes precedence over it. The OAuth login's sign-in URL, device code and success message are now always printed to stderr, whatever the log level. Debug logs name the local data dir and auth source once instead of on every request, and `test-run-for-commit`, `submit-feedback` and `upload-build` no longer log a labelled copy of the id they print.

- [#16135](https://github.com/alwaysmeticulous/meticulous/pull/16135) [`6985e75`](https://github.com/alwaysmeticulous/meticulous/commit/6985e75d0a642d4f57e05a7d3a66130b81921478) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `agent dom`, which prints the DOM snapshot of one screenshot of a replay (`--replayId`, `--screenshotName`), so reading the DOM a replay saw no longer means downloading the replay archive. By default the DOM is shown as it was captured, so its ids, generated class names and `data-meticulous-*` annotations (bounding boxes, paint visibility, React component names) match what the replay's selectors and timeline refer to; `--removeNoise` removes the noise `agent dom-diff` removes instead. `--path=0,2,1` prints only the element at that nth-child path from `<body>` and its descendants. Output is pretty-printed one tag per line and paged by line (100 by default, `--limit`/`--offset`), with attribute values and text over 1000 characters (ending in their length and a hash), and lines over 2000, cut short; it fails with an error naming the replay while it is still running.

  `agent dom-diff` now formats its hunks as `agent dom` does, indented, comparing lines without their indentation so an element re-nested under a new wrapper isn't itself a change. Each hunk is headed by a `diff <n> at path [...]` line naming the `--path` of the element that changed (`diff 0 at path [0,2,1]`), and `--path` diffs only that element. The output is paged by line like `agent dom`, the number of differences is reported on stderr, and `--json` prints `{ diff }`, the same text.

  The same is available as the MCP tools `get_dom` and `get_dom_diff` (which now returns plain text), and as `getScreenshotDom` and `getScreenshotDomDiffText` in `@alwaysmeticulous/client`.

- [#14080](https://github.com/alwaysmeticulous/meticulous/pull/14080) [`371a40f`](https://github.com/alwaysmeticulous/meticulous/commit/371a40f5f78d271492c7280fcc8da9c0219688e9) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Rework `agent timeline-diff` and add `agent timeline`, `agent timeline-event` and `agent timeline-event-diff`.

  `timeline-diff` now pairs base and head events by what they are — user events on the recorded event they simulate, screenshots by name, network requests per URL in time order — instead of one hash for everything, so a click whose match changed shows as a single `changed` row with the reason (`success -> failed`, `confidence 0.86 -> 0.99`, `element <a> -> <b>`, plus the bounding box when it moved too) rather than an indistinguishable removed/added pair. Repeats of an event between the same two user events or screenshots are listed once with a `count`, and as `count 3 -> 1` when the replays differ. By default only the differing rows plus their surrounding screenshots and user events are listed; `--includeIdenticalEvents` lists the identical events too. Verbose kinds are off by default: `asset` (asset loads), `subframe` (sub-frame URL changes), `log` (console output below warning level), `storage`, `limit` (the marker for timeline entries dropped past a cap) and `container`; `--kinds` selects kinds explicitly (`--kinds=all` for everything), and `--sinceMs`/`--untilMs`/`--screenshotName` narrow the window. A user event's description shows its match confidence, or why it failed: `click on (conf: 0.92) button.save`, `click on (low conf: 0.41) …`, `click on (failed: obscured) …`; a stubbed request's shows its match classification: `POST (partialMatch) /graphql (Save) -> 200`, and a request served a different response, from a different recording than in the base replay, is `changed` with `recording 17:55:15.055 [#1](https://github.com/alwaysmeticulous/meticulous/issues/1) -> 17:55:15.055 [#2](https://github.com/alwaysmeticulous/meticulous/issues/2)`. Rows are paged, 100 by default, with `--limit`/`--offset`. Every row carries a stable `eventId` (`user:<n>`, the screenshot name, or `head:<idx>`/`base:<idx>`). stdout is the table alone, so it pipes cleanly; the difference count, the filtered and total event counts, and both replay ids are reported on stderr.

  `agent timeline` lists one replay's events with the same filters and columns. `agent timeline-event` shows one event in full, and `agent timeline-event-diff` only the fields that differ between the two replays, marked like `timeline-diff` rows (`! user.confidence: 0.864 -> 0.992`, `-`/`+` for a field only one side has) — for user events the match result, confidence, the inputs dispatched, coordinates, what was at the coordinates or obscured a press, and the recorded target path aligned against the matched element with per-element scores (in `timeline-event-diff` lined up on the target both replays share); for network requests the request, the matched recorded request, the response and any patching applied. All four fail with an error naming the replay while it is still running.

  The same four operations are available as the MCP tools `get_timeline_diff`, `get_timeline`, `get_timeline_event` and `get_timeline_event_diff`; `get_timeline_diff` now returns the same shape as the CLI's `--json`.

  `getTimelineDiff` in `@alwaysmeticulous/client` sends `clientVersion=2` and returns the new `{ entries, notes }` shape (or a `TestRunProcessingResponse` for an unfinished replay, as do the three new getters); `getReplayTimeline`, `getTimelineEvent` and `getTimelineEventDiff` are new. The backend still serves the previous response to a client that sends no `clientVersion`, so an already-published CLI is unaffected — but the `TimelineDiffResponse`/`TimelineDiffEntry` types change for anyone upgrading the library itself.

- [#15890](https://github.com/alwaysmeticulous/meticulous/pull/15890) [`72a9423`](https://github.com/alwaysmeticulous/meticulous/commit/72a94236ad76fb7f071d96c6ebe99642a62da250) Thanks [@sesajad](https://github.com/sesajad)! - Agent swarm: `ci agent-test --localImageTag` supports `--backendUrl`. The origin is injected into the container's runtime env (`--backendUrlEnvVariable`, default `METICULOUS_BACKEND_URL`). Opt into `--backendProxyPaths` to front both the container and staging backend behind one browser origin (experimental): matching paths route to staging and all others to the container. Cookies and redirects are browser-native. `--appPort` sets the fronting port (default 8000); routing inside the container is still preferred for server-side requests.

### Patch Changes

- [#16087](https://github.com/alwaysmeticulous/meticulous/pull/16087) [`1777587`](https://github.com/alwaysmeticulous/meticulous/commit/17775877067de20bb18b2410276466421da5aed5) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent timeline-event-diff` lists a `segment` field: the click, key press or screenshot, shared by both replays, that the event follows (`after user:12`, or `start`), so an event that moved shows where to. `TimelineEventDetails` in `@alwaysmeticulous/client` gains the optional `segment`.

- [#16134](https://github.com/alwaysmeticulous/meticulous/pull/16134) [`1b76eea`](https://github.com/alwaysmeticulous/meticulous/commit/1b76eeae15a41f178be8a110f45db65d973d4d5a) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent timeline-event` and `agent timeline-event-diff` give each element of a user event in full, as the matcher compares it (`button:nth(1).btn[type="submit"] text="Save" firstText[0]="Save" (unscored: #save)`, with the id and the attributes the matcher doesn't score last), instead of a shortened summary; a path row below its maximum score lists what each component scored (`12.9/24: nthChild 1, tagName 1, attributes 10, text 0`). They also add `targetDepth` / `matchDepth` and the child-index paths `elementAtCoordinatesPath` / `obscuredByPath`. `UserEventDetails` in `@alwaysmeticulous/client` gains these optional fields.

- [#15976](https://github.com/alwaysmeticulous/meticulous/pull/15976) [`a537d9f`](https://github.com/alwaysmeticulous/meticulous/commit/a537d9ff3a68205513206f95dd8791f36838bb5c) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Debug workspaces now point an agent at the evidence that explains a diff, and drop what didn't:
  - New `errors-diff/`: uncaught errors, unhandled rejections and `console.error` messages of head and
    base, grouped and marked `head-only`, `base-only` or `both`, with the top stack frames of
    uncaught errors.
  - New `coverage-diff/`: which of the PR's changed lines executed in each replay, files executed in
    only one replay, and differing lines elsewhere, for the whole replay and the targeted screenshot.
  - Both are also written for `debug replay <id> --baseReplayId <id>`, which now only warns, rather
    than exits, when the two replays replayed different sessions, and accepts a patched copy of the
    same session.
  - `network-log/` lines now show the GraphQL operation, the recording that was served, how it was
    matched (`match=exact`, `match=normalized:<step>` or `match=loose:<step>`), and
    `SERVED-OTHER-URL`, `BODY-IGNORED`, `QUERY-IGNORED` and `PARTIAL-BATCH` markers for loose
    matches. `events-index/` error lines show the top stack frame and stay on one line.
  - `diffs/*.summary.json` now includes each screenshot's mismatch pixels and percentage, diff hash,
    changed class names and, for flakes, the flake evidence.
  - `replayComparison` in `context.json` now always reports timeline entry, network request and user
    event counts, plus each replay's session ID; `totalAnimationFrames` is renamed `totalUserEvents`.
  - The filtered logs no longer replace long identifiers without digits (type and class names).
  - End-state screenshots are named `final-state…` in `events-index/` and `screenshot-timeline-context/`
    (they were `screenshot-after-event-0000?`), the base replay's session is downloaded too when it
    differs from head's, and `context.json` only lists paths that exist.
  - Removed: the bundled subagents and skills, `log-diffs/`, `params-diffs/`, `timeline-summaries/`,
    `screenshot-context/` and `stack-traces.ndjson`.

- [#15587](https://github.com/alwaysmeticulous/meticulous/pull/15587) [`c16a559`](https://github.com/alwaysmeticulous/meticulous/commit/c16a55984b4502a807511a5797192b3072955fa6) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Keep the OAuth login when a token refresh fails transiently. Stored tokens are
  now only cleared when the authorization server rejects the refresh with an
  RFC 6749 error (`invalid_grant`, `invalid_client`, ...); network errors,
  timeouts, 5xx and 429 responses keep the login so the next command can retry
  the refresh, instead of requiring `meticulous auth login` again. A kept login
  no longer triggers a new browser login.

- [#16131](https://github.com/alwaysmeticulous/meticulous/pull/16131) [`5b24626`](https://github.com/alwaysmeticulous/meticulous/commit/5b24626e2154a8fef8564e5ebf06c1fe35f95ae3) Thanks [@Genora51](https://github.com/Genora51)! - An asset upload that omits `--rewrites` uses the project's asset rewrites when those are set. Rules passed on the upload still win. With neither, missing paths are still served from `/index.html`.

## 3.2.0

### Minor Changes

- [#15851](https://github.com/alwaysmeticulous/meticulous/pull/15851) [`7555ee0`](https://github.com/alwaysmeticulous/meticulous/commit/7555ee0b3de9777ec2da481bb060f593350bf33f) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Agents can no longer approve or reject non-visual checks, only ignore them. The
  `meticulous agent approve-check` and `meticulous agent reject-check` commands
  are removed, as are `approveCheck` and `rejectCheck` from the client.
  `meticulous agent ignore-check` is no longer refused on a check a person
  rejected, since checks can no longer be rejected.

- [#15939](https://github.com/alwaysmeticulous/meticulous/pull/15939) [`db89e77`](https://github.com/alwaysmeticulous/meticulous/commit/db89e774514e911d09b04cba9abec95bf43f90a8) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Adds `meticulous traces upload <paths..>`, which uploads coding-agent session
  traces you already have: Claude Code, Codex, Cursor and Pi transcripts,
  `opencode export` files, and ATIF trajectories from any harness. Pass files or
  directories to search; formats are detected from file contents. Sign in or
  pass `--apiToken`, and choose the organization with `--project`. `--dryRun
  --outputDir <dir>` converts the traces without uploading them.

## 3.1.0

### Minor Changes

- [#15728](https://github.com/alwaysmeticulous/meticulous/pull/15728) [`e213955`](https://github.com/alwaysmeticulous/meticulous/commit/e213955972c54711f9b7b3965fcee2ee53f7552c) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Agent swarm flows that the test environment blocked against a live backend can
  be retried with mocked API responses. Result cases gain an optional
  `mockFallback` (`AgenticRunMockFallback`) recording the blocked live attempt.
  `agent agent-swarm-run` adds a `mockedBackend` column, `agent-swarm-run-case`
  prints the case's `mockFallback`, and `agent agent-swarm-setup-blockers` adds a
  `fallbackOutcome` column with how the retry ended.

- [#15727](https://github.com/alwaysmeticulous/meticulous/pull/15727) [`d66fa2b`](https://github.com/alwaysmeticulous/meticulous/commit/d66fa2ba47f70076ce7e17406c63959e72d5303e) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add `agent agent-swarm-setup-blockers`, which lists the test flows that Agent
  swarm runs against a live backend couldn't verify because of the project's test
  environment (missing test data, test-user permissions, feature flags,
  authentication, backend health or external dependencies), with per-category
  counts, the evidence and a suggested fix for each. The client adds
  `getAgentSwarmSetupBlockers`.

### Patch Changes

- [#15784](https://github.com/alwaysmeticulous/meticulous/pull/15784) [`bde69be`](https://github.com/alwaysmeticulous/meticulous/commit/bde69be3a6f6e450f1aff6141100c89141a146fa) Thanks [@narobertson42](https://github.com/narobertson42)! - `meticulous agent ignore-diff --help` now names the project setting as it appears in the Meticulous app: "Let agents approve and ignore diffs" on the project's Agent access settings page.

- [#15705](https://github.com/alwaysmeticulous/meticulous/pull/15705) [`4fc006a`](https://github.com/alwaysmeticulous/meticulous/commit/4fc006a319cb672600681b93c08ef2502cc28d32) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous agent --help` now explains what Meticulous is and when an agent should use these commands (reviewing a pull request, after pushing a frontend change, when the Meticulous CI check fails), with the review and fix workflows and usage notes. The top-level `meticulous --help` points agents to it.

- [#15671](https://github.com/alwaysmeticulous/meticulous/pull/15671) [`7c12865`](https://github.com/alwaysmeticulous/meticulous/commit/7c12865fe691f939141400145285cca82e3f8bb9) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Add `sideDivergences` to `AgenticRunResultCase` and `AgentSwarmCaseResponse`: where a base-vs-head case's base run departed from the head's actions or mock data, with the case's `onSide` reason and where it happened in each side's recording. `agent agent-swarm-run-case` prints them.

- [#15883](https://github.com/alwaysmeticulous/meticulous/pull/15883) [`55e129c`](https://github.com/alwaysmeticulous/meticulous/commit/55e129c10394806241e8d1c06e96e0f9afab4b5b) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous agent test-run-diffs` now prints the Meticulous co-author notice only when it's likely run by a coding agent (stderr isn't a terminal, or the environment variables Claude Code, Codex or Cursor set on the commands their agents run are present), so humans running it by hand no longer see it. `meticulous agent --help` now also says how to credit Meticulous as a co-author. `@alwaysmeticulous/api` exports that instruction as `METICULOUS_CO_AUTHOR_INSTRUCTION`.

- [#15627](https://github.com/alwaysmeticulous/meticulous/pull/15627) [`94a7949`](https://github.com/alwaysmeticulous/meticulous/commit/94a7949d55f40633ff69020256ac7718ef239896) Thanks [@narobertson42](https://github.com/narobertson42)! - Explain the forced-flag status icons (question mark, warning, dash) in the troubleshooting section of the bundled "Testing Feature Flags" guide.

- [#15832](https://github.com/alwaysmeticulous/meticulous/pull/15832) [`5a03e69`](https://github.com/alwaysmeticulous/meticulous/commit/5a03e69fe2971343ac867b82dd3ca18c292a0a34) Thanks [@adrikoz](https://github.com/adrikoz)! - The `ci upload-assets`, `ci upload-container`, and `ci run-with-uploaded-asset-chunks` commands no longer fail when Meticulous hits GitHub's API rate limit while starting the test run and has scheduled an automatic retry; they report it as a skip instead.

- [#15773](https://github.com/alwaysmeticulous/meticulous/pull/15773) [`266d132`](https://github.com/alwaysmeticulous/meticulous/commit/266d13220cd613b23d4a64a46fd7154d75af17c9) Thanks [@narobertson42](https://github.com/narobertson42)! - `meticulous onboard` links to the new project settings pages (Repository & CI, API tokens) instead of the old settings tab, and the bundled docs use the new settings page names.

## 3.0.0

### Patch Changes

- [#15398](https://github.com/alwaysmeticulous/meticulous/pull/15398) [`71d4450`](https://github.com/alwaysmeticulous/meticulous/commit/71d4450cbeafe1d4dd0dc7382a0328aeac947220) Thanks [@narobertson42](https://github.com/narobertson42)! - Document reading forced feature flags from the `meticulous_flag_overrides` cookie on your server in the bundled "Testing Feature Flags" guide.

## 2.350.0

### Minor Changes

- [#15528](https://github.com/alwaysmeticulous/meticulous/pull/15528) [`3a119af`](https://github.com/alwaysmeticulous/meticulous/commit/3a119af187ec286efc65e0862c3e5ba6fbe5a6ed) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent agent-swarm-run` and `agent agent-swarm-run-case` return the same fields
  with and without `--json` (apart from the case's `fixPrompt`):
  - `agent-swarm-run` adds `regressionCount` and `usedSyntheticMockData` columns,
    and `agent-swarm-run-case` prints `mockDataProvenance` and the check's
    `blockedBy` and `error`.
  - The JSON drops the fields neither output printed: the webapp `url`, the
    run's mode, phase, base, pull request number and timestamps,
    `resultSource`, each case's tag, group, provenance and step/comparison
    counts, step and comparison details beyond what is printed,
    `compareWithBase`, `baseSessionIds`, and the check's raw guidance (which the
    fix prompt still carries). The client response types shrink to match, and
    `AgentSwarmRunMode`, `AgentSwarmRunPhase`, `AgentSwarmComparisonSide` and
    `AgentSwarmSourceRange` are removed.

  The client sends `clientVersion` 1 for the run; clients that send no version
  still receive `resultSource`.

- [#15528](https://github.com/alwaysmeticulous/meticulous/pull/15528) [`3a119af`](https://github.com/alwaysmeticulous/meticulous/commit/3a119af187ec286efc65e0862c3e5ba6fbe5a6ed) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - The `download` commands now work like the `agent` commands:
  - `download test-run` resolves its run the same way: `--testRunId`, `--prNumber`
    or `--commitSha`, defaulting to the test run for the current git HEAD (pass
    `--testRunId latest` for the project's latest main-branch run, as the bare
    command did before). `--project` picks the project to look in; alongside a
    specific `--testRunId`, the run must belong to it. An in-progress run is
    waited for unless `--dontWaitForTestRunToComplete` is passed.
  - `download test-run --scope` offers every scope. A pull-request scope fails
    with an error when the caller may not read the project's source code.
  - stdout carries only the path(s) the data was written to, or with `--json` an
    object naming them; progress logs go to stderr under `--verbose`. With
    `--json`, logs of every command go to stderr, even with an explicit
    `--logLevel`.
  - Empty or whitespace-containing IDs are rejected up front.

  `getTestRunData` returns the resolved `testRunId` (typed `TestRunData`) and
  accepts `project`.

  `getOrFetchReplayArchive` and `getOrFetchTestRunData` drop their JSON
  pretty-printing argument (`formatJsonFiles` / `humanReadable`), which never
  took effect: pass the options or project that followed it one position
  earlier.

  `getOrFetchTestRunData` and `getOrFetchReplayArchive` cache per scope:
  downloading a further scope into a directory fetches only the files earlier
  scopes did not cover, instead of re-downloading everything. A scope recorded by
  a newer version is ignored rather than failing the download.
  `getOrFetchTestRunData` throws `TestRunDataWithheldError` for a pull-request
  scope whose files the backend withheld, including after an `everything`
  download that went without them, and fetches them once they are available. It
  downloads `latest` into the resolved run's own directory, so later calls reuse
  it. The cache marker file names are exported as `DOWNLOADED_SCOPES_FILE_NAME`
  and `LEGACY_PREVIOUSLY_DOWNLOADED_FILE_NAME`.

- [#15525](https://github.com/alwaysmeticulous/meticulous/pull/15525) [`2014178`](https://github.com/alwaysmeticulous/meticulous/commit/201417871a2a3434d1b4a55114ed4fd3229e3cff) Thanks [@OCzarnecki](https://github.com/OCzarnecki)! - Add `--flagOverrides` to `meticulous simulate`, a JSON object of feature flag
  values to force during the simulation (e.g.
  `--flagOverrides '{"my_flag": true, "my_experiment": "treatment"}'`). The values
  are served to your app through `window.Meticulous.context.getFlagOverride` and
  `getAllFlagOverrides`, so you can check your flag resolver honours them.

### Patch Changes

- [#15528](https://github.com/alwaysmeticulous/meticulous/pull/15528) [`3a119af`](https://github.com/alwaysmeticulous/meticulous/commit/3a119af187ec286efc65e0862c3e5ba6fbe5a6ed) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent js-coverage-diff` relays the diff's one-line summary from the backend,
  so the MCP tools return the same line, and `agent promote-sessions --json`
  leaves its notes out of the JSON (they stay on stderr). The client sends
  `clientVersion` 2 for the test-run coverage routes and 3 for the replay-diff
  coverage diff, which add that summary to `notes`.

  `agent image-urls` and the `get_image_urls` tool no longer return the
  deprecated `screenshot` field, which duplicated `before`/`after` for a
  `missing-base`/`missing-head` screenshot: the client sends `clientVersion` 1,
  and `ScreenshotUrlsResponse` drops the field. Clients that send no version
  still receive it.

- [#15475](https://github.com/alwaysmeticulous/meticulous/pull/15475) [`5ffcae4`](https://github.com/alwaysmeticulous/meticulous/commit/5ffcae4670eabd1baae699f520848bc5c03ec294) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent test-run-diffs --includeDomDiffIds`: the help text now describes the `domDiffIds` column as
  it is: a semicolon-separated list of distinct IDs in ascending order, one per kind of structural DOM
  change in the diff. It used to say comma-separated, and the column repeated an ID once per changed
  element.

- [#15484](https://github.com/alwaysmeticulous/meticulous/pull/15484) [`4a74c83`](https://github.com/alwaysmeticulous/meticulous/commit/4a74c833ba261f0b24a4919911df6bef324ccd43) Thanks [@narobertson42](https://github.com/narobertson42)! - Reorganise the bundled "Testing Feature Flags" guide: an explainer of how replays handle flags, a section per flag provider (Statsig, LaunchDarkly), and a troubleshooting section for forced flags that don't take effect.

- [#15283](https://github.com/alwaysmeticulous/meticulous/pull/15283) [`1a93140`](https://github.com/alwaysmeticulous/meticulous/commit/1a93140f24dc6f4c85d6ce9dbc6d9db53ffcbdec) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Upgrade to puppeteer-core 25.12.0 and `@puppeteer/browsers` 3.2.3, so local replays and recordings
  download Chrome for Testing 154.0.8037.57 (was 152.0.7977.75), matching cloud replays.

## 2.349.0

### Minor Changes

- [#15143](https://github.com/alwaysmeticulous/meticulous/pull/15143) [`b635def`](https://github.com/alwaysmeticulous/meticulous/commit/b635def6c09009d768d38525b947623b13882e61) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous agent test-run-diffs`, `test-run-check`, `js-coverage`,
  `js-coverage-diff` and the check review commands now accept `--project`
  together with `--testRunId`, as long as it names the test run's own project;
  a project the run doesn't belong to is rejected with an error naming both.
  The client gains `assertTestRunInProject` for the same check.

### Patch Changes

- [#14794](https://github.com/alwaysmeticulous/meticulous/pull/14794) [`b399b55`](https://github.com/alwaysmeticulous/meticulous/commit/b399b553f74695f54ccc17b0c6b17320a82abd3c) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Document in `meticulous agent dom-diff --help` that a change to `<html>` or `<body>` themselves now appears as a leading `<!-- root element ... -->` comment line in the DOM diff.

- [#15253](https://github.com/alwaysmeticulous/meticulous/pull/15253) [`77e92d4`](https://github.com/alwaysmeticulous/meticulous/commit/77e92d4e8cf06c95ab1f3698efacf7b63c69c1d6) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - The co-author notice shown after `meticulous agent test-run-diffs` and
  `get_test_run_diffs` no longer asks agents to add a `Co-authored-by` trailer
  on Bitbucket, which doesn't support it. GitHub and GitLab are unchanged.

## 2.348.0

### Minor Changes

- [#14891](https://github.com/alwaysmeticulous/meticulous/pull/14891) [`f03953b`](https://github.com/alwaysmeticulous/meticulous/commit/f03953bdaca7c35bad8ff4c3089e0209c8e67299) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add `meticulous agent agent-swarm-runs`, `agent-swarm-run` and `agent-swarm-run-case` for reading
  Agent swarm results: a project's runs, newest first and paged like
  `test-runs` (`--prNumber` for every run of a pull request, `--status`,
  `--createdSince`/`--createdUntil`, `--includeCounts` for case counts); a run's status, case counts, takeaways and cases (by
  `--swarmRunId`, or the latest execution run for a test run, commit or pull
  request; `--status` filters the cases); and one case's steps, backend failures and page errors during the run, base
  comparisons and, with source-code access, the failure checker's review
  (including whether the pull request caused the failure) and fix prompt
  (`--fixPrompt`). `agent-swarm-run` and `agent-swarm-run-case` wait for an in-progress run
  to finish unless given `--dontWaitForSwarmRunToComplete`. With `--json` they print the
  same JSON as the `get_agent_swarm_runs`, `get_agent_swarm_run` and
  `get_agent_swarm_run_case` MCP tools. The client exposes them as
  `getAgentSwarmRuns`, `getAgentSwarmRun` and `getAgentSwarmRunCase`, with
  `isAgentSwarmRunProcessingResponse` recognising an unfinished run.

- [#15086](https://github.com/alwaysmeticulous/meticulous/pull/15086) [`f035485`](https://github.com/alwaysmeticulous/meticulous/commit/f035485d363f2e5d2ad7e4efb6e2513b82121d60) Thanks [@OCzarnecki](https://github.com/OCzarnecki)! - `ci run-local` gains `--disableKnownFlakeClassification`, which reports visual diffs matching a known flake as diffs rather than flakes. Use it with `--rerunTestsNTimes` to measure raw flake rates.

### Patch Changes

- [#15040](https://github.com/alwaysmeticulous/meticulous/pull/15040) [`83e2c1c`](https://github.com/alwaysmeticulous/meticulous/commit/83e2c1c8fb1fa72fe7834b43a1e83a6d806317c6) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - The help text for `meticulous agent approve-diff`, `approve-check` and
  `ignore-check` no longer says which project setting allows them. A call on a
  project without the setting is refused with an error naming the setting.

- [#15017](https://github.com/alwaysmeticulous/meticulous/pull/15017) [`c10d7eb`](https://github.com/alwaysmeticulous/meticulous/commit/c10d7ebccce291b5d2e2bef28e6c8a32e07b94ba) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous agent test-run-diffs` now ends with a stderr notice asking the agent
  to credit Meticulous with a `Co-authored-by` trailer on any commit it makes based
  on the results, matching the hosted MCP server's `get_test_run_diffs`.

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

## 2.346.0

### Minor Changes

- [#14662](https://github.com/alwaysmeticulous/meticulous/pull/14662) [`9c6571d`](https://github.com/alwaysmeticulous/meticulous/commit/9c6571d5e0c32e00add19ddacd9fb5833d306e0d) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent ignore-diff` takes a new `--reportFlake` flag that also reports the diff to Meticulous to investigate as a likely replay-engine bug. Its description now spells out which diffs to ignore and which not to.

### Patch Changes

- [#14843](https://github.com/alwaysmeticulous/meticulous/pull/14843) [`234327b`](https://github.com/alwaysmeticulous/meticulous/commit/234327b10bd305f9e1fd394db8babfebd39443f7) Thanks [@linpengzhang](https://github.com/linpengzhang)! - CSS coverage collection is disabled. `--enableCssCoverage` is now hidden and has no effect, and the recorder plugin README no longer documents the CSS source map plugin.

## 2.345.0

### Minor Changes

- [#14663](https://github.com/alwaysmeticulous/meticulous/pull/14663) [`bdd6fbb`](https://github.com/alwaysmeticulous/meticulous/commit/bdd6fbb496ee0c26ac63a588887b468aa44ef53b) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add agent reviews for non-visual checks: `meticulous agent reject-check`,
  `approve-check` and `ignore-check` record an agent decision on a failing
  builtin or custom check, storing the given reason as its justification, and
  `check-comments` reads those reasons back. All four take `--prNumber` as an
  alternative to `--testRunId`. The client exposes the same
  operations as `rejectCheck`, `approveCheck`, `ignoreCheck` and
  `getCheckComments`.

- [#14668](https://github.com/alwaysmeticulous/meticulous/pull/14668) [`15174c4`](https://github.com/alwaysmeticulous/meticulous/commit/15174c45d0f5e77e5e895be9dc08996be28f9c0a) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `meticulous agent test-runs`, which lists a project's pull request test
  runs newest first, optionally for one pull request (`--prNumber`) or just each
  pull request's newest run (`--latestPerPullRequest`), and with `--baseTestRuns`
  the runs without a pull request that pull request runs are compared against.
  `--withDiffsOnly` and `--withCheckIssuesOnly` (narrowed with `--checkIds`)
  filter the runs as the web app's test-runs tab does, and
  `--includeCheckIssueCounts` adds each run's `checkWarningCount` and
  `checkFailureCount`. The client exposes it as `getTestRuns`.

  `meticulous agent sessions` now only adds the "searched project" hint to an
  empty result when no filter was given (including `--selectedSet`), since a
  filtered empty result is more likely the filters than the project.

- [#14746](https://github.com/alwaysmeticulous/meticulous/pull/14746) [`9375046`](https://github.com/alwaysmeticulous/meticulous/commit/93750464fa3bb5c4bfe88c65d6fb5993aad681b7) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `--failIfMissingBaseComparisons` and `--failOnFatalErrors` flags to `ci run-local`, which fail the run if any test case had no base screenshots to compare against, or if any replay hit a fatal error. Test case results gain an optional `fatalErrorsCount`.

- [#14750](https://github.com/alwaysmeticulous/meticulous/pull/14750) [`7c529d2`](https://github.com/alwaysmeticulous/meticulous/commit/7c529d2879f6d5fe9ac6ea88dbb537b675778be3) Thanks [@alexivanov](https://github.com/alexivanov)! - `ci run-with-uploaded-asset-chunks` now accepts a `--sessionFilter` whose
  `session-start-url-matches-any-regex` list is empty or contains only blank
  strings. Such a filter matches no sessions: the command creates the deployment
  without triggering a test run and exits with code 4, the same code as a filter
  that matched nothing. Because the deployment exists, a later run whose base is
  this commit (for example a pull request stacked on top) can still create its
  base test run against it. `runWithUploadedAssetChunks` gains a matching
  `skipTrigger` option.

### Patch Changes

- [#14640](https://github.com/alwaysmeticulous/meticulous/pull/14640) [`e43e800`](https://github.com/alwaysmeticulous/meticulous/commit/e43e8007efffeef0716a4305d273f7f5e103d60c) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Explain in the `agent test-run-for-commit`, `agent trigger-test-run` and
  `agent complete-base-run` help that a test run's `Success` status means it found
  no diffs and `Failure` means it found diffs.

## 2.344.0

### Minor Changes

- [#14667](https://github.com/alwaysmeticulous/meticulous/pull/14667) [`eeb901d`](https://github.com/alwaysmeticulous/meticulous/commit/eeb901db21edbe891b897045b60bff81a4a9629d) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `--prNumber` to the `meticulous agent` commands that resolve a test run from `--testRunId` or `--commitSha` (`test-run-for-commit`, `test-run-diffs`, `test-run-check`, `js-coverage` and `js-coverage-diff`), plus the `getTestRunForPullRequest` client function. It resolves to the latest test run for the pull request's head commit, exactly as `--commitSha` would for that commit.

## 2.343.0

### Minor Changes

- [#14529](https://github.com/alwaysmeticulous/meticulous/pull/14529) [`6c40306`](https://github.com/alwaysmeticulous/meticulous/commit/6c403068f1a334802acf9c5a25772c9f4562ffd9) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `meticulous agent approve-diff` (and the `approveDiff` client function), which approves a screenshot diff, optionally with a review comment explaining why (`--reason` together with `--x`/`--y`). It is only available on projects that turn on "Enable approve/ignore diff actions" in the project's Agents settings; on those projects `agent ignore-diff` also records a real, non-blocking ignore rather than a comment only, so an agent can pass the Meticulous check without a human review. An agent can never approve or ignore a diff a person rejected.

- [#14388](https://github.com/alwaysmeticulous/meticulous/pull/14388) [`1f67454`](https://github.com/alwaysmeticulous/meticulous/commit/1f67454377dff20468b833cf68c4e3d8528a3f89) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `meticulous agent promote-sessions`, which adds the sessions a
  `trigger-test-run --sessionIds` run replayed to the project's selected set
  straight away, rather than waiting for the next session selection.

- [#14248](https://github.com/alwaysmeticulous/meticulous/pull/14248) [`2f03f27`](https://github.com/alwaysmeticulous/meticulous/commit/2f03f27f2b26975f3328c082f0fc168d98edca99) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Stabilize the bulk stats contract with immutable event IDs, extensible event
  metadata, versioned response envelopes, explicit project identity and resolved
  UTC ranges, test-run status/coverage/timing fields, and daily finalization and
  exclusion details.

### Patch Changes

- [#14588](https://github.com/alwaysmeticulous/meticulous/pull/14588) [`c8d3e70`](https://github.com/alwaysmeticulous/meticulous/commit/c8d3e7058aed18cbbfc8884ef65fc939160f3ea6) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Document `.meticulous/agent-swarm-instructions.md` as the default Agent swarm instructions file and clarify that `--instructionsFile` overrides it for one run.

- [#14213](https://github.com/alwaysmeticulous/meticulous/pull/14213) [`1e58ceb`](https://github.com/alwaysmeticulous/meticulous/commit/1e58ceb6d528d25f4509ae1b1a341bb9ddfdf1d7) Thanks [@sesajad](https://github.com/sesajad)! - The Agent swarm launch API names the app by the project-deployment row its
  upload created (`appTarget.projectDeploymentId`) rather than by the upload id.
  `generateSessions` sends the deployment id returned by the upload, dual-
  writing the upload id alongside it so a backend not yet running the new launch
  API still accepts the trigger; the backend also accepts the deprecated
  `uploadId`/`assetsUploadId` shapes sent by published CLIs, resolving them to
  the deployment row so every caller's run is keyed the same way.

  The unused `--assetsUploadId` target of `meticulous ci agent-test` is removed;
  provide `--localImageTag` or `--assetsDir` (the app is always uploaded by the
  same invocation, so the flag never had a caller). The worker env naming the
  assets S3 key is renamed `AGENTIC_ASSETS_UPLOAD_ID` → `AGENTIC_ASSETS_S3_KEY` —
  the backend and worker image ship together.

- [#14365](https://github.com/alwaysmeticulous/meticulous/pull/14365) [`3c57b83`](https://github.com/alwaysmeticulous/meticulous/commit/3c57b833d0ff2ecd2234fe69c313a33c33cd65ab) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous auth list-projects` now works with an API token (`--apiToken`,
  `METICULOUS_API_TOKEN`, or the config file), listing the token's own project
  plus any its cross-project access covers. `--project` is described as usable
  with any API token that has access to the named project, matching the backend,
  which no longer rejects an explicit project from project API tokens on agent
  commands. `auth whoami` no longer has a test-run or workflow token case: the
  backend only answers it for a user login or a project API token.

- [#14289](https://github.com/alwaysmeticulous/meticulous/pull/14289) [`f5dcffa`](https://github.com/alwaysmeticulous/meticulous/commit/f5dcffa319879fcc1f12a3e855ead2fa44866ba5) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - The CLI is now distributed as a self-contained bundle, so installing it via
  `npx` no longer resolves a separate runtime dependency tree.

  The CLI package no longer exports its internal yargs command modules
  (`recordCommand`, `replayCommand`, `ciRunLocalCommand` and
  `ciStartTunnelCommand`). `labelCommitCore` remains available for programmatic
  use.

- [#14503](https://github.com/alwaysmeticulous/meticulous/pull/14503) [`d589c7a`](https://github.com/alwaysmeticulous/meticulous/commit/d589c7ae1d9a02a90ec5aa9726284e8dfc5f321e) Thanks [@linpengzhang](https://github.com/linpengzhang)! - `meticulous ci upload-asset-chunk` now lists the entry names actually written to the
  tar in the chunk's `files.json`, including `--chunkAssetsDirectoryPrefix`. Previously a
  chunk uploaded with a prefix indexed its files without it (for example
  `./index.meticulous.html` for an entry stored as `/approvals-app/index.meticulous.html`),
  so the index didn't match the archive. Chunks uploaded without a prefix are unchanged.

- [#14335](https://github.com/alwaysmeticulous/meticulous/pull/14335) [`d3e4881`](https://github.com/alwaysmeticulous/meticulous/commit/d3e488113feffb7b4f7907d9e8c57182a3b29b5b) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `meticulous ci upload-assets`, `upload-container`, and `run-with-uploaded-asset-chunks` `--json` results now include `cliVersion` on every outcome. When a deployment was created they also include `sourceDeploymentId`, and a created test run includes `testRunUrl`.

  An explicit `--logLevel` is now honoured with `--json` on those three commands, instead of being forced to `warn`. Their log lines go to stderr, so stdout still carries only the JSON result.

- [#14138](https://github.com/alwaysmeticulous/meticulous/pull/14138) [`c8f38fc`](https://github.com/alwaysmeticulous/meticulous/commit/c8f38fca4efa206536e12e07949502413bce618b) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - The `agent test-run-diffs`, `js-coverage`, `js-coverage --summary` and
  `js-coverage-diff` commands now relay the backend's own explanation of what's
  still outstanding while waiting for a result and on timeout, instead of a
  locally hardcoded guess.

- [#14138](https://github.com/alwaysmeticulous/meticulous/pull/14138) [`c8f38fc`](https://github.com/alwaysmeticulous/meticulous/commit/c8f38fca4efa206536e12e07949502413bce618b) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Wait for a test run's results the same way on every agent command. A run that
  hasn't finished is reported as `{ status: "processing", message }` by the
  test-run coverage, coverage-summary, coverage-diff and diffs-counts endpoints
  (the client's getters return `T | TestRunProcessingResponse`, narrowed with
  `isTestRunProcessingResponse`) rather than a generic conflict or a partial
  tally. The `js-coverage`, `js-coverage-diff`, `test-run-diffs` and
  `test-run-check` commands poll such a result through once the run has finished,
  and with `--dontWaitForTestRunToComplete --json` all ask once and print the
  backend's own processing body — the same one the matching MCP tool returns,
  message included — for an unfinished run, instead of an empty list or `null`.

- [#14138](https://github.com/alwaysmeticulous/meticulous/pull/14138) [`c8f38fc`](https://github.com/alwaysmeticulous/meticulous/commit/c8f38fca4efa206536e12e07949502413bce618b) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `DiffsSummaryResponse` (returned by `get_test_run_diffs` and used
  internally by `agent test-run-diffs`) gains an optional `message` on
  `pending`/`processing` responses, explaining what's still outstanding —
  distinguishing a test run that hasn't finished yet from one whose diffs
  summary is still being computed after it finished — matching the other
  async agent endpoints (diff counts, coverage).

- [#14522](https://github.com/alwaysmeticulous/meticulous/pull/14522) [`f527807`](https://github.com/alwaysmeticulous/meticulous/commit/f5278072e8ed5a639568a64eea1c86f0c33c54da) Thanks [@linpengzhang](https://github.com/linpengzhang)! - `meticulous agent upload-build` no longer accepts `--appZip`, and `uploadBuild`
  no longer takes `appZip`. Pass the build output directory (`--appDirectory` /
  `appDirectory`) instead: it is uploaded as a multipart `tar.d` archive that
  replays serve file by file, rather than a zip that has to be fully extracted
  before a replay can start. `ci upload-assets --appZip` is unchanged.

- [#14527](https://github.com/alwaysmeticulous/meticulous/pull/14527) [`ba5fb4e`](https://github.com/alwaysmeticulous/meticulous/commit/ba5fb4ed98bc49b6bb95674610c4b1bad77c25a1) Thanks [@alexivanov](https://github.com/alexivanov)! - Onboarding now looks for version numbers, commit SHAs and build timestamps that are baked into the build and cause false positive diffs, since they differ between the base and head builds of every PR. Displayed values are pinned to a fixed placeholder when running as a Meticulous test (at build time via `METICULOUS_BUILD` for server-rendered values). "New version available" checks are skipped under Meticulous, because they compare the build's version against the version response captured when the session was recorded.

- [#14185](https://github.com/alwaysmeticulous/meticulous/pull/14185) [`78a17a0`](https://github.com/alwaysmeticulous/meticulous/commit/78a17a055881e844da7c952ccd90e0b8fd38b205) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Report a replay that hasn't finished as `{ status: "processing", message }` on
  the replay coverage and replay-diff coverage-diff endpoints (the client's
  `getReplayJsCoverage` / `getReplayDiffJsCoverage` return
  `T | TestRunProcessingResponse`), rather than "no coverage artifact". The
  `js-coverage --replayId` and `js-coverage-diff --replayDiffId` commands poll
  such a result through, and accept `--dontWaitForTestRunToComplete` to print the
  backend's own processing body — message included, as every other command does —
  under `--json` instead. A replay no live test run is working on keeps its
  terminal answer rather than being polled for one that is never coming.

- [#14466](https://github.com/alwaysmeticulous/meticulous/pull/14466) [`22ca559`](https://github.com/alwaysmeticulous/meticulous/commit/22ca55928aa6bcae3b070fe89b6b797f3d8931ba) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `meticulous agent sessions` can drop sessions recorded by Agent swarm
  (`--excludeAgentReviewSessions`), keep only sessions whose recording captured
  the page's HTML document (`--requireInitialNavigationResponse`), and add a
  `source` column naming what recorded each session (`--includeSource`).

- [#14138](https://github.com/alwaysmeticulous/meticulous/pull/14138) [`c8f38fc`](https://github.com/alwaysmeticulous/meticulous/commit/c8f38fca4efa206536e12e07949502413bce618b) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent test-run-check` (and `get_test_run_check` over MCP) now waits up to
  10 minutes for check results before giving up, matching every other
  result-reading command/tool, instead of 3, and reports a test run that is still
  running as `{ status: "processing" }` rather than as not expecting checks — the
  CI job that registers custom checks only runs once the test run has concluded.
  Every result poll now waits 10s between attempts, the cadence the tools already
  document, rather than 2s.

## 2.342.0

### Minor Changes

- [#13904](https://github.com/alwaysmeticulous/meticulous/pull/13904) [`761ced3`](https://github.com/alwaysmeticulous/meticulous/commit/761ced3b1a3466e44e747a10387f1c12bf784538) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous agent sessions --orderBy` gains `selectedSince`, listing the selected set by when each session entered it, and a new `--order` reverses any ordering (including the default `createdAt`). The sentinel for a session no selection cycle holds is renamed from `unknown:not-added-by-a-cycle` to `unknown:added-after-last-cycle`, which is what it means — and is why it sorts as the most recent entrance rather than as a missing value. `not-added-by-a-cycle` stays in `SELECTED_SINCE_UNKNOWN_REASONS` as a deprecated, never-returned value so code built against the previous spelling still compiles.

### Patch Changes

- [#13905](https://github.com/alwaysmeticulous/meticulous/pull/13905) [`874594b`](https://github.com/alwaysmeticulous/meticulous/commit/874594b6fa0367e11d1994ee200a2854ceb0dd7b) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous agent sessions --includeAdditionalCoverage` adds the coverage each selected session contributed over everything picked before it, at its own step in the selection's greedy pick order, and `--orderBy=additionalCoverage` sorts by it. The unit — original source lines, or raw bundle characters for a project whose replays have no mapped source coverage — is the same for every row and is named in the response's notes.

- [#13888](https://github.com/alwaysmeticulous/meticulous/pull/13888) [`59f1d46`](https://github.com/alwaysmeticulous/meticulous/commit/59f1d468aacace4f2a83e2b6111d6446c6528011) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous agent test-run-diffs` now explains a poll timeout as the test run still running — which is what it means, since the server waits out an unfinished run rather than reporting it as a failure — instead of suggesting something may have gone wrong.

- [#13988](https://github.com/alwaysmeticulous/meticulous/pull/13988) [`2712a2f`](https://github.com/alwaysmeticulous/meticulous/commit/2712a2fcffc743aebb975a698a939661b2c4d810) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add opt-in JSON outcomes to the CI asset, container, and uploaded-chunk test-run commands. Structured results distinguish successful runs, intentional skips, and broad failure categories while preserving existing exit codes and default human-readable output.

- Updated dependencies [[`874594b`](https://github.com/alwaysmeticulous/meticulous/commit/874594b6fa0367e11d1994ee200a2854ceb0dd7b), [`761ced3`](https://github.com/alwaysmeticulous/meticulous/commit/761ced3b1a3466e44e747a10387f1c12bf784538), [`59f1d46`](https://github.com/alwaysmeticulous/meticulous/commit/59f1d468aacace4f2a83e2b6111d6446c6528011), [`2712a2f`](https://github.com/alwaysmeticulous/meticulous/commit/2712a2fcffc743aebb975a698a939661b2c4d810)]:
  - @alwaysmeticulous/client@2.342.0
  - @alwaysmeticulous/remote-replay-launcher@2.342.0
  - @alwaysmeticulous/debug-workspace@2.342.0
  - @alwaysmeticulous/downloading-helpers@2.342.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.342.0

## 2.341.1

### Patch Changes

- [#13821](https://github.com/alwaysmeticulous/meticulous/pull/13821) [`93b3323`](https://github.com/alwaysmeticulous/meticulous/commit/93b33234401b5b7d32b172df70a3ae09dfd9590f) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Agent-uploaded asset and container builds are now ephemeral. Use the
  `deploymentId` returned by `agent upload-build` to trigger or re-trigger that
  build; later `commitSha` lookups only discover persistent deployments uploaded
  by CI.

- [#13466](https://github.com/alwaysmeticulous/meticulous/pull/13466) [`bfed1ae`](https://github.com/alwaysmeticulous/meticulous/commit/bfed1aeec9b065d6ee1de5227cf3f47fefe44279) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `--selectedSet` to `meticulous agent sessions`, narrowing the listing to the project's selected set — as it stands now for the bare flag, or as of a given date/datetime. `--includeSelectedSince` adds a `selectedSince` column with the selection cycle each session entered that set at, or an `unknown:<reason>` sentinel naming why the entrance couldn't be dated. `--orderBy` chooses the order: `rank` lists the set in its own greedy pick order instead of the default `createdAt`.

- Updated dependencies [[`93b3323`](https://github.com/alwaysmeticulous/meticulous/commit/93b33234401b5b7d32b172df70a3ae09dfd9590f), [`bfed1ae`](https://github.com/alwaysmeticulous/meticulous/commit/bfed1aeec9b065d6ee1de5227cf3f47fefe44279), [`6ac587a`](https://github.com/alwaysmeticulous/meticulous/commit/6ac587aa229ac754ae3200b0a25452673abfe8fb), [`7c814e0`](https://github.com/alwaysmeticulous/meticulous/commit/7c814e0b024b29d1e5503565eb25ab4bebbb3601)]:
  - @alwaysmeticulous/client@2.341.1
  - @alwaysmeticulous/remote-replay-launcher@2.341.1
  - @alwaysmeticulous/downloading-helpers@2.341.1
  - @alwaysmeticulous/debug-workspace@2.341.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.341.1

## 2.341.0

### Minor Changes

- [#13819](https://github.com/alwaysmeticulous/meticulous/pull/13819) [`cd6d2fe`](https://github.com/alwaysmeticulous/meticulous/commit/cd6d2fed872a47b3687b52edbe245ce82bd708e4) Thanks [@dennysem](https://github.com/dennysem)! - `meticulous crawl` takes a new `--explorationMode=depth`, for when the default crawl leaves a page before it has really used it.

  Depth exploration exercises each page before moving on. It scrolls the whole page — the window, or the app shell's scrolling container when the document itself doesn't scroll — a viewport at a time, pausing for what each step brings into view, so that everything rendered lazily below the fold is recorded and is there to be clicked on. It then works through the page's own controls first, leaving tabs, navigation menus, and anything that has already navigated until last, and when a click does leave the page it goes back and carries on where it left off. It also clicks more of each set of repeated elements than the default mode does.

  The default mode is unchanged: it still follows links outwards as soon as a page's clickables are exhausted, covering as many pages as the time budget allows.

- [#13700](https://github.com/alwaysmeticulous/meticulous/pull/13700) [`9bd77d4`](https://github.com/alwaysmeticulous/meticulous/commit/9bd77d4f8d2a7f4eb278d3b38d11adfa28b8fc5b) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add `test_run_completed` to test-run event stats, with a `testRun` snapshot matching `stats/test-runs`.

### Patch Changes

- [#13825](https://github.com/alwaysmeticulous/meticulous/pull/13825) [`a07b947`](https://github.com/alwaysmeticulous/meticulous/commit/a07b9474b0de3f732c71bb9344030cdb1f62faf0) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous agent` commands now say which argument was wrong when a required one arrives empty or carrying two values at once. `demandOption` only asserts that a flag was named, so `--screenshotName --json`, or an unquoted shell variable that expanded to nothing (or to two words), reached the handler as `""` or as one value containing a space, and was then interpolated straight into a request path — the caller's first sight of the mistake was a 404 for a URL they never wrote. Affects `dom-diff`, `image-urls`, `image-files`, `timeline-diff`, `diff-comments`, `create-diff-comment`, `reply-to-diff-comment`, `ignore-diff`, `reject-diff` and `submit-feedback`.

- [#13451](https://github.com/alwaysmeticulous/meticulous/pull/13451) [`2bfaf4c`](https://github.com/alwaysmeticulous/meticulous/commit/2bfaf4caf2ad48bdf96c5863a7a50594e022c263) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Make `agent js-coverage` usable on a large repo: `--summary` for the run's aggregate totals, `--includeLineCounts` for per-file counts instead of ranges, server-side `--orderBy`/`--limit`/`--offset`, and a repeatable `--globFilter`. `agent js-coverage-diff` now also diffs two whole test runs, with `--summary` for the aggregate difference.

  Every paged command now reports which rows you got in the same shape, e.g. `files 101-200 of 4000; use --offset and/or --limit to view more, or --limit=0 for all`. `agent sessions` reports its page the same way (`sessions 1-100; use --offset and/or --limit to view more`) instead of a bare count, and says when an `--offset` lands past the end rather than reporting the project as having no sessions. `agent test-run-stats`, `project-daily-stats` and `test-run-event-stats` use the same shape, naming the exact `--offset` or `--cursor` to repeat the call with.

  `--orderBy` on a numeric column now also decides which files are eligible, so `--orderBy=uncoveredLines --limit=50` really is the fifty least-covered files — previously the files with nothing executed at all were dropped before ordering. `js-coverage-diff` relays the backend's structural refusals (the run is a base run, or has no base to compare against) as plain errors, and its `--summary` reports an unfinished run as `null` rather than an empty file list.

- [#13451](https://github.com/alwaysmeticulous/meticulous/pull/13451) [`2bfaf4c`](https://github.com/alwaysmeticulous/meticulous/commit/2bfaf4caf2ad48bdf96c5863a7a50594e022c263) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Every paged `agent` command now reports which rows you got in one shape, written once by the backend rather than separately by each surface: `files 1-100 of 4000 with coverage; use --offset and/or --limit to view more`, and the same for `sessions`, `test-run-stats`, `project-daily-stats` and `test-run-event-stats` (which names the `--cursor` to continue with, being the one value you cannot derive yourself).

  Whether another page exists is now always stated — silence about paging means you have everything. A total is included wherever the endpoint can count cheaply; `sessions` reports none, since counting a large project's sessions costs more than the page itself.

  `--limit=0` is gone: there is no unlimited mode on any command. `--limit` is bounded per command (coverage and sessions cap at 1000) and defaults to 100 everywhere. When you need more than a page, narrow the question instead — `--summary`, `--orderBy`, `--globFilter`.

- [#13832](https://github.com/alwaysmeticulous/meticulous/pull/13832) [`ca6a026`](https://github.com/alwaysmeticulous/meticulous/commit/ca6a026588591018ce2a7003f706e39e444f9b48) Thanks [@dennysem](https://github.com/dennysem)! - Backend recorder span redaction hooks now receive the `jsonPath` of the string they are redacting, alongside the value: `(value, jsonPath) => string`. Existing single-argument hooks keep working unchanged.

  Many redactable strings are serialized JSON — database query arguments and results, and request and response bodies — and a hook that could only see the value had to treat all of them as plain text. Rewriting serialized JSON with text substitutions risks emitting something that no longer parses, which stops database mocks matching on their arguments at replay time and silently falls back to looser matching. With the path available, a hook can recognise those attributes and parse/redact/re-serialize them instead. The redaction guide documents that pattern.

- [#13671](https://github.com/alwaysmeticulous/meticulous/pull/13671) [`3c56cba`](https://github.com/alwaysmeticulous/meticulous/commit/3c56cba67e47a7aab19e8770c262db9bfb2e5fdf) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Serve a base run's coverage with a caveat rather than refusing it when the run hasn't replayed its whole selected set. Coverage responses may now carry `notes`, which the CLI relays to stderr.

- [#13587](https://github.com/alwaysmeticulous/meticulous/pull/13587) [`52fd8cd`](https://github.com/alwaysmeticulous/meticulous/commit/52fd8cd2b11aab937f788df9e721fb0749f1452f) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Expose test-run, daily-project, and test-run-event reporting statistics through the Meticulous client and the new `meticulous agent test-run-stats`, `project-daily-stats`, and `test-run-event-stats` commands.

- Updated dependencies [[`2bfaf4c`](https://github.com/alwaysmeticulous/meticulous/commit/2bfaf4caf2ad48bdf96c5863a7a50594e022c263), [`2bfaf4c`](https://github.com/alwaysmeticulous/meticulous/commit/2bfaf4caf2ad48bdf96c5863a7a50594e022c263), [`ca6a026`](https://github.com/alwaysmeticulous/meticulous/commit/ca6a026588591018ce2a7003f706e39e444f9b48), [`7ba9937`](https://github.com/alwaysmeticulous/meticulous/commit/7ba9937936ffa87430ea6720f0730c4fa02e1ae3), [`3c56cba`](https://github.com/alwaysmeticulous/meticulous/commit/3c56cba67e47a7aab19e8770c262db9bfb2e5fdf), [`cd6d2fe`](https://github.com/alwaysmeticulous/meticulous/commit/cd6d2fed872a47b3687b52edbe245ce82bd708e4), [`52fd8cd`](https://github.com/alwaysmeticulous/meticulous/commit/52fd8cd2b11aab937f788df9e721fb0749f1452f), [`8a34ddd`](https://github.com/alwaysmeticulous/meticulous/commit/8a34ddd7c4c02e0fdd0bab6aee9019c60467db9f), [`03e7e22`](https://github.com/alwaysmeticulous/meticulous/commit/03e7e22f534d2b1ca7b1dcd3cb66fa73e7637ae8), [`9bd77d4`](https://github.com/alwaysmeticulous/meticulous/commit/9bd77d4f8d2a7f4eb278d3b38d11adfa28b8fc5b)]:
  - @alwaysmeticulous/client@2.341.0
  - @alwaysmeticulous/api@2.341.0
  - @alwaysmeticulous/sdk-bundles-api@2.341.0
  - @alwaysmeticulous/remote-replay-launcher@2.341.0
  - @alwaysmeticulous/common@2.341.0
  - @alwaysmeticulous/debug-workspace@2.341.0
  - @alwaysmeticulous/downloading-helpers@2.341.0
  - @alwaysmeticulous/record@2.341.0
  - @alwaysmeticulous/session-filters@2.341.0
  - @alwaysmeticulous/replay-debugger-ui@2.333.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.341.0
  - @alwaysmeticulous/sentry@2.341.0
  - @alwaysmeticulous/tunnels-client@2.341.0

## 2.340.0

### Minor Changes

- [#13716](https://github.com/alwaysmeticulous/meticulous/pull/13716) [`15e4af3`](https://github.com/alwaysmeticulous/meticulous/commit/15e4af301761667ecd8a35910c4684013fdaa0ec) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous auth logout` now revokes the stored refresh token at the identity provider before deleting it locally, so the session behind it can no longer be refreshed. Revocation is best-effort: logout still completes when the identity provider is unreachable, with a warning that the session stays valid until it expires. `@alwaysmeticulous/client` exports the new `revokeOAuthRefreshToken` helper.

### Patch Changes

- Updated dependencies [[`15e4af3`](https://github.com/alwaysmeticulous/meticulous/commit/15e4af301761667ecd8a35910c4684013fdaa0ec), [`0063737`](https://github.com/alwaysmeticulous/meticulous/commit/006373729256fa9e9a9a69acb949aba3aacc4cf7)]:
  - @alwaysmeticulous/client@2.340.0
  - @alwaysmeticulous/debug-workspace@2.340.0
  - @alwaysmeticulous/downloading-helpers@2.340.0
  - @alwaysmeticulous/remote-replay-launcher@2.340.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.340.0

## 2.339.0

### Minor Changes

- [#13621](https://github.com/alwaysmeticulous/meticulous/pull/13621) [`b2366ba`](https://github.com/alwaysmeticulous/meticulous/commit/b2366baa5b4aa8216b2aad5f9c5ed2e26e985e3f) Thanks [@dennysem](https://github.com/dennysem)! - `meticulous crawl` now accepts several start URLs: repeat `--startUrl`, or give it several values, to crawl a list of URLs in order. They are crawled in the same browser, so a single manual login covers the whole list, and each URL is opened by a full page load so that it records a session of its own. `--crawlingTimeoutSeconds` is the total budget, shared out between the URLs.

### Patch Changes

- [#13591](https://github.com/alwaysmeticulous/meticulous/pull/13591) [`a2982b2`](https://github.com/alwaysmeticulous/meticulous/commit/a2982b20132375ce8297ecb2c721c8318bbebd34) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Treat a backend `commentsDisabledForAuthor` response as a successful skip rather than a failed trigger. Asset and container uploads still persist; the CLI and launcher log the skip and exit 0 instead of throwing when no test run is created for a PR author who will not receive CI comments.

- [#13295](https://github.com/alwaysmeticulous/meticulous/pull/13295) [`38b4c9e`](https://github.com/alwaysmeticulous/meticulous/commit/38b4c9ee01e85e0049a0a4d85fe89d8ee7c4d96c) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous agent complete-base-run` no longer asks for a selected session another test run has already replayed on the same build with the same replay configuration. The response carries a new `reusedSessionCount` saying how many were reused, and the command reports it: their coverage joins the run's total once the run has been post-processed, which the command schedules itself when no chunk workflow is left to do it. A session another run is replaying right now is likewise left to it, counted separately by `inFlightElsewhereSessionCount` — it becomes reused when that run finishes, so it is still worth waiting for rather than beyond recovering.

- [#13493](https://github.com/alwaysmeticulous/meticulous/pull/13493) [`542651c`](https://github.com/alwaysmeticulous/meticulous/commit/542651c722e1da6efb8e2e78b5a3030317c8f54c) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent trigger-test-run --deploymentId` and the underlying `agentUploadGitDiffBuild` / `agentTriggerTestRun` client calls now reject a `deploymentId`, `commitSha`, or `baseSha` that isn't a single opaque token (no whitespace, `/`, `\`, or `:`) before making any request. This catches the case where a script or agent captures a failed `agent upload-build` call's error output (or a file path) instead of its actual `deploymentId`, and passes that text straight through — previously this silently reached the backend as a deployment lookup key, surfacing only as a confusing "Deployment ... not found" error.

- [#13326](https://github.com/alwaysmeticulous/meticulous/pull/13326) [`40c22ee`](https://github.com/alwaysmeticulous/meticulous/commit/40c22ee73e7db27d0d44a46e300cc88e2564ab8f) Thanks [@Que3216](https://github.com/Que3216)! - Recognize workflow credentials in the agent `whoami` command.

- Updated dependencies [[`a2982b2`](https://github.com/alwaysmeticulous/meticulous/commit/a2982b20132375ce8297ecb2c721c8318bbebd34), [`38b4c9e`](https://github.com/alwaysmeticulous/meticulous/commit/38b4c9ee01e85e0049a0a4d85fe89d8ee7c4d96c), [`b2366ba`](https://github.com/alwaysmeticulous/meticulous/commit/b2366baa5b4aa8216b2aad5f9c5ed2e26e985e3f), [`9ca4bfd`](https://github.com/alwaysmeticulous/meticulous/commit/9ca4bfdcf93de1d2a2fa77b8601fbb5b264dc37a), [`08a3c37`](https://github.com/alwaysmeticulous/meticulous/commit/08a3c37d222a72174fd710f1b20ad073a45bf7e6), [`6e22139`](https://github.com/alwaysmeticulous/meticulous/commit/6e22139271738aa79acc1f3e470e1d57fe40191f), [`cf34f0f`](https://github.com/alwaysmeticulous/meticulous/commit/cf34f0f53c47071cba7414889ab3076c9bb4c555), [`542651c`](https://github.com/alwaysmeticulous/meticulous/commit/542651c722e1da6efb8e2e78b5a3030317c8f54c), [`40c22ee`](https://github.com/alwaysmeticulous/meticulous/commit/40c22ee73e7db27d0d44a46e300cc88e2564ab8f)]:
  - @alwaysmeticulous/api@2.339.0
  - @alwaysmeticulous/client@2.339.0
  - @alwaysmeticulous/remote-replay-launcher@2.339.0
  - @alwaysmeticulous/sdk-bundles-api@2.339.0
  - @alwaysmeticulous/downloading-helpers@2.339.0
  - @alwaysmeticulous/common@2.338.0
  - @alwaysmeticulous/record@2.339.0
  - @alwaysmeticulous/session-filters@2.339.0
  - @alwaysmeticulous/debug-workspace@2.339.0
  - @alwaysmeticulous/replay-debugger-ui@2.333.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.339.0

## 2.338.0

### Patch Changes

- [#13380](https://github.com/alwaysmeticulous/meticulous/pull/13380) [`70c1858`](https://github.com/alwaysmeticulous/meticulous/commit/70c1858df2915bd3f19bb17b3976ac91b06aff85) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Load `puppeteer-core` via a runtime `import()` in the interactive replay debugger instead of a top-level import, since `puppeteer-core` >=25 publishes ESM-only. A top-level import would throw `ERR_REQUIRE_ESM` while command modules load on Node versions without unflagged `require(esm)` support, breaking the entire CLI rather than just that command.

- Updated dependencies [[`70c1858`](https://github.com/alwaysmeticulous/meticulous/commit/70c1858df2915bd3f19bb17b3976ac91b06aff85), [`cfbf0fb`](https://github.com/alwaysmeticulous/meticulous/commit/cfbf0fb8b7d3f4b57ebb3eded1d804c5cdcf0fa0)]:
  - @alwaysmeticulous/common@2.338.0
  - @alwaysmeticulous/record@2.338.0
  - @alwaysmeticulous/api@2.338.0
  - @alwaysmeticulous/client@2.338.0
  - @alwaysmeticulous/debug-workspace@2.338.0
  - @alwaysmeticulous/downloading-helpers@2.338.0
  - @alwaysmeticulous/remote-replay-launcher@2.338.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.338.0
  - @alwaysmeticulous/sentry@2.338.0
  - @alwaysmeticulous/tunnels-client@2.338.0
  - @alwaysmeticulous/sdk-bundles-api@2.338.0
  - @alwaysmeticulous/session-filters@2.338.0
  - @alwaysmeticulous/replay-debugger-ui@2.333.1

## 2.337.1

### Patch Changes

- [#13382](https://github.com/alwaysmeticulous/meticulous/pull/13382) [`8ac033b`](https://github.com/alwaysmeticulous/meticulous/commit/8ac033bb3ee219d14c5407fe962cfbd51cef5061) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Narrow the `agent ignore-diff` help text: it now describes a diff unrelated to the change under review, typically a flake, rather than any "expected variation" an agent is not rejecting.

- Updated dependencies [[`376e029`](https://github.com/alwaysmeticulous/meticulous/commit/376e02973a67a487dd12e6e02c74897016f7b784), [`1320f6a`](https://github.com/alwaysmeticulous/meticulous/commit/1320f6a4a5a3d8c3287a4d8dde66e5d4166fedd9), [`1b49d0e`](https://github.com/alwaysmeticulous/meticulous/commit/1b49d0e737ac543546011131973c213b36fa6cdf)]:
  - @alwaysmeticulous/client@2.337.1
  - @alwaysmeticulous/debug-workspace@2.337.1
  - @alwaysmeticulous/downloading-helpers@2.337.1
  - @alwaysmeticulous/remote-replay-launcher@2.337.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.337.1

## 2.337.0

### Patch Changes

- [#13285](https://github.com/alwaysmeticulous/meticulous/pull/13285) [`3905911`](https://github.com/alwaysmeticulous/meticulous/commit/3905911d54a2b9f379603802759c28bff7875e81) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Add `similarGroupId` filter and field to agent test-run-diffs so a shared Similar-group gallery link can fetch the full set of related diffs.

- Updated dependencies [[`75ff7b6`](https://github.com/alwaysmeticulous/meticulous/commit/75ff7b64134dd9e568ef99a73f7efa2dd285fde8), [`3891080`](https://github.com/alwaysmeticulous/meticulous/commit/38910800eb3a4c2a31a493cc3a3c587afb461350), [`29af649`](https://github.com/alwaysmeticulous/meticulous/commit/29af6499880586f90df5b364de5bbb2d7df05696), [`77ad454`](https://github.com/alwaysmeticulous/meticulous/commit/77ad4548a97176b57bdd5a771a7cc32c2f6316a2), [`95e5fef`](https://github.com/alwaysmeticulous/meticulous/commit/95e5fefb57cb3e3a4aa7ae335c0b7aa4eea4b7a6), [`7060e76`](https://github.com/alwaysmeticulous/meticulous/commit/7060e76260446b9820718495e196908a4bbc0672), [`3905911`](https://github.com/alwaysmeticulous/meticulous/commit/3905911d54a2b9f379603802759c28bff7875e81), [`d1680e8`](https://github.com/alwaysmeticulous/meticulous/commit/d1680e82c12012605250bd8ba6a7e171200f490f)]:
  - @alwaysmeticulous/api@2.337.0
  - @alwaysmeticulous/client@2.337.0
  - @alwaysmeticulous/sdk-bundles-api@2.337.0
  - @alwaysmeticulous/common@2.336.0
  - @alwaysmeticulous/downloading-helpers@2.337.0
  - @alwaysmeticulous/record@2.337.0
  - @alwaysmeticulous/remote-replay-launcher@2.337.0
  - @alwaysmeticulous/session-filters@2.337.0
  - @alwaysmeticulous/debug-workspace@2.337.0
  - @alwaysmeticulous/replay-debugger-ui@2.333.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.337.0

## 2.336.0

### Minor Changes

- [#12944](https://github.com/alwaysmeticulous/meticulous/pull/12944) [`1b407f1`](https://github.com/alwaysmeticulous/meticulous/commit/1b407f19cd41dc9ada905904facc2dc5e42eb321) Thanks [@OCzarnecki](https://github.com/OCzarnecki)! - `ci run-with-uploaded-asset-chunks` now exits with code 4, rather than the generic 1, when `--sessionFilter` excludes every session that would otherwise have been replayed, so a pipeline can tell "nothing to test" apart from a real failure.

### Patch Changes

- Updated dependencies [[`18b7686`](https://github.com/alwaysmeticulous/meticulous/commit/18b7686edfa667c07d6e4e93485f181ba4614f38), [`f17af6e`](https://github.com/alwaysmeticulous/meticulous/commit/f17af6e22eef995d432d1c4fabbc278e6ea32743), [`994eae7`](https://github.com/alwaysmeticulous/meticulous/commit/994eae70963a05ec1c3af60b1454fe8d0884bcf7), [`f4c8e15`](https://github.com/alwaysmeticulous/meticulous/commit/f4c8e15932d055ef966a3686c811f1f9b4ee56e1), [`eae72ee`](https://github.com/alwaysmeticulous/meticulous/commit/eae72ee83b3e39a41ecef63fab4f9d9773a45f48), [`1b407f1`](https://github.com/alwaysmeticulous/meticulous/commit/1b407f19cd41dc9ada905904facc2dc5e42eb321), [`37009f7`](https://github.com/alwaysmeticulous/meticulous/commit/37009f71b2f4b0d938ddb55d03826d1387f2a200)]:
  - @alwaysmeticulous/client@2.336.0
  - @alwaysmeticulous/api@2.336.0
  - @alwaysmeticulous/downloading-helpers@2.336.0
  - @alwaysmeticulous/common@2.336.0
  - @alwaysmeticulous/remote-replay-launcher@2.336.0
  - @alwaysmeticulous/debug-workspace@2.336.0
  - @alwaysmeticulous/record@2.336.0
  - @alwaysmeticulous/sdk-bundles-api@2.336.0
  - @alwaysmeticulous/session-filters@2.336.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.336.0
  - @alwaysmeticulous/sentry@2.336.0
  - @alwaysmeticulous/tunnels-client@2.336.0
  - @alwaysmeticulous/replay-debugger-ui@2.333.1

## 2.335.0

### Patch Changes

- Updated dependencies [[`62e6413`](https://github.com/alwaysmeticulous/meticulous/commit/62e6413d589fafce57a9ad82c70adebe845f533a), [`15670d5`](https://github.com/alwaysmeticulous/meticulous/commit/15670d58a66e081400011c1599e88203bd830fc9), [`313c3fa`](https://github.com/alwaysmeticulous/meticulous/commit/313c3faf3ea263bd1226fa1fff63e6f0e538abdc)]:
  - @alwaysmeticulous/client@2.335.0
  - @alwaysmeticulous/downloading-helpers@2.335.0
  - @alwaysmeticulous/remote-replay-launcher@2.335.0
  - @alwaysmeticulous/debug-workspace@2.335.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.335.0

## 2.334.0

### Patch Changes

- Updated dependencies [[`1163ef2`](https://github.com/alwaysmeticulous/meticulous/commit/1163ef2b5bfba9f62aaf65748f7e909d6a34ebda), [`a169be3`](https://github.com/alwaysmeticulous/meticulous/commit/a169be364e19cda80cd24b21181ab3c373ba59a0)]:
  - @alwaysmeticulous/downloading-helpers@2.334.0
  - @alwaysmeticulous/api@2.334.0
  - @alwaysmeticulous/debug-workspace@2.334.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.334.0
  - @alwaysmeticulous/client@2.334.0
  - @alwaysmeticulous/common@2.333.1
  - @alwaysmeticulous/record@2.334.0
  - @alwaysmeticulous/remote-replay-launcher@2.334.0
  - @alwaysmeticulous/sdk-bundles-api@2.334.0
  - @alwaysmeticulous/session-filters@2.334.0
  - @alwaysmeticulous/replay-debugger-ui@2.333.1

## 2.333.2

### Patch Changes

- [#12855](https://github.com/alwaysmeticulous/meticulous/pull/12855) [`78a8a53`](https://github.com/alwaysmeticulous/meticulous/commit/78a8a53bdc7bfcf1c06d1f29ed4eaeabf5e021a0) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Fix the published npm build failing because the onboard-template postbuild script could only read agent/doc templates from private packages not present in the public meticulous-sdk repo. The templates are now vendored into the CLI package itself and refreshed automatically whenever the package is built inside this monorepo.

## 2.333.1

### Patch Changes

- [#12849](https://github.com/alwaysmeticulous/meticulous/pull/12849) [`a275471`](https://github.com/alwaysmeticulous/meticulous/commit/a275471c200f7bc0c63a1002d65cdfdf7681b3df) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - No-op patch release of every public package.

- Updated dependencies [[`a275471`](https://github.com/alwaysmeticulous/meticulous/commit/a275471c200f7bc0c63a1002d65cdfdf7681b3df)]:
  - @alwaysmeticulous/api@2.333.1
  - @alwaysmeticulous/client@2.333.1
  - @alwaysmeticulous/common@2.333.1
  - @alwaysmeticulous/debug-workspace@2.333.1
  - @alwaysmeticulous/downloading-helpers@2.333.1
  - @alwaysmeticulous/record@2.333.1
  - @alwaysmeticulous/remote-replay-launcher@2.333.1
  - @alwaysmeticulous/replay-debugger-ui@2.333.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.333.1
  - @alwaysmeticulous/sdk-bundles-api@2.333.1
  - @alwaysmeticulous/sentry@2.333.1
  - @alwaysmeticulous/session-filters@2.333.1
  - @alwaysmeticulous/tunnels-client@2.333.1

## 2.333.0

### Patch Changes

- Updated dependencies [[`6836d5a`](https://github.com/alwaysmeticulous/meticulous/commit/6836d5a2afbf41c60a27fe4e07ff29121bc555cd)]:
  - @alwaysmeticulous/client@2.333.0
  - @alwaysmeticulous/debug-workspace@2.333.0
  - @alwaysmeticulous/downloading-helpers@2.333.0
  - @alwaysmeticulous/remote-replay-launcher@2.333.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.333.0

## 2.332.0

### Patch Changes

- [#12808](https://github.com/alwaysmeticulous/meticulous/pull/12808) [`2f7c1ef`](https://github.com/alwaysmeticulous/meticulous/commit/2f7c1ef0692096323d0e74587c8fb1f798c62432) Thanks [@adrikoz](https://github.com/adrikoz)! - `meticulous onboard` no longer dispatches a local-simulation-verification specialist. After the agent exits, next steps tell the user to start the local app on the branch, click around, and confirm a session appears — not to run `meticulous simulate`. Those steps now carry the full project URLs for the tokens page and the sessions tab, and fall back to a complete `https://app.meticulous.ai` link when the project could not be resolved.

- [#12636](https://github.com/alwaysmeticulous/meticulous/pull/12636) [`ea6ac92`](https://github.com/alwaysmeticulous/meticulous/commit/ea6ac92d466cfb9eb384276645a77dc3444c392e) Thanks [@adrikoz](https://github.com/adrikoz)! - Document the Git-first onboarding flow and bundle its provider setup guide with `meticulous onboard`.

- [#12808](https://github.com/alwaysmeticulous/meticulous/pull/12808) [`2f7c1ef`](https://github.com/alwaysmeticulous/meticulous/commit/2f7c1ef0692096323d0e74587c8fb1f798c62432) Thanks [@adrikoz](https://github.com/adrikoz)! - `meticulous onboard` now opens a browser sign-in when you are not logged in, instead of asking you to run `auth login` first. The OAuth page for that flow omits the agent-facing steps shown on the ordinary sign-in wall.

- [#12808](https://github.com/alwaysmeticulous/meticulous/pull/12808) [`2f7c1ef`](https://github.com/alwaysmeticulous/meticulous/commit/2f7c1ef0692096323d0e74587c8fb1f798c62432) Thanks [@adrikoz](https://github.com/adrikoz)! - `meticulous onboard` now explicitly installs the latest published
  `@alwaysmeticulous/recorder-plugin` and `@alwaysmeticulous/sdk-bundles-api`
  versions instead of allowing the install agent to infer a stale major range.

- [#12808](https://github.com/alwaysmeticulous/meticulous/pull/12808) [`2f7c1ef`](https://github.com/alwaysmeticulous/meticulous/commit/2f7c1ef0692096323d0e74587c8fb1f798c62432) Thanks [@adrikoz](https://github.com/adrikoz)! - `meticulous onboard` now asks whether to download the optional Meticulous agent skills, explains how they help coding agents interact with Meticulous, and links to the agent setup guide. Declining does not change the onboarding agent or its prompt.

- [#12808](https://github.com/alwaysmeticulous/meticulous/pull/12808) [`2f7c1ef`](https://github.com/alwaysmeticulous/meticulous/commit/2f7c1ef0692096323d0e74587c8fb1f798c62432) Thanks [@adrikoz](https://github.com/adrikoz)! - Onboarding now catches invalid CI YAML instead of letting it reach a pipeline. `meticulous onboard` re-parses the CI files that mention Meticulous (`.github/workflows/*.yml`, `.gitlab-ci.yml`, `bitbucket-pipelines.yml`) once the agent exits and warns with the file and line when one does not parse, and `met_onboard` plan validation parses every fenced YAML block in the assembled customer plan. The install and CI specialist instructions also carry a YAML checklist for the mistakes this tends to introduce, including the one that prompted the change: a `run:` command containing a colon, such as `run: echo 'nodeLinker: node-modules' > .yarnrc.yml`, must be written as a `run: |` block because inline quotes do not protect it.

- Updated dependencies [[`c0d6adc`](https://github.com/alwaysmeticulous/meticulous/commit/c0d6adc226a0c6dba5379f987463e1c00a364637), [`c403e95`](https://github.com/alwaysmeticulous/meticulous/commit/c403e9599fb890e205c15d08174a06b0644f1c94), [`b7dde7f`](https://github.com/alwaysmeticulous/meticulous/commit/b7dde7f8f95bddb959fe548610762864dd67f63d), [`b7dde7f`](https://github.com/alwaysmeticulous/meticulous/commit/b7dde7f8f95bddb959fe548610762864dd67f63d), [`3624196`](https://github.com/alwaysmeticulous/meticulous/commit/362419699ae036afb7195cc0e47c972df2210b4d), [`a6943e7`](https://github.com/alwaysmeticulous/meticulous/commit/a6943e7d1519193a2958a3129091f6bc80abe8a4), [`2f7c1ef`](https://github.com/alwaysmeticulous/meticulous/commit/2f7c1ef0692096323d0e74587c8fb1f798c62432), [`2f7c1ef`](https://github.com/alwaysmeticulous/meticulous/commit/2f7c1ef0692096323d0e74587c8fb1f798c62432), [`672d6a5`](https://github.com/alwaysmeticulous/meticulous/commit/672d6a56c5855f211f4fe063c049c2d581e5df0b), [`17f9a02`](https://github.com/alwaysmeticulous/meticulous/commit/17f9a02440c6f7c83f8f6ba1901ce7332fd1c1a7), [`65a40b1`](https://github.com/alwaysmeticulous/meticulous/commit/65a40b11a270fd5acfad66d6418140dee1426f10)]:
  - @alwaysmeticulous/remote-replay-launcher@2.332.0
  - @alwaysmeticulous/client@2.332.0
  - @alwaysmeticulous/api@2.332.0
  - @alwaysmeticulous/common@2.332.0
  - @alwaysmeticulous/downloading-helpers@2.332.0
  - @alwaysmeticulous/debug-workspace@2.332.0
  - @alwaysmeticulous/record@2.332.0
  - @alwaysmeticulous/sdk-bundles-api@2.332.0
  - @alwaysmeticulous/session-filters@2.332.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.332.0
  - @alwaysmeticulous/sentry@2.332.0
  - @alwaysmeticulous/tunnels-client@2.332.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1

## 2.331.3

### Patch Changes

- [#12638](https://github.com/alwaysmeticulous/meticulous/pull/12638) [`ca69ac0`](https://github.com/alwaysmeticulous/meticulous/commit/ca69ac09d3d7dfefc87ca5f25a89cfaa2b1ea066) Thanks [@adrikoz](https://github.com/adrikoz)! - `meticulous onboard` no longer aborts when a Meticulous skill was previously installed as a link into a cache (`skills add` without `--copy`), which left the run refusing to write through `.claude/skills/meticulous-cli`. Onboard now works out which skills the install will write, replaces leftover links for exactly those, and ignores every other skill in `.claude`, `.agents`, and `.cursor` — so skills installed by other tools, linked or not, neither get touched nor hold up the install. The skills install is skipped, with the paths named, only when a skill being installed has a symlink nested inside it that onboard will not write through.

## 2.331.2

### Patch Changes

- [#12669](https://github.com/alwaysmeticulous/meticulous/pull/12669) [`be6e14a`](https://github.com/alwaysmeticulous/meticulous/commit/be6e14aeee646706157e728d1fbf325e659ef23d) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Serve a base run's coverage when a small share of its selected set can never be replayed, rather than refusing that commit permanently. `agent complete-base-run` reports `unobtainableSessionCount`, and stops waiting for sessions nothing will retry.

- [#12669](https://github.com/alwaysmeticulous/meticulous/pull/12669) [`be6e14a`](https://github.com/alwaysmeticulous/meticulous/commit/be6e14aeee646706157e728d1fbf325e659ef23d) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Align base-run completion with coverage readiness, and keep commit lookup output limited to the test run id and status.

- [#12669](https://github.com/alwaysmeticulous/meticulous/pull/12669) [`be6e14a`](https://github.com/alwaysmeticulous/meticulous/commit/be6e14aeee646706157e728d1fbf325e659ef23d) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent complete-base-run` now waits up to 10 minutes for the run to finish, matching the other agent commands' poll timeout (was 45 minutes with a separate stall-detection grace period), and returns whatever it has if the run isn't done by then instead of erroring.

- Updated dependencies [[`be6e14a`](https://github.com/alwaysmeticulous/meticulous/commit/be6e14aeee646706157e728d1fbf325e659ef23d), [`be6e14a`](https://github.com/alwaysmeticulous/meticulous/commit/be6e14aeee646706157e728d1fbf325e659ef23d)]:
  - @alwaysmeticulous/client@2.331.2
  - @alwaysmeticulous/debug-workspace@2.331.2
  - @alwaysmeticulous/downloading-helpers@2.331.2
  - @alwaysmeticulous/remote-replay-launcher@2.331.2
  - @alwaysmeticulous/replay-orchestrator-launcher@2.331.2

## 2.331.1

### Patch Changes

- Updated dependencies [[`c7a028b`](https://github.com/alwaysmeticulous/meticulous/commit/c7a028b28300ee2e4cef43a9a2b396828b3f76c0)]:
  - @alwaysmeticulous/remote-replay-launcher@2.331.1
  - @alwaysmeticulous/client@2.331.1
  - @alwaysmeticulous/debug-workspace@2.331.1
  - @alwaysmeticulous/downloading-helpers@2.331.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.331.1

## 2.331.0

### Minor Changes

- [#12543](https://github.com/alwaysmeticulous/meticulous/pull/12543) [`819647c`](https://github.com/alwaysmeticulous/meticulous/commit/819647c71df1e983a33a1e75f00dbd7d34c7c883) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `meticulous ci agent-test` now forwards every `METICULOUS_STAGING_*` environment variable to the project's configured login flow as a generic login-option map, so new login options no longer require a CLI upgrade. This includes the new `METICULOUS_STAGING_SKIP_EMAIL_CLIENT_ID`: a trusted-automation client id passed to the staging app's login page (as `skipEmailClientId` in the login URL) so the agentic totp login flow can bypass an email device-verification challenge the worker cannot answer.

### Patch Changes

- Updated dependencies [[`819647c`](https://github.com/alwaysmeticulous/meticulous/commit/819647c71df1e983a33a1e75f00dbd7d34c7c883), [`cf1dc40`](https://github.com/alwaysmeticulous/meticulous/commit/cf1dc4061871eeb3bd14bb085743fdb7b084e3e7), [`5f64efb`](https://github.com/alwaysmeticulous/meticulous/commit/5f64efb034e5880e5f78164a974389b54d616061), [`223c5c3`](https://github.com/alwaysmeticulous/meticulous/commit/223c5c3c8e4450102471f9c5f48dc8dab14cbc32), [`01ba449`](https://github.com/alwaysmeticulous/meticulous/commit/01ba44963548266ac3b2b9627e23fbaf92154807)]:
  - @alwaysmeticulous/client@2.331.0
  - @alwaysmeticulous/sdk-bundles-api@2.331.0
  - @alwaysmeticulous/downloading-helpers@2.331.0
  - @alwaysmeticulous/debug-workspace@2.331.0
  - @alwaysmeticulous/remote-replay-launcher@2.331.0
  - @alwaysmeticulous/common@2.326.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.331.0

## 2.330.0

### Minor Changes

- [#12368](https://github.com/alwaysmeticulous/meticulous/pull/12368) [`4300670`](https://github.com/alwaysmeticulous/meticulous/commit/43006703e6c4da1cc646bfe2cd6e501882f36daf) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - New `agent complete-base-run` command (and `complete_base_run` MCP tool): replays the selected sessions a base run has not run yet, to complete its coverage information. A base run replays sessions on demand for whichever PRs compare against it, so it can sit at any fraction of the project's selected set. `agent js-coverage` now refuses such a run, saying how many sessions are missing, instead of reporting an understated total — complete the run, or pass `--latestForProject` for the project's overall coverage.

### Patch Changes

- Updated dependencies [[`4300670`](https://github.com/alwaysmeticulous/meticulous/commit/43006703e6c4da1cc646bfe2cd6e501882f36daf), [`d2368cd`](https://github.com/alwaysmeticulous/meticulous/commit/d2368cdadc9aab6f7d01665b9a8926628c74855e), [`95dbfa2`](https://github.com/alwaysmeticulous/meticulous/commit/95dbfa2abc883e5527dc1167d0a284b3bd1ae8dd), [`f3f3a5c`](https://github.com/alwaysmeticulous/meticulous/commit/f3f3a5caac23c71252b66df2898fd889fc549d70)]:
  - @alwaysmeticulous/client@2.330.0
  - @alwaysmeticulous/sdk-bundles-api@2.330.0
  - @alwaysmeticulous/debug-workspace@2.330.0
  - @alwaysmeticulous/downloading-helpers@2.330.0
  - @alwaysmeticulous/remote-replay-launcher@2.330.0
  - @alwaysmeticulous/common@2.326.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.330.0

## 2.329.0

### Patch Changes

- Updated dependencies [[`454042f`](https://github.com/alwaysmeticulous/meticulous/commit/454042f1d259df6a64602056fb898599a7940253)]:
  - @alwaysmeticulous/sdk-bundles-api@2.329.0
  - @alwaysmeticulous/common@2.326.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.329.0

## 2.328.0

### Minor Changes

- [#12458](https://github.com/alwaysmeticulous/meticulous/pull/12458) [`bc8ff00`](https://github.com/alwaysmeticulous/meticulous/commit/bc8ff00296dbee5ee25386a1b9b7b1252dfca8b9) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add `--appPort` to `meticulous ci agent-test` so uploaded-assets agentic runs serve the frontend on a stable origin (`http://localhost:8000` by default) that staging CORS allowlists can pin.

- [#12434](https://github.com/alwaysmeticulous/meticulous/pull/12434) [`4fb60b8`](https://github.com/alwaysmeticulous/meticulous/commit/4fb60b8d04fa0f122609efe3ab99a4462ca83f27) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add `--trustedOrigins` to `ci agent-test` so uploaded-assets agentic runs can allowlist extra HTTPS origins that the frontend calls with absolute cross-origin URLs.

### Patch Changes

- Updated dependencies [[`bc8ff00`](https://github.com/alwaysmeticulous/meticulous/commit/bc8ff00296dbee5ee25386a1b9b7b1252dfca8b9), [`4fb60b8`](https://github.com/alwaysmeticulous/meticulous/commit/4fb60b8d04fa0f122609efe3ab99a4462ca83f27), [`6a97671`](https://github.com/alwaysmeticulous/meticulous/commit/6a976713186d6592cdc1867d6451328cb51870cd), [`77b0b49`](https://github.com/alwaysmeticulous/meticulous/commit/77b0b49662720e5a7fb459cb73e306915b7da6b5)]:
  - @alwaysmeticulous/client@2.328.0
  - @alwaysmeticulous/remote-replay-launcher@2.328.0
  - @alwaysmeticulous/debug-workspace@2.328.0
  - @alwaysmeticulous/downloading-helpers@2.328.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.328.0

## 2.327.0

### Minor Changes

- [#12299](https://github.com/alwaysmeticulous/meticulous/pull/12299) [`18f08df`](https://github.com/alwaysmeticulous/meticulous/commit/18f08df1169dadd792e1b20308e092e5611a2c79) Thanks [@adrikoz](https://github.com/adrikoz)! - Added `meticulous onboard`, which sets up Meticulous in a local repository: it picks the project and frontend app, detects the framework, materializes an onboard workspace with the install skills and MCP configuration, and hands off to Claude Code or Codex to apply the changes and open a pull request. The agent presents its install plan for approval before editing anything, and unsupported-SSR detections warn and ask before continuing. The recorder and CI reference docs (including the GitLab CI and Bitbucket Pipelines templates and the per-framework recorder snippets) are bundled into the onboard workspace, since the live docs pages render that content client-side where the agent cannot fetch it. Constants those docs import from each other — such as the GitLab and Bitbucket repository-linking steps — are inlined as the docs site would render them, rather than being left as placeholders.

### Patch Changes

- [#12299](https://github.com/alwaysmeticulous/meticulous/pull/12299) [`18f08df`](https://github.com/alwaysmeticulous/meticulous/commit/18f08df1169dadd792e1b20308e092e5611a2c79) Thanks [@adrikoz](https://github.com/adrikoz)! - Fixed the CLI failing to start with `ERR_REQUIRE_ESM` on Node versions without unflagged `require(esm)` support (Node 18, Node 20 before 20.19, Node 22 before 22.12). `@inquirer/search` 4 is ESM-only, and the CLI compiles to CommonJS, so requiring it threw while the command modules loaded — taking down every command, not just the pickers that use it. Pinned to the 3.x line, which publishes a CommonJS entry point and supports Node 18 and above, matching this package's own `engines`.

- [#12299](https://github.com/alwaysmeticulous/meticulous/pull/12299) [`18f08df`](https://github.com/alwaysmeticulous/meticulous/commit/18f08df1169dadd792e1b20308e092e5611a2c79) Thanks [@adrikoz](https://github.com/adrikoz)! - `meticulous onboard` now filters the agents it materializes through the customer-safe allowlist in every mode. Previously, when the bundled `templates/agents` directory was absent (source-mode runs such as `cli:dev`, or any build where the postbuild copy step had not run), it copied every markdown file out of the canonical agents directory, including internal-only playbooks the allowlist exists to exclude. The allowlist now lives in a single `customer-agents.json` shared by the runtime and the postbuild copy script, and both fail loudly if a listed agent is missing rather than silently shipping the wrong set.

- Updated dependencies [[`18f08df`](https://github.com/alwaysmeticulous/meticulous/commit/18f08df1169dadd792e1b20308e092e5611a2c79), [`bdd342f`](https://github.com/alwaysmeticulous/meticulous/commit/bdd342f6056dac385a1d994d951adcb27c2bef99), [`ea7d1b4`](https://github.com/alwaysmeticulous/meticulous/commit/ea7d1b40ec04a6e876d9312e8d2385dc619c4e93)]:
  - @alwaysmeticulous/api@2.327.0
  - @alwaysmeticulous/sdk-bundles-api@2.327.0
  - @alwaysmeticulous/client@2.327.0
  - @alwaysmeticulous/common@2.326.0
  - @alwaysmeticulous/downloading-helpers@2.327.0
  - @alwaysmeticulous/record@2.327.0
  - @alwaysmeticulous/remote-replay-launcher@2.327.0
  - @alwaysmeticulous/session-filters@2.327.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.327.0
  - @alwaysmeticulous/debug-workspace@2.327.0

## 2.326.1

### Patch Changes

- Updated dependencies [[`9abb35f`](https://github.com/alwaysmeticulous/meticulous/commit/9abb35f8c7797fe9549c9642c6569c95b1bc053d)]:
  - @alwaysmeticulous/sdk-bundles-api@2.326.1
  - @alwaysmeticulous/common@2.326.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.326.1

## 2.326.0

### Minor Changes

- [#12123](https://github.com/alwaysmeticulous/meticulous/pull/12123) [`88d0868`](https://github.com/alwaysmeticulous/meticulous/commit/88d086862afbf39bb24f798566ca67981220b12b) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous agent test-run-check` (MCP: `get_test_run_check`) now caps how much of a report it returns inline. A report over the cap returns a short notice plus a `url` to download the full report, instead of the full text — the CLI prints the notice and the URL on the plain-text path, and both are available as `text`/`url` with `--json`.

- [#12212](https://github.com/alwaysmeticulous/meticulous/pull/12212) [`bca9805`](https://github.com/alwaysmeticulous/meticulous/commit/bca980587b44e428c9a4f5c3e84b9af1ee9041c7) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `TestRun.configData` and `getTestRunForCommit`'s response now expose whether a run is a lazy session-pool base — which can settle into `Success`/`Failure` without ever passing through `Partial`. `meticulous agent test-run-diffs`, `test-run-check`, and `js-coverage --prDiffOnly` now reject any session-pool run client-side, matching the backend's rejection for these commands (previously the CLI's own pre-check only caught one still `Partial`; a session-pool run that had settled still reached the server and was correctly rejected there, just via a round trip instead of instantly). This includes a session-pool run that also triggered eager session selection on a main-branch push — its diffs/checks/PR-diff-scoped coverage are not reachable through these three commands even though it represents a change of its own; plain (non-`prDiffOnly`) `js-coverage` is unaffected and continues to serve any session-pool run's coverage normally.

- [#12064](https://github.com/alwaysmeticulous/meticulous/pull/12064) [`abd232d`](https://github.com/alwaysmeticulous/meticulous/commit/abd232db2372fa03babc4cda95f683256e116053) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous agent test-run-checks` is renamed to `meticulous agent test-run-check` (MCP: `get_test_run_check`), since it operates on a single check; the client's exported `getTestRunCheckReport` is unaffected but the CLI command name changed. The new `--availableIds` flag on `test-run-check` (MCP: `get_test_run_check_available_ids`) lists the check IDs that have reported results for a test run, exposed on the client as `getTestRunCheckAvailableIds`.

### Patch Changes

- [#12186](https://github.com/alwaysmeticulous/meticulous/pull/12186) [`cbb227c`](https://github.com/alwaysmeticulous/meticulous/commit/cbb227c3fe7df7fa4d01f02b4b425fb012c1b62b) Thanks [@sesajad](https://github.com/sesajad)! - Allow configured agentic staging logins to receive a CI-supplied TOTP secret.

- Updated dependencies [[`00066d3`](https://github.com/alwaysmeticulous/meticulous/commit/00066d3f830390c2df1227044bc172789abba7da), [`e369a5a`](https://github.com/alwaysmeticulous/meticulous/commit/e369a5af5f90fca48bdfdd7adecc7908bd7472d3), [`d4b5a1e`](https://github.com/alwaysmeticulous/meticulous/commit/d4b5a1e52e37e5ff6e20a7dba7f6894285ce7f3b), [`84feae7`](https://github.com/alwaysmeticulous/meticulous/commit/84feae7f6b335a4445206b6c17a7168cbbcfded2), [`04c8bc7`](https://github.com/alwaysmeticulous/meticulous/commit/04c8bc7258c2ea2055651e029b6ee5d762d87a0b), [`c810f6f`](https://github.com/alwaysmeticulous/meticulous/commit/c810f6f58ae213f9d3d878f3f9f9c2bcfa9b94a5), [`f1c9afa`](https://github.com/alwaysmeticulous/meticulous/commit/f1c9afaf7d88f35487ed7e625dccebc930a90ee2), [`bd0c7bc`](https://github.com/alwaysmeticulous/meticulous/commit/bd0c7bce2a04ce4294eb59f2859ddb3de27ce714), [`52df6fa`](https://github.com/alwaysmeticulous/meticulous/commit/52df6fa26dda3cc9e52726a4a41eaf51935f2ed9), [`88d0868`](https://github.com/alwaysmeticulous/meticulous/commit/88d086862afbf39bb24f798566ca67981220b12b), [`f1c9afa`](https://github.com/alwaysmeticulous/meticulous/commit/f1c9afaf7d88f35487ed7e625dccebc930a90ee2), [`e31cd70`](https://github.com/alwaysmeticulous/meticulous/commit/e31cd700185109bf0591167fa0a28c7dfda25742), [`ac2e48b`](https://github.com/alwaysmeticulous/meticulous/commit/ac2e48b1b28f3c3fa361d31e4aaa3582ffb96055), [`db593ac`](https://github.com/alwaysmeticulous/meticulous/commit/db593ac7b7f359d6440cc3a9cd33ff48c7555155), [`e64edef`](https://github.com/alwaysmeticulous/meticulous/commit/e64edef217b5f6738728fc5119e710a21e354958), [`bc5e33d`](https://github.com/alwaysmeticulous/meticulous/commit/bc5e33df47f22fc88fe956b4c1202163dc4fa813), [`bca9805`](https://github.com/alwaysmeticulous/meticulous/commit/bca980587b44e428c9a4f5c3e84b9af1ee9041c7), [`654b4c5`](https://github.com/alwaysmeticulous/meticulous/commit/654b4c5bfac3bd4c94c63eaecf804b1231980c97), [`abd232d`](https://github.com/alwaysmeticulous/meticulous/commit/abd232db2372fa03babc4cda95f683256e116053), [`cbb227c`](https://github.com/alwaysmeticulous/meticulous/commit/cbb227c3fe7df7fa4d01f02b4b425fb012c1b62b)]:
  - @alwaysmeticulous/client@2.326.0
  - @alwaysmeticulous/common@2.326.0
  - @alwaysmeticulous/remote-replay-launcher@2.326.0
  - @alwaysmeticulous/sdk-bundles-api@2.326.0
  - @alwaysmeticulous/downloading-helpers@2.326.0
  - @alwaysmeticulous/api@2.326.0
  - @alwaysmeticulous/debug-workspace@2.326.0
  - @alwaysmeticulous/record@2.326.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.326.0
  - @alwaysmeticulous/sentry@2.326.0
  - @alwaysmeticulous/tunnels-client@2.326.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1
  - @alwaysmeticulous/session-filters@2.326.0

## 2.325.0

### Minor Changes

- [#11992](https://github.com/alwaysmeticulous/meticulous/pull/11992) [`9944e6b`](https://github.com/alwaysmeticulous/meticulous/commit/9944e6b493fbc23f6b8ce1158e97696fc215e669) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Agents can now reject a screenshot diff on a custom-trigger test run — one with no pull request, e.g. a CLI or agent `trigger-test-run` call — not just a pull-request run. The rejection is recorded against the test run's own ledger instead of a pull request's, with the same idempotency and comment-supersession behavior. `ignore-diff` already worked on such runs, since it only ever writes a comment.

### Patch Changes

- [#12028](https://github.com/alwaysmeticulous/meticulous/pull/12028) [`575bd1b`](https://github.com/alwaysmeticulous/meticulous/commit/575bd1be1294293df9890cfcf958697b5c819018) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous agent reject-diff` and `ignore-diff` now output the ID of the review comment they
  wrote, matching `create-diff-comment` — the caller can reply to the thread it just started
  instead of having to look the comment up again.

  Repeating a verdict the diff already carries still appends no second decision, but now records
  its own explanation rather than discarding it, since the reason and coordinates it was called
  with may be new.

- [#11994](https://github.com/alwaysmeticulous/meticulous/pull/11994) [`239d613`](https://github.com/alwaysmeticulous/meticulous/commit/239d6130d17fe80737e8573268eaf24883d29807) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Stop a run over an explicit set of sessions from standing in for its commit:
  - A run triggered with `--sessionIds` replays exactly those sessions, so it describes them rather than its commit. Being the newest run for that commit, it won every by-commit lookup — most damagingly in `agent js-coverage`, where a handful of sessions' coverage was reported as the commit's, and where pairing it with `--headPlusTestRunIds` unioned the run with itself and returned one run's coverage as a combined total. Such runs are now skipped whenever a commit is resolved to a run (`js-coverage`, `test-run-diffs`, `test-run-for-commit`, the MCP `get_test_run_for_commit`, …); pass the id `trigger-test-run` returns as `--testRunId` to work with one.
  - Naming the run being queried among the runs to union in (`--headPlusTestRunIds` / `--testRunIds` / `unionTestRunIds`) is now rejected rather than silently dropped: a run unioned with itself is just that run, so the response would answer a combine with a single run's coverage. Repeated ids are still collapsed silently.

- Updated dependencies [[`9944e6b`](https://github.com/alwaysmeticulous/meticulous/commit/9944e6b493fbc23f6b8ce1158e97696fc215e669), [`575bd1b`](https://github.com/alwaysmeticulous/meticulous/commit/575bd1be1294293df9890cfcf958697b5c819018), [`3837dd1`](https://github.com/alwaysmeticulous/meticulous/commit/3837dd1645cbf2c47c6fcc0cf11d907204ca9b72), [`8e26cb9`](https://github.com/alwaysmeticulous/meticulous/commit/8e26cb9de09cdd8c90db9b1c187c87fd3becf913), [`d4be3d8`](https://github.com/alwaysmeticulous/meticulous/commit/d4be3d8db101166488602da08a7f425ef3f07a1e)]:
  - @alwaysmeticulous/client@2.325.0
  - @alwaysmeticulous/sdk-bundles-api@2.325.0
  - @alwaysmeticulous/downloading-helpers@2.325.0
  - @alwaysmeticulous/remote-replay-launcher@2.325.0
  - @alwaysmeticulous/debug-workspace@2.325.0
  - @alwaysmeticulous/common@2.324.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.325.0

## 2.324.0

### Minor Changes

- [#11766](https://github.com/alwaysmeticulous/meticulous/pull/11766) [`c93b469`](https://github.com/alwaysmeticulous/meticulous/commit/c93b4698a4d77668910f140e9e69b3e53c601dbf) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Let agents reject a screenshot diff through the client, agent CLI, and MCP server. A rejection is a real rejection: it goes into the same review ledger a human rejection goes into, blocks the pull request identically, and replaces any earlier decision on the diff. It requires a review comment at approximate image coordinates explaining why, and the test run must belong to a pull request.

  `ignore-diff` records an agent's view that a diff is expected variation as a comment only — it deliberately decides nothing, since a non-blocking `ignored` would let any holder of a project write token green their own pull request. The diff stays unreviewed and the check stays pending until a human decides.

  Agents can also start and reply to comment threads independently of a decision, and `diff-comments` gains an `isAgentAuthored` attribute — the only thing distinguishing an agent's comment from a human's when there is no author name.

- [#11880](https://github.com/alwaysmeticulous/meticulous/pull/11880) [`73ee2cd`](https://github.com/alwaysmeticulous/meticulous/commit/73ee2cd3f19e577f1f054de45c838b3780ea1998) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - The diffs-summary endpoint (`getTestRunDiffsSummary` / CLI `test-run-diffs` / MCP `get_test_run_diffs`) no longer supports `retrigger` — `DiffsSummaryOptions.retrigger` is removed. `DiffsSummaryFailureReason` gains `test-run-not-ready` / `test-run-unavailable` / `computation-error` in place of the old generic `FAILED`, so a `failed` response's `reason` says why rather than just how the underlying workflow ended. A `failed` response never has a computation still running behind it, so stop polling on one; `test-run-not-ready` (the test run hadn't finished in time) is the one reason worth asking again about later.

- [#11906](https://github.com/alwaysmeticulous/meticulous/pull/11906) [`4002026`](https://github.com/alwaysmeticulous/meticulous/commit/4002026f54633115bdee622980790c66f7e2f57d) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add an optional session duration (in seconds) to the agent sessions listing via `--includeDurationSeconds`. Omitted (empty in TSV) for sessions where a duration couldn't be computed, e.g. recorded before this was tracked.

- [#11891](https://github.com/alwaysmeticulous/meticulous/pull/11891) [`f51f89a`](https://github.com/alwaysmeticulous/meticulous/commit/f51f89ad7775dbee23e9d33cb26e5f0500e5c1ba) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add optional user-event and URL-visit counts to the agent sessions listing.

- [#11970](https://github.com/alwaysmeticulous/meticulous/pull/11970) [`f907b09`](https://github.com/alwaysmeticulous/meticulous/commit/f907b0921c2d11f9d11205b8dca160e163d2e99b) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Report `agent test-run-diffs` results as "16 screenshot diffs", with singulars/plurals inferred, and name the pre-selection total ("Including 5 representative screenshot diffs out of 42 total") whenever representative selection dropped diffs. The diffs summary response carries the new `numMatchingDiffs` count that total comes from.

### Patch Changes

- [#11905](https://github.com/alwaysmeticulous/meticulous/pull/11905) [`71dae8b`](https://github.com/alwaysmeticulous/meticulous/commit/71dae8b638e96c9c8f0c642f79df2c89ceb4b4ea) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Review follow-ups for the agent project-selection commands:
  - `auth get-project`/`get_project` and the empty-result hints now distinguish an auto-picked project (`source: "auto-picked"`, when nothing is stored but it's your only accessible project) from a stored default (`source: "user-default"`).
  - `auth whoami`/`whoami` now reports `authenticatedVia: "test-run-token"` for a test-run API token, distinct from `"project-api-token"`.
  - `agent js-coverage --latestForProject` and `get_project_js_coverage` now get the same "searched project" guidance on an empty result as `agent sessions`/`get_sessions` and `agent test-run-for-commit`/`get_test_run_for_commit`; the latter's empty-result guidance now also names the project on a filtered, still-empty `agent sessions`/`get_sessions` call only when no filter argument was given.
  - Fixed the CLI project-selection hint occasionally giving the opposite advice (naming the wrong credential kind) on a transient lookup failure, by resolving the selection through a single request instead of two.
  - An empty or whitespace-only `--project`/`project` argument is now treated as absent (matching the backend), instead of suppressing the empty-result hint.
  - A `404` from a route this CLI expects but an older backend doesn't have yet is no longer misreported as "project not found".

- [#11890](https://github.com/alwaysmeticulous/meticulous/pull/11890) [`daf7259`](https://github.com/alwaysmeticulous/meticulous/commit/daf72590468aee89a73dea858d003efe41385b75) Thanks [@claude](https://github.com/apps/claude)! - Bump the pinned `puppeteer-core` version from `24.14.0` to `24.42.0`, so the published packages install Chrome for Testing `147.0.7727.57` instead of `138.0.7204.157`. This matches the Chrome version already used by Meticulous's cloud replay infrastructure, keeping local recording/replay/debugging behavior consistent with cloud test runs.

- [#11905](https://github.com/alwaysmeticulous/meticulous/pull/11905) [`71dae8b`](https://github.com/alwaysmeticulous/meticulous/commit/71dae8b638e96c9c8f0c642f79df2c89ceb4b4ea) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Project-scoped commands that come back empty (`agent test-run-for-commit`, `agent sessions`, and every command that resolves a test run from a commit) now name the project they searched and how to change it, since an unexpectedly empty result is usually the wrong project rather than missing data.

  `auth get-project` and `auth set-project` gained `--json`, and `auth whoami --json` now reports the token's project under `selectedProject` (the key its OAuth output already used, and the one the matching MCP tool uses) — `pinnedProject` remains as a deprecated alias. The four `auth` commands now resolve through `agent/whoami`, `agent/projects` and `agent/project` rather than the `oauth/*` endpoints the CLI also uses internally, so each command is one request; their output is unchanged.

- [#11877](https://github.com/alwaysmeticulous/meticulous/pull/11877) [`b1f6156`](https://github.com/alwaysmeticulous/meticulous/commit/b1f61565c15626c704e6892cab658c4059785297) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add agent CLI and client support for retrieving builtin and custom non-visual check reports.

- Updated dependencies [[`71dae8b`](https://github.com/alwaysmeticulous/meticulous/commit/71dae8b638e96c9c8f0c642f79df2c89ceb4b4ea), [`c93b469`](https://github.com/alwaysmeticulous/meticulous/commit/c93b4698a4d77668910f140e9e69b3e53c601dbf), [`b89a9e8`](https://github.com/alwaysmeticulous/meticulous/commit/b89a9e82013b34552b044443b80e65c297f8c487), [`2f1c1cc`](https://github.com/alwaysmeticulous/meticulous/commit/2f1c1cc6dce21dd4ac39b58936ed0993e944e1f5), [`daf7259`](https://github.com/alwaysmeticulous/meticulous/commit/daf72590468aee89a73dea858d003efe41385b75), [`e9d9a7a`](https://github.com/alwaysmeticulous/meticulous/commit/e9d9a7a74abac6468e18ec347684f421ddfcab12), [`73ee2cd`](https://github.com/alwaysmeticulous/meticulous/commit/73ee2cd3f19e577f1f054de45c838b3780ea1998), [`38e5c1a`](https://github.com/alwaysmeticulous/meticulous/commit/38e5c1a36ee1c47d0adad1c92a5f7c2dd08a26d6), [`297a0f5`](https://github.com/alwaysmeticulous/meticulous/commit/297a0f57c2acbb26e48c8f346b463f240212941f), [`3d94e23`](https://github.com/alwaysmeticulous/meticulous/commit/3d94e23e750a448db9e3270db62737e8f4af9a3e), [`b1f6156`](https://github.com/alwaysmeticulous/meticulous/commit/b1f61565c15626c704e6892cab658c4059785297), [`71dae8b`](https://github.com/alwaysmeticulous/meticulous/commit/71dae8b638e96c9c8f0c642f79df2c89ceb4b4ea), [`4002026`](https://github.com/alwaysmeticulous/meticulous/commit/4002026f54633115bdee622980790c66f7e2f57d), [`4d402a0`](https://github.com/alwaysmeticulous/meticulous/commit/4d402a0dba16ed5d9cbc1df300e2d498cd974a1b), [`f51f89a`](https://github.com/alwaysmeticulous/meticulous/commit/f51f89ad7775dbee23e9d33cb26e5f0500e5c1ba), [`38e5c1a`](https://github.com/alwaysmeticulous/meticulous/commit/38e5c1a36ee1c47d0adad1c92a5f7c2dd08a26d6), [`f907b09`](https://github.com/alwaysmeticulous/meticulous/commit/f907b0921c2d11f9d11205b8dca160e163d2e99b), [`b1f6156`](https://github.com/alwaysmeticulous/meticulous/commit/b1f61565c15626c704e6892cab658c4059785297)]:
  - @alwaysmeticulous/client@2.324.0
  - @alwaysmeticulous/common@2.324.0
  - @alwaysmeticulous/record@2.324.0
  - @alwaysmeticulous/sdk-bundles-api@2.324.0
  - @alwaysmeticulous/api@2.324.0
  - @alwaysmeticulous/session-filters@2.324.0
  - @alwaysmeticulous/debug-workspace@2.324.0
  - @alwaysmeticulous/downloading-helpers@2.324.0
  - @alwaysmeticulous/remote-replay-launcher@2.324.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.324.0
  - @alwaysmeticulous/sentry@2.324.0
  - @alwaysmeticulous/tunnels-client@2.324.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1

## 2.323.0

### Minor Changes

- [#11715](https://github.com/alwaysmeticulous/meticulous/pull/11715) [`fed0068`](https://github.com/alwaysmeticulous/meticulous/commit/fed00687ed753102ecaad6e5f5aabbf089e5e9f1) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Return all diffs by default when there are at most five, apply representative selection above that threshold (falling back to every matching diff for `--onlyUnreviewed` if the representative subset has already been fully reviewed), expose response-level `selectionApplied` metadata, and remove `isSelected` from current full-diff results. `--onlyRejected`/`--onlyWithComments` are unaffected by the cap and always return every matching diff.

### Patch Changes

- [#11689](https://github.com/alwaysmeticulous/meticulous/pull/11689) [`2c15475`](https://github.com/alwaysmeticulous/meticulous/commit/2c15475d9661cd496699f07901fd487800b717d1) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `onlyWithComments` to `agent test-run-diffs`, the client API, and the hosted MCP tool, and report `numWithOpenComments` in the `--counts` totals.

  Multiple `only*` row filters now combine as a union: a difference is returned if it matches any enabled filter, so combining them widens the result rather than narrowing it. Requesting `onlyUnreviewed` together with `onlyRejected` previously failed with a `400` / `CliUserError`; that error is gone and the pair now returns both sets, so a caller that was relying on it to catch a mis-set flag pair gets a larger result instead.

- [#11816](https://github.com/alwaysmeticulous/meticulous/pull/11816) [`f72e7ba`](https://github.com/alwaysmeticulous/meticulous/commit/f72e7ba907ead8e3e5fd6883e23f9642abeea866) Thanks [@dennysem](https://github.com/dennysem)! - `meticulous record backend -- <dev command>` no longer aborts the dev command when the recorder cannot start. Failures resolving the recording token, fetching the sidecar bundle or bringing the sidecar up are now reported as warnings and the dev command runs unrecorded. Sidecar-only mode (no `--` dev command) still fails fast.

- [#11634](https://github.com/alwaysmeticulous/meticulous/pull/11634) [`707f914`](https://github.com/alwaysmeticulous/meticulous/commit/707f914745a7857551d8759970ed10872d38bdd1) Thanks [@OCzarnecki](https://github.com/OCzarnecki)! - `ci run-with-uploaded-asset-chunks` now emits duplicate-path overlap warnings as a single stderr write, then prints the "Test run created" and "Verify assembled build assets" URLs on stderr afterward. This keeps those URLs as a clean trailing block when CI tools (e.g. Gradle) asynchronously merge stdout and stderr.

- [#11657](https://github.com/alwaysmeticulous/meticulous/pull/11657) [`1541c28`](https://github.com/alwaysmeticulous/meticulous/commit/1541c283cefc5015a0b210b2026547623edf843d) Thanks [@linpengzhang](https://github.com/linpengzhang)! - When no base test run is found, CLI base-fallback logs now say the test run is created without a base and that no sessions will be executed (instead of implying the run still proceeds).

- [#11653](https://github.com/alwaysmeticulous/meticulous/pull/11653) [`3abdf06`](https://github.com/alwaysmeticulous/meticulous/commit/3abdf06b85ef1b9d054b54ab500c6462a4556c3c) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add a terminal `Skipped` test run status for runs that deliberately do not execute (e.g. when no base test run is available). The client sends a `clientVersion` on `getTestRun` so the backend can return `Skipped` to new clients and downgrade it to `Aborted` for pinned older CLIs.

- Updated dependencies [[`583b59c`](https://github.com/alwaysmeticulous/meticulous/commit/583b59c9d32fa3c21575765f8475a00f315d7b1d), [`a579631`](https://github.com/alwaysmeticulous/meticulous/commit/a579631e702203e78c81435b43162efec60893cf), [`15c3c0a`](https://github.com/alwaysmeticulous/meticulous/commit/15c3c0a1d173992db7963bf7f6bfc00831d26157), [`4c2c367`](https://github.com/alwaysmeticulous/meticulous/commit/4c2c367837bd717fcaa471730b3ac8c9224766d8), [`0ef2f27`](https://github.com/alwaysmeticulous/meticulous/commit/0ef2f27855381b29551b3f7b90ac92b6ed03e92d), [`672e710`](https://github.com/alwaysmeticulous/meticulous/commit/672e710e504b843d84ea0dae85612390b2b0ad26), [`fed0068`](https://github.com/alwaysmeticulous/meticulous/commit/fed00687ed753102ecaad6e5f5aabbf089e5e9f1), [`81aebb4`](https://github.com/alwaysmeticulous/meticulous/commit/81aebb44218d2a2a3a6d0240cd9ff5e66edbbc71), [`54741e1`](https://github.com/alwaysmeticulous/meticulous/commit/54741e1ab73a0e2ffa40e59eb7a0f8340b309095), [`2c15475`](https://github.com/alwaysmeticulous/meticulous/commit/2c15475d9661cd496699f07901fd487800b717d1), [`8346ef7`](https://github.com/alwaysmeticulous/meticulous/commit/8346ef7ff80d1e24f1ce692a61789083a0cb187e), [`1541c28`](https://github.com/alwaysmeticulous/meticulous/commit/1541c283cefc5015a0b210b2026547623edf843d), [`3abdf06`](https://github.com/alwaysmeticulous/meticulous/commit/3abdf06b85ef1b9d054b54ab500c6462a4556c3c)]:
  - @alwaysmeticulous/client@2.323.0
  - @alwaysmeticulous/remote-replay-launcher@2.323.0
  - @alwaysmeticulous/common@2.323.0
  - @alwaysmeticulous/api@2.323.0
  - @alwaysmeticulous/debug-workspace@2.323.0
  - @alwaysmeticulous/downloading-helpers@2.323.0
  - @alwaysmeticulous/record@2.323.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.323.0
  - @alwaysmeticulous/sentry@2.323.0
  - @alwaysmeticulous/tunnels-client@2.323.0
  - @alwaysmeticulous/sdk-bundles-api@2.323.0
  - @alwaysmeticulous/session-filters@2.323.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1

## 2.322.0

### Minor Changes

- [#11624](https://github.com/alwaysmeticulous/meticulous/pull/11624) [`57c6f62`](https://github.com/alwaysmeticulous/meticulous/commit/57c6f6231fee758b3598d7e961d6422dbfb22b56) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Support companion assets when uploading a Docker container. Previously `--companionAssetsFolder`/`--companionAssetsZip`/`--companionAssetsRegex` only worked with `ci run-with-tunnel`; `ci upload-container` now accepts the same flags, plus a new `--companionAssetsPathInImage` to serve a bundle straight out of a path inside the uploaded image itself, with no local copy needed.

- [#11624](https://github.com/alwaysmeticulous/meticulous/pull/11624) [`57c6f62`](https://github.com/alwaysmeticulous/meticulous/commit/57c6f6231fee758b3598d7e961d6422dbfb22b56) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Export `labelCommitCore` (and its `LabelCommitOptions`/`LabelCommitResult` types) so commits can be labelled programmatically from custom scripts, without going through the `ci label-commit` CLI command.

### Patch Changes

- Updated dependencies [[`57c6f62`](https://github.com/alwaysmeticulous/meticulous/commit/57c6f6231fee758b3598d7e961d6422dbfb22b56)]:
  - @alwaysmeticulous/client@2.322.0
  - @alwaysmeticulous/remote-replay-launcher@2.322.0
  - @alwaysmeticulous/debug-workspace@2.322.0
  - @alwaysmeticulous/downloading-helpers@2.322.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.322.0

## 2.321.0

### Minor Changes

- [#11571](https://github.com/alwaysmeticulous/meticulous/pull/11571) [`064702f`](https://github.com/alwaysmeticulous/meticulous/commit/064702f02963eff44863ea6676c015e60e5276c1) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add open review-comment counts to test-run diffs and add diff-comments CLI/MCP retrieval with nested replies, with resolved comments available on request. Share exact JSON serialization between CLI and MCP outputs.

- [#11574](https://github.com/alwaysmeticulous/meticulous/pull/11574) [`b5b2c6b`](https://github.com/alwaysmeticulous/meticulous/commit/b5b2c6ba1b85d3e5c8090802b9c947bcb98a5734) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Simplify `agent test-run-diffs` output by removing redundant `index` and `outcome` fields and making `mismatchFraction` opt-in via `--includeMismatchFraction`. This also changes `getTestRunDiffsSummary`'s return type in `@alwaysmeticulous/client`: `DiffsSummaryResponse.data` is now `DiffsSummaryDiff[]` (a flat `{ replayDiffId, screenshotName, ... }` list) instead of the nested `DiffsSummaryReplayDiff[]` (one entry per replay diff, each with a `screenshots` array) — a compile break for any direct caller of `getTestRunDiffsSummary`.

- [#11570](https://github.com/alwaysmeticulous/meticulous/pull/11570) [`3096d56`](https://github.com/alwaysmeticulous/meticulous/commit/3096d56bbb7341fd2af918050bf59496b9a57e28) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add an `--onlyRejected` filter to `agent test-run-diffs` and the corresponding `onlyRejected` option to the client API. The hosted `get_test_run_diffs` MCP tool now exposes the same filter.

### Patch Changes

- Updated dependencies [[`3529e08`](https://github.com/alwaysmeticulous/meticulous/commit/3529e081dc13602a463e3d47c64b674316777722), [`064702f`](https://github.com/alwaysmeticulous/meticulous/commit/064702f02963eff44863ea6676c015e60e5276c1), [`5bfa22f`](https://github.com/alwaysmeticulous/meticulous/commit/5bfa22f2ffb76e357ef9bed77f30ef29538a3b58), [`b5b2c6b`](https://github.com/alwaysmeticulous/meticulous/commit/b5b2c6ba1b85d3e5c8090802b9c947bcb98a5734), [`3096d56`](https://github.com/alwaysmeticulous/meticulous/commit/3096d56bbb7341fd2af918050bf59496b9a57e28)]:
  - @alwaysmeticulous/api@2.321.0
  - @alwaysmeticulous/common@2.321.0
  - @alwaysmeticulous/client@2.321.0
  - @alwaysmeticulous/sdk-bundles-api@2.321.0
  - @alwaysmeticulous/downloading-helpers@2.321.0
  - @alwaysmeticulous/record@2.321.0
  - @alwaysmeticulous/remote-replay-launcher@2.321.0
  - @alwaysmeticulous/session-filters@2.321.0
  - @alwaysmeticulous/debug-workspace@2.321.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.321.0
  - @alwaysmeticulous/sentry@2.321.0
  - @alwaysmeticulous/tunnels-client@2.321.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1

## 2.320.0

### Patch Changes

- Updated dependencies [[`70bac9c`](https://github.com/alwaysmeticulous/meticulous/commit/70bac9c3859ae034b3acccc059323cdc313b1873)]:
  - @alwaysmeticulous/client@2.320.0
  - @alwaysmeticulous/debug-workspace@2.320.0
  - @alwaysmeticulous/downloading-helpers@2.320.0
  - @alwaysmeticulous/remote-replay-launcher@2.320.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.320.0

## 2.319.0

### Patch Changes

- Updated dependencies [[`539f672`](https://github.com/alwaysmeticulous/meticulous/commit/539f672e598db9270ac5014dc43632a08b827fa5), [`ffd6711`](https://github.com/alwaysmeticulous/meticulous/commit/ffd6711945c015a2e357483cfe19f5cd1ff6af9b), [`46fce61`](https://github.com/alwaysmeticulous/meticulous/commit/46fce6165d356e006bd432c16c194034cce4b7c9), [`4bc27fe`](https://github.com/alwaysmeticulous/meticulous/commit/4bc27fed7e2e3b837cb10738dd9e4df5754e3a2b)]:
  - @alwaysmeticulous/client@2.319.0
  - @alwaysmeticulous/sdk-bundles-api@2.319.0
  - @alwaysmeticulous/api@2.319.0
  - @alwaysmeticulous/debug-workspace@2.319.0
  - @alwaysmeticulous/downloading-helpers@2.319.0
  - @alwaysmeticulous/remote-replay-launcher@2.319.0
  - @alwaysmeticulous/common@2.310.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.319.0
  - @alwaysmeticulous/record@2.319.0
  - @alwaysmeticulous/session-filters@2.319.0

## 2.318.0

### Minor Changes

- [#11553](https://github.com/alwaysmeticulous/meticulous/pull/11553) [`d9267a0`](https://github.com/alwaysmeticulous/meticulous/commit/d9267a01c67a677f21f1d7e3dcdf4936633d6616) Thanks [@claude](https://github.com/apps/claude)! - Add `meticulous ci label-commit` command (and `labelCommit` client API) for attaching labels to commits. The only supported label for now is `not-relevant`, which marks a commit as not affecting the app under test so base test run resolution can skip over it when looking for a test run to compare against.

### Patch Changes

- Updated dependencies [[`8e70c70`](https://github.com/alwaysmeticulous/meticulous/commit/8e70c70c295cf5f34374a19b218b0711dd2ad260), [`d9267a0`](https://github.com/alwaysmeticulous/meticulous/commit/d9267a01c67a677f21f1d7e3dcdf4936633d6616), [`4683ec6`](https://github.com/alwaysmeticulous/meticulous/commit/4683ec6e7d3899395bf5a75e4f742096b212485f)]:
  - @alwaysmeticulous/client@2.318.0
  - @alwaysmeticulous/downloading-helpers@2.318.0
  - @alwaysmeticulous/debug-workspace@2.318.0
  - @alwaysmeticulous/remote-replay-launcher@2.318.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.318.0

## 2.317.0

### Minor Changes

- [#11536](https://github.com/alwaysmeticulous/meticulous/pull/11536) [`d9529f2`](https://github.com/alwaysmeticulous/meticulous/commit/d9529f22ff910760c52117668cf27c653a7abe73) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Add a `--containerEnv name=value` flag to `meticulous simulate` for injecting extra environment variables into the app container when replaying against an `uploaded-container://` app URL. These are appended after the env vars registered with the container upload and the backend replay env vars, so they override both.

## 2.316.1

### Patch Changes

- Updated dependencies [[`4fa92e5`](https://github.com/alwaysmeticulous/meticulous/commit/4fa92e5017b750814239ecf2d10443b9dfd560ba), [`ee12bbe`](https://github.com/alwaysmeticulous/meticulous/commit/ee12bbea3fa268e30ac6bf6d335fbef694ee3287)]:
  - @alwaysmeticulous/client@2.316.1
  - @alwaysmeticulous/debug-workspace@2.316.1
  - @alwaysmeticulous/downloading-helpers@2.316.1
  - @alwaysmeticulous/remote-replay-launcher@2.316.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.316.1

## 2.316.0

### Minor Changes

- [#11448](https://github.com/alwaysmeticulous/meticulous/pull/11448) [`061d6fb`](https://github.com/alwaysmeticulous/meticulous/commit/061d6fb0038caa690245acbbbe66248fe9386bef) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Allow container-based agentic PR tests to use recorded-session network mocks.

### Patch Changes

- [#11479](https://github.com/alwaysmeticulous/meticulous/pull/11479) [`10f5702`](https://github.com/alwaysmeticulous/meticulous/commit/10f5702462ab33e1050fa064eee4f383ec06ac84) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous agent js-coverage --testRunId` now returns coverage for base test runs (status `Partial`) instead of rejecting them. A base run executes its sessions on demand so it never reaches a verdict, but it does record coverage as those sessions replay — the backend has always served it, so the CLI was refusing data the equivalent MCP tool returned. The command notes on stderr that the coverage reflects the sessions replayed so far and grows over time. `agent test-run-diffs` still rejects base runs, now saying plainly that such a run has no changes/diffs.

  Two further base-run cases now get an explanation rather than a bare failure: `--prDiffOnly` is rejected up front (a base run has no PR, so its PR-scoped coverage is empty by construction), and a base run whose sessions have not been replayed yet reports that instead of surfacing the backend's "coverage artifact not found" as an unexpected error.

  The `--project` option on `agent js-coverage` and `agent test-run-diffs` now documents that it cannot be combined with `--testRunId`/`--testRunIds` — already enforced, but previously undocumented.

- [#11500](https://github.com/alwaysmeticulous/meticulous/pull/11500) [`6ba0dd6`](https://github.com/alwaysmeticulous/meticulous/commit/6ba0dd62bc7cba90c344e80b6167a2c1c3ee9e56) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `@alwaysmeticulous/client` gains `declareClientAppInfo(appInfo)`, which labels the `User-Agent` of every client the process subsequently creates — including clients built deep inside dependencies, which is why it goes through the environment rather than the `appInfo` option. An identity already present in the environment wins, so an outer consumer that labelled the process (e.g. a GitHub Action that then invokes the CLI) keeps its attribution.

  The CLI now calls it at the start of `main`, so requests made by a CLI command are labelled `cli`. This makes CLI traffic distinguishable from direct use of the client as a library: a process that declares nothing sends the bare client `User-Agent`, which is therefore the signature of code that imported the package and called it directly. Nothing changes for consumers that already set `appInfo` or `METICULOUS_CLIENT_USER_AGENT_SUFFIX`.

- [#11449](https://github.com/alwaysmeticulous/meticulous/pull/11449) [`777bfaf`](https://github.com/alwaysmeticulous/meticulous/commit/777bfaf0c3c169a367b3bba7244973023a2908f3) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `meticulous crawl` now resolves auth the same way as other commands (explicit `--apiToken` → OAuth login → `METICULOUS_API_TOKEN` → legacy config file), so it honors `meticulous auth set-project` and prompts for a browser login when no credentials are stored, instead of silently recording into whatever project a legacy config-file token points at. Also fixes `--maxNumSessions` closing the browser before the manual-login prompt: the cap is now only enforced once crawling actually starts, and sessions recorded while logging in no longer count towards it.

- Updated dependencies [[`b20dc05`](https://github.com/alwaysmeticulous/meticulous/commit/b20dc05866f60875b8589e4e8ac7837c07da542c), [`80151d6`](https://github.com/alwaysmeticulous/meticulous/commit/80151d63704a7acae0c157d112cb39825c1ce287), [`6ba0dd6`](https://github.com/alwaysmeticulous/meticulous/commit/6ba0dd62bc7cba90c344e80b6167a2c1c3ee9e56), [`777bfaf`](https://github.com/alwaysmeticulous/meticulous/commit/777bfaf0c3c169a367b3bba7244973023a2908f3), [`061d6fb`](https://github.com/alwaysmeticulous/meticulous/commit/061d6fb0038caa690245acbbbe66248fe9386bef)]:
  - @alwaysmeticulous/client@2.316.0
  - @alwaysmeticulous/sdk-bundles-api@2.316.0
  - @alwaysmeticulous/remote-replay-launcher@2.316.0
  - @alwaysmeticulous/debug-workspace@2.316.0
  - @alwaysmeticulous/downloading-helpers@2.316.0
  - @alwaysmeticulous/common@2.310.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.316.0

## 2.315.0

### Minor Changes

- [#11388](https://github.com/alwaysmeticulous/meticulous/pull/11388) [`5931dfd`](https://github.com/alwaysmeticulous/meticulous/commit/5931dfd6fd798e1a45cf5f507005e71e9018396f) Thanks [@claude](https://github.com/apps/claude)! - Add a customer-facing `meticulous crawl` command. It crawls your app from a given start URL in a local headed browser — pausing first so you can manually log in — records the visited pages as sessions, and then creates a test run from them. Auth uses your project API token; the sessions and test run are always scoped to that project.

- [#11317](https://github.com/alwaysmeticulous/meticulous/pull/11317) [`f92d563`](https://github.com/alwaysmeticulous/meticulous/commit/f92d5637fbaf6ca1941394185db539f80c9d2aaf) Thanks [@alexivanov](https://github.com/alexivanov)! - Add backend session recording for Cloudflare Workers (workerd) apps during local development. The new `@alwaysmeticulous/backend-recorder-workerd` package provides a `withMeticulous` handler wrapper that captures inbound requests and outgoing `fetch` calls, and the new `meticulous record backend` CLI command starts the Meticulous recorder sidecar and wraps your dev command (e.g. `meticulous record backend -- npx wrangler dev`).

### Patch Changes

- Updated dependencies [[`62f456b`](https://github.com/alwaysmeticulous/meticulous/commit/62f456b0587d1fbed430e532b25bfabd7e2a4c93), [`e021d1c`](https://github.com/alwaysmeticulous/meticulous/commit/e021d1c4d587c629f1d67a5deb85bb6243608505), [`95053ea`](https://github.com/alwaysmeticulous/meticulous/commit/95053ea5c096a25076452e32ac9e8b07f8ce3fe7), [`5931dfd`](https://github.com/alwaysmeticulous/meticulous/commit/5931dfd6fd798e1a45cf5f507005e71e9018396f), [`f3c5e3b`](https://github.com/alwaysmeticulous/meticulous/commit/f3c5e3b77edd8cd1cf9de3c1e28c308a86247a45)]:
  - @alwaysmeticulous/client@2.315.0
  - @alwaysmeticulous/sdk-bundles-api@2.315.0
  - @alwaysmeticulous/debug-workspace@2.315.0
  - @alwaysmeticulous/downloading-helpers@2.315.0
  - @alwaysmeticulous/remote-replay-launcher@2.315.0
  - @alwaysmeticulous/common@2.310.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.315.0

## 2.314.0

### Minor Changes

- [#11328](https://github.com/alwaysmeticulous/meticulous/pull/11328) [`21b5979`](https://github.com/alwaysmeticulous/meticulous/commit/21b59793a2e0819f70062b544879abae43b023c9) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Add `meticulous agent submit-feedback` (and the `submitAgentFeedback` client function) so AI coding agents can submit free-form feedback about Meticulous — whether it helped catch or debug a problem, what was confusing, and what information would have made their task easier — optionally tagged with an outcome, test run, skill, and agent name/model.

### Patch Changes

- Updated dependencies [[`21b5979`](https://github.com/alwaysmeticulous/meticulous/commit/21b59793a2e0819f70062b544879abae43b023c9)]:
  - @alwaysmeticulous/client@2.314.0
  - @alwaysmeticulous/debug-workspace@2.314.0
  - @alwaysmeticulous/downloading-helpers@2.314.0
  - @alwaysmeticulous/remote-replay-launcher@2.314.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.314.0

## 2.313.1

### Patch Changes

- [#11314](https://github.com/alwaysmeticulous/meticulous/pull/11314) [`47f4c67`](https://github.com/alwaysmeticulous/meticulous/commit/47f4c6784db1ef66a2a11a8806549909d38c227d) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Allow the CLI and client to proceed without an API token, omitting the Authorization header so environments that inject auth can work. On 401/403 responses when no token was sent, surface guidance that authentication is probably missing.

- Updated dependencies [[`47f4c67`](https://github.com/alwaysmeticulous/meticulous/commit/47f4c6784db1ef66a2a11a8806549909d38c227d)]:
  - @alwaysmeticulous/client@2.313.1
  - @alwaysmeticulous/remote-replay-launcher@2.313.1
  - @alwaysmeticulous/tunnels-client@2.313.1
  - @alwaysmeticulous/debug-workspace@2.313.1
  - @alwaysmeticulous/downloading-helpers@2.313.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.313.1

## 2.313.0

### Minor Changes

- [#11208](https://github.com/alwaysmeticulous/meticulous/pull/11208) [`3eaa104`](https://github.com/alwaysmeticulous/meticulous/commit/3eaa10473902958c66bc903bb98c3ad35bd10f6b) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add an uploaded-assets mode to agentic PR-time testing. The new `meticulous ci agent-test` command accepts exactly one of `--localImageTag`, `--assetsDir`, or `--assetsUploadId`, plus an optional `--backendUrl` pointing at a customer staging backend (credentials are read from `METICULOUS_STAGING_USERNAME` / `METICULOUS_STAGING_PASSWORD`, proxied path prefixes from `--backendProxyPaths`, default `/api`). With assets targets the agent worker serves the uploaded frontend itself and either reverse-proxies API calls to the staging backend or stubs them from recorded sessions when no backend is given. The client gains the `AgenticAppTarget` discriminated union (`container` / `assets`) and `AgenticAssetsBackend` types, and `remote-replay-launcher`'s `generateSessions` can now upload an assets directory (or reuse an existing upload) instead of a container image.

### Patch Changes

- Updated dependencies [[`b72db94`](https://github.com/alwaysmeticulous/meticulous/commit/b72db94c764ca46ee0bd2d71fe5b4c2e9a0ef05f), [`3eaa104`](https://github.com/alwaysmeticulous/meticulous/commit/3eaa10473902958c66bc903bb98c3ad35bd10f6b), [`474ad7e`](https://github.com/alwaysmeticulous/meticulous/commit/474ad7eaa1d2a4c072305af9e6ae8b419dd19046), [`021af14`](https://github.com/alwaysmeticulous/meticulous/commit/021af14acacf4e34df568ac1058bc61b21611a7c), [`474ad7e`](https://github.com/alwaysmeticulous/meticulous/commit/474ad7eaa1d2a4c072305af9e6ae8b419dd19046)]:
  - @alwaysmeticulous/client@2.313.0
  - @alwaysmeticulous/remote-replay-launcher@2.313.0
  - @alwaysmeticulous/downloading-helpers@2.313.0
  - @alwaysmeticulous/debug-workspace@2.313.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.313.0

## 2.312.0

### Minor Changes

- [#11137](https://github.com/alwaysmeticulous/meticulous/pull/11137) [`a45a77f`](https://github.com/alwaysmeticulous/meticulous/commit/a45a77f8157baa074cea216cdb9c620066750187) Thanks [@OCzarnecki](https://github.com/OCzarnecki)! - Add `--latestForProject` to `meticulous agent js-coverage`. It resolves the project's preferred latest successful test run—the same run used by the webapp's project coverage view—and returns that run's whole-run coverage with the existing coverage columns and filters. `--project` optionally overrides an OAuth user's configured default project; project API tokens derive the project from the token. The client exposes the same operation as `getProjectJsCoverage`.

### Patch Changes

- Updated dependencies [[`d1ba630`](https://github.com/alwaysmeticulous/meticulous/commit/d1ba63009cdcb1227f9bdfe03af27a87ca7f819b), [`a45a77f`](https://github.com/alwaysmeticulous/meticulous/commit/a45a77f8157baa074cea216cdb9c620066750187), [`2b3c422`](https://github.com/alwaysmeticulous/meticulous/commit/2b3c422c47804ec7adfa79b4375c6bda7887c73c)]:
  - @alwaysmeticulous/client@2.312.0
  - @alwaysmeticulous/api@2.312.0
  - @alwaysmeticulous/debug-workspace@2.312.0
  - @alwaysmeticulous/downloading-helpers@2.312.0
  - @alwaysmeticulous/remote-replay-launcher@2.312.0
  - @alwaysmeticulous/common@2.310.0
  - @alwaysmeticulous/record@2.312.0
  - @alwaysmeticulous/sdk-bundles-api@2.312.0
  - @alwaysmeticulous/session-filters@2.312.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.312.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1

## 2.311.0

### Minor Changes

- [#11176](https://github.com/alwaysmeticulous/meticulous/pull/11176) [`eeb76d2`](https://github.com/alwaysmeticulous/meticulous/commit/eeb76d2d381179852f572e54f99a0d644dcd3770) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `meticulous auth login --device` (OAuth 2.0 Device Authorization Grant), so users can log in from remote or sandboxed machines — SSH sessions, containers, cloud coding agents — where a browser can't reach the CLI's localhost callback. `--non-interactive` is unchanged and still prints a loopback URL for same-machine completion; use `--device` instead when the browser is on a different machine.

### Patch Changes

- Updated dependencies [[`7803a09`](https://github.com/alwaysmeticulous/meticulous/commit/7803a0993df1757f7cac69813630f16744fe9b91), [`7803a09`](https://github.com/alwaysmeticulous/meticulous/commit/7803a0993df1757f7cac69813630f16744fe9b91), [`eeb76d2`](https://github.com/alwaysmeticulous/meticulous/commit/eeb76d2d381179852f572e54f99a0d644dcd3770)]:
  - @alwaysmeticulous/client@2.311.0
  - @alwaysmeticulous/debug-workspace@2.311.0
  - @alwaysmeticulous/downloading-helpers@2.311.0
  - @alwaysmeticulous/remote-replay-launcher@2.311.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.311.0

## 2.310.0

### Minor Changes

- [#11064](https://github.com/alwaysmeticulous/meticulous/pull/11064) [`2e0a336`](https://github.com/alwaysmeticulous/meticulous/commit/2e0a336a9366dc0bb81a3d18e4c577a6a6a4261b) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent test-run-diffs`: the `--json` output is now always a flat, index-ordered list (one object per screenshot diff), matching the hosted MCP tool's shape — `--orderByReplayDiffs` now only changes the `index` ordering, not the structure. The `mismatch` column/field is renamed to `mismatchFraction` in both TSV and JSON, and JSON now omits absent optional fields instead of emitting `null`/`false` (TSV still emits empty columns).

  `agent timeline-diff`: the `--json` `diff` field now carries the raw status enum (`identical`/`removed`/`added`/`changed`) instead of a prefix symbol, matching the hosted MCP tool. The TSV `diff` column keeps its compact prefix symbol.

  `agent image-urls` / `image-files`: for `missing-base`/`missing-head` outcomes, the CLI now prints/downloads `after`/`before` respectively instead of the old single `screenshot` line/label — the field now names which side the lone image is. `ScreenshotUrlsResponse.screenshot` is deprecated (still populated with the same value as `after`/`before`, for already-published CLI versions) and will be removed in a future major. Human-mode key-value lines are now `key:\tvalue` (a colon then a tab) instead of `key: value` — matching `agent test-run-diffs --counts`, which changes from a bare `key\tvalue` to the same `key:\tvalue` format.

  `agent dom-diff`: the `--index` option (and the corresponding `getScreenshotDomDiff` client parameter) is removed — it was unused and made the response shape switch between a single hunk and a list depending on whether it was passed. The command/tool always returns the full hunk list now.

  `agent js-coverage-diff`: the `--includeAllFiles` option is removed — the `--json`/TSV rows come only from the base/head diff, which by construction never contains a file with no ranges on either side, so the option never affected them (only the stderr summary's base/head file counts, which are also dropped).

- [#11071](https://github.com/alwaysmeticulous/meticulous/pull/11071) [`7ee1f36`](https://github.com/alwaysmeticulous/meticulous/commit/7ee1f361af4bcc76a3a1da96c216c658cf992594) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `--maxDurationSeconds` to `meticulous agent trigger-test-run` to cap each replay's duration for explicitly pinned `--sessionIds`, overriding the project's configured cap (defaults to 300s/5min; pass `none` for unlimited — useful for newly custom-recorded sessions with unusually long flows). A trimmed session now surfaces as a neutral, informational entry in its replay timeline (it does not count towards session-health warnings or register as a diff/divergence).

### Patch Changes

- [#10444](https://github.com/alwaysmeticulous/meticulous/pull/10444) [`bc65ecf`](https://github.com/alwaysmeticulous/meticulous/commit/bc65ecf98fd34887ed2d76c8cc1f22d5bb7ec882) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Decouple agentic instructions from the deployment: they are now uploaded per-trigger to the pr-test-pilot bucket and correlated to the run by a server-minted `instructionsId` (returned from `requestAgenticInstructionsUpload`), rather than stored under the deployment's `uploadId`. `requestAgenticInstructionsUpload` now posts to `agentic-session-generation/request-instructions-upload` (dropping `uploadId`, returning `{ uploadUrl, instructionsId }`), and `completeAgenticSessionGeneration` posts to `agentic-session-generation/launch` and takes an optional `instructionsId` in place of `hasInstructions`.

- [#10709](https://github.com/alwaysmeticulous/meticulous/pull/10709) [`6e8ee26`](https://github.com/alwaysmeticulous/meticulous/commit/6e8ee260645ef3f97406f6ff459607a0c2925b51) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `ci run-with-uploaded-asset-chunks` now accepts `{ name, versionLookup: "latest-in-history" }` entries in its asset references manifest, resolving unchanged chunks from the base test run's history. `baseSha` is optional for such manifests — the backend infers the base it will compare the run against (recommended, since user-supplied base SHAs are easy to get wrong for PRs), and `baseSha` only overrides it. The CLI rejects duplicate chunk names and prints resolved chunk path overlaps as last-wins warnings. The remote replay launcher skips the pointless no-base fallback for `versionLookup` manifests, surfacing an actionable message instead.

- [#11063](https://github.com/alwaysmeticulous/meticulous/pull/11063) [`c500bb7`](https://github.com/alwaysmeticulous/meticulous/commit/c500bb70a38d0d019727e30f7613a6305a0c01ca) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `meticulous agent sessions` to list a project's most recently created sessions (newest first) — useful for finding the id of a session you just recorded. Default columns: `id`, `createdAt` (the stored row timestamp and the ordering basis), `recordedAt` (for a non-original session, the root session's recording time; otherwise the same as `createdAt`), `recordedBy`, `status` (`original`, `patched`, `sliced`, or `mutated`). Opt into `startUrl` with `--includeStartUrl` and `abandonedReason` with `--includeAbandonedReason`. Filter with `--createdSince`/`--createdUntil` (row timestamp), `--recordedSince`/`--recordedUntil` (root recording time), `--recordedBy` (recording identity), `--excludeSyntheticSessions` (also drops the `status` column), and `--visitedUrlFilter` (a glob where only `*` is a wildcard, matched against visited URLs and the startUrl). `--limit` defaults to 100 (max 1000) and always applies; `--offset` pages through further. `--json` outputs a bare array (matching the new hosted MCP tool, `get_sessions`).

- [#10983](https://github.com/alwaysmeticulous/meticulous/pull/10983) [`92cf228`](https://github.com/alwaysmeticulous/meticulous/commit/92cf228bde89a2a984f1264ef02987bf4a7fb040) Thanks [@Que3216](https://github.com/Que3216)! - Warn when `--rewrites` source patterns look like regular expressions instead of globs. Detects common regex substrings (capture groups, character classes, anchors, etc.) and logs a warning pointing to the glob syntax docs.

- Updated dependencies [[`2e0a336`](https://github.com/alwaysmeticulous/meticulous/commit/2e0a336a9366dc0bb81a3d18e4c577a6a6a4261b), [`7ee1f36`](https://github.com/alwaysmeticulous/meticulous/commit/7ee1f361af4bcc76a3a1da96c216c658cf992594), [`bc65ecf`](https://github.com/alwaysmeticulous/meticulous/commit/bc65ecf98fd34887ed2d76c8cc1f22d5bb7ec882), [`bc65ecf`](https://github.com/alwaysmeticulous/meticulous/commit/bc65ecf98fd34887ed2d76c8cc1f22d5bb7ec882), [`6e8ee26`](https://github.com/alwaysmeticulous/meticulous/commit/6e8ee260645ef3f97406f6ff459607a0c2925b51), [`b22d975`](https://github.com/alwaysmeticulous/meticulous/commit/b22d9752538e6efdbfe74a14c002e61764c9fb0e), [`0d35d4d`](https://github.com/alwaysmeticulous/meticulous/commit/0d35d4d136ea4b0d5a7c0395189203e5831b6081), [`c500bb7`](https://github.com/alwaysmeticulous/meticulous/commit/c500bb70a38d0d019727e30f7613a6305a0c01ca)]:
  - @alwaysmeticulous/client@2.310.0
  - @alwaysmeticulous/remote-replay-launcher@2.310.0
  - @alwaysmeticulous/api@2.310.0
  - @alwaysmeticulous/common@2.310.0
  - @alwaysmeticulous/debug-workspace@2.310.0
  - @alwaysmeticulous/downloading-helpers@2.310.0
  - @alwaysmeticulous/record@2.310.0
  - @alwaysmeticulous/sdk-bundles-api@2.310.0
  - @alwaysmeticulous/session-filters@2.310.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.310.0
  - @alwaysmeticulous/sentry@2.310.0
  - @alwaysmeticulous/tunnels-client@2.310.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1

## 2.309.0

### Minor Changes

- [#10951](https://github.com/alwaysmeticulous/meticulous/pull/10951) [`13c087b`](https://github.com/alwaysmeticulous/meticulous/commit/13c087b6b3f1610526826a70526ff6b7e0a15b8a) Thanks [@phreppo](https://github.com/phreppo)! - Remove the native `re2` dependency from `@alwaysmeticulous/session-filters`, including the exported `compileSessionFilter` function (breaking change for any direct consumers of that export). Session filter regexes are no longer compiled client-side — the backend already validates regex syntax with RE2 at the API boundary and returns a clear error if compilation fails, so client-side compilation was redundant and required bundling/building the native `re2` module. The CLI and backend now only perform structural validation (e.g. length, count) client-side.

### Patch Changes

- Updated dependencies [[`13c087b`](https://github.com/alwaysmeticulous/meticulous/commit/13c087b6b3f1610526826a70526ff6b7e0a15b8a)]:
  - @alwaysmeticulous/session-filters@2.309.0

## 2.308.0

### Minor Changes

- [#10900](https://github.com/alwaysmeticulous/meticulous/pull/10900) [`2df15a2`](https://github.com/alwaysmeticulous/meticulous/commit/2df15a295f6cce4e60754bba7ca4efc2c9dcaa37) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent test-run-diffs --counts` now reports aggregate totals from a dedicated, server-side counts endpoint (`getTestRunDiffsSummaryCounts`) instead of counting the fetched list client-side — so it returns just the numbers rather than transferring the full diffs list. The counts are: `numReplays` (executed replay comparisons), `numDiffs` (deduplicated user-visible differences), and the decision breakdown `numApproved` / `numIgnored` / `numRejected` / `numUnreviewed` (which sum to `numDiffs`). Computed live server-side (replay diffs + `diff_decisions`), so no diffs-summary computation/poll is needed.

- [#10900](https://github.com/alwaysmeticulous/meticulous/pull/10900) [`2df15a2`](https://github.com/alwaysmeticulous/meticulous/commit/2df15a295f6cce4e60754bba7ca4efc2c9dcaa37) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent test-run-diffs` can now surface PR review decisions. `--includeReviewDecisions` adds a `decision` column/field per diff (`accepted` / `rejected` / `ignored` / `unreviewed`; `unreviewed` when undecided or the run has no PR), resolved against the test run's PR at request time. `--onlyUnreviewed` returns just the differences still awaiting review — across every difference, not only the selected representative subset (it implies `--includeAllDiffs`, so each row carries the `isSelected` column to tell selected from unselected differences). For a count of what's left to review without listing them, use `--counts`, whose `numUnreviewed` (part of the decision breakdown) gives that number. Both are opt-in query params, so no diffs-summary contract version bump.

### Patch Changes

- [#10945](https://github.com/alwaysmeticulous/meticulous/pull/10945) [`74afc3c`](https://github.com/alwaysmeticulous/meticulous/commit/74afc3c5c455c2a88e61e60be9ff9a11766a0ce8) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Load the native `re2` module lazily in `@alwaysmeticulous/session-filters`. Previously `re2` was imported at module load time, so it was required as soon as the CLI started (via the session-filter code path). In environments that skip native build scripts on install — e.g. `pnpm dlx` / `pnpx` under pnpm's strict build-script policy — the `re2.node` binary is never built, so the CLI crashed on startup with `Cannot find module './build/Release/re2.node'`. `re2` is now only required when a session filter is actually validated or compiled, so the CLI runs normally when session filters are not used.

- Updated dependencies [[`2df15a2`](https://github.com/alwaysmeticulous/meticulous/commit/2df15a295f6cce4e60754bba7ca4efc2c9dcaa37), [`2df15a2`](https://github.com/alwaysmeticulous/meticulous/commit/2df15a295f6cce4e60754bba7ca4efc2c9dcaa37), [`74afc3c`](https://github.com/alwaysmeticulous/meticulous/commit/74afc3c5c455c2a88e61e60be9ff9a11766a0ce8)]:
  - @alwaysmeticulous/client@2.308.0
  - @alwaysmeticulous/session-filters@2.308.0
  - @alwaysmeticulous/debug-workspace@2.308.0
  - @alwaysmeticulous/downloading-helpers@2.308.0
  - @alwaysmeticulous/remote-replay-launcher@2.308.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.308.0

## 2.307.0

### Minor Changes

- [#10679](https://github.com/alwaysmeticulous/meticulous/pull/10679) [`73b0b40`](https://github.com/alwaysmeticulous/meticulous/commit/73b0b401960bdd2e5f7b87aa3ac8d8f05f6f156e) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent test-run-diffs` now reports differences only, aligned with the shared difference classifier. The `--includeMatches` flag is removed (matching screenshots, known flakes, and screenshots downstream of a divergence are no longer part of the summary), and the `total` column is dropped. The `index` column is now always emitted as a global rank: a flat priority rank by default, or a replayDiff-grouped rank under `--orderByReplayDiffs`. `agent image-urls`, `agent image-files`, and `agent dom-diff` continue to work for any replay diff + `screenshotName` (including screenshots with no diff) when you need to inspect a screenshot that isn't in the summary.

- [#10853](https://github.com/alwaysmeticulous/meticulous/pull/10853) [`09610cb`](https://github.com/alwaysmeticulous/meticulous/commit/09610cb51b85bc763123b537917a19e04d09aa10) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous auth set-project` now persists the selected project as a per-user setting on the backend, instead of in a local file — so it's consistent across machines and visible to the hosted MCP server, which has no access to local files. A new `meticulous auth get-project` prints the resolved project for scripting. `meticulous auth login` selects a project after logging in: an explicit `--project` (or, interactively, the picker) is persisted, a sole accessible project is auto-selected, and an existing default is respected as-is — so a returning `--non-interactive` login succeeds instead of failing for lack of a picker. `--project` on both `set-project` and `login` accepts a bare id, an `organization/name` slug, or a unique bare name (resolved server-side), not just the full slug. `meticulous auth logout` leaves the backend setting untouched (it's account state, not machine state). On the first OAuth-authenticated command after upgrading, any existing local `selected-project.json` is migrated to the backend setting once and then removed. The default can be changed but not cleared from the UI/CLI (the choice is always _which_ project, never none).

  `@alwaysmeticulous/client` gains `getOAuthDefaultProject`, `setOAuthDefaultProject`, and `resolveDefaultProjectId`; it no longer exports `getStoredProjectId`, `getStoredProject`, `setStoredProject`, or `clearStoredProject` (the removed local-file-backed project storage).

  `meticulous agent test-run-for-commit`, `test-run-diffs`, `js-coverage`, and `trigger-test-run` gain a `--project` flag: a one-off override for that call only (resolved flexibly — id, `organization/name` slug, or a unique bare name among your accessible projects), which never changes the stored default. When omitted, these commands now rely entirely on the backend's own project resolution (the token's project, or the stored default) rather than pre-resolving one locally.

### Patch Changes

- [#10848](https://github.com/alwaysmeticulous/meticulous/pull/10848) [`de3bfd0`](https://github.com/alwaysmeticulous/meticulous/commit/de3bfd04adebad975d0771cf14afe58241409993) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Clarify the `screenshotName` help text for the `agent image-urls`, `agent image-files`, and `agent dom-diff` commands: names must be copied verbatim from the `screenshotName` column of `agent test-run-diffs` for that replay diff, and `auxiliary-<eventNumber>-<sequenceNumber>-<reason>` is now documented alongside `after-event-<n>` and `end-state`.

- [#10816](https://github.com/alwaysmeticulous/meticulous/pull/10816) [`16c6c2d`](https://github.com/alwaysmeticulous/meticulous/commit/16c6c2dc6252c3ebad566a384e06372ef206edfc) Thanks [@alexivanov](https://github.com/alexivanov)! - Sort accessible projects alphabetically (case-insensitive, by `organization/project` slug) in `meticulous auth set-project` and `meticulous auth list-projects` so the interactive picker, listing output, and "Available projects" error listings present projects in a predictable order regardless of API response order.

- Updated dependencies [[`73b0b40`](https://github.com/alwaysmeticulous/meticulous/commit/73b0b401960bdd2e5f7b87aa3ac8d8f05f6f156e), [`de3bfd0`](https://github.com/alwaysmeticulous/meticulous/commit/de3bfd04adebad975d0771cf14afe58241409993), [`6ff100c`](https://github.com/alwaysmeticulous/meticulous/commit/6ff100c685b4c6524171062664ee836d687c6ff8), [`09610cb`](https://github.com/alwaysmeticulous/meticulous/commit/09610cb51b85bc763123b537917a19e04d09aa10), [`55d7f95`](https://github.com/alwaysmeticulous/meticulous/commit/55d7f95265d434d2d01eae40589e7307f9110492), [`6944922`](https://github.com/alwaysmeticulous/meticulous/commit/6944922494b099622db8dfbe12f93ce8cf755a9b), [`6944922`](https://github.com/alwaysmeticulous/meticulous/commit/6944922494b099622db8dfbe12f93ce8cf755a9b)]:
  - @alwaysmeticulous/client@2.307.0
  - @alwaysmeticulous/debug-workspace@2.307.0
  - @alwaysmeticulous/remote-replay-launcher@2.307.0
  - @alwaysmeticulous/api@2.307.0
  - @alwaysmeticulous/sdk-bundles-api@2.307.0
  - @alwaysmeticulous/downloading-helpers@2.307.0
  - @alwaysmeticulous/common@2.301.0
  - @alwaysmeticulous/record@2.307.0
  - @alwaysmeticulous/session-filters@2.307.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.307.0

## 2.306.0

### Minor Changes

- [#10696](https://github.com/alwaysmeticulous/meticulous/pull/10696) [`c9dfd16`](https://github.com/alwaysmeticulous/meticulous/commit/c9dfd16bf6114470782e73362989fe9c97c2698f) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent test-run-diffs` now surfaces failed diffs-summary computations instead of polling forever. The diffs-summary endpoint returns a new `failed` status (with a `reason`) when the previous computation ended in a terminal-failure state (rather than silently restarting and reporting `pending`), and accepts a `retrigger` flag to start a fresh run over a failed one. The CLI retriggers once, up front, if the computation is already `failed` when the command starts; once it's polling, a `failed` result is reported immediately and the command exits, rather than looping until the timeout.

- [#10727](https://github.com/alwaysmeticulous/meticulous/pull/10727) [`7c90bbd`](https://github.com/alwaysmeticulous/meticulous/commit/7c90bbddf757fae6a4d3d0c514b4ef79214cb4dd) Thanks [@phreppo](https://github.com/phreppo)! - Add a `--sessionFilter` option to `ci run-with-uploaded-asset-chunks` that restricts the triggered test run to sessions whose start URL matches at least one of the provided RE2 regexes.

- [#10702](https://github.com/alwaysmeticulous/meticulous/pull/10702) [`d493a2a`](https://github.com/alwaysmeticulous/meticulous/commit/d493a2a6fe7e931f09b32e8dbfe4b191aa103cab) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent js-coverage` now supports combining coverage from multiple test runs.
  - New `--headPlusTestRunIds` CLI flag: a comma-separated list of additional test run IDs to union with the run resolved by `--commitSha` (or the local git HEAD by default). Useful for seeing a project's normal coverage plus the coverage of a few extra runs, without running one combined test run. Cannot be combined with `--testRunId`.
  - New `--testRunIds` CLI flag: a comma-separated list of test run IDs where the first is the primary run and the rest are unioned in, for callers that already have an ordered list of run IDs on hand rather than a single run to resolve. Cannot be combined with `--testRunId`, `--commitSha`, or `--headPlusTestRunIds`.
  - The backend `GET agent/test-runs/:testRunId/js-coverage` endpoint gained a matching `unionTestRunIds` query param (comma-separated), and `@alwaysmeticulous/client`'s `getTestRunJsCoverage` gained a matching `unionTestRunIds` option. All listed test runs must belong to the same project and have executed the exact same commit as the primary.

### Patch Changes

- Updated dependencies [[`c9dfd16`](https://github.com/alwaysmeticulous/meticulous/commit/c9dfd16bf6114470782e73362989fe9c97c2698f), [`7c90bbd`](https://github.com/alwaysmeticulous/meticulous/commit/7c90bbddf757fae6a4d3d0c514b4ef79214cb4dd), [`d493a2a`](https://github.com/alwaysmeticulous/meticulous/commit/d493a2a6fe7e931f09b32e8dbfe4b191aa103cab)]:
  - @alwaysmeticulous/client@2.306.0
  - @alwaysmeticulous/api@2.306.0
  - @alwaysmeticulous/session-filters@2.306.0
  - @alwaysmeticulous/remote-replay-launcher@2.306.0
  - @alwaysmeticulous/debug-workspace@2.306.0
  - @alwaysmeticulous/downloading-helpers@2.306.0
  - @alwaysmeticulous/common@2.301.0
  - @alwaysmeticulous/record@2.306.0
  - @alwaysmeticulous/sdk-bundles-api@2.306.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.306.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1

## 2.305.0

### Minor Changes

- [#10662](https://github.com/alwaysmeticulous/meticulous/pull/10662) [`7fb0f6c`](https://github.com/alwaysmeticulous/meticulous/commit/7fb0f6cfb11cfee7a93ad7ac4732ec9080be0432) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Make the CLI's output more consistent and machine-readable, especially for `agent` and `auth` commands.
  - **`agent` commands** now share a `--json` flag (in addition to `--verbose`): without `--verbose` each command prints only its actual output value or table on stdout (TSV, or a JSON array/object with `--json`), and all progress/notices go to stderr. `js-coverage`/`js-coverage-diff` `--json` now emits the projected rows (the same data as the TSV) rather than the raw backend response. Command descriptions now state what each command outputs.
  - **`auth` commands**: `whoami` and `list-projects` support `--json`; every `auth` command now prints only its actual output on stdout, with confirmations/hints on stderr.
  - **`--dryRun`** is now a per-command option, defined only on the commands that act on it, instead of a flag accepted on every command. It has been removed from `auth logout`. Because the CLI parses strictly, passing `--dryRun` to a command that does not declare it (e.g. `auth logout`, `download`, `record`) is now a hard error rather than a silently-ignored no-op.
  - For the `agent` test-run commands, the TSV (non-`--json`) output now always starts with a header row — including when the run is still in progress (with `--dontWaitForTestRunToComplete`) or has zero diffs/files — so stdout is never empty, matching the `[]` emitted with `--json`.
  - **`--rawJson` is renamed to `--jsonArgs`** (`--rawJson` still works as a deprecated alias).
  - Global flags (`--logLevel`, `--dataDir`, `--jsonArgs`, `--help`, `--version`) now render in a "Global Options:" section at the bottom of each command's `--help`, below the command's own options.
  - **`meticulous schema`** now covers the `agent` command tree, resolves command aliases (e.g. `schema replay`), reports deprecated options, and stays in sync with the real global options.
  - `meticulous debug --help` no longer shows a spurious `<command>` positional.

### Patch Changes

- Updated dependencies [[`f52aa9e`](https://github.com/alwaysmeticulous/meticulous/commit/f52aa9e6ff8d3f523a177f47f69e2039b268190b), [`ec6ab46`](https://github.com/alwaysmeticulous/meticulous/commit/ec6ab46b9685d8cb10dbb7bfac7442897a2caa57)]:
  - @alwaysmeticulous/sdk-bundles-api@2.305.0
  - @alwaysmeticulous/client@2.305.0
  - @alwaysmeticulous/remote-replay-launcher@2.305.0
  - @alwaysmeticulous/common@2.301.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.305.0
  - @alwaysmeticulous/debug-workspace@2.305.0
  - @alwaysmeticulous/downloading-helpers@2.305.0

## 2.304.0

### Minor Changes

- [#10586](https://github.com/alwaysmeticulous/meticulous/pull/10586) [`879b04e`](https://github.com/alwaysmeticulous/meticulous/commit/879b04eac5966890f2b0d6f2aabf1ae139782f8d) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent trigger-test-run` can now attach a git diff (`--gitDiffOutput`, or one inferred via `--repoDirectory`) when identifying the build by `--commitSha` instead of `--deploymentId`. The diff upload resolves the commit to a deployment server-side, and that resolved deployment is then reused for the trigger call, so both requests target the same deployment row.

- [#10609](https://github.com/alwaysmeticulous/meticulous/pull/10609) [`d22a9f3`](https://github.com/alwaysmeticulous/meticulous/commit/d22a9f3845ebe3a1a121d4839aa4facc4348db9d) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - **Breaking:** removed `--repoDirectory` from `agent trigger-test-run` and `agent upload-build`. It only ever overrode the working directory used for local git inference — equivalent to running the command from that directory instead — and existed as a holdover from the `ci` trigger commands, which agents don't need since they can simply run the command from the directory they care about. Git context (base commit, diff, HEAD) is now always inferred from the current directory; pass `--baseSha` / `--gitDiffOutput` / `--commitSha` explicitly if you need to override it, or run the command from the directory itself.

### Patch Changes

- [#10618](https://github.com/alwaysmeticulous/meticulous/pull/10618) [`ae26bff`](https://github.com/alwaysmeticulous/meticulous/commit/ae26bff26f73209ff0ea4fca2b014d094be344d6) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Reordered the `agent js-coverage` / `agent js-coverage-diff` flags (and the corresponding `TestRunJsCoverageOptions` / `getReplayJsCoverage` / `getReplayDiffJsCoverage` option fields) so `--includeAllFiles` and `--globFilter` are grouped together ahead of the column-selection flags (`--includeExecutedRanges`, `--includeExecutableRanges`, `--includeUncoveredRanges`, `--includeCoveragePercentage`, `--prDiffOnly`), consistently across the CLI `--help` output and the client's TypeScript option types. No behavior change — request/response shapes and defaults are unchanged.

- [#10618](https://github.com/alwaysmeticulous/meticulous/pull/10618) [`ae26bff`](https://github.com/alwaysmeticulous/meticulous/commit/ae26bff26f73209ff0ea4fca2b014d094be344d6) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Fixed two gaps in `agent trigger-test-run`'s git diff inference left by `--commitSha` support ([#10586](https://github.com/alwaysmeticulous/meticulous/issues/10586)): a `--commitSha=<sha>` trigger now computes its diff against `<sha>` instead of local HEAD (previously the diff could mismatch the commit the run actually executed), and an explicit `--baseSha` (in both `--commitSha` and `--deploymentId` modes) now infers and attaches a diff instead of attaching none — so every custom trigger carries a diff for Relevant Session Execution unless `--gitDiffOutput` is passed explicitly. Also: the "nothing to test" short-circuit no longer fires for `--deploymentId` triggers (an empty locally-inferred diff there doesn't prove the backend has nothing to run), and a failure computing the diff (e.g. `--commitSha` not present in local git history) now raises a clear error instead of a raw git failure.

- [#10607](https://github.com/alwaysmeticulous/meticulous/pull/10607) [`950002e`](https://github.com/alwaysmeticulous/meticulous/commit/950002e88fa27063fb1cb3d631052cbfd6dbd8bb) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Point non-interactive auth error messages at `meticulous auth login --non-interactive`. `meticulous replay` now resolves its token via the same shared, full auth-chain check as other commands (previously it only checked `--apiToken` in non-interactive mode, ignoring `METICULOUS_API_TOKEN`/stored OAuth/config-file tokens), and skips auth entirely for `--dryRun`.

- [#10601](https://github.com/alwaysmeticulous/meticulous/pull/10601) [`b476745`](https://github.com/alwaysmeticulous/meticulous/commit/b4767459038d4e8374f9eecb7e0233f678ca2658) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Refresh the OAuth access token during OAuth-authenticated CLI commands. Commands that resolved an OAuth token and then baked it into the client via `createClient` would start returning `403 Forbidden` once the short-lived access token expired part-way through the command (e.g. `record session` notifications, container/asset uploads, debug sessions). They now build the client via `createClientWithOAuth`, which refreshes the token per request via the stored refresh token — matching the other OAuth-authenticated commands. Static/project API tokens are unaffected (they are still used as-is). Affects `record session`, `record login`, `agent test-run-diffs`, `agent js-coverage`, `agent test-run-for-commit`, `ci upload-container`, `ci upload-assets`, `ci run-with-uploaded-asset-chunks`, `debug`, `local relevant-sessions`, `project show`, `auth set-project`, and the OAuth path of `auth whoami`.

- Updated dependencies [[`879b04e`](https://github.com/alwaysmeticulous/meticulous/commit/879b04eac5966890f2b0d6f2aabf1ae139782f8d), [`ae26bff`](https://github.com/alwaysmeticulous/meticulous/commit/ae26bff26f73209ff0ea4fca2b014d094be344d6), [`950002e`](https://github.com/alwaysmeticulous/meticulous/commit/950002e88fa27063fb1cb3d631052cbfd6dbd8bb)]:
  - @alwaysmeticulous/client@2.304.0
  - @alwaysmeticulous/remote-replay-launcher@2.304.0
  - @alwaysmeticulous/debug-workspace@2.304.0
  - @alwaysmeticulous/downloading-helpers@2.304.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.304.0

## 2.303.1

### Patch Changes

- [#10583](https://github.com/alwaysmeticulous/meticulous/pull/10583) [`70489b8`](https://github.com/alwaysmeticulous/meticulous/commit/70489b84ddf961478be50302817644b10c6db527) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous agent trigger-test-run` no longer refuses to run when `--baseSha`
  equals the head commit (e.g. running locally on the default branch with no
  new commits) if `--sessionIds` is also passed. Such a request is treated as a
  deliberate "check these specific sessions against the current code" run and
  proceeds head-only, with no base comparison, instead of failing with "Base SHA
  equals head SHA and there are no changes to test — nothing to do."
- Updated dependencies [[`5ae77f3`](https://github.com/alwaysmeticulous/meticulous/commit/5ae77f305b7cbd59174f7e5e73c454ece794099f), [`849c5bc`](https://github.com/alwaysmeticulous/meticulous/commit/849c5bc94d20ee80bf96d4f411c670212ad58982)]:
  - @alwaysmeticulous/client@2.303.1
  - @alwaysmeticulous/debug-workspace@2.303.1
  - @alwaysmeticulous/sdk-bundles-api@2.303.1
  - @alwaysmeticulous/downloading-helpers@2.303.1
  - @alwaysmeticulous/remote-replay-launcher@2.303.1
  - @alwaysmeticulous/common@2.301.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.303.1

## 2.303.0

### Minor Changes

- [#10567](https://github.com/alwaysmeticulous/meticulous/pull/10567) [`b43046e`](https://github.com/alwaysmeticulous/meticulous/commit/b43046e23b30209c02a96d5b620c7a22289c9be6) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent trigger-test-run` no longer requires `--deploymentId` or `--commitSha`: when both are omitted, it now looks up an already-uploaded deployment for the local repo's HEAD commit. The working tree must be clean for this — unlike `agent upload-build`, a dirty tree is a hard failure rather than falling back to an ephemeral `git stash create` commit, since no deployment could ever have been uploaded for an ephemeral commit.

### Patch Changes

- Updated dependencies [[`76d9a10`](https://github.com/alwaysmeticulous/meticulous/commit/76d9a10b51cb553b3cb438893c2f5b2aaf7877bf)]:
  - @alwaysmeticulous/sdk-bundles-api@2.303.0
  - @alwaysmeticulous/common@2.301.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.303.0

## 2.302.0

### Minor Changes

- [#10515](https://github.com/alwaysmeticulous/meticulous/pull/10515) [`132ce89`](https://github.com/alwaysmeticulous/meticulous/commit/132ce893095bc0eb89abb000ae4982f3fed85355) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - feat(agent): richer `agent js-coverage` columns and filters for whole test runs

  `agent js-coverage` can now emit, in addition to the executed line ranges, the executable line ranges (`--includeExecutableRanges`), the uncovered ranges (executable − executed, `--includeUncoveredRanges`) and a per-file coverage percentage (`--includeCoveragePercentage`); columns appear after `repoFilePath` in that fixed order. A file is dropped unless at least one requested column has a value for it (so an executed-only request returns only files with executed lines, while requesting uncovered ranges already includes never-executed files); `--includeAllFiles` returns every file regardless. Coverage can be scoped to the PR diff with `--prDiffOnly` and filtered to matching repo paths with `--globFilter`. The executable/uncovered/percentage columns and `--prDiffOnly` rely on whole-test-run data and are rejected alongside `--replayId`.

  `--globFilter` and `--includeAllFiles` now apply to a single replay, a whole test run, and the `js-coverage-diff` command alike — for the diff, `--globFilter` scopes base, head, and the diff, and `--includeAllFiles` keeps base/head rows with no executed ranges (dropped by default).

  The client's `getTestRunJsCoverage` sends a `clientVersion` and returns the detailed per-file (V2) response; the backend keeps serving the legacy tuple-keyed executed-ranges response to pre-versioning clients. `getTestRunJsCoverage` defaults to executed ranges when no column option is passed, so a bare `getTestRunJsCoverage(client, testRunId)` keeps returning executed ranges rather than erroring.

  `getReplayJsCoverage` and `getReplayDiffJsCoverage` now take `screenshotName` as a positional argument (`(client, id, screenshotName?, options?)`) rather than inside the `options` object, since it selects _which_ coverage to fetch rather than shaping the response. Any caller passing `screenshotName` inside `options` must move it to the third argument.

- [#10524](https://github.com/alwaysmeticulous/meticulous/pull/10524) [`d46e16b`](https://github.com/alwaysmeticulous/meticulous/commit/d46e16b439be7b82baa824ab78475c1bf7631659) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent trigger-test-run` now accepts `--commitSha` as an alternative to
  `--deploymentId`: it resolves to the most recent non-ephemeral deployment
  already uploaded for that commit in the project (e.g. by an earlier CI run),
  so you don't need to look up a `deploymentId` to re-trigger a run — for
  example to test the coverage impact of `--sessionIds` against a commit that
  has already gone through Meticulous. Exactly one of `--deploymentId` or
  `--commitSha` is required. `--commitSha` cannot be combined with a git diff
  (`--gitDiffOutput`, or one inferred via `--repoDirectory`), since uploading a
  diff requires an already-known deployment to key it by.

- [#10524](https://github.com/alwaysmeticulous/meticulous/pull/10524) [`d46e16b`](https://github.com/alwaysmeticulous/meticulous/commit/d46e16b439be7b82baa824ab78475c1bf7631659) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add an optional `--sessionIds` argument to `agent trigger-test-run`. When
  provided (a comma-separated list of session IDs), the run replays exactly those
  sessions — for both the base and the head — instead of the project's
  auto-selected ("golden set") sessions. When omitted, behaviour is unchanged.
  An explicitly-provided list that is empty or contains duplicate session IDs is
  rejected up front (at the agent endpoint) rather than silently falling back to
  the golden set or de-duplicating.

  Note: as part of this change, externally-supplied session IDs (the agent
  `--sessionIds` trigger and the `meticulous.json` `testCases` list consumed by the
  legacy `addTestRun` endpoint) are now validated to exist and belong to the
  project before a run is created. A request referencing an unknown, deleted, or
  cross-project session ID is now rejected with a `400` instead of having that one
  session silently dropped — so an out-of-date `meticulous.json` session list that
  previously degraded gracefully will now fail the request until the stale IDs are
  removed. (Duplicate-session rejection applies only to the agent `--sessionIds`
  trigger; the legacy path continues to de-duplicate silently.)

### Patch Changes

- [#10521](https://github.com/alwaysmeticulous/meticulous/pull/10521) [`41ae1dd`](https://github.com/alwaysmeticulous/meticulous/commit/41ae1dd2a01114677015abfbe905192b46aea471) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous auth login` now accepts `--non-interactive`, for running without a TTY: it prints the login URL instead of opening a browser and skips the interactive project picker. This lets the OAuth flow be started in a non-interactive environment (e.g. by an agent) and completed by a human opening the printed URL on the same machine (the localhost callback still lands the token locally). When the picker is skipped, a previously-selected project is kept if it's still accessible; otherwise the command warns with guidance to pass `--project` or run `auth set-project` and exits non-zero, so scripts can detect that no project is selected. `performOAuthLogin` gains a matching `openBrowserAutomatically` option.

- Updated dependencies [[`132ce89`](https://github.com/alwaysmeticulous/meticulous/commit/132ce893095bc0eb89abb000ae4982f3fed85355), [`d46e16b`](https://github.com/alwaysmeticulous/meticulous/commit/d46e16b439be7b82baa824ab78475c1bf7631659), [`d46e16b`](https://github.com/alwaysmeticulous/meticulous/commit/d46e16b439be7b82baa824ab78475c1bf7631659), [`41ae1dd`](https://github.com/alwaysmeticulous/meticulous/commit/41ae1dd2a01114677015abfbe905192b46aea471), [`9a9c564`](https://github.com/alwaysmeticulous/meticulous/commit/9a9c564a7cf88da3872eb303981409eb178ef44b), [`d78f1a9`](https://github.com/alwaysmeticulous/meticulous/commit/d78f1a9f54461825700ffff970ddb0bf77c8da67)]:
  - @alwaysmeticulous/client@2.302.0
  - @alwaysmeticulous/remote-replay-launcher@2.302.0
  - @alwaysmeticulous/sdk-bundles-api@2.302.0
  - @alwaysmeticulous/debug-workspace@2.302.0
  - @alwaysmeticulous/downloading-helpers@2.302.0
  - @alwaysmeticulous/common@2.301.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.302.0

## 2.301.0

### Minor Changes

- [#10213](https://github.com/alwaysmeticulous/meticulous/pull/10213) [`230db8c`](https://github.com/alwaysmeticulous/meticulous/commit/230db8ce6628ac7728497fe4f10d2e3d25387b5f) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - feat(agent): split custom test-run triggering into `agent upload-build` and `agent trigger-test-run`

  A build can now be registered once (`meticulous agent upload-build`, returning a `deploymentId`) and re-triggered against any base (`meticulous agent trigger-test-run --deploymentId …`), instead of the fused `ci upload-*` custom-trigger flags (now deprecated). Both agent commands wait for the run by default and print only essential output unless `--verbose` is passed; opt out of waiting with `--dontWaitForTestRunToComplete`. Adds the `uploadBuild`/`triggerTestRun` launcher helpers, the `agent*` client methods, and the `getStashCreateSha`/`getUntrackedFiles` git helpers.

  Also removes the `withUncommittedChanges` field from the deployment/test-run API surface (`@alwaysmeticulous/client`, `@alwaysmeticulous/remote-replay-launcher`, `@alwaysmeticulous/api`). It carried no behaviour the diff's presence didn't already convey — whether a run includes uncommitted changes is inferred from the uploaded git diff — so the redundant, foot-gun-prone flag is gone.

### Patch Changes

- Updated dependencies [[`230db8c`](https://github.com/alwaysmeticulous/meticulous/commit/230db8ce6628ac7728497fe4f10d2e3d25387b5f), [`e4715f7`](https://github.com/alwaysmeticulous/meticulous/commit/e4715f72807ffa9e7c6c6e55b922f7b0192bfac2)]:
  - @alwaysmeticulous/remote-replay-launcher@2.301.0
  - @alwaysmeticulous/client@2.301.0
  - @alwaysmeticulous/common@2.301.0
  - @alwaysmeticulous/api@2.301.0
  - @alwaysmeticulous/sdk-bundles-api@2.301.0
  - @alwaysmeticulous/debug-workspace@2.301.0
  - @alwaysmeticulous/downloading-helpers@2.301.0
  - @alwaysmeticulous/record@2.301.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.301.0
  - @alwaysmeticulous/sentry@2.301.0
  - @alwaysmeticulous/tunnels-client@2.301.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1

## 2.300.0

### Patch Changes

- Updated dependencies [[`df7aad6`](https://github.com/alwaysmeticulous/meticulous/commit/df7aad61870c8d6a1a64daa62f444256c78b7740), [`48a8d66`](https://github.com/alwaysmeticulous/meticulous/commit/48a8d66d22964c2d5ec40f1899a2587458399b5d)]:
  - @alwaysmeticulous/api@2.300.0
  - @alwaysmeticulous/common@2.300.0
  - @alwaysmeticulous/client@2.300.0
  - @alwaysmeticulous/downloading-helpers@2.300.0
  - @alwaysmeticulous/record@2.300.0
  - @alwaysmeticulous/remote-replay-launcher@2.300.0
  - @alwaysmeticulous/sdk-bundles-api@2.300.0
  - @alwaysmeticulous/debug-workspace@2.300.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.300.0
  - @alwaysmeticulous/sentry@2.300.0
  - @alwaysmeticulous/tunnels-client@2.300.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1

## 2.299.0

### Minor Changes

- [#10340](https://github.com/alwaysmeticulous/meticulous/pull/10340) [`4406b07`](https://github.com/alwaysmeticulous/meticulous/commit/4406b07d938d31583e87e80c3a7d3da658e695ce) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Improve the OAuth auth UX and add non-interactive project commands. A stored OAuth login now takes precedence over `METICULOUS_API_TOKEN` and the legacy config file, so a stale token no longer masks a fresh browser login. Adds `meticulous auth login` and `meticulous auth list-projects` plus a `--project` flag, and makes `auth whoami`/`auth logout` report and clear the active credential.

### Patch Changes

- Updated dependencies [[`4406b07`](https://github.com/alwaysmeticulous/meticulous/commit/4406b07d938d31583e87e80c3a7d3da658e695ce), [`184a84e`](https://github.com/alwaysmeticulous/meticulous/commit/184a84e9128b8db17853bd5b61c9cf851148212e), [`ae52f77`](https://github.com/alwaysmeticulous/meticulous/commit/ae52f77bf4b3541da7c2eeb6fa10345c660d0c2c)]:
  - @alwaysmeticulous/client@2.299.0
  - @alwaysmeticulous/downloading-helpers@2.299.0
  - @alwaysmeticulous/common@2.299.0
  - @alwaysmeticulous/debug-workspace@2.299.0
  - @alwaysmeticulous/remote-replay-launcher@2.299.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.299.0
  - @alwaysmeticulous/record@2.299.0
  - @alwaysmeticulous/sentry@2.299.0
  - @alwaysmeticulous/tunnels-client@2.299.0

## 2.298.1

### Patch Changes

- Updated dependencies [[`43dc613`](https://github.com/alwaysmeticulous/meticulous/commit/43dc613a33a90a6334b759336303fb3a015dee88)]:
  - @alwaysmeticulous/remote-replay-launcher@2.298.1

## 2.298.0

### Minor Changes

- [#1235](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1235) [`27df430`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/27df430046651864302df98d548a8a91df069521) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - feat(cli): test-run-diffs --includeAllDiffs and --includeDomDiffIds

  `meticulous agent test-run-diffs` now aligns with the curated diffs-summary
  endpoint. The client sends `clientVersion=2` on every request, so the backend
  returns the selected representative subset by default and the command flattens
  the response into a single priority-ordered list.

  New flags: `--includeDomDiffIds` (adds the `domDiffIds` column),
  `--includeAllDiffs` (returns every diff, adds the `isSelected` column),
  `--includeMatches` (now implies `--includeAllDiffs`), and `--orderByReplayDiffs`
  (orders by replay diff then event index, adding the `index`/`total` columns).

  The command also reports `Test run is not complete (status: …)` and exits for
  in-progress runs (use `--waitForTestRunToComplete` to block — only suggested
  when waiting can actually help), fails fast on `Aborted`/`ExecutionError`, and
  gives up polling after 10 minutes. `Partial` runs are session-pool bases rather
  than test runs for a specific change, so `test-run-diffs` now rejects them as
  having no diffs to show instead of suggesting a no-op wait. The same
  completed/failed/not-complete handling is otherwise applied consistently across
  `test-run-diffs`, `js-coverage`, and `test-run-for-commit` — so `js-coverage`
  now treats `Partial`/`Aborted`/`ExecutionError` runs as having no usable
  results rather than querying them.

  Note: the default TSV output changed — `index`/`total` and `domDiffIds` are no
  longer emitted unless their flags are set, and rows default to priority order
  rather than replay-diff grouping. To approximate the previous output, pass
  `--includeAllDiffs --includeDomDiffIds --orderByReplayDiffs`. This requires a
  backend that understands `clientVersion=2`; older backends keep the legacy
  response.

### Patch Changes

- Updated dependencies [[`5f5122a`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/5f5122a7e69d2f0b80dfb26bf883acc9e5e3743d), [`27df430`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/27df430046651864302df98d548a8a91df069521)]:
  - @alwaysmeticulous/client@2.298.0
  - @alwaysmeticulous/common@2.298.0
  - @alwaysmeticulous/debug-workspace@2.298.0
  - @alwaysmeticulous/downloading-helpers@2.298.0
  - @alwaysmeticulous/remote-replay-launcher@2.298.0
  - @alwaysmeticulous/record@2.298.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.298.0
  - @alwaysmeticulous/sentry@2.298.0
  - @alwaysmeticulous/tunnels-client@2.298.0

## 2.297.1

### Patch Changes

- Updated dependencies [[`142a03f`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/142a03f40c4c535014b01c65cbf0a2ab4f4f0240)]:
  - @alwaysmeticulous/client@2.297.1
  - @alwaysmeticulous/debug-workspace@2.297.1
  - @alwaysmeticulous/downloading-helpers@2.297.1
  - @alwaysmeticulous/remote-replay-launcher@2.297.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.297.1

## 2.297.0

### Minor Changes

- [#1171](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1171) [`9f22143`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/9f2214326c94005c9be6a058eacf52226b81fb55) Thanks [@sesajad](https://github.com/sesajad)! - Add support for uploading assets as incremental chunks. New `ci upload-asset-chunk` and `ci run-with-uploaded-asset-chunks` CLI commands upload each asset chunk as a compressed `tar` archive to a signed URL, skipping chunks the server already has and warning on overlapping files.

### Patch Changes

- Updated dependencies [[`9f22143`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/9f2214326c94005c9be6a058eacf52226b81fb55)]:
  - @alwaysmeticulous/remote-replay-launcher@2.297.0
  - @alwaysmeticulous/client@2.297.0
  - @alwaysmeticulous/api@2.297.0
  - @alwaysmeticulous/debug-workspace@2.297.0
  - @alwaysmeticulous/downloading-helpers@2.297.0
  - @alwaysmeticulous/common@2.293.0
  - @alwaysmeticulous/record@2.297.0
  - @alwaysmeticulous/sdk-bundles-api@2.297.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.297.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1

## 2.296.0

### Patch Changes

- Updated dependencies [[`bfee3f0`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/bfee3f0e146549ecfd652e58e628a5a45fa4c0f4)]:
  - @alwaysmeticulous/client@2.296.0
  - @alwaysmeticulous/debug-workspace@2.296.0
  - @alwaysmeticulous/downloading-helpers@2.296.0
  - @alwaysmeticulous/remote-replay-launcher@2.296.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.296.0

## 2.295.1

### Patch Changes

- [#1222](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1222) [`0fc943a`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/0fc943a8f71e7caa317612fe16a40eb2e3217572) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Expose CDP port on record session for external agent control

- Updated dependencies [[`0fc943a`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/0fc943a8f71e7caa317612fe16a40eb2e3217572)]:
  - @alwaysmeticulous/record@2.295.1

## 2.295.0

### Patch Changes

- Updated dependencies [[`85cde31`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/85cde31621286698f37e29a94d089557daf3ce93), [`2a9e978`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/2a9e9785875d48311e0bcbb03167a1fddbe44be0)]:
  - @alwaysmeticulous/sdk-bundles-api@2.295.0
  - @alwaysmeticulous/api@2.295.0
  - @alwaysmeticulous/common@2.293.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.295.0
  - @alwaysmeticulous/client@2.295.0
  - @alwaysmeticulous/downloading-helpers@2.295.0
  - @alwaysmeticulous/record@2.295.0
  - @alwaysmeticulous/remote-replay-launcher@2.295.0
  - @alwaysmeticulous/debug-workspace@2.295.0

## 2.294.0

### Patch Changes

- Updated dependencies [[`b0cc565`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/b0cc56553437bfe3ae2ba52c1187af61906b2548), [`b1e7f49`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/b1e7f498c93575b339e90c1d41e0f144f73daffb)]:
  - @alwaysmeticulous/sdk-bundles-api@2.294.0
  - @alwaysmeticulous/api@2.294.0
  - @alwaysmeticulous/common@2.293.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.294.0
  - @alwaysmeticulous/client@2.294.0
  - @alwaysmeticulous/downloading-helpers@2.294.0
  - @alwaysmeticulous/record@2.294.0
  - @alwaysmeticulous/remote-replay-launcher@2.294.0
  - @alwaysmeticulous/debug-workspace@2.294.0

## 2.293.1

### Patch Changes

- Updated dependencies [[`fd3f997`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/fd3f997d816df92aba010834e1da79383dbb62a9)]:
  - @alwaysmeticulous/client@2.293.1
  - @alwaysmeticulous/debug-workspace@2.293.1
  - @alwaysmeticulous/downloading-helpers@2.293.1
  - @alwaysmeticulous/remote-replay-launcher@2.293.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.293.1

## 2.293.0

### Minor Changes

- [#1219](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1219) [`762b5c7`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/762b5c7aa30b9f031164b5fb1594d79d313a5ce4) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - feat(cli): add agent JS coverage commands and resolve test runs by commit

### Patch Changes

- [#1219](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1219) [`762b5c7`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/762b5c7aa30b9f031164b5fb1594d79d313a5ce4) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - feat(cli): add agent JS coverage commands and resolve test runs by commit

- Updated dependencies [[`762b5c7`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/762b5c7aa30b9f031164b5fb1594d79d313a5ce4), [`762b5c7`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/762b5c7aa30b9f031164b5fb1594d79d313a5ce4)]:
  - @alwaysmeticulous/client@2.293.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.293.0
  - @alwaysmeticulous/remote-replay-launcher@2.293.0
  - @alwaysmeticulous/downloading-helpers@2.293.0
  - @alwaysmeticulous/debug-workspace@2.293.0
  - @alwaysmeticulous/sdk-bundles-api@2.293.0
  - @alwaysmeticulous/tunnels-client@2.293.0
  - @alwaysmeticulous/common@2.293.0
  - @alwaysmeticulous/record@2.293.0
  - @alwaysmeticulous/sentry@2.293.0
  - @alwaysmeticulous/api@2.293.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1

## 2.292.1

### Patch Changes

- Updated dependencies [[`a5d44cc`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/a5d44cc0339c1609ab9c3b529a57d1bddce3d74f)]:
  - @alwaysmeticulous/api@2.292.1
  - @alwaysmeticulous/client@2.292.1
  - @alwaysmeticulous/common@2.290.3
  - @alwaysmeticulous/downloading-helpers@2.292.1
  - @alwaysmeticulous/record@2.292.1
  - @alwaysmeticulous/remote-replay-launcher@2.292.1
  - @alwaysmeticulous/sdk-bundles-api@2.292.1
  - @alwaysmeticulous/debug-workspace@2.292.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.292.1
  - @alwaysmeticulous/replay-debugger-ui@2.283.1

## 2.292.0

### Patch Changes

- Updated dependencies [[`654879d`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/654879d3b68ccd9a63d65ce5e16c100279dbd6ec), [`c99a4bb`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/c99a4bb037128e0ed93622045438ebd7cd5fdfa5)]:
  - @alwaysmeticulous/api@2.292.0
  - @alwaysmeticulous/sdk-bundles-api@2.292.0
  - @alwaysmeticulous/client@2.292.0
  - @alwaysmeticulous/common@2.290.3
  - @alwaysmeticulous/downloading-helpers@2.292.0
  - @alwaysmeticulous/record@2.292.0
  - @alwaysmeticulous/remote-replay-launcher@2.292.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.292.0
  - @alwaysmeticulous/debug-workspace@2.292.0

## 2.291.2

### Patch Changes

- Updated dependencies [[`5dcad4e`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/5dcad4ee98e0ba43943f709f8d9205fb934f8a5b)]:
  - @alwaysmeticulous/sdk-bundles-api@2.291.2
  - @alwaysmeticulous/api@2.291.2
  - @alwaysmeticulous/common@2.290.3
  - @alwaysmeticulous/replay-debugger-ui@2.283.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.291.2
  - @alwaysmeticulous/client@2.291.2
  - @alwaysmeticulous/downloading-helpers@2.291.2
  - @alwaysmeticulous/record@2.291.2
  - @alwaysmeticulous/remote-replay-launcher@2.291.2
  - @alwaysmeticulous/debug-workspace@2.291.2

## 2.291.1

### Patch Changes

- Updated dependencies [[`dcda697`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/dcda69796a14164f6bf6d5cd3cd52d889d9881cd)]:
  - @alwaysmeticulous/record@2.291.1

## 2.291.0

### Minor Changes

- [#1206](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1206) [`a3fc01f`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/a3fc01fdb82cbe659c1e0969b4ab7a4d237fa04b) Thanks [@Genora51](https://github.com/Genora51)! - Inject worker network recorder into web workers when recording via CLI

### Patch Changes

- Updated dependencies [[`a3fc01f`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/a3fc01fdb82cbe659c1e0969b4ab7a4d237fa04b)]:
  - @alwaysmeticulous/client@2.291.0
  - @alwaysmeticulous/record@2.291.0
  - @alwaysmeticulous/debug-workspace@2.291.0
  - @alwaysmeticulous/downloading-helpers@2.291.0
  - @alwaysmeticulous/remote-replay-launcher@2.291.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.291.0

## 2.290.3

### Patch Changes

- Updated dependencies [[`09b9e8b`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/09b9e8bcd3b613fac3afcf778365d63051d8e557)]:
  - @alwaysmeticulous/common@2.290.3
  - @alwaysmeticulous/client@2.290.3
  - @alwaysmeticulous/debug-workspace@2.290.3
  - @alwaysmeticulous/downloading-helpers@2.290.3
  - @alwaysmeticulous/record@2.290.3
  - @alwaysmeticulous/remote-replay-launcher@2.290.3
  - @alwaysmeticulous/replay-orchestrator-launcher@2.290.3
  - @alwaysmeticulous/sentry@2.290.3
  - @alwaysmeticulous/tunnels-client@2.290.3

## 2.290.2

### Patch Changes

- Updated dependencies [[`d34feed`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/d34feed457cb7200f0deb98c64f239f144b9119f)]:
  - @alwaysmeticulous/api@2.290.2
  - @alwaysmeticulous/client@2.290.2
  - @alwaysmeticulous/common@2.287.1
  - @alwaysmeticulous/downloading-helpers@2.290.2
  - @alwaysmeticulous/record@2.290.2
  - @alwaysmeticulous/remote-replay-launcher@2.290.2
  - @alwaysmeticulous/sdk-bundles-api@2.290.2
  - @alwaysmeticulous/debug-workspace@2.290.2
  - @alwaysmeticulous/replay-orchestrator-launcher@2.290.2
  - @alwaysmeticulous/replay-debugger-ui@2.283.1

## 2.290.0

### Minor Changes

- [#1195](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1195) [`a1b7cbe`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/a1b7cbe49fae94621b9a2c9542c8d30cfbc06919) Thanks [@phreppo](https://github.com/phreppo)! - Add the `@alwaysmeticulous/custom-checks` package for writing custom check scripts: `findTestRunByCommitAndWaitForCompletion` / `findTestRunByIdAndWaitForCompletion`, `getSnapshotsFromTestRun`, and `reportCustomCheckResults`. The custom-check helpers (and `getSnapshotsFromTestRun`) move out of `@alwaysmeticulous/client` into this package, and the deprecated `plugins` CLI command is removed.

### Patch Changes

- Updated dependencies [[`a1b7cbe`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/a1b7cbe49fae94621b9a2c9542c8d30cfbc06919)]:
  - @alwaysmeticulous/api@2.290.0
  - @alwaysmeticulous/client@2.290.0
  - @alwaysmeticulous/common@2.287.1
  - @alwaysmeticulous/downloading-helpers@2.290.0
  - @alwaysmeticulous/record@2.290.0
  - @alwaysmeticulous/remote-replay-launcher@2.290.0
  - @alwaysmeticulous/sdk-bundles-api@2.290.0
  - @alwaysmeticulous/debug-workspace@2.290.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.290.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1

## 2.289.2

### Patch Changes

- Updated dependencies [[`8731225`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/8731225adb4cf22c9d1341972583931369c17882)]:
  - @alwaysmeticulous/client@2.289.2
  - @alwaysmeticulous/debug-workspace@2.289.2
  - @alwaysmeticulous/downloading-helpers@2.289.2
  - @alwaysmeticulous/remote-replay-launcher@2.289.2
  - @alwaysmeticulous/replay-orchestrator-launcher@2.289.2

## 2.289.1

### Patch Changes

- [#1192](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1192) [`c22df85`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/c22df8563fd645f56149c1fae68a3e53e17f7fef) Thanks [@phreppo](https://github.com/phreppo)! - Custom check execution errors are now reported for the run as a whole rather than per check: `CustomCheckVerdict` no longer includes `execution-error` (a verdict is only `pass | warn | fail`). A check that fails to run is surfaced as a run-level execution error instead of a per-check verdict.

- Updated dependencies [[`c22df85`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/c22df8563fd645f56149c1fae68a3e53e17f7fef)]:
  - @alwaysmeticulous/api@2.289.1
  - @alwaysmeticulous/client@2.289.1
  - @alwaysmeticulous/common@2.287.1
  - @alwaysmeticulous/downloading-helpers@2.289.1
  - @alwaysmeticulous/record@2.289.1
  - @alwaysmeticulous/remote-replay-launcher@2.289.1
  - @alwaysmeticulous/sdk-bundles-api@2.289.1
  - @alwaysmeticulous/debug-workspace@2.289.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.289.1
  - @alwaysmeticulous/replay-debugger-ui@2.283.1

## 2.289.0

### Patch Changes

- Updated dependencies [[`966e0b0`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/966e0b0e110442a552aa0937c0570db7defd38a8), [`e7c39ab`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/e7c39abba7700fc3fb835e96602bb088498a3e81), [`3052822`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/3052822a4684a866f4feba10129757839c0ce844)]:
  - @alwaysmeticulous/client@2.289.0
  - @alwaysmeticulous/debug-workspace@2.289.0
  - @alwaysmeticulous/downloading-helpers@2.289.0
  - @alwaysmeticulous/remote-replay-launcher@2.289.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.289.0

## 2.288.2

### Patch Changes

- [#1185](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1185) [`f4d81ea`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/f4d81eaca1ad45e0d9366d9021492cb1e5c2b323) Thanks [@phreppo](https://github.com/phreppo)! - Add support for authoring and locally running custom check plugins: custom check authoring types in `@alwaysmeticulous/api`, a `getSnapshotsFromTestRun` client API, and a `meticulous plugins execute-custom-check-locally` CLI command that runs a custom check plugin against the snapshots of a test run.

- Updated dependencies [[`f4d81ea`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/f4d81eaca1ad45e0d9366d9021492cb1e5c2b323)]:
  - @alwaysmeticulous/api@2.288.2
  - @alwaysmeticulous/client@2.288.2
  - @alwaysmeticulous/common@2.287.1
  - @alwaysmeticulous/downloading-helpers@2.288.2
  - @alwaysmeticulous/record@2.288.2
  - @alwaysmeticulous/remote-replay-launcher@2.288.2
  - @alwaysmeticulous/sdk-bundles-api@2.288.2
  - @alwaysmeticulous/debug-workspace@2.288.2
  - @alwaysmeticulous/replay-orchestrator-launcher@2.288.2
  - @alwaysmeticulous/replay-debugger-ui@2.283.1

## 2.288.1

### Patch Changes

- Updated dependencies [[`4e97f21`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/4e97f216670021a925f8beac64657985180a6edc)]:
  - @alwaysmeticulous/downloading-helpers@2.288.1
  - @alwaysmeticulous/client@2.288.1
  - @alwaysmeticulous/debug-workspace@2.288.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.288.1
  - @alwaysmeticulous/remote-replay-launcher@2.288.1

## 2.288.0

### Patch Changes

- Updated dependencies [[`87dde72`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/87dde72040ec16638df12d3914c58a48f2d5a39b)]:
  - @alwaysmeticulous/api@2.288.0
  - @alwaysmeticulous/client@2.288.0
  - @alwaysmeticulous/common@2.287.1
  - @alwaysmeticulous/downloading-helpers@2.288.0
  - @alwaysmeticulous/record@2.288.0
  - @alwaysmeticulous/remote-replay-launcher@2.288.0
  - @alwaysmeticulous/sdk-bundles-api@2.288.0
  - @alwaysmeticulous/debug-workspace@2.288.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.288.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1

## 2.287.2

### Patch Changes

- Updated dependencies [[`3020c53`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/3020c53115e1bc39d89dab43f7f440d0b782a047)]:
  - @alwaysmeticulous/record@2.287.2

## 2.287.1

### Patch Changes

- [#1176](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1176) [`57dddad`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/57dddad0861feb9f0bfc8947621106298cfe36b7) Thanks [@Genora51](https://github.com/Genora51)! - Auto-detect BitBucket SHAs

- Updated dependencies [[`57dddad`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/57dddad0861feb9f0bfc8947621106298cfe36b7)]:
  - @alwaysmeticulous/common@2.287.1
  - @alwaysmeticulous/client@2.287.1
  - @alwaysmeticulous/debug-workspace@2.287.1
  - @alwaysmeticulous/downloading-helpers@2.287.1
  - @alwaysmeticulous/record@2.287.1
  - @alwaysmeticulous/remote-replay-launcher@2.287.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.287.1
  - @alwaysmeticulous/sentry@2.287.1
  - @alwaysmeticulous/tunnels-client@2.287.1

## 2.287.0

### Patch Changes

- Updated dependencies [[`64c6ddf`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/64c6ddf344dad3faff6841e1582f10f5f8a9fe50), [`17dc189`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/17dc189dbe222d15a08cd9b52dffe60c819a8d15), [`0716b8f`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/0716b8f47b220d306b12baba896bdb8d4c1db073)]:
  - @alwaysmeticulous/sdk-bundles-api@2.287.0
  - @alwaysmeticulous/debug-workspace@2.287.0
  - @alwaysmeticulous/downloading-helpers@2.287.0
  - @alwaysmeticulous/common@2.283.1
  - @alwaysmeticulous/replay-debugger-ui@2.283.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.287.0

## 2.286.0

### Patch Changes

- Updated dependencies [[`66b4e0b`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/66b4e0b1699cc34b2387369e73939340599c5963)]:
  - @alwaysmeticulous/api@2.286.0
  - @alwaysmeticulous/client@2.286.0
  - @alwaysmeticulous/common@2.283.1
  - @alwaysmeticulous/downloading-helpers@2.286.0
  - @alwaysmeticulous/record@2.286.0
  - @alwaysmeticulous/remote-replay-launcher@2.286.0
  - @alwaysmeticulous/sdk-bundles-api@2.286.0
  - @alwaysmeticulous/debug-workspace@2.286.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.286.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1

## 2.285.2

### Patch Changes

- Updated dependencies [[`7d62b67`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/7d62b6701defc5eefbd6cf82c55336a930047d71)]:
  - @alwaysmeticulous/api@2.285.2
  - @alwaysmeticulous/client@2.285.2
  - @alwaysmeticulous/common@2.283.1
  - @alwaysmeticulous/downloading-helpers@2.285.2
  - @alwaysmeticulous/record@2.285.2
  - @alwaysmeticulous/remote-replay-launcher@2.285.2
  - @alwaysmeticulous/sdk-bundles-api@2.285.2
  - @alwaysmeticulous/debug-workspace@2.285.2
  - @alwaysmeticulous/replay-orchestrator-launcher@2.285.2
  - @alwaysmeticulous/replay-debugger-ui@2.283.1

## 2.285.1

### Patch Changes

- Updated dependencies [[`9b320d5`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/9b320d5f8702ceb25fa1a4a2c4858b713d1e7efe)]:
  - @alwaysmeticulous/api@2.285.1
  - @alwaysmeticulous/client@2.285.1
  - @alwaysmeticulous/common@2.283.1
  - @alwaysmeticulous/downloading-helpers@2.285.1
  - @alwaysmeticulous/record@2.285.1
  - @alwaysmeticulous/remote-replay-launcher@2.285.1
  - @alwaysmeticulous/sdk-bundles-api@2.285.1
  - @alwaysmeticulous/debug-workspace@2.285.1
  - @alwaysmeticulous/replay-orchestrator-launcher@2.285.1
  - @alwaysmeticulous/replay-debugger-ui@2.283.1

## 2.285.0

### Patch Changes

- Updated dependencies [[`9054b12`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/9054b12895986720514eb19db4445165ce627d03)]:
  - @alwaysmeticulous/api@2.285.0
  - @alwaysmeticulous/client@2.285.0
  - @alwaysmeticulous/common@2.283.1
  - @alwaysmeticulous/downloading-helpers@2.285.0
  - @alwaysmeticulous/record@2.285.0
  - @alwaysmeticulous/remote-replay-launcher@2.285.0
  - @alwaysmeticulous/sdk-bundles-api@2.285.0
  - @alwaysmeticulous/debug-workspace@2.285.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.285.0
  - @alwaysmeticulous/replay-debugger-ui@2.283.1

## 2.284.0

### Minor Changes

- [#1144](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1144) [`60154f4`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/60154f4e5a901423bf28e3deb37f5a6164d83ad3) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - cli: route all commands through unified OAuth-aware auth flow

### Patch Changes

- Updated dependencies [[`60154f4`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/60154f4e5a901423bf28e3deb37f5a6164d83ad3)]:
  - @alwaysmeticulous/client@2.284.0
  - @alwaysmeticulous/debug-workspace@2.284.0
  - @alwaysmeticulous/downloading-helpers@2.284.0
  - @alwaysmeticulous/remote-replay-launcher@2.284.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.284.0

## 2.283.2

### Patch Changes

- Updated dependencies [[`f3d6a9a`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/f3d6a9a15fe058614ee1ad9be13ec3c18165e874)]:
  - @alwaysmeticulous/sentry@2.283.2

## 2.283.1

### Patch Changes

- [#1149](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1149) [`15ec7cc`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/15ec7cc7012bd641a80a140773c76f69c030daf0) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Patched a potential security vulnerability

- Updated dependencies [[`15ec7cc`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/15ec7cc7012bd641a80a140773c76f69c030daf0)]:
  - @alwaysmeticulous/replay-orchestrator-launcher@2.283.1
  - @alwaysmeticulous/remote-replay-launcher@2.283.1
  - @alwaysmeticulous/downloading-helpers@2.283.1
  - @alwaysmeticulous/replay-debugger-ui@2.283.1
  - @alwaysmeticulous/debug-workspace@2.283.1
  - @alwaysmeticulous/sdk-bundles-api@2.283.1
  - @alwaysmeticulous/tunnels-client@2.283.1
  - @alwaysmeticulous/client@2.283.1
  - @alwaysmeticulous/common@2.283.1
  - @alwaysmeticulous/record@2.283.1
  - @alwaysmeticulous/sentry@2.283.1
  - @alwaysmeticulous/api@2.283.1

## 2.283.0

### Minor Changes

- [#1147](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1147) [`12511ae`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/12511aed67975eb8771e2d4e79bdcf435aad4399) Thanks [@linpengzhang](https://github.com/linpengzhang)! - `ci upload-assets` and `ci upload-container`: `--waitForTestRunToComplete` is only allowed when Meticulous is run from a local branch checkout—pass `--repoDirectory`, or both `--baseSha` and `--gitDiffOutput`. Invocations that only pass `--commitSha` must omit the wait flag (previously they could pass validation and then block until the test run left an in-progress state).

### Patch Changes

- Updated dependencies [[`0806546`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/0806546254d3e63167b7406dc1cf8483a06c4003), [`d0641e5`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/d0641e50d615ad917d1e1963fd6f5466e741ebc0), [`ae0f8ce`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/ae0f8cef9af0025abdd41a46427a5956b84d7964)]:
  - @alwaysmeticulous/debug-workspace@2.283.0
  - @alwaysmeticulous/client@2.283.0
  - @alwaysmeticulous/downloading-helpers@2.283.0
  - @alwaysmeticulous/remote-replay-launcher@2.283.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.283.0

## 2.282.0

### Minor Changes

- [#1141](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1141) [`670d0de`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/670d0de43e29329e403880c74b22eefb7c2cc879) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - debug-workspace: lean down agent workspaces and conditional CLAUDE.md

### Patch Changes

- Updated dependencies [[`670d0de`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/670d0de43e29329e403880c74b22eefb7c2cc879)]:
  - @alwaysmeticulous/downloading-helpers@2.282.0
  - @alwaysmeticulous/debug-workspace@2.282.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.282.0

## 2.281.0

### Patch Changes

- Updated dependencies [[`f6f780e`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/f6f780ebd294643d3d0f659187af4b4e624477aa)]:
  - @alwaysmeticulous/debug-workspace@2.281.0
  - @alwaysmeticulous/client@2.281.0
  - @alwaysmeticulous/downloading-helpers@2.281.0
  - @alwaysmeticulous/remote-replay-launcher@2.281.0
  - @alwaysmeticulous/replay-orchestrator-launcher@2.281.0

## 2.280.1

### Patch Changes

- [#1135](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1135) [`22e3673`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/22e367398ee6ddcba1de4f5da963e0711ea4d5fa) Thanks [@Genora51](https://github.com/Genora51)! - Add --onlyReplaySessionsInTestsFile to ci run-local
