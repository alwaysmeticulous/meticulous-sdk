const REDACTED = "<redacted>";
const RELATIVE_URL_BASE = "http://relative.invalid";

// A JWT, an email address, or a long opaque token with digits in it. Tested
// on a decoded path segment, which can contain `/` and line breaks.
const SECRET_LOOKING_SEGMENT =
  /^(?:[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}|.*@.*|(?=.*\d)[A-Za-z0-9._~%+=/-]{24,})$/s;

/**
 * Removes what commonly carries credentials or personal data in WebSocket and
 * EventSource URLs, which typically authenticate in the URL itself: user info,
 * every query value (names are kept), the fragment, and path segments that
 * look like tokens or email addresses. Relative URLs, which EventSource
 * allows, stay relative.
 */
export const redactUrlSecrets = (url: string): string => {
  const absolute = parseUrl(url);
  if (absolute != null) {
    return `${absolute.protocol}//${absolute.host}${redactPathAndQuery(absolute)}`;
  }
  const relative = parseUrl(url, RELATIVE_URL_BASE);
  if (relative != null) {
    return formatRelativeUrl(url, relative);
  }
  return redactUnparseableUrl(url);
};

const parseUrl = (url: string, base?: string): URL | null => {
  try {
    return new URL(url, base);
  } catch {
    return null;
  }
};

const formatRelativeUrl = (url: string, parsed: URL): string => {
  const pathAndQuery = redactPathAndQuery(parsed);
  if (parsed.origin !== RELATIVE_URL_BASE) {
    return `//${parsed.host}${pathAndQuery}`;
  }
  return /^[/\\]/.test(url.trim()) ? pathAndQuery : pathAndQuery.slice(1);
};

const redactPathAndQuery = (parsed: URL): string => {
  const query = [...parsed.searchParams.keys()]
    .map((name) => `${encodeURIComponent(name)}=${REDACTED}`)
    .join("&");
  return `${redactPath(parsed.pathname)}${query ? `?${query}` : ""}`;
};

const redactUnparseableUrl = (url: string): string => {
  const queryStart = url.search(/[?#]/);
  if (queryStart === -1) {
    return redactPath(url);
  }
  const path = redactPath(url.slice(0, queryStart));
  const rest = url.slice(queryStart);
  return rest.length > 1 ? `${path}?${REDACTED}` : `${path}${rest}`;
};

const redactPath = (path: string): string =>
  path
    .split("/")
    .map((segment) =>
      SECRET_LOOKING_SEGMENT.test(decodeSafely(segment)) ? REDACTED : segment,
    )
    .join("/");

const decodeSafely = (segment: string): string => {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
};
