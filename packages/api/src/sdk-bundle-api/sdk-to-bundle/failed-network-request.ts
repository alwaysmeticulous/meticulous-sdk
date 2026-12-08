import type { HarRequest } from "./har-log";

/**
 * A request that failed while recording without the page getting a response.
 *
 * - `fetch` / `xhr`: the request failed at the network level, so the page saw
 *   `TypeError: Failed to fetch` or the XHR `error` event. Typical causes are
 *   an unreachable or refused host, a CORS failure, or a dropped connection.
 *   Requests the page aborted are not recorded.
 * - `script`: a cross-origin `<script>` element fired `error`, so its script
 *   never ran. The page can't tell why (a refused host, a blocker, an HTTP
 *   error status, an integrity mismatch), so the request only has the URL
 *   and the `GET` method.
 *
 * Replay fails a request that matches one of these instead of reporting it as
 * having no recorded response. Each one fails a single request.
 *
 * Only present on recordings since ~Nov 2026 (`script` since ~Dec 2026).
 */
export interface FailedNetworkRequest {
  /**
   * When the request was sent, as an ISO 8601 timestamp. For `script`, when
   * the page saw the error.
   */
  startedDateTime: string;
  /** The request, in the same form as a recorded HAR entry's request. */
  request: HarRequest;
  /** The API the page made the request through. */
  transport: "fetch" | "xhr" | "script";
  /**
   * How long the request took to fail, in ms, measured like a HAR entry's
   * `time`. Replay fails the request after that long. Not set for `script`,
   * and only present on `fetch` / `xhr` recordings since ~Dec 2026.
   */
  time?: number;
}
