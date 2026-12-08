import { afterEach, describe, expect, it, vi } from "vitest";
import { printNextSteps } from "../launch-agent";

const baseContext = {
  orgAndProject: "acme/web app",
  meticulousSideSetupPath: "/tmp/missing-setup.md",
  meticulousTokensUrl:
    "https://app.meticulous.ai/settings/acme/projects/web%20app/api-tokens",
  meticulousSessionsUrl:
    "https://app.meticulous.ai/projects/acme/web%20app?tab=sessions&view=all",
  secretsUrl: "https://github.com/acme/web/settings/secrets/actions",
  secretsUrlLabel: "GitHub Actions secrets",
  githubConfigureProjectsUrl: null,
  gitlabConfigureProjectsUrl: null,
  bitbucketConfigureProjectsUrl: null,
  isGitHubIntegrationActive: true,
  isGitLabIntegrationActive: null,
  isBitbucketIntegrationActive: null,
  ciProvider: "github-actions" as const,
};

describe("printNextSteps", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("tells the user to click around locally and confirm a session appears", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);

    printNextSteps({ tool: "claude", context: baseContext });

    const output = log.mock.calls.flat().join("\n");
    expect(output).toContain(
      "start your local app with the recording token set",
    );
    expect(output).toContain("click around");
    expect(output).toContain(baseContext.meticulousSessionsUrl);
    expect(output).toContain(baseContext.secretsUrl);
    expect(output).not.toContain("simulate");
  });

  it("asks for backend testing before any recording when the backend recorder is installed", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);

    printNextSteps({
      tool: "claude",
      context: { ...baseContext, backendRecordingEnabled: true },
    });

    const lines = stripAnsi(log.mock.calls.flat().join("\n")).split("\n");
    const backendStep = lines.findIndex((line) =>
      line.includes("Before you record any sessions"),
    );
    const recordStep = lines.findIndex((line) => line.includes("click around"));
    expect(backendStep).toBeGreaterThan(-1);
    expect(backendStep).toBeLessThan(recordStep);
    expect(lines[backendStep]).toContain("turn on backend testing");
    expect(lines[backendStep]).toMatch(/^\s+1\. /);
  });

  it("asks for the commit when the install left its changes uncommitted", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);

    printNextSteps({
      tool: "claude",
      context: baseContext,
      projectRoot: "/repo",
      outcome: { changes: "uncommitted", missingBackendRecorderDependency: [] },
    });

    const output = stripAnsi(log.mock.calls.flat().join("\n"));
    expect(output).toContain(
      "The install left its changes uncommitted in /repo: review them, commit them on a new branch",
    );
    expect(output).toContain("On that branch, start your local app");
    expect(output).not.toContain("On this branch");
  });

  it("gives the command for a backend recorder import with no dependency", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);

    printNextSteps({
      tool: "claude",
      context: { ...baseContext, backendRecordingEnabled: true },
      outcome: {
        changes: "unknown",
        missingBackendRecorderDependency: [
          {
            packageDir: "apps/web",
            installCommand:
              "cd apps/web && pnpm add @alwaysmeticulous/backend-recorder-launcher@latest",
          },
        ],
      },
    });

    const output = stripAnsi(log.mock.calls.flat().join("\n"));
    expect(output).toContain(
      "Add @alwaysmeticulous/backend-recorder-launcher to apps/web: run cd apps/web && pnpm add @alwaysmeticulous/backend-recorder-launcher@latest.",
    );
    expect(output).toContain("On this branch, start your local app");
  });

  it("omits the backend testing step without the backend recorder", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);

    printNextSteps({ tool: "claude", context: baseContext });

    expect(log.mock.calls.flat().join("\n")).not.toContain("backend testing");
  });

  it("prints the whole tokens url on both token steps", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);

    printNextSteps({ tool: "claude", context: baseContext });

    const output = stripAnsi(log.mock.calls.flat().join("\n"));
    const tokenSteps = output
      .split("\n")
      .filter((line) => line.includes("token from"));
    expect(tokenSteps).toHaveLength(2);
    for (const step of tokenSteps) {
      expect(step).toContain(`from ${baseContext.meticulousTokensUrl} and`);
    }
  });

  it("still points at a full url when the project is unknown", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);

    printNextSteps({
      tool: "claude",
      context: {
        ...baseContext,
        orgAndProject: null,
        meticulousTokensUrl: null,
        meticulousSessionsUrl: null,
      },
    });

    const output = stripAnsi(log.mock.calls.flat().join("\n"));
    expect(output).toContain(
      "https://app.meticulous.ai (your project → Settings → Tokens)",
    );
    expect(output).toContain(
      "https://app.meticulous.ai (your project → Sessions)",
    );
  });
});

const ANSI_COLOR = new RegExp(`${String.fromCharCode(27)}\\[\\d+m`, "g");

const stripAnsi = (value: string): string => value.replace(ANSI_COLOR, "");
