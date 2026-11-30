import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { RELAY_ROLES, type RelayRole } from "../roles";

/**
 * Run-scoped relay tokens: `mrt1.<claims>.<signature>`, both parts base64url.
 * The signature is `HMAC-SHA256(secret, RELAY_TOKEN_DOMAIN \0 <claims part>)`.
 *
 * webapp-backend mints a connector token and a worker token for each
 * connected run; the relay verifies them with the same secret and never needs
 * to call back to check a signature. A token only ever admits its own run and
 * role, and stops working at `exp`. Revocation before `exp` (the run ending)
 * is the relay's job: it asks the backend whether the run is still active.
 *
 * The domain label keeps these signatures disjoint from any other HMAC made
 * with the same secret. Its `v1` versions the token layout: changing the
 * claims encoding or the signed message must bump it and the prefix.
 */
export const RELAY_TOKEN_PREFIX = "mrt1";
export const RELAY_TOKEN_DOMAIN = "meticulous:agent-swarm-relay:token:v1";

/** Below this the secret is too short to resist brute force. */
const MIN_SECRET_BYTES = 32;
const DEFAULT_CLOCK_SKEW_SECONDS = 30;
const MAX_TOKEN_LENGTH = 2048;

const relayTokenClaimsSchema = z.object({
  runId: z.string().min(1).max(128),
  projectId: z.string().min(1).max(128),
  role: z.enum(RELAY_ROLES),
  /** Seconds since the epoch. */
  iat: z.number().int(),
  /** Seconds since the epoch. */
  exp: z.number().int(),
  /** Unique per token, so the two tokens of a run never collide in logs. */
  jti: z.string().min(1).max(64),
});

export type RelayTokenClaims = z.infer<typeof relayTokenClaimsSchema>;

export type RelayTokenVerification =
  | { ok: true; claims: RelayTokenClaims }
  | {
      ok: false;
      reason: "malformed" | "bad-signature" | "expired" | "not-yet-valid";
    };

export const mintRelayToken = ({
  secret,
  runId,
  projectId,
  role,
  expiresAt,
  now = new Date(),
}: {
  secret: string;
  runId: string;
  projectId: string;
  role: RelayRole;
  expiresAt: Date;
  now?: Date;
}): string => {
  assertUsableSecret(secret);
  const claims = relayTokenClaimsSchema.parse({
    runId,
    projectId,
    role,
    iat: toEpochSeconds(now),
    exp: toEpochSeconds(expiresAt),
    jti: randomBytes(12).toString("base64url"),
  } satisfies RelayTokenClaims);
  if (claims.exp <= claims.iat) {
    throw new RangeError("A relay token must expire after it is issued");
  }
  const claimsPart = Buffer.from(JSON.stringify(claims)).toString("base64url");
  return `${RELAY_TOKEN_PREFIX}.${claimsPart}.${sign(secret, claimsPart).toString("base64url")}`;
};

/**
 * Checks the signature against every accepted secret (so a secret can be
 * rotated by accepting old and new together), then the validity window.
 * Callers must still check that the claims' run and role are the ones they
 * expect.
 */
export const verifyRelayToken = ({
  token,
  acceptedSecrets,
  now = new Date(),
  clockSkewSeconds = DEFAULT_CLOCK_SKEW_SECONDS,
}: {
  token: string;
  acceptedSecrets: readonly string[];
  now?: Date;
  clockSkewSeconds?: number;
}): RelayTokenVerification => {
  if (acceptedSecrets.length === 0) {
    throw new Error("verifyRelayToken needs at least one accepted secret");
  }
  acceptedSecrets.forEach(assertUsableSecret);
  if (token.length > MAX_TOKEN_LENGTH) {
    return { ok: false, reason: "malformed" };
  }
  const [prefix, claimsPart, signaturePart, ...rest] = token.split(".");
  if (
    prefix !== RELAY_TOKEN_PREFIX ||
    claimsPart == null ||
    claimsPart === "" ||
    signaturePart == null ||
    rest.length > 0
  ) {
    return { ok: false, reason: "malformed" };
  }

  const signature = Buffer.from(signaturePart, "base64url");
  // Node's decoder skips stray characters and padding; without this check
  // one signature would have many accepted spellings.
  if (signature.toString("base64url") !== signaturePart) {
    return { ok: false, reason: "malformed" };
  }
  // Check every secret so the work doesn't depend on which one matches.
  let signatureMatches = false;
  for (const secret of acceptedSecrets) {
    const expected = sign(secret, claimsPart);
    if (
      signature.length === expected.length &&
      timingSafeEqual(signature, expected)
    ) {
      signatureMatches = true;
    }
  }
  if (!signatureMatches) {
    return { ok: false, reason: "bad-signature" };
  }

  const claims = parseClaims(claimsPart);
  if (claims == null) {
    return { ok: false, reason: "malformed" };
  }
  const nowSeconds = toEpochSeconds(now);
  if (claims.exp <= nowSeconds) {
    return { ok: false, reason: "expired" };
  }
  if (claims.iat > nowSeconds + clockSkewSeconds) {
    return { ok: false, reason: "not-yet-valid" };
  }
  return { ok: true, claims };
};

const parseClaims = (claimsPart: string): RelayTokenClaims | null => {
  try {
    const parsed = relayTokenClaimsSchema.safeParse(
      JSON.parse(Buffer.from(claimsPart, "base64url").toString("utf8")),
    );
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
};

const sign = (secret: string, claimsPart: string): Buffer =>
  createHmac("sha256", secret)
    .update(`${RELAY_TOKEN_DOMAIN}\u0000${claimsPart}`)
    .digest();

const assertUsableSecret = (secret: string): void => {
  if (Buffer.byteLength(secret) < MIN_SECRET_BYTES) {
    throw new Error(
      `Relay token secrets must be at least ${MIN_SECRET_BYTES} bytes`,
    );
  }
};

const toEpochSeconds = (date: Date): number =>
  Math.floor(date.getTime() / 1000);
