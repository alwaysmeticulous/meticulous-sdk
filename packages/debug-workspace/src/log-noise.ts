export const NOISE_PLACEHOLDER = "<NOISE>";

/**
 * Values that differ between any two replays of the same session, so they
 * swamp a head-vs-base diff: tunnel and replay hosts, signed-URL parameters,
 * analytics IDs, build IDs and bundle hashes.
 */
const LOG_NOISE_PATTERNS: readonly RegExp[] = [
  // Meticulous secure tunnel hosts: no longer created, but older replays still log them.
  /https?:\/\/[a-z0-9]+-[a-z0-9-]+-[a-z0-9]+\.tunnel-\d+\.tunnels\.meticulous\.ai/g,
  /https?:\/\/[a-z0-9]+\.tunnel-\d+[^\s'")\]&]*/g,
  /https?:\/\/[a-z0-9-]+\.lhr\.life[^\s'")\]&]*/g,
  /https?:\/\/[a-z0-9-]+\.trycloudflare\.com[^\s'")\]&]*/g,
  // The replay's own host: a private pod or container IP, with or without a
  // port. Public-looking dotted numbers are left alone, as they can be versions.
  /\b(?:(?:10|127)\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])|192\.168)\.\d{1,3}\.\d{1,3}(?::\d{2,5})?\b/g,
  /X-Amz-Security-Token=[^\s&"']*/g,
  /X-Amz-Credential=[^\s&"']*/g,
  /X-Amz-Signature=[^\s&"']*/g,
  /X-Amz-Date=[^\s&"']*/g,
  /X-Amz-Expires=[^\s&"']*/g,
  /"distinct_id":"[^"]*"/g,
  /"token":"[^"]*"/g,
  /"\$device_id":"[^"]*"/g,
  /"\$session_id":"[^"]*"/g,
  /"\$anon_distinct_id":"[^"]*"/g,
  /"\$host":"[^"]*"/g,
  /"\$current_url":"[^"]*"/g,
  /"\$referrer":"[^"]*"/g,
  /"\$initial_referrer":"[^"]*"/g,
  /\/_next\/data\/[A-Za-z0-9_-]+\//g,
  /\/_next\/static\/[A-Za-z0-9_-]{8,}\//g,
  /(?<=["']?build_?id["']?\s*[:=]\s*["']?)[A-Za-z0-9._-]{6,}/gi,
  /(?<=[-./])[a-f0-9]{12,}(?=\.js)/g,
  /(?<=[-./])[a-f0-9]{12,}(?=\.css)/g,
  // Quoted or path-segment IDs and hashes. Requiring a digit keeps long
  // identifiers such as type names and class names.
  /(?<=["'/])(?=[A-Za-z_-]*\d)[A-Za-z0-9_-]{20,}(?=["'/])/g,
];

// Short content hashes in bundle file names, e.g. `index-BdJ3k9xQ.js`,
// `index-D-x3kP9q.js`, `main.3f2a1b9c.chunk.js` or `app.8e1f.css`.
const BUNDLE_HASH =
  /(?<=[-.])[A-Za-z0-9_-]{4,11}(?=\.(?:chunk\.)?(?:m?js|css)\b)/g;

const POSTHOG_LINE_PATTERNS = [
  /us\.i\.posthog\.com/,
  /\/decide\?/,
  /\/e\?ip=1/,
  /posthog-js/,
  /\$autocapture/,
  /\$pageview/,
  /\$pageleave/,
  /"event":"\$/,
];

export const isPostHogLine = (content: string): boolean =>
  POSTHOG_LINE_PATTERNS.some((p) => p.test(content));

export const filterLogLine = (line: string): string => {
  let result = line;
  for (const pattern of LOG_NOISE_PATTERNS) {
    result = result.replace(pattern, NOISE_PLACEHOLDER);
  }
  result = result.replace(BUNDLE_HASH, (hash) =>
    looksLikeHash(hash) ? NOISE_PLACEHOLDER : hash,
  );
  return result.replace(/\brequest\s+\d+\b/gi, "request <N>");
};

/**
 * A log line's comparison key for head vs base: also ignores the virtual
 * time and the replay scheduler's counters, which shift every later line as
 * soon as one event runs a few milliseconds later.
 */
export const normalizeLogLineForComparison = (line: string): string =>
  filterLogLine(
    line
      .replace(/^\[virtual: [^\]]*\] /, "")
      .replace(/"(executeAt|priority)":[\d.]+/g, '"$1":<N>'),
  );

export const filterLogLines = (raw: string): string =>
  raw
    .split("\n")
    .filter((line) => !isPostHogLine(line))
    .map(filterLogLine)
    .join("\n");

// A digit, or both cases mixed in a hash-length token, tells a hash from a
// name like `vendor` or `jQuery`.
const looksLikeHash = (token: string): boolean =>
  /\d/.test(token) ||
  (token.length >= 8 && /[a-z]/.test(token) && /[A-Z]/.test(token));
