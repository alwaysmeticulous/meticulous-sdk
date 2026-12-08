import { AsyncLocalStorage } from "async_hooks";
import type { ChildProcess } from "child_process";
import * as diagnosticsChannel from "diagnostics_channel";

/** Puppeteer keeps the last 1000 lines; startup output is far shorter. */
const MAX_STDERR_CHARS = 256 * 1024;
const STDERR_DRAIN_TIMEOUT_MS = 1_000;

/**
 * Watches one Puppeteer launch over the CDP pipe for the browser process it
 * spawns, and keeps that process's stderr until the launch settles.
 *
 * Puppeteer doesn't hand out the process before `launch()` resolves, so it is
 * picked up from Node's `child_process` diagnostics channel, which reports
 * every spawned process. Each launch runs in its own async context, so
 * concurrent launches each get their own process.
 */
export class BrowserStartup {
  private child: ChildProcess | undefined;

  /** `onFirstAnswer` runs once the browser first writes to the CDP pipe. */
  constructor(private readonly onFirstAnswer?: () => void) {}

  private stderrText = "";
  private readonly onStderr = (chunk: Buffer | string): void => {
    this.stderrText = (this.stderrText + chunk.toString()).slice(
      -MAX_STDERR_CHARS,
    );
  };

  get browserProcess(): ChildProcess | undefined {
    return this.child;
  }

  run<T>(launch: () => Promise<T>): Promise<T> {
    ensureSubscribed();
    return startups.run(this, launch);
  }

  /**
   * The stderr so far, once it has closed or after a short wait: helpers that
   * inherited it can hold it open after the browser itself has exited.
   * `undefined` when no browser process was seen.
   */
  async stderr(): Promise<string | undefined> {
    const stream = this.child?.stderr;
    if (this.child == null) {
      return undefined;
    }
    if (stream != null && !stream.closed) {
      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, STDERR_DRAIN_TIMEOUT_MS);
        stream.once("close", () => {
          clearTimeout(timer);
          resolve();
        });
      });
    }
    return this.stderrText;
  }

  stop(): void {
    this.child?.stderr?.off("data", this.onStderr);
  }

  claim(child: ChildProcess): void {
    // The channel reports the process from its constructor; its arguments and
    // pipes are set up by the time the spawn call returns, before any output.
    queueMicrotask(() => {
      if (
        this.child != null ||
        !child.spawnargs.includes("--remote-debugging-pipe")
      ) {
        return;
      }
      this.child = child;
      child.stderr?.on("data", this.onStderr);
      // Puppeteer attached its own reader when it spawned the browser, and the
      // browser only writes in reply to it, so this listener takes nothing away.
      child.stdio[4]?.once("data", () => this.onFirstAnswer?.());
    });
  }
}

const startups = new AsyncLocalStorage<BrowserStartup>();
let subscribed = false;

const ensureSubscribed = (): void => {
  // The channel and `subscribe` are missing before Node 18.7; launches then
  // just carry no stderr.
  if (subscribed || typeof diagnosticsChannel.subscribe !== "function") {
    return;
  }
  subscribed = true;
  diagnosticsChannel.subscribe("child_process", (message) => {
    const child = (message as { process?: ChildProcess }).process;
    if (child != null) {
      startups.getStore()?.claim(child);
    }
  });
};
