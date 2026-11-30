import { describe, expect, it } from "vitest";
import { decodeFrame, encodeDataFrame } from "../framing";
import {
  LOCAL_BROWSER_NOT_SUPPORTED_MESSAGE,
  refuseUnsupportedLocalBrowserMessage,
} from "../messages/local-browser-refusal";
import {
  isRelayMessageAllowedFrom,
  parseRelayMessage,
  type RelayMessage,
} from "../messages/validate";
import type { RelayChannel } from "../channels";

const parse = (channel: RelayChannel, message: unknown): RelayMessage => {
  const result = parseRelayMessage(channel, message);
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.parsed;
};

const LAUNCH = {
  type: "launch-browser",
  launchId: "browser-1",
  flags: ["--auto-open-devtools-for-tabs"],
  viewport: { width: 1280, height: 800 },
  headless: false,
};

describe("refuseUnsupportedLocalBrowserMessage", () => {
  it.each([
    LAUNCH,
    { type: "close-browser", launchId: "browser-1" },
    { type: "kill-browser", launchId: "browser-1" },
  ])("answers $type with a not-supported browser-error", (message) => {
    const refusal = refuseUnsupportedLocalBrowserMessage(
      parse("control", message),
    );

    expect(refusal).toEqual({
      channel: "control",
      message: {
        type: "browser-error",
        launchId: "browser-1",
        code: "not-supported",
        message: LOCAL_BROWSER_NOT_SUPPORTED_MESSAGE,
      },
    });
    expect(refusal?.message).toEqual(
      parse("control", refusal?.message).message,
    );
    expect(isRelayMessageAllowedFrom("connector", refusal!)).toBe(true);
  });

  it("closes an opened cdp channel as not supported", () => {
    const refusal = refuseUnsupportedLocalBrowserMessage(
      parse("cdp/3", { type: "open" }),
    );

    expect(refusal).toEqual({
      channel: "cdp/3",
      message: {
        type: "close",
        reason: "not-supported",
        message: LOCAL_BROWSER_NOT_SUPPORTED_MESSAGE,
      },
    });
    expect(isRelayMessageAllowedFrom("connector", refusal!)).toBe(true);
  });

  it("leaves every other message alone", () => {
    for (const message of [
      parse("control", { type: "heartbeat", sentAtMs: 1 }),
      parse("app/1", { type: "open", host: "localhost", port: 3000 }),
      parse("cdp/3", { type: "close", reason: "closed" }),
    ]) {
      expect(refuseUnsupportedLocalBrowserMessage(message)).toBeNull();
    }
  });
});

describe("local browser messages", () => {
  it("lets only the worker drive the browser and only the connector answer", () => {
    expect(isRelayMessageAllowedFrom("worker", parse("control", LAUNCH))).toBe(
      true,
    );
    expect(
      isRelayMessageAllowedFrom("connector", parse("control", LAUNCH)),
    ).toBe(false);
    const launched = parse("control", {
      type: "browser-launched",
      launchId: "browser-1",
      cdpChannelId: 3,
    });
    expect(isRelayMessageAllowedFrom("connector", launched)).toBe(true);
    expect(isRelayMessageAllowedFrom("worker", launched)).toBe(false);
    expect(
      isRelayMessageAllowedFrom("worker", parse("cdp/3", { type: "open" })),
    ).toBe(true);
    expect(
      isRelayMessageAllowedFrom("connector", parse("cdp/3", { type: "open" })),
    ).toBe(false);
  });

  it("carries raw CDP messages on cdp channels", () => {
    const data = new TextEncoder().encode('{"id":1,"method":"Page.enable"}');
    expect(decodeFrame(encodeDataFrame({ channel: "cdp/3", data }))).toEqual({
      kind: "data",
      channel: "cdp/3",
      requestId: 0,
      data,
    });
  });
});
