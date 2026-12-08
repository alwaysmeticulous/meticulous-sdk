# @alwaysmeticulous/downloading-helpers

## 3.18.0

### Patch Changes

- Updated dependencies [[`bb95098`](https://github.com/alwaysmeticulous/meticulous/commit/bb950989395be4c7db88e9235b51be3e63af546d), [`57344a0`](https://github.com/alwaysmeticulous/meticulous/commit/57344a08ea70d86dc90c0f9a5df432382a5bcfe6), [`e2d7232`](https://github.com/alwaysmeticulous/meticulous/commit/e2d7232b9562f363d7337d349daf54c7f2db27cd), [`b4ba136`](https://github.com/alwaysmeticulous/meticulous/commit/b4ba1363b07231188be36c8197705dd948e275c2), [`13df24c`](https://github.com/alwaysmeticulous/meticulous/commit/13df24cb67873dd91f65de48bff118761c5ee06e), [`c143673`](https://github.com/alwaysmeticulous/meticulous/commit/c1436730f432de54e61b3b2087505565fc5190e2), [`b4ba136`](https://github.com/alwaysmeticulous/meticulous/commit/b4ba1363b07231188be36c8197705dd948e275c2)]:
  - @alwaysmeticulous/client@3.18.0
  - @alwaysmeticulous/api@3.18.0
  - @alwaysmeticulous/common@3.18.0

## 3.17.0

### Minor Changes

- [#20217](https://github.com/alwaysmeticulous/meticulous/pull/20217) [`06c1561`](https://github.com/alwaysmeticulous/meticulous/commit/06c15611e03fbff67705fc1fe39b69f553635c7e) Thanks [@phreppo](https://github.com/phreppo)! - Add `unzipNamedEntry`, which reads one named entry out of an in-memory zip archive that bundles several files.

### Patch Changes

- [#20437](https://github.com/alwaysmeticulous/meticulous/pull/20437) [`02d41c1`](https://github.com/alwaysmeticulous/meticulous/commit/02d41c1da022c14ca105160c806263577c91b8d4) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Document that `downloadAndUnzipJson`'s `parseJson` option may be async, and await its result explicitly.

- [#20592](https://github.com/alwaysmeticulous/meticulous/pull/20592) [`62ebdfb`](https://github.com/alwaysmeticulous/meticulous/commit/62ebdfbd4c0b09b5c8e73c751931de4715da418c) Thanks [@narobertson42](https://github.com/narobertson42)! - The published packages no longer include compiled tests, and the CLI no longer ships its source maps, which shrinks the CLI download by about a third.

- Updated dependencies [[`3132a40`](https://github.com/alwaysmeticulous/meticulous/commit/3132a4001527a5e1532ec55796bac74b2e91261d), [`439430c`](https://github.com/alwaysmeticulous/meticulous/commit/439430cba36cdd176726ce12af73c04065148312), [`cf377f3`](https://github.com/alwaysmeticulous/meticulous/commit/cf377f321e6450899784fbe443d233b547bd963c), [`9b6568d`](https://github.com/alwaysmeticulous/meticulous/commit/9b6568d3feea5e74bba372410665eb7c3356a65c), [`d397920`](https://github.com/alwaysmeticulous/meticulous/commit/d39792068a6920317746a4797ab5a6fa87479f3d), [`ca7628f`](https://github.com/alwaysmeticulous/meticulous/commit/ca7628f4da38c6f891551482ea1a226dc509d040), [`acb8e32`](https://github.com/alwaysmeticulous/meticulous/commit/acb8e3266c49f4a69fcc894c786568d80a4d8444), [`f521db9`](https://github.com/alwaysmeticulous/meticulous/commit/f521db925c822618b057dd90ca46f886bf6a02dc), [`b94f9bc`](https://github.com/alwaysmeticulous/meticulous/commit/b94f9bc8cd37422db7e4ca9e412b04cd98b82c44), [`ed57bf1`](https://github.com/alwaysmeticulous/meticulous/commit/ed57bf1f8d9073e1498615d57a9dfdf08062dca7), [`6bb9766`](https://github.com/alwaysmeticulous/meticulous/commit/6bb97667179ed0140a856d42c1577bbf173665d4), [`36ebb8a`](https://github.com/alwaysmeticulous/meticulous/commit/36ebb8a38416f6d0708eb03e6f094ae82bf82109), [`62ebdfb`](https://github.com/alwaysmeticulous/meticulous/commit/62ebdfbd4c0b09b5c8e73c751931de4715da418c), [`138b98c`](https://github.com/alwaysmeticulous/meticulous/commit/138b98cc68746fb715ff39167b94728c40ef63b6)]:
  - @alwaysmeticulous/api@3.17.0
  - @alwaysmeticulous/client@3.17.0
  - @alwaysmeticulous/common@3.17.0

## 3.16.0

### Minor Changes

- [#20134](https://github.com/alwaysmeticulous/meticulous/pull/20134) [`d53d432`](https://github.com/alwaysmeticulous/meticulous/commit/d53d4323e041ce295f39ae155d22e3f203839e7e) Thanks [@narobertson42](https://github.com/narobertson42)! - Add the `tar.zst` deployment archive type and teach the archive readers to decompress it. Nothing uploads `tar.zst` yet.

### Patch Changes

- Updated dependencies [[`83a6095`](https://github.com/alwaysmeticulous/meticulous/commit/83a60955f076ee766901a221c47a230f2a87aa5d), [`3a948ee`](https://github.com/alwaysmeticulous/meticulous/commit/3a948eee2284b2a3c458a47e38480791abce218e), [`ade2be9`](https://github.com/alwaysmeticulous/meticulous/commit/ade2be9591a4c9ef79e0a45c60c7f0a397ac649a), [`5e66920`](https://github.com/alwaysmeticulous/meticulous/commit/5e66920a34c2ba6999b24b02182048b727143fac), [`6d14662`](https://github.com/alwaysmeticulous/meticulous/commit/6d146623f4fd070ed914b52f1f746a9abf63458e), [`4308a6c`](https://github.com/alwaysmeticulous/meticulous/commit/4308a6c0b4ccc85bbdd868272e7cd2649fb8b800), [`c560b8d`](https://github.com/alwaysmeticulous/meticulous/commit/c560b8d7813b9f6ece919203c2788d6b5cdb250f), [`fb8cdd8`](https://github.com/alwaysmeticulous/meticulous/commit/fb8cdd8e73458ef3e8425fe51834401d7244fb5a), [`fb8cdd8`](https://github.com/alwaysmeticulous/meticulous/commit/fb8cdd8e73458ef3e8425fe51834401d7244fb5a), [`d53d432`](https://github.com/alwaysmeticulous/meticulous/commit/d53d4323e041ce295f39ae155d22e3f203839e7e), [`7c892ee`](https://github.com/alwaysmeticulous/meticulous/commit/7c892ee19bb9a0eaea997afcf15a4230f7b93e48)]:
  - @alwaysmeticulous/api@3.16.0
  - @alwaysmeticulous/common@3.16.0
  - @alwaysmeticulous/client@3.16.0

## 3.15.0

### Patch Changes

- Updated dependencies [[`c99a795`](https://github.com/alwaysmeticulous/meticulous/commit/c99a79590787f29df47c4b292d45bdced5e35b09), [`b63f75b`](https://github.com/alwaysmeticulous/meticulous/commit/b63f75b235f9bd10467104451b438989c14c8702), [`3e3197d`](https://github.com/alwaysmeticulous/meticulous/commit/3e3197dc71dca28f2cfa179b76b6be6c47708cd6)]:
  - @alwaysmeticulous/client@3.15.0

## 3.14.1

### Patch Changes

- Updated dependencies [[`ebbc88f`](https://github.com/alwaysmeticulous/meticulous/commit/ebbc88f9fa172219229c4173758fe6b8e9853bb8)]:
  - @alwaysmeticulous/client@3.14.1

## 3.14.0

### Patch Changes

- Updated dependencies [[`2000f09`](https://github.com/alwaysmeticulous/meticulous/commit/2000f09673b96d6089a4c2a58ee0844c1811d4a0), [`3faeb3e`](https://github.com/alwaysmeticulous/meticulous/commit/3faeb3e0e625e0dd3d2f7b593be914a330ff99c3), [`b7cb1c8`](https://github.com/alwaysmeticulous/meticulous/commit/b7cb1c8b7a3f84288effdeef3c1b2d9039234fe9), [`2f2d6d3`](https://github.com/alwaysmeticulous/meticulous/commit/2f2d6d3182d05559035f710be5ab0b7ac50ffe12), [`d982743`](https://github.com/alwaysmeticulous/meticulous/commit/d982743b2eb5204595d48824688ad438fc65b67b), [`2193dd3`](https://github.com/alwaysmeticulous/meticulous/commit/2193dd38c315ff5b123e587fc840b8ad07d71b54), [`7e2348c`](https://github.com/alwaysmeticulous/meticulous/commit/7e2348c8cda17b546bd6a226570d3f47efe50585), [`3e9c3a6`](https://github.com/alwaysmeticulous/meticulous/commit/3e9c3a66eb9daffda8014d6afbf52aa293120470), [`0ad569b`](https://github.com/alwaysmeticulous/meticulous/commit/0ad569b7ca9e10c9cad9998a248126ed3d842790)]:
  - @alwaysmeticulous/client@3.14.0

## 3.13.0

### Patch Changes

- Updated dependencies [[`5fe16d8`](https://github.com/alwaysmeticulous/meticulous/commit/5fe16d8b03d5f913b80ba9bbe3644bc2d6675cbe), [`bd87e4b`](https://github.com/alwaysmeticulous/meticulous/commit/bd87e4bfe6cd39cac051a94bb1505edb8309ba7d), [`aa45985`](https://github.com/alwaysmeticulous/meticulous/commit/aa459857c0dcc6598905dab18b471da43efe8557), [`621995e`](https://github.com/alwaysmeticulous/meticulous/commit/621995e8164a906309854992cbd156c454c13878), [`1df4b48`](https://github.com/alwaysmeticulous/meticulous/commit/1df4b488adb4ec7208a9687f66764541879fe1b4), [`de2cc89`](https://github.com/alwaysmeticulous/meticulous/commit/de2cc895954a433bbed46f54836bb70832370a24)]:
  - @alwaysmeticulous/client@3.13.0
  - @alwaysmeticulous/api@3.13.0
  - @alwaysmeticulous/common@3.12.0

## 3.12.0

### Patch Changes

- [#18634](https://github.com/alwaysmeticulous/meticulous/pull/18634) [`606e3c3`](https://github.com/alwaysmeticulous/meticulous/commit/606e3c322d48d7b5c4396ad3b9afd2b2038ae8f9) Thanks [@adrikoz](https://github.com/adrikoz)! - Download the replay's `mappedBackendCoverage` artifact (mapped server-side coverage stored on the replay by the test-run post-process) in the post-processing download scopes, so test runs inheriting replays keep their backend coverage.

- [#17615](https://github.com/alwaysmeticulous/meticulous/pull/17615) [`bb1eaff`](https://github.com/alwaysmeticulous/meticulous/commit/bb1eaff3c880390f89d8847a97bc89c525e1554b) Thanks [@narobertson42](https://github.com/narobertson42)! - Allow callers to cap the decompressed size of single-entry ZIP archives before parsing them.

- Updated dependencies [[`c33311c`](https://github.com/alwaysmeticulous/meticulous/commit/c33311c4232a055597533aa2886724e2eda0156e), [`85f1b03`](https://github.com/alwaysmeticulous/meticulous/commit/85f1b03eaf928cb8cf88c590dfff1fce4864d24b), [`9079de3`](https://github.com/alwaysmeticulous/meticulous/commit/9079de36c071714371c8a78a609b991e4f2cc10d), [`f3b802f`](https://github.com/alwaysmeticulous/meticulous/commit/f3b802f5d88b02cff0c8c1b49fba3e55a58a0389), [`8d69b8c`](https://github.com/alwaysmeticulous/meticulous/commit/8d69b8c8a0c19921078d57d19fbb51a273a57210), [`2c596a5`](https://github.com/alwaysmeticulous/meticulous/commit/2c596a57c1ce167c71e863fbd8db6a62771d070d), [`207f426`](https://github.com/alwaysmeticulous/meticulous/commit/207f426056918e94958a365e1e26f49b82fed0f3), [`9dbf832`](https://github.com/alwaysmeticulous/meticulous/commit/9dbf832b8717b2d0be0e2f900404effa967e3c60), [`aa8715f`](https://github.com/alwaysmeticulous/meticulous/commit/aa8715f5d4a79c8cab0f3f645101d544149cd89d), [`b1fad61`](https://github.com/alwaysmeticulous/meticulous/commit/b1fad616e14c04f1c3780937a240c760222a4b75), [`1ebaa92`](https://github.com/alwaysmeticulous/meticulous/commit/1ebaa92dcbfe23db259dbd7371ceee52194b478f), [`0ffc88f`](https://github.com/alwaysmeticulous/meticulous/commit/0ffc88f32422b7e3a08e340ef248dc7f6e204f44), [`7f5277d`](https://github.com/alwaysmeticulous/meticulous/commit/7f5277d6e80a496c947f92d389e822ab08042f71), [`ac563f3`](https://github.com/alwaysmeticulous/meticulous/commit/ac563f3596b88a0c88e3f4b6c186c095c8b45a76), [`c6b2e6f`](https://github.com/alwaysmeticulous/meticulous/commit/c6b2e6fb3f1f5ae5db6f00ccaaae36629af97561), [`f071905`](https://github.com/alwaysmeticulous/meticulous/commit/f0719051049a808212bfda2d3aacfba49f9ea4d7), [`7ac7fff`](https://github.com/alwaysmeticulous/meticulous/commit/7ac7fff8549289a5cc96b94572977204c3b9ba95), [`ed3ebcc`](https://github.com/alwaysmeticulous/meticulous/commit/ed3ebccee04e4c688ee32cef580bb5f6c1247ab3), [`4e50125`](https://github.com/alwaysmeticulous/meticulous/commit/4e50125cbac3845870efda1695a9aa1dbd0341f8), [`51eaf31`](https://github.com/alwaysmeticulous/meticulous/commit/51eaf310a88eeeaf3acab5ac0b90bd5117212083), [`8803e0a`](https://github.com/alwaysmeticulous/meticulous/commit/8803e0afb0386abf4b6e1bd5a4753d87f779414e), [`3e02861`](https://github.com/alwaysmeticulous/meticulous/commit/3e02861f583afc2023de782bf5cc33fe45da1075), [`577976a`](https://github.com/alwaysmeticulous/meticulous/commit/577976af05ffe994ceea61f7510ad4cba7821f22)]:
  - @alwaysmeticulous/client@3.12.0
  - @alwaysmeticulous/common@3.12.0
  - @alwaysmeticulous/api@3.12.0

## 3.11.3

### Patch Changes

- Updated dependencies [[`f91a81d`](https://github.com/alwaysmeticulous/meticulous/commit/f91a81d4b39e9ceb38637b665e608ec857f06be4)]:
  - @alwaysmeticulous/client@3.11.3

## 3.11.2

### Patch Changes

- Updated dependencies [[`098c492`](https://github.com/alwaysmeticulous/meticulous/commit/098c492acf325566e84768d69f9711d332728a38)]:
  - @alwaysmeticulous/client@3.11.2

## 3.11.1

### Patch Changes

- [#17742](https://github.com/alwaysmeticulous/meticulous/pull/17742) [`f8402bf`](https://github.com/alwaysmeticulous/meticulous/commit/f8402bff1f696080ccdfe54be54190c9c06b3626) Thanks [@narobertson42](https://github.com/narobertson42)! - Downloading a replay archive now makes one API request instead of two: it no longer reads the replay before requesting its download URLs, which already reject replays that aren't v3.

## 3.11.0

### Patch Changes

- Updated dependencies [[`f6d52f7`](https://github.com/alwaysmeticulous/meticulous/commit/f6d52f76f136297c4f7a26dd654cd38956a3638a), [`f6d52f7`](https://github.com/alwaysmeticulous/meticulous/commit/f6d52f76f136297c4f7a26dd654cd38956a3638a), [`fddeb00`](https://github.com/alwaysmeticulous/meticulous/commit/fddeb00f282f9ba196217664860431492a316b6a), [`6a60afd`](https://github.com/alwaysmeticulous/meticulous/commit/6a60afd0baea504623405cfa7278bf5eeb41971a), [`4564a97`](https://github.com/alwaysmeticulous/meticulous/commit/4564a97ceeb059883af35e94c3f619789adafbb5), [`166f0b7`](https://github.com/alwaysmeticulous/meticulous/commit/166f0b78f33802cccd752952f6bad585ec3279d4), [`8f6ae99`](https://github.com/alwaysmeticulous/meticulous/commit/8f6ae99147399e84b1492a024f038b0744f1ae44), [`78c51f8`](https://github.com/alwaysmeticulous/meticulous/commit/78c51f811b985790e47a588a8bd0d2cf6d46152a), [`eb6fd58`](https://github.com/alwaysmeticulous/meticulous/commit/eb6fd58f7a4bf6f3b78367c52e1cd82cca125436), [`9bf953b`](https://github.com/alwaysmeticulous/meticulous/commit/9bf953b5e72f268e14982582c8a8a8708442774f), [`c25728c`](https://github.com/alwaysmeticulous/meticulous/commit/c25728c4b8f5e1653912bacf93116907771256b0)]:
  - @alwaysmeticulous/client@3.11.0
  - @alwaysmeticulous/api@3.11.0
  - @alwaysmeticulous/common@3.9.0

## 3.10.0

### Patch Changes

- [#17289](https://github.com/alwaysmeticulous/meticulous/pull/17289) [`16728dd`](https://github.com/alwaysmeticulous/meticulous/commit/16728dd1b7727a0bb982bf8b0cfd9afe3fb90258) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `downloadFile`, `streamDownloadAndExtractTar`, `streamDownloadAndExtractTarGz` and `streamDownloadAndInflateTar` now back off exponentially (about 1s, 2s, 4s, 8s, 16s) between retries of a failed request, instead of retrying three times back to back, so a `503 SlowDown` from S3 no longer exhausts every attempt within milliseconds. Each delay is capped at 30s, including one asked for by `Retry-After`. `downloadAndUnzipJson` now uses the same retry policy (previously 3 retries starting at about 2s). The retry options are exported via `createPresignedUrlRetryConfig(overrides?)`, which returns a fresh config object on each call.

  The tar stream downloaders' `maxRetries` and `retryDelay` now only cover first-data timeouts and failures after the response has started (mid-stream, decompressing or writing). Any other request that still fails after its own retries is no longer re-run by that outer loop.

- Updated dependencies [[`eb2c588`](https://github.com/alwaysmeticulous/meticulous/commit/eb2c5883b55d502bb2233ac66ae0a0143e6d494f), [`1270a0a`](https://github.com/alwaysmeticulous/meticulous/commit/1270a0af3340dbb398760f3480f07fb473198532), [`9b48030`](https://github.com/alwaysmeticulous/meticulous/commit/9b480308dd78c19fabce81c3a4478a10ea7304f2), [`6ec8da3`](https://github.com/alwaysmeticulous/meticulous/commit/6ec8da32a9385e374f845745a52540b6e5cb88aa), [`f1a6523`](https://github.com/alwaysmeticulous/meticulous/commit/f1a652378e8a44d0b4267fdabb67002841f28487), [`f473a3c`](https://github.com/alwaysmeticulous/meticulous/commit/f473a3c238d9d784b850ff58c9110cbf016c2f35)]:
  - @alwaysmeticulous/client@3.10.0
  - @alwaysmeticulous/common@3.9.0

## 3.9.0

### Patch Changes

- Updated dependencies [[`edc03ae`](https://github.com/alwaysmeticulous/meticulous/commit/edc03ae79409eb4e76d28317c867bed0a60b8511), [`b94a43e`](https://github.com/alwaysmeticulous/meticulous/commit/b94a43ee58672f8f5f25623ad875622693830d6a), [`edc03ae`](https://github.com/alwaysmeticulous/meticulous/commit/edc03ae79409eb4e76d28317c867bed0a60b8511), [`20228a4`](https://github.com/alwaysmeticulous/meticulous/commit/20228a42b42f5424de07b077fefd22aa860df5a7), [`3ea5d35`](https://github.com/alwaysmeticulous/meticulous/commit/3ea5d359b8bd7db6cc11115b8912bb5fa338fd90)]:
  - @alwaysmeticulous/common@3.9.0
  - @alwaysmeticulous/client@3.9.0
  - @alwaysmeticulous/api@3.9.0

## 3.8.0

### Patch Changes

- Updated dependencies [[`7eb70b1`](https://github.com/alwaysmeticulous/meticulous/commit/7eb70b1488d0523fd42515ba84f54321713c2061), [`868a23b`](https://github.com/alwaysmeticulous/meticulous/commit/868a23b4f6ecd2915d2278b9473e19c05795ee17), [`0a5a386`](https://github.com/alwaysmeticulous/meticulous/commit/0a5a386af577efebbc71583a13c70ffd7845e11a)]:
  - @alwaysmeticulous/client@3.8.0
  - @alwaysmeticulous/common@3.8.0

## 3.7.0

### Patch Changes

- Updated dependencies [[`92047d9`](https://github.com/alwaysmeticulous/meticulous/commit/92047d99c6f14949b6ecb52738fa65429c80be76), [`3c455bf`](https://github.com/alwaysmeticulous/meticulous/commit/3c455bfca1115cacd45929f29e55a42ad2695299), [`1816951`](https://github.com/alwaysmeticulous/meticulous/commit/18169516e72102ebbf6548cc41f7234568872be3)]:
  - @alwaysmeticulous/client@3.7.0
  - @alwaysmeticulous/common@3.7.0

## 3.6.0

### Patch Changes

- Updated dependencies [[`6ea9951`](https://github.com/alwaysmeticulous/meticulous/commit/6ea9951a885052fb707e28fd6e373bf47d06638b), [`01b64ff`](https://github.com/alwaysmeticulous/meticulous/commit/01b64ffd853f366769b0dff26aa1a3ec2614b025), [`b3b222b`](https://github.com/alwaysmeticulous/meticulous/commit/b3b222b34e2acb9df5ce5acb0a6d8f5c14edd6dc), [`6ea9951`](https://github.com/alwaysmeticulous/meticulous/commit/6ea9951a885052fb707e28fd6e373bf47d06638b), [`6ea9951`](https://github.com/alwaysmeticulous/meticulous/commit/6ea9951a885052fb707e28fd6e373bf47d06638b), [`9be7df6`](https://github.com/alwaysmeticulous/meticulous/commit/9be7df69fd83b25652ae8012af2027982e25d5ec)]:
  - @alwaysmeticulous/client@3.6.0
  - @alwaysmeticulous/api@3.6.0
  - @alwaysmeticulous/common@3.4.0

## 3.5.0

### Patch Changes

- Updated dependencies [[`0baa953`](https://github.com/alwaysmeticulous/meticulous/commit/0baa9533a3e3c7de6e1958ea12d7b596d97190ac), [`83c2b73`](https://github.com/alwaysmeticulous/meticulous/commit/83c2b739e036a5cd8c184b68d2364dbfe2f38e6b), [`4503be5`](https://github.com/alwaysmeticulous/meticulous/commit/4503be5c46e191cd38bf64e32c7cb75d86edf7d4), [`85eabb8`](https://github.com/alwaysmeticulous/meticulous/commit/85eabb8c566e5ee339c5a14c478d062c7644de66), [`8d20748`](https://github.com/alwaysmeticulous/meticulous/commit/8d20748db16fb260438293c12661f7261920570a), [`4ce314c`](https://github.com/alwaysmeticulous/meticulous/commit/4ce314ca0693e0d0b1bd6df1d192278ac4c501bf), [`b6eeb0a`](https://github.com/alwaysmeticulous/meticulous/commit/b6eeb0ae8d75e067db651bde2468c7fc0102318a), [`106646f`](https://github.com/alwaysmeticulous/meticulous/commit/106646fbc1bf54f0fc973c17c62c395a9997035d), [`04dc41c`](https://github.com/alwaysmeticulous/meticulous/commit/04dc41c28fbb5ec907a89d26ef61172f53bc7258), [`3da18e1`](https://github.com/alwaysmeticulous/meticulous/commit/3da18e14d2046ac9ea5595bcf6fc23a266fca405)]:
  - @alwaysmeticulous/client@3.5.0
  - @alwaysmeticulous/api@3.5.0
  - @alwaysmeticulous/common@3.4.0

## 3.4.1

### Patch Changes

- Updated dependencies [[`40da3c7`](https://github.com/alwaysmeticulous/meticulous/commit/40da3c7072da0f2bb56c992c436b98cb175c9924)]:
  - @alwaysmeticulous/api@3.4.1
  - @alwaysmeticulous/client@3.4.1
  - @alwaysmeticulous/common@3.4.0

## 3.4.0

### Patch Changes

- Updated dependencies [[`a8e4495`](https://github.com/alwaysmeticulous/meticulous/commit/a8e4495cb9f546db1a0e2fd4a76297cdd7018d6d), [`431c0f2`](https://github.com/alwaysmeticulous/meticulous/commit/431c0f25d979dc83b4eecc1ff95a08f02f1adc22)]:
  - @alwaysmeticulous/client@3.4.0
  - @alwaysmeticulous/common@3.4.0

## 3.3.0

### Patch Changes

- Updated dependencies [[`c74d9f9`](https://github.com/alwaysmeticulous/meticulous/commit/c74d9f922ad40d98e797576dd8750369cb62aff9), [`6985e75`](https://github.com/alwaysmeticulous/meticulous/commit/6985e75d0a642d4f57e05a7d3a66130b81921478), [`371a40f`](https://github.com/alwaysmeticulous/meticulous/commit/371a40f5f78d271492c7280fcc8da9c0219688e9), [`1777587`](https://github.com/alwaysmeticulous/meticulous/commit/17775877067de20bb18b2410276466421da5aed5), [`1b76eea`](https://github.com/alwaysmeticulous/meticulous/commit/1b76eeae15a41f178be8a110f45db65d973d4d5a), [`2129f4c`](https://github.com/alwaysmeticulous/meticulous/commit/2129f4cb179ef35b605d9ba7ad199c658a785a5e), [`007b0ea`](https://github.com/alwaysmeticulous/meticulous/commit/007b0ea145ec8968a98df0bc96170f2201daf0b8), [`0859c6d`](https://github.com/alwaysmeticulous/meticulous/commit/0859c6d79ba164467e83a257539804f50cca7d17), [`25cc5cf`](https://github.com/alwaysmeticulous/meticulous/commit/25cc5cf40c970fd655313f17d7712d9c6bdf8c78), [`72a9423`](https://github.com/alwaysmeticulous/meticulous/commit/72a94236ad76fb7f071d96c6ebe99642a62da250), [`c16a559`](https://github.com/alwaysmeticulous/meticulous/commit/c16a55984b4502a807511a5797192b3072955fa6), [`ddf2d0d`](https://github.com/alwaysmeticulous/meticulous/commit/ddf2d0d40a27fc8c5e0a80c395355e7d44c2c193), [`71bbbbf`](https://github.com/alwaysmeticulous/meticulous/commit/71bbbbf6301e5d375465a0cf70cc669a22deadc6)]:
  - @alwaysmeticulous/client@3.3.0
  - @alwaysmeticulous/common@3.3.0
  - @alwaysmeticulous/api@3.3.0

## 3.2.0

### Patch Changes

- Updated dependencies [[`7555ee0`](https://github.com/alwaysmeticulous/meticulous/commit/7555ee0b3de9777ec2da481bb060f593350bf33f), [`73925d5`](https://github.com/alwaysmeticulous/meticulous/commit/73925d5e5bf6fcbbce222c3cc78e7b15b490bf38), [`db89e77`](https://github.com/alwaysmeticulous/meticulous/commit/db89e774514e911d09b04cba9abec95bf43f90a8)]:
  - @alwaysmeticulous/client@3.2.0

## 3.1.0

### Patch Changes

- [#15708](https://github.com/alwaysmeticulous/meticulous/pull/15708) [`f522f3f`](https://github.com/alwaysmeticulous/meticulous/commit/f522f3fe3c5712d8f5b3d160bb603af772bcd971) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add optional `coverageExpandedEditedLines` and `coverageStatsExpandedEditedLines` locations to `TestRunDataLocations`, and treat them like the `*Pr` files when the backend withholds pull-request coverage from a test-run download.

- [#15781](https://github.com/alwaysmeticulous/meticulous/pull/15781) [`598ead6`](https://github.com/alwaysmeticulous/meticulous/commit/598ead69592986e714e0a42c653e972133d23065) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add optional `coverageReplaysByFileExpandedEditedLines`, `coverageScreenshotReplaysByFileExpandedEditedLines` and `coverageByReplayExpandedEditedLines` locations to `TestRunDataLocations`, and treat them like the `*Pr` files when the backend withholds pull-request coverage from a test-run download.

- Updated dependencies [[`e213955`](https://github.com/alwaysmeticulous/meticulous/commit/e213955972c54711f9b7b3965fcee2ee53f7552c), [`d66fa2b`](https://github.com/alwaysmeticulous/meticulous/commit/d66fa2ba47f70076ce7e17406c63959e72d5303e), [`2765a1a`](https://github.com/alwaysmeticulous/meticulous/commit/2765a1a5d4591304a8a344162c7915301405e11d), [`7c12865`](https://github.com/alwaysmeticulous/meticulous/commit/7c12865fe691f939141400145285cca82e3f8bb9), [`cb91931`](https://github.com/alwaysmeticulous/meticulous/commit/cb9193194af9901f2ecc3c9c8b5b3347958b775c), [`55e129c`](https://github.com/alwaysmeticulous/meticulous/commit/55e129c10394806241e8d1c06e96e0f9afab4b5b), [`1d8d246`](https://github.com/alwaysmeticulous/meticulous/commit/1d8d246cff84357a39e3636e7b10d6cc0df4525d), [`77fa3ba`](https://github.com/alwaysmeticulous/meticulous/commit/77fa3bac2a3302fc07bb3a7586fdee68e3280f03), [`f522f3f`](https://github.com/alwaysmeticulous/meticulous/commit/f522f3fe3c5712d8f5b3d160bb603af772bcd971), [`598ead6`](https://github.com/alwaysmeticulous/meticulous/commit/598ead69592986e714e0a42c653e972133d23065), [`5a03e69`](https://github.com/alwaysmeticulous/meticulous/commit/5a03e69fe2971343ac867b82dd3ca18c292a0a34), [`cf5e8fe`](https://github.com/alwaysmeticulous/meticulous/commit/cf5e8fed56d534f4d3dea2703a06e52a5369b39f), [`c7c35ad`](https://github.com/alwaysmeticulous/meticulous/commit/c7c35ada4f717dca17a659011f3f6b8d8907d4a0), [`af15e19`](https://github.com/alwaysmeticulous/meticulous/commit/af15e195de9e75755b314fefdb4a4b1c034d56f3), [`cb08ae9`](https://github.com/alwaysmeticulous/meticulous/commit/cb08ae9e06f9c1a9f627e5948564372ec9012299)]:
  - @alwaysmeticulous/client@3.1.0
  - @alwaysmeticulous/api@3.1.0
  - @alwaysmeticulous/common@3.1.0

## 3.0.0

### Patch Changes

- Updated dependencies [[`47c5b92`](https://github.com/alwaysmeticulous/meticulous/commit/47c5b92834093c90d10207557c1e0aa4e9ff331f), [`20e99dd`](https://github.com/alwaysmeticulous/meticulous/commit/20e99dd0be44d777b6fd3325f8fca4155dd64d61)]:
  - @alwaysmeticulous/client@3.0.0
  - @alwaysmeticulous/api@3.0.0
  - @alwaysmeticulous/common@2.347.0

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

### Patch Changes

- Updated dependencies [[`3a119af`](https://github.com/alwaysmeticulous/meticulous/commit/3a119af187ec286efc65e0862c3e5ba6fbe5a6ed), [`3a119af`](https://github.com/alwaysmeticulous/meticulous/commit/3a119af187ec286efc65e0862c3e5ba6fbe5a6ed), [`3a119af`](https://github.com/alwaysmeticulous/meticulous/commit/3a119af187ec286efc65e0862c3e5ba6fbe5a6ed), [`8fa75a6`](https://github.com/alwaysmeticulous/meticulous/commit/8fa75a6f727c92244f202395f9279184f61952f3)]:
  - @alwaysmeticulous/client@2.350.0
  - @alwaysmeticulous/api@2.350.0
  - @alwaysmeticulous/common@2.347.0

## 2.349.0

### Patch Changes

- Updated dependencies [[`b635def`](https://github.com/alwaysmeticulous/meticulous/commit/b635def6c09009d768d38525b947623b13882e61), [`84ae5d9`](https://github.com/alwaysmeticulous/meticulous/commit/84ae5d91d9752ed03a949b6c3aebf0bbf4b89e1f), [`3515977`](https://github.com/alwaysmeticulous/meticulous/commit/3515977aaada8422c8d2af5994d3a1e081b29c1c), [`77e92d4`](https://github.com/alwaysmeticulous/meticulous/commit/77e92d4e8cf06c95ab1f3698efacf7b63c69c1d6), [`b14673a`](https://github.com/alwaysmeticulous/meticulous/commit/b14673a12a8e73f00cdbe6c9f220287a9f4ab7bf)]:
  - @alwaysmeticulous/client@2.349.0
  - @alwaysmeticulous/api@2.349.0
  - @alwaysmeticulous/common@2.347.0

## 2.348.0

### Patch Changes

- Updated dependencies [[`f03953b`](https://github.com/alwaysmeticulous/meticulous/commit/f03953bdaca7c35bad8ff4c3089e0209c8e67299), [`0c93565`](https://github.com/alwaysmeticulous/meticulous/commit/0c93565448e313c99b44e310548ca8a25a349b76), [`273a88d`](https://github.com/alwaysmeticulous/meticulous/commit/273a88dc9adc4970050f059a4a905c9de6db699c), [`c10d7eb`](https://github.com/alwaysmeticulous/meticulous/commit/c10d7ebccce291b5d2e2bef28e6c8a32e07b94ba)]:
  - @alwaysmeticulous/client@2.348.0
  - @alwaysmeticulous/api@2.348.0
  - @alwaysmeticulous/common@2.347.0

## 2.347.0

### Minor Changes

- [#14873](https://github.com/alwaysmeticulous/meticulous/pull/14873) [`06675e6`](https://github.com/alwaysmeticulous/meticulous/commit/06675e64b83842bf0807d386cc578e89f98aba69) Thanks [@phreppo](https://github.com/phreppo)! - Name the array-form `timeline.json` as the legacy, permanently supported timeline fallback: `TIMELINE_JSON_FILE_NAME` is now `LEGACY_TIMELINE_JSON_FILE_NAME` and the `ReplayTimelineFormat` value `"json"` is now `"legacy-json"`.

### Patch Changes

- Updated dependencies [[`552f837`](https://github.com/alwaysmeticulous/meticulous/commit/552f837780b7bdbd5e31c272e424b771af425812), [`ccaea2f`](https://github.com/alwaysmeticulous/meticulous/commit/ccaea2fc8d1e9e2dd03344f9c9b8dc253312a83f), [`64531c4`](https://github.com/alwaysmeticulous/meticulous/commit/64531c4f9c4e4b9180eea8329702c36dbe87a89c), [`9b2b7ad`](https://github.com/alwaysmeticulous/meticulous/commit/9b2b7adb7f2ccf2c78a255df8914ad614ca1bda1), [`0e6c244`](https://github.com/alwaysmeticulous/meticulous/commit/0e6c244478e7947d38f312b15c63693352db4a7a)]:
  - @alwaysmeticulous/client@2.347.0
  - @alwaysmeticulous/api@2.347.0
  - @alwaysmeticulous/common@2.347.0

## 2.346.0

### Patch Changes

- [#14798](https://github.com/alwaysmeticulous/meticulous/pull/14798) [`37e18e0`](https://github.com/alwaysmeticulous/meticulous/commit/37e18e03c81cb101a3e8408d7a5d01127e12ec9f) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add a `showProgressBar` option to `downloadFile` and `downloadAndExtractFile` so callers that download many small files can turn off the per-file progress bar. Retries now keep all of the caller's `downloadFile` options.

- Updated dependencies [[`b3e154b`](https://github.com/alwaysmeticulous/meticulous/commit/b3e154b982a7a8ed06acf577891025dae9817ece), [`0ad98d7`](https://github.com/alwaysmeticulous/meticulous/commit/0ad98d7d4ff47ae05c52eb8e71a1edd27d6bb717), [`898b58a`](https://github.com/alwaysmeticulous/meticulous/commit/898b58a31a7d51f4ed10529b0129a940cd325b6c), [`4234233`](https://github.com/alwaysmeticulous/meticulous/commit/4234233ddfdcb9bb267b077f677986b3290dbb7e), [`9c6571d`](https://github.com/alwaysmeticulous/meticulous/commit/9c6571d5e0c32e00add19ddacd9fb5833d306e0d), [`5457783`](https://github.com/alwaysmeticulous/meticulous/commit/54577831d01a1f41ac659f674952d2c40cc1cc05)]:
  - @alwaysmeticulous/client@2.346.0
  - @alwaysmeticulous/api@2.346.0
  - @alwaysmeticulous/common@2.343.0

## 2.345.0

### Patch Changes

- Updated dependencies [[`bdd6fbb`](https://github.com/alwaysmeticulous/meticulous/commit/bdd6fbb496ee0c26ac63a588887b468aa44ef53b), [`15174c4`](https://github.com/alwaysmeticulous/meticulous/commit/15174c45d0f5e77e5e895be9dc08996be28f9c0a)]:
  - @alwaysmeticulous/client@2.345.0
  - @alwaysmeticulous/common@2.343.0

## 2.344.0

### Minor Changes

- [#14698](https://github.com/alwaysmeticulous/meticulous/pull/14698) [`e8779d1`](https://github.com/alwaysmeticulous/meticulous/commit/e8779d1659068e6088bd982032d31c6a1af45422) Thanks [@phreppo](https://github.com/phreppo)! - Add shared replay-timeline readers that prefer `timeline.ndjson` and fall back to `timeline.json`; debug workspaces now read whichever a replay directory holds.

### Patch Changes

- [#14680](https://github.com/alwaysmeticulous/meticulous/pull/14680) [`317b114`](https://github.com/alwaysmeticulous/meticulous/commit/317b11450c2e604d506f0429558fa947fc8c19df) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Require axios ^1.20.0, which fixes CVE-2026-101898 and related axios advisories.

- [#14724](https://github.com/alwaysmeticulous/meticulous/pull/14724) [`7fee95d`](https://github.com/alwaysmeticulous/meticulous/commit/7fee95d3b1bf7cff2796a37359808bba1b525255) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Fix `forEachTimelineEntryInNdjsonFile` failing with "Unterminated string in JSON" on timeline entries containing U+2028 / U+2029: lines are now split on `\n` only.

- Updated dependencies [[`eeb901d`](https://github.com/alwaysmeticulous/meticulous/commit/eeb901db21edbe891b897045b60bff81a4a9629d), [`ed10260`](https://github.com/alwaysmeticulous/meticulous/commit/ed102608f3ccba84002490339dcf22393cc8d5c2), [`583cde4`](https://github.com/alwaysmeticulous/meticulous/commit/583cde4ee6cb6d93141a54754161726d1981b1d3)]:
  - @alwaysmeticulous/client@2.344.0
  - @alwaysmeticulous/api@2.344.0
  - @alwaysmeticulous/common@2.343.0

## 2.343.0

### Minor Changes

- [#14518](https://github.com/alwaysmeticulous/meticulous/pull/14518) [`b1ea550`](https://github.com/alwaysmeticulous/meticulous/commit/b1ea550465090eca5d56ad0222900ac7cba56ac8) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add an `inflateOnThreadPool` option to `streamDownloadAndInflateTar`. It
  inflates on libuv's thread pool instead of synchronously on the main thread,
  so many concurrent downloads decompress on several cores at once rather than
  queueing on one. `inflateMs` is not measured in this mode and is reported as 0.

### Patch Changes

- [#14238](https://github.com/alwaysmeticulous/meticulous/pull/14238) [`9211135`](https://github.com/alwaysmeticulous/meticulous/commit/92111358dee50fed444415e7ade5533ed65f5a33) Thanks [@phreppo](https://github.com/phreppo)! - Retry JSON archive downloads with exponential backoff and jitter so transient server errors have time to recover.

- Updated dependencies [[`6c40306`](https://github.com/alwaysmeticulous/meticulous/commit/6c403068f1a334802acf9c5a25772c9f4562ffd9), [`1f67454`](https://github.com/alwaysmeticulous/meticulous/commit/1f67454377dff20468b833cf68c4e3d8528a3f89), [`55e1317`](https://github.com/alwaysmeticulous/meticulous/commit/55e1317ac3c31d79c0790c1356dc3cab26056566), [`55e1317`](https://github.com/alwaysmeticulous/meticulous/commit/55e1317ac3c31d79c0790c1356dc3cab26056566), [`563519b`](https://github.com/alwaysmeticulous/meticulous/commit/563519bf957dc1e186756a643bbd12c6413a547d), [`1e58ceb`](https://github.com/alwaysmeticulous/meticulous/commit/1e58ceb6d528d25f4509ae1b1a341bb9ddfdf1d7), [`3c57b83`](https://github.com/alwaysmeticulous/meticulous/commit/3c57b833d0ff2ecd2234fe69c313a33c33cd65ab), [`5484f7a`](https://github.com/alwaysmeticulous/meticulous/commit/5484f7ad990482a4da5ccfe6ef21738d3f626a68), [`de3af7b`](https://github.com/alwaysmeticulous/meticulous/commit/de3af7bc7822a0dabae11bcd9107a6d251b8baea), [`0cd78e4`](https://github.com/alwaysmeticulous/meticulous/commit/0cd78e47fee4745d707b0e40893872193a2bc134), [`d3e4881`](https://github.com/alwaysmeticulous/meticulous/commit/d3e488113feffb7b4f7907d9e8c57182a3b29b5b), [`749e76e`](https://github.com/alwaysmeticulous/meticulous/commit/749e76efa3ceb90280964a049f8d8ac5a495ca41), [`4cb6038`](https://github.com/alwaysmeticulous/meticulous/commit/4cb60387aec93b56fbced9d9304e23e628c0bfc6), [`c8f38fc`](https://github.com/alwaysmeticulous/meticulous/commit/c8f38fca4efa206536e12e07949502413bce618b), [`b629828`](https://github.com/alwaysmeticulous/meticulous/commit/b6298281cd86924123b02d5ff23406ed7cd682db), [`c8f38fc`](https://github.com/alwaysmeticulous/meticulous/commit/c8f38fca4efa206536e12e07949502413bce618b), [`0cd64b3`](https://github.com/alwaysmeticulous/meticulous/commit/0cd64b305c76be5a1c20888c3a2499d4784994b1), [`acc089e`](https://github.com/alwaysmeticulous/meticulous/commit/acc089ec7433d3e153d2747d68dd0986714c39ba), [`e39b749`](https://github.com/alwaysmeticulous/meticulous/commit/e39b749689249c9e63274ea3b828d67056ba7680), [`a155cd2`](https://github.com/alwaysmeticulous/meticulous/commit/a155cd27860c29bdf235e9a7d1b17b3d2da9d721), [`1a8e23c`](https://github.com/alwaysmeticulous/meticulous/commit/1a8e23c5833b277d34458f0ef41fdfef7636d8a5), [`78a17a0`](https://github.com/alwaysmeticulous/meticulous/commit/78a17a055881e844da7c952ccd90e0b8fd38b205), [`de76ab1`](https://github.com/alwaysmeticulous/meticulous/commit/de76ab1d8c7074c49ccddaa36abfe282427a4e02), [`31ee500`](https://github.com/alwaysmeticulous/meticulous/commit/31ee500b8e1b782bd7cf852b061fd097ba1c52ae), [`d66e097`](https://github.com/alwaysmeticulous/meticulous/commit/d66e097432517d04220be6a378c22ebe861ea975), [`22ca559`](https://github.com/alwaysmeticulous/meticulous/commit/22ca55928aa6bcae3b070fe89b6b797f3d8931ba), [`2f03f27`](https://github.com/alwaysmeticulous/meticulous/commit/2f03f27f2b26975f3328c082f0fc168d98edca99)]:
  - @alwaysmeticulous/client@2.343.0
  - @alwaysmeticulous/api@2.343.0
  - @alwaysmeticulous/common@2.343.0

## 2.342.0

### Patch Changes

- Updated dependencies [[`874594b`](https://github.com/alwaysmeticulous/meticulous/commit/874594b6fa0367e11d1994ee200a2854ceb0dd7b), [`761ced3`](https://github.com/alwaysmeticulous/meticulous/commit/761ced3b1a3466e44e747a10387f1c12bf784538), [`59f1d46`](https://github.com/alwaysmeticulous/meticulous/commit/59f1d468aacace4f2a83e2b6111d6446c6528011)]:
  - @alwaysmeticulous/client@2.342.0

## 2.341.1

### Patch Changes

- [#13708](https://github.com/alwaysmeticulous/meticulous/pull/13708) [`6ac587a`](https://github.com/alwaysmeticulous/meticulous/commit/6ac587aa229ac754ae3200b0a25452673abfe8fb) Thanks [@calebgcc](https://github.com/calebgcc)! - Include Chrome crash diagnostics when downloading replay artifacts, including failed replays without other artifacts.

- Updated dependencies [[`93b3323`](https://github.com/alwaysmeticulous/meticulous/commit/93b33234401b5b7d32b172df70a3ae09dfd9590f), [`bfed1ae`](https://github.com/alwaysmeticulous/meticulous/commit/bfed1aeec9b065d6ee1de5227cf3f47fefe44279), [`6ac587a`](https://github.com/alwaysmeticulous/meticulous/commit/6ac587aa229ac754ae3200b0a25452673abfe8fb)]:
  - @alwaysmeticulous/client@2.341.1

## 2.341.0

### Patch Changes

- Updated dependencies [[`2bfaf4c`](https://github.com/alwaysmeticulous/meticulous/commit/2bfaf4caf2ad48bdf96c5863a7a50594e022c263), [`2bfaf4c`](https://github.com/alwaysmeticulous/meticulous/commit/2bfaf4caf2ad48bdf96c5863a7a50594e022c263), [`7ba9937`](https://github.com/alwaysmeticulous/meticulous/commit/7ba9937936ffa87430ea6720f0730c4fa02e1ae3), [`3c56cba`](https://github.com/alwaysmeticulous/meticulous/commit/3c56cba67e47a7aab19e8770c262db9bfb2e5fdf), [`52fd8cd`](https://github.com/alwaysmeticulous/meticulous/commit/52fd8cd2b11aab937f788df9e721fb0749f1452f), [`03e7e22`](https://github.com/alwaysmeticulous/meticulous/commit/03e7e22f534d2b1ca7b1dcd3cb66fa73e7637ae8), [`9bd77d4`](https://github.com/alwaysmeticulous/meticulous/commit/9bd77d4f8d2a7f4eb278d3b38d11adfa28b8fc5b)]:
  - @alwaysmeticulous/client@2.341.0
  - @alwaysmeticulous/api@2.341.0
  - @alwaysmeticulous/common@2.341.0

## 2.340.0

### Patch Changes

- Updated dependencies [[`15e4af3`](https://github.com/alwaysmeticulous/meticulous/commit/15e4af301761667ecd8a35910c4684013fdaa0ec), [`0063737`](https://github.com/alwaysmeticulous/meticulous/commit/006373729256fa9e9a9a69acb949aba3aacc4cf7)]:
  - @alwaysmeticulous/client@2.340.0

## 2.339.0

### Patch Changes

- [#13505](https://github.com/alwaysmeticulous/meticulous/pull/13505) [`6e22139`](https://github.com/alwaysmeticulous/meticulous/commit/6e22139271738aa79acc1f3e470e1d57fe40191f) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Replace `extract-zip` with a built-in `safeExtractZip` (exported) that skips symlink entries, resolves every entry against the real target directory and opens files with `O_NOFOLLOW`. `extract-zip` 2.0.1 creates symlinks from archive entries without validating their target (CVE-2026-56876), so a crafted archive could write outside the extraction directory through a planted symlink; no fixed release exists upstream.

  This changes what `downloadAndExtractFile` writes and returns for archives that contain more than plain files and directories:
  - **Symlink entries are never created**, and are absent from both the returned entry list and `onEntry`. Archives produced by `archiver` dereference symlinks, so our own archives are unaffected, but a hand-made archive that relies on a symlink will be missing that path. Each skipped entry is logged as a warning and reported to the new optional `onSkippedEntry` callback.
  - **`__MACOSX/` AppleDouble metadata is skipped**, matching `extract-zip`'s behaviour. Finder-compressed archives no longer leave `._`-prefixed files in the extracted output.
  - `onEntry` now also receives `isDirectory`, so callers expecting a single file entry can ignore directory entries.
  - A new optional `signal` stops an extraction, at the next entry and mid-stream for the entry being written. `downloadAndExtractFile` uses it to actually stop an extraction that has hit its timeout, rather than deleting the archive from under one that is still reading it.

- [#13535](https://github.com/alwaysmeticulous/meticulous/pull/13535) [`cf34f0f`](https://github.com/alwaysmeticulous/meticulous/commit/cf34f0f53c47071cba7414889ab3076c9bb4c555) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Add `unzipSingleEntry`, `unzipSingleEntryToString` and `unzipSingleEntryToJson`, which read the one file entry out of an in-memory zip archive without touching the filesystem. `downloadAndUnzipJson` now uses them, so `jszip` is no longer a runtime dependency of this package.

  Entries `safeExtractZip` would not write — directories, symlinks and `__MACOSX/` AppleDouble metadata — are ignored rather than counted, so an archive holding a folder plus its file, or one zipped up by Finder, still reads as single-entry.

- Updated dependencies [[`a2982b2`](https://github.com/alwaysmeticulous/meticulous/commit/a2982b20132375ce8297ecb2c721c8318bbebd34), [`38b4c9e`](https://github.com/alwaysmeticulous/meticulous/commit/38b4c9ee01e85e0049a0a4d85fe89d8ee7c4d96c), [`9ca4bfd`](https://github.com/alwaysmeticulous/meticulous/commit/9ca4bfdcf93de1d2a2fa77b8601fbb5b264dc37a), [`08a3c37`](https://github.com/alwaysmeticulous/meticulous/commit/08a3c37d222a72174fd710f1b20ad073a45bf7e6), [`542651c`](https://github.com/alwaysmeticulous/meticulous/commit/542651c722e1da6efb8e2e78b5a3030317c8f54c), [`40c22ee`](https://github.com/alwaysmeticulous/meticulous/commit/40c22ee73e7db27d0d44a46e300cc88e2564ab8f)]:
  - @alwaysmeticulous/api@2.339.0
  - @alwaysmeticulous/client@2.339.0
  - @alwaysmeticulous/common@2.338.0

## 2.338.0

### Patch Changes

- Updated dependencies [[`70c1858`](https://github.com/alwaysmeticulous/meticulous/commit/70c1858df2915bd3f19bb17b3976ac91b06aff85), [`cfbf0fb`](https://github.com/alwaysmeticulous/meticulous/commit/cfbf0fb8b7d3f4b57ebb3eded1d804c5cdcf0fa0)]:
  - @alwaysmeticulous/common@2.338.0
  - @alwaysmeticulous/api@2.338.0
  - @alwaysmeticulous/client@2.338.0

## 2.337.1

### Patch Changes

- Updated dependencies [[`376e029`](https://github.com/alwaysmeticulous/meticulous/commit/376e02973a67a487dd12e6e02c74897016f7b784), [`1320f6a`](https://github.com/alwaysmeticulous/meticulous/commit/1320f6a4a5a3d8c3287a4d8dde66e5d4166fedd9), [`1b49d0e`](https://github.com/alwaysmeticulous/meticulous/commit/1b49d0e737ac543546011131973c213b36fa6cdf)]:
  - @alwaysmeticulous/client@2.337.1

## 2.337.0

### Patch Changes

- Updated dependencies [[`75ff7b6`](https://github.com/alwaysmeticulous/meticulous/commit/75ff7b64134dd9e568ef99a73f7efa2dd285fde8), [`3891080`](https://github.com/alwaysmeticulous/meticulous/commit/38910800eb3a4c2a31a493cc3a3c587afb461350), [`29af649`](https://github.com/alwaysmeticulous/meticulous/commit/29af6499880586f90df5b364de5bbb2d7df05696), [`77ad454`](https://github.com/alwaysmeticulous/meticulous/commit/77ad4548a97176b57bdd5a771a7cc32c2f6316a2), [`3905911`](https://github.com/alwaysmeticulous/meticulous/commit/3905911d54a2b9f379603802759c28bff7875e81)]:
  - @alwaysmeticulous/api@2.337.0
  - @alwaysmeticulous/client@2.337.0
  - @alwaysmeticulous/common@2.336.0

## 2.336.0

### Patch Changes

- [#12948](https://github.com/alwaysmeticulous/meticulous/pull/12948) [`994eae7`](https://github.com/alwaysmeticulous/meticulous/commit/994eae70963a05ec1c3af60b1454fe8d0884bcf7) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Stop fetching snapshotted assets under the `post-process-including-css-coverage` download scope. The scope exists so post-processing can map a replay's CSS coverage back to repo sources, and it pulled snapshotted assets to reach the stylesheets' `.map` files. That fallback is unreachable: stylesheet source maps are only snapshotted when a replay maps CSS to the repo, and such a replay also writes `mapped-css-coverage.json`, which post-processing prefers verbatim and which short-circuits the fallback before it looks for a map. The snapshotted CSS body is equally unreachable, since a coverage entry that could not be read carries no ranges to map in the first place.

  The scope is otherwise unchanged, and remains a superset of `post-process-including-unmapped-ranges` — post-processing selects it _instead of_ that scope, so it keeps `rawCoverage` alongside the CSS artifacts. Raw CSS coverage also stays, so already-archived replays that baked stylesheet text into their artifact can still be mapped.

- Updated dependencies [[`18b7686`](https://github.com/alwaysmeticulous/meticulous/commit/18b7686edfa667c07d6e4e93485f181ba4614f38), [`f17af6e`](https://github.com/alwaysmeticulous/meticulous/commit/f17af6e22eef995d432d1c4fabbc278e6ea32743), [`f4c8e15`](https://github.com/alwaysmeticulous/meticulous/commit/f4c8e15932d055ef966a3686c811f1f9b4ee56e1), [`eae72ee`](https://github.com/alwaysmeticulous/meticulous/commit/eae72ee83b3e39a41ecef63fab4f9d9773a45f48), [`1b407f1`](https://github.com/alwaysmeticulous/meticulous/commit/1b407f19cd41dc9ada905904facc2dc5e42eb321), [`37009f7`](https://github.com/alwaysmeticulous/meticulous/commit/37009f71b2f4b0d938ddb55d03826d1387f2a200)]:
  - @alwaysmeticulous/client@2.336.0
  - @alwaysmeticulous/api@2.336.0
  - @alwaysmeticulous/common@2.336.0

## 2.335.0

### Patch Changes

- [#12896](https://github.com/alwaysmeticulous/meticulous/pull/12896) [`15670d5`](https://github.com/alwaysmeticulous/meticulous/commit/15670d58a66e081400011c1599e88203bd830fc9) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Unzip custom check snapshots in memory instead of extracting them to a temp directory, so a check that fans out over hundreds of snapshot files no longer leaves that many extracted copies on disk. `downloadAndUnzipJson` moves to `@alwaysmeticulous/downloading-helpers` and is still re-exported from `@alwaysmeticulous/replay-utils`.

- Updated dependencies [[`62e6413`](https://github.com/alwaysmeticulous/meticulous/commit/62e6413d589fafce57a9ad82c70adebe845f533a), [`313c3fa`](https://github.com/alwaysmeticulous/meticulous/commit/313c3faf3ea263bd1226fa1fff63e6f0e538abdc)]:
  - @alwaysmeticulous/client@2.335.0

## 2.334.0

### Patch Changes

- [#12694](https://github.com/alwaysmeticulous/meticulous/pull/12694) [`1163ef2`](https://github.com/alwaysmeticulous/meticulous/commit/1163ef2b5bfba9f62aaf65748f7e909d6a34ebda) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add a `post-process-including-css-coverage` download scope, plus the `cssCoverage` and `mappedCssCoverage` replay file types it downloads, so post-processing can map stylesheet coverage onto repository files.

- Updated dependencies [[`a169be3`](https://github.com/alwaysmeticulous/meticulous/commit/a169be364e19cda80cd24b21181ab3c373ba59a0)]:
  - @alwaysmeticulous/api@2.334.0
  - @alwaysmeticulous/client@2.334.0
  - @alwaysmeticulous/common@2.333.1

## 2.333.1

### Patch Changes

- [#12849](https://github.com/alwaysmeticulous/meticulous/pull/12849) [`a275471`](https://github.com/alwaysmeticulous/meticulous/commit/a275471c200f7bc0c63a1002d65cdfdf7681b3df) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - No-op patch release of every public package.

- Updated dependencies [[`a275471`](https://github.com/alwaysmeticulous/meticulous/commit/a275471c200f7bc0c63a1002d65cdfdf7681b3df)]:
  - @alwaysmeticulous/api@2.333.1
  - @alwaysmeticulous/client@2.333.1
  - @alwaysmeticulous/common@2.333.1

## 2.333.0

### Patch Changes

- Updated dependencies [[`6836d5a`](https://github.com/alwaysmeticulous/meticulous/commit/6836d5a2afbf41c60a27fe4e07ff29121bc555cd)]:
  - @alwaysmeticulous/client@2.333.0

## 2.332.0

### Patch Changes

- [#12744](https://github.com/alwaysmeticulous/meticulous/pull/12744) [`17f9a02`](https://github.com/alwaysmeticulous/meticulous/commit/17f9a02440c6f7c83f8f6ba1901ce7332fd1c1a7) Thanks [@OCzarnecki](https://github.com/OCzarnecki)! - Show a progress bar while streaming and inflating tar deployments. `streamDownloadAndInflateTar` now accepts a `progressBar`, and `createDownloadProgressBar` builds one that several concurrent downloads can share so a chunked deployment renders as a single aggregate bar.

- Updated dependencies [[`c403e95`](https://github.com/alwaysmeticulous/meticulous/commit/c403e9599fb890e205c15d08174a06b0644f1c94), [`b7dde7f`](https://github.com/alwaysmeticulous/meticulous/commit/b7dde7f8f95bddb959fe548610762864dd67f63d), [`b7dde7f`](https://github.com/alwaysmeticulous/meticulous/commit/b7dde7f8f95bddb959fe548610762864dd67f63d), [`3624196`](https://github.com/alwaysmeticulous/meticulous/commit/362419699ae036afb7195cc0e47c972df2210b4d), [`a6943e7`](https://github.com/alwaysmeticulous/meticulous/commit/a6943e7d1519193a2958a3129091f6bc80abe8a4), [`2f7c1ef`](https://github.com/alwaysmeticulous/meticulous/commit/2f7c1ef0692096323d0e74587c8fb1f798c62432), [`2f7c1ef`](https://github.com/alwaysmeticulous/meticulous/commit/2f7c1ef0692096323d0e74587c8fb1f798c62432), [`65a40b1`](https://github.com/alwaysmeticulous/meticulous/commit/65a40b11a270fd5acfad66d6418140dee1426f10)]:
  - @alwaysmeticulous/client@2.332.0
  - @alwaysmeticulous/api@2.332.0
  - @alwaysmeticulous/common@2.332.0

## 2.331.2

### Patch Changes

- Updated dependencies [[`be6e14a`](https://github.com/alwaysmeticulous/meticulous/commit/be6e14aeee646706157e728d1fbf325e659ef23d), [`be6e14a`](https://github.com/alwaysmeticulous/meticulous/commit/be6e14aeee646706157e728d1fbf325e659ef23d)]:
  - @alwaysmeticulous/client@2.331.2

## 2.331.1

### Patch Changes

- Updated dependencies [[`c7a028b`](https://github.com/alwaysmeticulous/meticulous/commit/c7a028b28300ee2e4cef43a9a2b396828b3f76c0)]:
  - @alwaysmeticulous/client@2.331.1

## 2.331.0

### Patch Changes

- [#12557](https://github.com/alwaysmeticulous/meticulous/pull/12557) [`01ba449`](https://github.com/alwaysmeticulous/meticulous/commit/01ba44963548266ac3b2b9627e23fbaf92154807) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - `getOrFetchReplayArchive` now throws a `ReplayHasNoArtifactsError` (exported alongside an `isReplayHasNoArtifactsError` guard) when a replay has no artifacts to download, rather than a generic error saying the replay may be invalid. A replay that failed, timed out, or has not finished running never uploaded artifacts, so this is an ordinary state that callers processing many replays can now single out and skip.

- Updated dependencies [[`819647c`](https://github.com/alwaysmeticulous/meticulous/commit/819647c71df1e983a33a1e75f00dbd7d34c7c883), [`cf1dc40`](https://github.com/alwaysmeticulous/meticulous/commit/cf1dc4061871eeb3bd14bb085743fdb7b084e3e7), [`5f64efb`](https://github.com/alwaysmeticulous/meticulous/commit/5f64efb034e5880e5f78164a974389b54d616061)]:
  - @alwaysmeticulous/client@2.331.0
  - @alwaysmeticulous/common@2.326.0

## 2.330.0

### Patch Changes

- Updated dependencies [[`4300670`](https://github.com/alwaysmeticulous/meticulous/commit/43006703e6c4da1cc646bfe2cd6e501882f36daf), [`f3f3a5c`](https://github.com/alwaysmeticulous/meticulous/commit/f3f3a5caac23c71252b66df2898fd889fc549d70)]:
  - @alwaysmeticulous/client@2.330.0
  - @alwaysmeticulous/common@2.326.0

## 2.328.0

### Patch Changes

- Updated dependencies [[`bc8ff00`](https://github.com/alwaysmeticulous/meticulous/commit/bc8ff00296dbee5ee25386a1b9b7b1252dfca8b9), [`4fb60b8`](https://github.com/alwaysmeticulous/meticulous/commit/4fb60b8d04fa0f122609efe3ab99a4462ca83f27), [`6a97671`](https://github.com/alwaysmeticulous/meticulous/commit/6a976713186d6592cdc1867d6451328cb51870cd), [`77b0b49`](https://github.com/alwaysmeticulous/meticulous/commit/77b0b49662720e5a7fb459cb73e306915b7da6b5)]:
  - @alwaysmeticulous/client@2.328.0

## 2.327.0

### Patch Changes

- Updated dependencies [[`18f08df`](https://github.com/alwaysmeticulous/meticulous/commit/18f08df1169dadd792e1b20308e092e5611a2c79), [`ea7d1b4`](https://github.com/alwaysmeticulous/meticulous/commit/ea7d1b40ec04a6e876d9312e8d2385dc619c4e93)]:
  - @alwaysmeticulous/api@2.327.0
  - @alwaysmeticulous/client@2.327.0
  - @alwaysmeticulous/common@2.326.0

## 2.326.0

### Patch Changes

- [#12083](https://github.com/alwaysmeticulous/meticulous/pull/12083) [`f1c9afa`](https://github.com/alwaysmeticulous/meticulous/commit/f1c9afaf7d88f35487ed7e625dccebc930a90ee2) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Increase the default `totalTimeoutInMs` for `streamDownloadAndExtractTar` from 10 minutes to 60 minutes so large Chrome-for-Testing archives can finish downloading on slower links.

- Updated dependencies [[`00066d3`](https://github.com/alwaysmeticulous/meticulous/commit/00066d3f830390c2df1227044bc172789abba7da), [`e369a5a`](https://github.com/alwaysmeticulous/meticulous/commit/e369a5af5f90fca48bdfdd7adecc7908bd7472d3), [`d4b5a1e`](https://github.com/alwaysmeticulous/meticulous/commit/d4b5a1e52e37e5ff6e20a7dba7f6894285ce7f3b), [`84feae7`](https://github.com/alwaysmeticulous/meticulous/commit/84feae7f6b335a4445206b6c17a7168cbbcfded2), [`04c8bc7`](https://github.com/alwaysmeticulous/meticulous/commit/04c8bc7258c2ea2055651e029b6ee5d762d87a0b), [`c810f6f`](https://github.com/alwaysmeticulous/meticulous/commit/c810f6f58ae213f9d3d878f3f9f9c2bcfa9b94a5), [`f1c9afa`](https://github.com/alwaysmeticulous/meticulous/commit/f1c9afaf7d88f35487ed7e625dccebc930a90ee2), [`88d0868`](https://github.com/alwaysmeticulous/meticulous/commit/88d086862afbf39bb24f798566ca67981220b12b), [`e31cd70`](https://github.com/alwaysmeticulous/meticulous/commit/e31cd700185109bf0591167fa0a28c7dfda25742), [`ac2e48b`](https://github.com/alwaysmeticulous/meticulous/commit/ac2e48b1b28f3c3fa361d31e4aaa3582ffb96055), [`bc5e33d`](https://github.com/alwaysmeticulous/meticulous/commit/bc5e33df47f22fc88fe956b4c1202163dc4fa813), [`bca9805`](https://github.com/alwaysmeticulous/meticulous/commit/bca980587b44e428c9a4f5c3e84b9af1ee9041c7), [`654b4c5`](https://github.com/alwaysmeticulous/meticulous/commit/654b4c5bfac3bd4c94c63eaecf804b1231980c97), [`abd232d`](https://github.com/alwaysmeticulous/meticulous/commit/abd232db2372fa03babc4cda95f683256e116053), [`cbb227c`](https://github.com/alwaysmeticulous/meticulous/commit/cbb227c3fe7df7fa4d01f02b4b425fb012c1b62b)]:
  - @alwaysmeticulous/client@2.326.0
  - @alwaysmeticulous/common@2.326.0
  - @alwaysmeticulous/api@2.326.0

## 2.325.0

### Patch Changes

- [#12021](https://github.com/alwaysmeticulous/meticulous/pull/12021) [`8e26cb9`](https://github.com/alwaysmeticulous/meticulous/commit/8e26cb9de09cdd8c90db9b1c187c87fd3becf913) Thanks [@calebgcc](https://github.com/calebgcc)! - `meticulous download replay` now also fetches the replay's `app-container-logs.ndjson` when one exists. Most replays have no such artifact, and the server omits the key entirely in that case, so the download is unchanged for them. `getReplayV3DownloadUrls` gains an opt-in `includeAppContainerLogs` option for callers that want the artifact located.

- Updated dependencies [[`9944e6b`](https://github.com/alwaysmeticulous/meticulous/commit/9944e6b493fbc23f6b8ce1158e97696fc215e669), [`575bd1b`](https://github.com/alwaysmeticulous/meticulous/commit/575bd1be1294293df9890cfcf958697b5c819018), [`8e26cb9`](https://github.com/alwaysmeticulous/meticulous/commit/8e26cb9de09cdd8c90db9b1c187c87fd3becf913)]:
  - @alwaysmeticulous/client@2.325.0
  - @alwaysmeticulous/common@2.324.0

## 2.324.0

### Patch Changes

- Updated dependencies [[`71dae8b`](https://github.com/alwaysmeticulous/meticulous/commit/71dae8b638e96c9c8f0c642f79df2c89ceb4b4ea), [`c93b469`](https://github.com/alwaysmeticulous/meticulous/commit/c93b4698a4d77668910f140e9e69b3e53c601dbf), [`b89a9e8`](https://github.com/alwaysmeticulous/meticulous/commit/b89a9e82013b34552b044443b80e65c297f8c487), [`2f1c1cc`](https://github.com/alwaysmeticulous/meticulous/commit/2f1c1cc6dce21dd4ac39b58936ed0993e944e1f5), [`daf7259`](https://github.com/alwaysmeticulous/meticulous/commit/daf72590468aee89a73dea858d003efe41385b75), [`73ee2cd`](https://github.com/alwaysmeticulous/meticulous/commit/73ee2cd3f19e577f1f054de45c838b3780ea1998), [`297a0f5`](https://github.com/alwaysmeticulous/meticulous/commit/297a0f57c2acbb26e48c8f346b463f240212941f), [`b1f6156`](https://github.com/alwaysmeticulous/meticulous/commit/b1f61565c15626c704e6892cab658c4059785297), [`71dae8b`](https://github.com/alwaysmeticulous/meticulous/commit/71dae8b638e96c9c8f0c642f79df2c89ceb4b4ea), [`4002026`](https://github.com/alwaysmeticulous/meticulous/commit/4002026f54633115bdee622980790c66f7e2f57d), [`f51f89a`](https://github.com/alwaysmeticulous/meticulous/commit/f51f89ad7775dbee23e9d33cb26e5f0500e5c1ba), [`f907b09`](https://github.com/alwaysmeticulous/meticulous/commit/f907b0921c2d11f9d11205b8dca160e163d2e99b), [`b1f6156`](https://github.com/alwaysmeticulous/meticulous/commit/b1f61565c15626c704e6892cab658c4059785297)]:
  - @alwaysmeticulous/client@2.324.0
  - @alwaysmeticulous/common@2.324.0
  - @alwaysmeticulous/api@2.324.0

## 2.323.0

### Patch Changes

- Updated dependencies [[`583b59c`](https://github.com/alwaysmeticulous/meticulous/commit/583b59c9d32fa3c21575765f8475a00f315d7b1d), [`a579631`](https://github.com/alwaysmeticulous/meticulous/commit/a579631e702203e78c81435b43162efec60893cf), [`15c3c0a`](https://github.com/alwaysmeticulous/meticulous/commit/15c3c0a1d173992db7963bf7f6bfc00831d26157), [`4c2c367`](https://github.com/alwaysmeticulous/meticulous/commit/4c2c367837bd717fcaa471730b3ac8c9224766d8), [`0ef2f27`](https://github.com/alwaysmeticulous/meticulous/commit/0ef2f27855381b29551b3f7b90ac92b6ed03e92d), [`672e710`](https://github.com/alwaysmeticulous/meticulous/commit/672e710e504b843d84ea0dae85612390b2b0ad26), [`fed0068`](https://github.com/alwaysmeticulous/meticulous/commit/fed00687ed753102ecaad6e5f5aabbf089e5e9f1), [`54741e1`](https://github.com/alwaysmeticulous/meticulous/commit/54741e1ab73a0e2ffa40e59eb7a0f8340b309095), [`2c15475`](https://github.com/alwaysmeticulous/meticulous/commit/2c15475d9661cd496699f07901fd487800b717d1), [`8346ef7`](https://github.com/alwaysmeticulous/meticulous/commit/8346ef7ff80d1e24f1ce692a61789083a0cb187e), [`3abdf06`](https://github.com/alwaysmeticulous/meticulous/commit/3abdf06b85ef1b9d054b54ab500c6462a4556c3c)]:
  - @alwaysmeticulous/client@2.323.0
  - @alwaysmeticulous/common@2.323.0
  - @alwaysmeticulous/api@2.323.0

## 2.322.0

### Patch Changes

- Updated dependencies [[`57c6f62`](https://github.com/alwaysmeticulous/meticulous/commit/57c6f6231fee758b3598d7e961d6422dbfb22b56)]:
  - @alwaysmeticulous/client@2.322.0

## 2.321.0

### Patch Changes

- Updated dependencies [[`3529e08`](https://github.com/alwaysmeticulous/meticulous/commit/3529e081dc13602a463e3d47c64b674316777722), [`064702f`](https://github.com/alwaysmeticulous/meticulous/commit/064702f02963eff44863ea6676c015e60e5276c1), [`b5b2c6b`](https://github.com/alwaysmeticulous/meticulous/commit/b5b2c6ba1b85d3e5c8090802b9c947bcb98a5734), [`3096d56`](https://github.com/alwaysmeticulous/meticulous/commit/3096d56bbb7341fd2af918050bf59496b9a57e28)]:
  - @alwaysmeticulous/api@2.321.0
  - @alwaysmeticulous/common@2.321.0
  - @alwaysmeticulous/client@2.321.0

## 2.320.0

### Patch Changes

- Updated dependencies [[`70bac9c`](https://github.com/alwaysmeticulous/meticulous/commit/70bac9c3859ae034b3acccc059323cdc313b1873)]:
  - @alwaysmeticulous/client@2.320.0

## 2.319.0

### Patch Changes

- Updated dependencies [[`539f672`](https://github.com/alwaysmeticulous/meticulous/commit/539f672e598db9270ac5014dc43632a08b827fa5), [`46fce61`](https://github.com/alwaysmeticulous/meticulous/commit/46fce6165d356e006bd432c16c194034cce4b7c9), [`4bc27fe`](https://github.com/alwaysmeticulous/meticulous/commit/4bc27fed7e2e3b837cb10738dd9e4df5754e3a2b)]:
  - @alwaysmeticulous/client@2.319.0
  - @alwaysmeticulous/api@2.319.0
  - @alwaysmeticulous/common@2.310.0

## 2.318.0

### Patch Changes

- [#11520](https://github.com/alwaysmeticulous/meticulous/pull/11520) [`4683ec6`](https://github.com/alwaysmeticulous/meticulous/commit/4683ec6e7d3899395bf5a75e4f742096b212485f) Thanks [@linpengzhang](https://github.com/linpengzhang)! - `streamDownloadAndInflateTar` now resolves to an `InflateTarDownloadStats` object (`compressedBytes`, `inflatedBytes`, `inflateMs`) describing the successful attempt, instead of resolving to `void`. Existing callers that ignore the resolved value are unaffected.

  Inflation runs synchronously on the main thread, so comparing `inflateMs` against the call's wall-clock duration distinguishes a network-bound download from a decompression-bound one. Meticulous uses this to attribute the time each test run chunk spends fetching an uploaded deployment bundle.

- Updated dependencies [[`8e70c70`](https://github.com/alwaysmeticulous/meticulous/commit/8e70c70c295cf5f34374a19b218b0711dd2ad260), [`d9267a0`](https://github.com/alwaysmeticulous/meticulous/commit/d9267a01c67a677f21f1d7e3dcdf4936633d6616)]:
  - @alwaysmeticulous/client@2.318.0

## 2.316.1

### Patch Changes

- Updated dependencies [[`4fa92e5`](https://github.com/alwaysmeticulous/meticulous/commit/4fa92e5017b750814239ecf2d10443b9dfd560ba), [`ee12bbe`](https://github.com/alwaysmeticulous/meticulous/commit/ee12bbea3fa268e30ac6bf6d335fbef694ee3287)]:
  - @alwaysmeticulous/client@2.316.1

## 2.316.0

### Patch Changes

- Updated dependencies [[`b20dc05`](https://github.com/alwaysmeticulous/meticulous/commit/b20dc05866f60875b8589e4e8ac7837c07da542c), [`80151d6`](https://github.com/alwaysmeticulous/meticulous/commit/80151d63704a7acae0c157d112cb39825c1ce287), [`6ba0dd6`](https://github.com/alwaysmeticulous/meticulous/commit/6ba0dd62bc7cba90c344e80b6167a2c1c3ee9e56), [`777bfaf`](https://github.com/alwaysmeticulous/meticulous/commit/777bfaf0c3c169a367b3bba7244973023a2908f3), [`061d6fb`](https://github.com/alwaysmeticulous/meticulous/commit/061d6fb0038caa690245acbbbe66248fe9386bef)]:
  - @alwaysmeticulous/client@2.316.0
  - @alwaysmeticulous/common@2.310.0

## 2.315.0

### Patch Changes

- Updated dependencies [[`62f456b`](https://github.com/alwaysmeticulous/meticulous/commit/62f456b0587d1fbed430e532b25bfabd7e2a4c93), [`e021d1c`](https://github.com/alwaysmeticulous/meticulous/commit/e021d1c4d587c629f1d67a5deb85bb6243608505), [`95053ea`](https://github.com/alwaysmeticulous/meticulous/commit/95053ea5c096a25076452e32ac9e8b07f8ce3fe7), [`5931dfd`](https://github.com/alwaysmeticulous/meticulous/commit/5931dfd6fd798e1a45cf5f507005e71e9018396f), [`f3c5e3b`](https://github.com/alwaysmeticulous/meticulous/commit/f3c5e3b77edd8cd1cf9de3c1e28c308a86247a45)]:
  - @alwaysmeticulous/client@2.315.0
  - @alwaysmeticulous/common@2.310.0

## 2.314.0

### Patch Changes

- Updated dependencies [[`21b5979`](https://github.com/alwaysmeticulous/meticulous/commit/21b59793a2e0819f70062b544879abae43b023c9)]:
  - @alwaysmeticulous/client@2.314.0

## 2.313.1

### Patch Changes

- Updated dependencies [[`47f4c67`](https://github.com/alwaysmeticulous/meticulous/commit/47f4c6784db1ef66a2a11a8806549909d38c227d)]:
  - @alwaysmeticulous/client@2.313.1

## 2.313.0

### Patch Changes

- [#11270](https://github.com/alwaysmeticulous/meticulous/pull/11270) [`021af14`](https://github.com/alwaysmeticulous/meticulous/commit/021af14acacf4e34df568ac1058bc61b21611a7c) Thanks [@datadog-official](https://github.com/apps/datadog-official)! - Raise the minimum Axios version to 1.18.1 to include the latest security fixes.

- Updated dependencies [[`b72db94`](https://github.com/alwaysmeticulous/meticulous/commit/b72db94c764ca46ee0bd2d71fe5b4c2e9a0ef05f), [`3eaa104`](https://github.com/alwaysmeticulous/meticulous/commit/3eaa10473902958c66bc903bb98c3ad35bd10f6b), [`474ad7e`](https://github.com/alwaysmeticulous/meticulous/commit/474ad7eaa1d2a4c072305af9e6ae8b419dd19046), [`474ad7e`](https://github.com/alwaysmeticulous/meticulous/commit/474ad7eaa1d2a4c072305af9e6ae8b419dd19046)]:
  - @alwaysmeticulous/client@2.313.0

## 2.312.0

### Patch Changes

- Updated dependencies [[`d1ba630`](https://github.com/alwaysmeticulous/meticulous/commit/d1ba63009cdcb1227f9bdfe03af27a87ca7f819b), [`a45a77f`](https://github.com/alwaysmeticulous/meticulous/commit/a45a77f8157baa074cea216cdb9c620066750187), [`2b3c422`](https://github.com/alwaysmeticulous/meticulous/commit/2b3c422c47804ec7adfa79b4375c6bda7887c73c)]:
  - @alwaysmeticulous/client@2.312.0
  - @alwaysmeticulous/api@2.312.0
  - @alwaysmeticulous/common@2.310.0

## 2.311.0

### Patch Changes

- Updated dependencies [[`7803a09`](https://github.com/alwaysmeticulous/meticulous/commit/7803a0993df1757f7cac69813630f16744fe9b91), [`7803a09`](https://github.com/alwaysmeticulous/meticulous/commit/7803a0993df1757f7cac69813630f16744fe9b91), [`eeb76d2`](https://github.com/alwaysmeticulous/meticulous/commit/eeb76d2d381179852f572e54f99a0d644dcd3770)]:
  - @alwaysmeticulous/client@2.311.0

## 2.310.0

### Patch Changes

- Updated dependencies [[`2e0a336`](https://github.com/alwaysmeticulous/meticulous/commit/2e0a336a9366dc0bb81a3d18e4c577a6a6a4261b), [`7ee1f36`](https://github.com/alwaysmeticulous/meticulous/commit/7ee1f361af4bcc76a3a1da96c216c658cf992594), [`bc65ecf`](https://github.com/alwaysmeticulous/meticulous/commit/bc65ecf98fd34887ed2d76c8cc1f22d5bb7ec882), [`bc65ecf`](https://github.com/alwaysmeticulous/meticulous/commit/bc65ecf98fd34887ed2d76c8cc1f22d5bb7ec882), [`b22d975`](https://github.com/alwaysmeticulous/meticulous/commit/b22d9752538e6efdbfe74a14c002e61764c9fb0e), [`0d35d4d`](https://github.com/alwaysmeticulous/meticulous/commit/0d35d4d136ea4b0d5a7c0395189203e5831b6081), [`c500bb7`](https://github.com/alwaysmeticulous/meticulous/commit/c500bb70a38d0d019727e30f7613a6305a0c01ca)]:
  - @alwaysmeticulous/client@2.310.0
  - @alwaysmeticulous/api@2.310.0
  - @alwaysmeticulous/common@2.310.0

## 2.308.0

### Patch Changes

- Updated dependencies [[`2df15a2`](https://github.com/alwaysmeticulous/meticulous/commit/2df15a295f6cce4e60754bba7ca4efc2c9dcaa37), [`2df15a2`](https://github.com/alwaysmeticulous/meticulous/commit/2df15a295f6cce4e60754bba7ca4efc2c9dcaa37)]:
  - @alwaysmeticulous/client@2.308.0

## 2.307.0

### Patch Changes

- Updated dependencies [[`73b0b40`](https://github.com/alwaysmeticulous/meticulous/commit/73b0b401960bdd2e5f7b87aa3ac8d8f05f6f156e), [`09610cb`](https://github.com/alwaysmeticulous/meticulous/commit/09610cb51b85bc763123b537917a19e04d09aa10), [`55d7f95`](https://github.com/alwaysmeticulous/meticulous/commit/55d7f95265d434d2d01eae40589e7307f9110492), [`6944922`](https://github.com/alwaysmeticulous/meticulous/commit/6944922494b099622db8dfbe12f93ce8cf755a9b)]:
  - @alwaysmeticulous/client@2.307.0
  - @alwaysmeticulous/api@2.307.0
  - @alwaysmeticulous/common@2.301.0

## 2.306.0

### Patch Changes

- Updated dependencies [[`c9dfd16`](https://github.com/alwaysmeticulous/meticulous/commit/c9dfd16bf6114470782e73362989fe9c97c2698f), [`7c90bbd`](https://github.com/alwaysmeticulous/meticulous/commit/7c90bbddf757fae6a4d3d0c514b4ef79214cb4dd), [`d493a2a`](https://github.com/alwaysmeticulous/meticulous/commit/d493a2a6fe7e931f09b32e8dbfe4b191aa103cab)]:
  - @alwaysmeticulous/client@2.306.0
  - @alwaysmeticulous/api@2.306.0
  - @alwaysmeticulous/common@2.301.0

## 2.305.0

### Patch Changes

- Updated dependencies [[`ec6ab46`](https://github.com/alwaysmeticulous/meticulous/commit/ec6ab46b9685d8cb10dbb7bfac7442897a2caa57)]:
  - @alwaysmeticulous/client@2.305.0
  - @alwaysmeticulous/common@2.301.0

## 2.304.0

### Patch Changes

- Updated dependencies [[`879b04e`](https://github.com/alwaysmeticulous/meticulous/commit/879b04eac5966890f2b0d6f2aabf1ae139782f8d), [`ae26bff`](https://github.com/alwaysmeticulous/meticulous/commit/ae26bff26f73209ff0ea4fca2b014d094be344d6), [`950002e`](https://github.com/alwaysmeticulous/meticulous/commit/950002e88fa27063fb1cb3d631052cbfd6dbd8bb)]:
  - @alwaysmeticulous/client@2.304.0

## 2.303.1

### Patch Changes

- Updated dependencies [[`5ae77f3`](https://github.com/alwaysmeticulous/meticulous/commit/5ae77f305b7cbd59174f7e5e73c454ece794099f)]:
  - @alwaysmeticulous/client@2.303.1
  - @alwaysmeticulous/common@2.301.0

## 2.302.0

### Patch Changes

- Updated dependencies [[`132ce89`](https://github.com/alwaysmeticulous/meticulous/commit/132ce893095bc0eb89abb000ae4982f3fed85355), [`d46e16b`](https://github.com/alwaysmeticulous/meticulous/commit/d46e16b439be7b82baa824ab78475c1bf7631659), [`d46e16b`](https://github.com/alwaysmeticulous/meticulous/commit/d46e16b439be7b82baa824ab78475c1bf7631659), [`41ae1dd`](https://github.com/alwaysmeticulous/meticulous/commit/41ae1dd2a01114677015abfbe905192b46aea471), [`d78f1a9`](https://github.com/alwaysmeticulous/meticulous/commit/d78f1a9f54461825700ffff970ddb0bf77c8da67)]:
  - @alwaysmeticulous/client@2.302.0
  - @alwaysmeticulous/common@2.301.0

## 2.301.0

### Patch Changes

- Updated dependencies [[`230db8c`](https://github.com/alwaysmeticulous/meticulous/commit/230db8ce6628ac7728497fe4f10d2e3d25387b5f)]:
  - @alwaysmeticulous/client@2.301.0
  - @alwaysmeticulous/common@2.301.0
  - @alwaysmeticulous/api@2.301.0

## 2.300.0

### Patch Changes

- Updated dependencies [[`df7aad6`](https://github.com/alwaysmeticulous/meticulous/commit/df7aad61870c8d6a1a64daa62f444256c78b7740), [`48a8d66`](https://github.com/alwaysmeticulous/meticulous/commit/48a8d66d22964c2d5ec40f1899a2587458399b5d)]:
  - @alwaysmeticulous/api@2.300.0
  - @alwaysmeticulous/common@2.300.0
  - @alwaysmeticulous/client@2.300.0

## 2.299.0

### Patch Changes

- [#10298](https://github.com/alwaysmeticulous/meticulous/pull/10298) [`184a84e`](https://github.com/alwaysmeticulous/meticulous/commit/184a84e9128b8db17853bd5b61c9cf851148212e) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Fix `coverage-only` test run download scope to include `coverage-stats.json` (and `coverage-stats.pr.json` for `coverage-pr-only`).

- [#10371](https://github.com/alwaysmeticulous/meticulous/pull/10371) [`ae52f77`](https://github.com/alwaysmeticulous/meticulous/commit/ae52f77bf4b3541da7c2eeb6fa10345c660d0c2c) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Improvements to replay downloading

- Updated dependencies [[`4406b07`](https://github.com/alwaysmeticulous/meticulous/commit/4406b07d938d31583e87e80c3a7d3da658e695ce), [`ae52f77`](https://github.com/alwaysmeticulous/meticulous/commit/ae52f77bf4b3541da7c2eeb6fa10345c660d0c2c)]:
  - @alwaysmeticulous/client@2.299.0
  - @alwaysmeticulous/common@2.299.0

## 2.298.0

### Patch Changes

- Updated dependencies [[`5f5122a`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/5f5122a7e69d2f0b80dfb26bf883acc9e5e3743d), [`27df430`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/27df430046651864302df98d548a8a91df069521)]:
  - @alwaysmeticulous/client@2.298.0
  - @alwaysmeticulous/common@2.298.0

## 2.297.1

### Patch Changes

- Updated dependencies [[`142a03f`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/142a03f40c4c535014b01c65cbf0a2ab4f4f0240)]:
  - @alwaysmeticulous/client@2.297.1

## 2.297.0

### Patch Changes

- Updated dependencies [[`9f22143`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/9f2214326c94005c9be6a058eacf52226b81fb55)]:
  - @alwaysmeticulous/client@2.297.0
  - @alwaysmeticulous/api@2.297.0
  - @alwaysmeticulous/common@2.293.0

## 2.296.0

### Patch Changes

- Updated dependencies [[`bfee3f0`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/bfee3f0e146549ecfd652e58e628a5a45fa4c0f4)]:
  - @alwaysmeticulous/client@2.296.0

## 2.295.0

### Patch Changes

- Updated dependencies [[`2a9e978`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/2a9e9785875d48311e0bcbb03167a1fddbe44be0)]:
  - @alwaysmeticulous/api@2.295.0
  - @alwaysmeticulous/common@2.293.0
  - @alwaysmeticulous/client@2.295.0

## 2.294.0

### Patch Changes

- Updated dependencies [[`b1e7f49`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/b1e7f498c93575b339e90c1d41e0f144f73daffb)]:
  - @alwaysmeticulous/api@2.294.0
  - @alwaysmeticulous/common@2.293.0
  - @alwaysmeticulous/client@2.294.0

## 2.293.1

### Patch Changes

- Updated dependencies [[`fd3f997`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/fd3f997d816df92aba010834e1da79383dbb62a9)]:
  - @alwaysmeticulous/client@2.293.1

## 2.293.0

### Minor Changes

- [#1219](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1219) [`762b5c7`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/762b5c7aa30b9f031164b5fb1594d79d313a5ce4) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - feat(cli): add agent JS coverage commands and resolve test runs by commit

### Patch Changes

- Updated dependencies [[`762b5c7`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/762b5c7aa30b9f031164b5fb1594d79d313a5ce4), [`762b5c7`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/762b5c7aa30b9f031164b5fb1594d79d313a5ce4)]:
  - @alwaysmeticulous/client@2.293.0
  - @alwaysmeticulous/common@2.293.0
  - @alwaysmeticulous/api@2.293.0

## 2.292.1

### Patch Changes

- Updated dependencies [[`a5d44cc`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/a5d44cc0339c1609ab9c3b529a57d1bddce3d74f)]:
  - @alwaysmeticulous/api@2.292.1
  - @alwaysmeticulous/client@2.292.1
  - @alwaysmeticulous/common@2.290.3

## 2.292.0

### Patch Changes

- Updated dependencies [[`654879d`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/654879d3b68ccd9a63d65ce5e16c100279dbd6ec)]:
  - @alwaysmeticulous/api@2.292.0
  - @alwaysmeticulous/client@2.292.0
  - @alwaysmeticulous/common@2.290.3

## 2.291.2

### Patch Changes

- Updated dependencies [[`5dcad4e`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/5dcad4ee98e0ba43943f709f8d9205fb934f8a5b)]:
  - @alwaysmeticulous/api@2.291.2
  - @alwaysmeticulous/common@2.290.3
  - @alwaysmeticulous/client@2.291.2

## 2.291.0

### Patch Changes

- Updated dependencies [[`a3fc01f`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/a3fc01fdb82cbe659c1e0969b4ab7a4d237fa04b)]:
  - @alwaysmeticulous/client@2.291.0

## 2.290.3

### Patch Changes

- Updated dependencies [[`09b9e8b`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/09b9e8bcd3b613fac3afcf778365d63051d8e557)]:
  - @alwaysmeticulous/common@2.290.3
  - @alwaysmeticulous/client@2.290.3

## 2.290.2

### Patch Changes

- Updated dependencies [[`d34feed`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/d34feed457cb7200f0deb98c64f239f144b9119f)]:
  - @alwaysmeticulous/api@2.290.2
  - @alwaysmeticulous/client@2.290.2
  - @alwaysmeticulous/common@2.287.1

## 2.290.0

### Patch Changes

- Updated dependencies [[`a1b7cbe`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/a1b7cbe49fae94621b9a2c9542c8d30cfbc06919)]:
  - @alwaysmeticulous/api@2.290.0
  - @alwaysmeticulous/client@2.290.0
  - @alwaysmeticulous/common@2.287.1

## 2.289.2

### Patch Changes

- Updated dependencies [[`8731225`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/8731225adb4cf22c9d1341972583931369c17882)]:
  - @alwaysmeticulous/client@2.289.2

## 2.289.1

### Patch Changes

- Updated dependencies [[`c22df85`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/c22df8563fd645f56149c1fae68a3e53e17f7fef)]:
  - @alwaysmeticulous/api@2.289.1
  - @alwaysmeticulous/client@2.289.1
  - @alwaysmeticulous/common@2.287.1

## 2.289.0

### Minor Changes

- [#1188](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1188) [`3052822`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/3052822a4684a866f4feba10129757839c0ce844) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - fix(debug-replay-diff): make pruned/urlless replay assets non-fatal

### Patch Changes

- Updated dependencies [[`966e0b0`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/966e0b0e110442a552aa0937c0570db7defd38a8)]:
  - @alwaysmeticulous/client@2.289.0

## 2.288.2

### Patch Changes

- Updated dependencies [[`f4d81ea`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/f4d81eaca1ad45e0d9366d9021492cb1e5c2b323)]:
  - @alwaysmeticulous/api@2.288.2
  - @alwaysmeticulous/client@2.288.2
  - @alwaysmeticulous/common@2.287.1

## 2.288.1

### Patch Changes

- [#1183](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1183) [`4e97f21`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/4e97f216670021a925f8beac64657985180a6edc) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Fix replay download crash when the `download-urls` response includes the new nested `customCheckSnapshots` key. The download helper assumed every unrecognised top-level key was a flat `S3Location`, so the nested key caused `downloadAndExtractFile(undefined, ...)` -> `new URL(undefined)` (`ERR_INVALID_URL`), breaking all snapshotted-asset replay downloads. `customCheckSnapshots` is now excluded from the flat-artifact loop, the loop defensively skips any key without a top-level `signedUrl`, and the SDK type now declares `customCheckSnapshots`.

- Updated dependencies [[`4e97f21`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/4e97f216670021a925f8beac64657985180a6edc)]:
  - @alwaysmeticulous/client@2.288.1

## 2.288.0

### Patch Changes

- Updated dependencies [[`87dde72`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/87dde72040ec16638df12d3914c58a48f2d5a39b)]:
  - @alwaysmeticulous/api@2.288.0
  - @alwaysmeticulous/client@2.288.0
  - @alwaysmeticulous/common@2.287.1

## 2.287.1

### Patch Changes

- Updated dependencies [[`57dddad`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/57dddad0861feb9f0bfc8947621106298cfe36b7)]:
  - @alwaysmeticulous/common@2.287.1
  - @alwaysmeticulous/client@2.287.1

## 2.287.0

### Patch Changes

- [#1173](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1173) [`0716b8f`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/0716b8f47b220d306b12baba896bdb8d4c1db073) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Add new replay download scope

- Updated dependencies []:
  - @alwaysmeticulous/common@2.283.1

## 2.286.0

### Patch Changes

- Updated dependencies [[`66b4e0b`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/66b4e0b1699cc34b2387369e73939340599c5963)]:
  - @alwaysmeticulous/api@2.286.0
  - @alwaysmeticulous/client@2.286.0
  - @alwaysmeticulous/common@2.283.1

## 2.285.2

### Patch Changes

- Updated dependencies [[`7d62b67`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/7d62b6701defc5eefbd6cf82c55336a930047d71)]:
  - @alwaysmeticulous/api@2.285.2
  - @alwaysmeticulous/client@2.285.2
  - @alwaysmeticulous/common@2.283.1

## 2.285.1

### Patch Changes

- Updated dependencies [[`9b320d5`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/9b320d5f8702ceb25fa1a4a2c4858b713d1e7efe)]:
  - @alwaysmeticulous/api@2.285.1
  - @alwaysmeticulous/client@2.285.1
  - @alwaysmeticulous/common@2.283.1

## 2.285.0

### Patch Changes

- Updated dependencies [[`9054b12`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/9054b12895986720514eb19db4445165ce627d03)]:
  - @alwaysmeticulous/api@2.285.0
  - @alwaysmeticulous/client@2.285.0
  - @alwaysmeticulous/common@2.283.1

## 2.284.0

### Patch Changes

- Updated dependencies [[`60154f4`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/60154f4e5a901423bf28e3deb37f5a6164d83ad3)]:
  - @alwaysmeticulous/client@2.284.0

## 2.283.1

### Patch Changes

- [#1149](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1149) [`15ec7cc`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/15ec7cc7012bd641a80a140773c76f69c030daf0) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Patched a potential security vulnerability

- Updated dependencies [[`15ec7cc`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/15ec7cc7012bd641a80a140773c76f69c030daf0)]:
  - @alwaysmeticulous/client@2.283.1
  - @alwaysmeticulous/common@2.283.1
  - @alwaysmeticulous/api@2.283.1

## 2.283.0

### Patch Changes

- Updated dependencies [[`0806546`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/0806546254d3e63167b7406dc1cf8483a06c4003)]:
  - @alwaysmeticulous/client@2.283.0

## 2.282.0

### Minor Changes

- [#1141](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1141) [`670d0de`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/670d0de43e29329e403880c74b22eefb7c2cc879) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - debug-workspace: lean down agent workspaces and conditional CLAUDE.md

## 2.281.0

### Patch Changes

- Updated dependencies [[`f6f780e`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/f6f780ebd294643d3d0f659187af4b4e624477aa)]:
  - @alwaysmeticulous/client@2.281.0
