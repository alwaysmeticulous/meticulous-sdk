import { RE2JS } from "re2js";

/**
 * The pattern comes from the worker, so it is matched with RE2, in linear
 * time: a backtracking pattern would otherwise stall the machine serving the
 * source. JavaScript still parses it first, so an invalid pattern fails with
 * JavaScript's message; that and a pattern RE2 can't run, such as a
 * lookahead, are both rejected with the 400 ripgrep's failures get.
 */
export const compileSearchPattern = (
  pattern: string,
  caseInsensitive: boolean | undefined,
): RE2JS => {
  try {
    new RegExp(pattern, caseInsensitive ? "i" : "");
    return RE2JS.compile(pattern, caseInsensitive ? RE2JS.CASE_INSENSITIVE : 0);
  } catch (error) {
    throw asBadRequest(error);
  }
};

/** Shaped like an HTTP client's 400, as the worker reads repo-server's. */
export const asBadRequest = (error: unknown): Error => {
  const badRequest = error instanceof Error ? error : new Error(String(error));
  return Object.assign(badRequest, {
    response: { status: 400, data: { message: badRequest.message } },
  });
};

export const isInSearchPaths = (
  path: string,
  requestedPaths: string[],
): boolean =>
  requestedPaths.some((requestedPath) => {
    const normalized = requestedPath.replace(/\/+$/, "");
    return (
      normalized === "" ||
      normalized === "." ||
      path === normalized ||
      path.startsWith(`${normalized}/`)
    );
  });

export type RipgrepEvent = {
  type: string;
  data: {
    /** ripgrep sends `bytes` instead of `text` for what isn't valid UTF-8. */
    path: { text?: string };
    lines: { text?: string };
    line_number: number;
  };
};
