/**
 * Why the relay closed a peer or ended a run. Logged and counted per run, and
 * sent to the remaining peer in `peer-status`.
 */
export const RELAY_DISCONNECT_REASONS = [
  /** The peer closed its socket. */
  "peer-closed",
  /** The peer missed its heartbeats. */
  "heartbeat-timeout",
  /** The same role connected again for the run; the older socket is dropped. */
  "replaced",
  /** The other peer didn't reconnect within the grace window. */
  "peer-gone",
  "idle-timeout",
  "token-expired",
  /** The worker sent `run-ended`, or the backend reports the run finished. */
  "run-ended",
  "message-too-large",
  "protocol-error",
  "unsupported-protocol-version",
  "relay-shutdown",
  /**
   * The relay couldn't reach the backend to confirm the run is still active.
   * The run isn't over: peers reconnect, and are let back in once the backend
   * answers again.
   */
  "status-unavailable",
  /** The peer stopped reading and the relay's queue for it filled up. */
  "slow-consumer",
] as const;

export type RelayDisconnectReason = (typeof RELAY_DISCONNECT_REASONS)[number];

/**
 * Reasons a first-release peer (protocol version 1, CLI 3.14) knows. It
 * rejects a whole `peer-status` whose `reason` is anything else, so the relay
 * leaves newer reasons out of `peer-status`.
 */
const FIRST_RELEASE_DISCONNECT_REASONS: ReadonlySet<RelayDisconnectReason> =
  new Set([
    "peer-closed",
    "heartbeat-timeout",
    "replaced",
    "peer-gone",
    "idle-timeout",
    "token-expired",
    "run-ended",
    "message-too-large",
    "protocol-error",
    "unsupported-protocol-version",
    "relay-shutdown",
  ]);

export const isFirstReleaseDisconnectReason = (
  reason: RelayDisconnectReason,
): boolean => FIRST_RELEASE_DISCONNECT_REASONS.has(reason);

/**
 * WebSocket close codes (4000–4999 is the application range) the relay uses,
 * so a peer can act on the reason without parsing the close text. A peer
 * treats a code it doesn't know as a dropped connection and reconnects.
 */
export const RELAY_CLOSE_CODES = {
  "peer-closed": 4000,
  "heartbeat-timeout": 4001,
  replaced: 4002,
  "peer-gone": 4003,
  "idle-timeout": 4004,
  "token-expired": 4005,
  "run-ended": 4006,
  "message-too-large": 1009,
  "protocol-error": 4008,
  "unsupported-protocol-version": 4009,
  "relay-shutdown": 1001,
  "status-unavailable": 4010,
  "slow-consumer": 4011,
} as const satisfies Record<RelayDisconnectReason, number>;

export const relayDisconnectReasonForCloseCode = (
  code: number,
): RelayDisconnectReason | null => {
  for (const reason of RELAY_DISCONNECT_REASONS) {
    if (RELAY_CLOSE_CODES[reason] === code) {
      return reason;
    }
  }
  return null;
};
