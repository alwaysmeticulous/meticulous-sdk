import { isRelayChannel, isStreamChannel, type RelayChannel } from "./channels";

/**
 * Every WebSocket message is one binary frame:
 *
 * ```
 * u8   frame format version (FRAME_FORMAT_VERSION)
 * u8   kind: 0 = JSON message, 1 = raw bytes
 * u16  channel length in bytes (big-endian)
 * ...  channel, UTF-8
 * u32  request id (big-endian); 0 when the frame answers nothing
 * ...  payload: UTF-8 JSON for messages, the bytes themselves for data
 * ```
 *
 * Raw bytes are only valid on stream channels (`app/<id>` and `cdp/<id>`). The request id pairs a
 * `source` or `sidecar` response with its request; senders choose ids, unique
 * among their own outstanding requests on that channel.
 */
export const FRAME_FORMAT_VERSION = 1;

export const MAX_REQUEST_ID = 0xffffffff;

const FRAME_KIND_MESSAGE = 0;
const FRAME_KIND_DATA = 1;
const MAX_CHANNEL_BYTES = 64;
const FIXED_HEADER_BYTES = 1 + 1 + 2;
const REQUEST_ID_BYTES = 4;

export type RelayFrame =
  | {
      kind: "message";
      channel: RelayChannel;
      requestId: number;
      /** Unvalidated: pass it to `parseRelayMessage`. */
      message: unknown;
    }
  | {
      kind: "data";
      channel: RelayChannel;
      requestId: number;
      data: Uint8Array;
    };

export class RelayFrameError extends Error {
  override name = "RelayFrameError";
}

export const encodeMessageFrame = ({
  channel,
  requestId = 0,
  message,
}: {
  channel: RelayChannel;
  requestId?: number;
  message: unknown;
}): Uint8Array =>
  encodeFrame({
    kind: FRAME_KIND_MESSAGE,
    channel,
    requestId,
    payload: new TextEncoder().encode(JSON.stringify(message)),
  });

export const encodeDataFrame = ({
  channel,
  requestId = 0,
  data,
}: {
  channel: RelayChannel;
  requestId?: number;
  data: Uint8Array;
}): Uint8Array =>
  encodeFrame({ kind: FRAME_KIND_DATA, channel, requestId, payload: data });

/** Throws `RelayFrameError` for anything that isn't a well-formed frame. */
export const decodeFrame = (bytes: Uint8Array): RelayFrame => {
  if (bytes.byteLength < FIXED_HEADER_BYTES + REQUEST_ID_BYTES) {
    throw new RelayFrameError("Frame is shorter than its header");
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const formatVersion = view.getUint8(0);
  if (formatVersion !== FRAME_FORMAT_VERSION) {
    throw new RelayFrameError(
      `Unsupported frame format version ${formatVersion}`,
    );
  }
  const kind = view.getUint8(1);
  const channelLength = view.getUint16(2);
  if (channelLength === 0 || channelLength > MAX_CHANNEL_BYTES) {
    throw new RelayFrameError(`Invalid channel length ${channelLength}`);
  }
  const requestIdOffset = FIXED_HEADER_BYTES + channelLength;
  const payloadOffset = requestIdOffset + REQUEST_ID_BYTES;
  if (bytes.byteLength < payloadOffset) {
    throw new RelayFrameError("Frame is shorter than its channel");
  }
  let channel: string;
  try {
    // `ignoreBOM` keeps a leading BOM, so a channel has only one encoding.
    channel = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      bytes.subarray(FIXED_HEADER_BYTES, requestIdOffset),
    );
  } catch {
    throw new RelayFrameError("Channel is not valid UTF-8");
  }
  if (!isRelayChannel(channel)) {
    throw new RelayFrameError(`Unknown channel ${JSON.stringify(channel)}`);
  }
  const requestId = view.getUint32(requestIdOffset);
  const payload = bytes.subarray(payloadOffset);

  if (kind === FRAME_KIND_DATA) {
    if (!isStreamChannel(channel)) {
      throw new RelayFrameError(`Raw bytes are not allowed on ${channel}`);
    }
    return { kind: "data", channel, requestId, data: payload };
  }
  if (kind !== FRAME_KIND_MESSAGE) {
    throw new RelayFrameError(`Unknown frame kind ${kind}`);
  }
  let message: unknown;
  try {
    message = JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(payload),
    );
  } catch {
    throw new RelayFrameError(`Frame on ${channel} is not valid JSON`);
  }
  return { kind: "message", channel, requestId, message };
};

const encodeFrame = ({
  kind,
  channel,
  requestId,
  payload,
}: {
  kind: number;
  channel: RelayChannel;
  requestId: number;
  payload: Uint8Array;
}): Uint8Array => {
  if (!isRelayChannel(channel)) {
    throw new RelayFrameError(`Unknown channel ${JSON.stringify(channel)}`);
  }
  if (
    !Number.isInteger(requestId) ||
    requestId < 0 ||
    requestId > MAX_REQUEST_ID
  ) {
    throw new RelayFrameError(`Invalid request id ${requestId}`);
  }
  const channelBytes = new TextEncoder().encode(channel);
  const frame = new Uint8Array(
    FIXED_HEADER_BYTES +
      channelBytes.byteLength +
      REQUEST_ID_BYTES +
      payload.byteLength,
  );
  const view = new DataView(frame.buffer);
  view.setUint8(0, FRAME_FORMAT_VERSION);
  view.setUint8(1, kind);
  view.setUint16(2, channelBytes.byteLength);
  frame.set(channelBytes, FIXED_HEADER_BYTES);
  view.setUint32(FIXED_HEADER_BYTES + channelBytes.byteLength, requestId);
  frame.set(
    payload,
    FIXED_HEADER_BYTES + channelBytes.byteLength + REQUEST_ID_BYTES,
  );
  return frame;
};
