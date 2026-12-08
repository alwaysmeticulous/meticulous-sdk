# @alwaysmeticulous/sentry

## 3.18.0

### Patch Changes

- [#20735](https://github.com/alwaysmeticulous/meticulous/pull/20735) [`dd77e48`](https://github.com/alwaysmeticulous/meticulous/commit/dd77e48dc8fa100ae59d8924b29a525ae56d396c) Thanks [@narobertson42](https://github.com/narobertson42)! - The CLI bundle now includes workspace packages from their TypeScript sources, so unused code in their dependencies is tree-shaken. `dist/index.js` shrinks by about 2.3 MB (minified) and every command starts about 65 ms faster. `initSentry` no longer tries to register Sentry's ESM loader hook, which CommonJS programs never need.

- Updated dependencies [[`b4ba136`](https://github.com/alwaysmeticulous/meticulous/commit/b4ba1363b07231188be36c8197705dd948e275c2), [`b4ba136`](https://github.com/alwaysmeticulous/meticulous/commit/b4ba1363b07231188be36c8197705dd948e275c2)]:
  - @alwaysmeticulous/common@3.18.0

## 3.17.0

### Patch Changes

- Updated dependencies [[`9b6568d`](https://github.com/alwaysmeticulous/meticulous/commit/9b6568d3feea5e74bba372410665eb7c3356a65c), [`62ebdfb`](https://github.com/alwaysmeticulous/meticulous/commit/62ebdfbd4c0b09b5c8e73c751931de4715da418c), [`138b98c`](https://github.com/alwaysmeticulous/meticulous/commit/138b98cc68746fb715ff39167b94728c40ef63b6)]:
  - @alwaysmeticulous/common@3.17.0

## 3.16.0

### Patch Changes

- Updated dependencies [[`3a948ee`](https://github.com/alwaysmeticulous/meticulous/commit/3a948eee2284b2a3c458a47e38480791abce218e), [`d53d432`](https://github.com/alwaysmeticulous/meticulous/commit/d53d4323e041ce295f39ae155d22e3f203839e7e), [`7c892ee`](https://github.com/alwaysmeticulous/meticulous/commit/7c892ee19bb9a0eaea997afcf15a4230f7b93e48)]:
  - @alwaysmeticulous/common@3.16.0

## 3.12.0

### Patch Changes

- [#18549](https://github.com/alwaysmeticulous/meticulous/pull/18549) [`ed3ebcc`](https://github.com/alwaysmeticulous/meticulous/commit/ed3ebccee04e4c688ee32cef580bb5f6c1247ab3) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Remove secure tunnels. Meticulous no longer runs tests through a tunnel, and tunnel test runs were already rejected by the backend. `ci run-with-tunnel` (and its `run-all-tests-in-cloud` alias) and `ci start-tunnel` now fail straight away with migration guidance. `executeRemoteTestRun` and `TunnelData` are removed from `@alwaysmeticulous/remote-replay-launcher`, and `executeSecureTunnelTestRun` from `@alwaysmeticulous/client` / `@alwaysmeticulous/api`. Use `ci upload-assets` for static builds or `ci upload-container` for apps that need a server instead. The onboarding agents and docs shipped with `meticulous onboard` now recommend those.

- Updated dependencies [[`b1fad61`](https://github.com/alwaysmeticulous/meticulous/commit/b1fad616e14c04f1c3780937a240c760222a4b75), [`7ac7fff`](https://github.com/alwaysmeticulous/meticulous/commit/7ac7fff8549289a5cc96b94572977204c3b9ba95)]:
  - @alwaysmeticulous/common@3.12.0

## 3.9.0

### Patch Changes

- Updated dependencies [[`edc03ae`](https://github.com/alwaysmeticulous/meticulous/commit/edc03ae79409eb4e76d28317c867bed0a60b8511), [`b94a43e`](https://github.com/alwaysmeticulous/meticulous/commit/b94a43ee58672f8f5f25623ad875622693830d6a)]:
  - @alwaysmeticulous/common@3.9.0

## 3.8.0

### Patch Changes

- Updated dependencies [[`0a5a386`](https://github.com/alwaysmeticulous/meticulous/commit/0a5a386af577efebbc71583a13c70ffd7845e11a)]:
  - @alwaysmeticulous/common@3.8.0

## 3.7.0

### Patch Changes

- Updated dependencies [[`1816951`](https://github.com/alwaysmeticulous/meticulous/commit/18169516e72102ebbf6548cc41f7234568872be3)]:
  - @alwaysmeticulous/common@3.7.0

## 3.4.0

### Patch Changes

- Updated dependencies [[`431c0f2`](https://github.com/alwaysmeticulous/meticulous/commit/431c0f25d979dc83b4eecc1ff95a08f02f1adc22)]:
  - @alwaysmeticulous/common@3.4.0

## 3.3.0

### Patch Changes

- Updated dependencies [[`c74d9f9`](https://github.com/alwaysmeticulous/meticulous/commit/c74d9f922ad40d98e797576dd8750369cb62aff9)]:
  - @alwaysmeticulous/common@3.3.0

## 3.1.0

### Patch Changes

- Updated dependencies [[`1d8d246`](https://github.com/alwaysmeticulous/meticulous/commit/1d8d246cff84357a39e3636e7b10d6cc0df4525d)]:
  - @alwaysmeticulous/common@3.1.0

## 2.347.0

### Patch Changes

- Updated dependencies [[`0e6c244`](https://github.com/alwaysmeticulous/meticulous/commit/0e6c244478e7947d38f312b15c63693352db4a7a)]:
  - @alwaysmeticulous/common@2.347.0

## 2.343.0

### Patch Changes

- Updated dependencies [[`d3e4881`](https://github.com/alwaysmeticulous/meticulous/commit/d3e488113feffb7b4f7907d9e8c57182a3b29b5b)]:
  - @alwaysmeticulous/common@2.343.0

## 2.341.0

### Patch Changes

- Updated dependencies [[`03e7e22`](https://github.com/alwaysmeticulous/meticulous/commit/03e7e22f534d2b1ca7b1dcd3cb66fa73e7637ae8)]:
  - @alwaysmeticulous/common@2.341.0

## 2.338.0

### Patch Changes

- Updated dependencies [[`70c1858`](https://github.com/alwaysmeticulous/meticulous/commit/70c1858df2915bd3f19bb17b3976ac91b06aff85)]:
  - @alwaysmeticulous/common@2.338.0

## 2.336.0

### Patch Changes

- Updated dependencies [[`eae72ee`](https://github.com/alwaysmeticulous/meticulous/commit/eae72ee83b3e39a41ecef63fab4f9d9773a45f48)]:
  - @alwaysmeticulous/common@2.336.0

## 2.333.1

### Patch Changes

- [#12849](https://github.com/alwaysmeticulous/meticulous/pull/12849) [`a275471`](https://github.com/alwaysmeticulous/meticulous/commit/a275471c200f7bc0c63a1002d65cdfdf7681b3df) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - No-op patch release of every public package.

- Updated dependencies [[`a275471`](https://github.com/alwaysmeticulous/meticulous/commit/a275471c200f7bc0c63a1002d65cdfdf7681b3df)]:
  - @alwaysmeticulous/common@2.333.1

## 2.332.0

### Patch Changes

- Updated dependencies [[`a6943e7`](https://github.com/alwaysmeticulous/meticulous/commit/a6943e7d1519193a2958a3129091f6bc80abe8a4)]:
  - @alwaysmeticulous/common@2.332.0

## 2.326.0

### Patch Changes

- Updated dependencies [[`f1c9afa`](https://github.com/alwaysmeticulous/meticulous/commit/f1c9afaf7d88f35487ed7e625dccebc930a90ee2), [`e31cd70`](https://github.com/alwaysmeticulous/meticulous/commit/e31cd700185109bf0591167fa0a28c7dfda25742)]:
  - @alwaysmeticulous/common@2.326.0

## 2.324.0

### Patch Changes

- Updated dependencies [[`daf7259`](https://github.com/alwaysmeticulous/meticulous/commit/daf72590468aee89a73dea858d003efe41385b75)]:
  - @alwaysmeticulous/common@2.324.0

## 2.323.0

### Patch Changes

- Updated dependencies [[`54741e1`](https://github.com/alwaysmeticulous/meticulous/commit/54741e1ab73a0e2ffa40e59eb7a0f8340b309095), [`8346ef7`](https://github.com/alwaysmeticulous/meticulous/commit/8346ef7ff80d1e24f1ce692a61789083a0cb187e)]:
  - @alwaysmeticulous/common@2.323.0

## 2.321.0

### Patch Changes

- Updated dependencies [[`064702f`](https://github.com/alwaysmeticulous/meticulous/commit/064702f02963eff44863ea6676c015e60e5276c1)]:
  - @alwaysmeticulous/common@2.321.0

## 2.310.0

### Patch Changes

- Updated dependencies [[`0d35d4d`](https://github.com/alwaysmeticulous/meticulous/commit/0d35d4d136ea4b0d5a7c0395189203e5831b6081)]:
  - @alwaysmeticulous/common@2.310.0

## 2.301.0

### Patch Changes

- Updated dependencies [[`230db8c`](https://github.com/alwaysmeticulous/meticulous/commit/230db8ce6628ac7728497fe4f10d2e3d25387b5f)]:
  - @alwaysmeticulous/common@2.301.0

## 2.300.0

### Patch Changes

- Updated dependencies [[`df7aad6`](https://github.com/alwaysmeticulous/meticulous/commit/df7aad61870c8d6a1a64daa62f444256c78b7740)]:
  - @alwaysmeticulous/common@2.300.0

## 2.299.0

### Patch Changes

- Updated dependencies [[`ae52f77`](https://github.com/alwaysmeticulous/meticulous/commit/ae52f77bf4b3541da7c2eeb6fa10345c660d0c2c)]:
  - @alwaysmeticulous/common@2.299.0

## 2.298.0

### Patch Changes

- Updated dependencies [[`5f5122a`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/5f5122a7e69d2f0b80dfb26bf883acc9e5e3743d)]:
  - @alwaysmeticulous/common@2.298.0

## 2.293.0

### Minor Changes

- [#1219](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1219) [`762b5c7`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/762b5c7aa30b9f031164b5fb1594d79d313a5ce4) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - feat(cli): add agent JS coverage commands and resolve test runs by commit

### Patch Changes

- Updated dependencies [[`762b5c7`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/762b5c7aa30b9f031164b5fb1594d79d313a5ce4)]:
  - @alwaysmeticulous/common@2.293.0

## 2.290.3

### Patch Changes

- Updated dependencies [[`09b9e8b`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/09b9e8bcd3b613fac3afcf778365d63051d8e557)]:
  - @alwaysmeticulous/common@2.290.3

## 2.287.1

### Patch Changes

- Updated dependencies [[`57dddad`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/57dddad0861feb9f0bfc8947621106298cfe36b7)]:
  - @alwaysmeticulous/common@2.287.1

## 2.283.2

### Patch Changes

- [#1154](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1154) [`f3d6a9a`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/f3d6a9a15fe058614ee1ad9be13ec3c18165e874) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Add an option to disable Sentry

## 2.283.1

### Patch Changes

- [#1149](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1149) [`15ec7cc`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/15ec7cc7012bd641a80a140773c76f69c030daf0) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Patched a potential security vulnerability

- Updated dependencies [[`15ec7cc`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/15ec7cc7012bd641a80a140773c76f69c030daf0)]:
  - @alwaysmeticulous/common@2.283.1
