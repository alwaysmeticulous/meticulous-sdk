import { mkdirSync, writeFileSync } from "fs";
import { join } from "path";
import { DEBUG_DATA_DIRECTORY } from "./debug-constants";
import { getGraphQLOperationNames } from "./format-polly-replay";
import { listRecordedRequests } from "./recorded-requests";
import type {
  NumberedRecording,
  RecordedRequest,
  SessionWithRequests,
} from "./recorded-requests.types";

const MAX_BODY_PREVIEW_LENGTH = 300;
const BODY_PREVIEW_SCAN_LENGTH = MAX_BODY_PREVIEW_LENGTH * 4;
const MAX_FULL_BODY_LENGTH = 256 * 1024;
const MAX_PRETTY_PRINT_LENGTH = 2 * 1024 * 1024;

/**
 * Writes `session-requests/<sessionId>.txt` for a downloaded session (its
 * parsed `data.json`): every recorded network request on one line, numbered
 * in the order they started (`#<n>`, which `network-log/` shows as `rec=#<n>`
 * for the recording a replayed request was served), followed by the requests
 * recorded more than once. Saves digging request and response bodies out of the session's
 * single-line `data.json`. Returns whether it wrote the file.
 */
export const writeSessionRequests = (
  workspaceDir: string,
  sessionId: string,
  session: SessionWithRequests,
): boolean => {
  try {
    const lines = formatSessionRequests(session);
    if (lines == null) {
      return false;
    }
    const outDir = join(workspaceDir, DEBUG_DATA_DIRECTORY, "session-requests");
    mkdirSync(outDir, { recursive: true });
    writeFileSync(join(outDir, `${sessionId}.txt`), lines.join("\n") + "\n");
    const fullBodies = collectFullBodies(listRecordedRequests(session));
    if (fullBodies.length > 0) {
      const bodiesDir = join(outDir, sessionId);
      mkdirSync(bodiesDir, { recursive: true });
      for (const { fileName, content } of fullBodies) {
        writeFileSync(join(bodiesDir, fileName), content);
      }
    }
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(
      `  Warning: Could not index the requests of session ${sessionId}: ${message}`,
    );
    return false;
  }
};

export const formatSessionRequests = (
  session: SessionWithRequests,
): string[] | null => {
  const entries = listRecordedRequests(session);
  if (entries.length === 0) {
    return null;
  }
  const showRecordingName =
    Object.keys(session.pollyHAR?.pollyHAR ?? {}).length > 1;

  const lines = [
    `Recorded network requests (${entries.length}), numbered in the order they started. Format:`,
    "#<n> @<recorded time> METHOD URL [op=<GraphQL operation>] -> <status> [<response bytes>B] [patched=<source>] [req=<request body>] [res=<response body>] [full=<n>.txt]",
    `Bodies are cut at ${MAX_BODY_PREVIEW_LENGTH} characters. full=<n>.txt marks a request whose request and response bodies are in`,
    `full, pretty-printed, in the directory next to this file named after the session (each cut at ${MAX_FULL_BODY_LENGTH / 1024} KB).`,
    "",
  ];
  for (const recording of entries) {
    lines.push(formatRecordedRequest(recording, showRecordingName));
  }

  const repeated = findRepeatedRequests(entries);
  if (repeated.length > 0) {
    lines.push(
      "",
      `== Requests recorded more than once with the same method, URL and body (${repeated.length}). A replay`,
      "== serves their recordings in recorded order, so one call more or fewer shifts which recording each later call gets.",
      ...repeated.map(
        ({ key, numbers }) =>
          `${key} x${numbers.length}: ${numbers.map((n) => `#${n}`).join(" ")}`,
      ),
    );
  }
  return lines;
};

const formatRecordedRequest = (
  { number, entry, recordingName }: NumberedRecording,
  showRecordingName: boolean,
): string => {
  const url = entry.request?.url ?? "?";
  const requestBody = entry.request?.postData?.text;
  const operation = getGraphQLOperationNames(url, requestBody);
  const content = entry.response?.content;
  const responseText = getResponseText(entry);
  const parts = [
    `#${number}`,
    ...(showRecordingName ? [`(${recordingName})`] : []),
    `@${entry.startedDateTime?.slice(11, 23) ?? "?"}`,
    entry.request?.method ?? "?",
    url,
    ...(operation ? [`op=${operation}`] : []),
    "->",
    `${entry.response?.status ?? "?"}`,
    ...(content?.size != null ? [`${content.size}B`] : []),
    ...(entry._meticulousNetworkPatched != null
      ? [`patched=${entry._meticulousNetworkPatched}`]
      : []),
    ...(requestBody ? [`req=${preview(requestBody)}`] : []),
    ...(responseText != null ? [`res=${preview(responseText)}`] : []),
    ...(hasCutBody(entry) ? [`full=${number}.txt`] : []),
  ];
  return parts.join(" ");
};

/** Full bodies of the requests whose request or response body is cut in the index. */
const collectFullBodies = (
  recordings: NumberedRecording[],
): Array<{ fileName: string; content: string }> =>
  recordings
    .filter(({ entry }) => hasCutBody(entry))
    .map(({ number, entry }) => ({
      fileName: `${number}.txt`,
      content: [
        `#${number} ${entry.request?.method ?? "?"} ${entry.request?.url ?? "?"} -> ${entry.response?.status ?? "?"}`,
        "",
        "== Request body",
        formatFullBody(entry.request?.postData?.text),
        "",
        "== Response body",
        formatFullBody(getResponseText(entry)),
        "",
      ].join("\n"),
    }));

const hasCutBody = (entry: RecordedRequest): boolean =>
  isCut(entry.request?.postData?.text) || isCut(getResponseText(entry));

const isCut = (body: string | undefined): boolean =>
  body != null &&
  (body.length > BODY_PREVIEW_SCAN_LENGTH ||
    toSingleLine(body).length > MAX_BODY_PREVIEW_LENGTH);

const getResponseText = (entry: RecordedRequest): string | undefined => {
  const content = entry.response?.content;
  return content?.text && content.encoding !== "base64"
    ? content.text
    : undefined;
};

const formatFullBody = (body: string | undefined): string => {
  if (body == null || body === "") {
    return "(none)";
  }
  let formatted = body;
  if (body.length <= MAX_PRETTY_PRINT_LENGTH) {
    try {
      formatted = JSON.stringify(JSON.parse(body), null, 2);
    } catch {
      // Not JSON: kept as recorded.
    }
  }
  return formatted.length > MAX_FULL_BODY_LENGTH
    ? `${formatted.slice(0, MAX_FULL_BODY_LENGTH)}\n... (cut: ${formatted.length} characters in total)`
    : formatted;
};

/** Requests with the same method, full URL and request body. */
const findRepeatedRequests = (
  recordings: NumberedRecording[],
): Array<{ key: string; numbers: number[] }> => {
  const groups = new Map<string, { key: string; numbers: number[] }>();
  for (const { number, entry } of recordings) {
    const method = entry.request?.method ?? "?";
    const url = entry.request?.url ?? "?";
    const requestBody = entry.request?.postData?.text ?? "";
    const identity = JSON.stringify([method, url, requestBody]);
    const group = groups.get(identity);
    if (group != null) {
      group.numbers.push(number);
      continue;
    }
    const operation = getGraphQLOperationNames(url, requestBody);
    groups.set(identity, {
      key: `${method} ${url}${operation ? ` op=${operation}` : ""}`,
      numbers: [number],
    });
  }
  return [...groups.values()].filter(({ numbers }) => numbers.length > 1);
};

const preview = (body: string): string => {
  const singleLine = toSingleLine(body);
  return isCut(body)
    ? `${singleLine.slice(0, MAX_BODY_PREVIEW_LENGTH)}...`
    : singleLine;
};

// Only a prefix is collapsed, so a multi-MB body isn't scanned in full.
const toSingleLine = (body: string): string =>
  body
    .slice(0, BODY_PREVIEW_SCAN_LENGTH)
    .replace(/\s+/g, " ")
    .replace(/\p{Cc}/gu, " ");
