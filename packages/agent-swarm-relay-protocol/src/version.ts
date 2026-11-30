/**
 * The protocol version this build speaks, sent in every `hello`. Bump it for
 * any change an older peer could misread; additive optional fields don't need
 * a bump.
 */
export const RELAY_PROTOCOL_VERSION = 1;

/**
 * The oldest version this build still accepts from a peer. A peer outside
 * `[MIN_SUPPORTED_RELAY_PROTOCOL_VERSION, RELAY_PROTOCOL_VERSION]` is refused
 * with `unsupported-protocol-version`, which the CLI reports as "upgrade the
 * CLI".
 */
export const MIN_SUPPORTED_RELAY_PROTOCOL_VERSION = 1;

export const isSupportedRelayProtocolVersion = (version: number): boolean =>
  Number.isInteger(version) &&
  version >= MIN_SUPPORTED_RELAY_PROTOCOL_VERSION &&
  version <= RELAY_PROTOCOL_VERSION;
