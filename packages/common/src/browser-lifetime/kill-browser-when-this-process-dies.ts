import { type ChildProcess, spawn } from "child_process";

/**
 * Waits for EOF on stdin, which comes when every process holding the pipe's
 * write end (only this one) has died, then SIGKILLs the browser's process group.
 */
const WATCHDOG_SCRIPT = 'while read -r _; do :; done; kill -s KILL -- "-$1"';

/**
 * Starts a watchdog that SIGKILLs the Chrome Puppeteer launched once this
 * process dies, however it dies. For Chrome launched with a debugging port,
 * which nothing else ties to this process.
 *
 * The watchdog is a shell in its own process group, so a signal sent to this
 * process's group doesn't take it down too. It kills Chrome's whole group
 * (Puppeteer launches Chrome as a group leader), so the renderer and GPU
 * processes go with it. It is stopped as soon as Chrome or this process exits
 * normally, so it never signals a group id that has since been reused. When
 * Chrome exits first, any helpers it left in its group are killed right away.
 */
export const killBrowserWhenThisProcessDies = (
  browserProcess: ChildProcess | null,
): void => {
  const pid = browserProcess?.pid;
  if (
    pid == null ||
    !Number.isInteger(pid) ||
    pid <= 0 ||
    process.platform === "win32" ||
    browserProcess?.exitCode != null ||
    browserProcess?.signalCode != null
  ) {
    return;
  }

  const watchdog = spawn(
    "/bin/sh",
    ["-c", WATCHDOG_SCRIPT, "chrome-watchdog", String(pid)],
    { detached: true, stdio: ["pipe", "ignore", "ignore"] },
  );
  // A browser left running is the failure being guarded against, so neither
  // a missing shell nor a broken pipe may crash the launcher.
  watchdog.on("error", () => undefined);
  watchdog.stdin?.on("error", () => undefined);
  watchdog.unref();
  (watchdog.stdin as { unref?: () => void } | null)?.unref?.();

  liveWatchdogs.add(watchdog);
  ensureExitListener();
  browserProcess?.once("exit", () => {
    liveWatchdogs.delete(watchdog);
    watchdog.kill("SIGKILL");
    killLeftoverHelpers(pid);
  });
};

/**
 * A browser process that crashes can leave renderer or GPU helpers behind.
 * Its group id can't be reused while any of them is alive, and an empty
 * group just makes the kill fail.
 */
const killLeftoverHelpers = (pgid: number): void => {
  try {
    process.kill(-pgid, "SIGKILL");
  } catch {
    // ESRCH: the group is already empty.
  }
};

const liveWatchdogs = new Set<ChildProcess>();
let exitListenerRegistered = false;

const ensureExitListener = (): void => {
  if (exitListenerRegistered) {
    return;
  }
  exitListenerRegistered = true;
  process.once("exit", () => {
    for (const watchdog of liveWatchdogs) {
      watchdog.kill("SIGKILL");
    }
    liveWatchdogs.clear();
  });
};
