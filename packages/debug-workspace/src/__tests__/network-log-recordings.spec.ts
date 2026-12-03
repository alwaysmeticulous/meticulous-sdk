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
import { generateDebugDerivedFiles } from "../generate-debug-derived-files";

const recording = (url: string, startedDateTime: string) => ({
  _order: 0,
  startedDateTime,
  request: { method: "GET", url },
  response: { status: 200 },
});

const FIRST = recording(
  "https://app.example.com/api/items?page=1",
  "2026-11-20T10:00:01.000Z",
);
const SECOND = recording(
  "https://app.example.com/api/items?page=2",
  "2026-11-20T10:00:02.000Z",
);

const stub = (url: string, matchedRequest: unknown) => ({
  kind: "pollyReplay",
  virtualTimeStart: 10,
  virtualTimeEnd: 10,
  data: {
    result: matchedRequest == null ? "failure" : "success",
    pollyRequest: { request: { method: "GET", url } },
    matchedRequest,
  },
});

describe("network-log", () => {
  let workspace: string;
  let debugDataDir: string;

  beforeEach(() => {
    workspace = mkdtempSync(join(tmpdir(), "met-network-log-"));
    debugDataDir = join(workspace, DEBUG_DATA_DIRECTORY);
    const replayDir = join(debugDataDir, "replays", "head", "replay-1");
    mkdirSync(replayDir, { recursive: true });
    const timeline = [
      stub("http://10.0.0.1:3000/api/items?page=2", SECOND),
      stub("http://10.0.0.1:3000/api/items?page=1", FIRST),
      stub("http://10.0.0.1:3000/api/items?page=3", null),
      stub("http://10.0.0.1:3000/api/new-endpoint", null),
      {
        kind: "webSocket",
        virtualTimeStart: 20,
        virtualTimeEnd: 20,
        data: {
          event: "connection-opened",
          url: "wss://rt.example.com/socket?token=secret",
        },
      },
    ];
    writeFileSync(
      join(replayDir, "timeline.ndjson"),
      timeline.map((entry) => JSON.stringify(entry)).join("\n") + "\n",
    );
    writeFileSync(
      join(replayDir, "launchBrowserAndReplayParams.json"),
      JSON.stringify({ session: { id: "session-1" } }),
    );
    const sessionDir = join(debugDataDir, "sessions", "session-1");
    mkdirSync(sessionDir, { recursive: true });
    writeFileSync(
      join(sessionDir, "data.json"),
      JSON.stringify({
        pollyHAR: {
          pollyHAR: { Meticulous_1: { log: { entries: [SECOND, FIRST] } } },
        },
      }),
    );
    generateDebugDerivedFiles(workspace);
  });

  afterEach(() => {
    rmSync(workspace, { recursive: true, force: true });
  });

  const networkLog = () =>
    readFileSync(
      join(debugDataDir, "network-log", "head-replay-1.txt"),
      "utf8",
    ).split("\n");

  it("tells apart recordings that share Polly's _order", () => {
    const [second, first] = networkLog();

    expect(second).toContain("rec=#2@");
    expect(first).toContain("rec=#1@");
  });

  it("lists the session's recordings of an unmatched request's endpoint, or none", () => {
    const [, , unmatched, unrecorded] = networkLog();

    expect(unmatched).toContain("NO-RECORDING recorded-same-endpoint=#1,#2");
    expect(unrecorded).toContain("NO-RECORDING recorded-same-endpoint=none");
  });

  it("redacts WebSocket URLs in the events index", () => {
    const eventsIndex = readFileSync(
      join(debugDataDir, "events-index", "head-replay-1.txt"),
      "utf8",
    );

    expect(eventsIndex).not.toContain("secret");
  });
});
