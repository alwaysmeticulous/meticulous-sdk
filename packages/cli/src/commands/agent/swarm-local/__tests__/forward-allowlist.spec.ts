import { describe, expect, it, vi } from "vitest";
import {
  createForwardAllowlist,
  decideForwardTarget,
  type HostLookup,
  isLoopbackAppUrl,
  normalizeHost,
} from "../forward-allowlist";

const allowlist = createForwardAllowlist({
  appPort: 3000,
  allowPorts: [8080],
  allowHosts: ["App.Local."],
});

const resolvesTo =
  (...results: Array<{ address: string; family: number }>): HostLookup =>
  () =>
    Promise.resolve(results);

const unusedLookup: HostLookup = vi.fn(() =>
  Promise.reject(new Error("should not resolve")),
);

describe("createForwardAllowlist", () => {
  it("announces the app's port and each --allowPort", () => {
    expect([...allowlist.ports].sort()).toEqual([3000, 8080]);
  });

  it("normalises --allowHost names", () => {
    expect([...allowlist.hosts]).toEqual(["app.local"]);
  });
});

describe("isLoopbackAppUrl", () => {
  it.each([
    "http://localhost:3000",
    "https://app.localhost",
    "http://127.0.0.1:8080/path",
    "http://127.1.2.3",
    "http://127.1",
    "http://[::1]:5173",
    "http://[0::1]:5173",
  ])("accepts %s, as the backend does", (appUrl) => {
    expect(isLoopbackAppUrl(new URL(appUrl))).toBe(true);
  });

  it.each([
    "https://example.com",
    "http://localhost.example.com",
    "http://127.0.0.1.example.com",
    "http://example.com#@localhost",
    "http://localhost@example.com",
    "http://10.0.0.1",
    "http://0.0.0.0",
    "http://[::ffff:127.0.0.1]",
  ])("refuses %s, as the backend does", (appUrl) => {
    expect(isLoopbackAppUrl(new URL(appUrl))).toBe(false);
  });
});

describe("decideForwardTarget", () => {
  describe("loopback names", () => {
    it("forwards localhost on an announced port to both loopback families, without DNS", async () => {
      expect(
        await decideForwardTarget(
          allowlist,
          { host: "localhost", port: 3000 },
          unusedLookup,
        ),
      ).toEqual({
        allowed: true,
        addresses: [
          { address: "127.0.0.1", family: 4 },
          { address: "::1", family: 6 },
        ],
      });
      expect(unusedLookup).not.toHaveBeenCalled();
    });

    it.each(["app.localhost", "API.App.Localhost."])(
      "forwards the *.localhost name %s to both loopback families, without DNS",
      async (host) => {
        expect(
          await decideForwardTarget(
            allowlist,
            { host, port: 3000 },
            unusedLookup,
          ),
        ).toEqual({
          allowed: true,
          addresses: [
            { address: "127.0.0.1", family: 4 },
            { address: "::1", family: 6 },
          ],
        });
        expect(unusedLookup).not.toHaveBeenCalled();
      },
    );

    it("refuses a *.localhost name on a port nobody announced, with the --allowPort hint", async () => {
      expect(
        await decideForwardTarget(
          allowlist,
          { host: "app.localhost", port: 5173 },
          unusedLookup,
        ),
      ).toMatchObject({ allowed: false, blockedLocalPort: 5173 });
    });

    it("forwards 127.0.0.1 to IPv4 loopback only", async () => {
      expect(
        await decideForwardTarget(
          allowlist,
          { host: "127.0.0.1", port: 8080 },
          unusedLookup,
        ),
      ).toEqual({
        allowed: true,
        addresses: [{ address: "127.0.0.1", family: 4 }],
      });
    });

    it.each(["::1", "[::1]", "0:0:0:0:0:0:0:1", "[0000::0001]"])(
      "forwards IPv6 loopback written as %s",
      async (host) => {
        expect(
          await decideForwardTarget(
            allowlist,
            { host, port: 3000 },
            unusedLookup,
          ),
        ).toEqual({
          allowed: true,
          addresses: [{ address: "::1", family: 6 }],
        });
      },
    );

    it.each(["LOCALHOST", "localhost."])(
      "treats %s as localhost",
      async (host) => {
        expect(
          await decideForwardTarget(allowlist, { host, port: 3000 }),
        ).toMatchObject({ allowed: true });
      },
    );

    it.each([
      ["localhost", "localhost:5173"],
      ["127.0.0.1", "127.0.0.1:5173"],
      ["::1", "[::1]:5173"],
    ])(
      "refuses %s on an unannounced port and names the port to allow",
      async (host, target) => {
        expect(
          await decideForwardTarget(allowlist, { host, port: 5173 }),
        ).toEqual({
          allowed: false,
          reason: `${target} is not forwarded: rerun with --allowPort 5173`,
          blockedLocalPort: 5173,
        });
      },
    );

    it.each([2375, 2376, 9222, 9229])(
      "never forwards port %i, nor suggests allowing it, even when announced",
      async (port) => {
        const announced = createForwardAllowlist({
          appPort: port,
          allowPorts: [],
          allowHosts: ["app.local"],
        });
        for (const host of ["localhost", "app.local"]) {
          expect(
            await decideForwardTarget(
              announced,
              { host, port },
              resolvesTo({ address: "127.0.0.1", family: 4 }),
            ),
          ).toEqual({
            allowed: false,
            reason: expect.not.stringContaining("--allowPort"),
          });
        }
      },
    );
  });

  describe("other addresses", () => {
    it.each([
      "127.0.0.2",
      "0.0.0.0",
      "::",
      "::ffff:127.0.0.1",
      "10.0.0.5",
      "192.168.1.10",
      "169.254.169.254",
      "8.8.8.8",
      "fe80::1",
    ])("refuses the IP literal %s even on an announced port", async (host) => {
      const decision = await decideForwardTarget(
        allowlist,
        { host, port: 3000 },
        unusedLookup,
      );
      expect(decision).toMatchObject({ allowed: false });
      expect(decision).not.toHaveProperty("blockedLocalPort");
      if (!decision.allowed) {
        expect(decision.reason).toContain(
          "only localhost, 127.0.0.1, ::1 and --allowHost names are",
        );
      }
    });

    it("refuses a hostname that wasn't passed to --allowHost, without resolving it", async () => {
      expect(
        await decideForwardTarget(
          allowlist,
          { host: "internal.example.test", port: 3000 },
          unusedLookup,
        ),
      ).toEqual({
        allowed: false,
        reason:
          "internal.example.test:3000 is not forwarded: rerun with --allowHost internal.example.test",
      });
    });
  });

  describe("--allowHost names", () => {
    it("forwards to the name's loopback addresses, resolved here", async () => {
      expect(
        await decideForwardTarget(
          allowlist,
          { host: "app.local", port: 3000 },
          resolvesTo(
            { address: "127.0.1.1", family: 4 },
            { address: "0:0:0:0:0:0:0:1", family: 6 },
          ),
        ),
      ).toEqual({
        allowed: true,
        addresses: [
          { address: "127.0.1.1", family: 4 },
          { address: "::1", family: 6 },
        ],
      });
    });

    it("matches the name case-insensitively and with a trailing dot", async () => {
      expect(
        await decideForwardTarget(
          allowlist,
          { host: "APP.LOCAL.", port: 8080 },
          resolvesTo({ address: "127.0.0.1", family: 4 }),
        ),
      ).toMatchObject({ allowed: true });
    });

    it("refuses a name that resolves somewhere other than this machine", async () => {
      expect(
        await decideForwardTarget(
          allowlist,
          { host: "app.local", port: 3000 },
          resolvesTo(
            { address: "10.1.2.3", family: 4 },
            { address: "2001:db8::1", family: 6 },
          ),
        ),
      ).toEqual({
        allowed: false,
        reason:
          "app.local resolves to 10.1.2.3, 2001:db8::1, not to this machine: --allowHost names must resolve to a loopback address",
      });
    });

    it("keeps only the loopback results of a name that resolves to both", async () => {
      expect(
        await decideForwardTarget(
          allowlist,
          { host: "app.local", port: 3000 },
          resolvesTo(
            { address: "10.1.2.3", family: 4 },
            { address: "127.0.0.1", family: 4 },
          ),
        ),
      ).toEqual({
        allowed: true,
        addresses: [{ address: "127.0.0.1", family: 4 }],
      });
    });

    it("refuses a name that resolves to an IPv4-mapped loopback address", async () => {
      expect(
        await decideForwardTarget(
          allowlist,
          { host: "app.local", port: 3000 },
          resolvesTo({ address: "::ffff:127.0.0.1", family: 6 }),
        ),
      ).toMatchObject({ allowed: false });
    });

    it("refuses a name that doesn't resolve", async () => {
      expect(
        await decideForwardTarget(
          allowlist,
          { host: "app.local", port: 3000 },
          () => Promise.reject(new Error("getaddrinfo ENOTFOUND app.local")),
        ),
      ).toEqual({
        allowed: false,
        reason:
          "app.local does not resolve on this machine: getaddrinfo ENOTFOUND app.local",
      });
    });

    it("refuses an allowed name on an unannounced port, before resolving it", async () => {
      expect(
        await decideForwardTarget(
          allowlist,
          { host: "app.local", port: 5432 },
          unusedLookup,
        ),
      ).toEqual({
        allowed: false,
        reason: "app.local:5432 is not forwarded: rerun with --allowPort 5432",
      });
    });
  });
});

describe("normalizeHost", () => {
  it.each([
    ["LocalHost", "localhost"],
    ["app.local.", "app.local"],
    ["[::1]", "::1"],
    ["0:0:0:0:0:0:0:1", "::1"],
    ["  127.0.0.1 ", "127.0.0.1"],
  ])("normalises %j to %j", (input, expected) => {
    expect(normalizeHost(input)).toBe(expected);
  });
});
