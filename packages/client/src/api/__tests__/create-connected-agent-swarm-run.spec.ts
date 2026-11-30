import type * as Common from "@alwaysmeticulous/common";
import log from "loglevel";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeRequest } from "../../client";
import type { MeticulousClient } from "../../types/client.types";
import { fakeResponse } from "../../__tests__/fake-fetch";
import { createConnectedAgentSwarmRun } from "../agentic-session-generation.api";

const meticulousFetch = vi.fn();

vi.mock("@alwaysmeticulous/common", async (importOriginal) => ({
  ...(await importOriginal<typeof Common>()),
  meticulousFetch: (...args: unknown[]) => meticulousFetch(...args),
}));

const client = {
  post: (url: string, data: unknown, config: never) =>
    makeRequest({
      url,
      headers: {},
      options: { method: "POST", body: JSON.stringify(data) },
      config,
      logger: log,
    }),
} as unknown as MeticulousClient;

const networkError = (code: string): Error =>
  Object.assign(new TypeError("fetch failed"), { cause: { code } });

const createRun = async (): Promise<unknown> => {
  const promise = createConnectedAgentSwarmRun({
    client,
    commitSha: "abc123",
    appUrl: "http://localhost:3000",
    local: {} as never,
  }).catch((error: unknown) => error);
  await vi.advanceTimersByTimeAsync(120_000);
  return await promise;
};

describe("createConnectedAgentSwarmRun retries", () => {
  beforeEach(() => {
    meticulousFetch.mockReset();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([500, 502, 503, 429])(
    "makes one attempt when the server answers %s",
    async (status) => {
      meticulousFetch.mockResolvedValue(fakeResponse(status, "Error", {}));

      const error = await createRun();

      expect((error as Error).message).toContain(`HTTP ${status}`);
      expect(meticulousFetch).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    ["the connection was reset", networkError("ECONNRESET")],
    ["the response headers timed out", networkError("UND_ERR_HEADERS_TIMEOUT")],
    [
      "the request timed out",
      Object.assign(new Error("aborted"), { name: "AbortError" }),
    ],
  ])(
    "makes one attempt when %s, since the server may have received it",
    async (_reason, error) => {
      meticulousFetch.mockRejectedValue(error);

      await createRun();

      expect(meticulousFetch).toHaveBeenCalledTimes(1);
    },
  );

  it("retries a connection that never opened", async () => {
    meticulousFetch
      .mockRejectedValueOnce(networkError("ECONNREFUSED"))
      .mockResolvedValueOnce(
        fakeResponse(201, "Created", { agenticRunId: "run-1" }),
      );

    const result = await createRun();

    expect(result).toEqual({ agenticRunId: "run-1" });
    expect(meticulousFetch).toHaveBeenCalledTimes(2);
  });
});
