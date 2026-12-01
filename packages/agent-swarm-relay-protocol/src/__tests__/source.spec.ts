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

  it.each([
    { type: "request", method: "listSourceFiles" },
    { type: "request", method: "listSourceFiles", params: {} },
    { type: "request", method: "listSourceFiles", params: { cursor: "a:1" } },
  ])("accepts a source-file listing request %j", (request) => {
    expect(parseRelayMessage("source", request)).toEqual({
      ok: true,
      parsed: { channel: "source", message: request },
    });
  });

  it("refuses an empty listing cursor", () => {
    expect(
      parseRelayMessage("source", {
        type: "request",
        method: "listSourceFiles",
        params: { cursor: "" },
      }),
    ).toMatchObject({ ok: false });
  });
});
