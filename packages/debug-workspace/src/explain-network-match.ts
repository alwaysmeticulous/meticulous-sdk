const MAX_BODY_PARSE_LENGTH = 200_000;
const MAX_LISTED_DIFFERENCES = 4;
// Bounds the walk of two large JSON bodies; past it the count shows as `+N+`.
const MAX_COUNTED_BODY_DIFFERENCES = 500;
const MAX_VALUE_LENGTH = 40;

interface RequestLike {
  url?: string;
  postData?: { text?: string };
}

/**
 * What differs between the request the app sent and the recording it was
 * served, for a loose match: the path, query parameters and JSON body fields,
 * e.g. `differs=query.page:"2"→"1",body.variables.id:"5"→"7"`.
 */
export const explainRequestDifference = (
  sent: RequestLike,
  served: RequestLike,
): string | undefined => {
  const bodyDifferences = diffBody(sent.postData?.text, served.postData?.text);
  const differences = [
    ...diffPath(sent.url, served.url),
    ...diffQuery(sent.url, served.url),
    ...bodyDifferences,
  ];
  if (differences.length === 0) {
    return undefined;
  }
  const shown = differences.slice(0, MAX_LISTED_DIFFERENCES);
  const more = differences.length - shown.length;
  const atLeast =
    bodyDifferences.length >= MAX_COUNTED_BODY_DIFFERENCES ? "+" : "";
  return `differs=${shown.join(",")}${more > 0 ? `,+${more}${atLeast} more` : ""}`;
};

interface DimensionExplanation {
  relation?: string;
  reason?: string;
  detail?: string;
}

interface IndexPart {
  key?: string;
  kind?: string;
  reason?: string;
  detail?: string;
  match?: { explanation?: IndexExplanation };
}

interface IndexExplanation {
  dimensions?: Record<string, DimensionExplanation>;
  matchedTier?: string;
  rankReasons?: readonly string[];
  ignoredStableDifference?: boolean;
  matchedAcrossHosts?: boolean;
}

export interface IndexDecision {
  kind?: string;
  reason?: string;
  detail?: string;
  explanation?: IndexExplanation;
  parts?: readonly IndexPart[];
}

/**
 * Why the request match index chose a recording, or found none: the request
 * parts (e.g. a batch's operations) it couldn't match and why, and for a
 * match the dimensions it had to relax, e.g.
 * `why=query:relaxed(extra-param),body:dropped`.
 */
export const explainIndexDecision = (
  decision: IndexDecision,
): string | undefined => {
  const reasons: string[] = [];
  for (const part of decision.parts ?? []) {
    if (part.kind === "no-match") {
      reasons.push(
        `${part.key ?? "part"}:no-match(${[part.reason, part.detail].filter(Boolean).join(": ")})`,
      );
    } else {
      reasons.push(...describeExplanation(part.match?.explanation));
    }
  }
  if (decision.kind === "no-match" && decision.detail) {
    reasons.unshift(`detail(${decision.detail})`);
  }
  reasons.push(...describeExplanation(decision.explanation));
  const unique = [...new Set(reasons)];
  if (unique.length === 0) {
    return undefined;
  }
  const shown = unique.slice(0, MAX_LISTED_DIFFERENCES);
  const more = unique.length - shown.length;
  return `why=${shown.join(",").replace(/\s+/g, " ")}${more > 0 ? `,+${more} more` : ""}`;
};

const describeExplanation = (
  explanation: IndexExplanation | undefined,
): string[] => {
  if (explanation == null) {
    return [];
  }
  const reasons = Object.entries(explanation.dimensions ?? {})
    .filter(([, dimension]) => dimension.relation !== "exact")
    .map(
      ([name, dimension]) =>
        `${name}:${dimension.relation ?? "?"}${dimension.reason ? `(${dimension.reason})` : ""}`,
    );
  if (explanation.matchedTier != null && explanation.matchedTier !== "exact") {
    reasons.push(`tier:${explanation.matchedTier}`);
  }
  if (explanation.ignoredStableDifference === true) {
    reasons.push("ignored-stable-difference");
  }
  return reasons;
};

const diffPath = (
  sentUrl: string | undefined,
  servedUrl: string | undefined,
): string[] => {
  const sent = parseUrl(sentUrl);
  const served = parseUrl(servedUrl);
  return sent != null && served != null && sent.pathname !== served.pathname
    ? [`path:${quote(sent.pathname)}→${quote(served.pathname)}`]
    : [];
};

const diffQuery = (
  sentUrl: string | undefined,
  servedUrl: string | undefined,
): string[] => {
  const sent = parseUrl(sentUrl);
  const served = parseUrl(servedUrl);
  if (sent == null || served == null) {
    return [];
  }
  const names = new Set([
    ...sent.searchParams.keys(),
    ...served.searchParams.keys(),
  ]);
  return [...names].flatMap((name) => {
    const sentPresent = sent.searchParams.has(name);
    const servedPresent = served.searchParams.has(name);
    const sentValue = sent.searchParams.getAll(name).join("&");
    const servedValue = served.searchParams.getAll(name).join("&");
    return sentPresent === servedPresent && sentValue === servedValue
      ? []
      : [
          `query.${name}:${formatPresence(sentPresent, sentValue)}→${formatPresence(servedPresent, servedValue)}`,
        ];
  });
};

const diffBody = (
  sent: string | undefined,
  served: string | undefined,
): string[] => {
  if ((sent ?? "") === (served ?? "")) {
    return [];
  }
  const sentJson = parseJson(sent);
  const servedJson = parseJson(served);
  if (sentJson === undefined || servedJson === undefined) {
    return [`body:${describeRawBody(sent)}→${describeRawBody(served)}`];
  }
  const differences: string[] = [];
  collectJsonDifferences(sentJson, servedJson, "body", differences);
  return differences;
};

const collectJsonDifferences = (
  sent: unknown,
  served: unknown,
  path: string,
  out: string[],
): void => {
  if (out.length >= MAX_COUNTED_BODY_DIFFERENCES) {
    return;
  }
  if (
    isContainer(sent) &&
    isContainer(served) &&
    Array.isArray(sent) === Array.isArray(served)
  ) {
    const keys = new Set([...Object.keys(sent), ...Object.keys(served)]);
    for (const key of keys) {
      if (out.length >= MAX_COUNTED_BODY_DIFFERENCES) {
        return;
      }
      collectJsonDifferences(
        (sent as Record<string, unknown>)[key],
        (served as Record<string, unknown>)[key],
        `${path}.${key}`,
        out,
      );
    }
    return;
  }
  if (JSON.stringify(sent) !== JSON.stringify(served)) {
    out.push(`${path}:${formatJsonValue(sent)}→${formatJsonValue(served)}`);
  }
};

const isContainer = (value: unknown): value is object =>
  typeof value === "object" && value !== null;

const formatJsonValue = (value: unknown): string =>
  value === undefined ? "(absent)" : truncate(JSON.stringify(value));

const formatPresence = (present: boolean, value: string): string =>
  present ? quote(value) : "(absent)";

const describeRawBody = (body: string | undefined): string =>
  body == null || body === "" ? "(empty)" : `${body.length}chars`;

const quote = (value: string): string => truncate(JSON.stringify(value));

const truncate = (value: string): string =>
  value.length > MAX_VALUE_LENGTH
    ? `${value.slice(0, MAX_VALUE_LENGTH)}…`
    : value;

const parseJson = (body: string | undefined): unknown => {
  if (body == null || body === "" || body.length > MAX_BODY_PARSE_LENGTH) {
    return undefined;
  }
  try {
    return JSON.parse(body) as unknown;
  } catch {
    return undefined;
  }
};

const parseUrl = (url: string | undefined): URL | undefined => {
  if (url == null) {
    return undefined;
  }
  try {
    return new URL(url);
  } catch {
    return undefined;
  }
};
