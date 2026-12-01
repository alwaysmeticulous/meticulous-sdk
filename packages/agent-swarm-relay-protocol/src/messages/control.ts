import { z } from "zod";
import { RELAY_ROLES } from "../roles";
import { RELAY_DISCONNECT_REASONS } from "../disconnect-reasons";
import {
  browserErrorMessageSchema,
  browserLaunchedMessageSchema,
  closeBrowserMessageSchema,
  killBrowserMessageSchema,
  launchBrowserMessageSchema,
} from "./browser";

const portSchema = z.number().int().min(1).max(65535);

/**
 * The first message each peer sends. The relay checks the version and the
 * role, then delivers it to the other peer, replaying the latest one to a
 * peer that connects or reconnects later.
 */
export const helloMessageSchema = z.object({
  type: z.literal("hello"),
  role: z.enum(RELAY_ROLES),
  protocolVersion: z.number().int().positive(),
  /** The sender's own build, e.g. the CLI's npm version. */
  clientVersion: z.string().min(1).max(64),
  /** Connector only: `process.platform`-style OS name. */
  os: z.string().max(32).optional(),
  /** Connector only: the loopback ports it will forward. */
  ports: z.array(portSchema).max(32).optional(),
  /** Connector only: local hostnames it will resolve and forward. */
  hosts: z.array(z.string().min(1).max(253)).max(32).optional(),
  /**
   * Connector only: base64 SHA-256 hashes of the local HTTPS server's public
   * keys, for `--ignore-certificate-errors-spki-list`.
   */
  certificateSpkiHashes: z.array(z.string().min(1).max(64)).max(8).optional(),
  /**
   * Connector only: what the change is meant to do, standing in for a pull
   * request description. `description` is the developer's own, when given;
   * `commitSubjects` are the commits since the base, newest first.
   */
  intent: z
    .object({
      description: z.string().max(65_536).optional(),
      commitSubjects: z.array(z.string().max(1024)).max(50),
    })
    .optional(),
  /**
   * Optional features the sender supports, e.g. `LOCAL_BROWSER_CAPABILITY`.
   * A peer sends a feature's messages only to a peer that lists it.
   */
  capabilities: z.array(z.string().min(1).max(64)).max(32).optional(),
  /**
   * The sender has had the other role's `hello` on an earlier connection. If
   * the other role isn't connected (the relay restarted and it hasn't come
   * back), the relay gives it the reconnect grace instead of waiting for it
   * as for a run that hasn't started.
   */
  pairedBefore: z.boolean().optional(),
});

/** End-to-end liveness between the peers. The relay forwards these untouched. */
export const heartbeatMessageSchema = z.object({
  type: z.literal("heartbeat"),
  sentAtMs: z.number(),
});

export const heartbeatAckMessageSchema = z.object({
  type: z.literal("heartbeat-ack"),
  /** The `sentAtMs` of the heartbeat being acknowledged. */
  sentAtMs: z.number(),
});

/** Either peer asks the other to stop the run. */
export const cancelMessageSchema = z.object({
  type: z.literal("cancel"),
  reason: z.string().max(1024),
});

/** Worker → connector: a line of run progress for the terminal. */
export const progressMessageSchema = z.object({
  type: z.literal("progress"),
  stage: z.string().min(1).max(64),
  text: z.string().max(4096),
  caseId: z.string().max(128).optional(),
  status: z.string().max(64).optional(),
  /**
   * A `localhost` port the browser asked for that the connector doesn't
   * forward. The connector tells the developer to rerun with `--allowPort`.
   */
  blockedLocalPort: portSchema.optional(),
});

/**
 * Worker → relay: the run has finished. The relay closes both peers and
 * refuses either token for the rest of its lifetime.
 */
export const runEndedMessageSchema = z.object({
  type: z.literal("run-ended"),
  outcome: z.string().max(64),
});

/** Relay → peer: whether the other peer is currently connected. */
export const peerStatusMessageSchema = z.object({
  type: z.literal("peer-status"),
  peer: z.enum(RELAY_ROLES),
  state: z.enum(["waiting", "connected", "disconnected", "gone"]),
  /** For `disconnected`: when the relay stops waiting for a reconnect. */
  reconnectDeadlineMs: z.number().optional(),
  /** Dropped rather than failing the message when it's a reason added later. */
  reason: z.enum(RELAY_DISCONNECT_REASONS).optional().catch(undefined),
});

export const RELAY_ERROR_CODES = [
  "invalid-frame",
  "invalid-message",
  "not-allowed",
  "hello-required",
  "unsupported-protocol-version",
] as const;

export type RelayErrorCode = (typeof RELAY_ERROR_CODES)[number];

export const MAX_RELAY_ERROR_MESSAGE_LENGTH = 1024;

/** Relay → peer: a frame it refused. Fatal ones are followed by a close. */
export const relayErrorMessageSchema = z.object({
  type: z.literal("relay-error"),
  code: z.enum(RELAY_ERROR_CODES),
  message: z.string().max(MAX_RELAY_ERROR_MESSAGE_LENGTH),
});

export const controlMessageSchema = z.discriminatedUnion("type", [
  helloMessageSchema,
  heartbeatMessageSchema,
  heartbeatAckMessageSchema,
  cancelMessageSchema,
  progressMessageSchema,
  runEndedMessageSchema,
  peerStatusMessageSchema,
  relayErrorMessageSchema,
  launchBrowserMessageSchema,
  browserLaunchedMessageSchema,
  closeBrowserMessageSchema,
  killBrowserMessageSchema,
  browserErrorMessageSchema,
]);

export type HelloMessage = z.infer<typeof helloMessageSchema>;
export type HeartbeatMessage = z.infer<typeof heartbeatMessageSchema>;
export type HeartbeatAckMessage = z.infer<typeof heartbeatAckMessageSchema>;
export type CancelMessage = z.infer<typeof cancelMessageSchema>;
export type ProgressMessage = z.infer<typeof progressMessageSchema>;
export type RunEndedMessage = z.infer<typeof runEndedMessageSchema>;
export type PeerStatusMessage = z.infer<typeof peerStatusMessageSchema>;
export type RelayErrorMessage = z.infer<typeof relayErrorMessageSchema>;
export type ControlMessage = z.infer<typeof controlMessageSchema>;
