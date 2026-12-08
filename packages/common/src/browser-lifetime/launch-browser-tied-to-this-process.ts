import { BrowserLaunchError } from "./browser-launch-error";
import { BrowserStartup } from "./browser-startup";
import { killBrowserWhenThisProcessDies } from "./kill-browser-when-this-process-dies";
import { killLeftoverHelpersWhenBrowserExits } from "./kill-leftover-helpers";
import type {
  BrowserLaunchOptions,
  LaunchedBrowser,
} from "./launch-browser-tied-to-this-process.types";

/** Puppeteer's default `LaunchOptions.timeout`. */
const DEFAULT_LAUNCH_TIMEOUT_MS = 30_000;

/**
 * Launches Chrome with Puppeteer's `launch` so that it exits when this Node
 * process dies, SIGKILL included. Puppeteer starts Chrome detached and only
 * closes it from exit handlers, which a SIGKILL skips.
 *
 * By default Chrome is driven over `--remote-debugging-pipe`: it quits once
 * the pipe's other end closes. A caller that needs a debugging port (passes
 * `pipe: false`, `debuggingPort` or `--remote-debugging-port`) keeps it, and
 * gets a watchdog instead: Chrome ignores the pipe closing while a port is
 * open. The watchdog only starts once `launch()` resolves, so a SIGKILL while
 * Puppeteer is still waiting for the DevTools endpoint can leave Chrome running.
 */
export const launchBrowserTiedToThisProcess = async <
  Options extends BrowserLaunchOptions | undefined,
  Browser extends LaunchedBrowser,
>(
  launch: (options: Options) => Promise<Browser>,
  options: NoInfer<NonNullable<Options>>,
): Promise<Browser> => {
  const usesPort =
    options.pipe === false ||
    options.debuggingPort !== undefined ||
    (options.args ?? []).some((arg) =>
      arg.startsWith("--remote-debugging-port"),
    );
  if (!usesPort) {
    return await launchOverPipe(launch, options);
  }
  const browser = await launch(options);
  killBrowserWhenThisProcessDies(browser.process());
  return browser;
};

/**
 * Over the pipe, Puppeteer leaves three things to the caller that a debugging
 * port launch handles:
 * - `timeout` applies only while waiting for the port's endpoint, so a Chrome
 *   that stalls on startup would wait for `protocolTimeout` (or forever, at
 *   0). It is killed if it hasn't answered on the pipe within `timeout`, the
 *   pipe's counterpart of the endpoint; the rest of the launch keeps
 *   Puppeteer's own bounds, as over the port.
 * - Chrome's stderr is left out of the launch error. A failed launch throws a
 *   `BrowserLaunchError` carrying it.
 * - Helpers a crashed Chrome leaves in its process group are killed by the
 *   port path's watchdog. Here they are killed once Chrome exits.
 */
const launchOverPipe = async <
  Options extends BrowserLaunchOptions | undefined,
  Browser extends LaunchedBrowser,
>(
  launch: (options: Options) => Promise<Browser>,
  options: NonNullable<Options>,
): Promise<Browser> => {
  const timeoutMs = options.timeout ?? DEFAULT_LAUNCH_TIMEOUT_MS;
  // Puppeteer kills Chrome whenever this signal aborts, for its whole life, so
  // the caller's own signal keeps working through it. (No `AbortSignal.any`:
  // this package supports Node 18.)
  const lifetime = new AbortController();
  forwardAbort(options.signal, lifetime);
  let timedOut = false;
  const timer =
    timeoutMs === 0
      ? undefined
      : setTimeout(() => {
          timedOut = true;
          lifetime.abort();
        }, timeoutMs);
  const startup = new BrowserStartup(() => clearTimeout(timer));
  try {
    const browser = await startup.run(() =>
      launch({ ...options, pipe: true, signal: lifetime.signal }),
    );
    killLeftoverHelpersWhenBrowserExits(browser.process());
    return browser;
  } catch (error) {
    killLeftoverHelpersWhenBrowserExits(startup.browserProcess ?? null);
    const message = timedOut
      ? `Timed out after ${timeoutMs} ms waiting for the browser to answer on the CDP pipe`
      : error instanceof Error
        ? error.message
        : String(error);
    const stderr = await startup.stderr();
    if (stderr === undefined && !timedOut) {
      throw error;
    }
    throw new BrowserLaunchError(message, stderr ?? "", { cause: error });
  } finally {
    clearTimeout(timer);
    startup.stop();
  }
};

const forwardAbort = (
  from: AbortSignal | undefined,
  to: AbortController,
): void => {
  if (from === undefined) {
    return;
  }
  if (from.aborted) {
    to.abort(from.reason);
    return;
  }
  from.addEventListener("abort", () => to.abort(from.reason), { once: true });
};
