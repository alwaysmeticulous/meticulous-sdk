import { z } from "zod";
import {
  CONTROL_CHANNEL,
  isAppChannel,
  isCdpChannel,
  type RelayChannel,
  SIDECAR_CHANNEL,
  SOURCE_CHANNEL,
} from "../channels";
import type { RelayRole } from "../roles";
import { type AppMessage, appMessageSchema } from "./app";
import { type CdpMessage, cdpMessageSchema } from "./browser";
import { type ControlMessage, controlMessageSchema } from "./control";
import { type SidecarMessage, sidecarMessageSchema } from "./sidecar";
import { type SourceMessage, sourceMessageSchema } from "./source";

export type RelayMessage =
  | { channel: "control"; message: ControlMessage }
  | { channel: "source"; message: SourceMessage }
  | { channel: "sidecar"; message: SidecarMessage }
  | { channel: `app/${number}`; message: AppMessage }
  | { channel: `cdp/${number}`; message: CdpMessage };

export type ParseRelayMessageResult =
  | { ok: true; parsed: RelayMessage }
  | { ok: false; error: string };

/** Validates a decoded frame's JSON payload against its channel's schema. */
export const parseRelayMessage = (
  channel: RelayChannel,
  message: unknown,
): ParseRelayMessageResult => {
  if (channel === CONTROL_CHANNEL) {
    return toResult(controlMessageSchema.safeParse(message), (parsed) => ({
      channel,
      message: parsed,
    }));
  }
  if (channel === SOURCE_CHANNEL) {
    return toResult(sourceMessageSchema.safeParse(message), (parsed) => ({
      channel,
      message: parsed,
    }));
  }
  if (channel === SIDECAR_CHANNEL) {
    return toResult(sidecarMessageSchema.safeParse(message), (parsed) => ({
      channel,
      message: parsed,
    }));
  }
  if (isCdpChannel(channel)) {
    return toResult(cdpMessageSchema.safeParse(message), (parsed) => ({
      channel,
      message: parsed,
    }));
  }
  return toResult(appMessageSchema.safeParse(message), (parsed) => ({
    channel,
    message: parsed,
  }));
};

/**
 * Whether a peer in `role` may send this message. Messages only the relay
 * sends (`peer-status`, `relay-error`) are never allowed from a peer.
 */
export const isRelayMessageAllowedFrom = (
  role: RelayRole,
  { channel, message }: RelayMessage,
): boolean => {
  if (channel === CONTROL_CHANNEL) {
    switch (message.type) {
      case "hello":
        return message.role === role;
      case "heartbeat":
      case "heartbeat-ack":
      case "cancel":
        return true;
      case "progress":
      case "run-ended":
      case "launch-browser":
      case "close-browser":
      case "kill-browser":
        return role === "worker";
      case "browser-launched":
      case "browser-error":
        return role === "connector";
      case "peer-status":
      case "relay-error":
        return false;
    }
  }
  if (channel === SOURCE_CHANNEL) {
    return message.type === "request"
      ? role === "worker"
      : role === "connector";
  }
  if (channel === SIDECAR_CHANNEL) {
    return message.type === "request"
      ? role === "connector"
      : role === "worker";
  }
  if (isAppChannel(channel) || isCdpChannel(channel)) {
    switch (message.type) {
      case "open":
        return role === "worker";
      case "opened":
        return role === "connector";
      case "end":
      case "close":
        return true;
    }
  }
  return false;
};

const toResult = <T>(
  result: z.ZodSafeParseResult<T>,
  wrap: (parsed: T) => RelayMessage,
): ParseRelayMessageResult =>
  result.success
    ? { ok: true, parsed: wrap(result.data) }
    : { ok: false, error: z.prettifyError(result.error) };
