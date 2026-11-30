import { z } from "zod";
import { MAX_APP_STREAM_ID } from "../channels";

/**
 * Reserved for a visible local browser with agent-to-human handoff: the
 * connector launches Chrome on the developer's machine and the worker drives
 * it over CDP on a `cdp/<id>` channel. Part of protocol version 1 so a later
 * release needs no version bump, but no first-release peer sends them. A
 * connector that doesn't list `LOCAL_BROWSER_CAPABILITY` in its hello refuses
 * them (`refuseUnsupportedLocalBrowserMessage`), and a worker must not send
 * them to one.
 */
export const LOCAL_BROWSER_CAPABILITY = "local-browser";

const launchIdSchema = z.string().min(1).max(64);

/** Worker → connector (control): launch a browser for the worker to drive. */
export const launchBrowserMessageSchema = z.object({
  type: z.literal("launch-browser"),
  /** The worker's id for this browser; every reply about it carries it. */
  launchId: launchIdSchema,
  /** Extra Chrome command-line flags. */
  flags: z.array(z.string().min(1).max(1024)).max(64),
  viewport: z.object({
    width: z.number().int().min(1).max(16_384),
    height: z.number().int().min(1).max(16_384),
    deviceScaleFactor: z.number().positive().max(8).optional(),
  }),
  headless: z.boolean(),
});

/**
 * Connector → worker (control): the browser is up, and its CDP traffic goes on
 * `cdp/<cdpChannelId>`, which the worker then opens.
 */
export const browserLaunchedMessageSchema = z.object({
  type: z.literal("browser-launched"),
  launchId: launchIdSchema,
  cdpChannelId: z.number().int().min(1).max(MAX_APP_STREAM_ID),
});

/** Worker → connector (control): close the browser gracefully. */
export const closeBrowserMessageSchema = z.object({
  type: z.literal("close-browser"),
  launchId: launchIdSchema,
});

/** Worker → connector (control): kill the browser's process now. */
export const killBrowserMessageSchema = z.object({
  type: z.literal("kill-browser"),
  launchId: launchIdSchema,
});

export const BROWSER_ERROR_CODES = [
  /** The connector doesn't support local browsers. */
  "not-supported",
  "launch-failed",
  "unknown-browser",
] as const;

/** Connector → worker (control): a browser request it couldn't carry out. */
export const browserErrorMessageSchema = z.object({
  type: z.literal("browser-error"),
  launchId: launchIdSchema,
  code: z.enum(BROWSER_ERROR_CODES),
  message: z.string().max(1024),
});

/**
 * Messages on a `cdp/<id>` channel. Between `open`/`opened` and `close` the
 * channel also carries raw data frames both ways, each one CDP message.
 */

/** Worker → connector: attach to the browser behind this channel. */
export const cdpOpenMessageSchema = z.object({
  type: z.literal("open"),
});

/** Connector → worker: attached; CDP messages may flow. */
export const cdpOpenedMessageSchema = z.object({
  type: z.literal("opened"),
});

export const CDP_CLOSE_REASONS = [
  "closed",
  /** The browser exited or was killed. */
  "browser-gone",
  "not-supported",
  "error",
  /** The relay's cap on concurrent streams for the run was reached. */
  "stream-limit",
  /** The other peer isn't connected. */
  "peer-unavailable",
] as const;

/** Either way: the channel is gone. No frames follow on it. */
export const cdpCloseMessageSchema = z.object({
  type: z.literal("close"),
  reason: z.enum(CDP_CLOSE_REASONS),
  message: z.string().max(1024).optional(),
});

export const cdpMessageSchema = z.discriminatedUnion("type", [
  cdpOpenMessageSchema,
  cdpOpenedMessageSchema,
  cdpCloseMessageSchema,
]);

export type LaunchBrowserMessage = z.infer<typeof launchBrowserMessageSchema>;
export type BrowserLaunchedMessage = z.infer<
  typeof browserLaunchedMessageSchema
>;
export type CloseBrowserMessage = z.infer<typeof closeBrowserMessageSchema>;
export type KillBrowserMessage = z.infer<typeof killBrowserMessageSchema>;
export type BrowserErrorMessage = z.infer<typeof browserErrorMessageSchema>;
export type CdpMessage = z.infer<typeof cdpMessageSchema>;
export type CdpCloseMessage = z.infer<typeof cdpCloseMessageSchema>;
