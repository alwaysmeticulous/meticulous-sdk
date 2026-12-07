import {
  createClientWithOAuth,
  createConnectedAgentSwarmRun,
  getAgentSwarmRun,
  getAgentWhoami,
  getProject,
  type MeticulousClient,
} from "@alwaysmeticulous/client";
import { logNotice } from "@alwaysmeticulous/common";
import { resolveLocalGitState } from "@alwaysmeticulous/local-source";
import type { CommandModule } from "yargs";
import { printJson } from "../../../command-utils/print-json";
import { wrapHandler } from "../../../command-utils/sentry.utils";
import { getCliVersion } from "../../../utils/cli-version";
import { SWARM_LOCAL_EXIT_CODES, type SwarmLocalSummary } from "./run-outcome";
import {
  runSwarmLocal,
  statusGlyph,
  type SwarmLocalOutput,
} from "./swarm-local";
import {
  MAX_FLOWS,
  MAX_PARALLELISM,
  type SwarmLocalOptions,
} from "./swarm-local-options";

const SWARM_LOCAL_COMMAND_PATH = ["agent", "swarm-local"] as const;

/**
 * Whether the arguments (raw, or yargs' `argv._`) run this command, whose
 * `--verbose` is its own rather than the deprecated log-level alias and whose
 * argument errors exit 3.
 */
export const isSwarmLocalInvocation = (args: string[]): boolean =>
  SWARM_LOCAL_COMMAND_PATH.every((segment, index) => args[index] === segment);

const swarmLocalHandler = async (
  options: SwarmLocalOptions & { _?: Array<string | number> },
): Promise<number> => {
  // Created on first use, so a usage error never waits on a browser login.
  let clientPromise: Promise<MeticulousClient> | null = null;
  const client = () =>
    (clientPromise ??= createClientWithOAuth({
      apiToken: options.apiToken,
      enableOAuthLogin: !options.json,
    }));
  return runSwarmLocal(
    {
      ...options,
      // yargs leaves everything after `--` in `_`, after the command path.
      devCommand: [
        ...(options.devCommand ?? []),
        ...(options._ ?? []).slice(SWARM_LOCAL_COMMAND_PATH.length).map(String),
      ],
    },
    {
      api: {
        whoami: async () => getAgentWhoami(await client()),
        getProject: async (project) => getProject(await client(), project),
        createRun: async (params) =>
          createConnectedAgentSwarmRun({ client: await client(), ...params }),
        getRun: async (agenticRunId) =>
          getAgentSwarmRun(await client(), { swarmRunId: agenticRunId }),
      },
      output: createOutput(options.json),
      signals: {
        on: (signal, handler) => process.on(signal, handler),
        off: (signal, handler) => process.off(signal, handler),
      },
      forceExit: () => process.exit(SWARM_LOCAL_EXIT_CODES.incomplete),
      repoDir: process.cwd(),
      cliVersion: getCliVersion(),
      resolveGitState: (repoDir) => resolveLocalGitState({ repoDir }),
    },
  );
};

export const swarmLocalCommand: CommandModule<unknown, SwarmLocalOptions> = {
  command: "swarm-local [devCommand..]",
  // Preview: hidden until the connected-runs pilot.
  describe: false,
  builder: {
    apiToken: { string: true, description: "Meticulous API token." },
    project: {
      string: true,
      description:
        "The project to run against (id, 'org/proj', or simply 'proj'). Defaults to your default project, or the API token's own.",
    },
    appUrl: {
      string: true,
      description:
        "The app as your dev server serves it on this machine, on localhost, a *.localhost name, 127.0.0.1 or [::1], e.g. http://localhost:3000.",
    },
    allowPort: {
      array: true,
      string: true,
      description:
        "Another localhost port the cloud browser may reach, besides the app's, e.g. a local API. Repeatable. Debugger and Docker API ports are never forwarded.",
    },
    allowHost: {
      array: true,
      string: true,
      description:
        "A local hostname (e.g. from /etc/hosts) the cloud browser may reach on the forwarded ports. It's resolved on this machine and must resolve to loopback. Repeatable.",
    },
    description: {
      string: true,
      description:
        "What the change is meant to do, standing in for a pull request description. Defaults to the branch and the commit subjects since the base.",
    },
    descriptionFile: {
      string: true,
      description:
        "Read --description from a file in the repository that git would commit, not an ignored or outside file.",
    },
    continueFrom: {
      string: true,
      description:
        "An earlier connected run's id, or latest, whose flows this run replays instead of planning from scratch.",
    },
    network: {
      string: true,
      default: "mocks",
      description:
        "mocks answers the app's API calls with responses recorded in your project's sessions, which are sent to your local app; live lets them reach your backend. Either way the run never gets recorded cookies, storage, logins, Auth0 tokens or session custom data.",
    },
    parallelism: {
      number: true,
      description: `Flows running at once, 1-${MAX_PARALLELISM}. Defaults to ${MAX_PARALLELISM}, so every planned flow runs at once. All of them load your dev server: lower it if your machine struggles.`,
    },
    maxFlows: {
      number: true,
      description: `Most flows to plan, 1-${MAX_FLOWS}. Defaults to the planner's own cap.`,
    },
    ssr: {
      boolean: true,
      default: false,
      description:
        "Not yet supported: server-rendered apps, started with `-- <dev command>`.",
    },
    verbose: {
      boolean: true,
      default: false,
      description:
        "Log every forwarded connection and every file the agents read.",
    },
  },
  handler: wrapHandler(swarmLocalHandler),
};

/** With `--json`, stdout carries only the summary; everything else is on stderr. */
export const createOutput = (json: boolean): SwarmLocalOutput => ({
  notice: logNotice,
  result: (summary, flowsAlreadyShown) => {
    if (json) {
      printJson(summary);
      return;
    }
    printHumanSummary(summary, flowsAlreadyShown);
  },
});

const printHumanSummary = (
  summary: SwarmLocalSummary,
  flowsAlreadyShown: boolean,
): void => {
  if (!flowsAlreadyShown) {
    for (const flow of summary.flows ?? []) {
      const detail =
        flow.status === "pass" || flow.outcomeSummary == null
          ? ""
          : `: ${flow.outcomeSummary}`;
      console.log(`  ${statusGlyph(flow.status)} ${flow.title}${detail}`);
    }
  }
  for (const port of summary.blockedLocalPorts ?? []) {
    console.log(`blocked port ${port}; rerun with --allowPort ${port}`);
  }
  console.log(`${summary.message} Details: ${summary.runUrl}`);
  printNextSteps(summary);
};

/** How a coding agent follows up: the run's id is what the MCP tools take. */
const printNextSteps = ({
  agenticRunId,
  status,
  counts,
}: SwarmLocalSummary): void => {
  console.log(
    `To inspect: Meticulous MCP get_agent_swarm_run(swarmRunId="${agenticRunId}"), then get_agent_swarm_run_case(swarmRunId, caseIndex) for a flow's steps and evidence.`,
  );
  // `--continueFrom` only accepts a run that completed.
  if (status !== "succeeded") {
    console.log(
      "This run didn't complete. Run the command again, or add --continueFrom latest to replay the last completed run.",
    );
  } else if (counts == null || counts.pass < counts.total) {
    console.log(
      `After fixing, rerun with --continueFrom ${agenticRunId} to replay these flows.`,
    );
  }
};
