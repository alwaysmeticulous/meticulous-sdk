import { existsSync, readFileSync } from "fs";
import { join } from "path";
import { listRecordedRequests, recordingKey } from "./recorded-requests";
import type {
  NumberedRecording,
  RecordedRequest,
  SessionWithRequests,
} from "./recorded-requests.types";

const MAX_LISTED_RECORDINGS = 6;

/** The recordings of the session a replay replayed, numbered as in `session-requests/`. */
export interface SessionRecordings {
  /** `#<n>` numbers per `METHOD path`. */
  byEndpoint: Map<string, number[]>;
  /** Recordings per `recordingKey`. */
  byKey: Map<string, NumberedRecording>;
}

/**
 * Loads the recordings of the session a replay replayed (from its launch
 * params), cached per session, as head and base usually replay the same one.
 */
export const createSessionRecordingsLoader = (debugDataDir: string) => {
  const cache = new Map<string, SessionRecordings | null>();
  return (replayDirPath: string): SessionRecordings | null => {
    const sessionId = readReplayedSessionId(replayDirPath);
    if (sessionId == null) {
      return null;
    }
    const cached = cache.get(sessionId);
    if (cached !== undefined) {
      return cached;
    }
    const recordings = loadRecordings(
      join(debugDataDir, "sessions", sessionId, "data.json"),
    );
    cache.set(sessionId, recordings);
    return recordings;
  };
};

/** The recording a replay served, if it's in the session. */
export const findRecording = (
  recordings: SessionRecordings,
  served: RecordedRequest,
): NumberedRecording | undefined => recordings.byKey.get(recordingKey(served));

/** e.g. `recorded-same-endpoint=#3,#7` or `recorded-same-endpoint=none`. */
export const describeRecordedEndpoint = (
  recordings: SessionRecordings,
  method: string | undefined,
  url: string | undefined,
): string => {
  const numbers = recordings.byEndpoint.get(endpointKey(method, url)) ?? [];
  if (numbers.length === 0) {
    return "recorded-same-endpoint=none";
  }
  const shown = numbers.slice(0, MAX_LISTED_RECORDINGS).map((n) => `#${n}`);
  const more = numbers.length - MAX_LISTED_RECORDINGS;
  return `recorded-same-endpoint=${shown.join(",")}${more > 0 ? `,+${more} more` : ""}`;
};

export const readReplayedSessionId = (replayDirPath: string): string | null => {
  const paramsPath = join(replayDirPath, "launchBrowserAndReplayParams.json");
  if (!existsSync(paramsPath)) {
    return null;
  }
  try {
    const params = JSON.parse(readFileSync(paramsPath, "utf8")) as {
      session?: { id?: unknown };
    };
    return typeof params.session?.id === "string" ? params.session.id : null;
  } catch {
    return null;
  }
};

const loadRecordings = (dataPath: string): SessionRecordings | null => {
  if (!existsSync(dataPath)) {
    return null;
  }
  try {
    const session = JSON.parse(
      readFileSync(dataPath, "utf8"),
    ) as SessionWithRequests;
    const recordings: SessionRecordings = {
      byEndpoint: new Map(),
      byKey: new Map(),
    };
    for (const recording of listRecordedRequests(session)) {
      const { number, entry } = recording;
      const endpoint = endpointKey(entry.request?.method, entry.request?.url);
      const numbers = recordings.byEndpoint.get(endpoint) ?? [];
      numbers.push(number);
      recordings.byEndpoint.set(endpoint, numbers);
      recordings.byKey.set(recordingKey(entry), recording);
    }
    return recordings;
  } catch {
    return null;
  }
};

// The path only: the replay's host never matches the recorded one.
const endpointKey = (
  method: string | undefined,
  url: string | undefined,
): string => {
  let path = url ?? "?";
  try {
    path = new URL(path).pathname;
  } catch {
    path = path.split("?")[0];
  }
  return `${(method ?? "?").toUpperCase()} ${path}`;
};
