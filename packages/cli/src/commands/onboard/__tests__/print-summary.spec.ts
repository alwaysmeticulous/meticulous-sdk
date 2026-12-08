import { afterEach, describe, expect, it, vi } from "vitest";
import type { FrameworkDetection } from "../detect-framework";
import type { OnboardContextJson } from "../materialize-workspace";
import { printOnboardSummary } from "../print-summary";

const context = (
  overrides: Partial<OnboardContextJson> = {},
): OnboardContextJson =>
  ({
    orgAndProject: "acme/web",
    ciProvider: "unknown",
    selectedAppName: "web",
    selectedAppPath: ".",
    isMonorepo: false,
    backendRecordingEnabled: false,
    backendRecordingReason: null,
    ...overrides,
  }) as OnboardContextJson;

const nextApp = (appRouterConfirmed: boolean): FrameworkDetection => ({
  framework: "nextjs-app",
  rendering: "ssr",
  isUnsupportedSsr: false,
  unsupportedSsrConfidence: null,
  appRouterConfirmed,
  details: [],
});

const backendLine = (options: {
  context: OnboardContextJson;
  frameworkDetection: FrameworkDetection;
  backendFlag?: boolean;
}): string | undefined => {
  const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
  printOnboardSummary({
    ...options,
    backendFlag: options.backendFlag,
    projectRoot: "/repo",
    workspaceDir: "/repo/.meticulous-onboard",
  });
  return stripAnsi(log.mock.calls.flat().join("\n"))
    .split("\n")
    .find((line) => line.includes("Backend:"));
};

describe("printOnboardSummary", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("names the backend recorder when the App Router turned it on", () => {
    expect(
      backendLine({
        context: context({
          backendRecordingEnabled: true,
          backendRecordingReason: "app-router",
        }),
        frameworkDetection: nextApp(true),
      }),
    ).toContain("backend recorder (Next.js App Router; --no-backend to skip)");
  });

  it("says the backend recorder is off when the App Router is not confirmed", () => {
    expect(
      backendLine({
        context: context(),
        frameworkDetection: nextApp(false),
      }),
    ).toContain(
      "off (App Router not confirmed: pages/ and app/ both exist, or app/ has no root layout; pass --backend to add the backend recorder)",
    );
  });

  it("says --no-backend turned it off", () => {
    expect(
      backendLine({
        context: context(),
        frameworkDetection: nextApp(true),
        backendFlag: false,
      }),
    ).toContain("off (--no-backend)");
  });

  it("prints no backend line for a client-rendered app", () => {
    expect(
      backendLine({
        context: context(),
        frameworkDetection: {
          framework: "react-spa",
          rendering: "csr",
          isUnsupportedSsr: false,
          unsupportedSsrConfidence: null,
          details: [],
        },
      }),
    ).toBeUndefined();
  });
});

const ANSI_COLOR = new RegExp(`${String.fromCharCode(27)}\\[\\d+m`, "g");

const stripAnsi = (value: string): string => value.replace(ANSI_COLOR, "");
