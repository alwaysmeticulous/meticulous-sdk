import { describe, expect, it } from "vitest";
import { redactUrlSecrets } from "../redact-url-secrets";

describe("redactUrlSecrets", () => {
  it("redacts query values and keeps their names", () => {
    expect(
      redactUrlSecrets("wss://rt.example.com/socket?token=abc.def.ghi&v=2"),
    ).toBe("wss://rt.example.com/socket?token=<redacted>&v=<redacted>");
  });

  it("redacts user info, fragments and token-like path segments", () => {
    expect(
      redactUrlSecrets(
        "wss://user:pw@rt.example.com/u/jane%40example.com/eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.c2lnbmF0dXJlMTIz/live#x",
      ),
    ).toBe("wss://rt.example.com/u/<redacted>/<redacted>/live");
  });

  it("keeps ordinary path segments", () => {
    expect(redactUrlSecrets("wss://rt.example.com/v2/channels/updates")).toBe(
      "wss://rt.example.com/v2/channels/updates",
    );
  });

  it("redacts secrets in a relative URL and keeps it relative", () => {
    expect(
      redactUrlSecrets(
        "/u/jane@example.com/eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.c2lnbmF0dXJlMTIz/live?token=secret#x",
      ),
    ).toBe("/u/<redacted>/<redacted>/live?token=<redacted>");
  });

  it("redacts path segments whose secrets contain an encoded slash", () => {
    expect(
      redactUrlSecrets(
        "wss://rt.example.com/u/jane%2Fx@example.com/Zm9vYmFy%2FYmF6cXV1eA1234%2BbG9uZw/live",
      ),
    ).toBe("wss://rt.example.com/u/<redacted>/<redacted>/live");
  });

  it("redacts the query and secret-looking path segments of a URL it can't parse", () => {
    expect(
      redactUrlSecrets("wss://bad host/u/jane@example.com/live?token=secret"),
    ).toBe("wss://bad host/u/<redacted>/live?<redacted>");
  });
});
