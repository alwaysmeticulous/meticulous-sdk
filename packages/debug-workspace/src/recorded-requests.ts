import type {
  NumberedRecording,
  RecordedRequest,
  SessionWithRequests,
} from "./recorded-requests.types";

// The timeline cuts request bodies to the project's max request body length
// (250,000 characters by default), so a key may only use a prefix well within it.
const KEY_BODY_PREFIX_LENGTH = 200;

/**
 * Every recorded request in the order it started, numbered from 1. Polly's
 * `_order` only counts repeats of an identical request (most entries are
 * `_order` 0), so it can't tell recordings apart.
 */
export const listRecordedRequests = (
  session: SessionWithRequests,
): NumberedRecording[] =>
  Object.entries(session.pollyHAR?.pollyHAR ?? {})
    .flatMap(([recordingName, recording]) =>
      (recording?.log?.entries ?? []).map((entry) => ({
        entry,
        recordingName,
      })),
    )
    .sort((a, b) =>
      compareStartTimes(a.entry.startedDateTime, b.entry.startedDateTime),
    )
    .map((recording, index) => ({ ...recording, number: index + 1 }));

/**
 * What identifies a recording a replay served (the timeline's
 * `matchedRequest`) among the session's: its request, the start of its body,
 * start time and Polly order. Two requests to one URL in the same millisecond
 * both have `_order` 0, so only their bodies tell them apart.
 */
export const recordingKey = (entry: RecordedRequest): string =>
  JSON.stringify([
    entry.request?.method ?? "",
    entry.request?.url ?? "",
    (entry.request?.postData?.text ?? "").slice(0, KEY_BODY_PREFIX_LENGTH),
    entry.startedDateTime ?? "",
    entry._order ?? 0,
  ]);

// ISO timestamps compare as strings; entries without one go last.
const compareStartTimes = (
  a: string | undefined,
  b: string | undefined,
): number => {
  if (a === b) {
    return 0;
  }
  if (a == null) {
    return 1;
  }
  if (b == null) {
    return -1;
  }
  return a < b ? -1 : 1;
};
