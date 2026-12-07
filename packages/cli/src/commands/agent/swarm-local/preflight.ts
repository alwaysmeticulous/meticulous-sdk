import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import type { Project } from "@alwaysmeticulous/api";
import type { AgentWhoamiResponse } from "@alwaysmeticulous/client";
import { isFetchError } from "@alwaysmeticulous/client";
import {
  LocalSourceBackend,
  type LocalGitState,
} from "@alwaysmeticulous/local-source";
import * as Sentry from "@sentry/node";
import { toAuthFailureCliUserError } from "../../../utils/handle-auth-failure";
import {
  decideForwardTarget,
  type ForwardAddress,
  type ForwardAllowlist,
  type HostLookup,
} from "./forward-allowlist";
import { SwarmLocalUsageError } from "./swarm-local-options";

export interface PreflightApi {
  whoami: () => Promise<AgentWhoamiResponse>;
  getProject: (project: string | undefined) => Promise<Project | null>;
}

interface PreflightResult {
  /** The signed-in member's email, or how the caller authenticated. */
  signedInAs: string;
  project: { id: string; slug: string };
  gitState: LocalGitState;
  changedFileCount: number;
  /** Untracked files the run serves whole, for the developer to check. */
  untrackedFiles: string[];
}

interface PreflightReporter {
  passed: (line: string) => void;
}

/**
 * Checks, in order, everything a connected run needs before one is created:
 * a login the project accepts for connected runs, an app that answers from
 * this machine and a git checkout with a base to diff against. Each failure
 * is a `SwarmLocalUsageError` that says how to fix it.
 */
export const runPreflight = async ({
  api,
  project,
  appUrl,
  allowlist,
  repoDir,
  resolveGitState,
  reporter,
  lookup,
}: {
  api: PreflightApi;
  project: string | undefined;
  appUrl: URL;
  allowlist: ForwardAllowlist;
  repoDir: string;
  resolveGitState: (repoDir: string) => Promise<LocalGitState>;
  reporter: PreflightReporter;
  lookup?: HostLookup;
}): Promise<PreflightResult> => {
  const access = await checkAccess({ api, project });
  reporter.passed(`Signed in as ${access.signedInAs} (${access.project.slug})`);

  await checkAppAnswers({ appUrl, allowlist, ...(lookup ? { lookup } : {}) });
  reporter.passed(`${appUrl.origin} is up`);

  const gitState = await checkGitState({ repoDir, resolveGitState });
  const sourceBackend = new LocalSourceBackend(
    gitState.repoRoot,
    gitState.baseSha,
  );
  const [{ files }, untrackedFiles] = await Promise.all([
    sourceBackend.changedFiles(),
    sourceBackend.untrackedFiles(),
  ]);
  reporter.passed(
    `Change: ${files.length} ${files.length === 1 ? "file" : "files"} vs ${gitState.baseSha.slice(0, 12)}${gitState.dirty ? " (uncommitted edits included)" : ""}`,
  );
  return {
    ...access,
    gitState,
    changedFileCount: files.length,
    untrackedFiles,
  };
};

const checkAccess = async ({
  api,
  project,
}: {
  api: PreflightApi;
  project: string | undefined;
}): Promise<Pick<PreflightResult, "signedInAs" | "project">> => {
  const whoami = await api.whoami().catch(rethrowAsUsageError);
  const found = await api.getProject(project).catch((error: unknown) => {
    if (isFetchError(error) && error.response?.status === 403) {
      throw new SwarmLocalUsageError(
        `You aren't a member of ${project ?? "your default project"}. Ask one of its admins to invite you, or pass --project with a project you belong to.`,
      );
    }
    return rethrowAsUsageError(error);
  });
  if (found == null) {
    throw new SwarmLocalUsageError(
      project == null
        ? "No project to run against. Run `meticulous auth set-project`, or pass --project org/name."
        : `Project ${project} was not found among the projects you can access. Check --project, or run \`meticulous auth list-projects\`.`,
    );
  }
  const slug = `${found.organization.name}/${found.name}`;
  const settings = found.settings as {
    enterpriseGradeSecurity?: boolean | null;
    agentSwarm?: { connectedLocalRuns?: { enabled?: boolean | null } | null };
  };
  if (
    whoami.authenticatedVia === "project-api-token" &&
    settings.enterpriseGradeSecurity === true
  ) {
    throw new SwarmLocalUsageError(
      `${slug} only accepts connected runs from signed-in members, not a project API token. Unset METICULOUS_API_TOKEN (and drop --apiToken), then run \`meticulous auth login\`.`,
    );
  }
  if (settings.agentSwarm?.connectedLocalRuns?.enabled !== true) {
    throw new SwarmLocalUsageError(
      `Connected local runs aren't enabled for ${slug}. Ask Meticulous support to turn them on for this project.`,
    );
  }
  return {
    signedInAs:
      whoami.authenticatedVia === "oauth"
        ? (whoami.email ?? "a Meticulous user")
        : "a project API token",
    project: { id: found.id, slug },
  };
};

const APP_CHECK_TIMEOUT_MS = 10_000;

/**
 * The app must answer at the address the forwarder would use, so the check
 * goes through the same allowlist. Any HTTP response counts: a dev server
 * answering 404 at `/` is still up.
 */
const checkAppAnswers = async ({
  appUrl,
  allowlist,
  lookup,
}: {
  appUrl: URL;
  allowlist: ForwardAllowlist;
  lookup?: HostLookup;
}): Promise<void> => {
  const port = Number(appUrl.port || (appUrl.protocol === "https:" ? 443 : 80));
  const decision = await decideForwardTarget(
    allowlist,
    { host: appUrl.hostname, port },
    lookup,
  );
  if (!decision.allowed) {
    throw new SwarmLocalUsageError(
      `--appUrl must be served from this machine: ${decision.reason}`,
    );
  }
  let lastError = "no address to try";
  for (const address of decision.addresses) {
    const result = await requestOnce(appUrl, port, address);
    if (result.ok) {
      return;
    }
    lastError = result.message;
  }
  throw new SwarmLocalUsageError(
    `Nothing answered at ${appUrl.origin} (${lastError}). Start your dev server, or pass the URL it serves with --appUrl.`,
  );
};

const requestOnce = (
  appUrl: URL,
  port: number,
  address: ForwardAddress,
): Promise<{ ok: true } | { ok: false; message: string }> =>
  new Promise((resolve) => {
    // The developer's app should see no trace headers (sentry-trace, baggage)
    // from the CLI's own telemetry.
    const request = Sentry.suppressTracing(() =>
      (appUrl.protocol === "https:" ? httpsRequest : httpRequest)(
        {
          host: address.address,
          family: address.family,
          port,
          method: "GET",
          path: `${appUrl.pathname}${appUrl.search}`,
          headers: { Host: appUrl.host },
          timeout: APP_CHECK_TIMEOUT_MS,
          // Only liveness is checked; local certificates are often self-signed.
          rejectUnauthorized: false,
          servername: appUrl.hostname,
        },
        (response) => {
          response.resume();
          resolve({ ok: true });
        },
      ),
    );
    request.once("timeout", () => {
      request.destroy(
        new Error(`no answer within ${APP_CHECK_TIMEOUT_MS / 1000}s`),
      );
    });
    request.once("error", (error) => {
      resolve({ ok: false, message: error.message });
    });
    request.end();
  });

const checkGitState = async ({
  repoDir,
  resolveGitState,
}: {
  repoDir: string;
  resolveGitState: (repoDir: string) => Promise<LocalGitState>;
}): Promise<LocalGitState> => {
  try {
    return await resolveGitState(repoDir);
  } catch (error) {
    const detail = gitErrorDetail(error);
    const message = error instanceof Error ? error.message : String(error);
    if (/not a git repository/i.test(`${message}\n${detail}`)) {
      throw new SwarmLocalUsageError(
        `${repoDir} is not inside a git checkout. Run this command from your app's repository.`,
      );
    }
    if (/git (?:-c \S+ )*merge-base/.test(message)) {
      throw new SwarmLocalUsageError(
        `Could not find a base commit to diff your change against (${detail}). Fetch your default branch, e.g. \`git fetch origin main\`, and run \`git remote set-head origin --auto\`.`,
      );
    }
    throw new SwarmLocalUsageError(
      `Could not read the git checkout: ${detail}`,
    );
  }
};

const gitErrorDetail = (error: unknown): string => {
  const stderr = (error as { stderr?: unknown } | null)?.stderr;
  if (typeof stderr === "string" && stderr.trim() !== "") {
    return stderr.trim().split("\n")[0] ?? stderr.trim();
  }
  const message = error instanceof Error ? error.message : String(error);
  return message.split("\n")[0] ?? message;
};

const rethrowAsUsageError = (error: unknown): never => {
  const authFailure = toAuthFailureCliUserError(error);
  if (authFailure != null) {
    throw new SwarmLocalUsageError(authFailure.message);
  }
  throw error;
};
