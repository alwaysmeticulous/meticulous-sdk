import { describe, expect, it } from "vitest";
import { parseRelayMessage } from "../messages/validate";

describe("source messages", () => {
  it("accepts a bad-request answer", () => {
    const response = {
      type: "response",
      ok: false,
      error: {
        code: "bad-request",
        message: "startLine 900 exceeds the file's 12 lines",
      },
    };

    expect(parseRelayMessage("source", response)).toEqual({
      ok: true,
      parsed: { channel: "source", message: response },
    });
  });
});
