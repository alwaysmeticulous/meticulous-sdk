# @alwaysmeticulous/local-source

## 3.17.0

### Patch Changes

- [#20327](https://github.com/alwaysmeticulous/meticulous/pull/20327) [`7278bab`](https://github.com/alwaysmeticulous/meticulous/commit/7278bab13ee84a413125c7e812a134a9a8b4ad24) Thanks [@linpengzhang](https://github.com/linpengzhang)! - Add an optional `outOfPreplanScope` flag to `AgenticChangedFile`, set on changed files that change analysis leaves out of the preplan as another application's.

## 3.14.1

### Patch Changes

- [#19681](https://github.com/alwaysmeticulous/meticulous/pull/19681) [`ac6c1ee`](https://github.com/alwaysmeticulous/meticulous/commit/ac6c1ee08cd862635051672b3534deaa61981581) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Harden code search over a local checkout (used by `meticulous agent swarm-local`). `LocalSourceBackend.searchCode` now only hands ripgrep the requested paths that are servable files, or directories holding them that no symlink leads into, and passes each once. Matches are checked against the cached list of servable files, so a search costs the same whether or not it matches something it won't serve. A search stops after 20 seconds or 10,000 matches (served or not), and a failure is reported without ripgrep's own output. The connector now serves at most 8 source requests at once, queues up to 64 more, and asks the worker to retry beyond that.

## 3.14.0

### Minor Changes

- [#19490](https://github.com/alwaysmeticulous/meticulous/pull/19490) [`b7cb1c8`](https://github.com/alwaysmeticulous/meticulous/commit/b7cb1c8b7a3f84288effdeef3c1b2d9039234fe9) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Add `meticulous agent swarm-local`, a hidden preview command that runs Agent swarm in the cloud against an app served on this machine. `--appUrl` must be on localhost, a `*.localhost` name, 127.0.0.1 or `[::1]`. It checks the login, project and app first, creates a connected run, then serves the run's source requests from the local checkout and forwards the cloud browser's connections to the app's port and each `--allowPort` (loopback only, plus `--allowHost` names that resolve to loopback) until the run ends. It exits 0 when every flow passed, 1 when any failed, 2 when any was blocked, the run didn't finish or it couldn't start yet (another connected run starting on the project, a connected-run limit reached, or the service briefly unavailable), and 3 for usage and preflight errors; `--json` prints the final summary on stdout. The client adds `createConnectedAgentSwarmRun`; local-source adds `fileChangesLookupToJson` and `fileChangesLookupFromJson`.

- [#19475](https://github.com/alwaysmeticulous/meticulous/pull/19475) [`7cfd85d`](https://github.com/alwaysmeticulous/meticulous/commit/7cfd85d1c83968d4e69817687dbdf7bdf40339c0) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - New package: reads the source and git state of a local checkout for Agent swarm, shared between the Meticulous CLI and the Agent swarm worker

### Patch Changes

- [#19516](https://github.com/alwaysmeticulous/meticulous/pull/19516) [`e5ff5ac`](https://github.com/alwaysmeticulous/meticulous/commit/e5ff5acff3b07324155223aa2b2995361c5e64f4) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - Listings leave out symlinks `readFile` refuses, and `readFile` rejects a `startLine` past the end of the file, or an `endLine` before `startLine`, with the same 400 as repo-server. Without ripgrep, an invalid search pattern is now a 400 too, as it is with ripgrep.

- [#19602](https://github.com/alwaysmeticulous/meticulous/pull/19602) [`5e83d88`](https://github.com/alwaysmeticulous/meticulous/commit/5e83d8872b7eb513d3fa559968501f247605a131) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - `LocalSourceBackend` never serves conventional secret files, even when git would commit them: `.env` and `.env.*` (except the `.example`, `.sample`, `.template` and `.dist` templates), `*.pem`, `*.key`, `*.p12`, `*.pfx`, and the SSH private keys `id_rsa`, `id_dsa`, `id_ecdsa` and `id_ed25519` (their `.pub` keys are still served). At any depth, they read as missing and are left out of listings, search results, changed files and the diff, as an ignored file is.
