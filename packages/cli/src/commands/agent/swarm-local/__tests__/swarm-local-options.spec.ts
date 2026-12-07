import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { LocalSourceBackend } from "@alwaysmeticulous/local-source";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  NOT_YET_SUPPORTED_SSR_MESSAGE,
  parseSwarmLocalOptions,
  readDescriptionFile,
  SwarmLocalUsageError,
  type SwarmLocalOptions,
} from "../swarm-local-options";
import { createGitFixture } from "./git-fixture";

const options = (
  overrides: Partial<SwarmLocalOptions> = {},
): SwarmLocalOptions => ({
  apiToken: undefined,
  project: undefined,
  appUrl: "http://localhost:3000",
  allowPort: undefined,
  allowHost: undefined,
  description: undefined,
  descriptionFile: undefined,
  continueFrom: undefined,
  network: "mocks",
  parallelism: undefined,
  maxFlows: undefined,
  ssr: false,
  devCommand: undefined,
  json: false,
  verbose: false,
  ...overrides,
});

const usageError = (overrides: Partial<SwarmLocalOptions>) => {
  let error: unknown;
  try {
    parseSwarmLocalOptions(options(overrides));
  } catch (caught) {
    error = caught;
  }
  expect(error).toBeInstanceOf(SwarmLocalUsageError);
  expect((error as SwarmLocalUsageError).exitCode).toBe(3);
  return (error as Error).message;
};

describe("parseSwarmLocalOptions", () => {
  it("applies the defaults", () => {
    expect(parseSwarmLocalOptions(options())).toEqual({
      appUrl: new URL("http://localhost:3000"),
      appPort: 3000,
      allowPorts: [],
      allowHosts: [],
      description: undefined,
      descriptionFile: undefined,
      continueFrom: undefined,
      network: "mocks",
      parallelism: 8,
      maxFlows: null,
    });
  });

  it("derives the app's port from the scheme when the URL has none", () => {
    expect(
      parseSwarmLocalOptions(options({ appUrl: "https://app.localhost" }))
        .appPort,
    ).toBe(443);
  });

  it.each([
    "http://localhost:3000",
    "https://shop.localhost:8443",
    "http://127.0.0.1:3000",
    "http://127.0.1:3000",
    "http://[::1]:3000",
  ])("accepts the loopback --appUrl %s", (appUrl) => {
    expect(parseSwarmLocalOptions(options({ appUrl }))).toMatchObject({
      appUrl: new URL(appUrl),
    });
  });

  it("dedupes ports and hosts, and drops the app's own port", () => {
    const settings = parseSwarmLocalOptions(
      options({
        allowPort: ["8080", 8080, 3000, 4000],
        allowHost: ["App.Test.", "app.test"],
      }),
    );
    expect(settings.allowPorts).toEqual([8080, 4000]);
    expect(settings.allowHosts).toEqual(["app.test"]);
  });

  it("resolves --descriptionFile against the working directory, leaving it unread", () => {
    expect(
      parseSwarmLocalOptions(
        options({ descriptionFile: "/nonexistent/description.md" }),
      ),
    ).toMatchObject({ descriptionFile: "/nonexistent/description.md" });
    expect(
      parseSwarmLocalOptions(options({ descriptionFile: "intent.md" }))
        .descriptionFile,
    ).toBe(resolve("intent.md"));
  });

  it.each<[string, Partial<SwarmLocalOptions>, string | RegExp]>([
    ["--ssr", { ssr: true }, NOT_YET_SUPPORTED_SSR_MESSAGE],
    [
      "a dev command",
      { devCommand: ["pnpm", "dev"] },
      NOT_YET_SUPPORTED_SSR_MESSAGE,
    ],
    ["no --appUrl", { appUrl: undefined }, /Pass --appUrl/],
    ["a malformed --appUrl", { appUrl: "localhost 3000" }, /is not a URL/],
    [
      "a non-HTTP --appUrl",
      { appUrl: "ftp://localhost:21" },
      /must be an http:\/\/ or https:\/\/ URL/,
    ],
    [
      "a remote --appUrl",
      { appUrl: "https://staging.example.com" },
      "--appUrl must be served on this machine, not staging.example.com: use localhost, a *.localhost name, 127.0.0.1 or [::1], e.g. http://localhost:3000.",
    ],
    [
      "a private-network --appUrl",
      { appUrl: "http://192.168.1.20:3000" },
      /must be served on this machine, not 192\.168\.1\.20/,
    ],
    [
      "a name that only looks local",
      { appUrl: "http://localhost.example.com:3000" },
      /must be served on this machine/,
    ],
    [
      "another 127.0.0.0/8 address",
      { appUrl: "http://127.0.0.2:3000" },
      "--appUrl 127.0.0.2 is on this machine, but the connector forwards only 127.0.0.1 of 127.0.0.0/8: use localhost or 127.0.0.1, e.g. http://localhost:3000.",
    ],
    ["a non-numeric --allowPort", { allowPort: ["api"] }, /is not a port/],
    ["--allowPort 0", { allowPort: [0] }, /is not a port/],
    ["--allowPort 65536", { allowPort: [65536] }, /is not a port/],
    [
      "the Node.js inspector's port",
      { allowPort: ["9229"] },
      /--allowPort 9229\b/,
    ],
    [
      "the Docker Engine API's port",
      { allowPort: [2375] },
      /--allowPort 2375\b/,
    ],
    [
      "an --appUrl on Chrome's remote debugging port",
      { appUrl: "http://localhost:9222" },
      /--appUrl's port 9222\b/,
    ],
    [
      "too many ports",
      { allowPort: Array.from({ length: 32 }, (_, i) => 4000 + i) },
      /at most 31 --allowPort/,
    ],
    ["an IP --allowHost", { allowHost: ["10.0.0.1"] }, /is not a hostname/],
    [
      "a URL --allowHost",
      { allowHost: ["http://app.test"] },
      /is not a hostname/,
    ],
    [
      "an unknown --network",
      { network: "proxy" },
      /--network must be mocks or live/,
    ],
    [
      "--parallelism 9",
      { parallelism: 9 },
      /--parallelism must be a whole number from 1 to 8/,
    ],
    ["--parallelism 0", { parallelism: 0 }, /--parallelism/],
    [
      "--maxFlows 9",
      { maxFlows: 9 },
      /--maxFlows must be a whole number from 1 to 8/,
    ],
    [
      "both description flags",
      { description: "a", descriptionFile: "b" },
      /either --description or --descriptionFile/,
    ],
    ["an empty --continueFrom", { continueFrom: " " }, /--continueFrom/],
  ])("refuses %s as a usage error", (_, overrides, expected) => {
    const message = usageError(overrides);
    if (typeof expected === "string") {
      expect(message).toBe(expected);
    } else {
      expect(message).toMatch(expected);
    }
  });
});

describe("readDescriptionFile", () => {
  let fixture: Awaited<ReturnType<typeof createGitFixture>>;
  let outsideDir: string;

  beforeAll(async () => {
    fixture = await createGitFixture();
    outsideDir = await mkdtemp(join(tmpdir(), "swarm-local-description-"));
    await writeFile(join(outsideDir, "intent.md"), "Outside the repo\n");
    await writeFile(
      join(fixture.rootDir, "intent.md"),
      "Adds a checkout button\n",
    );
    await mkdir(join(fixture.rootDir, "docs"));
    await symlink(
      join(outsideDir, "intent.md"),
      join(fixture.rootDir, "out.md"),
    );
    await symlink(".env", join(fixture.rootDir, "secret.md"));
    await symlink("intent.md", join(fixture.rootDir, "docs-intent.md"));
    await symlink(outsideDir, join(fixture.rootDir, "docs/outside"));
    await symlink(fixture.rootDir, join(outsideDir, "repo"));
  });

  afterAll(async () => {
    await fixture.cleanup();
    await rm(outsideDir, { recursive: true, force: true });
  });

  const read = (path: string) =>
    readDescriptionFile({
      path,
      repoRoot: fixture.rootDir,
      sourceBackend: new LocalSourceBackend(fixture.rootDir, fixture.baseSha),
    });

  const refusal = async (path: string) => {
    const error = await read(path).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(SwarmLocalUsageError);
    expect((error as SwarmLocalUsageError).exitCode).toBe(3);
    return (error as Error).message;
  };

  it.each([
    ["an untracked file", "intent.md", "Adds a checkout button\n"],
    [
      "a committed file",
      "src/feature.ts",
      "export const feature = 'needle';\n",
    ],
    [
      "a symlink to a servable file",
      "docs-intent.md",
      "Adds a checkout button\n",
    ],
  ])("reads %s in the repository", async (_, path, content) => {
    expect(await read(join(fixture.rootDir, path))).toBe(content);
  });

  it("reads a repository file through a symlink to the repository", async () => {
    expect(await read(join(outsideDir, "repo/intent.md"))).toBe(
      "Adds a checkout button\n",
    );
  });

  it("refuses a file outside the repository", async () => {
    expect(await refusal(join(outsideDir, "intent.md"))).toBe(
      `--descriptionFile ${join(outsideDir, "intent.md")} is outside the repository at ${fixture.rootDir}. The description is sent to the cloud, so it's read only from a file in the repository that git would commit: move it there, or pass the text with --description.`,
    );
  });

  it.each([
    ["the repository through a ../ path", "src/../../intent.md"],
    ["the repository through a symlinked directory", "docs/outside/intent.md"],
  ])("refuses a file outside %s", async (_, path) => {
    expect(await refusal(join(fixture.rootDir, path))).toMatch(
      /is outside the repository/,
    );
  });

  it.each([
    ["a git-ignored file", ".env"],
    ["a symlink out of the repository", "out.md"],
    ["a symlink to a git-ignored file", "secret.md"],
    ["a missing file", "missing.md"],
    ["a directory", "src"],
    ["the repository root", "."],
  ])("refuses %s", async (_, path) => {
    expect(await refusal(join(fixture.rootDir, path))).toMatch(
      /isn't a file git would commit: it's missing, ignored by git, or a symlink out of the repository/,
    );
  });

  it("explains a path it can't resolve", async () => {
    expect(await refusal("/nonexistent/description.md")).toMatch(
      /^Could not read --descriptionFile \/nonexistent\/description\.md: /,
    );
  });
});
