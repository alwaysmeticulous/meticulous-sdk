# @alwaysmeticulous/recorder-loader

## 3.18.0

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@3.18.0

## 3.17.0

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@3.17.0

## 3.16.0

### Patch Changes

- Updated dependencies [[`92dd167`](https://github.com/alwaysmeticulous/meticulous/commit/92dd1679b7b6cfb35a358de0855ade71e5f534af), [`caa2832`](https://github.com/alwaysmeticulous/meticulous/commit/caa28321f68d08433845886889019ef160a14eba)]:
  - @alwaysmeticulous/sdk-bundles-api@3.16.0

## 3.13.0

### Patch Changes

- [#19171](https://github.com/alwaysmeticulous/meticulous/pull/19171) [`bcfd902`](https://github.com/alwaysmeticulous/meticulous/commit/bcfd90287d12b90823da8f6d79477dbffb4dee7d) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Tag recorded sessions with the commit of the app build. The recorder plugin gains a `commitHash` option (falling back to the `METICULOUS_APP_COMMIT_HASH` build environment variable), emitted as `data-commit-hash` on the injected script. The recorder loader documents its existing `commitHash` option.

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@3.13.0

## 3.12.0

### Patch Changes

- Updated dependencies [[`050f585`](https://github.com/alwaysmeticulous/meticulous/commit/050f585a1c21556ddc719cc1d56fd9f4f91b7ca3)]:
  - @alwaysmeticulous/sdk-bundles-api@3.12.0

## 3.11.0

### Patch Changes

- [#17515](https://github.com/alwaysmeticulous/meticulous/pull/17515) [`0834ed9`](https://github.com/alwaysmeticulous/meticulous/commit/0834ed9ce69bc25a1d43d64809b6992e28d336bf) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `tryLoadAndStartRecorder` (and the deprecated `loadAndStartRecorder`) no longer loads the recorder when the recording token is empty or missing. Sessions recorded without a token can't be associated with a project, so they were uploaded but never showed up. It now logs a warning and resolves with a no-op `stopRecording`, as it already does when loading takes longer than `maxMsToBlockFor`. If the early network recorder was installed (`tryInstallMeticulousIntercepts`), it is stopped too, dropping the network data it had buffered in memory. An empty `recordingToken` no longer hides a non-empty (deprecated) `projectId`.

- Updated dependencies [[`fd06dd3`](https://github.com/alwaysmeticulous/meticulous/commit/fd06dd344b159f15de673548cad4487a3cfd008a)]:
  - @alwaysmeticulous/sdk-bundles-api@3.11.0

## 3.10.0

### Patch Changes

- Updated dependencies [[`ac815bf`](https://github.com/alwaysmeticulous/meticulous/commit/ac815bf38cd915be5399bd358559ca4b64328c1a)]:
  - @alwaysmeticulous/sdk-bundles-api@3.10.0

## 3.9.0

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@3.9.0

## 3.6.0

### Patch Changes

- Updated dependencies [[`6ea9951`](https://github.com/alwaysmeticulous/meticulous/commit/6ea9951a885052fb707e28fd6e373bf47d06638b)]:
  - @alwaysmeticulous/sdk-bundles-api@3.6.0

## 3.5.0

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@3.5.0

## 3.4.1

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@3.4.1

## 3.3.0

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@3.3.0

## 3.1.0

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@3.1.0

## 3.0.0

### Patch Changes

- Updated dependencies [[`20e99dd`](https://github.com/alwaysmeticulous/meticulous/commit/20e99dd0be44d777b6fd3325f8fca4155dd64d61)]:
  - @alwaysmeticulous/sdk-bundles-api@3.0.0

## 2.350.0

### Minor Changes

- [#15434](https://github.com/alwaysmeticulous/meticulous/pull/15434) [`03910b5`](https://github.com/alwaysmeticulous/meticulous/commit/03910b5127ebae6c84667c9c83e8a3d544d68dd5) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Add `window.Meticulous.isRunningInAgentSwarm`. Agent swarm browsers now set
  `isRunningAsTest` to true, so apps behave there as they do in a replay, and set
  `isRunningInAgentSwarm` to tell the two apart. In Agent swarm,
  `window.Meticulous.replay` exposes no-op controls (`pause`, `resume`,
  `recordCustomSnapshot`, ...) and no replay-only data. `tryLoadAndStartRecorder`
  still records when `isRunningInAgentSwarm` is true.

### Patch Changes

- Updated dependencies [[`03910b5`](https://github.com/alwaysmeticulous/meticulous/commit/03910b5127ebae6c84667c9c83e8a3d544d68dd5), [`2014178`](https://github.com/alwaysmeticulous/meticulous/commit/201417871a2a3434d1b4a55114ed4fd3229e3cff)]:
  - @alwaysmeticulous/sdk-bundles-api@2.350.0

## 2.349.0

### Patch Changes

- Updated dependencies [[`3d41f55`](https://github.com/alwaysmeticulous/meticulous/commit/3d41f55c4b6ee30022d1eec85b85ca47ee7ffd56), [`de111ea`](https://github.com/alwaysmeticulous/meticulous/commit/de111ea13ecd5a5f91b6de39fa0e6c9068cdc971)]:
  - @alwaysmeticulous/sdk-bundles-api@2.349.0

## 2.348.0

### Patch Changes

- Updated dependencies [[`f035485`](https://github.com/alwaysmeticulous/meticulous/commit/f035485d363f2e5d2ad7e4efb6e2513b82121d60)]:
  - @alwaysmeticulous/sdk-bundles-api@2.348.0

## 2.347.0

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@2.347.0

## 2.346.0

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@2.346.0

## 2.345.0

### Patch Changes

- Updated dependencies [[`9375046`](https://github.com/alwaysmeticulous/meticulous/commit/93750464fa3bb5c4bfe88c65d6fb5993aad681b7)]:
  - @alwaysmeticulous/sdk-bundles-api@2.345.0

## 2.344.0

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@2.344.0

## 2.343.0

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@2.343.0

## 2.341.0

### Patch Changes

- Updated dependencies [[`ca6a026`](https://github.com/alwaysmeticulous/meticulous/commit/ca6a026588591018ce2a7003f706e39e444f9b48), [`cd6d2fe`](https://github.com/alwaysmeticulous/meticulous/commit/cd6d2fed872a47b3687b52edbe245ce82bd708e4)]:
  - @alwaysmeticulous/sdk-bundles-api@2.341.0

## 2.339.0

### Patch Changes

- Updated dependencies [[`b2366ba`](https://github.com/alwaysmeticulous/meticulous/commit/b2366baa5b4aa8216b2aad5f9c5ed2e26e985e3f)]:
  - @alwaysmeticulous/sdk-bundles-api@2.339.0

## 2.338.0

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@2.338.0

## 2.337.0

### Patch Changes

- Updated dependencies [[`95e5fef`](https://github.com/alwaysmeticulous/meticulous/commit/95e5fefb57cb3e3a4aa7ae335c0b7aa4eea4b7a6), [`7060e76`](https://github.com/alwaysmeticulous/meticulous/commit/7060e76260446b9820718495e196908a4bbc0672), [`d1680e8`](https://github.com/alwaysmeticulous/meticulous/commit/d1680e82c12012605250bd8ba6a7e171200f490f)]:
  - @alwaysmeticulous/sdk-bundles-api@2.337.0

## 2.336.0

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@2.336.0

## 2.334.0

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@2.334.0

## 2.333.1

### Patch Changes

- [#12849](https://github.com/alwaysmeticulous/meticulous/pull/12849) [`a275471`](https://github.com/alwaysmeticulous/meticulous/commit/a275471c200f7bc0c63a1002d65cdfdf7681b3df) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - No-op patch release of every public package.

- Updated dependencies [[`a275471`](https://github.com/alwaysmeticulous/meticulous/commit/a275471c200f7bc0c63a1002d65cdfdf7681b3df)]:
  - @alwaysmeticulous/sdk-bundles-api@2.333.1

## 2.332.0

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@2.332.0

## 2.331.0

### Patch Changes

- Updated dependencies [[`223c5c3`](https://github.com/alwaysmeticulous/meticulous/commit/223c5c3c8e4450102471f9c5f48dc8dab14cbc32)]:
  - @alwaysmeticulous/sdk-bundles-api@2.331.0

## 2.330.0

### Patch Changes

- Updated dependencies [[`d2368cd`](https://github.com/alwaysmeticulous/meticulous/commit/d2368cdadc9aab6f7d01665b9a8926628c74855e), [`95dbfa2`](https://github.com/alwaysmeticulous/meticulous/commit/95dbfa2abc883e5527dc1167d0a284b3bd1ae8dd)]:
  - @alwaysmeticulous/sdk-bundles-api@2.330.0

## 2.329.0

### Patch Changes

- Updated dependencies [[`454042f`](https://github.com/alwaysmeticulous/meticulous/commit/454042f1d259df6a64602056fb898599a7940253)]:
  - @alwaysmeticulous/sdk-bundles-api@2.329.0

## 2.327.0

### Patch Changes

- Updated dependencies [[`bdd342f`](https://github.com/alwaysmeticulous/meticulous/commit/bdd342f6056dac385a1d994d951adcb27c2bef99)]:
  - @alwaysmeticulous/sdk-bundles-api@2.327.0

## 2.326.1

### Patch Changes

- Updated dependencies [[`9abb35f`](https://github.com/alwaysmeticulous/meticulous/commit/9abb35f8c7797fe9549c9642c6569c95b1bc053d)]:
  - @alwaysmeticulous/sdk-bundles-api@2.326.1

## 2.326.0

### Patch Changes

- Updated dependencies [[`52df6fa`](https://github.com/alwaysmeticulous/meticulous/commit/52df6fa26dda3cc9e52726a4a41eaf51935f2ed9), [`db593ac`](https://github.com/alwaysmeticulous/meticulous/commit/db593ac7b7f359d6440cc3a9cd33ff48c7555155), [`e64edef`](https://github.com/alwaysmeticulous/meticulous/commit/e64edef217b5f6738728fc5119e710a21e354958)]:
  - @alwaysmeticulous/sdk-bundles-api@2.326.0

## 2.325.0

### Patch Changes

- Updated dependencies [[`3837dd1`](https://github.com/alwaysmeticulous/meticulous/commit/3837dd1645cbf2c47c6fcc0cf11d907204ca9b72)]:
  - @alwaysmeticulous/sdk-bundles-api@2.325.0

## 2.324.0

### Patch Changes

- Updated dependencies [[`e9d9a7a`](https://github.com/alwaysmeticulous/meticulous/commit/e9d9a7a74abac6468e18ec347684f421ddfcab12), [`38e5c1a`](https://github.com/alwaysmeticulous/meticulous/commit/38e5c1a36ee1c47d0adad1c92a5f7c2dd08a26d6), [`3d94e23`](https://github.com/alwaysmeticulous/meticulous/commit/3d94e23e750a448db9e3270db62737e8f4af9a3e), [`38e5c1a`](https://github.com/alwaysmeticulous/meticulous/commit/38e5c1a36ee1c47d0adad1c92a5f7c2dd08a26d6)]:
  - @alwaysmeticulous/sdk-bundles-api@2.324.0

## 2.323.0

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@2.323.0

## 2.321.0

### Patch Changes

- Updated dependencies [[`5bfa22f`](https://github.com/alwaysmeticulous/meticulous/commit/5bfa22f2ffb76e357ef9bed77f30ef29538a3b58)]:
  - @alwaysmeticulous/sdk-bundles-api@2.321.0

## 2.319.0

### Patch Changes

- Updated dependencies [[`ffd6711`](https://github.com/alwaysmeticulous/meticulous/commit/ffd6711945c015a2e357483cfe19f5cd1ff6af9b)]:
  - @alwaysmeticulous/sdk-bundles-api@2.319.0

## 2.316.0

### Patch Changes

- Updated dependencies [[`777bfaf`](https://github.com/alwaysmeticulous/meticulous/commit/777bfaf0c3c169a367b3bba7244973023a2908f3)]:
  - @alwaysmeticulous/sdk-bundles-api@2.316.0

## 2.315.0

### Patch Changes

- Updated dependencies [[`5931dfd`](https://github.com/alwaysmeticulous/meticulous/commit/5931dfd6fd798e1a45cf5f507005e71e9018396f)]:
  - @alwaysmeticulous/sdk-bundles-api@2.315.0

## 2.312.0

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@2.312.0

## 2.310.0

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@2.310.0

## 2.307.0

### Patch Changes

- Updated dependencies [[`6944922`](https://github.com/alwaysmeticulous/meticulous/commit/6944922494b099622db8dfbe12f93ce8cf755a9b)]:
  - @alwaysmeticulous/sdk-bundles-api@2.307.0

## 2.306.0

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@2.306.0

## 2.305.0

### Patch Changes

- Updated dependencies [[`f52aa9e`](https://github.com/alwaysmeticulous/meticulous/commit/f52aa9e6ff8d3f523a177f47f69e2039b268190b)]:
  - @alwaysmeticulous/sdk-bundles-api@2.305.0

## 2.303.1

### Patch Changes

- Updated dependencies [[`849c5bc`](https://github.com/alwaysmeticulous/meticulous/commit/849c5bc94d20ee80bf96d4f411c670212ad58982)]:
  - @alwaysmeticulous/sdk-bundles-api@2.303.1

## 2.303.0

### Patch Changes

- Updated dependencies [[`76d9a10`](https://github.com/alwaysmeticulous/meticulous/commit/76d9a10b51cb553b3cb438893c2f5b2aaf7877bf)]:
  - @alwaysmeticulous/sdk-bundles-api@2.303.0

## 2.302.0

### Patch Changes

- Updated dependencies [[`9a9c564`](https://github.com/alwaysmeticulous/meticulous/commit/9a9c564a7cf88da3872eb303981409eb178ef44b)]:
  - @alwaysmeticulous/sdk-bundles-api@2.302.0

## 2.301.0

### Patch Changes

- Updated dependencies [[`e4715f7`](https://github.com/alwaysmeticulous/meticulous/commit/e4715f72807ffa9e7c6c6e55b922f7b0192bfac2)]:
  - @alwaysmeticulous/sdk-bundles-api@2.301.0

## 2.300.0

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@2.300.0

## 2.297.0

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@2.297.0

## 2.295.0

### Patch Changes

- Updated dependencies [[`85cde31`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/85cde31621286698f37e29a94d089557daf3ce93)]:
  - @alwaysmeticulous/sdk-bundles-api@2.295.0

## 2.294.0

### Minor Changes

- [#1216](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1216) [`b0cc565`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/b0cc56553437bfe3ae2ba52c1187af61906b2548) Thanks [@narobertson42](https://github.com/narobertson42)! - Add `maxPayloadSize` option to cap the size of individual session payload uploads

### Patch Changes

- Updated dependencies [[`b0cc565`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/b0cc56553437bfe3ae2ba52c1187af61906b2548)]:
  - @alwaysmeticulous/sdk-bundles-api@2.294.0

## 2.293.0

### Minor Changes

- [#1219](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1219) [`762b5c7`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/762b5c7aa30b9f031164b5fb1594d79d313a5ce4) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - feat(cli): add agent JS coverage commands and resolve test runs by commit

### Patch Changes

- Updated dependencies [[`762b5c7`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/762b5c7aa30b9f031164b5fb1594d79d313a5ce4)]:
  - @alwaysmeticulous/sdk-bundles-api@2.293.0

## 2.292.1

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@2.292.1

## 2.292.0

### Patch Changes

- Updated dependencies [[`c99a4bb`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/c99a4bb037128e0ed93622045438ebd7cd5fdfa5)]:
  - @alwaysmeticulous/sdk-bundles-api@2.292.0

## 2.291.2

### Patch Changes

- Updated dependencies [[`5dcad4e`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/5dcad4ee98e0ba43943f709f8d9205fb934f8a5b)]:
  - @alwaysmeticulous/sdk-bundles-api@2.291.2

## 2.290.2

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@2.290.2

## 2.290.0

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@2.290.0

## 2.289.1

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@2.289.1

## 2.288.2

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@2.288.2

## 2.288.0

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@2.288.0

## 2.287.0

### Patch Changes

- Updated dependencies [[`64c6ddf`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/64c6ddf344dad3faff6841e1582f10f5f8a9fe50)]:
  - @alwaysmeticulous/sdk-bundles-api@2.287.0

## 2.286.0

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@2.286.0

## 2.285.2

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@2.285.2

## 2.285.1

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@2.285.1

## 2.285.0

### Patch Changes

- Updated dependencies []:
  - @alwaysmeticulous/sdk-bundles-api@2.285.0

## 2.283.1

### Patch Changes

- [#1149](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1149) [`15ec7cc`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/15ec7cc7012bd641a80a140773c76f69c030daf0) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Patched a potential security vulnerability

- Updated dependencies [[`15ec7cc`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/15ec7cc7012bd641a80a140773c76f69c030daf0)]:
  - @alwaysmeticulous/sdk-bundles-api@2.283.1
