import chalk from "chalk";
import type { FrameworkDetection } from "./detect-framework";
import type { OnboardContextJson } from "./materialize-workspace";

/** Prints what the onboard run resolved, before any agent takes over the terminal. */
export const printOnboardSummary = (options: {
  context: OnboardContextJson;
  frameworkDetection: FrameworkDetection;
  projectRoot: string;
  workspaceDir: string;
  /** `--backend` / `--no-backend` as passed; undefined when neither was. */
  backendFlag: boolean | undefined;
}): void => {
  const { context, frameworkDetection, projectRoot, workspaceDir } = options;

  console.log("");
  console.log(chalk.bold("Meticulous onboard"));
  console.log(
    `  Project:   ${chalk.green(context.orgAndProject ?? "(unknown — set tokens in the dashboard)")}`,
  );
  const vcsLine = formatVcsLinkLine(context);
  if (vcsLine) {
    console.log(vcsLine);
  }
  console.log(
    `  App:       ${chalk.green(
      `${context.selectedAppName} (${context.selectedAppPath})`,
    )}${context.isMonorepo ? chalk.dim(" [monorepo]") : ""}`,
  );
  console.log(
    `  Framework: ${chalk.green(
      `${frameworkDetection.framework} / ${frameworkDetection.rendering}`,
    )}`,
  );
  const backendLine = formatBackendLine({
    context,
    frameworkDetection,
    backendFlag: options.backendFlag,
  });
  if (backendLine) {
    console.log(backendLine);
  }
  console.log(`  Repo:      ${chalk.green(projectRoot)}`);
  console.log(`  Workspace: ${chalk.green(workspaceDir)}`);
  console.log("");
};

/**
 * Says whether the backend recorder is part of this install. A Next.js app
 * whose App Router the CLI could not confirm (`pages/` next to `app/`, or no
 * root layout) gets it only with `--backend`, so say so instead of leaving
 * the line out: its App Router pages would otherwise go untested on the
 * server without anyone being told.
 */
const formatBackendLine = (options: {
  context: OnboardContextJson;
  frameworkDetection: FrameworkDetection;
  backendFlag: boolean | undefined;
}): string | null => {
  const { context, frameworkDetection, backendFlag } = options;
  if (context.backendRecordingEnabled) {
    return `  Backend:   ${chalk.green("backend recorder")}${chalk.dim(
      context.backendRecordingReason === "flag"
        ? " (--backend)"
        : " (Next.js App Router; --no-backend to skip)",
    )}`;
  }
  if (backendFlag === false) {
    return `  Backend:   off${chalk.dim(" (--no-backend)")}`;
  }
  if (frameworkDetection.framework === "nextjs-app") {
    return `  Backend:   ${chalk.yellow("off")}${chalk.dim(
      " (App Router not confirmed: pages/ and app/ both exist, or app/ has no root layout; pass --backend to add the backend recorder)",
    )}`;
  }
  return null;
};

const formatVcsLinkLine = (context: OnboardContextJson): string | null => {
  switch (context.ciProvider) {
    case "github-actions":
      return `  GitHub:    ${linkStatus(context.isGitHubIntegrationActive)}`;
    case "gitlab-ci":
      return `  GitLab:    ${linkStatus(context.isGitLabIntegrationActive)}`;
    case "bitbucket-pipelines":
      return `  Bitbucket: ${linkStatus(context.isBitbucketIntegrationActive)}`;
    default:
      return null;
  }
};

const linkStatus = (linked: boolean | null): string => {
  if (linked === true) {
    return chalk.green("linked");
  }
  if (linked === false) {
    return chalk.yellow("not linked");
  }
  return chalk.dim("unknown");
};
