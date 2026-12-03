import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DEBUG_DATA_DIRECTORY } from "../debug-constants";
import type { DebugContext } from "../debug.types";
import { generateHeadVsBase } from "../generate-head-vs-base";

const debugContext = {
  replayDiffs: [
    {
      id: "diff-1",
      headReplayId: "head-1",
      baseReplayId: "base-1",
      sessionId: "s1",
      numScreenshotDiffs: 1,
    },
  ],
} as DebugContext;

describe("generateHeadVsBase", () => {
  let workspace: string;
  let debugDataDir: string;

  beforeEach(() => {
    workspace = mkdtempSync(join(tmpdir(), "met-head-vs-base-"));
    debugDataDir = join(workspace, DEBUG_DATA_DIRECTORY);
  });

  afterEach(() => {
    rmSync(workspace, { recursive: true, force: true });
  });

  const write = (path: string, content: string) => {
    const fullPath = join(debugDataDir, path);
    mkdirSync(join(fullPath, ".."), { recursive: true });
    writeFileSync(fullPath, content);
  };
  const read = (file: string) =>
    readFileSync(
      join(debugDataDir, "head-vs-base", "head-1-vs-base-1", file),
      "utf8",
    );
  const params = (overrides: Record<string, unknown>) =>
    JSON.stringify({
      replayId: "differs-always",
      appUrl: "http://10.0.0.1:3000",
      featureFlags: { fastScroll: false },
      ...overrides,
    });

  it("reports only differences that aren't per-replay noise", () => {
    write(
      "replays/base/base-1/logs.deterministic.filtered.txt",
      "start\nGET http://10.0.0.1:3000/api/me\nrendered list\n",
    );
    write(
      "replays/head/head-1/logs.deterministic.filtered.txt",
      "start\nGET http://10.0.0.9:3000/api/me\nTypeError: x is undefined\n",
    );
    write(
      "network-log/base-base-1.txt",
      "[3] vt=10 GET https://app/api/me -> 200 (success) rec=#1@10:00:00.000 match=exact\n",
    );
    write(
      "network-log/head-head-1.txt",
      "[4] vt=12 GET https://app/api/me -> 200 (success) rec=#1@10:00:00.000 match=exact\n",
    );
    write("replays/base/base-1/launchBrowserAndReplayParams.json", params({}));
    write(
      "replays/head/head-1/launchBrowserAndReplayParams.json",
      params({
        replayId: "other",
        screenshottingOptions: { compareTo: { testRunId: "other-run" } },
        featureFlags: { fastScroll: true },
        customerFeatureFlagOverrides: { newNav: true },
      }),
    );

    const result = generateHeadVsBase(debugContext, workspace);

    expect(read("logs.diff")).toContain("+ TypeError: x is undefined");
    expect(read("logs.diff")).not.toMatch(/^[-+] GET/m);
    expect(read("replay-settings.txt")).toContain("fastScroll");
    expect(read("replay-settings.txt")).not.toMatch(/replayId|testRunId/);
    expect(result["head-1-vs-base-1"]).toMatchObject({
      logsDiffer: true,
      networkDiffers: false,
      replaySettingsDiffer: true,
      featureFlagOverrides: { head: { newNav: true }, base: null },
    });
  });

  it("compares entries that start at the same virtual time regardless of their order", () => {
    write(
      "network-log/base-base-1.txt",
      "[1] vt=0 GET http://h/a.js -> 200 (asset)\n[2] vt=0 GET http://h/b.js -> 200 (asset)\n[3] vt=5 GET http://h/c -> 200 (success)\n",
    );
    write(
      "network-log/head-head-1.txt",
      "[1] vt=0 GET http://h/b.js -> 200 (asset)\n[2] vt=0 GET http://h/a.js -> 200 (asset)\n[3] vt=5 GET http://h/c -> 200 (success)\n",
    );
    write("replays/base/base-1/logs.deterministic.filtered.txt", "");
    write("replays/head/head-1/logs.deterministic.filtered.txt", "");

    expect(
      generateHeadVsBase(debugContext, workspace)["head-1-vs-base-1"],
    ).toMatchObject({
      networkDiffers: false,
    });
  });

  it("skips a pair whose replays weren't downloaded", () => {
    expect(generateHeadVsBase(debugContext, workspace)).toEqual({});
  });
});
