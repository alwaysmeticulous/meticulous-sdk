# @alwaysmeticulous/api

## 3.18.0

### Minor Changes

- [#20691](https://github.com/alwaysmeticulous/meticulous/pull/20691) [`57344a0`](https://github.com/alwaysmeticulous/meticulous/commit/57344a08ea70d86dc90c0f9a5df432382a5bcfe6) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add the optional `FailedNetworkRequest.time`: how long a recorded fetch or XHR took to fail, in ms. Replay fails the request after that long. Sessions without it fail as before; older readers ignore it.

- [#20778](https://github.com/alwaysmeticulous/meticulous/pull/20778) [`e2d7232`](https://github.com/alwaysmeticulous/meticulous/commit/e2d7232b9562f363d7337d349daf54c7f2db27cd) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `HarResponse` has a new optional `_bodyComplete` field: `true` when the recorder read the response body to its end, `false` when `content.text` holds only part of it (the request was aborted or failed mid-body, or the response was still streaming), and absent for responses recorded before the field existed. `RecordedRequestDocument.response` from `getRecordedRequest` carries the same field.

## 3.17.0

### Minor Changes

- [#20115](https://github.com/alwaysmeticulous/meticulous/pull/20115) [`3132a40`](https://github.com/alwaysmeticulous/meticulous/commit/3132a4001527a5e1532ec55796bac74b2e91261d) Thanks [@dennysem](https://github.com/dennysem)! - `ci agent-test` can launch the full-stack Agent swarm with `--fullStackConfig` (inline YAML or JSON) or `--fullStackConfigFile`: the container's components, the services such as a database to start beside them, and how their outbound calls are handled. It needs `--localImageTag` or the `--deploymentId` of an uploaded container, and can't be combined with `--backendUrl`, `--enableLocalMocks` or `--previewUrlAgentSwarm`. Its runs are a third Agent swarm kind, `full-stack`, reported apart from the regular and preview URL runs: `agent agent-swarm-run` and `agent agent-swarm-run-case` take `--swarmKind full-stack`, and the client's `AgentSwarmRunKind` gains `"full-stack"`. The launch API's `container` and `deployment` app targets gain an optional `fullStack`, and a server that runs it answers with `swarmKind: "full-stack"`; the CLI warns when a server that predates full-stack runs launched a regular run instead. Older clients send no config, so their launches are unchanged; an older CLI reads a full-stack run as it reads a regular one, apart from the `swarmKind` it prints.

- [#20669](https://github.com/alwaysmeticulous/meticulous/pull/20669) [`cf377f3`](https://github.com/alwaysmeticulous/meticulous/commit/cf377f321e6450899784fbe443d233b547bd963c) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Adds `isBaseRun` and `isBaseOrAnySessionPoolRun` to `@alwaysmeticulous/api`, next to `isSessionPool`, to tell a session-pool base run from a run with results of its own.

## 3.16.0

### Minor Changes

- [#19947](https://github.com/alwaysmeticulous/meticulous/pull/19947) [`83a6095`](https://github.com/alwaysmeticulous/meticulous/commit/83a60955f076ee766901a221c47a230f2a87aa5d) Thanks [@Genora51](https://github.com/Genora51)! - Add optional multi-hop origin provenance fields (`hopCount`, `originHeadTestRunId`, `originBaseTestRunId`, `originExecutedAt`) to `AdoptedReplay`.

- [#19737](https://github.com/alwaysmeticulous/meticulous/pull/19737) [`ade2be9`](https://github.com/alwaysmeticulous/meticulous/commit/ade2be9591a4c9ef79e0a45c60c7f0a397ac649a) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `"script"` to `FailedNetworkRequest["transport"]`: a cross-origin `<script>` that fired `error` while recording. Code that reads `failedNetworkRequests` should expect entries with this transport.

- [#20051](https://github.com/alwaysmeticulous/meticulous/pull/20051) [`c560b8d`](https://github.com/alwaysmeticulous/meticulous/commit/c560b8d7813b9f6ece919203c2788d6b5cdb250f) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add the optional `SessionData.timerLag` field (`RecordingTimerLag[]`): how late JavaScript timers ran on the recording page, and the long animation frames behind it. Only recordings that ask for it carry it; older readers ignore it.

- [#20134](https://github.com/alwaysmeticulous/meticulous/pull/20134) [`d53d432`](https://github.com/alwaysmeticulous/meticulous/commit/d53d4323e041ce295f39ae155d22e3f203839e7e) Thanks [@narobertson42](https://github.com/narobertson42)! - Add the `tar.zst` deployment archive type and teach the archive readers to decompress it. Nothing uploads `tar.zst` yet.

### Patch Changes

- [#19855](https://github.com/alwaysmeticulous/meticulous/pull/19855) [`fb8cdd8`](https://github.com/alwaysmeticulous/meticulous/commit/fb8cdd8e73458ef3e8425fe51834401d7244fb5a) Thanks [@phreppo](https://github.com/phreppo)! - `ChunkedDownloadResponse` has an optional `repackedFromSingleArchive`, set when the chunks were cut from a single-archive upload that callers can download instead.

## 3.13.0

### Minor Changes

- [#19253](https://github.com/alwaysmeticulous/meticulous/pull/19253) [`de2cc89`](https://github.com/alwaysmeticulous/meticulous/commit/de2cc895954a433bbed46f54836bb70832370a24) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `CustomDataSingletonInternalKey.PageClockShiftMs` (`met-page-clock-shift-ms`): how far a recording page's clock ran from real time. Replay adds it to the session start so a session recorded under a shifted clock replays at the time its page saw. Older consumers ignore the key.

## 3.12.0

### Minor Changes

- [#18813](https://github.com/alwaysmeticulous/meticulous/pull/18813) [`ac563f3`](https://github.com/alwaysmeticulous/meticulous/commit/ac563f3596b88a0c88e3f4b6c186c095c8b45a76) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add the optional `SessionData.failedNetworkRequests` field and the `FailedNetworkRequest` type: fetch and XHR requests that failed at the network level while recording, with no response. Older sessions don't have the field.

- [#18303](https://github.com/alwaysmeticulous/meticulous/pull/18303) [`c6b2e6f`](https://github.com/alwaysmeticulous/meticulous/commit/c6b2e6fb3f1f5ae5db6f00ccaaae36629af97561) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Export shared feature-flag override contract types (`FlagOverrideValue`, `FlagOverrideJsApiUsage`, `FlagOverrideInjectionRecord`) from `@alwaysmeticulous/api` and add optional `injectionsBySessionId` onto `AgenticRunResultCase` in `@alwaysmeticulous/client`.

- [#18549](https://github.com/alwaysmeticulous/meticulous/pull/18549) [`ed3ebcc`](https://github.com/alwaysmeticulous/meticulous/commit/ed3ebccee04e4c688ee32cef580bb5f6c1247ab3) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Remove secure tunnels. Meticulous no longer runs tests through a tunnel, and tunnel test runs were already rejected by the backend. `ci run-with-tunnel` (and its `run-all-tests-in-cloud` alias) and `ci start-tunnel` now fail straight away with migration guidance. `executeRemoteTestRun` and `TunnelData` are removed from `@alwaysmeticulous/remote-replay-launcher`, and `executeSecureTunnelTestRun` from `@alwaysmeticulous/client` / `@alwaysmeticulous/api`. Use `ci upload-assets` for static builds or `ci upload-container` for apps that need a server instead. The onboarding agents and docs shipped with `meticulous onboard` now recommend those.

- [#18218](https://github.com/alwaysmeticulous/meticulous/pull/18218) [`577976a`](https://github.com/alwaysmeticulous/meticulous/commit/577976af05ffe994ceea61f7510ad4cba7821f22) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add optional `source` provenance (`"record-feature-flag"` or a `FeatureFlagProvider`) to `RecordedFeatureFlag` and export `FEATURE_FLAG_PROVIDERS` / `RECORDED_FEATURE_FLAG_SOURCES`.

### Patch Changes

- [#18141](https://github.com/alwaysmeticulous/meticulous/pull/18141) [`4e50125`](https://github.com/alwaysmeticulous/meticulous/commit/4e50125cbac3845870efda1695a9aa1dbd0341f8) Thanks [@claude](https://github.com/apps/claude)! - Point the Meticulous co-author trailer at the GitHub App's renamed bot login (`meticulous[bot]`), and export the GitHub App slug, URLs and bot login constants.

- [#19113](https://github.com/alwaysmeticulous/meticulous/pull/19113) [`3e02861`](https://github.com/alwaysmeticulous/meticulous/commit/3e02861f583afc2023de782bf5cc33fe45da1075) Thanks [@adrikoz](https://github.com/adrikoz)! - Add `imageResamplingNoiseOmittedFromDiffImage` to `ScreenshotDiffResultDifference`: set when part of a diff, but not all of it, was image resampling noise, which the diff image then draws as unchanged.

## 3.11.0

### Minor Changes

- [#17384](https://github.com/alwaysmeticulous/meticulous/pull/17384) [`eb6fd58`](https://github.com/alwaysmeticulous/meticulous/commit/eb6fd58f7a4bf6f3b78367c52e1cd82cca125436) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `clipboardText` to `ReplayableEvent`: on a paste, the clipboard's plain text, which replay pastes. Apps that insert a paste themselves, such as rich-text editors, fire no input event carrying the text.

### Patch Changes

- [#17723](https://github.com/alwaysmeticulous/meticulous/pull/17723) [`4564a97`](https://github.com/alwaysmeticulous/meticulous/commit/4564a97ceeb059883af35e94c3f619789adafbb5) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Document that `coverage_curve_cap` also marks IsRelevant sessions relabelled NotRelevant when the counted IsRelevant sessions alone exceed the RSE executed-sessions cap.

## 3.9.0

### Minor Changes

- [#17094](https://github.com/alwaysmeticulous/meticulous/pull/17094) [`20228a4`](https://github.com/alwaysmeticulous/meticulous/commit/20228a42b42f5424de07b077fefd22aa860df5a7) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `onlyRefreshedPinnedFonts` to `ScreenshotDiffResultDifference`, set instead of `onlyChangedThirdPartyFonts` when the diff qualifies for it and every differing stylesheet and font file was served from a project pin on both sides and some of those pinned bytes differ, i.e. the pin was refreshed between base and head. `FlakeEvidence` gains a `pinned-font-refreshed` variant for such diffs.

  Add `onlyChangedThirdPartyImages` to `ScreenshotDiffResultDifference`, set when every differing pixel lies in images both sides fetched live from a third-party host under the same URL with different bytes. It is recorded only, to judge whether such diffs should be hidden later: the diff stays a diff.

### Patch Changes

- [#17183](https://github.com/alwaysmeticulous/meticulous/pull/17183) [`3ea5d35`](https://github.com/alwaysmeticulous/meticulous/commit/3ea5d359b8bd7db6cc11115b8912bb5fa338fd90) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add the `unknown_in_tiered_coverage` session relevance reason.

## 3.6.0

### Minor Changes

- [#17065](https://github.com/alwaysmeticulous/meticulous/pull/17065) [`6ea9951`](https://github.com/alwaysmeticulous/meticulous/commit/6ea9951a885052fb707e28fd6e373bf47d06638b) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - `meticulous agent trigger-test-run` takes `--baseTestRunId` to compare against a specific test run, `--gitDiffFile` to read the diff from a file, and accepts `--commitSha` alongside `--deploymentId` as the deployment's commit. On a project with no connected repository, omitting both `--baseSha` and `--baseTestRunId` triggers a baseline run that later runs on that commit compare against.

### Patch Changes

- [#17065](https://github.com/alwaysmeticulous/meticulous/pull/17065) [`6ea9951`](https://github.com/alwaysmeticulous/meticulous/commit/6ea9951a885052fb707e28fd6e373bf47d06638b) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - `meticulous ci agent-test` can run Agent swarm on a project with no connected GitHub, GitLab or Bitbucket repository: `--uploadSource` (on by default for such projects) uploads the source of `--baseSha..--commitSha` from `--repoDirectory` as a git bundle of the two trees, and `--headTestRunId` names the session-replay test run to compare against. `--deploymentId` reuses a build uploaded with `meticulous agent upload-build`, `--repoDirectory` can now be combined with `--commitSha`, a launched run prints `Agent swarm run: <id>`, and `--json` prints the result as JSON.

## 3.5.0

### Minor Changes

- [#16860](https://github.com/alwaysmeticulous/meticulous/pull/16860) [`04dc41c`](https://github.com/alwaysmeticulous/meticulous/commit/04dc41c28fbb5ec907a89d26ef61172f53bc7258) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `pointerLockMovement` to `ReplayableEvent`: on a pointerup, the summed movement of the held moves while the page held pointer lock since the press, which replay applies before releasing since the recorded release sits at the press under pointer lock.

- [#16595](https://github.com/alwaysmeticulous/meticulous/pull/16595) [`3da18e1`](https://github.com/alwaysmeticulous/meticulous/commit/3da18e14d2046ac9ea5595bcf6fc23a266fca405) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `onlyChangedThirdPartyFonts` to `ScreenshotDiffResultDifference`, set when every differing pixel lies in text, the DOM and its matched style rules are the same on both sides, and every font face or file that differs comes from a third-party stylesheet both sides loaded under the same URL. `FlakeEvidence` gains a `third-party-font-changed` variant for such diffs.

### Patch Changes

- [#16716](https://github.com/alwaysmeticulous/meticulous/pull/16716) [`106646f`](https://github.com/alwaysmeticulous/meticulous/commit/106646fbc1bf54f0fc973c17c62c395a9997035d) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `onlyImageResamplingNoise` docs: a diff with this label now becomes an
  `image-resampling-noise` flake for every project, not only for projects that
  opted in.

## 3.4.1

### Patch Changes

- [#16274](https://github.com/alwaysmeticulous/meticulous/pull/16274) [`40da3c7`](https://github.com/alwaysmeticulous/meticulous/commit/40da3c7072da0f2bb56c992c436b98cb175c9924) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - `TestCaseReplayOptions` gains an optional `disableAuxiliaryViewportScreenshots`, which turns off auxiliary viewport screenshots for that test case only.

## 3.3.0

### Minor Changes

- [#16132](https://github.com/alwaysmeticulous/meticulous/pull/16132) [`25cc5cf`](https://github.com/alwaysmeticulous/meticulous/commit/25cc5cf40c970fd655313f17d7712d9c6bdf8c78) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - The project daily stats' `prNumbersWithPotentialBugs` replaces `check_rejected` with `check_fixed`: a check warning someone viewed and a later commit fixed. It counts towards `bugsPrevented.medium`.

- [#16127](https://github.com/alwaysmeticulous/meticulous/pull/16127) [`ddf2d0d`](https://github.com/alwaysmeticulous/meticulous/commit/ddf2d0d40a27fc8c5e0a80c395355e7d44c2c193) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `onlyRefreshedPinnedImages` to `ScreenshotDiffResultDifference`, set when every differing pixel lies in images whose bytes were served from a project pin on both sides and differ, i.e. the pin was refreshed between base and head. `FlakeEvidence` gains a `pinned-image-refreshed` variant for such diffs.

## 3.1.0

### Minor Changes

- [#15662](https://github.com/alwaysmeticulous/meticulous/pull/15662) [`cb91931`](https://github.com/alwaysmeticulous/meticulous/commit/cb9193194af9901f2ecc3c9c8b5b3347958b775c) Thanks [@phreppo](https://github.com/phreppo)! - `prNumbersWithPotentialBugs` in the project daily stats gains the `check_rejected` and `check_eliminated` categories, for bugs caught by builtin or custom checks, and the `bugsPrevented.high` / `bugsPrevented.medium` tiers include them.

- [#15692](https://github.com/alwaysmeticulous/meticulous/pull/15692) [`cf5e8fe`](https://github.com/alwaysmeticulous/meticulous/commit/cf5e8fed56d534f4d3dea2703a06e52a5369b39f) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `FlakeEvidence` gains an `image-resampling-noise` variant, for diffs labelled `onlyImageResamplingNoise`. That label no longer requires an identical DOM, only that no DOM change paints over the resampled images.

### Patch Changes

- [#15883](https://github.com/alwaysmeticulous/meticulous/pull/15883) [`55e129c`](https://github.com/alwaysmeticulous/meticulous/commit/55e129c10394806241e8d1c06e96e0f9afab4b5b) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous agent test-run-diffs` now prints the Meticulous co-author notice only when it's likely run by a coding agent (stderr isn't a terminal, or the environment variables Claude Code, Codex or Cursor set on the commands their agents run are present), so humans running it by hand no longer see it. `meticulous agent --help` now also says how to credit Meticulous as a co-author. `@alwaysmeticulous/api` exports that instruction as `METICULOUS_CO_AUTHOR_INSTRUCTION`.

- [#15708](https://github.com/alwaysmeticulous/meticulous/pull/15708) [`f522f3f`](https://github.com/alwaysmeticulous/meticulous/commit/f522f3fe3c5712d8f5b3d160bb603af772bcd971) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add optional `coverageExpandedEditedLines` and `coverageStatsExpandedEditedLines` locations to `TestRunDataLocations`, and treat them like the `*Pr` files when the backend withholds pull-request coverage from a test-run download.

- [#15781](https://github.com/alwaysmeticulous/meticulous/pull/15781) [`598ead6`](https://github.com/alwaysmeticulous/meticulous/commit/598ead69592986e714e0a42c653e972133d23065) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add optional `coverageReplaysByFileExpandedEditedLines`, `coverageScreenshotReplaysByFileExpandedEditedLines` and `coverageByReplayExpandedEditedLines` locations to `TestRunDataLocations`, and treat them like the `*Pr` files when the backend withholds pull-request coverage from a test-run download.

- [#15699](https://github.com/alwaysmeticulous/meticulous/pull/15699) [`c7c35ad`](https://github.com/alwaysmeticulous/meticulous/commit/c7c35ada4f717dca17a659011f3f6b8d8907d4a0) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add `internationalization_sibling_coverage` to `SessionRelevanceReason`, recording that a session was selected because its coverage-source replay covered the co-located sibling source file of a changed internationalization catalog (e.g. `Foo.tsx` for `Foo.i18n.yml`), rather than covering a directly edited line.

- [#15748](https://github.com/alwaysmeticulous/meticulous/pull/15748) [`af15e19`](https://github.com/alwaysmeticulous/meticulous/commit/af15e195de9e75755b314fefdb4a4b1c034d56f3) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Document that `TestRunDataLocations`'s PR-scoped coverage fields are omitted when the project disables source-code access.

- [#15593](https://github.com/alwaysmeticulous/meticulous/pull/15593) [`cb08ae9`](https://github.com/alwaysmeticulous/meticulous/commit/cb08ae9e06f9c1a9f627e5948564372ec9012299) Thanks [@linpengzhang](https://github.com/linpengzhang)! - `GET test-runs/:id/data` now returns `coverageReplaysByFeatureFlag` when the run has a `coverage-replays-by-feature-flag.json.gz` artifact, and omits it otherwise.

## 3.0.0

### Major Changes

- [#15251](https://github.com/alwaysmeticulous/meticulous/pull/15251) [`20e99dd`](https://github.com/alwaysmeticulous/meticulous/commit/20e99dd0be44d777b6fd3325f8fca4155dd64d61) Thanks [@OCzarnecki](https://github.com/OCzarnecki)! - `window.Meticulous.context.recordFeatureFlag` accepts an optional third argument, `{ label }`, a human-readable name that the Meticulous UI shows in place of the flag's key. Existing two-argument calls are unchanged.

  `SessionContext.featureFlags` now stores each flag as a `RecordedFeatureFlag` (`{ value, label? }`), and `SessionContext.featureFlagsSchemaVersion` is set to `FEATURE_FLAGS_SCHEMA_VERSION` (`"1.0"`) to say so. Sessions recorded earlier have no version and store the bare value (`LegacyRecordedFeatureFlag`), so the map's type allows both; read every entry of an unversioned context as a bare value.

## 2.350.0

### Minor Changes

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

- [#15531](https://github.com/alwaysmeticulous/meticulous/pull/15531) [`8fa75a6`](https://github.com/alwaysmeticulous/meticulous/commit/8fa75a6f727c92244f202395f9279184f61952f3) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Removed relevant-session execution for uploaded-asset projects without source
  maps. `TestRunDataLocations` no longer has a
  `coverageReplaysByFileUnmappedWithRanges` location, the project settings no
  longer carry `enableUploadedAssetRelevantSessions`, and the
  `post-process-including-unmapped-ranges` replay download scope is gone; use
  `post-process-including-css-coverage`, which downloads everything it did.

## 2.349.0

### Patch Changes

- [#14976](https://github.com/alwaysmeticulous/meticulous/pull/14976) [`3515977`](https://github.com/alwaysmeticulous/meticulous/commit/3515977aaada8422c8d2af5994d3a1e081b29c1c) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `onlyImageResamplingNoise` to `ScreenshotDiffResultDifference`: set when a diff is confined to images Chromium resampled, with an identical DOM, so it is very likely noise.

- [#15253](https://github.com/alwaysmeticulous/meticulous/pull/15253) [`77e92d4`](https://github.com/alwaysmeticulous/meticulous/commit/77e92d4e8cf06c95ab1f3698efacf7b63c69c1d6) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - The co-author notice shown after `meticulous agent test-run-diffs` and
  `get_test_run_diffs` no longer asks agents to add a `Co-authored-by` trailer
  on Bitbucket, which doesn't support it. GitHub and GitLab are unchanged.

- [#15041](https://github.com/alwaysmeticulous/meticulous/pull/15041) [`b14673a`](https://github.com/alwaysmeticulous/meticulous/commit/b14673a12a8e73f00cdbe6c9f220287a9f4ab7bf) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add two session relevance reasons: `flag_override_source_relevance` (a `_ff`
  session in the golden set took the coverage-derived relevance of the session it
  was minted from) and `previous_pr_run_relevance` (a test case with no
  coverage-derived relevance stayed IsRelevant because the previous test run on
  the same pull request executed it as relevant).

## 2.348.0

### Minor Changes

- [#14946](https://github.com/alwaysmeticulous/meticulous/pull/14946) [`273a88d`](https://github.com/alwaysmeticulous/meticulous/commit/273a88dc9adc4970050f059a4a905c9de6db699c) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `SessionRelevanceReason` gains a `session_rule` variant for sessions selected by checked-in path-triggered session rules.

### Patch Changes

- [#15017](https://github.com/alwaysmeticulous/meticulous/pull/15017) [`c10d7eb`](https://github.com/alwaysmeticulous/meticulous/commit/c10d7ebccce291b5d2e2bef28e6c8a32e07b94ba) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `meticulous agent test-run-diffs` now ends with a stderr notice asking the agent
  to credit Meticulous with a `Co-authored-by` trailer on any commit it makes based
  on the results, matching the hosted MCP server's `get_test_run_diffs`.

## 2.347.0

### Patch Changes

- [#14840](https://github.com/alwaysmeticulous/meticulous/pull/14840) [`9b2b7ad`](https://github.com/alwaysmeticulous/meticulous/commit/9b2b7adb7f2ccf2c78a255df8914ad614ca1bda1) Thanks [@Genora51](https://github.com/Genora51)! - A test case can record that its replays were reused from an earlier run, including the commits those replays were executed on.

## 2.346.0

### Minor Changes

- [#11523](https://github.com/alwaysmeticulous/meticulous/pull/11523) [`5457783`](https://github.com/alwaysmeticulous/meticulous/commit/54577831d01a1f41ac659f674952d2c40cc1cc05) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add the optional recorder fields `ReplayableEvent.isTrusted` and `ReplayableEvent.scrollbarGutterPress`, and `WindowData.recorderCapabilities` with the `RECORDER_CAPABILITIES` constant and `RecorderCapability` type, so replay can tell synthetic events and gutter presses apart and tell a gesture that didn't happen from one the recorder never captured.

### Patch Changes

- [#14795](https://github.com/alwaysmeticulous/meticulous/pull/14795) [`4234233`](https://github.com/alwaysmeticulous/meticulous/commit/4234233ddfdcb9bb267b077f677986b3290dbb7e) Thanks [@dennysem](https://github.com/dennysem)! - Record response bodies that are not UTF-8, such as an archive or an image served without a
  `content-encoding`, as base64 marked with `http.response.body.encoding: "base64"`, and serve those
  exact bytes back on replay. Such bodies were previously decoded as UTF-8, which replaced every
  invalid byte with U+FFFD and left the replayed body unusable. Text bodies are recorded exactly as
  before.

## 2.344.0

### Patch Changes

- [#14684](https://github.com/alwaysmeticulous/meticulous/pull/14684) [`583cde4`](https://github.com/alwaysmeticulous/meticulous/commit/583cde4ee6cb6d93141a54754161726d1981b1d3) Thanks [@linpengzhang](https://github.com/linpengzhang)! - A chunked deployment download response can carry `assetChunkNames`, each
  chunk's name at the same index as `assetChunkTarballUrls`. Unlike an index or
  URL, a name identifies the same chunk across deployments.

## 2.343.0

### Minor Changes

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

- [#14030](https://github.com/alwaysmeticulous/meticulous/pull/14030) [`5484f7a`](https://github.com/alwaysmeticulous/meticulous/commit/5484f7ad990482a4da5ccfe6ef21738d3f626a68) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add `atomicDivergences` to `NetworkActivityDivergenceIndicator`, naming the
  operations inside a batched request that diverged when the enclosing envelopes
  could not be paired.

- [#13644](https://github.com/alwaysmeticulous/meticulous/pull/13644) [`de3af7b`](https://github.com/alwaysmeticulous/meticulous/commit/de3af7bc7822a0dabae11bcd9107a6d251b8baea) Thanks [@dennysem](https://github.com/dennysem)! - Raise the per-body capture cap from 256 KiB to 1 MiB, so four times as much of a large request or response body survives into the recording. The cap is defined once in `backend-recorder-workerd` and imported by the Node recorder, whose HTTP, undici and replay paths previously each declared their own copy of the value.

  A truncated body now also records the share of it that was captured, as `http.request.body.captured_percentage` / `http.response.body.captured_percentage` (absent when the body was captured whole). The truncation flag itself is more accurate too: a body cut exactly on a chunk boundary, or one whose decompressed text overflowed the cap, used to report `truncated: false`.

- [#13124](https://github.com/alwaysmeticulous/meticulous/pull/13124) [`b629828`](https://github.com/alwaysmeticulous/meticulous/commit/b6298281cd86924123b02d5ff23406ed7cd682db) Thanks [@dennysem](https://github.com/dennysem)! - Stop routing the browser's subresource fetches through the backend coverage session turnstile.

  V8 precise coverage counters are process-global, so the only way to say which session covered
  what is to let one session own the process at a time and close a coverage window on each handoff.
  That gate sat on every inbound request the replay engine tagged — and it tags all of them, so a
  page's scripts, stylesheets, images and fonts queued for ownership alongside its SSR and API
  traffic. On an unbundled dev server that is ~1,600 requests a page, and with a couple of dozen
  replays sharing one app container the parking alone could outlast the navigation budget: one
  customer test run logged 3,601 s of cumulative parked delay across 24 replays, 16 forced
  degrades, and 19 sessions dying at exactly the 120 s `page.goto` deadline.

  Those requests buy no attribution to pay for it. Serving a static asset executes a framework's
  static handler or a dev server's transform pipeline, both of which live in `node_modules` and are
  dropped before a coverage window is ever written; the app's own middleware is still covered
  because dynamic requests traverse it too. So they are now delivered straight through and left out
  of the activity tracker entirely — which also narrows window unions, meaning fewer windows come
  out `concurrent`, and removes the parked-request overflow that was forcing the turnstile to
  degrade to concurrent admission in the first place.

  The classification is the replay engine's, not a guess: it now sends Chromium's own resource type
  on the `X-Meticulous-Resource-Type` header alongside the session and replay ids, and the recorder
  exempts only `stylesheet`, `script`, `image`, `font`, `media`, `manifest` and `texttrack` on a
  GET or HEAD. Everything else keeps its gate, including `document`, `xhr`, `fetch`, `prefetch`,
  `other`, an absent header, and any other method — a Next.js `<link rel=prefetch>` payload runs
  `getServerSideProps`, so guessing wrong there would leak real handler coverage into another
  session's window. Set `METICULOUS_BACKEND_COVERAGE_EXEMPT_SUBRESOURCES=false` to gate everything
  as before.

  Only coverage attribution changes. An exempted request still resolves its session id, replay id
  and inbound anchor, so anything it fans out to is matched against the mock store exactly as
  before.

- [#14350](https://github.com/alwaysmeticulous/meticulous/pull/14350) [`0cd64b3`](https://github.com/alwaysmeticulous/meticulous/commit/0cd64b305c76be5a1c20888c3a2499d4784994b1) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add `direct_feature_flag` to `SessionRelevanceReason`. A `_ff` extra minted because the coverage-source replay recorded a detected flag carries this reason, so `backend.test_run.executed_sessions` can tell it apart from the path-filtered flag slice.

- [#14271](https://github.com/alwaysmeticulous/meticulous/pull/14271) [`de76ab1`](https://github.com/alwaysmeticulous/meticulous/commit/de76ab1d8c7074c49ccddaa36abfe282427a4e02) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Index a test run's replays by every customer feature flag they recorded on `replay-context`, whether or not the run overrode it. Post-process always writes `coverage-replays-by-feature-flag.json` with the same `replayIds` / `replaySets` dictionary as `coverage-replays-by-file.v2.json`, keyed by flag name; `byFlag` is empty when no replay recorded a flag. `PUT test-runs/:id/data` now returns the optional `coverageReplaysByFeatureFlag` upload location; it is not returned on `GET`.

- [#14220](https://github.com/alwaysmeticulous/meticulous/pull/14220) [`31ee500`](https://github.com/alwaysmeticulous/meticulous/commit/31ee500b8e1b782bd7cf852b061fd097ba1c52ae) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add `coverage_curve_cap` to `SessionRelevanceReason`. An RSE skip marks a session NotRelevant with this reason when it sits outside the golden set's 95% coverage-curve prefix.

## 2.341.0

### Minor Changes

- [#13700](https://github.com/alwaysmeticulous/meticulous/pull/13700) [`9bd77d4`](https://github.com/alwaysmeticulous/meticulous/commit/9bd77d4f8d2a7f4eb278d3b38d11adfa28b8fc5b) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add `test_run_completed` to test-run event stats, with a `testRun` snapshot matching `stats/test-runs`.

### Patch Changes

- [#13451](https://github.com/alwaysmeticulous/meticulous/pull/13451) [`2bfaf4c`](https://github.com/alwaysmeticulous/meticulous/commit/2bfaf4caf2ad48bdf96c5863a7a50594e022c263) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Every paged `agent` command now reports which rows you got in one shape, written once by the backend rather than separately by each surface: `files 1-100 of 4000 with coverage; use --offset and/or --limit to view more`, and the same for `sessions`, `test-run-stats`, `project-daily-stats` and `test-run-event-stats` (which names the `--cursor` to continue with, being the one value you cannot derive yourself).

  Whether another page exists is now always stated — silence about paging means you have everything. A total is included wherever the endpoint can count cheaply; `sessions` reports none, since counting a large project's sessions costs more than the page itself.

  `--limit=0` is gone: there is no unlimited mode on any command. `--limit` is bounded per command (coverage and sessions cap at 1000) and defaults to 100 everywhere. When you need more than a page, narrow the question instead — `--summary`, `--orderBy`, `--globFilter`.

- [#13804](https://github.com/alwaysmeticulous/meticulous/pull/13804) [`7ba9937`](https://github.com/alwaysmeticulous/meticulous/commit/7ba9937936ffa87430ea6720f0730c4fa02e1ae3) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `TestRunBitbucketPushContext.ref` is now optional: a pushed commit that a later push moved the branch tip past cannot be resolved to a branch on Bitbucket Cloud, and such runs now report no ref rather than failing to trigger.

- [#13587](https://github.com/alwaysmeticulous/meticulous/pull/13587) [`52fd8cd`](https://github.com/alwaysmeticulous/meticulous/commit/52fd8cd2b11aab937f788df9e721fb0749f1452f) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Expose test-run, daily-project, and test-run-event reporting statistics through the Meticulous client and the new `meticulous agent test-run-stats`, `project-daily-stats`, and `test-run-event-stats` commands.

## 2.339.0

### Patch Changes

- [#13591](https://github.com/alwaysmeticulous/meticulous/pull/13591) [`a2982b2`](https://github.com/alwaysmeticulous/meticulous/commit/a2982b20132375ce8297ecb2c721c8318bbebd34) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Treat a backend `commentsDisabledForAuthor` response as a successful skip rather than a failed trigger. Asset and container uploads still persist; the CLI and launcher log the skip and exit 0 instead of throwing when no test run is created for a PR author who will not receive CI comments.

## 2.338.0

### Minor Changes

- [#13417](https://github.com/alwaysmeticulous/meticulous/pull/13417) [`cfbf0fb`](https://github.com/alwaysmeticulous/meticulous/commit/cfbf0fb8b7d3f4b57ebb3eded1d804c5cdcf0fa0) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Remove unused `flagVariant` from `TestCaseReplayOptions`. Feature-flag forcing is session metadata on minted `_ff` rows, not a per-case option.

## 2.337.0

### Minor Changes

- [#13115](https://github.com/alwaysmeticulous/meticulous/pull/13115) [`77ad454`](https://github.com/alwaysmeticulous/meticulous/commit/77ad4548a97176b57bdd5a771a7cc32c2f6316a2) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add optional `flagVariant` on `TestCaseReplayOptions` so a test case can force a feature-flag map via `getFlagOverride` without applying that map to the rest of the run.

### Patch Changes

- [#12722](https://github.com/alwaysmeticulous/meticulous/pull/12722) [`75ff7b6`](https://github.com/alwaysmeticulous/meticulous/commit/75ff7b64134dd9e568ef99a73f7efa2dd285fde8) Thanks [@Que3216](https://github.com/Que3216)! - Export `ScreenshotMomentIdentifier` and `ScreenshotIdentifierVersionOrMetadataKeys` types for identifying screenshot moments without variant/metadata keys.

## 2.336.0

### Minor Changes

- [#12847](https://github.com/alwaysmeticulous/meticulous/pull/12847) [`f4c8e15`](https://github.com/alwaysmeticulous/meticulous/commit/f4c8e15932d055ef966a3686c811f1f9b4ee56e1) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Remove `ReplayableEvent.altSelectors`. It was only ever produced by the legacy select-element matcher, which has been retired in favour of `nodeIdentifier`-based matching; the recorder no longer records it.

### Patch Changes

- [#12978](https://github.com/alwaysmeticulous/meticulous/pull/12978) [`f17af6e`](https://github.com/alwaysmeticulous/meticulous/commit/f17af6e22eef995d432d1c4fabbc278e6ea32743) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add `mapped_sidecar_coverage` to `SessionRelevanceReason`, recording that a session was selected because its coverage-source replay covered a changed sidecar file's own mapped lines (the file is in the coverage index, so no sibling was needed) and covered no other edited file.

## 2.334.0

### Minor Changes

- [#12869](https://github.com/alwaysmeticulous/meticulous/pull/12869) [`a169be3`](https://github.com/alwaysmeticulous/meticulous/commit/a169be364e19cda80cd24b21181ab3c373ba59a0) Thanks [@phreppo](https://github.com/phreppo)! - Remove `responseBody` from `NetworkRequestSnapshotData`, the `data` shape of the built-in `network-requests` snapshot. Nothing in the check ever read it, and dropping it from the published type stops custom checks depending on response bodies before we stop capturing them. Replay still writes the field to the snapshot file, so a check that casts `snapshot.data` to its own interface keeps working unchanged; only code typing that data with the exported interface and reading `responseBody` needs updating. `requestBody` is unaffected — it still identifies GraphQL operations and distinguishes retried requests.

## 2.333.1

### Patch Changes

- [#12849](https://github.com/alwaysmeticulous/meticulous/pull/12849) [`a275471`](https://github.com/alwaysmeticulous/meticulous/commit/a275471c200f7bc0c63a1002d65cdfdf7681b3df) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - No-op patch release of every public package.

## 2.332.0

### Minor Changes

- [#12686](https://github.com/alwaysmeticulous/meticulous/pull/12686) [`a6943e7`](https://github.com/alwaysmeticulous/meticulous/commit/a6943e7d1519193a2958a3129091f6bc80abe8a4) Thanks [@calebgcc](https://github.com/calebgcc)! - Add an option to capture deterministic viewport screenshots after recorded page scrolls reveal new regions.

### Patch Changes

- [#12725](https://github.com/alwaysmeticulous/meticulous/pull/12725) [`b7dde7f`](https://github.com/alwaysmeticulous/meticulous/commit/b7dde7f8f95bddb959fe548610762864dd67f63d) Thanks [@dennysem](https://github.com/dennysem)! - Record where a test run's coverage came from. `coverage.json` is a union of the browser's coverage and the app's server-side coverage — `readMergedReplayCoverage` merges the two into one range list per file — so nothing downstream, the coverage page included, could tell a server-rendered line from a hydrated one. A run that collects backend coverage now also writes `coverage-backend.json` (backend-origin lines for the run, keyed by repo file path) and `coverage-backend-by-replay.json` (the same, per replay), exposed as the optional `coverageBackend` and `coverageBackendByReplay` locations on `GET`/`PUT test-runs/:id/data`.

  Ranges are already intersected with that file's executed ranges in `coverage.json`, so the index joins straight onto the coverage the page renders. It says the backend executed a line, not that only the backend did: an isomorphic component that server-renders and then hydrates appears in both. Frontend-only lines are the complement — the executed lines the index omits.

- [#12725](https://github.com/alwaysmeticulous/meticulous/pull/12725) [`b7dde7f`](https://github.com/alwaysmeticulous/meticulous/commit/b7dde7f8f95bddb959fe548610762864dd67f63d) Thanks [@dennysem](https://github.com/dennysem)! - Show which covered lines the backend touched on the coverage page. On a test run with backend coverage, admins (full and restricted) now get a "Backend coverage" option in the Sources tab's display menu, behind the usual "show more admin features" toggle: the file list narrows to the files the server executed some of, and those lines are highlighted in blue rather than the usual executed green. The option is not offered to other users, or on a run with no backend coverage.

  Backed by a new nullable `backendCoverageBlobUrl` on `TestRunCoverage`, serving the run's `coverage-backend.json` index. It is deliberately outside the green/red axis: a highlighted line ran on the server, and may have run in the browser as well, so the color says _where_ code ran rather than _whether_ it ran.

- [#12674](https://github.com/alwaysmeticulous/meticulous/pull/12674) [`65a40b1`](https://github.com/alwaysmeticulous/meticulous/commit/65a40b11a270fd5acfad66d6418140dee1426f10) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add optional `graphqlShapedConsoleErrorCauseEventIndices` on `NetworkActivityDivergenceIndicator` so session repair can patch stale GraphQL stubs that a console error pointed at, even when match quality did not degrade vs base.

## 2.327.0

### Minor Changes

- [#12299](https://github.com/alwaysmeticulous/meticulous/pull/12299) [`18f08df`](https://github.com/alwaysmeticulous/meticulous/commit/18f08df1169dadd792e1b20308e092e5611a2c79) Thanks [@adrikoz](https://github.com/adrikoz)! - Added optional `isGitLabIntegrationActive` and `isBitbucketIntegrationActive` fields on `Project` so API consumers can tell whether a project is linked to GitLab or Bitbucket.

- [#12298](https://github.com/alwaysmeticulous/meticulous/pull/12298) [`ea7d1b4`](https://github.com/alwaysmeticulous/meticulous/commit/ea7d1b40ec04a6e876d9312e8d2385dc619c4e93) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Added optional `dirNamesToTreatAsSource` on `Project["settings"]`. Admin-only: skip-list directory basenames (`specs`, `tests`, …) this project treats as product source, so coverage discovery descends into them.

## 2.326.0

### Minor Changes

- [#12286](https://github.com/alwaysmeticulous/meticulous/pull/12286) [`bc5e33d`](https://github.com/alwaysmeticulous/meticulous/commit/bc5e33df47f22fc88fe956b4c1202163dc4fa813) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Removed the `pathsToIncludeInCoverage` project setting from `Project["settings"]`. The setting has had no effect since server-side `.meticulousignore` support replaced it: nothing read it, so anything still setting it was silently a no-op. Scope coverage with `pathsToExcludeFromCoverage` or a repository-root `.meticulousignore` / `.meticulousignore.{slug}` instead. To restrict coverage to one subtree, either exclude the other trees or un-ignore each ancestor after a blanket `**` (e.g. `**`, `!apps/`, `!apps/web/`, `!apps/web/src/`, `!apps/web/src/**`) — a nested negation alone will not re-include files whose parent is still excluded.

- [#12212](https://github.com/alwaysmeticulous/meticulous/pull/12212) [`bca9805`](https://github.com/alwaysmeticulous/meticulous/commit/bca980587b44e428c9a4f5c3e84b9af1ee9041c7) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `TestRun.configData` and `getTestRunForCommit`'s response now expose whether a run is a lazy session-pool base — which can settle into `Success`/`Failure` without ever passing through `Partial`. `meticulous agent test-run-diffs`, `test-run-check`, and `js-coverage --prDiffOnly` now reject any session-pool run client-side, matching the backend's rejection for these commands (previously the CLI's own pre-check only caught one still `Partial`; a session-pool run that had settled still reached the server and was correctly rejected there, just via a round trip instead of instantly). This includes a session-pool run that also triggered eager session selection on a main-branch push — its diffs/checks/PR-diff-scoped coverage are not reachable through these three commands even though it represents a change of its own; plain (non-`prDiffOnly`) `js-coverage` is unaffected and continues to serve any session-pool run's coverage normally.

## 2.324.0

### Patch Changes

- [#11983](https://github.com/alwaysmeticulous/meticulous/pull/11983) [`297a0f5`](https://github.com/alwaysmeticulous/meticulous/commit/297a0f57c2acbb26e48c8f346b463f240212941f) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add `html_template_sibling_coverage` to `SessionRelevanceReason`, recording that a session was selected because its coverage-source replay covered the co-located sibling source file of a changed HTML template (e.g. `foo.component.ts` for `foo.component.html`), rather than covering a directly edited line.

- [#11877](https://github.com/alwaysmeticulous/meticulous/pull/11877) [`b1f6156`](https://github.com/alwaysmeticulous/meticulous/commit/b1f61565c15626c704e6892cab658c4059785297) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `TestRunDataLocations.coveragePr` and `coverageStatsPr` are now optional: the `GET test-runs/:id/data` endpoint omits the PR-scoped coverage artifact URLs for callers without code-data access.

## 2.323.0

### Minor Changes

- [#11653](https://github.com/alwaysmeticulous/meticulous/pull/11653) [`3abdf06`](https://github.com/alwaysmeticulous/meticulous/commit/3abdf06b85ef1b9d054b54ab500c6462a4556c3c) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add a terminal `Skipped` test run status for runs that deliberately do not execute (e.g. when no base test run is available). The client sends a `clientVersion` on `getTestRun` so the backend can return `Skipped` to new clients and downgrade it to `Aborted` for pinned older CLIs.

## 2.321.0

### Minor Changes

- [#11593](https://github.com/alwaysmeticulous/meticulous/pull/11593) [`3529e08`](https://github.com/alwaysmeticulous/meticulous/commit/3529e081dc13602a463e3d47c64b674316777722) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add optional `coverageReplaysByFileV2` to `TestRunDataLocations` for the
  `coverage-replays-by-file.v2.json.gz` artifact. It carries the same
  line-level simulation index as `coverageReplaysByFile`, but replay sets store
  indices into a shared `replayIds` dictionary so the artifact stays small
  enough for the browser to materialize on large projects.

## 2.319.0

### Minor Changes

- [#11533](https://github.com/alwaysmeticulous/meticulous/pull/11533) [`4bc27fe`](https://github.com/alwaysmeticulous/meticulous/commit/4bc27fed7e2e3b837cb10738dd9e4df5754e3a2b) Thanks [@dennysem](https://github.com/dennysem)! - Add replay support to the workerd shim. `withMeticulous` now also serves recorded responses
  to the app's outgoing `fetch` calls instead of letting them reach the real service, and
  freezes the worker's clock at the recorded session's end so credentials minted during the
  recording are still valid.

  Replay activates on the `x-meticulous-backend-replay-sidecar-url` header, injected by the
  Meticulous replay runner — workerd cannot read container environment variables, so per-replay
  config has to arrive per request. The shim validates the value and only honours a plain
  `http:` origin on a loopback, docker-gateway or RFC1918 host — link-local is rejected, so a
  forged header cannot steer replay traffic at a cloud metadata endpoint. Replay takes
  precedence over recording when both are configured. With neither, the wrapper remains a
  complete pass-through.

  Calls through a Cloudflare binding (`env.SVC.fetch(...)`) are recorded but not yet replayed:
  they are captured as their own technology (`workerd-binding`), which the mock store does not
  serve, so during a replay they reach the real binding. Only `globalThis.fetch` is mocked.

  `@alwaysmeticulous/api` gains `SerializedBackendSpan.clientTechnology` and the
  `WORKERD_FETCH_CLIENT_TECHNOLOGY` constant, so a replay can tell a workerd recording from a
  Node one and only start the out-of-process mock store for the former.

### Patch Changes

- [#11566](https://github.com/alwaysmeticulous/meticulous/pull/11566) [`46fce61`](https://github.com/alwaysmeticulous/meticulous/commit/46fce6165d356e006bd432c16c194034cce4b7c9) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add the optional `relevanceReason` to `TestCase`, recording why a session carries the `relevanceToPR` it does (direct coverage, a mark-all MaybeRelevant signal, no coverage, and so on). Relevant Session Execution snapshots it alongside the relevance so the mix of sessions actually replayed can be reported directly rather than derived from the MaybeRelevant sampling percentage. Older test runs simply omit it.

## 2.312.0

### Minor Changes

- [#11193](https://github.com/alwaysmeticulous/meticulous/pull/11193) [`2b3c422`](https://github.com/alwaysmeticulous/meticulous/commit/2b3c422c47804ec7adfa79b4375c6bda7887c73c) Thanks [@phreppo](https://github.com/phreppo)! - Add `coverageScreenshotReplaysByFilePr` to `TestRunDataLocations`: the PR-scoped `coverage-screenshots-by-file.pr.json.gz` artifact, filtered to PR-edited files, so PR coverage surfaces can avoid downloading the full codebase-sized screenshots-by-file artifact.

## 2.310.0

### Minor Changes

- [#11104](https://github.com/alwaysmeticulous/meticulous/pull/11104) [`b22d975`](https://github.com/alwaysmeticulous/meticulous/commit/b22d9752538e6efdbfe74a14c002e61764c9fb0e) Thanks [@phreppo](https://github.com/phreppo)! - Add optional `coverageReplaysByFilePr` location to `TestRunDataLocations` for the new PR-scoped `coverage-replays-by-file.pr.json.gz` test run artifact.

## 2.307.0

### Minor Changes

- [#10897](https://github.com/alwaysmeticulous/meticulous/pull/10897) [`6944922`](https://github.com/alwaysmeticulous/meticulous/commit/6944922494b099622db8dfbe12f93ce8cf755a9b) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Add optional `responseStartOffsetMs` to `StreamingFetchResponseData` and `StreamingXhrResponseData`, recording the time between the request being sent and the response headers being received. Replay uses this to deliver streamed chunks at the recorded time instead of anchoring them to the HAR entry time (which for streaming responses reflects the streaming detection timeout, ~5s after the response actually started).

### Patch Changes

- [#10666](https://github.com/alwaysmeticulous/meticulous/pull/10666) [`55d7f95`](https://github.com/alwaysmeticulous/meticulous/commit/55d7f95265d434d2d01eae40589e7307f9110492) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Re-export `ScreenshotDiffResultFlake` from the package index, so consumers no longer need to import it via the internal `/dist` path.

## 2.306.0

### Minor Changes

- [#10727](https://github.com/alwaysmeticulous/meticulous/pull/10727) [`7c90bbd`](https://github.com/alwaysmeticulous/meticulous/commit/7c90bbddf757fae6a4d3d0c514b4ef79214cb4dd) Thanks [@phreppo](https://github.com/phreppo)! - Add a `--sessionFilter` option to `ci run-with-uploaded-asset-chunks` that restricts the triggered test run to sessions whose start URL matches at least one of the provided RE2 regexes.

## 2.301.0

### Patch Changes

- [#10213](https://github.com/alwaysmeticulous/meticulous/pull/10213) [`230db8c`](https://github.com/alwaysmeticulous/meticulous/commit/230db8ce6628ac7728497fe4f10d2e3d25387b5f) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - feat(agent): split custom test-run triggering into `agent upload-build` and `agent trigger-test-run`

  A build can now be registered once (`meticulous agent upload-build`, returning a `deploymentId`) and re-triggered against any base (`meticulous agent trigger-test-run --deploymentId …`), instead of the fused `ci upload-*` custom-trigger flags (now deprecated). Both agent commands wait for the run by default and print only essential output unless `--verbose` is passed; opt out of waiting with `--dontWaitForTestRunToComplete`. Adds the `uploadBuild`/`triggerTestRun` launcher helpers, the `agent*` client methods, and the `getStashCreateSha`/`getUntrackedFiles` git helpers.

  Also removes the `withUncommittedChanges` field from the deployment/test-run API surface (`@alwaysmeticulous/client`, `@alwaysmeticulous/remote-replay-launcher`, `@alwaysmeticulous/api`). It carried no behaviour the diff's presence didn't already convey — whether a run includes uncommitted changes is inferred from the uploaded git diff — so the redundant, foot-gun-prone flag is gone.

## 2.300.0

### Minor Changes

- [#10377](https://github.com/alwaysmeticulous/meticulous/pull/10377) [`df7aad6`](https://github.com/alwaysmeticulous/meticulous/commit/df7aad61870c8d6a1a64daa62f444256c78b7740) Thanks [@phreppo](https://github.com/phreppo)! - Add `sessionDescription` to custom-check snapshots. Each `Snapshot` now carries the session's short, human-readable description (what the user was doing in the session), or `null` when the session has no description. It is populated at replay time from data already in memory, so custom checks can label sessions in their reports without an extra lookup.

### Patch Changes

- [#10375](https://github.com/alwaysmeticulous/meticulous/pull/10375) [`48a8d66`](https://github.com/alwaysmeticulous/meticulous/commit/48a8d66d22964c2d5ec40f1899a2587458399b5d) Thanks [@narobertson42](https://github.com/narobertson42)! - Record the IndexedDB database schema version (`IDBDatabase.version`) at snapshot time via a new optional `version` field on `IDBObjectStoreSnapshot`. It is captured for every snapshotted store so that replay seeding can re-open each database at the version the application expects, avoiding "blocked by another connection" upgrade errors during replay.

## 2.297.0

### Minor Changes

- [#1171](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1171) [`9f22143`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/9f2214326c94005c9be6a058eacf52226b81fb55) Thanks [@sesajad](https://github.com/sesajad)! - Add support for uploading assets as incremental chunks. New `ci upload-asset-chunk` and `ci run-with-uploaded-asset-chunks` CLI commands upload each asset chunk as a compressed `tar` archive to a signed URL, skipping chunks the server already has and warning on overlapping files.

## 2.295.0

### Patch Changes

- [#1226](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1226) [`2a9e978`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/2a9e9785875d48311e0bcbb03167a1fddbe44be0) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Add typings for different screenshot sizes

## 2.294.0

### Minor Changes

- [#1211](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1211) [`b1e7f49`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/b1e7f498c93575b339e90c1d41e0f144f73daffb) Thanks [@phreppo](https://github.com/phreppo)! - Rename the `CustomCheckVerdict` values reported by custom checks: `warn` → `warn-without-requiring-user-ack` and `fail` → `warn-and-require-user-ack` (`pass` is unchanged). The two warning verdicts now make the distinction explicit: `warn-and-require-user-ack` surfaces a report the user is asked to acknowledge (review), while `warn-without-requiring-user-ack` is informational only.

## 2.293.0

### Minor Changes

- [#1219](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1219) [`762b5c7`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/762b5c7aa30b9f031164b5fb1594d79d313a5ce4) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - feat(cli): add agent JS coverage commands and resolve test runs by commit

## 2.292.1

### Patch Changes

- [#1217](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1217) [`a5d44cc`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/a5d44cc0339c1609ab9c3b529a57d1bddce3d74f) Thanks [@phreppo](https://github.com/phreppo)! - Report custom check results against the effective (merged) test run after network patching (session repair). When network patching is enabled, completing the original test run triggers a hidden patching run that is merged into a separate run, and that merged run is the one surfaced in the Meticulous UI. `findTestRunByIdAndWaitForCompletion` now resolves and returns this effective merged run once patching settles, falling back to the original run on older backends (404), transient errors, or timeout. Adds the `TestRunNetworkPatchingResult` type to `@alwaysmeticulous/api` and the `getTestRunNetworkPatchingResult` client API.

## 2.292.0

### Minor Changes

- [#1214](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1214) [`654879d`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/654879d3b68ccd9a63d65ce5e16c100279dbd6ec) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `ElementRedactionMode` and an optional `redactionMode` field on `CSSSelectorToIgnore`, letting each ignored element choose in which contexts it is hidden: `"always"`, `"replay-and-diff"` (default), or `"diff-only"`.

## 2.291.2

### Patch Changes

- [#1207](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1207) [`5dcad4e`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/5dcad4ee98e0ba43943f709f8d9205fb934f8a5b) Thanks [@phreppo](https://github.com/phreppo)! - Add the `window.Meticulous.replay.recordCustomSnapshot(...)` custom-snapshot API to the public replay window API, alongside `addOnBeforeScreenshotListener` and `addOnReplayCompletionListener`. This lets customers inject JavaScript into their application to instruct the Meticulous replay engine to snapshot arbitrary JSON-serializable data (e.g. an accessibility report or performance metrics) at replay time. Snapshots are auto-tagged with the stage during the session (the next screenshot taken) and persisted alongside the replay, so a custom check can later compare the base and head snapshots of a given type across a test run. Adds the optional `versionNumber` field to `Snapshot` so checks can detect when a snapshot's recorded format changed between base and head.

## 2.290.2

### Patch Changes

- [#1200](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1200) [`d34feed`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/d34feed457cb7200f0deb98c64f239f144b9119f) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Add type for GQL-over-WS divergence

## 2.290.0

### Minor Changes

- [#1195](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1195) [`a1b7cbe`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/a1b7cbe49fae94621b9a2c9542c8d30cfbc06919) Thanks [@phreppo](https://github.com/phreppo)! - Add the `@alwaysmeticulous/custom-checks` package for writing custom check scripts: `findTestRunByCommitAndWaitForCompletion` / `findTestRunByIdAndWaitForCompletion`, `getSnapshotsFromTestRun`, and `reportCustomCheckResults`. The custom-check helpers (and `getSnapshotsFromTestRun`) move out of `@alwaysmeticulous/client` into this package, and the deprecated `plugins` CLI command is removed.

## 2.289.1

### Patch Changes

- [#1192](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1192) [`c22df85`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/c22df8563fd645f56149c1fae68a3e53e17f7fef) Thanks [@phreppo](https://github.com/phreppo)! - Custom check execution errors are now reported for the run as a whole rather than per check: `CustomCheckVerdict` no longer includes `execution-error` (a verdict is only `pass | warn | fail`). A check that fails to run is surfaced as a run-level execution error instead of a per-check verdict.

## 2.288.2

### Patch Changes

- [#1185](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1185) [`f4d81ea`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/f4d81eaca1ad45e0d9366d9021492cb1e5c2b323) Thanks [@phreppo](https://github.com/phreppo)! - Add support for authoring and locally running custom check plugins: custom check authoring types in `@alwaysmeticulous/api`, a `getSnapshotsFromTestRun` client API, and a `meticulous plugins execute-custom-check-locally` CLI command that runs a custom check plugin against the snapshots of a test run.

## 2.288.0

### Minor Changes

- [#1181](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1181) [`87dde72`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/87dde72040ec16638df12d3914c58a48f2d5a39b) Thanks [@dennysem](https://github.com/dennysem)! - add backendSpans to SessionData

## 2.286.0

### Minor Changes

- [#1167](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1167) [`66b4e0b`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/66b4e0b1699cc34b2387369e73939340599c5963) Thanks [@sesajad](https://github.com/sesajad)! - Add required `sequenceNumber` (0-indexed) to `ScreenshotAuxiliary` so multiple auxiliary screenshots sharing the same `eventNumber` and `reason` can be deterministically ordered.

## 2.285.2

### Patch Changes

- [#1165](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1165) [`7d62b67`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/7d62b6701defc5eefbd6cf82c55336a930047d71) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Add pre-processing status

## 2.285.1

### Patch Changes

- [#1163](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1163) [`9b320d5`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/9b320d5f8702ceb25fa1a4a2c4858b713d1e7efe) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Extend two types for compiled RSE

## 2.285.0

### Minor Changes

- [#1160](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1160) [`9054b12`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/9054b12895986720514eb19db4445165ce627d03) Thanks [@sesajad](https://github.com/sesajad)! - Introducing a new experimental type of screenshot for non-event-triggered screenshots

## 2.283.1

### Patch Changes

- [#1149](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1149) [`15ec7cc`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/15ec7cc7012bd641a80a140773c76f69c030daf0) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Patched a potential security vulnerability
