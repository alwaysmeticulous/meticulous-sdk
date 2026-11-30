# @alwaysmeticulous/agent-swarm-relay-protocol

The wire protocol for connected local Agent swarm runs, where the Meticulous
CLI connects a developer's locally served app to an Agent swarm run in the
Meticulous cloud through a relay. The CLI, the relay and the cloud worker all
speak it, so it has no dependency on any of them.

It defines:

- **Framing**: one binary WebSocket message per frame, carrying a channel, a
  request id and either a JSON message or raw bytes (`framing.ts`).
- **Channels and messages**: `control`, `source`, `sidecar` and `app/<id>`,
  with a schema per channel and the rules for which end may send what
  (`messages/`).
- **Versioning**: the protocol version sent in `hello` and the range a peer
  accepts (`version.ts`).
- **Run-scoped tokens**: how the Meticulous backend signs the tokens each end
  presents to the relay, and how the relay verifies them (`token/`).
