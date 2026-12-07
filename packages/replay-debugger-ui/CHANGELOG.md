# @alwaysmeticulous/replay-debugger-ui

## 3.17.0

### Patch Changes

- [#20585](https://github.com/alwaysmeticulous/meticulous/pull/20585) [`7ceaed1`](https://github.com/alwaysmeticulous/meticulous/commit/7ceaed182ae5961d1a39944e090236c436faad5f) Thanks [@narobertson42](https://github.com/narobertson42)! - The `replay --debugger` step-through UI is now built with Vite (React and Tailwind 4) into three static files (218 KB), replacing the Next.js static export (432 KB). It is served by Node's built-in `http` module on `127.0.0.1` instead of Express, which drops Express from the CLI bundle. The UI behaves the same; its violet accents follow Tailwind 4's palette.

- [#20720](https://github.com/alwaysmeticulous/meticulous/pull/20720) [`367f619`](https://github.com/alwaysmeticulous/meticulous/commit/367f619f51d89fef67a554bf90c98d5d48f5a44b) Thanks [@Genora51](https://github.com/Genora51)! - Refresh `replay --debugger` with Meticulous’s dark theme, a compact event timeline, and a dedicated view for the next event’s JSON. Each row makes clear whether its action plays that event or pauses before it. The full debugger state remains available on demand.

## 3.1.0

### Patch Changes

- [#15665](https://github.com/alwaysmeticulous/meticulous/pull/15665) [`c685691`](https://github.com/alwaysmeticulous/meticulous/commit/c685691f6ebec916c43a781d5d6377ebee3b9b87) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Bump next to 16.3.8 for CVE-2026-94483, CVE-2026-94484, CVE-2026-94485, CVE-2026-94543, CVE-2026-94544 and CVE-2026-94486.

## 2.349.0

### Patch Changes

- [#15266](https://github.com/alwaysmeticulous/meticulous/pull/15266) [`19806a2`](https://github.com/alwaysmeticulous/meticulous/commit/19806a29bcb4d383cdf35e50d6d2282ecb90b0a8) Thanks [@AlexKuhnle](https://github.com/AlexKuhnle)! - Bump next to 16.3.6 for GHSA-vcvr-r3jv-pc5j.

## 2.343.0

### Patch Changes

- [#14289](https://github.com/alwaysmeticulous/meticulous/pull/14289) [`f5dcffa`](https://github.com/alwaysmeticulous/meticulous/commit/f5dcffa319879fcc1f12a3e855ead2fa44866ba5) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - The CLI is now distributed as a self-contained bundle, so installing it via
  `npx` no longer resolves a separate runtime dependency tree.

  The CLI package no longer exports its internal yargs command modules
  (`recordCommand`, `replayCommand`, `ciRunLocalCommand` and
  `ciStartTunnelCommand`). `labelCommitCore` remains available for programmatic
  use.

## 2.333.1

### Patch Changes

- [#12849](https://github.com/alwaysmeticulous/meticulous/pull/12849) [`a275471`](https://github.com/alwaysmeticulous/meticulous/commit/a275471c200f7bc0c63a1002d65cdfdf7681b3df) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - No-op patch release of every public package.

## 2.283.1

### Patch Changes

- [#1149](https://github.com/alwaysmeticulous/meticulous-sdk/pull/1149) [`15ec7cc`](https://github.com/alwaysmeticulous/meticulous-sdk/commit/15ec7cc7012bd641a80a140773c76f69c030daf0) Thanks [@edoardopirovano](https://github.com/edoardopirovano)! - Patched a potential security vulnerability
