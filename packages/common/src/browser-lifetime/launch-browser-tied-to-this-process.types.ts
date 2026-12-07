import type { ChildProcess } from "child_process";

export interface BrowserLaunchOptions {
  pipe?: boolean;
  debuggingPort?: number;
  args?: string[];
}

export interface LaunchedBrowser {
  process(): ChildProcess | null;
}
