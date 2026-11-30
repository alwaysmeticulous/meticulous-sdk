/**
 * Liveness timings both ends and the relay agree on. A peer that misses
 * `RELAY_MISSED_HEARTBEATS_BEFORE_DISCONNECT` heartbeats in a row counts as
 * disconnected; the relay then holds the run open for
 * `RELAY_RECONNECT_GRACE_MS` for it to reconnect with the same token.
 */
export const RELAY_HEARTBEAT_INTERVAL_MS = 5_000;
export const RELAY_MISSED_HEARTBEATS_BEFORE_DISCONNECT = 3;
export const RELAY_RECONNECT_GRACE_MS = 90_000;

/** The relay's WebSocket path. The token goes in `Authorization: Bearer`. */
export const RELAY_CONNECT_PATH = "/v1/connect";
