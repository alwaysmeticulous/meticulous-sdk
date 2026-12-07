import { once } from "node:events";
import { createServer, type IncomingHttpHeaders, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Project } from "@alwaysmeticulous/api";
import type * as Client from "@alwaysmeticulous/client";
import type { AgentWhoamiResponse } from "@alwaysmeticulous/client";
import { resolveLocalGitState } from "@alwaysmeticulous/local-source";
import * as Sentry from "@sentry/node";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createForwardAllowlist } from "../forward-allowlist";
import { runPreflight, type PreflightApi } from "../preflight";
import { SwarmLocalUsageError } from "../swarm-local-options";
import { createGitFixture } from "./git-fixture";

vi.mock("@alwaysmeticulous/client", async (importOriginal) => ({
  ...(await importOriginal<typeof Client>()),
  getStoredOAuthTokens: () => null,
}));

const whoami = (
  overrides: Partial<AgentWhoamiResponse> = {},
): AgentWhoamiResponse => ({
  authenticatedVia: "oauth",
  email: "dev@example.test",
  selectedProject: "acme/web",
  ...overrides,
});

const project = (settings: Record<string, unknown>): Project =>
  ({
    id: "project-1",
    name: "web",
    organization: { name: "acme" },
    settings,
  }) as unknown as Project;

const enabled = { agentSwarm: { connectedLocalRuns: { enabled: true } } };

const fetchError = (status: number) =>
  Object.assign(new Error(`Request failed with status code ${status}`), {
    response: { status, data: {} },
  });

describe("runPreflight", () => {
  let fixture: Awaited<ReturnType<typeof createGitFixture>>;
  let server: Server;
  let appUrl: URL;

  beforeAll(async () => {
    fixture = await createGitFixture();
    server = createServer((_, response) => {
      // Any answer counts as up, including a 404 at `/`.
      response.statusCode = 404;
      response.end("not found");
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    appUrl = new URL(
      `http://localhost:${(server.address() as AddressInfo).port}/`,
    );
  });

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
    await fixture.cleanup();
  });

  const preflight = ({
    api = {},
    url = appUrl,
    repoDir = fixture.rootDir,
    resolveGitState = (dir: string) => resolveLocalGitState({ repoDir: dir }),
  }: {
    api?: Partial<PreflightApi>;
    url?: URL;
    repoDir?: string;
    resolveGitState?: Parameters<typeof runPreflight>[0]["resolveGitState"];
  } = {}) => {
    const passed: string[] = [];
    const result = runPreflight({
      api: {
        whoami: () => Promise.resolve(whoami()),
        getProject: () => Promise.resolve(project(enabled)),
        ...api,
      },
      project: undefined,
      appUrl: url,
      allowlist: createForwardAllowlist({
        appPort: Number(url.port),
        allowPorts: [],
        allowHosts: [],
      }),
      repoDir,
      resolveGitState,
      reporter: { passed: (line) => passed.push(line) },
    });
    return { result, passed };
  };

  const expectUsageError = async (
    result: Promise<unknown>,
    message: string | RegExp,
  ) => {
    const error = await result.catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(SwarmLocalUsageError);
    expect((error as SwarmLocalUsageError).exitCode).toBe(3);
    if (typeof message === "string") {
      expect((error as Error).message).toBe(message);
    } else {
      expect((error as Error).message).toMatch(message);
    }
  };

  it("reports each passed check and returns what the run needs", async () => {
    const { result, passed } = preflight();
    expect(await result).toEqual({
      signedInAs: "dev@example.test",
      project: { id: "project-1", slug: "acme/web" },
      gitState: expect.objectContaining({
        repoRoot: fixture.rootDir,
        baseSha: fixture.baseSha,
        branch: "feature",
        dirty: true,
        commitSubjects: ["Add the feature"],
      }),
      changedFileCount: 2,
      untrackedFiles: [],
    });
    expect(passed).toEqual([
      "Signed in as dev@example.test (acme/web)",
      `${appUrl.origin} is up`,
      `Change: 2 files vs ${fixture.baseSha.slice(0, 12)} (uncommitted edits included)`,
    ]);
  });

  it("returns the untracked files the run would serve, without secrets", async () => {
    const created = ["notes.md", "src/scratch.ts", "src/.env.staging"];
    for (const path of created) {
      await writeFile(join(fixture.rootDir, path), "scratch\n");
    }
    try {
      expect(await preflight().result).toMatchObject({
        changedFileCount: 4,
        untrackedFiles: ["notes.md", "src/scratch.ts"],
      });
    } finally {
      for (const path of created) {
        await rm(join(fixture.rootDir, path));
      }
    }
  });

  describe("access", () => {
    it("explains a rejected login", async () => {
      await expectUsageError(
        preflight({
          api: {
            whoami: () => Promise.reject(fetchError(401)),
          },
        }).result,
        /Authentication failed \(HTTP 401\)/,
      );
    });

    it("explains a project the caller isn't a member of", async () => {
      await expectUsageError(
        preflight({
          api: {
            getProject: () => Promise.reject(fetchError(403)),
          },
        }).result,
        /You aren't a member of your default project/,
      );
    });

    it("explains a missing default project", async () => {
      await expectUsageError(
        preflight({ api: { getProject: () => Promise.resolve(null) } }).result,
        /No project to run against/,
      );
    });

    it("refuses a project token on a project that requires member logins", async () => {
      await expectUsageError(
        preflight({
          api: {
            whoami: () =>
              Promise.resolve(
                whoami({ authenticatedVia: "project-api-token" }),
              ),
            getProject: () =>
              Promise.resolve(
                project({ ...enabled, enterpriseGradeSecurity: true }),
              ),
          },
        }).result,
        /only accepts connected runs from signed-in members.*meticulous auth login/,
      );
    });

    it("accepts a project token on other projects", async () => {
      const { result, passed } = preflight({
        api: {
          whoami: () =>
            Promise.resolve(whoami({ authenticatedVia: "project-api-token" })),
        },
      });
      await result;
      expect(passed[0]).toBe("Signed in as a project API token (acme/web)");
    });

    it.each([
      {},
      { agentSwarm: {} },
      { agentSwarm: { connectedLocalRuns: { enabled: false } } },
    ])(
      "refuses a project without connected runs enabled (%j)",
      async (settings) => {
        await expectUsageError(
          preflight({
            api: { getProject: () => Promise.resolve(project(settings)) },
          }).result,
          "Connected local runs aren't enabled for acme/web. Ask Meticulous support to turn them on for this project.",
        );
      },
    );
  });

  describe("--appUrl", () => {
    it("explains an app that isn't answering", async () => {
      const closed = createServer();
      closed.listen(0, "127.0.0.1");
      await once(closed, "listening");
      const port = (closed.address() as AddressInfo).port;
      await new Promise((resolve) => closed.close(resolve));

      await expectUsageError(
        preflight({ url: new URL(`http://localhost:${port}`) }).result,
        new RegExp(
          `Nothing answered at http://localhost:${port} \\(.*\\)\\. Start your dev server`,
        ),
      );
    });

    it("refuses an --appUrl that isn't on this machine", async () => {
      await expectUsageError(
        preflight({ url: new URL("http://10.0.0.1:3000") }).result,
        /--appUrl must be served from this machine/,
      );
    });

    it("sends no trace headers to the app while Sentry is tracing", async () => {
      const seenHeaders: IncomingHttpHeaders[] = [];
      const app = createServer((request, response) => {
        seenHeaders.push(request.headers);
        response.end();
      });
      app.listen(0, "127.0.0.1");
      await once(app, "listening");
      Sentry.init({
        dsn: "https://public@sentry.example.test/1",
        tracesSampleRate: 1,
        transport: () => ({
          send: () => Promise.resolve({}),
          flush: () => Promise.resolve(true),
        }),
      });
      try {
        await Sentry.startSpan({ name: "swarm-local" }, async () => {
          await preflight({
            url: new URL(
              `http://localhost:${(app.address() as AddressInfo).port}/`,
            ),
          }).result;
        });
      } finally {
        await Sentry.close();
        await new Promise((resolve) => app.close(resolve));
      }
      expect(seenHeaders).toHaveLength(1);
      expect(seenHeaders[0]).not.toHaveProperty("sentry-trace");
      expect(seenHeaders[0]).not.toHaveProperty("baggage");
      expect(seenHeaders[0]).not.toHaveProperty("traceparent");
    });

    it("checks access before contacting the app", async () => {
      const getProject = vi.fn(() => Promise.resolve(project({})));
      await expect(
        preflight({
          api: { getProject },
          url: new URL("http://10.0.0.1:3000"),
        }).result,
      ).rejects.toThrow(/aren't enabled/);
    });
  });

  describe("git", () => {
    it("explains a directory outside any git checkout", async () => {
      const notARepo = await mkdtemp(join(tmpdir(), "swarm-local-no-git-"));
      try {
        await expectUsageError(
          preflight({ repoDir: notARepo }).result,
          `${notARepo} is not inside a git checkout. Run this command from your app's repository.`,
        );
      } finally {
        await rm(notARepo, { recursive: true, force: true });
      }
    });

    it("explains a checkout without a findable base", async () => {
      await expectUsageError(
        preflight({
          resolveGitState: (repoDir) =>
            resolveLocalGitState({ repoDir, baseRef: "origin/does-not-exist" }),
        }).result,
        /Could not find a base commit.*git fetch origin main.*git remote set-head origin --auto/,
      );
    });
  });
});
