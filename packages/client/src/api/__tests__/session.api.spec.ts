import type * as Common from "@alwaysmeticulous/common";
import { isZstdSupported } from "@alwaysmeticulous/common";
import * as zlib from "zlib";
import { afterEach, describe, expect, it, vi } from "vitest";
import { makeRequest } from "../../http-request";
import { getRecordedSessionData } from "../session.api";
import type { MeticulousClient } from "../../types/client.types";

const mocks = vi.hoisted(() => ({
  meticulousFetch: vi.fn(),
  isZstdSupportedOverride: null as boolean | null,
}));

vi.mock("@alwaysmeticulous/common", async (importOriginal) => {
  const actual = await importOriginal<typeof Common>();
  return {
    ...actual,
    meticulousFetch: mocks.meticulousFetch,
    isZstdSupported: () =>
      mocks.isZstdSupportedOverride ?? actual.isZstdSupported(),
    initLogger: () => ({
      debug: vi.fn(),
      info: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
    }),
  };
});

const zstdCompressSync = (input: Buffer): Buffer =>
  (
    zlib as unknown as { zstdCompressSync: (input: Buffer) => Buffer }
  ).zstdCompressSync(input);

const zstdResponse = ({
  body,
  contentType = "application/json; charset=utf-8",
}: {
  body: Buffer;
  contentType?: string;
}) => ({
  ok: true,
  status: 200,
  statusText: "OK",
  headers: new Headers({
    "content-type": contentType,
    "content-encoding": "zstd",
  }),
  arrayBuffer: () =>
    Promise.resolve(
      body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength),
    ),
});

describe("getRecordedSessionData zstd negotiation", () => {
  afterEach(() => {
    mocks.isZstdSupportedOverride = null;
    mocks.meticulousFetch.mockReset();
  });

  it("advertises zstd, gzip, deflate when runtime supports zstd", async () => {
    mocks.isZstdSupportedOverride = true;
    const get = vi.fn().mockResolvedValue({ data: { cookies: [] } });
    const client = { get } as unknown as MeticulousClient;

    await getRecordedSessionData(client, "session-1", ["cookies"]);

    expect(get).toHaveBeenCalledWith("sessions/session-1/data", {
      headers: { "accept-encoding": "zstd, gzip, deflate" },
      params: { fields: "cookies" },
    });
  });

  it("omits zstd from Accept-Encoding when runtime does not support zstd", async () => {
    mocks.isZstdSupportedOverride = false;
    const get = vi.fn().mockResolvedValue({ data: { cookies: [] } });
    const client = { get } as unknown as MeticulousClient;

    await getRecordedSessionData(client, "session-1");

    expect(get).toHaveBeenCalledWith("sessions/session-1/data", {});
  });
});

describe.skipIf(!isZstdSupported())("makeRequest zstd decoding", () => {
  afterEach(() => {
    mocks.meticulousFetch.mockReset();
  });

  it("decompresses Content-Encoding: zstd JSON payloads", async () => {
    const payload = { userEvents: { event_log: [{ type: "click" }] } };
    const compressed = zstdCompressSync(Buffer.from(JSON.stringify(payload)));
    mocks.meticulousFetch.mockResolvedValueOnce(
      zstdResponse({ body: compressed }),
    );

    const res = await makeRequest({
      url: "sessions/session-1/data",
      headers: {},
      options: { method: "GET" },
      config: { retry: false },
      logger: console as never,
    });

    expect(res.data).toEqual(payload);
  });

  it("handles Content-Encoding: zstd bodies already decoded by the transport", async () => {
    const payload = { cookies: [{ name: "sid", value: "abc" }] };
    mocks.meticulousFetch.mockResolvedValueOnce(
      zstdResponse({ body: Buffer.from(JSON.stringify(payload), "utf8") }),
    );

    const res = await makeRequest({
      url: "sessions/session-1/data",
      headers: {},
      options: { method: "GET" },
      config: { retry: false },
      logger: console as never,
    });

    expect(res.data).toEqual(payload);
  });

  it("rejects truncated zstd payloads", async () => {
    const compressed = zstdCompressSync(
      Buffer.from(JSON.stringify({ large: "x".repeat(4096) })),
    );
    mocks.meticulousFetch.mockResolvedValueOnce(
      zstdResponse({ body: compressed.subarray(0, compressed.length - 4) }),
    );

    await expect(
      makeRequest({
        url: "sessions/session-1/data",
        headers: {},
        options: { method: "GET" },
        config: { retry: false },
        logger: console as never,
      }),
    ).rejects.toThrow();
  });
});
