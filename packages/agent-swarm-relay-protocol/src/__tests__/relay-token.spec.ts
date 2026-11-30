import { describe, expect, it } from "vitest";
import { mintRelayToken, verifyRelayToken } from "../token/relay-token";

const SECRET = "a".repeat(32);
const OTHER_SECRET = "b".repeat(32);
const NOW = new Date("2026-11-27T12:00:00Z");
const IN_AN_HOUR = new Date("2026-11-27T13:00:00Z");

const mint = (overrides: { secret?: string; expiresAt?: Date } = {}) =>
  mintRelayToken({
    secret: overrides.secret ?? SECRET,
    runId: "run-1",
    projectId: "project-1",
    role: "connector",
    expiresAt: overrides.expiresAt ?? IN_AN_HOUR,
    now: NOW,
  });

describe("relay tokens", () => {
  it("rejects a token whose claims were edited after signing", () => {
    const [prefix, claims, signature] = mint().split(".");
    const forged = Buffer.from(
      Buffer.from(claims, "base64url")
        .toString("utf8")
        .replace('"connector"', '"worker"'),
    ).toString("base64url");

    expect(
      verifyRelayToken({
        token: `${prefix}.${forged}.${signature}`,
        acceptedSecrets: [SECRET],
        now: NOW,
      }),
    ).toEqual({ ok: false, reason: "bad-signature" });
  });

  it("rejects a token signed with a secret the relay doesn't accept", () => {
    expect(
      verifyRelayToken({
        token: mint({ secret: OTHER_SECRET }),
        acceptedSecrets: [SECRET],
        now: NOW,
      }),
    ).toEqual({ ok: false, reason: "bad-signature" });
  });

  it("accepts a token signed with either secret during a rotation", () => {
    expect(
      verifyRelayToken({
        token: mint({ secret: OTHER_SECRET }),
        acceptedSecrets: [SECRET, OTHER_SECRET],
        now: NOW,
      }).ok,
    ).toBe(true);
  });

  it("stops admitting a token once it expires", () => {
    expect(
      verifyRelayToken({
        token: mint(),
        acceptedSecrets: [SECRET],
        now: IN_AN_HOUR,
      }),
    ).toEqual({ ok: false, reason: "expired" });
  });

  it("rejects a signature that isn't in canonical base64url", () => {
    const [prefix, claims, signature] = mint().split(".");

    for (const variant of [`${signature}=`, `${signature}!`, `${signature} `]) {
      expect(
        verifyRelayToken({
          token: `${prefix}.${claims}.${variant}`,
          acceptedSecrets: [SECRET],
          now: NOW,
        }),
      ).toEqual({ ok: false, reason: "malformed" });
    }
  });

  it("refuses secrets too short to resist brute force", () => {
    expect(() => mint({ secret: "short" })).toThrow();
    expect(() =>
      verifyRelayToken({ token: mint(), acceptedSecrets: ["short"], now: NOW }),
    ).toThrow();
  });
});
