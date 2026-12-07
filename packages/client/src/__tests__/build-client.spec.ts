import { inspect } from "node:util";
import type * as Common from "@alwaysmeticulous/common";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildClient } from "../client";

const { meticulousFetch } = vi.hoisted(() => ({
  meticulousFetch: vi.fn(),
}));

vi.mock("@alwaysmeticulous/common", async (importOriginal) => {
  const actual = await importOriginal<typeof Common>();
  return {
    ...actual,
    meticulousFetch: (...args: unknown[]) => meticulousFetch(...args),
  };
});

const okResponse = () => ({
  ok: true,
  status: 200,
  statusText: "OK",
  headers: {
    forEach: () => {},
    get: () => "application/json",
  },
  json: () => ({ ok: true }),
  text: () => "",
});

const authHeaderOfCall = (callIndex: number): string | undefined => {
  const init = meticulousFetch.mock.calls[callIndex]?.[1] as {
    headers: Record<string, string>;
  };
  return init.headers.authorization;
};

describe("buildClient token resolution", () => {
  beforeEach(() => {
    meticulousFetch.mockReset();
    meticulousFetch.mockResolvedValue(okResponse());
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("uses a static token verbatim on every request", async () => {
    const client = buildClient("token-abc", { debug: () => {} } as never);

    await client.get("a");
    await client.get("b");

    expect(authHeaderOfCall(0)).toBe("token-abc");
    expect(authHeaderOfCall(1)).toBe("token-abc");
  });

  it("invokes a token provider on every request so a refreshed token is used", async () => {
    let counter = 0;
    const provider = () => Promise.resolve(`token-${++counter}`);
    const client = buildClient(provider, { debug: () => {} } as never);

    await client.get("a");
    await client.get("b");
    await client.get("c");

    expect(authHeaderOfCall(0)).toBe("token-1");
    expect(authHeaderOfCall(1)).toBe("token-2");
    expect(authHeaderOfCall(2)).toBe("token-3");
  });

  it("omits the Authorization header when no token is available", async () => {
    const client = buildClient(null, { debug: () => {} } as never);

    await client.get("a");

    expect(authHeaderOfCall(0)).toBeUndefined();
  });
});

describe("buildClient dispatcher", () => {
  const dispatcherOfCall = (callIndex: number): unknown => {
    const init = meticulousFetch.mock.calls[callIndex]?.[1] as {
      dispatcher?: unknown;
    };
    return init.dispatcher;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    meticulousFetch.mockResolvedValue(okResponse());
  });

  it("sends every request through the given dispatcher", async () => {
    const dispatcher = { kind: "pinned" } as never;
    const client = buildClient(
      "token-abc",
      { debug: () => {} } as never,
      undefined,
      dispatcher,
    );

    await client.get("a");
    await client.post("b", { x: 1 });

    expect(dispatcherOfCall(0)).toBe(dispatcher);
    expect(dispatcherOfCall(1)).toBe(dispatcher);
  });

  it("leaves the dispatcher to meticulousFetch when none is given", async () => {
    const client = buildClient("token-abc", { debug: () => {} } as never);

    await client.get("a");

    expect(dispatcherOfCall(0)).toBeUndefined();
  });
});

describe("buildClient query params", () => {
  const urlOfLastCall = (): string =>
    meticulousFetch.mock.calls.at(-1)?.[0] as string;

  beforeEach(() => {
    vi.clearAllMocks();
    meticulousFetch.mockResolvedValue(okResponse());
  });

  it("serializes a scalar param once", async () => {
    const client = buildClient("token-abc", { debug: () => {} } as never);
    await client.get("agent/thing", { params: { globFilter: "src/**" } });
    expect(new URL(urlOfLastCall()).searchParams.getAll("globFilter")).toEqual([
      "src/**",
    ]);
  });

  // An array must become a repeated param, not a comma-joined string:
  // `String(["a","b"])` is `"a,b"`, and a comma is legal inside these values
  // (file globs, most obviously), so joining would silently corrupt them.
  it("serializes an array as a repeated param", async () => {
    const client = buildClient("token-abc", { debug: () => {} } as never);
    await client.get("agent/thing", {
      params: { globFilter: ["src/**", "libs/x,y/**"] },
    });
    expect(new URL(urlOfLastCall()).searchParams.getAll("globFilter")).toEqual([
      "src/**",
      "libs/x,y/**",
    ]);
  });

  it("omits an empty array", async () => {
    const client = buildClient("token-abc", { debug: () => {} } as never);
    await client.get("agent/thing", { params: { globFilter: [] } });
    expect(new URL(urlOfLastCall()).searchParams.has("globFilter")).toBe(false);
  });

  it("keeps a zero, which is a meaningful value rather than an absent one", async () => {
    const client = buildClient("token-abc", { debug: () => {} } as never);
    await client.get("agent/thing", { params: { limit: "0" } });
    expect(new URL(urlOfLastCall()).searchParams.get("limit")).toBe("0");
  });
});

describe("buildClient failed request", () => {
  it("keeps the API token and request body out of the thrown error", async () => {
    meticulousFetch.mockReset();
    meticulousFetch.mockResolvedValue({
      ...okResponse(),
      ok: false,
      status: 413,
      statusText: "Payload Too Large",
      json: () => ({ message: "request entity too large" }),
    });
    const client = buildClient("secret-token-123", {
      debug: () => {},
    } as never);

    const error: unknown = await client
      .post("project-deployments/push-urls", { urls: ["secret-body-marker"] })
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(Error);
    for (const rendered of [
      JSON.stringify(error),
      inspect(error, { depth: null }),
    ]) {
      expect(rendered).not.toContain("secret-token-123");
      expect(rendered).not.toContain("secret-body-marker");
    }
  });
});
