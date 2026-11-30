/**
 * Every frame belongs to one channel:
 *
 * - `control`: `hello`, heartbeats, `cancel`, `progress` and the relay's own
 *   status messages.
 * - `source`: `SourceBackend` requests from the worker, answered by the
 *   connector.
 * - `sidecar`: the app server's calls to the interceptor sidecar, sent by the
 *   connector and answered by the worker pod.
 * - `app/<id>`: one forwarded TCP connection from the worker pod to an allowed
 *   port on the developer's machine. The worker picks `<id>`.
 * - `cdp/<id>`: raw Chrome DevTools Protocol messages for one browser the
 *   connector launched on the developer's machine (`launch-browser`). The
 *   connector picks `<id>`. Reserved: no first-release peer uses it.
 *
 * `app/<id>` and `cdp/<id>` are both streams: opened, carrying raw bytes, then
 * closed, and counted together against the run's stream cap.
 */
export type RelayChannel =
  | "control"
  | "source"
  | "sidecar"
  | AppChannel
  | CdpChannel;

export type AppChannel = `app/${number}`;
export type CdpChannel = `cdp/${number}`;
export type StreamChannel = AppChannel | CdpChannel;

export const CONTROL_CHANNEL = "control" satisfies RelayChannel;
export const SOURCE_CHANNEL = "source" satisfies RelayChannel;
export const SIDECAR_CHANNEL = "sidecar" satisfies RelayChannel;

/** Stream ids are positive integers that fit in a u32. */
export const MAX_APP_STREAM_ID = 0xffffffff;

const APP_CHANNEL_PATTERN = /^app\/([1-9][0-9]{0,9})$/;
const CDP_CHANNEL_PATTERN = /^cdp\/([1-9][0-9]{0,9})$/;

export const appChannel = (streamId: number): AppChannel => {
  if (!isValidAppStreamId(streamId)) {
    throw new RangeError(`Invalid app stream id: ${streamId}`);
  }
  return `app/${streamId}`;
};

export const cdpChannel = (cdpChannelId: number): CdpChannel => {
  if (!isValidAppStreamId(cdpChannelId)) {
    throw new RangeError(`Invalid CDP channel id: ${cdpChannelId}`);
  }
  return `cdp/${cdpChannelId}`;
};

export const isAppChannel = (channel: string): channel is AppChannel =>
  parseAppStreamId(channel) != null;

export const isCdpChannel = (channel: string): channel is CdpChannel =>
  parseStreamId(CDP_CHANNEL_PATTERN, channel) != null;

export const isStreamChannel = (channel: string): channel is StreamChannel =>
  isAppChannel(channel) || isCdpChannel(channel);

/** The stream id of an `app/<id>` channel, or `null` for any other string. */
export const parseAppStreamId = (channel: string): number | null =>
  parseStreamId(APP_CHANNEL_PATTERN, channel);

export const isRelayChannel = (channel: string): channel is RelayChannel =>
  channel === CONTROL_CHANNEL ||
  channel === SOURCE_CHANNEL ||
  channel === SIDECAR_CHANNEL ||
  isStreamChannel(channel);

const parseStreamId = (pattern: RegExp, channel: string): number | null => {
  const match = pattern.exec(channel);
  if (match?.[1] == null) {
    return null;
  }
  const streamId = Number(match[1]);
  return isValidAppStreamId(streamId) ? streamId : null;
};

const isValidAppStreamId = (streamId: number): boolean =>
  Number.isInteger(streamId) && streamId >= 1 && streamId <= MAX_APP_STREAM_ID;
