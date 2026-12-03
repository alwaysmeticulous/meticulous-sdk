import type { FormatDetail, TimelineEntry } from "./debug.types";
import { formatPollyReplayDetail } from "./format-polly-replay";
import { formatSimulatedUserEvent } from "./format-simulated-user-event";
import { formatErrorStackFrames } from "./format-stack-frames";
import { redactUrlSecrets } from "./redact-url-secrets";
import {
  screenshotIdentifierToBaseName,
  type ScreenshotIdentifier,
} from "./screenshot-identifier";
import { findRecording, type SessionRecordings } from "./session-recordings";

export const formatTimelineEntry = (
  entry: TimelineEntry,
  fileIndex: number,
  formatDetail: FormatDetail,
): string => {
  const vt = formatVt(entry);
  const base = `[${fileIndex}] vt=${vt} kind=${entry.kind}`;
  const detail = formatDetail(entry);
  return detail ? `${base} ${detail}` : base;
};

export const formatNetworkEntry = (
  entry: TimelineEntry,
  fileIndex: number,
  formatDetail: FormatDetail,
): string => {
  const vt = formatVt(entry);
  const base = `[${fileIndex}] vt=${vt}`;
  return `${base} ${formatDetail(entry)}`;
};

// Memoized: an entry is formatted for the events index, the network log and
// each screenshot context it falls in, and a pollyReplay detail can be costly.
export const createDetailFormatter = (
  recordings: SessionRecordings | null,
): FormatDetail => {
  const details = new Map<TimelineEntry, string>();
  return (entry) => {
    let detail = details.get(entry);
    if (detail === undefined) {
      detail = toSingleTextLine(getKindSpecificDetail(entry, recordings));
      details.set(entry, detail);
    }
    return detail;
  };
};

/**
 * The request of a stubbed request that found no recording. One that matched
 * a recorded failure found its recording.
 */
export const getUnmatchedRequest = (
  entry: TimelineEntry,
): { method: string | undefined; url: string | undefined } | undefined => {
  if (
    entry.kind !== "pollyReplay" ||
    entry.data?.result !== "failure" ||
    entry.data.recordedFailure != null
  ) {
    return undefined;
  }
  const polly = entry.data.pollyRequest as
    | { request?: { method?: string; url?: string } }
    | undefined;
  return { method: polly?.request?.method, url: polly?.request?.url };
};

export const getScreenshotIdentifierString = (
  entry: TimelineEntry,
): string | null => {
  const id = entry.data?.identifier;
  if (id == null) {
    return null;
  }
  return formatScreenshotIdentifier(id);
};

export const getKindSpecificDetail = (
  entry: TimelineEntry,
  recordings: SessionRecordings | null,
): string => {
  const data = entry.data ?? {};

  switch (entry.kind) {
    case "screenshot":
      return `id=${formatScreenshotIdentifier(data.identifier)}`;

    case "pollyReplay":
      return formatPollyReplayDetail(
        data,
        recordings == null
          ? undefined
          : (served) => findRecording(recordings, served),
      );

    case "passedThroughNetworkRequest": {
      const req = (data.request as Record<string, unknown>) ?? {};
      return `${req.method ?? "?"} ${String(req.url ?? "?")} (passed-through)`;
    }

    case "assetLoadNetworkRequest": {
      const req = (data.request as Record<string, unknown>) ?? {};
      const resp = (data.response as Record<string, unknown>) ?? {};
      const status = resp.statusCode ?? "?";
      return `${req.method ?? "?"} ${String(req.url ?? "?")} -> ${status} (asset)`;
    }

    case "customResponseOverrideNetworkRequest": {
      const req = (data.request as Record<string, unknown>) ?? {};
      return `${req.method ?? "?"} ${String(req.url ?? "?")} (custom-override)`;
    }

    case "consoleMessage": {
      const type = data.type ?? "?";
      const msg = truncate(String(data.message ?? ""), 150);
      const [topFrame] = formatErrorStackFrames(data, 1);
      return topFrame
        ? `type=${type} msg=${msg} ${topFrame}`
        : `type=${type} msg=${msg}`;
    }

    case "urlChange":
    case "fullPageNavigation":
      return `url=${truncate(String(data.url ?? "?"), 120)}`;

    case "initialNavigation": {
      const url = truncate(String(data.url ?? "?"), 120);
      const status = data.status ?? "?";
      return `url=${url} -> ${status}`;
    }

    case "jsReplay": {
      const event = data.event ?? "?";
      return event === "simulate"
        ? formatSimulatedUserEvent(data)
        : `event=${event}`;
    }

    case "fatalError":
    case "assertionError":
    case "error": {
      const msg = truncate(String(data.message ?? data.type ?? ""), 150);
      const [topFrame] = formatErrorStackFrames(data, 1);
      return topFrame ? `${msg} ${topFrame}` : msg;
    }

    case "timeoutError": {
      const waitedFor = data.waitedFor ?? "?";
      const timeout = data.timeoutInMs ?? "?";
      return `waitedFor=${waitedFor} timeout=${timeout}ms`;
    }

    case "webSocket":
    case "eventSource": {
      const event = data.event ?? "?";
      const url = data.url
        ? truncate(redactUrlSecrets(String(data.url)), 120)
        : "";
      return `${event}${url ? ` url=${url}` : ""}`;
    }

    case "streamingFetch":
    case "streamingXhr": {
      const event = data.event ?? "?";
      const url = data.url ? truncate(String(data.url), 80) : "";
      const method = data.method ?? "";
      return `${event} ${method} ${url}`.trim();
    }

    case "applicationStorageAccess": {
      const storageType = data.storageType ?? "?";
      const key = truncate(String(data.key ?? "?"), 60);
      return `${storageType} key=${key} found=${data.didFindValue}`;
    }

    case "applicationStorageWrite": {
      const storageType = data.storageType ?? "?";
      const key = truncate(String(data.key ?? "?"), 60);
      return `${storageType} key=${key}`;
    }

    case "correctnessWarning":
    case "potentialFlakinessWarning": {
      const type = data.type ?? "?";
      return `type=${type}`;
    }

    case "debugEvent": {
      const type = data.type ?? "?";
      return `type=${type}`;
    }

    case "timelineEntryLimitReached": {
      const entryKind = data.entryKind ?? "?";
      const limit = data.limit ?? "?";
      return `entryKind=${entryKind} limit=${limit}`;
    }

    default:
      return "";
  }
};

const formatScreenshotIdentifier = (identifier: unknown): string => {
  if (identifier == null) {
    return "?";
  }
  if (typeof identifier === "string") {
    return identifier;
  }
  if (typeof identifier === "object") {
    return (
      screenshotIdentifierToBaseName(identifier as ScreenshotIdentifier) ?? "?"
    );
  }
  return String(identifier);
};

export const formatVt = (entry: TimelineEntry): string => {
  const vts = entry.virtualTimeStart;
  const vte = entry.virtualTimeEnd;
  if (vts == null && vte == null) {
    return "?";
  }
  if (vts === vte || vte == null) {
    return `${vts}`;
  }
  if (vts == null) {
    return `?-${vte}`;
  }
  return `${vts}-${vte}`;
};

export const truncate = (s: string, maxLen: number): string =>
  s.length > maxLen ? s.slice(0, maxLen) + "..." : s;

// One line per event, so a multi-line message (e.g. an error's) stays
// greppable, and no control characters, which make grep treat the file as
// binary.
export const toSingleTextLine = (s: string): string =>
  s.replace(/\s*\n\s*/g, " ").replace(/\p{Cc}/gu, " ");
