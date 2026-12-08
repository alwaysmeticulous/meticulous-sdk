import type { ChildProcess } from "child_process";

export interface BrowserLaunchOptions {
  pipe?: boolean;
  debuggingPort?: number;
  args?: string[];
  timeout?: number;
  signal?: AbortSignal;
}

export interface LaunchedBrowser {
  process(): ChildProcess | null;
}
