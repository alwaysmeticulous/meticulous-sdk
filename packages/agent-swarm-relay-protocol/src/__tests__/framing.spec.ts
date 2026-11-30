import { describe, expect, it } from "vitest";
import { decodeFrame, encodeMessageFrame, RelayFrameError } from "../framing";

describe("decodeFrame", () => {
  it("rejects every truncation of a valid frame with RelayFrameError", () => {
    const frame = encodeMessageFrame({
      channel: "source",
      requestId: 7,
      message: { type: "request", method: "changedFiles" },
    });
    for (let length = 0; length < frame.byteLength; length++) {
      try {
        decodeFrame(frame.subarray(0, length));
      } catch (error) {
        expect(error).toBeInstanceOf(RelayFrameError);
      }
    }
  });

  it("refuses raw bytes outside app channels", () => {
    const frame = encodeMessageFrame({ channel: "control", message: {} });
    frame[1] = 1;
    expect(() => decodeFrame(frame)).toThrow(RelayFrameError);
  });

  it("rejects a channel that isn't valid UTF-8 with RelayFrameError", () => {
    const frame = encodeMessageFrame({ channel: "control", message: {} });
    frame[4] = 0xff;
    expect(() => decodeFrame(frame)).toThrow(RelayFrameError);
  });

  it("rejects a channel with a leading byte order mark", () => {
    const channel = new Uint8Array([
      0xef,
      0xbb,
      0xbf,
      ...new TextEncoder().encode("control"),
    ]);
    const payload = new TextEncoder().encode("{}");
    const frame = new Uint8Array(4 + channel.byteLength + 4 + payload.length);
    const view = new DataView(frame.buffer);
    view.setUint8(0, 1);
    view.setUint8(1, 0);
    view.setUint16(2, channel.byteLength);
    frame.set(channel, 4);
    frame.set(payload, 4 + channel.byteLength + 4);

    expect(() => decodeFrame(frame)).toThrow(RelayFrameError);
  });
});
