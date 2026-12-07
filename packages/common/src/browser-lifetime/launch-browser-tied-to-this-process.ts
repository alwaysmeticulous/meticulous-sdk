import { killBrowserWhenThisProcessDies } from "./kill-browser-when-this-process-dies";
import type {
  BrowserLaunchOptions,
  LaunchedBrowser,
} from "./launch-browser-tied-to-this-process.types";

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
  Options extends BrowserLaunchOptions,
  Browser extends LaunchedBrowser,
>(
  launch: (options: Options) => Promise<Browser>,
  options: Options,
): Promise<Browser> => {
  const usesPort =
    options.pipe === false ||
    options.debuggingPort !== undefined ||
    (options.args ?? []).some((arg) =>
      arg.startsWith("--remote-debugging-port"),
    );
  const browser = await launch(usesPort ? options : { ...options, pipe: true });
  if (usesPort) {
    killBrowserWhenThisProcessDies(browser.process());
  }
  return browser;
};
