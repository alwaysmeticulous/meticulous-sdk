import { join } from "path";
import type { Project } from "@alwaysmeticulous/api";
import {
  detectCiProvider,
  detectRepoUrl,
  parseGitHubRepo,
} from "./git-repo-info";
import {
  recommendsBackendRecording,
  type FrameworkDetection,
} from "./detect-framework";
import { discoverFrontendApps, type DiscoveredApp } from "./discover-apps";
import {
  METICULOUS_SIDE_SETUP_FILE,
  ONBOARD_WORKDIR,
  type OnboardContextJson,
} from "./materialize-workspace";

export const METICULOUS_APP_URL = "https://app.meticulous.ai";

/**
 * Assembles the onboard-context.json payload handed to the install agent, from
 * the resolved Meticulous project plus locally detected repo/app/framework info.
 */
export const buildOnboardContext = (options: {
  projectRoot: string;
  project: Project | null;
  selectedApp: DiscoveredApp;
  selectedAppAbsolutePath: string;
  frameworkDetection: FrameworkDetection;
  /** `--backend` / `--no-backend`; undefined means decide from the framework. */
  backendRecording: boolean | undefined;
}): OnboardContextJson => {
  const repoUrl = detectRepoUrl(options.projectRoot);
  const ciProvider = detectCiProvider(repoUrl);
  const project = options.project;

  const organizationName = project?.organization.name ?? null;
  const projectName = project?.name ?? null;
  const orgAndProject =
    organizationName && projectName
      ? `${organizationName}/${projectName}`
      : null;

  const urls = buildDashboardUrls({ organizationName, projectName });
  const secrets = buildSecretsLocation({ ciProvider, repoUrl });

  const discovered = discoverFrontendApps(options.projectRoot);
  const isMonorepo = discovered.length > 1;

  return {
    orgAndProject,
    projectRoot: options.projectRoot,
    meticulousSideSetupPath: join(
      options.projectRoot,
      ONBOARD_WORKDIR,
      METICULOUS_SIDE_SETUP_FILE,
    ),
    repoUrl,
    ciProvider,
    isGitHubIntegrationActive: optionalBool(project?.isGitHubIntegrationActive),
    isGitLabIntegrationActive: optionalBool(project?.isGitLabIntegrationActive),
    isBitbucketIntegrationActive: optionalBool(
      project?.isBitbucketIntegrationActive,
    ),
    meticulousSettingsUrl: urls.meticulousSettingsUrl,
    meticulousTokensUrl: urls.meticulousTokensUrl,
    meticulousSessionsUrl: urls.meticulousSessionsUrl,
    githubConfigureProjectsUrl: urls.githubConfigureProjectsUrl,
    gitlabConfigureProjectsUrl: urls.gitlabConfigureProjectsUrl,
    bitbucketConfigureProjectsUrl: urls.bitbucketConfigureProjectsUrl,
    secretsUrl: secrets.secretsUrl,
    secretsUrlLabel: secrets.secretsUrlLabel,
    agentIntegrationPaths: [],
    isMonorepo,
    selectedAppPath: options.selectedApp.path,
    selectedAppName: options.selectedApp.name,
    selectedAppAbsolutePath: options.selectedAppAbsolutePath,
    ...backendRecordingFields({
      flag: options.backendRecording,
      frameworkDetection: options.frameworkDetection,
    }),
    frameworkDetection: options.frameworkDetection,
  };
};

const backendRecordingFields = (options: {
  flag: boolean | undefined;
  frameworkDetection: FrameworkDetection;
}): Pick<
  OnboardContextJson,
  "backendRecordingEnabled" | "backendRecordingReason"
> => {
  if (options.flag !== undefined) {
    return {
      backendRecordingEnabled: options.flag,
      backendRecordingReason: options.flag ? "flag" : null,
    };
  }
  const recommended = recommendsBackendRecording(options.frameworkDetection);
  return {
    backendRecordingEnabled: recommended,
    backendRecordingReason: recommended ? "app-router" : null,
  };
};

const optionalBool = (value: boolean | undefined): boolean | null =>
  value === undefined ? null : value;

const buildDashboardUrls = (options: {
  organizationName: string | null;
  projectName: string | null;
}): Pick<
  OnboardContextJson,
  | "meticulousSettingsUrl"
  | "meticulousTokensUrl"
  | "meticulousSessionsUrl"
  | "githubConfigureProjectsUrl"
  | "gitlabConfigureProjectsUrl"
  | "bitbucketConfigureProjectsUrl"
> => {
  const { organizationName, projectName } = options;
  const projectPath =
    organizationName && projectName
      ? `${METICULOUS_APP_URL}/projects/${encodeURIComponent(organizationName)}/${encodeURIComponent(projectName)}`
      : null;

  const orgPath = organizationName
    ? `${METICULOUS_APP_URL}/organizations/${encodeURIComponent(organizationName)}`
    : null;

  const settingsPath =
    organizationName && projectName
      ? `${METICULOUS_APP_URL}/settings/${encodeURIComponent(organizationName)}/projects/${encodeURIComponent(projectName)}`
      : null;

  return {
    meticulousSettingsUrl: settingsPath ? `${settingsPath}/repository` : null,
    meticulousTokensUrl: settingsPath ? `${settingsPath}/api-tokens` : null,
    meticulousSessionsUrl: projectPath
      ? `${projectPath}?tab=sessions&view=all`
      : null,
    githubConfigureProjectsUrl: orgPath
      ? `${orgPath}/integrations/github/configure-projects`
      : null,
    // GitLab / Bitbucket tokens are entered under Settings → Repository & CI.
    gitlabConfigureProjectsUrl: settingsPath
      ? `${settingsPath}/repository`
      : null,
    bitbucketConfigureProjectsUrl: settingsPath
      ? `${settingsPath}/repository`
      : null,
  };
};

const buildSecretsLocation = (options: {
  ciProvider: OnboardContextJson["ciProvider"];
  repoUrl: string | null;
}): Pick<OnboardContextJson, "secretsUrl" | "secretsUrlLabel"> => {
  const { ciProvider, repoUrl } = options;

  if (ciProvider === "github-actions" && repoUrl) {
    const gh = parseGitHubRepo(repoUrl);
    if (gh) {
      return {
        secretsUrl: `https://github.com/${gh.owner}/${gh.repo}/settings/secrets/actions`,
        secretsUrlLabel: "GitHub Actions secrets",
      };
    }
  }
  if (ciProvider === "gitlab-ci") {
    return { secretsUrl: null, secretsUrlLabel: "GitLab CI/CD variables" };
  }
  if (ciProvider === "bitbucket-pipelines") {
    return {
      secretsUrl: null,
      secretsUrlLabel: "Bitbucket repository variables",
    };
  }
  return { secretsUrl: null, secretsUrlLabel: null };
};
