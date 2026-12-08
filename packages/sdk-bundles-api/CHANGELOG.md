# @alwaysmeticulous/sdk-bundles-api

## 3.18.0

### Patch Changes

- Updated dependencies [[`57344a0`](https://github.com/alwaysmeticulous/meticulous/commit/57344a08ea70d86dc90c0f9a5df432382a5bcfe6), [`e2d7232`](https://github.com/alwaysmeticulous/meticulous/commit/e2d7232b9562f363d7337d349daf54c7f2db27cd)]:
  - @alwaysmeticulous/api@3.18.0

## 3.17.0

### Patch Changes

- Updated dependencies [[`3132a40`](https://github.com/alwaysmeticulous/meticulous/commit/3132a4001527a5e1532ec55796bac74b2e91261d), [`cf377f3`](https://github.com/alwaysmeticulous/meticulous/commit/cf377f321e6450899784fbe443d233b547bd963c)]:
  - @alwaysmeticulous/api@3.17.0

## 3.16.0

### Patch Changes

- [#20004](https://github.com/alwaysmeticulous/meticulous/pull/20004) [`92dd167`](https://github.com/alwaysmeticulous/meticulous/commit/92dd1679b7b6cfb35a358de0855ade71e5f534af) Thanks [@phreppo](https://github.com/phreppo)! - Add the optional `disableRelevantStylesheetContent` to `ReplayExecutionOptions`, which skips capturing each screenshot's relevant-stylesheet metadata. Older bundles ignore it.

- [#20054](https://github.com/alwaysmeticulous/meticulous/pull/20054) [`caa2832`](https://github.com/alwaysmeticulous/meticulous/commit/caa28321f68d08433845886889019ef160a14eba) Thanks [@phreppo](https://github.com/phreppo)! - Add the optional `skipArtifactsUnreadBySelection` and `skipPerScreenshotMappedCoverage` to `ReplayExecutionOptions`, which skip replay artifacts session selection never reads. Older bundles ignore them.

- Updated dependencies [[`83a6095`](https://github.com/alwaysmeticulous/meticulous/commit/83a60955f076ee766901a221c47a230f2a87aa5d), [`ade2be9`](https://github.com/alwaysmeticulous/meticulous/commit/ade2be9591a4c9ef79e0a45c60c7f0a397ac649a), [`c560b8d`](https://github.com/alwaysmeticulous/meticulous/commit/c560b8d7813b9f6ece919203c2788d6b5cdb250f), [`fb8cdd8`](https://github.com/alwaysmeticulous/meticulous/commit/fb8cdd8e73458ef3e8425fe51834401d7244fb5a), [`d53d432`](https://github.com/alwaysmeticulous/meticulous/commit/d53d4323e041ce295f39ae155d22e3f203839e7e)]:
  - @alwaysmeticulous/api@3.16.0

## 3.13.0

### Patch Changes

- Updated dependencies [[`de2cc89`](https://github.com/alwaysmeticulous/meticulous/commit/de2cc895954a433bbed46f54836bb70832370a24)]:
  - @alwaysmeticulous/api@3.13.0

## 3.12.0

### Patch Changes

- [#19024](https://github.com/alwaysmeticulous/meticulous/pull/19024) [`050f585`](https://github.com/alwaysmeticulous/meticulous/commit/050f585a1c21556ddc719cc1d56fd9f4f91b7ca3) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add the optional `hitTimeoutError` to `ReplayAndStoreResultsResult`, set when the replay hit a timeout and so its screenshots were not diffed. Older bundles simply omit it.

- Updated dependencies [[`ac563f3`](https://github.com/alwaysmeticulous/meticulous/commit/ac563f3596b88a0c88e3f4b6c186c095c8b45a76), [`c6b2e6f`](https://github.com/alwaysmeticulous/meticulous/commit/c6b2e6fb3f1f5ae5db6f00ccaaae36629af97561), [`ed3ebcc`](https://github.com/alwaysmeticulous/meticulous/commit/ed3ebccee04e4c688ee32cef580bb5f6c1247ab3), [`4e50125`](https://github.com/alwaysmeticulous/meticulous/commit/4e50125cbac3845870efda1695a9aa1dbd0341f8), [`3e02861`](https://github.com/alwaysmeticulous/meticulous/commit/3e02861f583afc2023de782bf5cc33fe45da1075), [`577976a`](https://github.com/alwaysmeticulous/meticulous/commit/577976af05ffe994ceea61f7510ad4cba7821f22)]:
  - @alwaysmeticulous/api@3.12.0

## 3.11.0

### Minor Changes

- [#17689](https://github.com/alwaysmeticulous/meticulous/pull/17689) [`fd06dd3`](https://github.com/alwaysmeticulous/meticulous/commit/fd06dd344b159f15de673548cad4487a3cfd008a) Thanks [@adrikoz](https://github.com/adrikoz)! - Harden `meticulous crawl`:
  - New `--project <id | org/proj | proj>` flag chooses which project sessions are recorded into (one-off override of the OAuth default; must match a project-scoped API token's project).
  - New repeatable `--allowedPathPrefix <path>` flag restricts the crawl to URLs under the given path prefix(es) on the start URL's origin.
  - `crawl` now exits non-zero when the crawler crashes before finishing. Sessions recorded before the crash are still listed and written to `--outputFile` (which now includes a `crawlerFailed` field), but no test run is created.
  - Stopping a crawl (session cap, timeout or Ctrl+C) now shuts the browser down gracefully after a short flush delay, so sessions in flight are no longer lost.
  - Fixed an unhandled `Target closed` rejection that could kill the crawler mid-run on pages with iframes or popups.

### Patch Changes

- Updated dependencies [[`4564a97`](https://github.com/alwaysmeticulous/meticulous/commit/4564a97ceeb059883af35e94c3f619789adafbb5), [`eb6fd58`](https://github.com/alwaysmeticulous/meticulous/commit/eb6fd58f7a4bf6f3b78367c52e1cd82cca125436)]:
  - @alwaysmeticulous/api@3.11.0

## 3.10.0

### Patch Changes

- [#17448](https://github.com/alwaysmeticulous/meticulous/pull/17448) [`ac815bf`](https://github.com/alwaysmeticulous/meticulous/commit/ac815bf38cd915be5399bd358559ca4b64328c1a) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - `InProgressTestRunChunk.markTestRunChunkAsFailed` accepts an optional `interrupted` flag, for a worker that is being stopped rather than failing on its own.

## 3.9.0

### Patch Changes

- Updated dependencies [[`20228a4`](https://github.com/alwaysmeticulous/meticulous/commit/20228a42b42f5424de07b077fefd22aa860df5a7), [`3ea5d35`](https://github.com/alwaysmeticulous/meticulous/commit/3ea5d359b8bd7db6cc11115b8912bb5fa338fd90)]:
  - @alwaysmeticulous/api@3.9.0

## 3.6.0

### Minor Changes

- [#17065](https://github.com/alwaysmeticulous/meticulous/pull/17065) [`6ea9951`](https://github.com/alwaysmeticulous/meticulous/commit/6ea9951a885052fb707e28fd6e373bf47d06638b) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - `meticulous crawl` can now run unattended: `--headless` runs the browser headless, `--nonInteractive` never waits for input (skipping the manual login pause, and exiting with code 2 if every page the crawl reached had a login-like URL or was on another origin), `--storageState` loads cookies and local storage from a Playwright storage state or a cookie array so signed-in pages can be crawled, and `--outputFile` writes the recorded session ids as JSON. `meticulous record session` gains `--headless` for use with `--remoteDebuggingPort`.

### Patch Changes

- Updated dependencies [[`6ea9951`](https://github.com/alwaysmeticulous/meticulous/commit/6ea9951a885052fb707e28fd6e373bf47d06638b), [`6ea9951`](https://github.com/alwaysmeticulous/meticulous/commit/6ea9951a885052fb707e28fd6e373bf47d06638b)]:
  - @alwaysmeticulous/api@3.6.0

## 3.5.0

### Patch Changes

- Updated dependencies [[`106646f`](https://github.com/alwaysmeticulous/meticulous/commit/106646fbc1bf54f0fc973c17c62c395a9997035d), [`04dc41c`](https://github.com/alwaysmeticulous/meticulous/commit/04dc41c28fbb5ec907a89d26ef61172f53bc7258), [`3da18e1`](https://github.com/alwaysmeticulous/meticulous/commit/3da18e14d2046ac9ea5595bcf6fc23a266fca405)]:
  - @alwaysmeticulous/api@3.5.0

## 3.4.1

### Patch Changes

- Updated dependencies [[`40da3c7`](https://github.com/alwaysmeticulous/meticulous/commit/40da3c7072da0f2bb56c992c436b98cb175c9924)]:
  - @alwaysmeticulous/api@3.4.1

## 3.3.0

### Patch Changes

- Updated dependencies [[`25cc5cf`](https://github.com/alwaysmeticulous/meticulous/commit/25cc5cf40c970fd655313f17d7712d9c6bdf8c78), [`ddf2d0d`](https://github.com/alwaysmeticulous/meticulous/commit/ddf2d0d40a27fc8c5e0a80c395355e7d44c2c193)]:
  - @alwaysmeticulous/api@3.3.0

## 3.1.0

### Patch Changes

- Updated dependencies [[`cb91931`](https://github.com/alwaysmeticulous/meticulous/commit/cb9193194af9901f2ecc3c9c8b5b3347958b775c), [`55e129c`](https://github.com/alwaysmeticulous/meticulous/commit/55e129c10394806241e8d1c06e96e0f9afab4b5b), [`f522f3f`](https://github.com/alwaysmeticulous/meticulous/commit/f522f3fe3c5712d8f5b3d160bb603af772bcd971), [`598ead6`](https://github.com/alwaysmeticulous/meticulous/commit/598ead69592986e714e0a42c653e972133d23065), [`cf5e8fe`](https://github.com/alwaysmeticulous/meticulous/commit/cf5e8fed56d534f4d3dea2703a06e52a5369b39f), [`c7c35ad`](https://github.com/alwaysmeticulous/meticulous/commit/c7c35ada4f717dca17a659011f3f6b8d8907d4a0), [`af15e19`](https://github.com/alwaysmeticulous/meticulous/commit/af15e195de9e75755b314fefdb4a4b1c034d56f3), [`cb08ae9`](https://github.com/alwaysmeticulous/meticulous/commit/cb08ae9e06f9c1a9f627e5948564372ec9012299)]:
  - @alwaysmeticulous/api@3.1.0

## 3.0.0

### Minor Changes

- [#15251](https://github.com/alwaysmeticulous/meticulous/pull/15251) [`20e99dd`](https://github.com/alwaysmeticulous/meticulous/commit/20e99dd0be44d777b6fd3325f8fca4155dd64d61) Thanks [@OCzarnecki](https://github.com/OCzarnecki)! - `window.Meticulous.context.recordFeatureFlag` accepts an optional third argument, `{ label }`, a human-readable name that the Meticulous UI shows in place of the flag's key. Existing two-argument calls are unchanged.

  `SessionContext.featureFlags` now stores each flag as a `RecordedFeatureFlag` (`{ value, label? }`), and `SessionContext.featureFlagsSchemaVersion` is set to `FEATURE_FLAGS_SCHEMA_VERSION` (`"1.0"`) to say so. Sessions recorded earlier have no version and store the bare value (`LegacyRecordedFeatureFlag`), so the map's type allows both; read every entry of an unversioned context as a bare value.

### Patch Changes

- Updated dependencies [[`20e99dd`](https://github.com/alwaysmeticulous/meticulous/commit/20e99dd0be44d777b6fd3325f8fca4155dd64d61)]:
  - @alwaysmeticulous/api@3.0.0

## 2.350.0

### Minor Changes

- [#15434](https://github.com/alwaysmeticulous/meticulous/pull/15434) [`03910b5`](https://github.com/alwaysmeticulous/meticulous/commit/03910b5127ebae6c84667c9c83e8a3d544d68dd5) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Add `window.Meticulous.isRunningInAgentSwarm`. Agent swarm browsers now set
  `isRunningAsTest` to true, so apps behave there as they do in a replay, and set
  `isRunningInAgentSwarm` to tell the two apart. In Agent swarm,
  `window.Meticulous.replay` exposes no-op controls (`pause`, `resume`,
  `recordCustomSnapshot`, ...) and no replay-only data. `tryLoadAndStartRecorder`
  still records when `isRunningInAgentSwarm` is true.

- [#15525](https://github.com/alwaysmeticulous/meticulous/pull/15525) [`2014178`](https://github.com/alwaysmeticulous/meticulous/commit/201417871a2a3434d1b4a55114ed4fd3229e3cff) Thanks [@OCzarnecki](https://github.com/OCzarnecki)! - Add `--flagOverrides` to `meticulous simulate`, a JSON object of feature flag
  values to force during the simulation (e.g.
  `--flagOverrides '{"my_flag": true, "my_experiment": "treatment"}'`). The values
  are served to your app through `window.Meticulous.context.getFlagOverride` and
  `getAllFlagOverrides`, so you can check your flag resolver honours them.

### Patch Changes

- Updated dependencies [[`3a119af`](https://github.com/alwaysmeticulous/meticulous/commit/3a119af187ec286efc65e0862c3e5ba6fbe5a6ed), [`8fa75a6`](https://github.com/alwaysmeticulous/meticulous/commit/8fa75a6f727c92244f202395f9279184f61952f3)]:
  - @alwaysmeticulous/api@2.350.0

## 2.349.0

### Minor Changes

- [#15098](https://github.com/alwaysmeticulous/meticulous/pull/15098) [`3d41f55`](https://github.com/alwaysmeticulous/meticulous/commit/3d41f55c4b6ee30022d1eec85b85ca47ee7ffd56) Thanks [@narobertson42](https://github.com/narobertson42)! - `ExecuteScheduledTestRunChunkOptions` gains an optional `chunkDeadlineEpochMs`, so flake-check retries that wouldn't finish before the chunk is killed can be skipped.

- [#15288](https://github.com/alwaysmeticulous/meticulous/pull/15288) [`de111ea`](https://github.com/alwaysmeticulous/meticulous/commit/de111ea13ecd5a5f91b6de39fa0e6c9068cdc971) Thanks [@OCzarnecki](https://github.com/OCzarnecki)! - Add `window.Meticulous.context.getAllFlagOverrides()`, which returns every feature flag value the current replay forces as a `{ [label]: value }` map — the same overrides `getFlagOverride` serves one flag at a time. It suits flag clients initialised with a full set of values up front, such as LaunchDarkly's `bootstrap`. It returns `{}` for real users being recorded, so it is safe to call from production code.

### Patch Changes

- Updated dependencies [[`3515977`](https://github.com/alwaysmeticulous/meticulous/commit/3515977aaada8422c8d2af5994d3a1e081b29c1c), [`77e92d4`](https://github.com/alwaysmeticulous/meticulous/commit/77e92d4e8cf06c95ab1f3698efacf7b63c69c1d6), [`b14673a`](https://github.com/alwaysmeticulous/meticulous/commit/b14673a12a8e73f00cdbe6c9f220287a9f4ab7bf)]:
  - @alwaysmeticulous/api@2.349.0

## 2.348.0

### Patch Changes

- [#15086](https://github.com/alwaysmeticulous/meticulous/pull/15086) [`f035485`](https://github.com/alwaysmeticulous/meticulous/commit/f035485d363f2e5d2ad7e4efb6e2513b82121d60) Thanks [@OCzarnecki](https://github.com/OCzarnecki)! - `ci run-local` gains `--disableKnownFlakeClassification`, which reports visual diffs matching a known flake as diffs rather than flakes. Use it with `--rerunTestsNTimes` to measure raw flake rates.

- Updated dependencies [[`273a88d`](https://github.com/alwaysmeticulous/meticulous/commit/273a88dc9adc4970050f059a4a905c9de6db699c), [`c10d7eb`](https://github.com/alwaysmeticulous/meticulous/commit/c10d7ebccce291b5d2e2bef28e6c8a32e07b94ba)]:
  - @alwaysmeticulous/api@2.348.0

## 2.347.0

### Patch Changes

- Updated dependencies [[`9b2b7ad`](https://github.com/alwaysmeticulous/meticulous/commit/9b2b7adb7f2ccf2c78a255df8914ad614ca1bda1)]:
  - @alwaysmeticulous/api@2.347.0

## 2.346.0

### Patch Changes

- Updated dependencies [[`4234233`](https://github.com/alwaysmeticulous/meticulous/commit/4234233ddfdcb9bb267b077f677986b3290dbb7e), [`5457783`](https://github.com/alwaysmeticulous/meticulous/commit/54577831d01a1f41ac659f674952d2c40cc1cc05)]:
  - @alwaysmeticulous/api@2.346.0

## 2.345.0

### Patch Changes

- [#14746](https://github.com/alwaysmeticulous/meticulous/pull/14746) [`9375046`](https://github.com/alwaysmeticulous/meticulous/commit/93750464fa3bb5c4bfe88c65d6fb5993aad681b7) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `--failIfMissingBaseComparisons` and `--failOnFatalErrors` flags to `ci run-local`, which fail the run if any test case had no base screenshots to compare against, or if any replay hit a fatal error. Test case results gain an optional `fatalErrorsCount`.

## 2.344.0

### Patch Changes

- Updated dependencies [[`583cde4`](https://github.com/alwaysmeticulous/meticulous/commit/583cde4ee6cb6d93141a54754161726d1981b1d3)]:
  - @alwaysmeticulous/api@2.344.0

## 2.343.0

### Patch Changes

- Updated dependencies [[`5484f7a`](https://github.com/alwaysmeticulous/meticulous/commit/5484f7ad990482a4da5ccfe6ef21738d3f626a68), [`de3af7b`](https://github.com/alwaysmeticulous/meticulous/commit/de3af7bc7822a0dabae11bcd9107a6d251b8baea), [`0cd78e4`](https://github.com/alwaysmeticulous/meticulous/commit/0cd78e47fee4745d707b0e40893872193a2bc134), [`b629828`](https://github.com/alwaysmeticulous/meticulous/commit/b6298281cd86924123b02d5ff23406ed7cd682db), [`0cd64b3`](https://github.com/alwaysmeticulous/meticulous/commit/0cd64b305c76be5a1c20888c3a2499d4784994b1), [`de76ab1`](https://github.com/alwaysmeticulous/meticulous/commit/de76ab1d8c7074c49ccddaa36abfe282427a4e02), [`31ee500`](https://github.com/alwaysmeticulous/meticulous/commit/31ee500b8e1b782bd7cf852b061fd097ba1c52ae), [`2f03f27`](https://github.com/alwaysmeticulous/meticulous/commit/2f03f27f2b26975f3328c082f0fc168d98edca99)]:
  - @alwaysmeticulous/api@2.343.0

## 2.341.0

### Patch Changes

- [#13832](https://github.com/alwaysmeticulous/meticulous/pull/13832) [`ca6a026`](https://github.com/alwaysmeticulous/meticulous/commit/ca6a026588591018ce2a7003f706e39e444f9b48) Thanks [@dennysem](https://github.com/dennysem)! - Backend recorder span redaction hooks now receive the `jsonPath` of the string they are redacting, alongside the value: `(value, jsonPath) => string`. Existing single-argument hooks keep working unchanged.

  Many redactable strings are serialized JSON — database query arguments and results, and request and response bodies — and a hook that could only see the value had to treat all of them as plain text. Rewriting serialized JSON with text substitutions risks emitting something that no longer parses, which stops database mocks matching on their arguments at replay time and silently falls back to looser matching. With the path available, a hook can recognise those attributes and parse/redact/re-serialize them instead. The redaction guide documents that pattern.

- [#13819](https://github.com/alwaysmeticulous/meticulous/pull/13819) [`cd6d2fe`](https://github.com/alwaysmeticulous/meticulous/commit/cd6d2fed872a47b3687b52edbe245ce82bd708e4) Thanks [@dennysem](https://github.com/dennysem)! - `meticulous crawl` takes a new `--explorationMode=depth`, for when the default crawl leaves a page before it has really used it.

  Depth exploration exercises each page before moving on. It scrolls the whole page — the window, or the app shell's scrolling container when the document itself doesn't scroll — a viewport at a time, pausing for what each step brings into view, so that everything rendered lazily below the fold is recorded and is there to be clicked on. It then works through the page's own controls first, leaving tabs, navigation menus, and anything that has already navigated until last, and when a click does leave the page it goes back and carries on where it left off. It also clicks more of each set of repeated elements than the default mode does.

  The default mode is unchanged: it still follows links outwards as soon as a page's clickables are exhausted, covering as many pages as the time budget allows.

- Updated dependencies [[`2bfaf4c`](https://github.com/alwaysmeticulous/meticulous/commit/2bfaf4caf2ad48bdf96c5863a7a50594e022c263), [`7ba9937`](https://github.com/alwaysmeticulous/meticulous/commit/7ba9937936ffa87430ea6720f0730c4fa02e1ae3), [`52fd8cd`](https://github.com/alwaysmeticulous/meticulous/commit/52fd8cd2b11aab937f788df9e721fb0749f1452f), [`9bd77d4`](https://github.com/alwaysmeticulous/meticulous/commit/9bd77d4f8d2a7f4eb278d3b38d11adfa28b8fc5b)]:
  - @alwaysmeticulous/api@2.341.0

## 2.339.0

### Minor Changes

- [#13621](https://github.com/alwaysmeticulous/meticulous/pull/13621) [`b2366ba`](https://github.com/alwaysmeticulous/meticulous/commit/b2366baa5b4aa8216b2aad5f9c5ed2e26e985e3f) Thanks [@dennysem](https://github.com/dennysem)! - `meticulous crawl` now accepts several start URLs: repeat `--startUrl`, or give it several values, to crawl a list of URLs in order. They are crawled in the same browser, so a single manual login covers the whole list, and each URL is opened by a full page load so that it records a session of its own. `--crawlingTimeoutSeconds` is the total budget, shared out between the URLs.

### Patch Changes

- Updated dependencies [[`a2982b2`](https://github.com/alwaysmeticulous/meticulous/commit/a2982b20132375ce8297ecb2c721c8318bbebd34)]:
  - @alwaysmeticulous/api@2.339.0

## 2.338.0

### Patch Changes

- Updated dependencies [[`cfbf0fb`](https://github.com/alwaysmeticulous/meticulous/commit/cfbf0fb8b7d3f4b57ebb3eded1d804c5cdcf0fa0)]:
  - @alwaysmeticulous/api@2.338.0

## 2.337.0

### Minor Changes

- [#13088](https://github.com/alwaysmeticulous/meticulous/pull/13088) [`95e5fef`](https://github.com/alwaysmeticulous/meticulous/commit/95e5fefb57cb3e3a4aa7ae335c0b7aa4eea4b7a6) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add `window.Meticulous.context.getFlagOverride(label)`, which lets an application ask Meticulous whether the current replay should force a particular value for one of its feature flags. It returns `{ overridden: false }` unless Meticulous has an override for that flag, and always does so for real users being recorded, so it is safe to call from production code.

  This is the read counterpart to `recordFeatureFlag`: `recordFeatureFlag` stores a value the application has already evaluated and does not affect replay, whereas `getFlagOverride` returns a value for the application to use in place of its own evaluation. Applications call it at the top of whatever resolves flags for them — a Statsig `checkGate` wrapper, a LaunchDarkly `variation` wrapper, or a bespoke resolver — so that a replay can exercise code behind a flag that was off, or did not exist, when the session was recorded.

  No replay behaviour changes until an override is configured for a replay: with no overrides every flag is reported as not overridden and applications evaluate their flags exactly as before.

- [#12974](https://github.com/alwaysmeticulous/meticulous/pull/12974) [`7060e76`](https://github.com/alwaysmeticulous/meticulous/commit/7060e76260446b9820718495e196908a4bbc0672) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add `METICULOUS_INLINE_IMAGES` to `MeticulousWindowConfig`. When set, the recorder passes rrweb's `inlineImages` option so image pixels are embedded into the recording; used by Agent Review recordings, whose ephemeral app hosts are gone by playback time.

- [#13175](https://github.com/alwaysmeticulous/meticulous/pull/13175) [`d1680e8`](https://github.com/alwaysmeticulous/meticulous/commit/d1680e82c12012605250bd8ba6a7e171200f490f) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add `METICULOUS_STYLESHEET_RESYNC` to `MeticulousWindowConfig`. When set, the recorder re-captures stylesheet contents that rrweb's own capture missed so CSS-in-JS apps replay styled; used by Agent Review recordings, whose videos otherwise render almost bare.

### Patch Changes

- Updated dependencies [[`75ff7b6`](https://github.com/alwaysmeticulous/meticulous/commit/75ff7b64134dd9e568ef99a73f7efa2dd285fde8), [`77ad454`](https://github.com/alwaysmeticulous/meticulous/commit/77ad4548a97176b57bdd5a771a7cc32c2f6316a2)]:
  - @alwaysmeticulous/api@2.337.0

## 2.336.0

### Patch Changes

- Updated dependencies [[`f17af6e`](https://github.com/alwaysmeticulous/meticulous/commit/f17af6e22eef995d432d1c4fabbc278e6ea32743), [`f4c8e15`](https://github.com/alwaysmeticulous/meticulous/commit/f4c8e15932d055ef966a3686c811f1f9b4ee56e1)]:
  - @alwaysmeticulous/api@2.336.0

## 2.334.0

### Patch Changes

- Updated dependencies [[`a169be3`](https://github.com/alwaysmeticulous/meticulous/commit/a169be364e19cda80cd24b21181ab3c373ba59a0)]:
  - @alwaysmeticulous/api@2.334.0

## 2.333.1

### Patch Changes

- [#12849](https://github.com/alwaysmeticulous/meticulous/pull/12849) [`a275471`](https://github.com/alwaysmeticulous/meticulous/commit/a275471c200f7bc0c63a1002d65cdfdf7681b3df) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - No-op patch release of every public package.

- Updated dependencies [[`a275471`](https://github.com/alwaysmeticulous/meticulous/commit/a275471c200f7bc0c63a1002d65cdfdf7681b3df)]:
  - @alwaysmeticulous/api@2.333.1

## 2.332.0

### Patch Changes

- Updated dependencies [[`b7dde7f`](https://github.com/alwaysmeticulous/meticulous/commit/b7dde7f8f95bddb959fe548610762864dd67f63d), [`b7dde7f`](https://github.com/alwaysmeticulous/meticulous/commit/b7dde7f8f95bddb959fe548610762864dd67f63d), [`a6943e7`](https://github.com/alwaysmeticulous/meticulous/commit/a6943e7d1519193a2958a3129091f6bc80abe8a4), [`65a40b1`](https://github.com/alwaysmeticulous/meticulous/commit/65a40b11a270fd5acfad66d6418140dee1426f10)]:
  - @alwaysmeticulous/api@2.332.0

## 2.331.0

### Patch Changes

- [#11987](https://github.com/alwaysmeticulous/meticulous/pull/11987) [`223c5c3`](https://github.com/alwaysmeticulous/meticulous/commit/223c5c3c8e4450102471f9c5f48dc8dab14cbc32) Thanks [@Genora51](https://github.com/Genora51)! - Add optional `chunkGeneration` to `ReplayAndStoreResultsOptions` so cloud chunked runs can attribute finalize / diff-create completion commands.

## 2.330.0

### Minor Changes

- [#12526](https://github.com/alwaysmeticulous/meticulous/pull/12526) [`d2368cd`](https://github.com/alwaysmeticulous/meticulous/commit/d2368cdadc9aab6f7d01665b9a8926628c74855e) Thanks [@dennysem](https://github.com/dennysem)! - Add `stopRecording()` to the public `window.Meticulous.record` API, so apps that install the recorder via a script tag can stop recording part way through a session without reaching into the internal `window.__meticulous` object.

- [#12481](https://github.com/alwaysmeticulous/meticulous/pull/12481) [`95dbfa2`](https://github.com/alwaysmeticulous/meticulous/commit/95dbfa2abc883e5527dc1167d0a284b3bd1ae8dd) Thanks [@calebgcc](https://github.com/calebgcc)! - Add ordered record-time backend span redaction hooks to `BackendRecorderConfig` and document
  their use through the backend recorder launcher.

## 2.329.0

### Patch Changes

- [#12466](https://github.com/alwaysmeticulous/meticulous/pull/12466) [`454042f`](https://github.com/alwaysmeticulous/meticulous/commit/454042f1d259df6a64602056fb898599a7940253) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Stamp the bundled workerd shim version on app responses so test runs can show a banner when head and base used different versions.

## 2.327.0

### Patch Changes

- [#12359](https://github.com/alwaysmeticulous/meticulous/pull/12359) [`bdd342f`](https://github.com/alwaysmeticulous/meticulous/commit/bdd342f6056dac385a1d994d951adcb27c2bef99) Thanks [@dennysem](https://github.com/dennysem)! - Add `cookieNamesToInferFromRecordedCookies` replay execution option, for cookies whose value should be taken at replay time from the `Cookie` header recorded on the app's own inbound requests.

- Updated dependencies [[`18f08df`](https://github.com/alwaysmeticulous/meticulous/commit/18f08df1169dadd792e1b20308e092e5611a2c79), [`ea7d1b4`](https://github.com/alwaysmeticulous/meticulous/commit/ea7d1b40ec04a6e876d9312e8d2385dc619c4e93)]:
  - @alwaysmeticulous/api@2.327.0

## 2.326.1

### Patch Changes

- [#12316](https://github.com/alwaysmeticulous/meticulous/pull/12316) [`9abb35f`](https://github.com/alwaysmeticulous/meticulous/commit/9abb35f8c7797fe9549c9642c6569c95b1bc053d) Thanks [@dennysem](https://github.com/dennysem)! - Export `MeticulousReplayCheck`, `MeticulousStubReader` and `MeticulousValueRecorder` from the package root.

  These are the types behind `isMeticulousReplaying`, `stubWithMeticulous` and `recordWithMeticulous` — the split form of the generic backend-recorder seam. They were already exported from their own module, and their siblings (`MeticulousOperationSpec`, `MeticulousOperationWrapper`, `MeticulousObservationRecorder`) were re-exported from the index, but these three were not — so typing the split form against the package root meant falling back to `NonNullable<BackendRecorderHandle["stubWithMeticulous"]>`.

## 2.326.0

### Minor Changes

- [#12107](https://github.com/alwaysmeticulous/meticulous/pull/12107) [`52df6fa`](https://github.com/alwaysmeticulous/meticulous/commit/52df6fa26dda3cc9e52726a4a41eaf51935f2ed9) Thanks [@dennysem](https://github.com/dennysem)! - The backend recorder handle now exposes `getMeticulousSessionId()`, the session id of the request currently being served, for an app that needs to render it into a server-rendered page or forward it to another service.

### Patch Changes

- [#12153](https://github.com/alwaysmeticulous/meticulous/pull/12153) [`db593ac`](https://github.com/alwaysmeticulous/meticulous/commit/db593ac7b7f359d6440cc3a9cd33ff48c7555155) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `ReplayExecutionOptions` gains an optional `logicVersion`, recording the screenshotting logic number at the time a test run was initiated so a base run that has not yet produced replays can still be checked for logic-version compatibility.

- [#12204](https://github.com/alwaysmeticulous/meticulous/pull/12204) [`e64edef`](https://github.com/alwaysmeticulous/meticulous/commit/e64edef217b5f6738728fc5119e710a21e354958) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Clarify the `ReplayExecutionOptions.logicVersion` doc comment: the frozen value is now treated as authoritative for any base run that is still executing, not only when `resultData.results` is empty.

- Updated dependencies [[`bc5e33d`](https://github.com/alwaysmeticulous/meticulous/commit/bc5e33df47f22fc88fe956b4c1202163dc4fa813), [`bca9805`](https://github.com/alwaysmeticulous/meticulous/commit/bca980587b44e428c9a4f5c3e84b9af1ee9041c7)]:
  - @alwaysmeticulous/api@2.326.0

## 2.325.0

### Minor Changes

- [#12027](https://github.com/alwaysmeticulous/meticulous/pull/12027) [`3837dd1`](https://github.com/alwaysmeticulous/meticulous/commit/3837dd1645cbf2c47c6fcc0cf11d907204ca9b72) Thanks [@dennysem](https://github.com/dennysem)! - Record and replay Cloudflare bindings from an app running on Node.

  An app that runs on Node but gets its bindings from Cloudflare — a React Router or TanStack Start dev server or container using `cloudflareDevProxy`, or anything else built on wrangler's `getPlatformProxy` — can now hand its `env` to the recorder: `const env = handle.withMeticulousCloudflareEnv(context.cloudflare.env)`. JS-RPC methods, KV operations, queue sends and `fetch` through a service binding or Durable Object stub are recorded, and all but R2 are served back during a replay, so a replay no longer needs the sibling workers running or the local KV contents to match the recording. R2 calls are recorded but still run for real.

  There was previously no seam for this at all: in that setup each binding is a proxy object created per process, so no require hook can reach it and there is no prototype to patch, unlike in a deployed Worker.

  `@alwaysmeticulous/backend-recorder-workerd` now exports `serializeKvCaptureFields` and `serializeKvArgs`, which define how a KV operation's key, arguments and value are persisted. The Node recorder calls them so a KV operation recorded in Node is byte-identical to the same one recorded in workerd, and either recording can be replayed by either runtime.

## 2.324.0

### Patch Changes

- [#11888](https://github.com/alwaysmeticulous/meticulous/pull/11888) [`e9d9a7a`](https://github.com/alwaysmeticulous/meticulous/commit/e9d9a7a74abac6468e18ec347684f421ddfcab12) Thanks [@claude](https://github.com/apps/claude)! - Add an optional `backendTestingLogicVersion` field to `ReplayExecutionOptions`, threaded through from a project's `BACKEND_TESTING_LOGIC_NUMBER` when backend testing is enabled. This lets bumping that number invalidate cached screenshots only for backend-testing-enabled projects, leaving every other project's cache untouched. Purely additive — existing callers are unaffected.

- [#11940](https://github.com/alwaysmeticulous/meticulous/pull/11940) [`38e5c1a`](https://github.com/alwaysmeticulous/meticulous/commit/38e5c1a36ee1c47d0adad1c92a5f7c2dd08a26d6) Thanks [@dennysem](https://github.com/dennysem)! - Add `withMeticulousOperation` and `recordMeticulousObservation` to `BackendRecorderHandle` — a
  generic, self-serve seam for backend recording.

  `withMeticulousOperation({ name, key }, fn)` wraps one call so it is recorded in record mode
  and served from the recording in replay mode, where `fn` is never invoked. It covers two cases
  the per-technology instrumentations cannot: a client library Meticulous has no instrumentation
  for, and — often the better seam even for a supported transport — an operation sitting _above_
  one, such as a function that reads a cache and falls back to an API. Instrumenting only the
  transport there records nothing when the recorded run hit the cache.

  `recordMeticulousObservation(name, value)` records app state that no call produces (resolved
  feature flags, a chosen experiment arm) into the session. It never throws, never changes
  control flow, and is ignored during replay.

  Both fields are optional, so a handle from an older recorder bundle still satisfies the type.

- [#11973](https://github.com/alwaysmeticulous/meticulous/pull/11973) [`3d94e23`](https://github.com/alwaysmeticulous/meticulous/commit/3d94e23e750a448db9e3270db62737e8f4af9a3e) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Add `cookieNamesToInferFromBearerToken` to `ReplayExecutionOptions`. When set, the named cookies have their value inferred at replay time from the bearer token in the Authorization header of the first recorded request that carries one, rather than from a fixed value.

- [#11940](https://github.com/alwaysmeticulous/meticulous/pull/11940) [`38e5c1a`](https://github.com/alwaysmeticulous/meticulous/commit/38e5c1a36ee1c47d0adad1c92a5f7c2dd08a26d6) Thanks [@dennysem](https://github.com/dennysem)! - Add `isMeticulousReplaying`, `stubWithMeticulous` and `recordWithMeticulous` to
  `BackendRecorderHandle` — the same capture as `withMeticulousOperation`, split into the two
  halves the app calls itself.

  Some teams will not put their own code inside our callback. These move the branch into the app
  instead:

  ```ts
  function getUser(id: string) {
    if (handle.isMeticulousReplaying()) {
      return handle.stubWithMeticulous<User>(`user_${id}`);
    }
    const user = crm.getUser(id);
    handle.recordWithMeticulous(`user_${id}`, user);
    return user;
  }
  ```

  Recordings interoperate with `withMeticulousOperation`'s in both directions: the name is the
  whole identity and keys the same way the wrapper's no-key form does. `recordWithMeticulous`
  accepts a promise (its resolved value is recorded, or its rejection as the error) and leaves the
  promise the caller holds untouched, so `stubWithMeticulous` returns a promise to match.

  The branch is unavoidable in this form — the app keeps the invocation, so only the app can stop
  the real call happening — and `isMeticulousReplaying()` is what it should branch on.
  `METICULOUS_BUILD` marks the image, which is the same one in both modes, so branching on it would
  take the stub path while recording and never record anything; `METICULOUS_BACKEND_RECORDER_MODE`
  is the mode the process was asked for, whereas this is true only when the recorder actually
  initialised into replay.

  The wrapper remains the recommendation where handing over the call is acceptable: it has one
  path so it cannot be branched wrongly, and it captures a thrown error, which the split form
  cannot see (a rejected promise it does capture).

  All three fields are optional, so a handle from an older recorder bundle still satisfies the
  type.

- Updated dependencies [[`297a0f5`](https://github.com/alwaysmeticulous/meticulous/commit/297a0f57c2acbb26e48c8f346b463f240212941f), [`b1f6156`](https://github.com/alwaysmeticulous/meticulous/commit/b1f61565c15626c704e6892cab658c4059785297)]:
  - @alwaysmeticulous/api@2.324.0

## 2.323.0

### Patch Changes

- Updated dependencies [[`3abdf06`](https://github.com/alwaysmeticulous/meticulous/commit/3abdf06b85ef1b9d054b54ab500c6462a4556c3c)]:
  - @alwaysmeticulous/api@2.323.0

## 2.321.0

### Patch Changes

- [#11616](https://github.com/alwaysmeticulous/meticulous/pull/11616) [`5bfa22f`](https://github.com/alwaysmeticulous/meticulous/commit/5bfa22f2ffb76e357ef9bed77f30ef29538a3b58) Thanks [@dennysem](https://github.com/dennysem)! - Add `BackendRecorderHandle.withMeticulousPostgres`, the wrapper that records and replays
  postgres.js (the `postgres` npm package) queries.

  Apply it to your `sql` instance where you construct it:

  ```ts
  const handle = await initBackendRecorder(config);
  const sql =
    handle?.withMeticulousPostgres?.(postgres(connectionString)) ??
    postgres(connectionString);
  ```

  This is required for apps whose bundler inlines `postgres` — a Vite SSR graph (React Router,
  TanStack Start), Next.js / Turbopack and similar — because `postgres` then never passes through
  Node's module loader, so the recorder's require-hook instrumentation can never fire. Apps that
  `require`/`import` it normally are instrumented automatically and need no wrapper.

  Every postgres.js query funnels through one internal method, so the wrapper instruments that
  rather than the client instance: one call also covers read-replica clients and any other client
  in the process. It dispatches at query time, so it is safe to apply at module-load time even
  though replay-mode init is asynchronous, and it is a no-op when the recorder is disabled.

- Updated dependencies [[`3529e08`](https://github.com/alwaysmeticulous/meticulous/commit/3529e081dc13602a463e3d47c64b674316777722)]:
  - @alwaysmeticulous/api@2.321.0

## 2.319.0

### Patch Changes

- [#11519](https://github.com/alwaysmeticulous/meticulous/pull/11519) [`ffd6711`](https://github.com/alwaysmeticulous/meticulous/commit/ffd6711945c015a2e357483cfe19f5cd1ff6af9b) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add the optional `baseSessionWaitMs` to `ReplayAndStoreResultsResult`, reporting how long a replay was blocked waiting for its base session to finish after its own work was done. The orchestrator sums it across a test case's attempts to work out whether base waits pushed out a chunk's wall clock, which is what makes them cost compute. Older bundles simply omit it.

- Updated dependencies [[`46fce61`](https://github.com/alwaysmeticulous/meticulous/commit/46fce6165d356e006bd432c16c194034cce4b7c9), [`4bc27fe`](https://github.com/alwaysmeticulous/meticulous/commit/4bc27fed7e2e3b837cb10738dd9e4df5754e3a2b)]:
  - @alwaysmeticulous/api@2.319.0

## 2.316.0

### Patch Changes

- [#11449](https://github.com/alwaysmeticulous/meticulous/pull/11449) [`777bfaf`](https://github.com/alwaysmeticulous/meticulous/commit/777bfaf0c3c169a367b3bba7244973023a2908f3) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `meticulous crawl` now resolves auth the same way as other commands (explicit `--apiToken` → OAuth login → `METICULOUS_API_TOKEN` → legacy config file), so it honors `meticulous auth set-project` and prompts for a browser login when no credentials are stored, instead of silently recording into whatever project a legacy config-file token points at. Also fixes `--maxNumSessions` closing the browser before the manual-login prompt: the cap is now only enforced once crawling actually starts, and sessions recorded while logging in no longer count towards it.

## 2.315.0

### Minor Changes

- [#11388](https://github.com/alwaysmeticulous/meticulous/pull/11388) [`5931dfd`](https://github.com/alwaysmeticulous/meticulous/commit/5931dfd6fd798e1a45cf5f507005e71e9018396f) Thanks [@claude](https://github.com/apps/claude)! - Add a customer-facing `meticulous crawl` command. It crawls your app from a given start URL in a local headed browser — pausing first so you can manually log in — records the visited pages as sessions, and then creates a test run from them. Auth uses your project API token; the sessions and test run are always scoped to that project.

## 2.312.0

### Patch Changes

- Updated dependencies [[`2b3c422`](https://github.com/alwaysmeticulous/meticulous/commit/2b3c422c47804ec7adfa79b4375c6bda7887c73c)]:
  - @alwaysmeticulous/api@2.312.0

## 2.310.0

### Patch Changes

- Updated dependencies [[`b22d975`](https://github.com/alwaysmeticulous/meticulous/commit/b22d9752538e6efdbfe74a14c002e61764c9fb0e)]:
  - @alwaysmeticulous/api@2.310.0

## 2.307.0

### Minor Changes

- [#10897](https://github.com/alwaysmeticulous/meticulous/pull/10897) [`6944922`](https://github.com/alwaysmeticulous/meticulous/commit/6944922494b099622db8dfbe12f93ce8cf755a9b) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Add `transformStreamingFetchResponseData` and `transformStreamingXhrResponseData` to `RecorderMiddleware`, allowing recorder middleware to redact or drop streaming fetch and streaming XHR response data before it is uploaded.

  If a middleware defines `transformNetworkRequest` or `transformNetworkResponse` but not the corresponding streaming transform, streaming response data is dropped entirely rather than recorded unredacted.

### Patch Changes

- Updated dependencies [[`55d7f95`](https://github.com/alwaysmeticulous/meticulous/commit/55d7f95265d434d2d01eae40589e7307f9110492), [`6944922`](https://github.com/alwaysmeticulous/meticulous/commit/6944922494b099622db8dfbe12f93ce8cf755a9b)]:
  - @alwaysmeticulous/api@2.307.0

## 2.306.0

### Patch Changes

- Updated dependencies [[`7c90bbd`](https://github.com/alwaysmeticulous/meticulous/commit/7c90bbddf757fae6a4d3d0c514b4ef79214cb4dd)]:
  - @alwaysmeticulous/api@2.306.0

## 2.305.0

### Patch Changes

- [#10707](https://github.com/alwaysmeticulous/meticulous/pull/10707) [`f52aa9e`](https://github.com/alwaysmeticulous/meticulous/commit/f52aa9e6ff8d3f523a177f47f69e2039b268190b) Thanks [@dennysem](https://github.com/dennysem)! - Re-export the `MeticulousPrismaExtension` and `MeticulousIORedisWrapper` types
  from the package root. They were declared in the backend-recorder module but not
  surfaced by the barrel, so consumers could not import them from
  `@alwaysmeticulous/sdk-bundles-api`.

## 2.303.1

### Patch Changes

- [#10597](https://github.com/alwaysmeticulous/meticulous/pull/10597) [`849c5bc`](https://github.com/alwaysmeticulous/meticulous/commit/849c5bc94d20ee80bf96d4f411c670212ad58982) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Agent workspace setup now redacts more sensitive values

## 2.303.0

### Patch Changes

- [#10512](https://github.com/alwaysmeticulous/meticulous/pull/10512) [`76d9a10`](https://github.com/alwaysmeticulous/meticulous/commit/76d9a10b51cb553b3cb438893c2f5b2aaf7877bf) Thanks [@dennysem](https://github.com/dennysem)! - Surface the backend recorder's ioredis capture on `BackendRecorderHandle` as
  `withMeticulousIORedis`, so apps that load the recorder through the launcher
  bundle can record their Redis client. It is a wrapper applied where the client is
  constructed: `const redis = handle.withMeticulousIORedis(new Redis(url))`.

  This is required to capture ioredis in apps bundled by Next.js / Turbopack, where
  the recorder's require-hook instrumentation can never reach the bundled `ioredis`
  and patch `Redis.prototype.sendCommand` — the only seam is the app's own code
  wrapping the client. Unlike Prisma there is no native ioredis extension API, so
  the wrapper replaces `sendCommand` on the client instance (covering both `Redis`
  and `Cluster`); it dispatches at command time, so it is safe to apply at
  module-load time. The field is optional so older recorder bundles still satisfy
  the type.

## 2.302.0

### Patch Changes

- [#10482](https://github.com/alwaysmeticulous/meticulous/pull/10482) [`9a9c564`](https://github.com/alwaysmeticulous/meticulous/commit/9a9c564a7cf88da3872eb303981409eb178ef44b) Thanks [@dennysem](https://github.com/dennysem)! - Surface the backend recorder's Prisma capture on `BackendRecorderHandle` as
  `meticulousPrismaExtension`, so apps that load the recorder through the launcher
  bundle can record their Prisma client. It is the Prisma Client extension object,
  applied idiomatically with `client.$extends(handle.meticulousPrismaExtension)`.

  This is required to capture Prisma in apps bundled by Next.js / Turbopack, where
  the recorder's require-hook instrumentation can never reach the bundled Prisma
  client and `pg` driver — the only seam is the app's own code applying the
  extension. Apply it first/outermost (before read-replicas and field encryption);
  applied innermost, read-replicas routes reads to an unwrapped replica client and
  those reads are never captured. The field is optional so older recorder bundles
  still satisfy the type.

## 2.301.0

### Patch Changes

- [#10487](https://github.com/alwaysmeticulous/meticulous/pull/10487) [`e4715f7`](https://github.com/alwaysmeticulous/meticulous/commit/e4715f72807ffa9e7c6c6e55b922f7b0192bfac2) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Introduce replay killing errors option

- Updated dependencies [[`230db8c`](https://github.com/alwaysmeticulous/meticulous/commit/230db8ce6628ac7728497fe4f10d2e3d25387b5f)]:
  - @alwaysmeticulous/api@2.301.0

## 2.300.0

### Patch Changes

- Updated dependencies [[`df7aad6`](https://github.com/alwaysmeticulous/meticulous/commit/df7aad61870c8d6a1a64daa62f444256c78b7740), [`48a8d66`](https://github.com/alwaysmeticulous/meticulous/commit/48a8d66d22964c2d5ec40f1899a2587458399b5d)]:
  - @alwaysmeticulous/api@2.300.0

## 2.297.0

### Patch Changes

- Updated dependencies [[`9f22143`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/9f2214326c94005c9be6a058eacf52226b81fb55)]:
  - @alwaysmeticulous/api@2.297.0

## 2.295.0

### Minor Changes

- [#1224](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1224) [`85cde31`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/85cde31621286698f37e29a94d089557daf3ce93) Thanks [@phreppo](https://github.com/phreppo)! - Expose native setTimeout, setInterval, clearTimeout, and clearInterval on replay.native API

### Patch Changes

- Updated dependencies [[`2a9e978`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/2a9e9785875d48311e0bcbb03167a1fddbe44be0)]:
  - @alwaysmeticulous/api@2.295.0

## 2.294.0

### Minor Changes

- [#1216](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1216) [`b0cc565`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/b0cc56553437bfe3ae2ba52c1187af61906b2548) Thanks [@narobertson42](https://github.com/narobertson42)! - Add `maxPayloadSize` option to cap the size of individual session payload uploads

### Patch Changes

- Updated dependencies [[`b1e7f49`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/b1e7f498c93575b339e90c1d41e0f144f73daffb)]:
  - @alwaysmeticulous/api@2.294.0

## 2.293.0

### Minor Changes

- [#1219](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1219) [`762b5c7`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/762b5c7aa30b9f031164b5fb1594d79d313a5ce4) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - feat(cli): add agent JS coverage commands and resolve test runs by commit

### Patch Changes

- Updated dependencies [[`762b5c7`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/762b5c7aa30b9f031164b5fb1594d79d313a5ce4)]:
  - @alwaysmeticulous/api@2.293.0

## 2.292.1

### Patch Changes

- Updated dependencies [[`a5d44cc`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/a5d44cc0339c1609ab9c3b529a57d1bddce3d74f)]:
  - @alwaysmeticulous/api@2.292.1

## 2.292.0

### Minor Changes

- [#1205](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1205) [`c99a4bb`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/c99a4bb037128e0ed93622045438ebd7cd5fdfa5) Thanks [@narobertson42](https://github.com/narobertson42)! - Add `SessionStartUrlTransform` type and `sessionStartUrlTransform` field to `AppUrlConfig`

### Patch Changes

- Updated dependencies [[`654879d`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/654879d3b68ccd9a63d65ce5e16c100279dbd6ec)]:
  - @alwaysmeticulous/api@2.292.0

## 2.291.2

### Patch Changes

- [#1207](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1207) [`5dcad4e`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/5dcad4ee98e0ba43943f709f8d9205fb934f8a5b) Thanks [@phreppo](https://github.com/phreppo)! - Add the `window.Meticulous.replay.recordCustomSnapshot(...)` custom-snapshot API to the public replay window API, alongside `addOnBeforeScreenshotListener` and `addOnReplayCompletionListener`. This lets customers inject JavaScript into their application to instruct the Meticulous replay engine to snapshot arbitrary JSON-serializable data (e.g. an accessibility report or performance metrics) at replay time. Snapshots are auto-tagged with the stage during the session (the next screenshot taken) and persisted alongside the replay, so a custom check can later compare the base and head snapshots of a given type across a test run. Adds the optional `versionNumber` field to `Snapshot` so checks can detect when a snapshot's recorded format changed between base and head.

- Updated dependencies [[`5dcad4e`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/5dcad4ee98e0ba43943f709f8d9205fb934f8a5b)]:
  - @alwaysmeticulous/api@2.291.2

## 2.290.2

### Patch Changes

- Updated dependencies [[`d34feed`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/d34feed457cb7200f0deb98c64f239f144b9119f)]:
  - @alwaysmeticulous/api@2.290.2

## 2.290.0

### Patch Changes

- Updated dependencies [[`a1b7cbe`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/a1b7cbe49fae94621b9a2c9542c8d30cfbc06919)]:
  - @alwaysmeticulous/api@2.290.0

## 2.289.1

### Patch Changes

- Updated dependencies [[`c22df85`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/c22df8563fd645f56149c1fae68a3e53e17f7fef)]:
  - @alwaysmeticulous/api@2.289.1

## 2.288.2

### Patch Changes

- Updated dependencies [[`f4d81ea`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/f4d81eaca1ad45e0d9366d9021492cb1e5c2b323)]:
  - @alwaysmeticulous/api@2.288.2

## 2.288.0

### Patch Changes

- Updated dependencies [[`87dde72`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/87dde72040ec16638df12d3914c58a48f2d5a39b)]:
  - @alwaysmeticulous/api@2.288.0

## 2.287.0

### Minor Changes

- [#1172](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1172) [`64c6ddf`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/64c6ddf344dad3faff6841e1582f10f5f8a9fe50) Thanks [@phreppo](https://github.com/phreppo)! - Expose the Chrome/Chromium version on `window.Meticulous.replay.browser.version` so that performance metrics reported via the Performance API can be tagged with the browser build that produced them.

## 2.286.0

### Patch Changes

- Updated dependencies [[`66b4e0b`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/66b4e0b1699cc34b2387369e73939340599c5963)]:
  - @alwaysmeticulous/api@2.286.0

## 2.285.2

### Patch Changes

- Updated dependencies [[`7d62b67`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/7d62b6701defc5eefbd6cf82c55336a930047d71)]:
  - @alwaysmeticulous/api@2.285.2

## 2.285.1

### Patch Changes

- Updated dependencies [[`9b320d5`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/9b320d5f8702ceb25fa1a4a2c4858b713d1e7efe)]:
  - @alwaysmeticulous/api@2.285.1

## 2.285.0

### Patch Changes

- Updated dependencies [[`9054b12`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/9054b12895986720514eb19db4445165ce627d03)]:
  - @alwaysmeticulous/api@2.285.0

## 2.283.1

### Patch Changes

- [#1149](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1149) [`15ec7cc`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/15ec7cc7012bd641a80a140773c76f69c030daf0) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Patched a potential security vulnerability

- Updated dependencies [[`15ec7cc`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/15ec7cc7012bd641a80a140773c76f69c030daf0)]:
  - @alwaysmeticulous/api@2.283.1
