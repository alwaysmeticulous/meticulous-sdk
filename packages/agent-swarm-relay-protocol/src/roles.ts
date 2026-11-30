/**
 * The two ends of a connected run. The connector runs next to the developer's
 * app; the worker runs in the cloud worker pod.
 */
export const RELAY_ROLES = ["connector", "worker"] as const;

export type RelayRole = (typeof RELAY_ROLES)[number];

export const otherRelayRole = (role: RelayRole): RelayRole =>
  role === "connector" ? "worker" : "connector";
