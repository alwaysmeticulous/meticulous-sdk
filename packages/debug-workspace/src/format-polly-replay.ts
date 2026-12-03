import {
  explainIndexDecision,
  explainRequestDifference,
  type IndexDecision,
} from "./explain-network-match";
import { describeMissingGraphQLFields } from "./graphql-missing-fields";
import { resolveServedResponseText } from "./served-response-text";

const MAX_BODY_PARSE_LENGTH = 200_000;

// Matching-ladder step names, from network matching's transformations.
const UNMATCHED_ATOMIC_OPERATION = "unmatched-atomic-operation";
const IDENTITY_STEP = "id";
// The ladder's "light" steps: they only normalise what never identifies a
// response (the replay's host, timestamps, JSON key order, empty bodies), so a
// match found by one is as good as exact. Any other step is a loose match.
const NORMALIZING_STEPS: ReadonlySet<string> = new Set([
  "custom",
  "swap-start-url-origin",
  "swap-start-url-same-hostname-cross-origin",
  "apply-custom-recorder-middleware",
  "url-decode-path",
  "drop-generic-path-prefixes",
  "replace-hostname-with-best-possible",
  "uniform-recent-ts",
  "uniform-limits-offsets",
  "drop-nextjs-buildid",
  "drop-port-and-protocol",
  "canonicalize-json-body",
  "canonicalize-trpc-input-location",
  "drop-empty-like-body",
  "drop-content-type",
  "drop-query-and-extensions-from-graphql",
]);
// Parts of the match method that mean the served recording may not fit the
// request, so what differs between the two is worth showing. `why=` is only
// there when the request match index relaxed something to match.
const LOOSE_PARTS =
  /^(?:match=loose:|match=index:partial-match|why=|BODY-IGNORED|QUERY-IGNORED|PARTIAL-BATCH)/;
const LOOSE_MATCH_MARKERS: ReadonlyArray<[string, readonly string[]]> = [
  ["BODY-IGNORED", ["drop-body", "drop-body-from-graphql"]],
  ["QUERY-IGNORED", ["drop-query"]],
  ["PARTIAL-BATCH", [UNMATCHED_ATOMIC_OPERATION]],
];

interface HarLikeEntry {
  _order?: number;
  startedDateTime?: string;
  _meticulousNetworkPatched?: string;
  request?: { url?: string; method?: string; postData?: { text?: string } };
  response?: {
    status?: number;
    content?: { text?: string; encoding?: string };
  };
}

/**
 * One `pollyReplay` (network stub) entry as a single line: the request, the
 * recorded response it was served, and how that recording was matched, so a
 * wrong match is visible without opening `timeline.ndjson`.
 *
 * `match=` is `exact`, `normalized:<step>` (as good as exact) or
 * `loose:<step>`. `SERVED-OTHER-URL=` marks a response recorded for a
 * different path, `BODY-IGNORED` / `QUERY-IGNORED` a match that ignored the
 * request body or query string, and `PARTIAL-BATCH` a batch with operations
 * left unmatched. `NO-RECORDING` marks a request nothing recorded matched, and
 * `RECORDED-FAILURE` one that matched a request that failed while recording,
 * which replay failed the same way. `rec=#<n>` is the served recording's number in
 * `session-requests/`, when `findRecording` can place it in the session.
 * `missing-fields=` lists fields a GraphQL query selects that the served
 * response lacks.
 */
export const formatPollyReplayDetail = (
  data: Record<string, unknown>,
  findRecording?: (
    served: HarLikeEntry,
  ) => { number: number; entry: HarLikeEntry } | undefined,
): string => {
  const polly = (data.pollyRequest as HarLikeEntry | undefined) ?? {};
  const matched = data.matchedRequest as HarLikeEntry | null | undefined;
  const request = polly.request ?? {};
  const url = String(request.url ?? "?");
  const operation = getGraphQLOperationNames(url, request.postData?.text);

  const parts = [
    `${request.method ?? "?"} ${url}`,
    ...(operation ? [`op=${operation}`] : []),
    "->",
    ...(matched?.response?.status != null
      ? [`${matched.response.status}`]
      : []),
    `(${typeof data.result === "string" ? data.result : "?"})`,
  ];

  const recording = matched == null ? undefined : findRecording?.(matched);
  if (matched != null) {
    parts.push(...formatRecording(matched, recording?.number));
    const matchedUrl = matched.request?.url;
    if (matchedUrl != null && getPath(matchedUrl) !== getPath(url)) {
      parts.push(`SERVED-OTHER-URL=${getPathAndQuery(matchedUrl)}`);
    }
  }

  const matchMethod = formatMatchMethod(data);
  parts.push(...matchMethod);
  if (
    matched?.request != null &&
    matchMethod.some((part) => LOOSE_PARTS.test(part))
  ) {
    const difference = explainRequestDifference(request, matched.request);
    if (difference != null) {
      parts.push(difference);
    }
  }
  if (matched != null) {
    // A recording of another operation (served by a loose match) lacks the
    // sent query's fields for reasons unrelated to the query.
    const missingFields = describeMissingGraphQLFields(
      getGraphQLRequestText(url, request.postData?.text),
      () =>
        isSameOperation(operation, matched, recording?.entry)
          ? resolveServedResponseText(matched, recording?.entry)
          : undefined,
    );
    if (missingFields != null) {
      parts.push(missingFields);
    }
  }
  if (data.result === "failure") {
    parts.push(...formatFailure(data, findRecording));
  }

  const repair = data.repairSource ?? matched?._meticulousNetworkPatched;
  if (typeof repair === "string") {
    parts.push(`repair=${repair}`);
  }
  return parts.join(" ");
};

// Unknown names on either side count as the same operation. The session's
// copy of the recorded request is preferred: the timeline's may be cut short.
const isSameOperation = (
  sentOperation: string | undefined,
  matched: HarLikeEntry,
  recording: HarLikeEntry | undefined,
): boolean => {
  const servedOperation = getGraphQLOperationNames(
    matched.request?.url ?? "",
    recording?.request?.postData?.text ?? matched.request?.postData?.text,
  );
  return (
    sentOperation == null ||
    servedOperation == null ||
    sentOperation === servedOperation
  );
};

// A GraphQL GET request carries its query in the URL instead of a body.
const getGraphQLRequestText = (
  url: string,
  body: string | undefined,
): string | undefined => {
  if (body != null && body !== "") {
    return body;
  }
  const params = parseUrl(url)?.searchParams;
  const query = params?.get("query");
  if (query == null) {
    return undefined;
  }
  return JSON.stringify({ query, operationName: params?.get("operationName") });
};

const formatRecording = (
  matched: HarLikeEntry,
  number: number | undefined,
): string[] => {
  const time = matched.startedDateTime?.slice(11, 23);
  if (number == null && !time) {
    return [];
  }
  return [`rec=#${number ?? "?"}${time ? `@${time}` : ""}`];
};

// A failure that matched a recording which itself failed while recording was
// reproduced, not left without a recording.
const formatFailure = (
  data: Record<string, unknown>,
  findRecording:
    | ((served: HarLikeEntry) => { number: number } | undefined)
    | undefined,
): string[] => {
  const recordedFailure = data.recordedFailure as
    | { matchedRequest?: HarLikeEntry }
    | null
    | undefined;
  if (recordedFailure == null) {
    return ["NO-RECORDING"];
  }
  const recorded = recordedFailure.matchedRequest;
  return [
    "RECORDED-FAILURE",
    ...(recorded != null
      ? formatRecording(recorded, findRecording?.(recorded)?.number)
      : []),
  ];
};

const formatMatchMethod = (data: Record<string, unknown>): string[] => {
  const parts: string[] = [];
  const transformations = data.transformationsApplied;
  if (Array.isArray(transformations)) {
    const steps = transformations.map(String);
    // The matching ladder is cumulative: every step up to the one that found a
    // recording is listed, so the last step says how far matching was loosened.
    const deciding = steps.filter((s) => s !== UNMATCHED_ATOMIC_OPERATION);
    parts.push(formatMatchStep(deciding[deciding.length - 1]));
    for (const [marker, markerSteps] of LOOSE_MATCH_MARKERS) {
      if (steps.some((s) => markerSteps.includes(s))) {
        parts.push(marker);
      }
    }
  }
  const index = data.matchIndex as IndexDecision | undefined;
  if (index?.kind != null) {
    parts.push(`match=index:${formatDecision(index)}`);
    const why = explainIndexDecision(index);
    if (why != null) {
      parts.push(why);
    }
  }
  const fallback = data.matchIndexFallback as IndexDecision | undefined;
  if (fallback?.kind != null) {
    parts.push(`index-declined=${formatDecision(fallback)}`);
  }
  return parts;
};

const formatMatchStep = (step: string | undefined): string => {
  if (step == null || step === IDENTITY_STEP) {
    return "match=exact";
  }
  return NORMALIZING_STEPS.has(step)
    ? `match=normalized:${step}`
    : `match=loose:${step}`;
};

const formatDecision = (decision: IndexDecision): string =>
  decision.reason ? `${decision.kind}(${decision.reason})` : `${decision.kind}`;

export const getGraphQLOperationNames = (
  url: string,
  body: string | undefined,
): string | undefined => {
  if (body != null && body.length <= MAX_BODY_PARSE_LENGTH) {
    try {
      const parsed: unknown = JSON.parse(body);
      const operations = (Array.isArray(parsed) ? parsed : [parsed])
        .map((op: unknown) =>
          op != null && typeof op === "object"
            ? (op as { operationName?: unknown }).operationName
            : undefined,
        )
        .filter((name): name is string => typeof name === "string");
      if (operations.length > 0) {
        return operations.join(",");
      }
    } catch {
      // Not a JSON body.
    }
  }
  return parseUrl(url)?.searchParams.get("operationName") ?? undefined;
};

const parseUrl = (url: string): URL | undefined => {
  try {
    return new URL(url);
  } catch {
    return undefined;
  }
};

// Paths rather than whole URLs: the replayed app's host (e.g. a preview URL)
// never matches the recorded one.
const getPath = (url: string): string =>
  parseUrl(url)?.pathname ?? url.split("?")[0];

const getPathAndQuery = (url: string): string => {
  const parsed = parseUrl(url);
  return parsed ? `${parsed.pathname}${parsed.search}` : url;
};
