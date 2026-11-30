# @alwaysmeticulous/agent-swarm-relay-protocol

## 3.14.0

### Minor Changes

- [#19478](https://github.com/alwaysmeticulous/meticulous/pull/19478) [`16f81c8`](https://github.com/alwaysmeticulous/meticulous/commit/16f81c85d366c93962fbea6338f3dfe390b12f50) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - A `source` error response can carry the `bad-request` code, for a request the connector can't serve as asked, such as an invalid search pattern or a line range past the end of the file.

- [#19478](https://github.com/alwaysmeticulous/meticulous/pull/19478) [`16f81c8`](https://github.com/alwaysmeticulous/meticulous/commit/16f81c85d366c93962fbea6338f3dfe390b12f50) Thanks [@joshivanhoe](https://github.com/joshivanhoe)! - New package: the wire protocol for connected local Agent swarm runs. It defines the binary framing (channel, request id, JSON message or raw bytes), the `control`, `source`, `sidecar` and `app/<id>` channels with their message schemas and direction rules (including the connector's change `intent` and a reconnecting peer's `pairedBefore` in `hello` and the worker's `blockedLocalPort` in `progress`), the reserved local-browser messages and `cdp/<id>` channel that first-release connectors refuse, the protocol version a peer must speak, and the run-scoped tokens each end presents to the relay.
