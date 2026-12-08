# @alwaysmeticulous/client

## 3.18.0

### Minor Changes

- [#20861](https://github.com/alwaysmeticulous/meticulous/pull/20861) [`bb95098`](https://github.com/alwaysmeticulous/meticulous/commit/bb950989395be4c7db88e9235b51be3e63af546d) Thanks [@alexivanov](https://github.com/alexivanov)! - `ci upload-container` can now find companion assets inside the uploaded image when none are given. Today it recognises a built Next.js app (`.next/BUILD_ID`) and serves its `.next/static` for `^<basePath>/_next/static/`. It only does so for projects where Meticulous has turned this on (`autoDetectCompanionAssets` in the `registry/auth` response, which older backends don't send). Pass `--no-autoDetectCompanionAssets` (or `autoDetectCompanionAssets: false` to `uploadContainer`) to opt out. Explicit `--companionAssets*` flags still take precedence. If detection or the extra upload fails, the container is uploaded without companion assets, as before.

- [#20778](https://github.com/alwaysmeticulous/meticulous/pull/20778) [`e2d7232`](https://github.com/alwaysmeticulous/meticulous/commit/e2d7232b9562f363d7337d349daf54c7f2db27cd) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `HarResponse` has a new optional `_bodyComplete` field: `true` when the recorder read the response body to its end, `false` when `content.text` holds only part of it (the request was aborted or failed mid-body, or the response was still streaming), and absent for responses recorded before the field existed. `RecordedRequestDocument.response` from `getRecordedRequest` carries the same field.

### Patch Changes

- [#20717](https://github.com/alwaysmeticulous/meticulous/pull/20717) [`13df24c`](https://github.com/alwaysmeticulous/meticulous/commit/13df24cb67873dd91f65de48bff118761c5ee06e) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add an optional `via` to `AgentSwarmMemoryUse`, set to `"grep"` when an agent cited an entry it only saw in a `memory__grep` result, and an optional `grepHits` to `AgentSwarmMemoryAgentFeedback`: the entries the agent's `memory__grep` calls showed.

- [#20741](https://github.com/alwaysmeticulous/meticulous/pull/20741) [`c143673`](https://github.com/alwaysmeticulous/meticulous/commit/c1436730f432de54e61b3b2087505565fc5190e2) Thanks [@OCzarnecki](https://github.com/OCzarnecki)! - `AgenticRunMockFallback.liveAttempt` gains an optional `report`: the full report of the blocked live-backend attempt that a completed mocked retry replaced.

- Updated dependencies [[`57344a0`](https://github.com/alwaysmeticulous/meticulous/commit/57344a08ea70d86dc90c0f9a5df432382a5bcfe6), [`e2d7232`](https://github.com/alwaysmeticulous/meticulous/commit/e2d7232b9562f363d7337d349daf54c7f2db27cd), [`b4ba136`](https://github.com/alwaysmeticulous/meticulous/commit/b4ba1363b07231188be36c8197705dd948e275c2), [`b4ba136`](https://github.com/alwaysmeticulous/meticulous/commit/b4ba1363b07231188be36c8197705dd948e275c2)]:
  - @alwaysmeticulous/api@3.18.0
  - @alwaysmeticulous/common@3.18.0

## 3.17.0

### Minor Changes

- [#20115](https://github.com/alwaysmeticulous/meticulous/pull/20115) [`3132a40`](https://github.com/alwaysmeticulous/meticulous/commit/3132a4001527a5e1532ec55796bac74b2e91261d) Thanks [@dennysem](https://github.com/dennysem)! - `ci agent-test` can launch the full-stack Agent swarm with `--fullStackConfig` (inline YAML or JSON) or `--fullStackConfigFile`: the container's components, the services such as a database to start beside them, and how their outbound calls are handled. It needs `--localImageTag` or the `--deploymentId` of an uploaded container, and can't be combined with `--backendUrl`, `--enableLocalMocks` or `--previewUrlAgentSwarm`. Its runs are a third Agent swarm kind, `full-stack`, reported apart from the regular and preview URL runs: `agent agent-swarm-run` and `agent agent-swarm-run-case` take `--swarmKind full-stack`, and the client's `AgentSwarmRunKind` gains `"full-stack"`. The launch API's `container` and `deployment` app targets gain an optional `fullStack`, and a server that runs it answers with `swarmKind: "full-stack"`; the CLI warns when a server that predates full-stack runs launched a regular run instead. Older clients send no config, so their launches are unchanged; an older CLI reads a full-stack run as it reads a regular one, apart from the `swarmKind` it prints.

- [#20736](https://github.com/alwaysmeticulous/meticulous/pull/20736) [`439430c`](https://github.com/alwaysmeticulous/meticulous/commit/439430cba36cdd176726ce12af73c04065148312) Thanks [@OCzarnecki](https://github.com/OCzarnecki)! - `ci agent-test` takes `--neverFallBackToLocalMocks`: every Agent swarm case stays on the live backend, so a case that gets blocked on it (for example by a backend setup issue) stays blocked instead of retrying against mocked API responses. Without it, the project's Agent swarm setting decides, as before. The launch API and `generateSessions` gain an optional `mockFallback` that overrides that setting for the launch; older clients don't send it, so their launches are unchanged.

- [#20146](https://github.com/alwaysmeticulous/meticulous/pull/20146) [`d397920`](https://github.com/alwaysmeticulous/meticulous/commit/d39792068a6920317746a4797ab5a6fa87479f3d) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - A failed request's error no longer carries the request's headers and body in `config`, only its `url` and `method`, so logging the error can't print the API token.

- [#20235](https://github.com/alwaysmeticulous/meticulous/pull/20235) [`acb8e32`](https://github.com/alwaysmeticulous/meticulous/commit/acb8e3266c49f4a69fcc894c786568d80a4d8444) Thanks [@Genora51](https://github.com/Genora51)! - Add `"donor-matched"` and `"donor-overlaid"` to `MatchIndexSummary["decision"]` so timeline summaries can distinguish requests answered or overlaid from another recorded session's response. Existing clients continue to ignore unknown decision strings cleanly.

- [#20526](https://github.com/alwaysmeticulous/meticulous/pull/20526) [`36ebb8a`](https://github.com/alwaysmeticulous/meticulous/commit/36ebb8a38416f6d0708eb03e6f094ae82bf82109) Thanks [@calebgcc](https://github.com/calebgcc)! - `searchRecordedRequests` accepts optional `match: "endpoint"` and `operationName`, which also list recordings of the same endpoint or GraphQL operation whatever their body, after every exact and near match. Matches gain optional `matchTier`, `recordedAt` and `requestFeatures`. Callers that send neither field get the same results as before, and older backends ignore them.

### Patch Changes

- [#20181](https://github.com/alwaysmeticulous/meticulous/pull/20181) [`ca7628f`](https://github.com/alwaysmeticulous/meticulous/commit/ca7628f4da38c6f891551482ea1a226dc509d040) Thanks [@sesajad](https://github.com/sesajad)! - Allow TOTP reservation and cancellation requests to identify a single reservation within a run.

- [#20324](https://github.com/alwaysmeticulous/meticulous/pull/20324) [`f521db9`](https://github.com/alwaysmeticulous/meticulous/commit/f521db925c822618b057dd90ca46f886bf6a02dc) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add an optional `acceptedSeq` to `AgentSwarmMemoryProposedEdit`: the edit's position among every edit an Agent swarm run accepted.

- [#20187](https://github.com/alwaysmeticulous/meticulous/pull/20187) [`b94f9bc`](https://github.com/alwaysmeticulous/meticulous/commit/b94f9bc8cd37422db7e4ca9e412b04cd98b82c44) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add an optional `includePreplanProgress` option to `getAgenticChangeAnalysis`, which asks for the new optional `preplanProgress` (`before_suite`, `suite` or `preplan_written`) on the `processing` variant of `GetAgenticChangeAnalysisResponse`.

- [#20162](https://github.com/alwaysmeticulous/meticulous/pull/20162) [`ed57bf1`](https://github.com/alwaysmeticulous/meticulous/commit/ed57bf1f8d9073e1498615d57a9dfdf08062dca7) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add an optional `includePreplanRefreshStatus` option to `getAgenticChangeAnalysis`, which asks for the new optional `preplanRefreshRunning` on the `ready` variant of `GetAgenticChangeAnalysisResponse`.

- [#20250](https://github.com/alwaysmeticulous/meticulous/pull/20250) [`6bb9766`](https://github.com/alwaysmeticulous/meticulous/commit/6bb97667179ed0140a856d42c1577bbf173665d4) Thanks [@sesajad](https://github.com/sesajad)! - Add optional case relevance to `AgenticRunProjectFilesCase` for relevance-normalized project-files usage feedback.

- [#20592](https://github.com/alwaysmeticulous/meticulous/pull/20592) [`62ebdfb`](https://github.com/alwaysmeticulous/meticulous/commit/62ebdfbd4c0b09b5c8e73c751931de4715da418c) Thanks [@narobertson42](https://github.com/narobertson42)! - The published packages no longer include compiled tests, and the CLI no longer ships its source maps, which shrinks the CLI download by about a third.

- [#20167](https://github.com/alwaysmeticulous/meticulous/pull/20167) [`138b98c`](https://github.com/alwaysmeticulous/meticulous/commit/138b98cc68746fb715ff39167b94728c40ef63b6) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Download recorded session data zstd-compressed on Node 22.15 and later: about 40% fewer bytes than gzip and faster to decode. Older Node keeps requesting gzip. Adds `decompressZstd` to `@alwaysmeticulous/common`.

- Updated dependencies [[`3132a40`](https://github.com/alwaysmeticulous/meticulous/commit/3132a4001527a5e1532ec55796bac74b2e91261d), [`cf377f3`](https://github.com/alwaysmeticulous/meticulous/commit/cf377f321e6450899784fbe443d233b547bd963c), [`9b6568d`](https://github.com/alwaysmeticulous/meticulous/commit/9b6568d3feea5e74bba372410665eb7c3356a65c), [`62ebdfb`](https://github.com/alwaysmeticulous/meticulous/commit/62ebdfbd4c0b09b5c8e73c751931de4715da418c), [`138b98c`](https://github.com/alwaysmeticulous/meticulous/commit/138b98cc68746fb715ff39167b94728c40ef63b6)]:
  - @alwaysmeticulous/api@3.17.0
  - @alwaysmeticulous/common@3.17.0
  - @alwaysmeticulous/agent-traces@3.17.0

## 3.16.0

### Patch Changes

- [#20096](https://github.com/alwaysmeticulous/meticulous/pull/20096) [`3a948ee`](https://github.com/alwaysmeticulous/meticulous/commit/3a948eee2284b2a3c458a47e38480791abce218e) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Honour a request `timeout` longer than 5 minutes. Undici's default headers and body timeouts used to fail such requests after 5 minutes with `fetch failed`, and the client then retried them.

- [#19899](https://github.com/alwaysmeticulous/meticulous/pull/19899) [`5e66920`](https://github.com/alwaysmeticulous/meticulous/commit/5e66920a34c2ba6999b24b02182048b727143fac) Thanks [@sesajad](https://github.com/sesajad)! - Allow deployment source-map ingestion to request one packed source-map bundle upload.

- [#19930](https://github.com/alwaysmeticulous/meticulous/pull/19930) [`6d14662`](https://github.com/alwaysmeticulous/meticulous/commit/6d146623f4fd070ed914b52f1f746a9abf63458e) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Expose optional `traceUrl` on `AgenticChangeAnalysisPreplanResult` (returned in `GetAgenticChangeAnalysisResponse.preplan`).

- [#19936](https://github.com/alwaysmeticulous/meticulous/pull/19936) [`4308a6c`](https://github.com/alwaysmeticulous/meticulous/commit/4308a6c0b4ccc85bbdd868272e7cd2649fb8b800) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add `AgenticRunPreplanDecision`, `AgenticRunPreplanTrace`, and `AgenticRunTraces.preplan` types for push-time pre-plan traces and direct-execution decisions.

- [#19855](https://github.com/alwaysmeticulous/meticulous/pull/19855) [`fb8cdd8`](https://github.com/alwaysmeticulous/meticulous/commit/fb8cdd8e73458ef3e8425fe51834401d7244fb5a) Thanks [@phreppo](https://github.com/phreppo)! - `downloadProjectDeployment` takes an optional `allowRepackedChunks`, letting callers that serve chunked deployments receive a large single-archive upload as chunks.

- Updated dependencies [[`83a6095`](https://github.com/alwaysmeticulous/meticulous/commit/83a60955f076ee766901a221c47a230f2a87aa5d), [`e82b7d7`](https://github.com/alwaysmeticulous/meticulous/commit/e82b7d77bce93c4beffac7d1282e9657136dea78), [`939d046`](https://github.com/alwaysmeticulous/meticulous/commit/939d046812b2185be59d669be6871d99c37d2b21), [`3a948ee`](https://github.com/alwaysmeticulous/meticulous/commit/3a948eee2284b2a3c458a47e38480791abce218e), [`ade2be9`](https://github.com/alwaysmeticulous/meticulous/commit/ade2be9591a4c9ef79e0a45c60c7f0a397ac649a), [`c560b8d`](https://github.com/alwaysmeticulous/meticulous/commit/c560b8d7813b9f6ece919203c2788d6b5cdb250f), [`fb8cdd8`](https://github.com/alwaysmeticulous/meticulous/commit/fb8cdd8e73458ef3e8425fe51834401d7244fb5a), [`d53d432`](https://github.com/alwaysmeticulous/meticulous/commit/d53d4323e041ce295f39ae155d22e3f203839e7e), [`7c892ee`](https://github.com/alwaysmeticulous/meticulous/commit/7c892ee19bb9a0eaea997afcf15a4230f7b93e48)]:
  - @alwaysmeticulous/api@3.16.0
  - @alwaysmeticulous/agent-traces@3.16.0
  - @alwaysmeticulous/common@3.16.0

## 3.15.0

### Patch Changes

- [#19450](https://github.com/alwaysmeticulous/meticulous/pull/19450) [`c99a795`](https://github.com/alwaysmeticulous/meticulous/commit/c99a79590787f29df47c4b292d45bdced5e35b09) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add `flowLineageId`, `relevanceToPR`, and `relevanceReason` fields to Agent swarm result types.

- [#19461](https://github.com/alwaysmeticulous/meticulous/pull/19461) [`b63f75b`](https://github.com/alwaysmeticulous/meticulous/commit/b63f75b235f9bd10467104451b438989c14c8702) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add `"skipped-relevance"` to `AGENTIC_RUN_CRITICAL_FLOW_REPAIR_ACTIONS`.

- [#19822](https://github.com/alwaysmeticulous/meticulous/pull/19822) [`3e3197d`](https://github.com/alwaysmeticulous/meticulous/commit/3e3197dc71dca28f2cfa179b76b6be6c47708cd6) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Allow `getSessions` to take an optional `signal` that aborts the request.

## 3.14.1

### Patch Changes

- [#19679](https://github.com/alwaysmeticulous/meticulous/pull/19679) [`ebbc88f`](https://github.com/alwaysmeticulous/meticulous/commit/ebbc88f9fa172219229c4173758fe6b8e9853bb8) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `meticulous agent swarm-local` shows any warnings the backend returns when it creates the run, such as a run started with a project API token not getting the project's shared login settings. The client adds `warnings` to `CreateConnectedAgentSwarmRunResponse`.

## 3.14.0

### Minor Changes

- [#19491](https://github.com/alwaysmeticulous/meticulous/pull/19491) [`3faeb3e`](https://github.com/alwaysmeticulous/meticulous/commit/3faeb3e0e625e0dd3d2f7b593be914a330ff99c3) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Connected Agent swarm runs: `AgenticRunMetadata.executionEnvironment` may be `"connected"`, with `local` describing such runs too.

- [#19490](https://github.com/alwaysmeticulous/meticulous/pull/19490) [`b7cb1c8`](https://github.com/alwaysmeticulous/meticulous/commit/b7cb1c8b7a3f84288effdeef3c1b2d9039234fe9) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add `meticulous agent swarm-local`, a hidden preview command that runs Agent swarm in the cloud against an app served on this machine. `--appUrl` must be on localhost, a `*.localhost` name, 127.0.0.1 or `[::1]`. It checks the login, project and app first, creates a connected run, then serves the run's source requests from the local checkout and forwards the cloud browser's connections to the app's port and each `--allowPort` (loopback only, plus `--allowHost` names that resolve to loopback) until the run ends. It exits 0 when every flow passed, 1 when any failed, 2 when any was blocked, the run didn't finish or it couldn't start yet (another connected run starting on the project, a connected-run limit reached, or the service briefly unavailable), and 3 for usage and preflight errors; `--json` prints the final summary on stdout. The client adds `createConnectedAgentSwarmRun`; local-source adds `fileChangesLookupToJson` and `fileChangesLookupFromJson`.

- [#19483](https://github.com/alwaysmeticulous/meticulous/pull/19483) [`2f2d6d3`](https://github.com/alwaysmeticulous/meticulous/commit/2f2d6d3182d05559035f710be5ab0b7ac50ffe12) Thanks [@linpengzhang](https://github.com/linpengzhang)! - `AgenticRunCaseAdoption` gains an optional `testcaseId` naming the saved testcase a case started from, and its `runId` and `caseIndex` become optional because a case adopted from a saved testcase may not come from an earlier run. Results from cases adopted from an earlier run's case still set both; a consumer that reads `runId` or `caseIndex` should handle them being absent when `testcaseId` is set.

- [#19620](https://github.com/alwaysmeticulous/meticulous/pull/19620) [`2193dd3`](https://github.com/alwaysmeticulous/meticulous/commit/2193dd38c315ff5b123e587fc840b8ad07d71b54) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add `getAgenticLoginSeed`, extend `AgenticResultArtifactKind` with `"login_seed"`, and accept an optional `signal` on `requestAgenticResultUpload`.

### Patch Changes

- [#19538](https://github.com/alwaysmeticulous/meticulous/pull/19538) [`2000f09`](https://github.com/alwaysmeticulous/meticulous/commit/2000f09673b96d6089a4c2a58ee0844c1811d4a0) Thanks [@alexivanov](https://github.com/alexivanov)! - Report the external hosts Agent swarm's egress policy blocked on purpose: `AgenticRunEvidence.blockedHosts` and `AgentSwarmRunEvidence.blockedHosts` (with the new `AgenticRunBlockedHost` and `AgenticRunBlockedResourceKind` types), and `runEvidence.blockedHosts[i]` lines in `meticulous agent agent-swarm-run-case`.

- [#19587](https://github.com/alwaysmeticulous/meticulous/pull/19587) [`d982743`](https://github.com/alwaysmeticulous/meticulous/commit/d982743b2eb5204595d48824688ad438fc65b67b) Thanks [@sesajad](https://github.com/sesajad)! - Add `AgenticRunProjectFilesUsage` (with `AgenticRunProjectFilesCase`, `AgenticRunProjectFilesRun` and `AgenticRunProjectFilesDiscovery`), the version 2 shape of an Agent swarm run's `project-files-usage.json`.

- [#17618](https://github.com/alwaysmeticulous/meticulous/pull/17618) [`7e2348c`](https://github.com/alwaysmeticulous/meticulous/commit/7e2348c8cda17b546bd6a226570d3f47efe50585) Thanks [@narobertson42](https://github.com/narobertson42)! - Add `requestDeploymentSourceMapArtifactUploads`, which presigns a batch of deployment source maps in one request.

- [#19604](https://github.com/alwaysmeticulous/meticulous/pull/19604) [`3e9c3a6`](https://github.com/alwaysmeticulous/meticulous/commit/3e9c3a66eb9daffda8014d6afbf52aa293120470) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Allow `isAgenticRunCancelled` to take an optional `signal` that aborts the request.

- [#19429](https://github.com/alwaysmeticulous/meticulous/pull/19429) [`0ad569b`](https://github.com/alwaysmeticulous/meticulous/commit/0ad569b7ca9e10c9cad9998a248126ed3d842790) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Allow `isAgenticRunCancelled` to pass an optional worker `role` query parameter.

## 3.13.0

### Minor Changes

- [#19322](https://github.com/alwaysmeticulous/meticulous/pull/19322) [`5fe16d8`](https://github.com/alwaysmeticulous/meticulous/commit/5fe16d8b03d5f913b80ba9bbe3644bc2d6675cbe) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Agent swarm: mark a blocked case whose failure already existed in the app before the pull request as an existing issue. The client adds an optional `existingIssue` to case summaries and case responses, `notCausedByChange` and `existingBug` to failure checks, and `notCausedByChange` to result cases and failures. `agent agent-swarm-run` adds a trailing `existingIssue` column, and `agent agent-swarm-run-case` prints `existingIssue`, `check.notCausedByChange` and `check.existingBug` when present.

- [#19281](https://github.com/alwaysmeticulous/meticulous/pull/19281) [`bd87e4b`](https://github.com/alwaysmeticulous/meticulous/commit/bd87e4bfe6cd39cac051a94bb1505edb8309ba7d) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add `searchAgentSwarmPriorCases` and `getAgentSwarmPriorCase`, which let an Agent swarm run find and load passing testcases that runs on other pull requests wrote and that were built on sessions relevant to the run's change, and the optional `adoptedFrom` field on `AgenticRunResultCase`, naming the earlier case a new case started from.

- [#19414](https://github.com/alwaysmeticulous/meticulous/pull/19414) [`aa45985`](https://github.com/alwaysmeticulous/meticulous/commit/aa459857c0dcc6598905dab18b471da43efe8557) Thanks [@Genora51](https://github.com/Genora51)! - Add CI OIDC token exchange support (`exchangeCiOidcToken`, `requestGitHubActionsOidcToken`, `resolveCiOidcAccessToken`), automatic CI OIDC fallback in `resolveAuthToken`, and the `meticulous auth exchange-oidc` CLI command.

- [#19321](https://github.com/alwaysmeticulous/meticulous/pull/19321) [`1df4b48`](https://github.com/alwaysmeticulous/meticulous/commit/1df4b488adb4ec7208a9687f66764541879fe1b4) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add the `flowReplay` result-artifact kind and `getAgenticFlowReplayResult` client helper for fetching the presigned download URL of a run's `flow_replay.json` artifact.

### Patch Changes

- [#19387](https://github.com/alwaysmeticulous/meticulous/pull/19387) [`621995e`](https://github.com/alwaysmeticulous/meticulous/commit/621995e8164a906309854992cbd156c454c13878) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add an optional `mockedBackend` flag to `AgenticRunResultCase` and `AgentSwarmCaseResponse` to mark live-backend cases that executed against recorded mocks (either mock-fallback retries or saved flows replayed on mocks), and update `agent agent-swarm-run` help text accordingly.

- Updated dependencies [[`de2cc89`](https://github.com/alwaysmeticulous/meticulous/commit/de2cc895954a433bbed46f54836bb70832370a24)]:
  - @alwaysmeticulous/api@3.13.0
  - @alwaysmeticulous/common@3.12.0

## 3.12.0

### Minor Changes

- [#18498](https://github.com/alwaysmeticulous/meticulous/pull/18498) [`c33311c`](https://github.com/alwaysmeticulous/meticulous/commit/c33311c4232a055597533aa2886724e2eda0156e) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add the optional `appLoadOverridesBySessionId` field to `AgenticRunResultCase`, with its `AgenticRunCaseAppLoadOverrides` type: for each cited session, the names of any request headers its run added to the app's document requests, and whether a script ran before the app's own. Older clients ignore the field.

- [#18503](https://github.com/alwaysmeticulous/meticulous/pull/18503) [`85f1b03`](https://github.com/alwaysmeticulous/meticulous/commit/85f1b03eaf928cb8cf88c590dfff1fce4864d24b) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add the optional `rewrittenAppResources` field to `AgenticRunCaseAppLoadOverrides`: the paths of the app's own scripts and stylesheets a session's run served edited. Older clients ignore the field.

- [#18147](https://github.com/alwaysmeticulous/meticulous/pull/18147) [`9079de3`](https://github.com/alwaysmeticulous/meticulous/commit/9079de36c071714371c8a78a609b991e4f2cc10d) Thanks [@dennysem](https://github.com/dennysem)! - Add `requestAgenticBackendSpansUploads`, which presigns uploads for the server spans of sessions an Agent swarm run recorded on a backend whose interceptor keeps them.

- [#19208](https://github.com/alwaysmeticulous/meticulous/pull/19208) [`f3b802f`](https://github.com/alwaysmeticulous/meticulous/commit/f3b802f5d88b02cff0c8c1b49fba3e55a58a0389) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add the optional `durationMs` field to `AgenticRunResultCase` for reporting per-case active execution duration in milliseconds.

- [#19211](https://github.com/alwaysmeticulous/meticulous/pull/19211) [`8d69b8c`](https://github.com/alwaysmeticulous/meticulous/commit/8d69b8c8a0c19921078d57d19fbb51a273a57210) Thanks [@alexivanov](https://github.com/alexivanov)! - Add the optional `explicitlyRequested` field to `AgenticRunResultCase`. It is `true` when an Agent swarm flow carries out a check the pull request description or the project's instructions explicitly asked for, such as an acceptance criterion; results show such a flow's outcome whatever its `relevance`. Older clients ignore the field.

- [#17851](https://github.com/alwaysmeticulous/meticulous/pull/17851) [`2c596a5`](https://github.com/alwaysmeticulous/meticulous/commit/2c596a57c1ce167c71e863fbd8db6a62771d070d) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add the optional `memoryFeedback` field to `AgenticRunResultBlob`, with its `AgentSwarmMemoryFeedback` types: which project memory entries a run's agents read and used, and the changes they proposed.

- [#18364](https://github.com/alwaysmeticulous/meticulous/pull/18364) [`207f426`](https://github.com/alwaysmeticulous/meticulous/commit/207f426056918e94958a365e1e26f49b82fed0f3) Thanks [@dennysem](https://github.com/dennysem)! - `meticulous agent agent-swarm-run` and `agent-swarm-run-case` take `--swarmKind` (`regular` or `preview-url`) to pick which of a commit's Agent swarm runs to read; without it they return the regular run, or the preview URL run when the commit has no regular one. Their run reports its `swarmKind`, and `meticulous agent agent-swarm-runs` gains a `swarmKind` column. The client's `AgentSwarmRunInfo`, `AgentSwarmRunListItem` and `AgentSwarmRunTarget` gain `swarmKind`, typed by the new `AgentSwarmRunKind`.

- [#18860](https://github.com/alwaysmeticulous/meticulous/pull/18860) [`9dbf832`](https://github.com/alwaysmeticulous/meticulous/commit/9dbf832b8717b2d0be0e2f900404effa967e3c60) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Add `meticulous agent test-run-replays` and the client's `getTestRunReplays`: list every session a test run replayed, with its result and its head replay, base replay and replay diff ids. Sessions whose screenshots all matched are listed too, so a run with no differences still names the replays to pass to `agent timeline`, `agent dom` or `agent timeline-diff`. Paged with `--limit` / `--offset`, and blocks until the run has finished unless `--dontWaitForTestRunToComplete` is passed. Needs a backend that serves `GET agent/test-runs/:id/replays`; an older one answers 404.

- [#18066](https://github.com/alwaysmeticulous/meticulous/pull/18066) [`1ebaa92`](https://github.com/alwaysmeticulous/meticulous/commit/1ebaa92dcbfe23db259dbd7371ceee52194b478f) Thanks [@sesajad](https://github.com/sesajad)! - Add `ci agent-test --hostRewriteRegex` and launch API support for overriding the project's Agent swarm custom host rewrite regex.

- [#18843](https://github.com/alwaysmeticulous/meticulous/pull/18843) [`0ffc88f`](https://github.com/alwaysmeticulous/meticulous/commit/0ffc88f32422b7e3a08e340ef248dc7f6e204f44) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add the optional `criticalFlow` metadata field to `AgenticRunResultCase`, along with exported `AGENTIC_RUN_CRITICAL_FLOW_REPAIR_ACTIONS`, `AgenticRunCriticalFlowRepairAction`, and `AgenticRunCriticalFlowMetadata` types carrying critical-flow provenance, repair action, and any `proposedFlowDescription` for `repaired-intended` cases. Older clients ignore unknown optional fields.

- [#17830](https://github.com/alwaysmeticulous/meticulous/pull/17830) [`7f5277d`](https://github.com/alwaysmeticulous/meticulous/commit/7f5277d6e80a496c947f92d389e822ab08042f71) Thanks [@Genora51](https://github.com/Genora51)! - Add `meticulous download coverage`, which writes a test run's line coverage as an LCOV file and a table of which case hit which lines. `--scope=executed` (the default) includes the cases the run replayed. `--scope=selected-set` includes every configured session, and `--latestForProject` selects the run the project coverage page uses.

- [#18303](https://github.com/alwaysmeticulous/meticulous/pull/18303) [`c6b2e6f`](https://github.com/alwaysmeticulous/meticulous/commit/c6b2e6fb3f1f5ae5db6f00ccaaae36629af97561) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Export shared feature-flag override contract types (`FlagOverrideValue`, `FlagOverrideJsApiUsage`, `FlagOverrideInjectionRecord`) from `@alwaysmeticulous/api` and add optional `injectionsBySessionId` onto `AgenticRunResultCase` in `@alwaysmeticulous/client`.

- [#18365](https://github.com/alwaysmeticulous/meticulous/pull/18365) [`f071905`](https://github.com/alwaysmeticulous/meticulous/commit/f0719051049a808212bfda2d3aacfba49f9ea4d7) Thanks [@dennysem](https://github.com/dennysem)! - Add `meticulous ci agent-test --previewUrlAgentSwarm`, which launches the preview-URL Agent swarm: agents test the live preview at `--backendUrl`, which serves every path, backend included. It runs beside the regular Agent swarm, with its own settings, status check and pull request comment. `--assetsDir` is optional with the flag (a placeholder is uploaded), and `--backendProxyPaths` defaults to `/`. The launch request takes a `swarmKind`, which the response echoes; the CLI warns when a backend that predates it launched a regular run instead, and `--json` prints `swarmKind` when the backend reports it.

- [#18549](https://github.com/alwaysmeticulous/meticulous/pull/18549) [`ed3ebcc`](https://github.com/alwaysmeticulous/meticulous/commit/ed3ebccee04e4c688ee32cef580bb5f6c1247ab3) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Remove secure tunnels. Meticulous no longer runs tests through a tunnel, and tunnel test runs were already rejected by the backend. `ci run-with-tunnel` (and its `run-all-tests-in-cloud` alias) and `ci start-tunnel` now fail straight away with migration guidance. `executeRemoteTestRun` and `TunnelData` are removed from `@alwaysmeticulous/remote-replay-launcher`, and `executeSecureTunnelTestRun` from `@alwaysmeticulous/client` / `@alwaysmeticulous/api`. Use `ci upload-assets` for static builds or `ci upload-container` for apps that need a server instead. The onboarding agents and docs shipped with `meticulous onboard` now recommend those.

- [#17978](https://github.com/alwaysmeticulous/meticulous/pull/17978) [`51eaf31`](https://github.com/alwaysmeticulous/meticulous/commit/51eaf310a88eeeaf3acab5ac0b90bd5117212083) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent dom-diff`, `image-urls`, `image-files`, `diff-comments`, `timeline-diff` and `timeline-event-diff` accept optional `--project` and `--testRunId`. The replay diff ID already identifies both, so they are only checked against it. The matching client functions accept the same two options.

- [#17983](https://github.com/alwaysmeticulous/meticulous/pull/17983) [`8803e0a`](https://github.com/alwaysmeticulous/meticulous/commit/8803e0afb0386abf4b6e1bd5a4753d87f779414e) Thanks [@sesajad](https://github.com/sesajad)! - Add repeatable `ci agent-test --egressRule` options and launch API support for extra per-run Agent swarm browser egress rules.

### Patch Changes

- [#18354](https://github.com/alwaysmeticulous/meticulous/pull/18354) [`aa8715f`](https://github.com/alwaysmeticulous/meticulous/commit/aa8715f5d4a79c8cab0f3f645101d544149cd89d) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add the `case_coverage` agentic result artifact kind.

- Updated dependencies [[`b1fad61`](https://github.com/alwaysmeticulous/meticulous/commit/b1fad616e14c04f1c3780937a240c760222a4b75), [`ac563f3`](https://github.com/alwaysmeticulous/meticulous/commit/ac563f3596b88a0c88e3f4b6c186c095c8b45a76), [`c6b2e6f`](https://github.com/alwaysmeticulous/meticulous/commit/c6b2e6fb3f1f5ae5db6f00ccaaae36629af97561), [`7ac7fff`](https://github.com/alwaysmeticulous/meticulous/commit/7ac7fff8549289a5cc96b94572977204c3b9ba95), [`ed3ebcc`](https://github.com/alwaysmeticulous/meticulous/commit/ed3ebccee04e4c688ee32cef580bb5f6c1247ab3), [`4e50125`](https://github.com/alwaysmeticulous/meticulous/commit/4e50125cbac3845870efda1695a9aa1dbd0341f8), [`3e02861`](https://github.com/alwaysmeticulous/meticulous/commit/3e02861f583afc2023de782bf5cc33fe45da1075), [`577976a`](https://github.com/alwaysmeticulous/meticulous/commit/577976af05ffe994ceea61f7510ad4cba7821f22)]:
  - @alwaysmeticulous/common@3.12.0
  - @alwaysmeticulous/api@3.12.0

## 3.11.3

### Patch Changes

- [#17924](https://github.com/alwaysmeticulous/meticulous/pull/17924) [`f91a81d`](https://github.com/alwaysmeticulous/meticulous/commit/f91a81d4b39e9ceb38637b665e608ec857f06be4) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - `getDeploymentSourceMapMappingArtifact` and `getDeploymentSourceMapArtifactDownloadUrl` now return `null`, as documented, when the deployment has no ingested source-map artifact, instead of an empty string.

## 3.11.2

### Patch Changes

- [#17897](https://github.com/alwaysmeticulous/meticulous/pull/17897) [`098c492`](https://github.com/alwaysmeticulous/meticulous/commit/098c492acf325566e84768d69f9711d332728a38) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - `SessionSource` gains `agentic-crawler`, the source of sessions recorded by Meticulous's agentic crawler, so session listings that include the source can report it.

## 3.11.0

### Minor Changes

- [#17297](https://github.com/alwaysmeticulous/meticulous/pull/17297) [`f6d52f7`](https://github.com/alwaysmeticulous/meticulous/commit/f6d52f76f136297c4f7a26dd654cd38956a3638a) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Agent swarm result cases carry the case agent's visual judgement. `AgenticRunResultCase` gains optional `causes` (`AgenticRunCaseCause`: the changed lines that produce a failure, and how), `marks` (`AgenticRunVisualMark`: what the visual review flagged, with the agent's decision and the fixed check), `warnings` (`AgenticRunCaseWarning`), `visualCoverage` (`AgenticRunScreenshotCoverage`) and `inspections` (`AgenticRunVisualInspection`). `AgenticRunCaseFailure` gains optional `occurrences` and `causeId`. Screenshot comparisons gain optional `differenceVerdicts` (`AgenticRunComparisonDifferenceVerdict`), from which the pair's `verdict` is derived, and `AgenticRunComparisonVerdict` gains `unattributed`. `AgenticRunComparisonVisualReview.suggestedVerdict` is now optional, and its differences gain an optional `anchor` and `box`. `AgenticRunComparisonDefect` gains the defect kinds of `AgenticRunVisualDefectKind`, which new workers write in place of the older tags. `AgenticRunVisualFinding` gains an optional `difference`. `failedBy` and `secondLook` are deprecated, since new workers no longer write them.

- [#17297](https://github.com/alwaysmeticulous/meticulous/pull/17297) [`f6d52f7`](https://github.com/alwaysmeticulous/meticulous/commit/f6d52f76f136297c4f7a26dd654cd38956a3638a) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Agent swarm screenshot comparisons gain `highlights`, the areas their verdict rests on, and each visual review difference gains a `box` saying where it is. Show `highlights` in place of `regions` when present.

- [#17538](https://github.com/alwaysmeticulous/meticulous/pull/17538) [`6a60afd`](https://github.com/alwaysmeticulous/meticulous/commit/6a60afd0baea504623405cfa7278bf5eeb41971a) Thanks [@dennysem](https://github.com/dennysem)! - `AgenticRunBackendFailure` gains an optional `reportedBy: "app-backend"`, set when a failure is the app backend's own account of an outbound call that passed through to a real service rather than a request the harness observed. Older readers ignore it.

- [#17591](https://github.com/alwaysmeticulous/meticulous/pull/17591) [`166f0b7`](https://github.com/alwaysmeticulous/meticulous/commit/166f0b78f33802cccd752952f6bad585ec3279d4) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add optional commit-upload deduplication support so repeat CI asset and container uploads for the same commit within a short window can reuse an existing healthy deployment and test run instead of re-uploading artifacts.

- [#17620](https://github.com/alwaysmeticulous/meticulous/pull/17620) [`8f6ae99`](https://github.com/alwaysmeticulous/meticulous/commit/8f6ae99147399e84b1492a024f038b0744f1ae44) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - When a test run trigger hits a GitHub server error and the server schedules a retry, report it as a skip that says the run will be created once GitHub recovers (rather than once the rate limit resets), with the `--json` skip reason `github_server_error_retry_scheduled`. Older clients keep working: clients from 3.1.0 report the same retry as a rate-limit skip, and older clients are answered with a placeholder test run instead.

- [#17611](https://github.com/alwaysmeticulous/meticulous/pull/17611) [`9bf953b`](https://github.com/alwaysmeticulous/meticulous/commit/9bf953b5e72f268e14982582c8a8a8708442774f) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `getDeploymentSourceMapMappingArtifact` and `getDeploymentSourceMapArtifactDownloadUrl` accept an optional `retry` option, so callers can override or disable the client's retry schedule for these reads. Omitting it keeps the default schedule.

### Patch Changes

- [#17559](https://github.com/alwaysmeticulous/meticulous/pull/17559) [`fddeb00`](https://github.com/alwaysmeticulous/meticulous/commit/fddeb00f282f9ba196217664860431492a316b6a) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add the optional live-attempt commit SHA to Agent swarm mock fallback results.

- [#17353](https://github.com/alwaysmeticulous/meticulous/pull/17353) [`78c51f8`](https://github.com/alwaysmeticulous/meticulous/commit/78c51f811b985790e47a588a8bd0d2cf6d46152a) Thanks [@sesajad](https://github.com/sesajad)! - Allow `ci agent-test --previewUrl` to launch Agent swarm against a hosted frontend URL directly, without uploading a build.

- [#17364](https://github.com/alwaysmeticulous/meticulous/pull/17364) [`c25728c`](https://github.com/alwaysmeticulous/meticulous/commit/c25728c4b8f5e1653912bacf93116907771256b0) Thanks [@sesajad](https://github.com/sesajad)! - Allow `ci agent-test --previewUrl --basePreviewUrl --baseSha` to launch Agent swarm comparing an explicit pair of hosted preview URLs.

- Updated dependencies [[`4564a97`](https://github.com/alwaysmeticulous/meticulous/commit/4564a97ceeb059883af35e94c3f619789adafbb5), [`eb6fd58`](https://github.com/alwaysmeticulous/meticulous/commit/eb6fd58f7a4bf6f3b78367c52e1cd82cca125436)]:
  - @alwaysmeticulous/api@3.11.0
  - @alwaysmeticulous/common@3.9.0

## 3.10.0

### Minor Changes

- [#17298](https://github.com/alwaysmeticulous/meticulous/pull/17298) [`eb2c588`](https://github.com/alwaysmeticulous/meticulous/commit/eb2c5883b55d502bb2233ac66ae0a0143e6d494f) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous agent test-runs` takes `--testRunIds` to list just those test runs, and `getTestRuns` takes the matching `testRunIds` option. Each must be a pull request test run of the project; the call fails, naming them, if any ID isn't one.

- [#17506](https://github.com/alwaysmeticulous/meticulous/pull/17506) [`1270a0a`](https://github.com/alwaysmeticulous/meticulous/commit/1270a0af3340dbb398760f3480f07fb473198532) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Agent swarm screenshot comparisons gain `highlights`, the areas their verdict rests on, and each visual review difference gains a `box` saying where it is. Show `highlights` in place of `regions` when present.

- [#17536](https://github.com/alwaysmeticulous/meticulous/pull/17536) [`6ec8da3`](https://github.com/alwaysmeticulous/meticulous/commit/6ec8da32a9385e374f845745a52540b6e5cb88aa) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Agentic run result blobs can carry `retiredTestcases`: the flows a pull request stopped testing because they blocked on consecutive commits.

- [#17349](https://github.com/alwaysmeticulous/meticulous/pull/17349) [`f1a6523`](https://github.com/alwaysmeticulous/meticulous/commit/f1a652378e8a44d0b4267fdabb67002841f28487) Thanks [@sesajad](https://github.com/sesajad)! - Agentic run trace events can carry `omittedChars`: the size in chars of text a run recorded as a size-only placeholder — untraced reasoning — instead of in full.

### Patch Changes

- [#17413](https://github.com/alwaysmeticulous/meticulous/pull/17413) [`9b48030`](https://github.com/alwaysmeticulous/meticulous/commit/9b480308dd78c19fabce81c3a4478a10ea7304f2) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add optional `inheritedCases` on `completeAgenticRunResult`.

- [#17487](https://github.com/alwaysmeticulous/meticulous/pull/17487) [`f473a3c`](https://github.com/alwaysmeticulous/meticulous/commit/f473a3c238d9d784b850ff58c9110cbf016c2f35) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Revert the GitHub server-error retry wording: a scheduled trigger retry is again reported only as a GitHub rate-limit retry, and the `github_server_error_retry_scheduled` skip reason is removed.

- Updated dependencies []:
  - @alwaysmeticulous/common@3.9.0

## 3.9.0

### Patch Changes

- [#17269](https://github.com/alwaysmeticulous/meticulous/pull/17269) [`edc03ae`](https://github.com/alwaysmeticulous/meticulous/commit/edc03ae79409eb4e76d28317c867bed0a60b8511) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `executeWithRetry` takes an optional `signal`: once it aborts, no further attempt starts and a pending backoff ends at once instead of holding the process for up to the rest of the wait. The client passes a request's abort signal through, so a request aborted while waiting to retry rejects immediately.

- [#17269](https://github.com/alwaysmeticulous/meticulous/pull/17269) [`edc03ae`](https://github.com/alwaysmeticulous/meticulous/commit/edc03ae79409eb4e76d28317c867bed0a60b8511) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - A request that fails or is aborted before a response arrives now clears its timeout timer, which otherwise kept the calling process alive for up to the rest of the request timeout.

- Updated dependencies [[`edc03ae`](https://github.com/alwaysmeticulous/meticulous/commit/edc03ae79409eb4e76d28317c867bed0a60b8511), [`b94a43e`](https://github.com/alwaysmeticulous/meticulous/commit/b94a43ee58672f8f5f25623ad875622693830d6a), [`20228a4`](https://github.com/alwaysmeticulous/meticulous/commit/20228a42b42f5424de07b077fefd22aa860df5a7), [`3ea5d35`](https://github.com/alwaysmeticulous/meticulous/commit/3ea5d359b8bd7db6cc11115b8912bb5fa338fd90)]:
  - @alwaysmeticulous/common@3.9.0
  - @alwaysmeticulous/api@3.9.0

## 3.8.0

### Minor Changes

- [#17073](https://github.com/alwaysmeticulous/meticulous/pull/17073) [`7eb70b1`](https://github.com/alwaysmeticulous/meticulous/commit/7eb70b1488d0523fd42515ba84f54321713c2061) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add optional `visualFindings` to Agent swarm case results: visual defects (clipped or overlapping text, overflow, misalignment, uneven spacing) on a case's screenshots, with the `AgenticRunVisualFinding` and `AgenticRunVisualFindingTier` types. Also adds optional `failures` (`AgenticRunCaseFailure`): each failure of a case with its own check verdict, and `sameCauseAs` on `AgenticRunCaseCheck`. Each failure's check is carried, by failure id, as `failureChecks` (`AgenticRunCaseFailureCheck`) on `AgenticRunCaseTrace` and on the checks blob's entries.

### Patch Changes

- [#17184](https://github.com/alwaysmeticulous/meticulous/pull/17184) [`868a23b`](https://github.com/alwaysmeticulous/meticulous/commit/868a23b4f6ecd2915d2278b9473e19c05795ee17) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add `takeawayMedia` and `evidenceToken` to `AgenticRunSummary`, optional `chapters` on featured-flow media, and a `takeawayMedia` option on `attachAgenticFeaturedFlowMedia`, so an agentic run can attach videos for more than one takeaway and serve its takeaways' screenshots in pull request comments.

- Updated dependencies [[`0a5a386`](https://github.com/alwaysmeticulous/meticulous/commit/0a5a386af577efebbc71583a13c70ffd7845e11a)]:
  - @alwaysmeticulous/common@3.8.0

## 3.7.0

### Minor Changes

- [#17078](https://github.com/alwaysmeticulous/meticulous/pull/17078) [`92047d9`](https://github.com/alwaysmeticulous/meticulous/commit/92047d99c6f14949b6ecb52738fa65429c80be76) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add optional Agent swarm case properties to run results: the claims the planner asked a case to try to disprove, and the case's verdict on each with the steps that measured it.

### Patch Changes

- [#16974](https://github.com/alwaysmeticulous/meticulous/pull/16974) [`3c455bf`](https://github.com/alwaysmeticulous/meticulous/commit/3c455bfca1115cacd45929f29e55a42ad2695299) Thanks [@narobertson42](https://github.com/narobertson42)! - Add `attachAgenticFeaturedFlowMedia`, and a `featuredFlowMediaPending` option on `completeAgenticRunResult`, so an agentic run can report its result before its featured-flow media has finished rendering and attach the media afterwards.

- Updated dependencies [[`1816951`](https://github.com/alwaysmeticulous/meticulous/commit/18169516e72102ebbf6548cc41f7234568872be3)]:
  - @alwaysmeticulous/common@3.7.0

## 3.6.0

### Minor Changes

- [#17065](https://github.com/alwaysmeticulous/meticulous/pull/17065) [`6ea9951`](https://github.com/alwaysmeticulous/meticulous/commit/6ea9951a885052fb707e28fd6e373bf47d06638b) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - `meticulous ci agent-test` can run Agent swarm on a project with no connected GitHub, GitLab or Bitbucket repository: `--uploadSource` (on by default for such projects) uploads the source of `--baseSha..--commitSha` from `--repoDirectory` as a git bundle of the two trees, and `--headTestRunId` names the session-replay test run to compare against. `--deploymentId` reuses a build uploaded with `meticulous agent upload-build`, `--repoDirectory` can now be combined with `--commitSha`, a launched run prints `Agent swarm run: <id>`, and `--json` prints the result as JSON.

- [#17065](https://github.com/alwaysmeticulous/meticulous/pull/17065) [`6ea9951`](https://github.com/alwaysmeticulous/meticulous/commit/6ea9951a885052fb707e28fd6e373bf47d06638b) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Add `meticulous try`: with only a Meticulous login, creates a trial project and has Claude Code build the app, record sessions and backtest Meticulous against recently merged PRs. Adds the `selfOnboard` client function.

- [#17065](https://github.com/alwaysmeticulous/meticulous/pull/17065) [`6ea9951`](https://github.com/alwaysmeticulous/meticulous/commit/6ea9951a885052fb707e28fd6e373bf47d06638b) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - `meticulous agent trigger-test-run` takes `--baseTestRunId` to compare against a specific test run, `--gitDiffFile` to read the diff from a file, and accepts `--commitSha` alongside `--deploymentId` as the deployment's commit. On a project with no connected repository, omitting both `--baseSha` and `--baseTestRunId` triggers a baseline run that later runs on that commit compare against.

### Patch Changes

- [#16928](https://github.com/alwaysmeticulous/meticulous/pull/16928) [`01b64ff`](https://github.com/alwaysmeticulous/meticulous/commit/01b64ffd853f366769b0dff26aa1a3ec2614b025) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - A 401/403 for a request sent without credentials now says why none was sent (not logged in, stored login expired, revoked or removed mid-command, or its refresh failed, with the refresh error) and leads with `meticulous auth login`, offering `--apiToken` / `METICULOUS_API_TOKEN` only for CI and other unattended use. For commands that authenticate with an API token only, it says when your stored login was not used (asking for `--apiToken` / `METICULOUS_API_TOKEN`) or has expired. It no longer claims an API token is "probably missing".

  A 401/403 for a request that did carry a credential now fails every CLI command with an auth error saying that credential was rejected or lacks access, with advice for the kind of credential sent (your login or an API token), instead of a raw request error and the `--help` tip. The client throws these as `RejectedCredentialsError` (with `credentialKind`, and the message `maybeEnrichFetchError` already gave such errors), exported alongside `isRejectedCredentialsError`. The tunnel client's authentication errors use the same guidance.

- [#17031](https://github.com/alwaysmeticulous/meticulous/pull/17031) [`b3b222b`](https://github.com/alwaysmeticulous/meticulous/commit/b3b222b34e2acb9df5ce5acb0a6d8f5c14edd6dc) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - When a test run trigger hit a GitHub server error and the server scheduled a retry, say the run will be created once GitHub recovers rather than once the rate limit resets, and report it in `--json` output with the skip reason `github_server_error_retry_scheduled`.

- [#17020](https://github.com/alwaysmeticulous/meticulous/pull/17020) [`9be7df6`](https://github.com/alwaysmeticulous/meticulous/commit/9be7df69fd83b25652ae8012af2027982e25d5ec) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Retry an OAuth token refresh whose request never reached the server, such as one written to a connection that went stale while a long-running command was idle. Previously the refresh failed outright and the command continued with an expired access token.

- Updated dependencies [[`6ea9951`](https://github.com/alwaysmeticulous/meticulous/commit/6ea9951a885052fb707e28fd6e373bf47d06638b), [`6ea9951`](https://github.com/alwaysmeticulous/meticulous/commit/6ea9951a885052fb707e28fd6e373bf47d06638b)]:
  - @alwaysmeticulous/api@3.6.0
  - @alwaysmeticulous/common@3.4.0

## 3.5.0

### Minor Changes

- [#16879](https://github.com/alwaysmeticulous/meticulous/pull/16879) [`83c2b73`](https://github.com/alwaysmeticulous/meticulous/commit/83c2b739e036a5cd8c184b68d2364dbfe2f38e6b) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add optional Agent swarm case timeline facts to run results, including timed actions, console output, run errors, network-source annotations, and base-side facts for comparison runs.

- [#16839](https://github.com/alwaysmeticulous/meticulous/pull/16839) [`4503be5`](https://github.com/alwaysmeticulous/meticulous/commit/4503be5c46e191cd38bf64e32c7cb75d86edf7d4) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Agent swarm base-vs-head comparisons can now be judged `unrelated` (a real difference the pull request did not cause) or `not-comparable` (the two sides never showed the same state), as well as `regression` or `intended-change`. The client adds the `AgenticRunComparisonVisualReview` and `AgenticRunComparisonSecondLook` types (with `AgenticRunComparisonDefect` and `AgenticRunComparisonVisualDifference`) for the vision model's read of a checkpoint pair and its second look at the agent's explanation, and `AgentSwarmComparison.secondLookDisagreement`. `meticulous agent agent-swarm-run-case --help` describes the new verdicts and `secondLookDisagreement`.

- [#16463](https://github.com/alwaysmeticulous/meticulous/pull/16463) [`8d20748`](https://github.com/alwaysmeticulous/meticulous/commit/8d20748db16fb260438293c12661f7261920570a) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous agent approve-diff`, `reject-diff` and `ignore-diff` take `--diffs`,
  a JSON array of up to 100 diffs of one test run, each with the fields a single
  diff takes. The batch is recorded all or nothing, and outputs one row per diff.
  The client adds `reviewDiffs` and `MAX_AGENT_DIFF_DECISION_BATCH_SIZE`.

### Patch Changes

- [#16417](https://github.com/alwaysmeticulous/meticulous/pull/16417) [`0baa953`](https://github.com/alwaysmeticulous/meticulous/commit/0baa9533a3e3c7de6e1958ea12d7b596d97190ac) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `agent test-run-diffs` no longer asks agents to credit Meticulous as a co-author when the project has turned on the "Don't ask agents to add Meticulous as co-author on commits" setting, which the backend now reports as `disableAgentCoAuthorCredit` on complete `getTestRunDiffsSummary` responses. `meticulous agent --help` no longer includes the co-author instruction, since it can't know the project's setting.

- [#16634](https://github.com/alwaysmeticulous/meticulous/pull/16634) [`85eabb8`](https://github.com/alwaysmeticulous/meticulous/commit/85eabb8c566e5ee339c5a14c478d062c7644de66) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `reportAgenticRunFailure` accepts an optional `failureKind`, so a worker whose pod was terminated under it can report the run as `infrastructureInterrupted` rather than as an error.

- [#14366](https://github.com/alwaysmeticulous/meticulous/pull/14366) [`4ce314c`](https://github.com/alwaysmeticulous/meticulous/commit/4ce314ca0693e0d0b1bd6df1d192278ac4c501bf) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Handle test runs that were deliberately not executed. A run that was deferred
  (because the pull request has already been tested on an earlier commit), or that
  reuses an earlier commit's results, now stops waiters promptly and explains the
  decision to make and where to make it, instead of hanging or reading as a pass.
  Clients now declare test-run status contract v2; older clients keep receiving a
  status they understand.

- [#16921](https://github.com/alwaysmeticulous/meticulous/pull/16921) [`b6eeb0a`](https://github.com/alwaysmeticulous/meticulous/commit/b6eeb0ae8d75e067db651bde2468c7fc0102318a) Thanks [@claude](https://github.com/apps/claude)! - Speed up uploading static asset builds: compress on multiple threads, start uploading parts while compression is still running (8MiB parts, 16 in parallel by default, configurable with `METICULOUS_UPLOAD_CONCURRENCY`), reuse HTTP connections across uploads, and skip compressing already-compressed data.

- Updated dependencies [[`106646f`](https://github.com/alwaysmeticulous/meticulous/commit/106646fbc1bf54f0fc973c17c62c395a9997035d), [`04dc41c`](https://github.com/alwaysmeticulous/meticulous/commit/04dc41c28fbb5ec907a89d26ef61172f53bc7258), [`3da18e1`](https://github.com/alwaysmeticulous/meticulous/commit/3da18e14d2046ac9ea5595bcf6fc23a266fca405)]:
  - @alwaysmeticulous/api@3.5.0
  - @alwaysmeticulous/common@3.4.0

## 3.4.1

### Patch Changes

- Updated dependencies [[`40da3c7`](https://github.com/alwaysmeticulous/meticulous/commit/40da3c7072da0f2bb56c992c436b98cb175c9924)]:
  - @alwaysmeticulous/api@3.4.1
  - @alwaysmeticulous/common@3.4.0

## 3.4.0

### Minor Changes

- [#15847](https://github.com/alwaysmeticulous/meticulous/pull/15847) [`a8e4495`](https://github.com/alwaysmeticulous/meticulous/commit/a8e4495cb9f546db1a0e2fd4a76297cdd7018d6d) Thanks [@sesajad](https://github.com/sesajad)! - `AgenticRunTraces` gains an optional `nodes` list describing the tree of agent
  nodes behind an Agent swarm run: each node's parent, the branches it was
  assigned, how a plan branch ended, and which case it produced. The new
  `AgenticRunTreeNode` and `AgenticRunTreeBranch` types describe its entries.

- [#16425](https://github.com/alwaysmeticulous/meticulous/pull/16425) [`431c0f2`](https://github.com/alwaysmeticulous/meticulous/commit/431c0f25d979dc83b4eecc1ff95a08f02f1adc22) Thanks [@linpengzhang](https://github.com/linpengzhang)! - `createClient` and `createClientWithOAuth` accept an optional undici `dispatcher`, so a client can send its requests through its own connection pool (for example, one connection) instead of the process-wide one. A caller-supplied dispatcher replaces the default `HTTP(S)_PROXY` handling for that client's requests.

### Patch Changes

- Updated dependencies [[`431c0f2`](https://github.com/alwaysmeticulous/meticulous/commit/431c0f25d979dc83b4eecc1ff95a08f02f1adc22)]:
  - @alwaysmeticulous/common@3.4.0

## 3.3.0

### Minor Changes

- [#16135](https://github.com/alwaysmeticulous/meticulous/pull/16135) [`6985e75`](https://github.com/alwaysmeticulous/meticulous/commit/6985e75d0a642d4f57e05a7d3a66130b81921478) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `agent dom`, which prints the DOM snapshot of one screenshot of a replay (`--replayId`, `--screenshotName`), so reading the DOM a replay saw no longer means downloading the replay archive. By default the DOM is shown as it was captured, so its ids, generated class names and `data-meticulous-*` annotations (bounding boxes, paint visibility, React component names) match what the replay's selectors and timeline refer to; `--removeNoise` removes the noise `agent dom-diff` removes instead. `--path=0,2,1` prints only the element at that nth-child path from `<body>` and its descendants. Output is pretty-printed one tag per line and paged by line (100 by default, `--limit`/`--offset`), with attribute values and text over 1000 characters (ending in their length and a hash), and lines over 2000, cut short; it fails with an error naming the replay while it is still running.

  `agent dom-diff` now formats its hunks as `agent dom` does, indented, comparing lines without their indentation so an element re-nested under a new wrapper isn't itself a change. Each hunk is headed by a `diff <n> at path [...]` line naming the `--path` of the element that changed (`diff 0 at path [0,2,1]`), and `--path` diffs only that element. The output is paged by line like `agent dom`, the number of differences is reported on stderr, and `--json` prints `{ diff }`, the same text.

  The same is available as the MCP tools `get_dom` and `get_dom_diff` (which now returns plain text), and as `getScreenshotDom` and `getScreenshotDomDiffText` in `@alwaysmeticulous/client`.

- [#14080](https://github.com/alwaysmeticulous/meticulous/pull/14080) [`371a40f`](https://github.com/alwaysmeticulous/meticulous/commit/371a40f5f78d271492c7280fcc8da9c0219688e9) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Rework `agent timeline-diff` and add `agent timeline`, `agent timeline-event` and `agent timeline-event-diff`.

  `timeline-diff` now pairs base and head events by what they are — user events on the recorded event they simulate, screenshots by name, network requests per URL in time order — instead of one hash for everything, so a click whose match changed shows as a single `changed` row with the reason (`success -> failed`, `confidence 0.86 -> 0.99`, `element <a> -> <b>`, plus the bounding box when it moved too) rather than an indistinguishable removed/added pair. Repeats of an event between the same two user events or screenshots are listed once with a `count`, and as `count 3 -> 1` when the replays differ. By default only the differing rows plus their surrounding screenshots and user events are listed; `--includeIdenticalEvents` lists the identical events too. Verbose kinds are off by default: `asset` (asset loads), `subframe` (sub-frame URL changes), `log` (console output below warning level), `storage`, `limit` (the marker for timeline entries dropped past a cap) and `container`; `--kinds` selects kinds explicitly (`--kinds=all` for everything), and `--sinceMs`/`--untilMs`/`--screenshotName` narrow the window. A user event's description shows its match confidence, or why it failed: `click on (conf: 0.92) button.save`, `click on (low conf: 0.41) …`, `click on (failed: obscured) …`; a stubbed request's shows its match classification: `POST (partialMatch) /graphql (Save) -> 200`, and a request served a different response, from a different recording than in the base replay, is `changed` with `recording 17:55:15.055 [#1](https://github.com/alwaysmeticulous/meticulous/issues/1) -> 17:55:15.055 [#2](https://github.com/alwaysmeticulous/meticulous/issues/2)`. Rows are paged, 100 by default, with `--limit`/`--offset`. Every row carries a stable `eventId` (`user:<n>`, the screenshot name, or `head:<idx>`/`base:<idx>`). stdout is the table alone, so it pipes cleanly; the difference count, the filtered and total event counts, and both replay ids are reported on stderr.

  `agent timeline` lists one replay's events with the same filters and columns. `agent timeline-event` shows one event in full, and `agent timeline-event-diff` only the fields that differ between the two replays, marked like `timeline-diff` rows (`! user.confidence: 0.864 -> 0.992`, `-`/`+` for a field only one side has) — for user events the match result, confidence, the inputs dispatched, coordinates, what was at the coordinates or obscured a press, and the recorded target path aligned against the matched element with per-element scores (in `timeline-event-diff` lined up on the target both replays share); for network requests the request, the matched recorded request, the response and any patching applied. All four fail with an error naming the replay while it is still running.

  The same four operations are available as the MCP tools `get_timeline_diff`, `get_timeline`, `get_timeline_event` and `get_timeline_event_diff`; `get_timeline_diff` now returns the same shape as the CLI's `--json`.

  `getTimelineDiff` in `@alwaysmeticulous/client` sends `clientVersion=2` and returns the new `{ entries, notes }` shape (or a `TestRunProcessingResponse` for an unfinished replay, as do the three new getters); `getReplayTimeline`, `getTimelineEvent` and `getTimelineEventDiff` are new. The backend still serves the previous response to a client that sends no `clientVersion`, so an already-published CLI is unaffected — but the `TimelineDiffResponse`/`TimelineDiffEntry` types change for anyone upgrading the library itself.

- [#16266](https://github.com/alwaysmeticulous/meticulous/pull/16266) [`2129f4c`](https://github.com/alwaysmeticulous/meticulous/commit/2129f4cb179ef35b605d9ba7ad199c658a785a5e) Thanks [@linpengzhang](https://github.com/linpengzhang)! - `getAgenticChangeAnalysis` also returns the preplan step's result (`preplan`):
  its outcome, skip reason and a download URL for `preplan.json`, or null when
  the analysis records no preplan step.

- [#16018](https://github.com/alwaysmeticulous/meticulous/pull/16018) [`007b0ea`](https://github.com/alwaysmeticulous/meticulous/commit/007b0ea145ec8968a98df0bc96170f2201daf0b8) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Adds `getAgenticChangeAnalysis`, which returns the change analysis for the
  calling Agent swarm run's commit pair, or whether it is still running.

- [#15890](https://github.com/alwaysmeticulous/meticulous/pull/15890) [`72a9423`](https://github.com/alwaysmeticulous/meticulous/commit/72a94236ad76fb7f071d96c6ebe99642a62da250) Thanks [@sesajad](https://github.com/sesajad)! - Agent swarm: `ci agent-test --localImageTag` supports `--backendUrl`. The origin is injected into the container's runtime env (`--backendUrlEnvVariable`, default `METICULOUS_BACKEND_URL`). Opt into `--backendProxyPaths` to front both the container and staging backend behind one browser origin (experimental): matching paths route to staging and all others to the container. Cookies and redirects are browser-native. `--appPort` sets the fronting port (default 8000); routing inside the container is still preferred for server-side requests.

- [#15984](https://github.com/alwaysmeticulous/meticulous/pull/15984) [`71bbbbf`](https://github.com/alwaysmeticulous/meticulous/commit/71bbbbf6301e5d375465a0cf70cc669a22deadc6) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Adds `includeCoverageSummary` and `testRunId` to `getRelevantSessions`, and the
  `coverageSummary` response field with a per-range coverage status.

### Patch Changes

- [#15972](https://github.com/alwaysmeticulous/meticulous/pull/15972) [`c74d9f9`](https://github.com/alwaysmeticulous/meticulous/commit/c74d9f922ad40d98e797576dd8750369cb62aff9) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent` and `download` commands deprecate `--verbose` in favour of the global `--logLevel`, which they now default to `warn`: pass `--logLevel info` to see more logs. They also write every log line to stderr at any level, so stdout only carries the command's result. `--verbose` keeps working, with a deprecation notice, and an explicit `--logLevel` still takes precedence over it. The OAuth login's sign-in URL, device code and success message are now always printed to stderr, whatever the log level. Debug logs name the local data dir and auth source once instead of on every request, and `test-run-for-commit`, `submit-feedback` and `upload-build` no longer log a labelled copy of the id they print.

- [#16087](https://github.com/alwaysmeticulous/meticulous/pull/16087) [`1777587`](https://github.com/alwaysmeticulous/meticulous/commit/17775877067de20bb18b2410276466421da5aed5) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent timeline-event-diff` lists a `segment` field: the click, key press or screenshot, shared by both replays, that the event follows (`after user:12`, or `start`), so an event that moved shows where to. `TimelineEventDetails` in `@alwaysmeticulous/client` gains the optional `segment`.

- [#16134](https://github.com/alwaysmeticulous/meticulous/pull/16134) [`1b76eea`](https://github.com/alwaysmeticulous/meticulous/commit/1b76eeae15a41f178be8a110f45db65d973d4d5a) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent timeline-event` and `agent timeline-event-diff` give each element of a user event in full, as the matcher compares it (`button:nth(1).btn[type="submit"] text="Save" firstText[0]="Save" (unscored: #save)`, with the id and the attributes the matcher doesn't score last), instead of a shortened summary; a path row below its maximum score lists what each component scored (`12.9/24: nthChild 1, tagName 1, attributes 10, text 0`). They also add `targetDepth` / `matchDepth` and the child-index paths `elementAtCoordinatesPath` / `obscuredByPath`. `UserEventDetails` in `@alwaysmeticulous/client` gains these optional fields.

- [#16051](https://github.com/alwaysmeticulous/meticulous/pull/16051) [`0859c6d`](https://github.com/alwaysmeticulous/meticulous/commit/0859c6d79ba164467e83a257539804f50cca7d17) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Add the `checks` agentic result artifact kind.

- [#15587](https://github.com/alwaysmeticulous/meticulous/pull/15587) [`c16a559`](https://github.com/alwaysmeticulous/meticulous/commit/c16a55984b4502a807511a5797192b3072955fa6) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Keep the OAuth login when a token refresh fails transiently. Stored tokens are
  now only cleared when the authorization server rejects the refresh with an
  RFC 6749 error (`invalid_grant`, `invalid_client`, ...); network errors,
  timeouts, 5xx and 429 responses keep the login so the next command can retry
  the refresh, instead of requiring `meticulous auth login` again. A kept login
  no longer triggers a new browser login.
- Updated dependencies [[`c74d9f9`](https://github.com/alwaysmeticulous/meticulous/commit/c74d9f922ad40d98e797576dd8750369cb62aff9), [`25cc5cf`](https://github.com/alwaysmeticulous/meticulous/commit/25cc5cf40c970fd655313f17d7712d9c6bdf8c78), [`ddf2d0d`](https://github.com/alwaysmeticulous/meticulous/commit/ddf2d0d40a27fc8c5e0a80c395355e7d44c2c193)]:
  - @alwaysmeticulous/common@3.3.0
  - @alwaysmeticulous/api@3.3.0

## 3.2.0

### Minor Changes

- [#15851](https://github.com/alwaysmeticulous/meticulous/pull/15851) [`7555ee0`](https://github.com/alwaysmeticulous/meticulous/commit/7555ee0b3de9777ec2da481bb060f593350bf33f) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Agents can no longer approve or reject non-visual checks, only ignore them. The
  `meticulous agent approve-check` and `meticulous agent reject-check` commands
  are removed, as are `approveCheck` and `rejectCheck` from the client.
  `meticulous agent ignore-check` is no longer refused on a check a person
  rejected, since checks can no longer be rejected.

- [#15838](https://github.com/alwaysmeticulous/meticulous/pull/15838) [`73925d5`](https://github.com/alwaysmeticulous/meticulous/commit/73925d5e5bf6fcbbce222c3cc78e7b15b490bf38) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Agent swarm trace events gain a `reasoning` kind in `AgenticRunTraceEventKind`,
  recording the model's reasoning summary during a failure verifier check.

- [#15939](https://github.com/alwaysmeticulous/meticulous/pull/15939) [`db89e77`](https://github.com/alwaysmeticulous/meticulous/commit/db89e774514e911d09b04cba9abec95bf43f90a8) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Adds `uploadAgentTrace`, `requestAgentTraceUpload` and
  `completeAgentTraceUpload` for uploading agent traces, and
  `putBufferToSignedUrl` for uploading an in-memory body to a presigned URL.

### Patch Changes

- Updated dependencies [[`db89e77`](https://github.com/alwaysmeticulous/meticulous/commit/db89e774514e911d09b04cba9abec95bf43f90a8), [`db89e77`](https://github.com/alwaysmeticulous/meticulous/commit/db89e774514e911d09b04cba9abec95bf43f90a8)]:
  - @alwaysmeticulous/agent-traces@3.2.0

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

- [#15726](https://github.com/alwaysmeticulous/meticulous/pull/15726) [`2765a1a`](https://github.com/alwaysmeticulous/meticulous/commit/2765a1a5d4591304a8a344162c7915301405e11d) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Agent swarm result cases gain an optional `setupIssue`, recording the test
  environment problem (its category, a summary, the evidence and a suggested fix)
  that blocked a case run against a live backend. Adds
  `AGENTIC_RUN_SETUP_ISSUE_CATEGORIES`, `AgenticRunSetupIssueCategory` and
  `AgenticRunSetupIssue`.

### Patch Changes

- [#15671](https://github.com/alwaysmeticulous/meticulous/pull/15671) [`7c12865`](https://github.com/alwaysmeticulous/meticulous/commit/7c12865fe691f939141400145285cca82e3f8bb9) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Add `sideDivergences` to `AgenticRunResultCase` and `AgentSwarmCaseResponse`: where a base-vs-head case's base run departed from the head's actions or mock data, with the case's `onSide` reason and where it happened in each side's recording. `agent agent-swarm-run-case` prints them.

- [#15711](https://github.com/alwaysmeticulous/meticulous/pull/15711) [`77fa3ba`](https://github.com/alwaysmeticulous/meticulous/commit/77fa3bac2a3302fc07bb3a7586fdee68e3280f03) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add `expandedEditedLines` option to `getTestRunJsCoverage`.

- [#15832](https://github.com/alwaysmeticulous/meticulous/pull/15832) [`5a03e69`](https://github.com/alwaysmeticulous/meticulous/commit/5a03e69fe2971343ac867b82dd3ca18c292a0a34) Thanks [@adrikoz](https://github.com/adrikoz)! - The `ci upload-assets`, `ci upload-container`, and `ci run-with-uploaded-asset-chunks` commands no longer fail when Meticulous hits GitHub's API rate limit while starting the test run and has scheduled an automatic retry; they report it as a skip instead.

- Updated dependencies [[`cb91931`](https://github.com/alwaysmeticulous/meticulous/commit/cb9193194af9901f2ecc3c9c8b5b3347958b775c), [`55e129c`](https://github.com/alwaysmeticulous/meticulous/commit/55e129c10394806241e8d1c06e96e0f9afab4b5b), [`1d8d246`](https://github.com/alwaysmeticulous/meticulous/commit/1d8d246cff84357a39e3636e7b10d6cc0df4525d), [`f522f3f`](https://github.com/alwaysmeticulous/meticulous/commit/f522f3fe3c5712d8f5b3d160bb603af772bcd971), [`598ead6`](https://github.com/alwaysmeticulous/meticulous/commit/598ead69592986e714e0a42c653e972133d23065), [`cf5e8fe`](https://github.com/alwaysmeticulous/meticulous/commit/cf5e8fed56d534f4d3dea2703a06e52a5369b39f), [`c7c35ad`](https://github.com/alwaysmeticulous/meticulous/commit/c7c35ada4f717dca17a659011f3f6b8d8907d4a0), [`af15e19`](https://github.com/alwaysmeticulous/meticulous/commit/af15e195de9e75755b314fefdb4a4b1c034d56f3), [`cb08ae9`](https://github.com/alwaysmeticulous/meticulous/commit/cb08ae9e06f9c1a9f627e5948564372ec9012299)]:
  - @alwaysmeticulous/api@3.1.0
  - @alwaysmeticulous/common@3.1.0

## 3.0.0

### Patch Changes

- [#15481](https://github.com/alwaysmeticulous/meticulous/pull/15481) [`47c5b92`](https://github.com/alwaysmeticulous/meticulous/commit/47c5b92834093c90d10207557c1e0aa4e9ff331f) Thanks [@sesajad](https://github.com/sesajad)! - Allow recorded request searches to select browser or backend traffic.

- Updated dependencies [[`20e99dd`](https://github.com/alwaysmeticulous/meticulous/commit/20e99dd0be44d777b6fd3325f8fca4155dd64d61)]:
  - @alwaysmeticulous/api@3.0.0
  - @alwaysmeticulous/common@2.347.0

## 2.350.0

### Minor Changes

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

### Patch Changes

- Updated dependencies [[`3a119af`](https://github.com/alwaysmeticulous/meticulous/commit/3a119af187ec286efc65e0862c3e5ba6fbe5a6ed), [`8fa75a6`](https://github.com/alwaysmeticulous/meticulous/commit/8fa75a6f727c92244f202395f9279184f61952f3)]:
  - @alwaysmeticulous/api@2.350.0
  - @alwaysmeticulous/common@2.347.0

## 2.349.0

### Minor Changes

- [#15143](https://github.com/alwaysmeticulous/meticulous/pull/15143) [`b635def`](https://github.com/alwaysmeticulous/meticulous/commit/b635def6c09009d768d38525b947623b13882e61) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous agent test-run-diffs`, `test-run-check`, `js-coverage`,
  `js-coverage-diff` and the check review commands now accept `--project`
  together with `--testRunId`, as long as it names the test run's own project;
  a project the run doesn't belong to is rejected with an error naming both.
  The client gains `assertTestRunInProject` for the same check.

- [#15150](https://github.com/alwaysmeticulous/meticulous/pull/15150) [`84ae5d9`](https://github.com/alwaysmeticulous/meticulous/commit/84ae5d91d9752ed03a949b6c3aebf0bbf4b89e1f) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Agentic run comparison checkpoints may now carry a `screenshotPath` on one side, and the new `AgenticRunComparisonCheckpointSide` type is exported.

### Patch Changes

- Updated dependencies [[`3515977`](https://github.com/alwaysmeticulous/meticulous/commit/3515977aaada8422c8d2af5994d3a1e081b29c1c), [`77e92d4`](https://github.com/alwaysmeticulous/meticulous/commit/77e92d4e8cf06c95ab1f3698efacf7b63c69c1d6), [`b14673a`](https://github.com/alwaysmeticulous/meticulous/commit/b14673a12a8e73f00cdbe6c9f220287a9f4ab7bf)]:
  - @alwaysmeticulous/api@2.349.0
  - @alwaysmeticulous/common@2.347.0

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

- [#15064](https://github.com/alwaysmeticulous/meticulous/pull/15064) [`0c93565`](https://github.com/alwaysmeticulous/meticulous/commit/0c93565448e313c99b44e310548ca8a25a349b76) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Agentic run result cases gain optional `comparisonPresentation` and `comparisonCheckpoints` fields for base-vs-head cases. The per-comparison `display` field is now optional and deprecated.

### Patch Changes

- Updated dependencies [[`273a88d`](https://github.com/alwaysmeticulous/meticulous/commit/273a88dc9adc4970050f059a4a905c9de6db699c), [`c10d7eb`](https://github.com/alwaysmeticulous/meticulous/commit/c10d7ebccce291b5d2e2bef28e6c8a32e07b94ba)]:
  - @alwaysmeticulous/api@2.348.0
  - @alwaysmeticulous/common@2.347.0

## 2.347.0

### Patch Changes

- [#14905](https://github.com/alwaysmeticulous/meticulous/pull/14905) [`552f837`](https://github.com/alwaysmeticulous/meticulous/commit/552f837780b7bdbd5e31c272e424b771af425812) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add optional worker-computed `runEvidence` to Agent swarm case results, listing
  the reported run's failed, hung, or slow backend requests and its page errors.
  Add optional `linkedToChange` and `linkedToChangeRationale` to case checks,
  recording whether an upheld failure was traced to the pull request's changes.

- [#14825](https://github.com/alwaysmeticulous/meticulous/pull/14825) [`ccaea2f`](https://github.com/alwaysmeticulous/meticulous/commit/ccaea2fc8d1e9e2dd03344f9c9b8dc253312a83f) Thanks [@sesajad](https://github.com/sesajad)! - Allow assets- or container-based agentic session generation requests to reference a separately uploaded backend container deployment.

- [#14877](https://github.com/alwaysmeticulous/meticulous/pull/14877) [`64531c4`](https://github.com/alwaysmeticulous/meticulous/commit/64531c4f9c4e4b9180eea8329702c36dbe87a89c) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - The `User-Agent` sent on every API request now includes the JavaScript runtime
  and its version (`@alwaysmeticulous/client/<version> node/<node version> [app label]`,
  or `bun/<version>` / `deno/<version>` under those runtimes).
- Updated dependencies [[`9b2b7ad`](https://github.com/alwaysmeticulous/meticulous/commit/9b2b7adb7f2ccf2c78a255df8914ad614ca1bda1), [`0e6c244`](https://github.com/alwaysmeticulous/meticulous/commit/0e6c244478e7947d38f312b15c63693352db4a7a)]:
  - @alwaysmeticulous/api@2.347.0
  - @alwaysmeticulous/common@2.347.0

## 2.346.0

### Minor Changes

- [#14662](https://github.com/alwaysmeticulous/meticulous/pull/14662) [`9c6571d`](https://github.com/alwaysmeticulous/meticulous/commit/9c6571d5e0c32e00add19ddacd9fb5833d306e0d) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent ignore-diff` takes a new `--reportFlake` flag that also reports the diff to Meticulous to investigate as a likely replay-engine bug. Its description now spells out which diffs to ignore and which not to.

### Patch Changes

- [#14751](https://github.com/alwaysmeticulous/meticulous/pull/14751) [`b3e154b`](https://github.com/alwaysmeticulous/meticulous/commit/b3e154b982a7a8ed06acf577891025dae9817ece) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Add optional base-vs-head comparison fields to Agent swarm run results.

- [#14762](https://github.com/alwaysmeticulous/meticulous/pull/14762) [`0ad98d7`](https://github.com/alwaysmeticulous/meticulous/commit/0ad98d7d4ff47ae05c52eb8e71a1edd27d6bb717) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add optional structured guidance to Agent swarm case checks: `headline`,
  `rootCause` with source-copied evidence, `fix` with proposed changes,
  `howToVerify`, `unconfirmed`, and `confidenceRationale`.

- [#14856](https://github.com/alwaysmeticulous/meticulous/pull/14856) [`898b58a`](https://github.com/alwaysmeticulous/meticulous/commit/898b58a31a7d51f4ed10529b0129a940cd325b6c) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `reserveAgenticTotpSlot` takes an optional `attempt`, and a declined reservation
  now reports the run's `queuePosition` and `estimatedWaitMs` in the project's
  TOTP login queue. `cancelAgenticTotpSlotWait` removes a run that stops waiting.
- Updated dependencies [[`4234233`](https://github.com/alwaysmeticulous/meticulous/commit/4234233ddfdcb9bb267b077f677986b3290dbb7e), [`5457783`](https://github.com/alwaysmeticulous/meticulous/commit/54577831d01a1f41ac659f674952d2c40cc1cc05)]:
  - @alwaysmeticulous/api@2.346.0
  - @alwaysmeticulous/common@2.343.0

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

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/common@2.343.0

## 2.344.0

### Minor Changes

- [#14667](https://github.com/alwaysmeticulous/meticulous/pull/14667) [`eeb901d`](https://github.com/alwaysmeticulous/meticulous/commit/eeb901db21edbe891b897045b60bff81a4a9629d) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `--prNumber` to the `meticulous agent` commands that resolve a test run from `--testRunId` or `--commitSha` (`test-run-for-commit`, `test-run-diffs`, `test-run-check`, `js-coverage` and `js-coverage-diff`), plus the `getTestRunForPullRequest` client function. It resolves to the latest test run for the pull request's head commit, exactly as `--commitSha` would for that commit.

### Patch Changes

- [#14629](https://github.com/alwaysmeticulous/meticulous/pull/14629) [`ed10260`](https://github.com/alwaysmeticulous/meticulous/commit/ed102608f3ccba84002490339dcf22393cc8d5c2) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add optional `stepIndex` and `media` to Agent swarm summary takeaways, pointing
  each takeaway at the step to show as a screenshot or short video clip.
- Updated dependencies [[`583cde4`](https://github.com/alwaysmeticulous/meticulous/commit/583cde4ee6cb6d93141a54754161726d1981b1d3)]:
  - @alwaysmeticulous/api@2.344.0
  - @alwaysmeticulous/common@2.343.0

## 2.343.0

### Minor Changes

- [#14529](https://github.com/alwaysmeticulous/meticulous/pull/14529) [`6c40306`](https://github.com/alwaysmeticulous/meticulous/commit/6c403068f1a334802acf9c5a25772c9f4562ffd9) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `meticulous agent approve-diff` (and the `approveDiff` client function), which approves a screenshot diff, optionally with a review comment explaining why (`--reason` together with `--x`/`--y`). It is only available on projects that turn on "Enable approve/ignore diff actions" in the project's Agents settings; on those projects `agent ignore-diff` also records a real, non-blocking ignore rather than a comment only, so an agent can pass the Meticulous check without a human review. An agent can never approve or ignore a diff a person rejected.

- [#14388](https://github.com/alwaysmeticulous/meticulous/pull/14388) [`1f67454`](https://github.com/alwaysmeticulous/meticulous/commit/1f67454377dff20468b833cf68c4e3d8528a3f89) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `meticulous agent promote-sessions`, which adds the sessions a
  `trigger-test-run --sessionIds` run replayed to the project's selected set
  straight away, rather than waiting for the next session selection.

- [#14538](https://github.com/alwaysmeticulous/meticulous/pull/14538) [`0cd78e4`](https://github.com/alwaysmeticulous/meticulous/commit/0cd78e47fee4745d707b0e40893872193a2bc134) Thanks [@linpengzhang](https://github.com/linpengzhang)! - `downloadProjectDeployment` takes an optional `includeChunkFilesIndex`. For a
  chunked deployment the response then also carries `assetChunkFilesIndexUrls`:
  a presigned URL for each chunk's `files.json`, at the same index as its
  tarball in `assetChunkTarballUrls`. Without the flag the request and response
  are unchanged.

- [#14248](https://github.com/alwaysmeticulous/meticulous/pull/14248) [`2f03f27`](https://github.com/alwaysmeticulous/meticulous/commit/2f03f27f2b26975f3328c082f0fc168d98edca99) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Stabilize the bulk stats contract with immutable event IDs, extensible event
  metadata, versioned response envelopes, explicit project identity and resolved
  UTC ranges, test-run status/coverage/timing fields, and daily finalization and
  exclusion details.

### Patch Changes

- [#14603](https://github.com/alwaysmeticulous/meticulous/pull/14603) [`55e1317`](https://github.com/alwaysmeticulous/meticulous/commit/55e1317ac3c31d79c0790c1356dc3cab26056566) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Expose independent Agent swarm failed-case checks, including confidence-gated
  diagnosis and recommended-fix Markdown, and their traces.

- [#14603](https://github.com/alwaysmeticulous/meticulous/pull/14603) [`55e1317`](https://github.com/alwaysmeticulous/meticulous/commit/55e1317ac3c31d79c0790c1356dc3cab26056566) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add an optional `setup` flag on Agent swarm steps so leading positioning
  steps can be distinguished from the behaviour under test.

- [#14223](https://github.com/alwaysmeticulous/meticulous/pull/14223) [`563519b`](https://github.com/alwaysmeticulous/meticulous/commit/563519bf957dc1e186756a643bbd12c6413a547d) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add optional `outOfProjectScope` on `AgenticChangedFile` so Agent swarm can
  tell which PR files sit outside the app a project deploys.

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

- [#14307](https://github.com/alwaysmeticulous/meticulous/pull/14307) [`749e76e`](https://github.com/alwaysmeticulous/meticulous/commit/749e76efa3ceb90280964a049f8d8ac5a495ca41) Thanks [@sesajad](https://github.com/sesajad)! - Treat `wfat-` workflow API tokens as API tokens, not OAuth JWTs, when deciding how to authenticate a client.

- [#14426](https://github.com/alwaysmeticulous/meticulous/pull/14426) [`4cb6038`](https://github.com/alwaysmeticulous/meticulous/commit/4cb60387aec93b56fbced9d9304e23e628c0bfc6) Thanks [@Que3216](https://github.com/Que3216)! - Export `getWebappBaseUrl`, which resolves the webapp's base URL from `METICULOUS_API_URL` (the local frontend for a localhost API, otherwise https://app.meticulous.ai).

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

- [#14059](https://github.com/alwaysmeticulous/meticulous/pull/14059) [`acc089e`](https://github.com/alwaysmeticulous/meticulous/commit/acc089ec7433d3e153d2747d68dd0986714c39ba) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Export `DIFFS_SUMMARY_CLIENT_VERSION`, the agent diffs-summary contract version
  this client speaks, so other callers of the endpoint can send the same version
  rather than hardcoding their own.

- [#14280](https://github.com/alwaysmeticulous/meticulous/pull/14280) [`e39b749`](https://github.com/alwaysmeticulous/meticulous/commit/e39b749689249c9e63274ea3b828d67056ba7680) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Accept Agent swarm memory observations of category `irrelevant-overlay`,
  including the dismiss-control selector later runs use to close that overlay.

- [#14451](https://github.com/alwaysmeticulous/meticulous/pull/14451) [`a155cd2`](https://github.com/alwaysmeticulous/meticulous/commit/a155cd27860c29bdf235e9a7d1b17b3d2da9d721) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Remove the internal agentic session-generation repo read and lease functions
  (`getAgenticChangedFiles`, `getAgenticRepoFile`, `searchAgenticRepoCode`,
  `getAgenticFileChanges`, `listAgenticRepoTree`, `listAgenticRepoSourceFiles`,
  the `*AgenticRepoLease` helpers, and their types) from the public client. They
  are only used by internal Meticulous services.

- [#14449](https://github.com/alwaysmeticulous/meticulous/pull/14449) [`1a8e23c`](https://github.com/alwaysmeticulous/meticulous/commit/1a8e23c5833b277d34458f0ef41fdfef7636d8a5) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Remove the internal `session-transform-discovery` repo read and lease functions
  (`getDiscoveryRepoFile`, `getDiscoveryRepoFiles`, `searchDiscoveryRepoCode`,
  `listDiscoveryRepoTree`, the `*DiscoveryRepoLease` helpers, and their types) from
  the public client. They are only used by internal Meticulous services.

- [#14185](https://github.com/alwaysmeticulous/meticulous/pull/14185) [`78a17a0`](https://github.com/alwaysmeticulous/meticulous/commit/78a17a055881e844da7c952ccd90e0b8fd38b205) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Report a replay that hasn't finished as `{ status: "processing", message }` on
  the replay coverage and replay-diff coverage-diff endpoints (the client's
  `getReplayJsCoverage` / `getReplayDiffJsCoverage` return
  `T | TestRunProcessingResponse`), rather than "no coverage artifact". The
  `js-coverage --replayId` and `js-coverage-diff --replayDiffId` commands poll
  such a result through, and accept `--dontWaitForTestRunToComplete` to print the
  backend's own processing body — message included, as every other command does —
  under `--json` instead. A replay no live test run is working on keeps its
  terminal answer rather than being polled for one that is never coming.

- [#14282](https://github.com/alwaysmeticulous/meticulous/pull/14282) [`d66e097`](https://github.com/alwaysmeticulous/meticulous/commit/d66e097432517d04220be6a378c22ebe861ea975) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add the `ingestion_size_limit` session abandonment reason, reported for sessions
  that were shortened during ingestion because they exceeded the maximum size.

- [#14466](https://github.com/alwaysmeticulous/meticulous/pull/14466) [`22ca559`](https://github.com/alwaysmeticulous/meticulous/commit/22ca55928aa6bcae3b070fe89b6b797f3d8931ba) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `meticulous agent sessions` can drop sessions recorded by Agent swarm
  (`--excludeAgentReviewSessions`), keep only sessions whose recording captured
  the page's HTML document (`--requireInitialNavigationResponse`), and add a
  `source` column naming what recorded each session (`--includeSource`).
- Updated dependencies [[`5484f7a`](https://github.com/alwaysmeticulous/meticulous/commit/5484f7ad990482a4da5ccfe6ef21738d3f626a68), [`de3af7b`](https://github.com/alwaysmeticulous/meticulous/commit/de3af7bc7822a0dabae11bcd9107a6d251b8baea), [`0cd78e4`](https://github.com/alwaysmeticulous/meticulous/commit/0cd78e47fee4745d707b0e40893872193a2bc134), [`d3e4881`](https://github.com/alwaysmeticulous/meticulous/commit/d3e488113feffb7b4f7907d9e8c57182a3b29b5b), [`b629828`](https://github.com/alwaysmeticulous/meticulous/commit/b6298281cd86924123b02d5ff23406ed7cd682db), [`0cd64b3`](https://github.com/alwaysmeticulous/meticulous/commit/0cd64b305c76be5a1c20888c3a2499d4784994b1), [`de76ab1`](https://github.com/alwaysmeticulous/meticulous/commit/de76ab1d8c7074c49ccddaa36abfe282427a4e02), [`31ee500`](https://github.com/alwaysmeticulous/meticulous/commit/31ee500b8e1b782bd7cf852b061fd097ba1c52ae), [`2f03f27`](https://github.com/alwaysmeticulous/meticulous/commit/2f03f27f2b26975f3328c082f0fc168d98edca99)]:
  - @alwaysmeticulous/api@2.343.0
  - @alwaysmeticulous/common@2.343.0

## 2.342.0

### Minor Changes

- [#13904](https://github.com/alwaysmeticulous/meticulous/pull/13904) [`761ced3`](https://github.com/alwaysmeticulous/meticulous/commit/761ced3b1a3466e44e747a10387f1c12bf784538) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous agent sessions --orderBy` gains `selectedSince`, listing the selected set by when each session entered it, and a new `--order` reverses any ordering (including the default `createdAt`). The sentinel for a session no selection cycle holds is renamed from `unknown:not-added-by-a-cycle` to `unknown:added-after-last-cycle`, which is what it means — and is why it sorts as the most recent entrance rather than as a missing value. `not-added-by-a-cycle` stays in `SELECTED_SINCE_UNKNOWN_REASONS` as a deprecated, never-returned value so code built against the previous spelling still compiles.

### Patch Changes

- [#13905](https://github.com/alwaysmeticulous/meticulous/pull/13905) [`874594b`](https://github.com/alwaysmeticulous/meticulous/commit/874594b6fa0367e11d1994ee200a2854ceb0dd7b) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous agent sessions --includeAdditionalCoverage` adds the coverage each selected session contributed over everything picked before it, at its own step in the selection's greedy pick order, and `--orderBy=additionalCoverage` sorts by it. The unit — original source lines, or raw bundle characters for a project whose replays have no mapped source coverage — is the same for every row and is named in the response's notes.

- [#13888](https://github.com/alwaysmeticulous/meticulous/pull/13888) [`59f1d46`](https://github.com/alwaysmeticulous/meticulous/commit/59f1d468aacace4f2a83e2b6111d6446c6528011) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous agent test-run-diffs` now explains a poll timeout as the test run still running — which is what it means, since the server waits out an unfinished run rather than reporting it as a failure — instead of suggesting something may have gone wrong.

## 2.341.1

### Patch Changes

- [#13821](https://github.com/alwaysmeticulous/meticulous/pull/13821) [`93b3323`](https://github.com/alwaysmeticulous/meticulous/commit/93b33234401b5b7d32b172df70a3ae09dfd9590f) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Agent-uploaded asset and container builds are now ephemeral. Use the
  `deploymentId` returned by `agent upload-build` to trigger or re-trigger that
  build; later `commitSha` lookups only discover persistent deployments uploaded
  by CI.

- [#13466](https://github.com/alwaysmeticulous/meticulous/pull/13466) [`bfed1ae`](https://github.com/alwaysmeticulous/meticulous/commit/bfed1aeec9b065d6ee1de5227cf3f47fefe44279) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `--selectedSet` to `meticulous agent sessions`, narrowing the listing to the project's selected set — as it stands now for the bare flag, or as of a given date/datetime. `--includeSelectedSince` adds a `selectedSince` column with the selection cycle each session entered that set at, or an `unknown:<reason>` sentinel naming why the entrance couldn't be dated. `--orderBy` chooses the order: `rank` lists the set in its own greedy pick order instead of the default `createdAt`.

- [#13708](https://github.com/alwaysmeticulous/meticulous/pull/13708) [`6ac587a`](https://github.com/alwaysmeticulous/meticulous/commit/6ac587aa229ac754ae3200b0a25452673abfe8fb) Thanks [@calebgcc](https://github.com/calebgcc)! - Include Chrome crash diagnostics when downloading replay artifacts, including failed replays without other artifacts.

## 2.341.0

### Minor Changes

- [#13700](https://github.com/alwaysmeticulous/meticulous/pull/13700) [`9bd77d4`](https://github.com/alwaysmeticulous/meticulous/commit/9bd77d4f8d2a7f4eb278d3b38d11adfa28b8fc5b) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add `test_run_completed` to test-run event stats, with a `testRun` snapshot matching `stats/test-runs`.

### Patch Changes

- [#13451](https://github.com/alwaysmeticulous/meticulous/pull/13451) [`2bfaf4c`](https://github.com/alwaysmeticulous/meticulous/commit/2bfaf4caf2ad48bdf96c5863a7a50594e022c263) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Make `agent js-coverage` usable on a large repo: `--summary` for the run's aggregate totals, `--includeLineCounts` for per-file counts instead of ranges, server-side `--orderBy`/`--limit`/`--offset`, and a repeatable `--globFilter`. `agent js-coverage-diff` now also diffs two whole test runs, with `--summary` for the aggregate difference.

  Every paged command now reports which rows you got in the same shape, e.g. `files 101-200 of 4000; use --offset and/or --limit to view more, or --limit=0 for all`. `agent sessions` reports its page the same way (`sessions 1-100; use --offset and/or --limit to view more`) instead of a bare count, and says when an `--offset` lands past the end rather than reporting the project as having no sessions. `agent test-run-stats`, `project-daily-stats` and `test-run-event-stats` use the same shape, naming the exact `--offset` or `--cursor` to repeat the call with.

  `--orderBy` on a numeric column now also decides which files are eligible, so `--orderBy=uncoveredLines --limit=50` really is the fifty least-covered files — previously the files with nothing executed at all were dropped before ordering. `js-coverage-diff` relays the backend's structural refusals (the run is a base run, or has no base to compare against) as plain errors, and its `--summary` reports an unfinished run as `null` rather than an empty file list.

- [#13451](https://github.com/alwaysmeticulous/meticulous/pull/13451) [`2bfaf4c`](https://github.com/alwaysmeticulous/meticulous/commit/2bfaf4caf2ad48bdf96c5863a7a50594e022c263) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Every paged `agent` command now reports which rows you got in one shape, written once by the backend rather than separately by each surface: `files 1-100 of 4000 with coverage; use --offset and/or --limit to view more`, and the same for `sessions`, `test-run-stats`, `project-daily-stats` and `test-run-event-stats` (which names the `--cursor` to continue with, being the one value you cannot derive yourself).

  Whether another page exists is now always stated — silence about paging means you have everything. A total is included wherever the endpoint can count cheaply; `sessions` reports none, since counting a large project's sessions costs more than the page itself.

  `--limit=0` is gone: there is no unlimited mode on any command. `--limit` is bounded per command (coverage and sessions cap at 1000) and defaults to 100 everywhere. When you need more than a page, narrow the question instead — `--summary`, `--orderBy`, `--globFilter`.

- [#13671](https://github.com/alwaysmeticulous/meticulous/pull/13671) [`3c56cba`](https://github.com/alwaysmeticulous/meticulous/commit/3c56cba67e47a7aab19e8770c262db9bfb2e5fdf) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Serve a base run's coverage with a caveat rather than refusing it when the run hasn't replayed its whole selected set. Coverage responses may now carry `notes`, which the CLI relays to stderr.

- [#13587](https://github.com/alwaysmeticulous/meticulous/pull/13587) [`52fd8cd`](https://github.com/alwaysmeticulous/meticulous/commit/52fd8cd2b11aab937f788df9e721fb0749f1452f) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Expose test-run, daily-project, and test-run-event reporting statistics through the Meticulous client and the new `meticulous agent test-run-stats`, `project-daily-stats`, and `test-run-event-stats` commands.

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

- Updated dependencies [[`2bfaf4c`](https://github.com/alwaysmeticulous/meticulous/commit/2bfaf4caf2ad48bdf96c5863a7a50594e022c263), [`7ba9937`](https://github.com/alwaysmeticulous/meticulous/commit/7ba9937936ffa87430ea6720f0730c4fa02e1ae3), [`52fd8cd`](https://github.com/alwaysmeticulous/meticulous/commit/52fd8cd2b11aab937f788df9e721fb0749f1452f), [`03e7e22`](https://github.com/alwaysmeticulous/meticulous/commit/03e7e22f534d2b1ca7b1dcd3cb66fa73e7637ae8), [`9bd77d4`](https://github.com/alwaysmeticulous/meticulous/commit/9bd77d4f8d2a7f4eb278d3b38d11adfa28b8fc5b)]:
  - @alwaysmeticulous/api@2.341.0
  - @alwaysmeticulous/common@2.341.0

## 2.340.0

### Minor Changes

- [#13716](https://github.com/alwaysmeticulous/meticulous/pull/13716) [`15e4af3`](https://github.com/alwaysmeticulous/meticulous/commit/15e4af301761667ecd8a35910c4684013fdaa0ec) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous auth logout` now revokes the stored refresh token at the identity provider before deleting it locally, so the session behind it can no longer be refreshed. Revocation is best-effort: logout still completes when the identity provider is unreachable, with a warning that the session stays valid until it expires. `@alwaysmeticulous/client` exports the new `revokeOAuthRefreshToken` helper.

- [#13615](https://github.com/alwaysmeticulous/meticulous/pull/13615) [`0063737`](https://github.com/alwaysmeticulous/meticulous/commit/006373729256fa9e9a9a69acb949aba3aacc4cf7) Thanks [@Que3216](https://github.com/Que3216)! - Add `searchTestRuns`, wrapping `POST /api/test-runs/search`. The listing takes the same filters as GraphQL `testRunsForProject` except built-in-check issue filters, and the backend caps `limit` at 200. Curate-diffs workflow tokens may call this route.

## 2.339.0

### Minor Changes

- [#13515](https://github.com/alwaysmeticulous/meticulous/pull/13515) [`9ca4bfd`](https://github.com/alwaysmeticulous/meticulous/commit/9ca4bfdcf93de1d2a2fa77b8601fbb5b264dc37a) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add `getDiscoveryRepoFiles`, wrapping `POST session-transform-discovery/repo/files`. The discovery worker previously fetched one file per HTTP call; this batch helper takes up to 500 paths and returns found/missing/skipped entries from repo-server `POST /v1/git/files`.

- [#13522](https://github.com/alwaysmeticulous/meticulous/pull/13522) [`08a3c37`](https://github.com/alwaysmeticulous/meticulous/commit/08a3c37d222a72174fd710f1b20ad073a45bf7e6) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add a bulk mode to `getAgenticFileChanges`: omit `path` or pass `paths[]` to receive `{ files: { path, diff }[] }` from one `POST repo/file-changes` call. A single `path` still returns today's `{ diff }` payload.

### Patch Changes

- [#13591](https://github.com/alwaysmeticulous/meticulous/pull/13591) [`a2982b2`](https://github.com/alwaysmeticulous/meticulous/commit/a2982b20132375ce8297ecb2c721c8318bbebd34) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Treat a backend `commentsDisabledForAuthor` response as a successful skip rather than a failed trigger. Asset and container uploads still persist; the CLI and launcher log the skip and exit 0 instead of throwing when no test run is created for a PR author who will not receive CI comments.

- [#13295](https://github.com/alwaysmeticulous/meticulous/pull/13295) [`38b4c9e`](https://github.com/alwaysmeticulous/meticulous/commit/38b4c9ee01e85e0049a0a4d85fe89d8ee7c4d96c) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous agent complete-base-run` no longer asks for a selected session another test run has already replayed on the same build with the same replay configuration. The response carries a new `reusedSessionCount` saying how many were reused, and the command reports it: their coverage joins the run's total once the run has been post-processed, which the command schedules itself when no chunk workflow is left to do it. A session another run is replaying right now is likewise left to it, counted separately by `inFlightElsewhereSessionCount` — it becomes reused when that run finishes, so it is still worth waiting for rather than beyond recovering.

- [#13493](https://github.com/alwaysmeticulous/meticulous/pull/13493) [`542651c`](https://github.com/alwaysmeticulous/meticulous/commit/542651c722e1da6efb8e2e78b5a3030317c8f54c) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent trigger-test-run --deploymentId` and the underlying `agentUploadGitDiffBuild` / `agentTriggerTestRun` client calls now reject a `deploymentId`, `commitSha`, or `baseSha` that isn't a single opaque token (no whitespace, `/`, `\`, or `:`) before making any request. This catches the case where a script or agent captures a failed `agent upload-build` call's error output (or a file path) instead of its actual `deploymentId`, and passes that text straight through — previously this silently reached the backend as a deployment lookup key, surfacing only as a confusing "Deployment ... not found" error.

- [#13326](https://github.com/alwaysmeticulous/meticulous/pull/13326) [`40c22ee`](https://github.com/alwaysmeticulous/meticulous/commit/40c22ee73e7db27d0d44a46e300cc88e2564ab8f) Thanks [@Que3216](https://github.com/Que3216)! - Recognize workflow credentials in the agent `whoami` command.

- Updated dependencies [[`a2982b2`](https://github.com/alwaysmeticulous/meticulous/commit/a2982b20132375ce8297ecb2c721c8318bbebd34)]:
  - @alwaysmeticulous/api@2.339.0
  - @alwaysmeticulous/common@2.338.0

## 2.338.0

### Patch Changes

- Updated dependencies [[`70c1858`](https://github.com/alwaysmeticulous/meticulous/commit/70c1858df2915bd3f19bb17b3976ac91b06aff85), [`cfbf0fb`](https://github.com/alwaysmeticulous/meticulous/commit/cfbf0fb8b7d3f4b57ebb3eded1d804c5cdcf0fa0)]:
  - @alwaysmeticulous/common@2.338.0
  - @alwaysmeticulous/api@2.338.0

## 2.337.1

### Patch Changes

- [#13343](https://github.com/alwaysmeticulous/meticulous/pull/13343) [`376e029`](https://github.com/alwaysmeticulous/meticulous/commit/376e02973a67a487dd12e6e02c74897016f7b784) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Expose featured Agent Review flow media metadata on run summaries.

- [#13351](https://github.com/alwaysmeticulous/meticulous/pull/13351) [`1320f6a`](https://github.com/alwaysmeticulous/meticulous/commit/1320f6a4a5a3d8c3287a4d8dde66e5d4166fedd9) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Export `AgenticRunMockDataProvenance` and persist optional worker-computed mock data provenance (recorded/modified/generated response counts plus the strict recorded-only recheck verdict) on `AgenticRunResultCase`.

- [#13318](https://github.com/alwaysmeticulous/meticulous/pull/13318) [`1b49d0e`](https://github.com/alwaysmeticulous/meticulous/commit/1b49d0e737ac543546011131973c213b36fa6cdf) Thanks [@OCzarnecki](https://github.com/OCzarnecki)! - Retry asset uploads that S3 rejects with a `RequestTimeout`. S3 closes an upload connection it has not read from for 20 seconds and answers HTTP 400 with `<Code>RequestTimeout</Code>`; because 400 was treated as a client error, a single stalled socket — a GC pause, a slow corporate proxy — failed the whole upload instead of being retried. Other 400s remain fatal.

## 2.337.0

### Patch Changes

- [#13213](https://github.com/alwaysmeticulous/meticulous/pull/13213) [`3891080`](https://github.com/alwaysmeticulous/meticulous/commit/38910800eb3a4c2a31a493cc3a3c587afb461350) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add optional `hasTestFlows` on `completeAgenticRunResult`.

- [#13148](https://github.com/alwaysmeticulous/meticulous/pull/13148) [`29af649`](https://github.com/alwaysmeticulous/meticulous/commit/29af6499880586f90df5b364de5bbb2d7df05696) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Export `AgenticRunModelUsage` and persist optional per-model token buckets on `AgenticRunTraceUsage`.

- [#13285](https://github.com/alwaysmeticulous/meticulous/pull/13285) [`3905911`](https://github.com/alwaysmeticulous/meticulous/commit/3905911d54a2b9f379603802759c28bff7875e81) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Add `similarGroupId` filter and field to agent test-run-diffs so a shared Similar-group gallery link can fetch the full set of related diffs.

- Updated dependencies [[`75ff7b6`](https://github.com/alwaysmeticulous/meticulous/commit/75ff7b64134dd9e568ef99a73f7efa2dd285fde8), [`77ad454`](https://github.com/alwaysmeticulous/meticulous/commit/77ad4548a97176b57bdd5a771a7cc32c2f6316a2)]:
  - @alwaysmeticulous/api@2.337.0
  - @alwaysmeticulous/common@2.336.0

## 2.336.0

### Minor Changes

- [#12944](https://github.com/alwaysmeticulous/meticulous/pull/12944) [`1b407f1`](https://github.com/alwaysmeticulous/meticulous/commit/1b407f19cd41dc9ada905904facc2dc5e42eb321) Thanks [@OCzarnecki](https://github.com/OCzarnecki)! - `ci run-with-uploaded-asset-chunks` now exits with code 4, rather than the generic 1, when `--sessionFilter` excludes every session that would otherwise have been replayed, so a pipeline can tell "nothing to test" apart from a real failure.

- [#12954](https://github.com/alwaysmeticulous/meticulous/pull/12954) [`37009f7`](https://github.com/alwaysmeticulous/meticulous/commit/37009f71b2f4b0d938ddb55d03826d1387f2a200) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Expose bounded Agent Review project-memory candidates on run result blobs.

### Patch Changes

- [#12907](https://github.com/alwaysmeticulous/meticulous/pull/12907) [`18b7686`](https://github.com/alwaysmeticulous/meticulous/commit/18b7686edfa667c07d6e4e93485f181ba4614f38) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Report `actionEndTimestampMs` on agentic review steps so a player can pace the action separately from the wait for its verification screenshot.

- Updated dependencies [[`f17af6e`](https://github.com/alwaysmeticulous/meticulous/commit/f17af6e22eef995d432d1c4fabbc278e6ea32743), [`f4c8e15`](https://github.com/alwaysmeticulous/meticulous/commit/f4c8e15932d055ef966a3686c811f1f9b4ee56e1), [`eae72ee`](https://github.com/alwaysmeticulous/meticulous/commit/eae72ee83b3e39a41ecef63fab4f9d9773a45f48)]:
  - @alwaysmeticulous/api@2.336.0
  - @alwaysmeticulous/common@2.336.0

## 2.335.0

### Minor Changes

- [#12892](https://github.com/alwaysmeticulous/meticulous/pull/12892) [`62e6413`](https://github.com/alwaysmeticulous/meticulous/commit/62e6413d589fafce57a9ad82c70adebe845f533a) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add optional inclusive line ranges to Agent Review repository file reads.

### Patch Changes

- [#12905](https://github.com/alwaysmeticulous/meticulous/pull/12905) [`313c3fa`](https://github.com/alwaysmeticulous/meticulous/commit/313c3faf3ea263bd1226fa1fff63e6f0e538abdc) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Let the asset and container upload paths report how they resolved the base, so a run that ends up with no base can be explained from the backend logs rather than from the customer's CI log.

## 2.334.0

### Patch Changes

- Updated dependencies [[`a169be3`](https://github.com/alwaysmeticulous/meticulous/commit/a169be364e19cda80cd24b21181ab3c373ba59a0)]:
  - @alwaysmeticulous/api@2.334.0
  - @alwaysmeticulous/common@2.333.1

## 2.333.1

### Patch Changes

- [#12849](https://github.com/alwaysmeticulous/meticulous/pull/12849) [`a275471`](https://github.com/alwaysmeticulous/meticulous/commit/a275471c200f7bc0c63a1002d65cdfdf7681b3df) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - No-op patch release of every public package.

- Updated dependencies [[`a275471`](https://github.com/alwaysmeticulous/meticulous/commit/a275471c200f7bc0c63a1002d65cdfdf7681b3df)]:
  - @alwaysmeticulous/api@2.333.1
  - @alwaysmeticulous/common@2.333.1

## 2.333.0

### Minor Changes

- [#12825](https://github.com/alwaysmeticulous/meticulous/pull/12825) [`6836d5a`](https://github.com/alwaysmeticulous/meticulous/commit/6836d5a2afbf41c60a27fe4e07ff29121bc555cd) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add a `no-diff` agentic not-testable category, used when the commit under test has no pull request and so no changed behaviour to review.

## 2.332.0

### Patch Changes

- [#12700](https://github.com/alwaysmeticulous/meticulous/pull/12700) [`c403e95`](https://github.com/alwaysmeticulous/meticulous/commit/c403e9599fb890e205c15d08174a06b0644f1c94) Thanks [@sesajad](https://github.com/sesajad)! - Return the backend-minted `agenticRunId` for agentic session generation launches instead of the legacy workflow run id.

- [#12665](https://github.com/alwaysmeticulous/meticulous/pull/12665) [`3624196`](https://github.com/alwaysmeticulous/meticulous/commit/362419699ae036afb7195cc0e47c972df2210b4d) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add `takeBaseWorkflowDispatchLease`, which asks the backend whether this caller should be the one to dispatch a build of a base commit when several callers may be about to build the same one.

- [#12808](https://github.com/alwaysmeticulous/meticulous/pull/12808) [`2f7c1ef`](https://github.com/alwaysmeticulous/meticulous/commit/2f7c1ef0692096323d0e74587c8fb1f798c62432) Thanks [@adrikoz](https://github.com/adrikoz)! - `meticulous onboard` now opens a browser sign-in when you are not logged in, instead of asking you to run `auth login` first. The OAuth page for that flow omits the agent-facing steps shown on the ordinary sign-in wall.

- [#12808](https://github.com/alwaysmeticulous/meticulous/pull/12808) [`2f7c1ef`](https://github.com/alwaysmeticulous/meticulous/commit/2f7c1ef0692096323d0e74587c8fb1f798c62432) Thanks [@adrikoz](https://github.com/adrikoz)! - The OAuth callback success page no longer prints the "set Meticulous up for your coding agent" steps (install the CLI, add the MCP server, `npx skills add`) when the login came from `meticulous onboard`. That run installs those itself, so the steps contradicted the run in progress. The plain `auth login` flow is unchanged.

- Updated dependencies [[`b7dde7f`](https://github.com/alwaysmeticulous/meticulous/commit/b7dde7f8f95bddb959fe548610762864dd67f63d), [`b7dde7f`](https://github.com/alwaysmeticulous/meticulous/commit/b7dde7f8f95bddb959fe548610762864dd67f63d), [`a6943e7`](https://github.com/alwaysmeticulous/meticulous/commit/a6943e7d1519193a2958a3129091f6bc80abe8a4), [`65a40b1`](https://github.com/alwaysmeticulous/meticulous/commit/65a40b11a270fd5acfad66d6418140dee1426f10)]:
  - @alwaysmeticulous/api@2.332.0
  - @alwaysmeticulous/common@2.332.0

## 2.331.2

### Patch Changes

- [#12669](https://github.com/alwaysmeticulous/meticulous/pull/12669) [`be6e14a`](https://github.com/alwaysmeticulous/meticulous/commit/be6e14aeee646706157e728d1fbf325e659ef23d) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Serve a base run's coverage when a small share of its selected set can never be replayed, rather than refusing that commit permanently. `agent complete-base-run` reports `unobtainableSessionCount`, and stops waiting for sessions nothing will retry.

- [#12669](https://github.com/alwaysmeticulous/meticulous/pull/12669) [`be6e14a`](https://github.com/alwaysmeticulous/meticulous/commit/be6e14aeee646706157e728d1fbf325e659ef23d) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Align base-run completion with coverage readiness, and keep commit lookup output limited to the test run id and status.

## 2.331.1

### Patch Changes

- [#12634](https://github.com/alwaysmeticulous/meticulous/pull/12634) [`c7a028b`](https://github.com/alwaysmeticulous/meticulous/commit/c7a028b28300ee2e4cef43a9a2b396828b3f76c0) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Retry incomplete Docker image pushes and include backend container-upload diagnostics in client errors.

## 2.331.0

### Minor Changes

- [#12543](https://github.com/alwaysmeticulous/meticulous/pull/12543) [`819647c`](https://github.com/alwaysmeticulous/meticulous/commit/819647c71df1e983a33a1e75f00dbd7d34c7c883) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `meticulous ci agent-test` now forwards every `METICULOUS_STAGING_*` environment variable to the project's configured login flow as a generic login-option map, so new login options no longer require a CLI upgrade. This includes the new `METICULOUS_STAGING_SKIP_EMAIL_CLIENT_ID`: a trusted-automation client id passed to the staging app's login page (as `skipEmailClientId` in the login URL) so the agentic totp login flow can bypass an email device-verification challenge the worker cannot answer.

### Patch Changes

- [#12550](https://github.com/alwaysmeticulous/meticulous/pull/12550) [`cf1dc40`](https://github.com/alwaysmeticulous/meticulous/commit/cf1dc4061871eeb3bd14bb085743fdb7b084e3e7) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Expose when a recorded request search result is a near match.

- [#12551](https://github.com/alwaysmeticulous/meticulous/pull/12551) [`5f64efb`](https://github.com/alwaysmeticulous/meticulous/commit/5f64efb034e5880e5f78164a974389b54d616061) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Expose whether an agent review case was blocked by the application or test environment.

- Updated dependencies []:
  - @alwaysmeticulous/common@2.326.0

## 2.330.0

### Minor Changes

- [#12368](https://github.com/alwaysmeticulous/meticulous/pull/12368) [`4300670`](https://github.com/alwaysmeticulous/meticulous/commit/43006703e6c4da1cc646bfe2cd6e501882f36daf) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - New `agent complete-base-run` command (and `complete_base_run` MCP tool): replays the selected sessions a base run has not run yet, to complete its coverage information. A base run replays sessions on demand for whichever PRs compare against it, so it can sit at any fraction of the project's selected set. `agent js-coverage` now refuses such a run, saying how many sessions are missing, instead of reporting an understated total — complete the run, or pass `--latestForProject` for the project's overall coverage.

### Patch Changes

- [#12493](https://github.com/alwaysmeticulous/meticulous/pull/12493) [`f3f3a5c`](https://github.com/alwaysmeticulous/meticulous/commit/f3f3a5caac23c71252b66df2898fd889fc549d70) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Adds `reportAgenticRunFailure`, the agentic worker's dying report: it moves the
  run to a terminal `failed` status with the error that killed it, so a crashed
  run surfaces immediately instead of sitting `scheduled`/`running` until the
  backend's staleness reaper times it out.
- Updated dependencies []:
  - @alwaysmeticulous/common@2.326.0

## 2.328.0

### Minor Changes

- [#12458](https://github.com/alwaysmeticulous/meticulous/pull/12458) [`bc8ff00`](https://github.com/alwaysmeticulous/meticulous/commit/bc8ff00296dbee5ee25386a1b9b7b1252dfca8b9) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add `--appPort` to `meticulous ci agent-test` so uploaded-assets agentic runs serve the frontend on a stable origin (`http://localhost:8000` by default) that staging CORS allowlists can pin.

- [#12434](https://github.com/alwaysmeticulous/meticulous/pull/12434) [`4fb60b8`](https://github.com/alwaysmeticulous/meticulous/commit/4fb60b8d04fa0f122609efe3ab99a4462ca83f27) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add `--trustedOrigins` to `ci agent-test` so uploaded-assets agentic runs can allowlist extra HTTPS origins that the frontend calls with absolute cross-origin URLs.

- [#12405](https://github.com/alwaysmeticulous/meticulous/pull/12405) [`6a97671`](https://github.com/alwaysmeticulous/meticulous/commit/6a976713186d6592cdc1867d6451328cb51870cd) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Agentic run result steps can now name (part of) their URL as the step's evidence. `AgenticRunResultStep` gains `urlHighlightRange` — a character range into the step's verification route group, resolved by the worker from the substring the agent reported — plus the worker-internal `urlHighlight` it is resolved from. Both are optional, so blobs written by older workers read unchanged and `AGENTIC_RESULT_VERSION` is not bumped.

- [#12391](https://github.com/alwaysmeticulous/meticulous/pull/12391) [`77b0b49`](https://github.com/alwaysmeticulous/meticulous/commit/77b0b49662720e5a7fb459cb73e306915b7da6b5) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `MeticulousClient`'s methods now resolve to `Response<T>` rather than a return type the caller names. The `R` type parameter was implemented as an unchecked cast, so a call site could assert any return type and still receive the response envelope at runtime. Type parameters now read response-first, request-body-second on all four methods: `get<TestRun>(url)` in place of `get<unknown, { data: TestRun }>(url)`, and `post<Res, Req>(url, body)` where the request type is worth naming.

  **Migration note:** this is a breaking type change for direct callers of `MeticulousClient`. A two-generic call like `client.get<unknown, { data: TestRun }>(url)` no longer compiles. More importantly, `client.post<RequestBody>(url, body)` still compiles but now types the _response_ as `RequestBody` instead of the request — that single-generic form was previously used to name the request body, and must be dropped or moved to the second parameter (`client.post<ResponseBody, RequestBody>(url, body)`).

## 2.327.0

### Patch Changes

- Updated dependencies [[`18f08df`](https://github.com/alwaysmeticulous/meticulous/commit/18f08df1169dadd792e1b20308e092e5611a2c79), [`ea7d1b4`](https://github.com/alwaysmeticulous/meticulous/commit/ea7d1b40ec04a6e876d9312e8d2385dc619c4e93)]:
  - @alwaysmeticulous/api@2.327.0
  - @alwaysmeticulous/common@2.326.0

## 2.326.0

### Minor Changes

- [#12052](https://github.com/alwaysmeticulous/meticulous/pull/12052) [`00066d3`](https://github.com/alwaysmeticulous/meticulous/commit/00066d3f830390c2df1227044bc172789abba7da) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Agent Review runs can now report that a pull request has no browser-exercisable changes, including a category and evidence-backed reason.

- [#12232](https://github.com/alwaysmeticulous/meticulous/pull/12232) [`d4b5a1e`](https://github.com/alwaysmeticulous/meticulous/commit/d4b5a1e52e37e5ff6e20a7dba7f6894285ce7f3b) Thanks [@sesajad](https://github.com/sesajad)! - Added `searchRecordedRequests` and `getRecordedRequest`, which look up a project's recorded requests by request shape — the same fuzzy hash network patching uses — and read one back in full. Matching ignores values and query strings and considers only structure (for GraphQL the operation names, variable names and field paths; otherwise the top-level keys of the JSON body), so an exemplar with placeholder ids still matches the recorded request.

- [#12145](https://github.com/alwaysmeticulous/meticulous/pull/12145) [`84feae7`](https://github.com/alwaysmeticulous/meticulous/commit/84feae7f6b335a4445206b6c17a7168cbbcfded2) Thanks [@sesajad](https://github.com/sesajad)! - Add canonical route-group metadata to agentic result screenshot evidence.

- [#12085](https://github.com/alwaysmeticulous/meticulous/pull/12085) [`c810f6f`](https://github.com/alwaysmeticulous/meticulous/commit/c810f6f58ae213f9d3d878f3f9f9c2bcfa9b94a5) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Agentic run result steps can include a user-friendly reason explaining failed or blocked outcomes.

- [#12123](https://github.com/alwaysmeticulous/meticulous/pull/12123) [`88d0868`](https://github.com/alwaysmeticulous/meticulous/commit/88d086862afbf39bb24f798566ca67981220b12b) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous agent test-run-check` (MCP: `get_test_run_check`) now caps how much of a report it returns inline. A report over the cap returns a short notice plus a `url` to download the full report, instead of the full text — the CLI prints the notice and the URL on the plain-text path, and both are available as `text`/`url` with `--json`.

- [#11580](https://github.com/alwaysmeticulous/meticulous/pull/11580) [`ac2e48b`](https://github.com/alwaysmeticulous/meticulous/commit/ac2e48b1b28f3c3fa361d31e4aaa3582ffb96055) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Support a server-driven extension of the base polling window. When a run is triggered with `--waitForBase` and no base exists yet, `baseNotFound` responses can now carry an `extraBasePollTimeoutMs` hint (set per project via a backend feature flag); `pollWhileBaseNotFound` adds it to its default 5-minute window, re-reading the hint on every retry. Responses without the hint behave exactly as before.

- [#12212](https://github.com/alwaysmeticulous/meticulous/pull/12212) [`bca9805`](https://github.com/alwaysmeticulous/meticulous/commit/bca980587b44e428c9a4f5c3e84b9af1ee9041c7) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `TestRun.configData` and `getTestRunForCommit`'s response now expose whether a run is a lazy session-pool base — which can settle into `Success`/`Failure` without ever passing through `Partial`. `meticulous agent test-run-diffs`, `test-run-check`, and `js-coverage --prDiffOnly` now reject any session-pool run client-side, matching the backend's rejection for these commands (previously the CLI's own pre-check only caught one still `Partial`; a session-pool run that had settled still reached the server and was correctly rejected there, just via a round trip instead of instantly). This includes a session-pool run that also triggered eager session selection on a main-branch push — its diffs/checks/PR-diff-scoped coverage are not reachable through these three commands even though it represents a change of its own; plain (non-`prDiffOnly`) `js-coverage` is unaffected and continues to serve any session-pool run's coverage normally.

- [#12064](https://github.com/alwaysmeticulous/meticulous/pull/12064) [`abd232d`](https://github.com/alwaysmeticulous/meticulous/commit/abd232db2372fa03babc4cda95f683256e116053) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous agent test-run-checks` is renamed to `meticulous agent test-run-check` (MCP: `get_test_run_check`), since it operates on a single check; the client's exported `getTestRunCheckReport` is unaffected but the CLI command name changed. The new `--availableIds` flag on `test-run-check` (MCP: `get_test_run_check_available_ids`) lists the check IDs that have reported results for a test run, exposed on the client as `getTestRunCheckAvailableIds`.

### Patch Changes

- [#12149](https://github.com/alwaysmeticulous/meticulous/pull/12149) [`e369a5a`](https://github.com/alwaysmeticulous/meticulous/commit/e369a5af5f90fca48bdfdd7adecc7908bd7472d3) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Allow agentic review steps to choose distinct highlight selectors for a shared explicit screenshot (`highlight` / `beforeHighlight` on `AgenticRunResultStep`), so adjacent steps can reuse one image without inheriting the same highlight region.

- [#11995](https://github.com/alwaysmeticulous/meticulous/pull/11995) [`04c8bc7`](https://github.com/alwaysmeticulous/meticulous/commit/04c8bc7258c2ea2055651e029b6ee5d762d87a0b) Thanks [@sesajad](https://github.com/sesajad)! - Add `requestAgenticProgressUpload` and the `AgenticRunProgressSnapshot` types: the agentic session generation worker now streams a throttled per-case progress snapshot to S3 (overwriting `progress.json` next to the run's artifacts) from the moment its plan exists until it reports its terminal result.

- [#11650](https://github.com/alwaysmeticulous/meticulous/pull/11650) [`654b4c5`](https://github.com/alwaysmeticulous/meticulous/commit/654b4c5bfac3bd4c94c63eaecf804b1231980c97) Thanks [@claude](https://github.com/apps/claude)! - Add agent setup steps to the OAuth login success page: the CLI install command or, alternatively, the MCP server URL, then the agent skills install command, and a link to the agent setup docs

- [#12186](https://github.com/alwaysmeticulous/meticulous/pull/12186) [`cbb227c`](https://github.com/alwaysmeticulous/meticulous/commit/cbb227c3fe7df7fa4d01f02b4b425fb012c1b62b) Thanks [@sesajad](https://github.com/sesajad)! - Allow configured agentic staging logins to receive a CI-supplied TOTP secret.

- Updated dependencies [[`f1c9afa`](https://github.com/alwaysmeticulous/meticulous/commit/f1c9afaf7d88f35487ed7e625dccebc930a90ee2), [`e31cd70`](https://github.com/alwaysmeticulous/meticulous/commit/e31cd700185109bf0591167fa0a28c7dfda25742), [`bc5e33d`](https://github.com/alwaysmeticulous/meticulous/commit/bc5e33df47f22fc88fe956b4c1202163dc4fa813), [`bca9805`](https://github.com/alwaysmeticulous/meticulous/commit/bca980587b44e428c9a4f5c3e84b9af1ee9041c7)]:
  - @alwaysmeticulous/common@2.326.0
  - @alwaysmeticulous/api@2.326.0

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

- [#12021](https://github.com/alwaysmeticulous/meticulous/pull/12021) [`8e26cb9`](https://github.com/alwaysmeticulous/meticulous/commit/8e26cb9de09cdd8c90db9b1c187c87fd3becf913) Thanks [@calebgcc](https://github.com/calebgcc)! - `meticulous download replay` now also fetches the replay's `app-container-logs.ndjson` when one exists. Most replays have no such artifact, and the server omits the key entirely in that case, so the download is unchanged for them. `getReplayV3DownloadUrls` gains an opt-in `includeAppContainerLogs` option for callers that want the artifact located.

- Updated dependencies []:
  - @alwaysmeticulous/common@2.324.0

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

- [#11871](https://github.com/alwaysmeticulous/meticulous/pull/11871) [`b89a9e8`](https://github.com/alwaysmeticulous/meticulous/commit/b89a9e82013b34552b044443b80e65c297f8c487) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add an optional evidence-backed diagnosis to agentic run result cases.

- [#11805](https://github.com/alwaysmeticulous/meticulous/pull/11805) [`2f1c1cc`](https://github.com/alwaysmeticulous/meticulous/commit/2f1c1cc6dce21dd4ac39b58936ed0993e944e1f5) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `AgenticRunResultStep` now carries optional `actionIds` plus before/after screenshot paths and highlight regions for automatic action capture. Explicit verification still uses `screenshotPath` / `highlightRegion`; older single pre-action frames are exposed as `legacyActionScreenshot*` fields.

- [#11905](https://github.com/alwaysmeticulous/meticulous/pull/11905) [`71dae8b`](https://github.com/alwaysmeticulous/meticulous/commit/71dae8b638e96c9c8f0c642f79df2c89ceb4b4ea) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Project-scoped commands that come back empty (`agent test-run-for-commit`, `agent sessions`, and every command that resolves a test run from a commit) now name the project they searched and how to change it, since an unexpectedly empty result is usually the wrong project rather than missing data.

  `auth get-project` and `auth set-project` gained `--json`, and `auth whoami --json` now reports the token's project under `selectedProject` (the key its OAuth output already used, and the one the matching MCP tool uses) — `pinnedProject` remains as a deprecated alias. The four `auth` commands now resolve through `agent/whoami`, `agent/projects` and `agent/project` rather than the `oauth/*` endpoints the CLI also uses internally, so each command is one request; their output is unchanged.

- [#11877](https://github.com/alwaysmeticulous/meticulous/pull/11877) [`b1f6156`](https://github.com/alwaysmeticulous/meticulous/commit/b1f61565c15626c704e6892cab658c4059785297) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add agent CLI and client support for retrieving builtin and custom non-visual check reports.

- Updated dependencies [[`daf7259`](https://github.com/alwaysmeticulous/meticulous/commit/daf72590468aee89a73dea858d003efe41385b75), [`297a0f5`](https://github.com/alwaysmeticulous/meticulous/commit/297a0f57c2acbb26e48c8f346b463f240212941f), [`b1f6156`](https://github.com/alwaysmeticulous/meticulous/commit/b1f61565c15626c704e6892cab658c4059785297)]:
  - @alwaysmeticulous/common@2.324.0
  - @alwaysmeticulous/api@2.324.0

## 2.323.0

### Minor Changes

- [#11727](https://github.com/alwaysmeticulous/meticulous/pull/11727) [`583b59c`](https://github.com/alwaysmeticulous/meticulous/commit/583b59c9d32fa3c21575765f8475a00f315d7b1d) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add pre-action screenshot paths and highlight regions to agentic run result steps, allowing reviewers to inspect the targeted element before an interaction alongside its post-action state.

- [#11673](https://github.com/alwaysmeticulous/meticulous/pull/11673) [`a579631`](https://github.com/alwaysmeticulous/meticulous/commit/a579631e702203e78c81435b43162efec60893cf) Thanks [@sesajad](https://github.com/sesajad)! - `AgenticRunResultBlob` now carries a top-level `version`, so a reader holding only the document can tell whether it can interpret it. The redundant `version` fields on `AgenticRunSummary` and `AgenticRunTraces` are removed — the document's version now covers them.

- [#11707](https://github.com/alwaysmeticulous/meticulous/pull/11707) [`15c3c0a`](https://github.com/alwaysmeticulous/meticulous/commit/15c3c0a1d173992db7963bf7f6bfc00831d26157) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add concise agentic case outcome summaries and distinguish cases skipped by execution limits from behavioral failures and blockers.

- [#11661](https://github.com/alwaysmeticulous/meticulous/pull/11661) [`0ef2f27`](https://github.com/alwaysmeticulous/meticulous/commit/0ef2f27855381b29551b3f7b90ac92b6ed03e92d) Thanks [@sesajad](https://github.com/sesajad)! - Agentic run results are now uploaded straight to S3 through a presigned URL rather than POSTed inline. `reportAgenticRunResult` is replaced by `requestAgenticResultUpload` followed by `completeAgenticRunResult`, and the uploaded document's shape is exported as `AgenticRunResultBlob`.

- [#11757](https://github.com/alwaysmeticulous/meticulous/pull/11757) [`672e710`](https://github.com/alwaysmeticulous/meticulous/commit/672e710e504b843d84ea0dae85612390b2b0ad26) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add screenshot content hashes to agentic run result steps so reviewers can identify duplicate visual evidence across different artifact paths.

- [#11715](https://github.com/alwaysmeticulous/meticulous/pull/11715) [`fed0068`](https://github.com/alwaysmeticulous/meticulous/commit/fed00687ed753102ecaad6e5f5aabbf089e5e9f1) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Return all diffs by default when there are at most five, apply representative selection above that threshold (falling back to every matching diff for `--onlyUnreviewed` if the representative subset has already been fully reviewed), expose response-level `selectionApplied` metadata, and remove `isSelected` from current full-diff results. `--onlyRejected`/`--onlyWithComments` are unaffected by the cap and always return every matching diff.

- [#11653](https://github.com/alwaysmeticulous/meticulous/pull/11653) [`3abdf06`](https://github.com/alwaysmeticulous/meticulous/commit/3abdf06b85ef1b9d054b54ab500c6462a4556c3c) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add a terminal `Skipped` test run status for runs that deliberately do not execute (e.g. when no base test run is available). The client sends a `clientVersion` on `getTestRun` so the backend can return `Skipped` to new clients and downgrade it to `Aborted` for pinned older CLIs.

### Patch Changes

- [#11522](https://github.com/alwaysmeticulous/meticulous/pull/11522) [`4c2c367`](https://github.com/alwaysmeticulous/meticulous/commit/4c2c367837bd717fcaa471730b3ac8c9224766d8) Thanks [@sesajad](https://github.com/sesajad)! - Add the API surface for persistent agentic testcases: `requestAgenticTestcasesUpload` presigns the run's testcase bundle (the verbatim code of every testcase, which the next run on the same PR inherits as its baseline), and the run result now carries per-testcase `provenance`.

- [#11689](https://github.com/alwaysmeticulous/meticulous/pull/11689) [`2c15475`](https://github.com/alwaysmeticulous/meticulous/commit/2c15475d9661cd496699f07901fd487800b717d1) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `onlyWithComments` to `agent test-run-diffs`, the client API, and the hosted MCP tool, and report `numWithOpenComments` in the `--counts` totals.

  Multiple `only*` row filters now combine as a union: a difference is returned if it matches any enabled filter, so combining them widens the result rather than narrowing it. Requesting `onlyUnreviewed` together with `onlyRejected` previously failed with a `400` / `CliUserError`; that error is gone and the pair now returns both sets, so a caller that was relying on it to catch a mis-set flag pair gets a larger result instead.

- Updated dependencies [[`54741e1`](https://github.com/alwaysmeticulous/meticulous/commit/54741e1ab73a0e2ffa40e59eb7a0f8340b309095), [`8346ef7`](https://github.com/alwaysmeticulous/meticulous/commit/8346ef7ff80d1e24f1ce692a61789083a0cb187e), [`3abdf06`](https://github.com/alwaysmeticulous/meticulous/commit/3abdf06b85ef1b9d054b54ab500c6462a4556c3c)]:
  - @alwaysmeticulous/common@2.323.0
  - @alwaysmeticulous/api@2.323.0

## 2.322.0

### Minor Changes

- [#11624](https://github.com/alwaysmeticulous/meticulous/pull/11624) [`57c6f62`](https://github.com/alwaysmeticulous/meticulous/commit/57c6f6231fee758b3598d7e961d6422dbfb22b56) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Support companion assets when uploading a Docker container. Previously `--companionAssetsFolder`/`--companionAssetsZip`/`--companionAssetsRegex` only worked with `ci run-with-tunnel`; `ci upload-container` now accepts the same flags, plus a new `--companionAssetsPathInImage` to serve a bundle straight out of a path inside the uploaded image itself, with no local copy needed.

## 2.321.0

### Minor Changes

- [#11571](https://github.com/alwaysmeticulous/meticulous/pull/11571) [`064702f`](https://github.com/alwaysmeticulous/meticulous/commit/064702f02963eff44863ea6676c015e60e5276c1) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add open review-comment counts to test-run diffs and add diff-comments CLI/MCP retrieval with nested replies, with resolved comments available on request. Share exact JSON serialization between CLI and MCP outputs.

- [#11574](https://github.com/alwaysmeticulous/meticulous/pull/11574) [`b5b2c6b`](https://github.com/alwaysmeticulous/meticulous/commit/b5b2c6ba1b85d3e5c8090802b9c947bcb98a5734) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Simplify `agent test-run-diffs` output by removing redundant `index` and `outcome` fields and making `mismatchFraction` opt-in via `--includeMismatchFraction`. This also changes `getTestRunDiffsSummary`'s return type in `@alwaysmeticulous/client`: `DiffsSummaryResponse.data` is now `DiffsSummaryDiff[]` (a flat `{ replayDiffId, screenshotName, ... }` list) instead of the nested `DiffsSummaryReplayDiff[]` (one entry per replay diff, each with a `screenshots` array) — a compile break for any direct caller of `getTestRunDiffsSummary`.

- [#11570](https://github.com/alwaysmeticulous/meticulous/pull/11570) [`3096d56`](https://github.com/alwaysmeticulous/meticulous/commit/3096d56bbb7341fd2af918050bf59496b9a57e28) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add an `--onlyRejected` filter to `agent test-run-diffs` and the corresponding `onlyRejected` option to the client API. The hosted `get_test_run_diffs` MCP tool now exposes the same filter.

### Patch Changes

- Updated dependencies [[`3529e08`](https://github.com/alwaysmeticulous/meticulous/commit/3529e081dc13602a463e3d47c64b674316777722), [`064702f`](https://github.com/alwaysmeticulous/meticulous/commit/064702f02963eff44863ea6676c015e60e5276c1)]:
  - @alwaysmeticulous/api@2.321.0
  - @alwaysmeticulous/common@2.321.0

## 2.320.0

### Minor Changes

- [#11597](https://github.com/alwaysmeticulous/meticulous/pull/11597) [`70bac9c`](https://github.com/alwaysmeticulous/meticulous/commit/70bac9c3859ae034b3acccc059323cdc313b1873) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add agent-written summary takeaways to agentic run results.

## 2.319.0

### Minor Changes

- [#11548](https://github.com/alwaysmeticulous/meticulous/pull/11548) [`539f672`](https://github.com/alwaysmeticulous/meticulous/commit/539f672e598db9270ac5014dc43632a08b827fa5) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add optional per-step outcomes and screenshot highlight regions to agentic run results.

### Patch Changes

- Updated dependencies [[`46fce61`](https://github.com/alwaysmeticulous/meticulous/commit/46fce6165d356e006bd432c16c194034cce4b7c9), [`4bc27fe`](https://github.com/alwaysmeticulous/meticulous/commit/4bc27fed7e2e3b837cb10738dd9e4df5754e3a2b)]:
  - @alwaysmeticulous/api@2.319.0
  - @alwaysmeticulous/common@2.310.0

## 2.318.0

### Minor Changes

- [#11553](https://github.com/alwaysmeticulous/meticulous/pull/11553) [`d9267a0`](https://github.com/alwaysmeticulous/meticulous/commit/d9267a01c67a677f21f1d7e3dcdf4936633d6616) Thanks [@claude](https://github.com/apps/claude)! - Add `meticulous ci label-commit` command (and `labelCommit` client API) for attaching labels to commits. The only supported label for now is `not-relevant`, which marks a commit as not affecting the app under test so base test run resolution can skip over it when looking for a test run to compare against.

### Patch Changes

- [#11526](https://github.com/alwaysmeticulous/meticulous/pull/11526) [`8e70c70`](https://github.com/alwaysmeticulous/meticulous/commit/8e70c70c295cf5f34374a19b218b0711dd2ad260) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add optional `traces` to `AgenticRunResult`, carrying structured planner and per-case agent traces (`AgenticRunTraces`, `AgenticRunTrace`, `AgenticRunTraceEvent`, `AgenticRunTraceUsage`) reported by agentic-session-generation workers.

## 2.316.1

### Patch Changes

- [#11535](https://github.com/alwaysmeticulous/meticulous/pull/11535) [`4fa92e5`](https://github.com/alwaysmeticulous/meticulous/commit/4fa92e5017b750814239ecf2d10443b9dfd560ba) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add test type and feature group metadata to agentic run result cases.

- [#11430](https://github.com/alwaysmeticulous/meticulous/pull/11430) [`ee12bbe`](https://github.com/alwaysmeticulous/meticulous/commit/ee12bbea3fa268e30ac6bf6d335fbef694ee3287) Thanks [@sesajad](https://github.com/sesajad)! - Add `getAgenticRunCoverage`, which reads one agentic session generation run's edit-coverage (the executable and covered edited line ranges per file). The counterpart to `getTestRunJsCoverage` for the normal test run, so both sides of a PR's edited-line coverage can be read as data and compared over a shared denominator.

## 2.316.0

### Minor Changes

- [#11500](https://github.com/alwaysmeticulous/meticulous/pull/11500) [`6ba0dd6`](https://github.com/alwaysmeticulous/meticulous/commit/6ba0dd62bc7cba90c344e80b6167a2c1c3ee9e56) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `@alwaysmeticulous/client` gains `declareClientAppInfo(appInfo)`, which labels the `User-Agent` of every client the process subsequently creates — including clients built deep inside dependencies, which is why it goes through the environment rather than the `appInfo` option. An identity already present in the environment wins, so an outer consumer that labelled the process (e.g. a GitHub Action that then invokes the CLI) keeps its attribution.

  The CLI now calls it at the start of `main`, so requests made by a CLI command are labelled `cli`. This makes CLI traffic distinguishable from direct use of the client as a library: a process that declares nothing sends the bare client `User-Agent`, which is therefore the signature of code that imported the package and called it directly. Nothing changes for consumers that already set `appInfo` or `METICULOUS_CLIENT_USER_AGENT_SUFFIX`.

- [#11448](https://github.com/alwaysmeticulous/meticulous/pull/11448) [`061d6fb`](https://github.com/alwaysmeticulous/meticulous/commit/061d6fb0038caa690245acbbbe66248fe9386bef) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Allow container-based agentic PR tests to use recorded-session network mocks.

### Patch Changes

- [#11431](https://github.com/alwaysmeticulous/meticulous/pull/11431) [`b20dc05`](https://github.com/alwaysmeticulous/meticulous/commit/b20dc05866f60875b8589e4e8ac7837c07da542c) Thanks [@sesajad](https://github.com/sesajad)! - Add `isAgenticRunCancelled`, which reports whether an agentic session generation run has been cancelled (currently: superseded by a newer run for the same PR). The in-cluster worker polls it throughout a run and aborts its agent on the first `cancelled: true`, exiting without reporting a result.

- [#11482](https://github.com/alwaysmeticulous/meticulous/pull/11482) [`80151d6`](https://github.com/alwaysmeticulous/meticulous/commit/80151d63704a7acae0c157d112cb39825c1ce287) Thanks [@sesajad](https://github.com/sesajad)! - Narrow `AgenticRunResultCase.steps` to `AgenticRunResultStep[]`. Plain-string steps were the shape older agentic-session-generation workers reported; every current worker sends structured steps, and the backend now rejects strings.

- [#11449](https://github.com/alwaysmeticulous/meticulous/pull/11449) [`777bfaf`](https://github.com/alwaysmeticulous/meticulous/commit/777bfaf0c3c169a367b3bba7244973023a2908f3) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `meticulous crawl` now resolves auth the same way as other commands (explicit `--apiToken` → OAuth login → `METICULOUS_API_TOKEN` → legacy config file), so it honors `meticulous auth set-project` and prompts for a browser login when no credentials are stored, instead of silently recording into whatever project a legacy config-file token points at. Also fixes `--maxNumSessions` closing the browser before the manual-login prompt: the cap is now only enforced once crawling actually starts, and sessions recorded while logging in no longer count towards it.

- Updated dependencies []:
  - @alwaysmeticulous/common@2.310.0

## 2.315.0

### Minor Changes

- [#11388](https://github.com/alwaysmeticulous/meticulous/pull/11388) [`5931dfd`](https://github.com/alwaysmeticulous/meticulous/commit/5931dfd6fd798e1a45cf5f507005e71e9018396f) Thanks [@claude](https://github.com/apps/claude)! - Add a customer-facing `meticulous crawl` command. It crawls your app from a given start URL in a local headed browser — pausing first so you can manually log in — records the visited pages as sessions, and then creates a test run from them. Auth uses your project API token; the sessions and test run are always scoped to that project.

### Patch Changes

- [#11356](https://github.com/alwaysmeticulous/meticulous/pull/11356) [`62f456b`](https://github.com/alwaysmeticulous/meticulous/commit/62f456b0587d1fbed430e532b25bfabd7e2a4c93) Thanks [@sesajad](https://github.com/sesajad)! - Report agentic run edit-coverage in a compact, non-redundant per-file range shape. `AgenticRunCoverage` now carries `perFile: { path, executableEditedRanges, coveredEditedRanges }[]` + `unobservedFiles` (covered ⊆ executable), replacing the previous per-file counts + residual ranges. Aggregate counts, the fraction, and residual-uncovered ranges are derived by consumers via `@alwaysmeticulous/coverage-utils` helpers rather than transported redundantly.

- [#11354](https://github.com/alwaysmeticulous/meticulous/pull/11354) [`e021d1c`](https://github.com/alwaysmeticulous/meticulous/commit/e021d1c4d587c629f1d67a5deb85bb6243608505) Thanks [@sesajad](https://github.com/sesajad)! - Add optional `agenticRunId` to `reportAgenticRunResult` so the agentic session generation worker can echo back the run id the backend minted at launch, letting the backend update the exact run record (falling back to project + commit matching when absent).

- [#11380](https://github.com/alwaysmeticulous/meticulous/pull/11380) [`95053ea`](https://github.com/alwaysmeticulous/meticulous/commit/95053ea5c096a25076452e32ac9e8b07f8ce3fe7) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Report agentic runs with structured steps, screenshots and run metadata. `ReportAgenticRunResultCase.steps` now accepts `AgenticRunResultStep` objects (`description`, `kind`, optional `detail` and `screenshotPath`) alongside the plain strings it accepted before, `reportAgenticRunResult` takes optional `runMetadata` (`startedAt`, `finishedAt`, `model`, `iterations`), and the new `requestAgenticArtifactUploads` presigns PUT URLs so a run's referenced screenshots can be uploaded next to its result. `reportAgenticRunResult` now also returns `recorded`, telling the caller whether the result was actually persisted against a run.

- [#11325](https://github.com/alwaysmeticulous/meticulous/pull/11325) [`f3c5e3b`](https://github.com/alwaysmeticulous/meticulous/commit/f3c5e3b77edd8cd1cf9de3c1e28c308a86247a45) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Print the device-login verification URL on its own line so terminal URL detection and copy/paste don't truncate the query parameters.

- Updated dependencies []:
  - @alwaysmeticulous/common@2.310.0

## 2.314.0

### Minor Changes

- [#11328](https://github.com/alwaysmeticulous/meticulous/pull/11328) [`21b5979`](https://github.com/alwaysmeticulous/meticulous/commit/21b59793a2e0819f70062b544879abae43b023c9) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Add `meticulous agent submit-feedback` (and the `submitAgentFeedback` client function) so AI coding agents can submit free-form feedback about Meticulous — whether it helped catch or debug a problem, what was confusing, and what information would have made their task easier — optionally tagged with an outcome, test run, skill, and agent name/model.

## 2.313.1

### Patch Changes

- [#11314](https://github.com/alwaysmeticulous/meticulous/pull/11314) [`47f4c67`](https://github.com/alwaysmeticulous/meticulous/commit/47f4c6784db1ef66a2a11a8806549909d38c227d) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Allow the CLI and client to proceed without an API token, omitting the Authorization header so environments that inject auth can work. On 401/403 responses when no token was sent, surface guidance that authentication is probably missing.

## 2.313.0

### Minor Changes

- [#11208](https://github.com/alwaysmeticulous/meticulous/pull/11208) [`3eaa104`](https://github.com/alwaysmeticulous/meticulous/commit/3eaa10473902958c66bc903bb98c3ad35bd10f6b) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add an uploaded-assets mode to agentic PR-time testing. The new `meticulous ci agent-test` command accepts exactly one of `--localImageTag`, `--assetsDir`, or `--assetsUploadId`, plus an optional `--backendUrl` pointing at a customer staging backend (credentials are read from `METICULOUS_STAGING_USERNAME` / `METICULOUS_STAGING_PASSWORD`, proxied path prefixes from `--backendProxyPaths`, default `/api`). With assets targets the agent worker serves the uploaded frontend itself and either reverse-proxies API calls to the staging backend or stubs them from recorded sessions when no backend is given. The client gains the `AgenticAppTarget` discriminated union (`container` / `assets`) and `AgenticAssetsBackend` types, and `remote-replay-launcher`'s `generateSessions` can now upload an assets directory (or reuse an existing upload) instead of a container image.

### Patch Changes

- [#11249](https://github.com/alwaysmeticulous/meticulous/pull/11249) [`b72db94`](https://github.com/alwaysmeticulous/meticulous/commit/b72db94c764ca46ee0bd2d71fe5b4c2e9a0ef05f) Thanks [@sesajad](https://github.com/sesajad)! - `GetAgenticChangedFilesResponse` now includes `baseSha`, the resolved PR base commit sha (already computed server-side to diff `changed-files`), so a caller that only has the head commit sha can call `getRelevantSessions`.

- [#11224](https://github.com/alwaysmeticulous/meticulous/pull/11224) [`474ad7e`](https://github.com/alwaysmeticulous/meticulous/commit/474ad7eaa1d2a4c072305af9e6ae8b419dd19046) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Add `catalog-maintenance/*` API functions for the per-project session-mutation catalog-maintenance worker: `launchCatalogMaintenance` (submit a worker run), `getCatalogMaintenanceWorkflowStatus`, and `requestCatalogMaintenanceProposalUpload` (mint a size-pinned presigned PUT for the worker's proposal). All endpoints are project-API-token gated on the catalog-maintenance project setting.

- [#11224](https://github.com/alwaysmeticulous/meticulous/pull/11224) [`474ad7e`](https://github.com/alwaysmeticulous/meticulous/commit/474ad7eaa1d2a4c072305af9e6ae8b419dd19046) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Add `session-transform-discovery/*` repo access API functions (`getDiscoveryRepoFile`, `searchDiscoveryRepoCode`, `listDiscoveryRepoTree`, and the `acquireDiscoveryRepoLease`/`getDiscoveryRepoLeaseStatus`/`heartbeatDiscoveryRepoLease`/`releaseDiscoveryRepoLease` lease lifecycle). Same request/response shapes as the agentic session-generation repo surface, served under a separate endpoint gated on the session-mutation catalog-maintenance project setting.

## 2.312.0

### Minor Changes

- [#11137](https://github.com/alwaysmeticulous/meticulous/pull/11137) [`a45a77f`](https://github.com/alwaysmeticulous/meticulous/commit/a45a77f8157baa074cea216cdb9c620066750187) Thanks [@OCzarnecki](https://github.com/OCzarnecki)! - Add `--latestForProject` to `meticulous agent js-coverage`. It resolves the project's preferred latest successful test run—the same run used by the webapp's project coverage view—and returns that run's whole-run coverage with the existing coverage columns and filters. `--project` optionally overrides an OAuth user's configured default project; project API tokens derive the project from the token. The client exposes the same operation as `getProjectJsCoverage`.

### Patch Changes

- [#11196](https://github.com/alwaysmeticulous/meticulous/pull/11196) [`d1ba630`](https://github.com/alwaysmeticulous/meticulous/commit/d1ba63009cdcb1227f9bdfe03af27a87ca7f819b) Thanks [@sesajad](https://github.com/sesajad)! - Add `getAgenticFileChanges` (posts to `agentic-session-generation/repo/file-changes`), returning a single changed file's unified diff (raw patch text) so the agent can see exactly what a file changed and the worker can compute edit-coverage from it. Also add an optional `coverage` field (edit-coverage: covered vs executable edited lines, per-file residual ranges) to `ReportAgenticRunResultParams` so an agentic run can report how much of the PR's changed code its generated sessions exercised.

- Updated dependencies [[`2b3c422`](https://github.com/alwaysmeticulous/meticulous/commit/2b3c422c47804ec7adfa79b4375c6bda7887c73c)]:
  - @alwaysmeticulous/api@2.312.0
  - @alwaysmeticulous/common@2.310.0

## 2.311.0

### Minor Changes

- [#11080](https://github.com/alwaysmeticulous/meticulous/pull/11080) [`7803a09`](https://github.com/alwaysmeticulous/meticulous/commit/7803a0993df1757f7cac69813630f16744fe9b91) Thanks [@sesajad](https://github.com/sesajad)! - Add client helpers for the agentic worker to prewarm and hold a durable repo-server lease for its whole run: `acquireAgenticRepoLease`, `getAgenticRepoLeaseStatus`, `heartbeatAgenticRepoLease`, and `releaseAgenticRepoLease`. The three source-read helpers (`getAgenticRepoFile`, `searchAgenticRepoCode`, `listAgenticRepoTree`) now accept an optional lease reference (`runId` / `leaseId` / `podInstanceId`, via the new `AgenticRepoLeaseRef`) so reads borrow the warm pod instead of acquiring a fresh short-lived lease each time; omitting it falls back to the previous per-read behaviour.

- [#11176](https://github.com/alwaysmeticulous/meticulous/pull/11176) [`eeb76d2`](https://github.com/alwaysmeticulous/meticulous/commit/eeb76d2d381179852f572e54f99a0d644dcd3770) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `meticulous auth login --device` (OAuth 2.0 Device Authorization Grant), so users can log in from remote or sandboxed machines — SSH sessions, containers, cloud coding agents — where a browser can't reach the CLI's localhost callback. `--non-interactive` is unchanged and still prints a loopback URL for same-machine completion; use `--device` instead when the browser is on a different machine.

### Patch Changes

- [#11080](https://github.com/alwaysmeticulous/meticulous/pull/11080) [`7803a09`](https://github.com/alwaysmeticulous/meticulous/commit/7803a0993df1757f7cac69813630f16744fe9b91) Thanks [@sesajad](https://github.com/sesajad)! - Add agentic source-read client methods so the agent can inspect the project's code, not just the PR diff: `getAgenticRepoFile` (read a file), `searchAgenticRepoCode` (ripgrep), `listAgenticRepoTree` (browse the tree), and `getAgenticChangedFiles` (list the PR's changed files). Each posts to the matching `agentic-session-generation/repo/*` (or `/changed-files`) endpoint and returns cap-free results served off the project's repo-server mirror.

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

- [#10444](https://github.com/alwaysmeticulous/meticulous/pull/10444) [`bc65ecf`](https://github.com/alwaysmeticulous/meticulous/commit/bc65ecf98fd34887ed2d76c8cc1f22d5bb7ec882) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Replace `reportAgenticProducedSessions` with `reportAgenticRunResult`, which reports the agent's whole run result — the cases it exercised (each with a title, steps, outcome, session ids, and optional notes) — rather than only the produced session ids. Adds the `AgenticRunResultCase` / `AgenticRunResultCaseOutcome` types and posts to `agentic-session-generation/result`.

- [#11063](https://github.com/alwaysmeticulous/meticulous/pull/11063) [`c500bb7`](https://github.com/alwaysmeticulous/meticulous/commit/c500bb70a38d0d019727e30f7613a6305a0c01ca) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `meticulous agent sessions` to list a project's most recently created sessions (newest first) — useful for finding the id of a session you just recorded. Default columns: `id`, `createdAt` (the stored row timestamp and the ordering basis), `recordedAt` (for a non-original session, the root session's recording time; otherwise the same as `createdAt`), `recordedBy`, `status` (`original`, `patched`, `sliced`, or `mutated`). Opt into `startUrl` with `--includeStartUrl` and `abandonedReason` with `--includeAbandonedReason`. Filter with `--createdSince`/`--createdUntil` (row timestamp), `--recordedSince`/`--recordedUntil` (root recording time), `--recordedBy` (recording identity), `--excludeSyntheticSessions` (also drops the `status` column), and `--visitedUrlFilter` (a glob where only `*` is a wildcard, matched against visited URLs and the startUrl). `--limit` defaults to 100 (max 1000) and always applies; `--offset` pages through further. `--json` outputs a bare array (matching the new hosted MCP tool, `get_sessions`).

- Updated dependencies [[`b22d975`](https://github.com/alwaysmeticulous/meticulous/commit/b22d9752538e6efdbfe74a14c002e61764c9fb0e), [`0d35d4d`](https://github.com/alwaysmeticulous/meticulous/commit/0d35d4d136ea4b0d5a7c0395189203e5831b6081)]:
  - @alwaysmeticulous/api@2.310.0
  - @alwaysmeticulous/common@2.310.0

## 2.308.0

### Minor Changes

- [#10900](https://github.com/alwaysmeticulous/meticulous/pull/10900) [`2df15a2`](https://github.com/alwaysmeticulous/meticulous/commit/2df15a295f6cce4e60754bba7ca4efc2c9dcaa37) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent test-run-diffs --counts` now reports aggregate totals from a dedicated, server-side counts endpoint (`getTestRunDiffsSummaryCounts`) instead of counting the fetched list client-side — so it returns just the numbers rather than transferring the full diffs list. The counts are: `numReplays` (executed replay comparisons), `numDiffs` (deduplicated user-visible differences), and the decision breakdown `numApproved` / `numIgnored` / `numRejected` / `numUnreviewed` (which sum to `numDiffs`). Computed live server-side (replay diffs + `diff_decisions`), so no diffs-summary computation/poll is needed.

- [#10900](https://github.com/alwaysmeticulous/meticulous/pull/10900) [`2df15a2`](https://github.com/alwaysmeticulous/meticulous/commit/2df15a295f6cce4e60754bba7ca4efc2c9dcaa37) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent test-run-diffs` can now surface PR review decisions. `--includeReviewDecisions` adds a `decision` column/field per diff (`accepted` / `rejected` / `ignored` / `unreviewed`; `unreviewed` when undecided or the run has no PR), resolved against the test run's PR at request time. `--onlyUnreviewed` returns just the differences still awaiting review — across every difference, not only the selected representative subset (it implies `--includeAllDiffs`, so each row carries the `isSelected` column to tell selected from unselected differences). For a count of what's left to review without listing them, use `--counts`, whose `numUnreviewed` (part of the decision breakdown) gives that number. Both are opt-in query params, so no diffs-summary contract version bump.

## 2.307.0

### Minor Changes

- [#10679](https://github.com/alwaysmeticulous/meticulous/pull/10679) [`73b0b40`](https://github.com/alwaysmeticulous/meticulous/commit/73b0b401960bdd2e5f7b87aa3ac8d8f05f6f156e) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent test-run-diffs` now reports differences only, aligned with the shared difference classifier. The `--includeMatches` flag is removed (matching screenshots, known flakes, and screenshots downstream of a divergence are no longer part of the summary), and the `total` column is dropped. The `index` column is now always emitted as a global rank: a flat priority rank by default, or a replayDiff-grouped rank under `--orderByReplayDiffs`. `agent image-urls`, `agent image-files`, and `agent dom-diff` continue to work for any replay diff + `screenshotName` (including screenshots with no diff) when you need to inspect a screenshot that isn't in the summary.

- [#10853](https://github.com/alwaysmeticulous/meticulous/pull/10853) [`09610cb`](https://github.com/alwaysmeticulous/meticulous/commit/09610cb51b85bc763123b537917a19e04d09aa10) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous auth set-project` now persists the selected project as a per-user setting on the backend, instead of in a local file — so it's consistent across machines and visible to the hosted MCP server, which has no access to local files. A new `meticulous auth get-project` prints the resolved project for scripting. `meticulous auth login` selects a project after logging in: an explicit `--project` (or, interactively, the picker) is persisted, a sole accessible project is auto-selected, and an existing default is respected as-is — so a returning `--non-interactive` login succeeds instead of failing for lack of a picker. `--project` on both `set-project` and `login` accepts a bare id, an `organization/name` slug, or a unique bare name (resolved server-side), not just the full slug. `meticulous auth logout` leaves the backend setting untouched (it's account state, not machine state). On the first OAuth-authenticated command after upgrading, any existing local `selected-project.json` is migrated to the backend setting once and then removed. The default can be changed but not cleared from the UI/CLI (the choice is always _which_ project, never none).

  `@alwaysmeticulous/client` gains `getOAuthDefaultProject`, `setOAuthDefaultProject`, and `resolveDefaultProjectId`; it no longer exports `getStoredProjectId`, `getStoredProject`, `setStoredProject`, or `clearStoredProject` (the removed local-file-backed project storage).

  `meticulous agent test-run-for-commit`, `test-run-diffs`, `js-coverage`, and `trigger-test-run` gain a `--project` flag: a one-off override for that call only (resolved flexibly — id, `organization/name` slug, or a unique bare name among your accessible projects), which never changes the stored default. When omitted, these commands now rely entirely on the backend's own project resolution (the token's project, or the stored default) rather than pre-resolving one locally.

### Patch Changes

- Updated dependencies [[`55d7f95`](https://github.com/alwaysmeticulous/meticulous/commit/55d7f95265d434d2d01eae40589e7307f9110492), [`6944922`](https://github.com/alwaysmeticulous/meticulous/commit/6944922494b099622db8dfbe12f93ce8cf755a9b)]:
  - @alwaysmeticulous/api@2.307.0
  - @alwaysmeticulous/common@2.301.0

## 2.306.0

### Minor Changes

- [#10696](https://github.com/alwaysmeticulous/meticulous/pull/10696) [`c9dfd16`](https://github.com/alwaysmeticulous/meticulous/commit/c9dfd16bf6114470782e73362989fe9c97c2698f) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent test-run-diffs` now surfaces failed diffs-summary computations instead of polling forever. The diffs-summary endpoint returns a new `failed` status (with a `reason`) when the previous computation ended in a terminal-failure state (rather than silently restarting and reporting `pending`), and accepts a `retrigger` flag to start a fresh run over a failed one. The CLI retriggers once, up front, if the computation is already `failed` when the command starts; once it's polling, a `failed` result is reported immediately and the command exits, rather than looping until the timeout.

- [#10727](https://github.com/alwaysmeticulous/meticulous/pull/10727) [`7c90bbd`](https://github.com/alwaysmeticulous/meticulous/commit/7c90bbddf757fae6a4d3d0c514b4ef79214cb4dd) Thanks [@phreppo](https://github.com/phreppo)! - Add a `--sessionFilter` option to `ci run-with-uploaded-asset-chunks` that restricts the triggered test run to sessions whose start URL matches at least one of the provided RE2 regexes.

- [#10702](https://github.com/alwaysmeticulous/meticulous/pull/10702) [`d493a2a`](https://github.com/alwaysmeticulous/meticulous/commit/d493a2a6fe7e931f09b32e8dbfe4b191aa103cab) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent js-coverage` now supports combining coverage from multiple test runs.
  - New `--headPlusTestRunIds` CLI flag: a comma-separated list of additional test run IDs to union with the run resolved by `--commitSha` (or the local git HEAD by default). Useful for seeing a project's normal coverage plus the coverage of a few extra runs, without running one combined test run. Cannot be combined with `--testRunId`.
  - New `--testRunIds` CLI flag: a comma-separated list of test run IDs where the first is the primary run and the rest are unioned in, for callers that already have an ordered list of run IDs on hand rather than a single run to resolve. Cannot be combined with `--testRunId`, `--commitSha`, or `--headPlusTestRunIds`.
  - The backend `GET agent/test-runs/:testRunId/js-coverage` endpoint gained a matching `unionTestRunIds` query param (comma-separated), and `@alwaysmeticulous/client`'s `getTestRunJsCoverage` gained a matching `unionTestRunIds` option. All listed test runs must belong to the same project and have executed the exact same commit as the primary.

### Patch Changes

- Updated dependencies [[`7c90bbd`](https://github.com/alwaysmeticulous/meticulous/commit/7c90bbddf757fae6a4d3d0c514b4ef79214cb4dd)]:
  - @alwaysmeticulous/api@2.306.0
  - @alwaysmeticulous/common@2.301.0

## 2.305.0

### Patch Changes

- [#10535](https://github.com/alwaysmeticulous/meticulous/pull/10535) [`ec6ab46`](https://github.com/alwaysmeticulous/meticulous/commit/ec6ab46b9685d8cb10dbb7bfac7442897a2caa57) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add `RequestedProjectAssetChunkReference` so chunked-asset-upload manifests may
  include `{ name, versionLookup: "latest-in-history" }` entries alongside
  concrete `{ name, versionId }` references. The server resolves lookups from
  ancestor test runs during deployment processing. Chunk path overlaps are
  computed once, over the fully-resolved manifest, and returned from the trigger
  response, so collisions involving resolved `versionLookup` entries are surfaced
  rather than silently dropped.
- Updated dependencies []:
  - @alwaysmeticulous/common@2.301.0

## 2.304.0

### Minor Changes

- [#10586](https://github.com/alwaysmeticulous/meticulous/pull/10586) [`879b04e`](https://github.com/alwaysmeticulous/meticulous/commit/879b04eac5966890f2b0d6f2aabf1ae139782f8d) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `agent trigger-test-run` can now attach a git diff (`--gitDiffOutput`, or one inferred via `--repoDirectory`) when identifying the build by `--commitSha` instead of `--deploymentId`. The diff upload resolves the commit to a deployment server-side, and that resolved deployment is then reused for the trigger call, so both requests target the same deployment row.

### Patch Changes

- [#10618](https://github.com/alwaysmeticulous/meticulous/pull/10618) [`ae26bff`](https://github.com/alwaysmeticulous/meticulous/commit/ae26bff26f73209ff0ea4fca2b014d094be344d6) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Reordered the `agent js-coverage` / `agent js-coverage-diff` flags (and the corresponding `TestRunJsCoverageOptions` / `getReplayJsCoverage` / `getReplayDiffJsCoverage` option fields) so `--includeAllFiles` and `--globFilter` are grouped together ahead of the column-selection flags (`--includeExecutedRanges`, `--includeExecutableRanges`, `--includeUncoveredRanges`, `--includeCoveragePercentage`, `--prDiffOnly`), consistently across the CLI `--help` output and the client's TypeScript option types. No behavior change — request/response shapes and defaults are unchanged.

- [#10607](https://github.com/alwaysmeticulous/meticulous/pull/10607) [`950002e`](https://github.com/alwaysmeticulous/meticulous/commit/950002e88fa27063fb1cb3d631052cbfd6dbd8bb) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Point non-interactive auth error messages at `meticulous auth login --non-interactive`. `meticulous replay` now resolves its token via the same shared, full auth-chain check as other commands (previously it only checked `--apiToken` in non-interactive mode, ignoring `METICULOUS_API_TOKEN`/stored OAuth/config-file tokens), and skips auth entirely for `--dryRun`.

## 2.303.1

### Patch Changes

- [#10577](https://github.com/alwaysmeticulous/meticulous/pull/10577) [`5ae77f3`](https://github.com/alwaysmeticulous/meticulous/commit/5ae77f305b7cbd59174f7e5e73c454ece794099f) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Add the concept of sensitive cookies/headers

- Updated dependencies []:
  - @alwaysmeticulous/common@2.301.0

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

- [#10516](https://github.com/alwaysmeticulous/meticulous/pull/10516) [`d78f1a9`](https://github.com/alwaysmeticulous/meticulous/commit/d78f1a9f54461825700ffff970ddb0bf77c8da67) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - The OAuth token store and the `config.json` API-token lookup now resolve their directory via `getMeticulousLocalDataDir()` — honouring `METICULOUS_DIR` (and a `--dataDir` override) like every other consumer — instead of hardcoding `~/.meticulous`. The default is unchanged (`~/.meticulous`); setting `METICULOUS_DIR` now also relocates the OAuth login, selected project, and personal config.

- Updated dependencies []:
  - @alwaysmeticulous/common@2.301.0

## 2.301.0

### Minor Changes

- [#10213](https://github.com/alwaysmeticulous/meticulous/pull/10213) [`230db8c`](https://github.com/alwaysmeticulous/meticulous/commit/230db8ce6628ac7728497fe4f10d2e3d25387b5f) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - feat(agent): split custom test-run triggering into `agent upload-build` and `agent trigger-test-run`

  A build can now be registered once (`meticulous agent upload-build`, returning a `deploymentId`) and re-triggered against any base (`meticulous agent trigger-test-run --deploymentId …`), instead of the fused `ci upload-*` custom-trigger flags (now deprecated). Both agent commands wait for the run by default and print only essential output unless `--verbose` is passed; opt out of waiting with `--dontWaitForTestRunToComplete`. Adds the `uploadBuild`/`triggerTestRun` launcher helpers, the `agent*` client methods, and the `getStashCreateSha`/`getUntrackedFiles` git helpers.

  Also removes the `withUncommittedChanges` field from the deployment/test-run API surface (`@alwaysmeticulous/client`, `@alwaysmeticulous/remote-replay-launcher`, `@alwaysmeticulous/api`). It carried no behaviour the diff's presence didn't already convey — whether a run includes uncommitted changes is inferred from the uploaded git diff — so the redundant, foot-gun-prone flag is gone.

### Patch Changes

- Updated dependencies [[`230db8c`](https://github.com/alwaysmeticulous/meticulous/commit/230db8ce6628ac7728497fe4f10d2e3d25387b5f)]:
  - @alwaysmeticulous/common@2.301.0
  - @alwaysmeticulous/api@2.301.0

## 2.300.0

### Patch Changes

- Updated dependencies [[`df7aad6`](https://github.com/alwaysmeticulous/meticulous/commit/df7aad61870c8d6a1a64daa62f444256c78b7740), [`48a8d66`](https://github.com/alwaysmeticulous/meticulous/commit/48a8d66d22964c2d5ec40f1899a2587458399b5d)]:
  - @alwaysmeticulous/api@2.300.0
  - @alwaysmeticulous/common@2.300.0

## 2.299.0

### Minor Changes

- [#10340](https://github.com/alwaysmeticulous/meticulous/pull/10340) [`4406b07`](https://github.com/alwaysmeticulous/meticulous/commit/4406b07d938d31583e87e80c3a7d3da658e695ce) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Improve the OAuth auth UX and add non-interactive project commands. A stored OAuth login now takes precedence over `METICULOUS_API_TOKEN` and the legacy config file, so a stale token no longer masks a fresh browser login. Adds `meticulous auth login` and `meticulous auth list-projects` plus a `--project` flag, and makes `auth whoami`/`auth logout` report and clear the active credential.

### Patch Changes

- [#10371](https://github.com/alwaysmeticulous/meticulous/pull/10371) [`ae52f77`](https://github.com/alwaysmeticulous/meticulous/commit/ae52f77bf4b3541da7c2eeb6fa10345c660d0c2c) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Improvements to replay downloading

- Updated dependencies [[`ae52f77`](https://github.com/alwaysmeticulous/meticulous/commit/ae52f77bf4b3541da7c2eeb6fa10345c660d0c2c)]:
  - @alwaysmeticulous/common@2.299.0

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

- [#1237](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1237) [`5f5122a`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/5f5122a7e69d2f0b80dfb26bf883acc9e5e3743d) Thanks [@Genora51](https://github.com/Genora51)! - Retry backoff

- Updated dependencies [[`5f5122a`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/5f5122a7e69d2f0b80dfb26bf883acc9e5e3743d)]:
  - @alwaysmeticulous/common@2.298.0

## 2.297.1

### Patch Changes

- [#1233](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1233) [`142a03f`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/142a03f40c4c535014b01c65cbf0a2ab4f4f0240) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - fix(client): refresh OAuth access tokens per request

  `createClientWithOAuth` previously resolved the OAuth access token once and baked it into the client for its whole lifetime. OAuth access tokens are short-lived, so long-running commands (e.g. polling a test run to completion via `--waitForTestRunToComplete`, or the custom-checks wait-for-test-run loop) would start failing once the token expired — surfacing as HTTP 401, or HTTP 404 on endpoints whose permission check is masked as not-found. The client now re-resolves the token per request (auto-refreshing via the stored refresh token) when authenticating via OAuth; static API tokens are unchanged.

## 2.297.0

### Minor Changes

- [#1171](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1171) [`9f22143`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/9f2214326c94005c9be6a058eacf52226b81fb55) Thanks [@sesajad](https://github.com/sesajad)! - Add support for uploading assets as incremental chunks. New `ci upload-asset-chunk` and `ci run-with-uploaded-asset-chunks` CLI commands upload each asset chunk as a compressed `tar` archive to a signed URL, skipping chunks the server already has and warning on overlapping files.

### Patch Changes

- Updated dependencies [[`9f22143`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/9f2214326c94005c9be6a058eacf52226b81fb55)]:
  - @alwaysmeticulous/api@2.297.0
  - @alwaysmeticulous/common@2.293.0

## 2.296.0

### Minor Changes

- [#1229](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1229) [`bfee3f0`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/bfee3f0e146549ecfd652e58e628a5a45fa4c0f4) Thanks [@dennysem](https://github.com/dennysem)! - add backend-replay-env api

## 2.295.0

### Patch Changes

- Updated dependencies [[`2a9e978`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/2a9e9785875d48311e0bcbb03167a1fddbe44be0)]:
  - @alwaysmeticulous/api@2.295.0
  - @alwaysmeticulous/common@2.293.0

## 2.294.0

### Patch Changes

- Updated dependencies [[`b1e7f49`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/b1e7f498c93575b339e90c1d41e0f144f73daffb)]:
  - @alwaysmeticulous/api@2.294.0
  - @alwaysmeticulous/common@2.293.0

## 2.293.1

### Patch Changes

- [#1221](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1221) [`fd3f997`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/fd3f997d816df92aba010834e1da79383dbb62a9) Thanks [@phreppo](https://github.com/phreppo)! - Register a test run as expecting custom check results so the Meticulous UI's "Checks" tab is only shown for runs that will actually report results. `findTestRunForCustomChecks` (and `findTestRunByCommitAndWaitForCompletion`) now fire a best-effort `POST test-runs/:id/expect-custom-checks` against the effective (merged-after-network-patching) run once it is resolved — i.e. the run the user actually sees — before the caller downloads snapshots and computes the checks. Adds the `markTestRunExpectsCustomChecks` client API. The call never fails the wait: older backends without the endpoint, transient errors, or a 404 are tolerated, and reporting results marks the run as a backstop.

  Adds a `skipRegisteringExpectedCustomChecks` option to the wait helpers to suppress that signal — useful when iterating on a custom check locally against a real test run (e.g. a dry run that won't report results: you can wait for it and pull its snapshots without making the run show a "waiting for checks" tab).

  **Breaking:** renames `findTestRunByIdAndWaitForCompletion` to `findTestRunForCustomChecks` (and its options type `FindTestRunByIdAndWaitForCompletionOptions` to `FindTestRunForCustomChecksOptions`) to make its custom-checks purpose explicit. Call it at the start of a custom check script, before computing/reporting results.

## 2.293.0

### Minor Changes

- [#1219](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1219) [`762b5c7`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/762b5c7aa30b9f031164b5fb1594d79d313a5ce4) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - feat(cli): add agent JS coverage commands and resolve test runs by commit

### Patch Changes

- [#1219](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1219) [`762b5c7`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/762b5c7aa30b9f031164b5fb1594d79d313a5ce4) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - feat(cli): add agent JS coverage commands and resolve test runs by commit

- Updated dependencies [[`762b5c7`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/762b5c7aa30b9f031164b5fb1594d79d313a5ce4)]:
  - @alwaysmeticulous/common@2.293.0
  - @alwaysmeticulous/api@2.293.0

## 2.292.1

### Patch Changes

- [#1217](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1217) [`a5d44cc`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/a5d44cc0339c1609ab9c3b529a57d1bddce3d74f) Thanks [@phreppo](https://github.com/phreppo)! - Report custom check results against the effective (merged) test run after network patching (session repair). When network patching is enabled, completing the original test run triggers a hidden patching run that is merged into a separate run, and that merged run is the one surfaced in the Meticulous UI. `findTestRunByIdAndWaitForCompletion` now resolves and returns this effective merged run once patching settles, falling back to the original run on older backends (404), transient errors, or timeout. Adds the `TestRunNetworkPatchingResult` type to `@alwaysmeticulous/api` and the `getTestRunNetworkPatchingResult` client API.

- Updated dependencies [[`a5d44cc`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/a5d44cc0339c1609ab9c3b529a57d1bddce3d74f)]:
  - @alwaysmeticulous/api@2.292.1
  - @alwaysmeticulous/common@2.290.3

## 2.292.0

### Patch Changes

- Updated dependencies [[`654879d`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/654879d3b68ccd9a63d65ce5e16c100279dbd6ec)]:
  - @alwaysmeticulous/api@2.292.0
  - @alwaysmeticulous/common@2.290.3

## 2.291.2

### Patch Changes

- Updated dependencies [[`5dcad4e`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/5dcad4ee98e0ba43943f709f8d9205fb934f8a5b)]:
  - @alwaysmeticulous/api@2.291.2
  - @alwaysmeticulous/common@2.290.3

## 2.291.0

### Minor Changes

- [#1206](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1206) [`a3fc01f`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/a3fc01fdb82cbe659c1e0969b4ab7a4d237fa04b) Thanks [@Genora51](https://github.com/Genora51)! - Inject worker network recorder into web workers when recording via CLI

## 2.290.3

### Patch Changes

- Updated dependencies [[`09b9e8b`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/09b9e8bcd3b613fac3afcf778365d63051d8e557)]:
  - @alwaysmeticulous/common@2.290.3

## 2.290.2

### Patch Changes

- Updated dependencies [[`d34feed`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/d34feed457cb7200f0deb98c64f239f144b9119f)]:
  - @alwaysmeticulous/api@2.290.2
  - @alwaysmeticulous/common@2.287.1

## 2.290.0

### Minor Changes

- [#1195](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1195) [`a1b7cbe`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/a1b7cbe49fae94621b9a2c9542c8d30cfbc06919) Thanks [@phreppo](https://github.com/phreppo)! - Add the `@alwaysmeticulous/custom-checks` package for writing custom check scripts: `findTestRunByCommitAndWaitForCompletion` / `findTestRunByIdAndWaitForCompletion`, `getSnapshotsFromTestRun`, and `reportCustomCheckResults`. The custom-check helpers (and `getSnapshotsFromTestRun`) move out of `@alwaysmeticulous/client` into this package, and the deprecated `plugins` CLI command is removed.

### Patch Changes

- Updated dependencies [[`a1b7cbe`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/a1b7cbe49fae94621b9a2c9542c8d30cfbc06919)]:
  - @alwaysmeticulous/api@2.290.0
  - @alwaysmeticulous/common@2.287.1

## 2.289.2

### Patch Changes

- [#1191](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1191) [`8731225`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/8731225adb4cf22c9d1341972583931369c17882) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Allow consumers to append an app identifier to the client `User-Agent` (e.g. `@alwaysmeticulous/client/<version> report-diffs-action/cloud-compute@v1`), so backend logs can attribute traffic to a specific consumer and version. The suffix comes from the new `appInfo` option on `createClient`, falling back to the `METICULOUS_CLIENT_USER_AGENT_SUFFIX` env var — the env var also reaches clients built deep inside dependencies (e.g. the bundled `remote-replay-launcher`'s own client) where threading an option through is not possible.

## 2.289.1

### Patch Changes

- Updated dependencies [[`c22df85`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/c22df8563fd645f56149c1fae68a3e53e17f7fef)]:
  - @alwaysmeticulous/api@2.289.1
  - @alwaysmeticulous/common@2.287.1

## 2.289.0

### Patch Changes

- [#1187](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1187) [`966e0b0`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/966e0b0e110442a552aa0937c0570db7defd38a8) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Stamp a `User-Agent` header (`@alwaysmeticulous/client/<version>`) on every request made by the client, so the backend can attribute traffic to a specific client version. The version is inlined at build time from `package.json` via a generated `version.ts`.

## 2.288.2

### Patch Changes

- [#1185](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1185) [`f4d81ea`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/f4d81eaca1ad45e0d9366d9021492cb1e5c2b323) Thanks [@phreppo](https://github.com/phreppo)! - Add support for authoring and locally running custom check plugins: custom check authoring types in `@alwaysmeticulous/api`, a `getSnapshotsFromTestRun` client API, and a `meticulous plugins execute-custom-check-locally` CLI command that runs a custom check plugin against the snapshots of a test run.

- Updated dependencies [[`f4d81ea`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/f4d81eaca1ad45e0d9366d9021492cb1e5c2b323)]:
  - @alwaysmeticulous/api@2.288.2
  - @alwaysmeticulous/common@2.287.1

## 2.288.1

### Patch Changes

- [#1183](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1183) [`4e97f21`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/4e97f216670021a925f8beac64657985180a6edc) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Fix replay download crash when the `download-urls` response includes the new nested `customCheckSnapshots` key. The download helper assumed every unrecognised top-level key was a flat `S3Location`, so the nested key caused `downloadAndExtractFile(undefined, ...)` -> `new URL(undefined)` (`ERR_INVALID_URL`), breaking all snapshotted-asset replay downloads. `customCheckSnapshots` is now excluded from the flat-artifact loop, the loop defensively skips any key without a top-level `signedUrl`, and the SDK type now declares `customCheckSnapshots`.

## 2.288.0

### Patch Changes

- Updated dependencies [[`87dde72`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/87dde72040ec16638df12d3914c58a48f2d5a39b)]:
  - @alwaysmeticulous/api@2.288.0
  - @alwaysmeticulous/common@2.287.1

## 2.287.1

### Patch Changes

- Updated dependencies [[`57dddad`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/57dddad0861feb9f0bfc8947621106298cfe36b7)]:
  - @alwaysmeticulous/common@2.287.1

## 2.286.0

### Patch Changes

- Updated dependencies [[`66b4e0b`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/66b4e0b1699cc34b2387369e73939340599c5963)]:
  - @alwaysmeticulous/api@2.286.0
  - @alwaysmeticulous/common@2.283.1

## 2.285.2

### Patch Changes

- Updated dependencies [[`7d62b67`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/7d62b6701defc5eefbd6cf82c55336a930047d71)]:
  - @alwaysmeticulous/api@2.285.2
  - @alwaysmeticulous/common@2.283.1

## 2.285.1

### Patch Changes

- Updated dependencies [[`9b320d5`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/9b320d5f8702ceb25fa1a4a2c4858b713d1e7efe)]:
  - @alwaysmeticulous/api@2.285.1
  - @alwaysmeticulous/common@2.283.1

## 2.285.0

### Patch Changes

- Updated dependencies [[`9054b12`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/9054b12895986720514eb19db4445165ce627d03)]:
  - @alwaysmeticulous/api@2.285.0
  - @alwaysmeticulous/common@2.283.1

## 2.284.0

### Minor Changes

- [#1144](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1144) [`60154f4`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/60154f4e5a901423bf28e3deb37f5a6164d83ad3) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - cli: route all commands through unified OAuth-aware auth flow

## 2.283.1

### Patch Changes

- [#1149](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1149) [`15ec7cc`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/15ec7cc7012bd641a80a140773c76f69c030daf0) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Patched a potential security vulnerability

- Updated dependencies [[`15ec7cc`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/15ec7cc7012bd641a80a140773c76f69c030daf0)]:
  - @alwaysmeticulous/common@2.283.1
  - @alwaysmeticulous/api@2.283.1

## 2.283.0

### Minor Changes

- [#1143](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1143) [`0806546`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/0806546254d3e63167b7406dc1cf8483a06c4003) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - debug-workspace: retrieve PR description from backend

## 2.281.0

### Minor Changes

- [#1137](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1137) [`f6f780e`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/f6f780ebd294643d3d0f659187af4b4e624477aa) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - debug-workspace: support non-CLI runners and fetch PR diff via API
