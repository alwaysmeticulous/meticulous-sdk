import { z } from "zod";

/**
 * Messages on an `app/<id>` channel. Between `open`/`opened` and `close` the
 * channel also carries raw data frames both ways, which are the TCP bytes
 * themselves.
 */

/** Worker → connector: connect to this host and port on the developer's machine. */
export const appOpenMessageSchema = z.object({
  type: z.literal("open"),
  host: z.string().min(1).max(253),
  port: z.number().int().min(1).max(65535),
});

/** Connector → worker: the local connection is up. */
export const appOpenedMessageSchema = z.object({
  type: z.literal("opened"),
});

/** Either way: no more bytes from this side (TCP half-close). */
export const appEndMessageSchema = z.object({
  type: z.literal("end"),
});

export const APP_CLOSE_REASONS = [
  "closed",
  "refused",
  "not-allowed",
  "error",
  /** The relay's cap on concurrent streams for the run was reached. */
  "stream-limit",
  /** The other peer isn't connected. */
  "peer-unavailable",
] as const;

/** Either way: the stream is gone. No frames follow on this channel. */
export const appCloseMessageSchema = z.object({
  type: z.literal("close"),
  reason: z.enum(APP_CLOSE_REASONS),
  message: z.string().max(1024).optional(),
});

export const appMessageSchema = z.discriminatedUnion("type", [
  appOpenMessageSchema,
  appOpenedMessageSchema,
  appEndMessageSchema,
  appCloseMessageSchema,
]);

export type AppOpenMessage = z.infer<typeof appOpenMessageSchema>;
export type AppOpenedMessage = z.infer<typeof appOpenedMessageSchema>;
export type AppEndMessage = z.infer<typeof appEndMessageSchema>;
export type AppCloseMessage = z.infer<typeof appCloseMessageSchema>;
export type AppCloseReason = AppCloseMessage["reason"];
export type AppMessage = z.infer<typeof appMessageSchema>;
