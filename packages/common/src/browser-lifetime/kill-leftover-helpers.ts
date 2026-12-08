import type { ChildProcess } from "child_process";

/**
 * Once the browser process exits, kills whatever it left in its process group
 * (Puppeteer launches Chrome as a group leader), such as crashpad or renderer
 * helpers of a browser that crashed.
 */
export const killLeftoverHelpersWhenBrowserExits = (
  browserProcess: ChildProcess | null,
): void => {
  const pid = browserProcess?.pid;
  if (
    browserProcess == null ||
    pid == null ||
    !Number.isInteger(pid) ||
    pid <= 0 ||
    process.platform === "win32"
  ) {
    return;
  }
  if (browserProcess.exitCode != null || browserProcess.signalCode != null) {
    killLeftoverHelpers(pid);
    return;
  }
  browserProcess.once("exit", () => killLeftoverHelpers(pid));
};

/**
 * The group id can't be reused while any helper in it is alive, and an empty
 * group just makes the kill fail.
 */
export const killLeftoverHelpers = (pgid: number): void => {
  try {
    process.kill(-pgid, "SIGKILL");
  } catch {
    // ESRCH: the group is already empty.
  }
};
