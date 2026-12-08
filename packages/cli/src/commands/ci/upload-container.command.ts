import type { ContainerEnvVariable } from "@alwaysmeticulous/client";
import { initLogger } from "@alwaysmeticulous/common";
import type { CommandModule } from "yargs";
import { OPTIONS } from "../../command-utils/common-options";
import { parseContainerEnv } from "../../command-utils/parse-container-env";
import { wrapHandler } from "../../command-utils/sentry.utils";
import { CI_JSON_OPTION, printCiJson } from "./ci-command-result";
import { triggerTestRun } from "./trigger-test-run.core";
import {
  DEPRECATED_TRIGGER_OPTION_DESCRIPTION,
  warnIfDeprecatedTriggerOptionsUsed,
} from "./deprecated-trigger-options";

interface Options {
  apiToken?: string | undefined;
  commitSha?: string | undefined;
  baseSha?: string | undefined;
  gitDiffOutput?: string | undefined;
  repoDirectory?: string | undefined;
  localImageTag: string;
  waitForBase: boolean;
  waitForTestRunToComplete: boolean;
  containerPort?: number | undefined;
  containerEnv?: ContainerEnvVariable[] | undefined;
  containerHealthCheckEndpoint?: string | undefined;
  companionAssetsFolder?: string | undefined;
  companionAssetsZip?: string | undefined;
  companionAssetsPathInImage?: string | undefined;
  companionAssetsRegex?: string | undefined;
  autoDetectCompanionAssets: boolean;
  dryRun?: boolean | undefined;
  json: boolean;
}

const handler = async (options: Options): Promise<void> => {
  initLogger();
  warnIfDeprecatedTriggerOptionsUsed(options);
  const result = await triggerTestRun(options);
  if (options.json) {
    printCiJson(result);
  }
};

export const ciUploadContainerCommand: CommandModule<unknown, Options> = {
  command: "upload-container",
  describe:
    "Upload a Docker container to Meticulous and trigger a test run against it",
  builder: {
    apiToken: OPTIONS.apiToken,
    commitSha: OPTIONS.commitSha,
    dryRun: OPTIONS.dryRun,
    json: CI_JSON_OPTION,
    baseSha: {
      string: true,
      deprecated: true,
      description: `The base commit SHA to compare against. ${DEPRECATED_TRIGGER_OPTION_DESCRIPTION}`,
    },
    gitDiffOutput: {
      string: true,
      deprecated: true,
      description: `Raw git diff output between the base and head commits. Requires --baseSha. ${DEPRECATED_TRIGGER_OPTION_DESCRIPTION}`,
    },
    repoDirectory: {
      string: true,
      deprecated: true,
      description: `The path to a git repository, used to infer --commitSha, --baseSha, and --gitDiffOutput. ${DEPRECATED_TRIGGER_OPTION_DESCRIPTION}`,
    },
    localImageTag: {
      demandOption: true,
      string: true,
      description:
        "The local Docker image tag to upload (e.g., 'myapp:latest' or image SHA)",
    },
    waitForBase: {
      boolean: true,
      default: true,
      description:
        "If true, the launcher will try to wait for a base test run to be created before triggering a test run.",
    },
    waitForTestRunToComplete: {
      boolean: true,
      default: false,
      deprecated: true,
      description: `If true, block until the triggered test run finishes. ${DEPRECATED_TRIGGER_OPTION_DESCRIPTION}`,
    },
    containerPort: {
      number: true,
      description: "The port to expose the container on.",
    },
    containerEnv: {
      array: true,
      coerce: parseContainerEnv,
      description: "The environment variables to set in the container.",
    },
    containerHealthCheckEndpoint: {
      string: true,
      description:
        "The endpoint path to use for health checks on the container (e.g., '/health').",
    },
    companionAssetsFolder: {
      string: true,
      description:
        "A folder of static assets to serve together with the uploaded container (e.g. a separately-built frontend bundle). Requires --companionAssetsRegex.",
    },
    companionAssetsZip: {
      string: true,
      description:
        "A zip file of static assets to serve together with the uploaded container. Requires --companionAssetsRegex.",
    },
    companionAssetsPathInImage: {
      string: true,
      description:
        "A path to a file or directory inside the uploaded image (e.g. '/app/dist') to serve as the companion assets, instead of a local folder or zip. Requires --companionAssetsRegex.",
    },
    companionAssetsRegex: {
      string: true,
      description:
        "The regex used to determine whether a request path should be served from the companion assets.",
    },
    autoDetectCompanionAssets: {
      boolean: true,
      default: true,
      description:
        "When no companion assets are given, look inside the image for static files to serve as companion assets (currently a Next.js app's .next/static). Only takes effect if enabled for the project; pass --no-autoDetectCompanionAssets to opt out.",
    },
  },
  handler: wrapHandler(handler, { structuredErrors: true }),
};
