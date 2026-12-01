import { describe, expect, it } from "vitest";
import { parseRelayMessage } from "../messages/validate";
import { RELAY_PROTOCOL_VERSION } from "../version";

describe("control messages", () => {
  it("carries the connector's intent in hello", () => {
    const hello = {
      type: "hello",
      role: "connector",
      protocolVersion: RELAY_PROTOCOL_VERSION,
      clientVersion: "1.2.3",
      ports: [3000],
      intent: {
        description: "Adds bulk archive",
        commitSubjects: ["Add archive button"],
      },
    };

    expect(parseRelayMessage("control", hello)).toEqual({
      ok: true,
      parsed: { channel: "control", message: hello },
    });
  });

  it("keeps a peer-status whose reason this build doesn't know, without the reason", () => {
    const status = {
      type: "peer-status",
      peer: "worker",
      state: "disconnected",
      reconnectDeadlineMs: 1,
    };
    expect(
      parseRelayMessage("control", { ...status, reason: "from-the-future" }),
    ).toEqual({
      ok: true,
      parsed: { channel: "control", message: status },
    });
  });

  it("names a blocked localhost port in progress", () => {
    const progress = {
      type: "progress",
      stage: "harness",
      text: "Blocked localhost:4000",
      blockedLocalPort: 4000,
    };

    expect(parseRelayMessage("control", progress)).toEqual({
      ok: true,
      parsed: { channel: "control", message: progress },
    });
    expect(
      parseRelayMessage("control", { ...progress, blockedLocalPort: 70_000 })
        .ok,
    ).toBe(false);
  });
});
