/**
 * A browser launch over the CDP pipe that failed, with the browser's stderr
 * up to the failure. Puppeteer keeps that output but only includes it in the
 * errors of a debugging-port launch (in the message, after `stderr:`).
 */
export class BrowserLaunchError extends Error {
  override readonly name = "BrowserLaunchError";

  constructor(
    message: string,
    readonly stderr: string,
    options?: { cause?: unknown },
  ) {
    super(message, options);
  }
}

/**
 * The browser's startup stderr carried by a failed launch's error, over the
 * pipe or a debugging port, or `undefined` when the error carries none.
 */
export const getBrowserLaunchStderr = (error: unknown): string | undefined => {
  if (error instanceof BrowserLaunchError) {
    return error.stderr;
  }
  const message = error instanceof Error ? error.message : undefined;
  return message?.match(PUPPETEER_STDERR_SECTION)?.[1];
};

const PUPPETEER_STDERR_SECTION =
  /(?:^|\n)stderr:\s*([\s\S]*?)(?:\nTROUBLESHOOTING:|$)/;
