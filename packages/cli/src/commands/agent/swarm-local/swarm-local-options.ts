import { realpath } from "node:fs/promises";
import {
  basename,
  dirname,
  isAbsolute,
  join,
  relative,
  resolve,
  sep,
} from "node:path";
import type { SourceBackend } from "@alwaysmeticulous/local-source";
import { CliUserError } from "../../../utils/cli-user-error";
import { isLoopbackAppUrl, unforwardablePort } from "./forward-allowlist";
import { SWARM_LOCAL_EXIT_CODES } from "./run-outcome";

export const MAX_FLOWS = 8;
/**
 * Also the default, so every planned flow, inherited ones included, runs at
 * once. The backend refuses more than 8.
 */
export const MAX_PARALLELISM = 8;
/** `hello` carries at most 32 ports and 32 hosts. */
const MAX_ALLOWED_PORTS = 31;
const MAX_ALLOWED_HOSTS = 31;
/** The longest `hello.intent.description`, in characters. */
export const MAX_DESCRIPTION_LENGTH = 65_536;

export interface SwarmLocalOptions {
  apiToken: string | undefined;
  project: string | undefined;
  appUrl: string | undefined;
  allowPort: Array<string | number> | undefined;
  allowHost: string[] | undefined;
  description: string | undefined;
  descriptionFile: string | undefined;
  continueFrom: string | undefined;
  network: string;
  parallelism: number | undefined;
  maxFlows: number | undefined;
  ssr: boolean;
  devCommand: string[] | undefined;
  json: boolean;
  verbose: boolean;
}

interface SwarmLocalSettings {
  appUrl: URL;
  appPort: number;
  allowPorts: number[];
  allowHosts: string[];
  description: string | undefined;
  /** An absolute path, read by `readDescriptionFile` once the repository is known. */
  descriptionFile: string | undefined;
  continueFrom: string | undefined;
  network: "mocks" | "live";
  parallelism: number;
  maxFlows: number | null;
}

/** A usage or preflight problem: the run never started. */
export class SwarmLocalUsageError extends CliUserError {
  constructor(message: string) {
    super(message, SWARM_LOCAL_EXIT_CODES.usage);
  }
}

/** The run couldn't start right now, but trying again later can work. */
export class SwarmLocalRetryLaterError extends CliUserError {
  constructor(message: string) {
    super(message, SWARM_LOCAL_EXIT_CODES.incomplete);
  }
}

export const NOT_YET_SUPPORTED_SSR_MESSAGE =
  "--ssr and `-- <dev command>` are not yet supported: start your dev server yourself and pass --appUrl.";

/** Validates the flags; throws `SwarmLocalUsageError` for anything unusable. */
export const parseSwarmLocalOptions = (
  options: SwarmLocalOptions,
): SwarmLocalSettings => {
  if (options.ssr || (options.devCommand?.length ?? 0) > 0) {
    throw new SwarmLocalUsageError(NOT_YET_SUPPORTED_SSR_MESSAGE);
  }
  if (options.appUrl == null || options.appUrl.trim() === "") {
    throw new SwarmLocalUsageError(
      "Pass --appUrl with the URL your dev server serves, e.g. --appUrl http://localhost:3000.",
    );
  }
  const appUrl = parseAppUrl(options.appUrl);
  const appPort = portOf(appUrl);
  refuseUnforwardablePort(`--appUrl's port ${appPort}`, appPort);
  const allowPorts = (options.allowPort ?? []).map(parsePort);
  if (allowPorts.length > MAX_ALLOWED_PORTS) {
    throw new SwarmLocalUsageError(
      `Pass at most ${MAX_ALLOWED_PORTS} --allowPort flags.`,
    );
  }
  const allowHosts = (options.allowHost ?? []).map(parseHost);
  if (allowHosts.length > MAX_ALLOWED_HOSTS) {
    throw new SwarmLocalUsageError(
      `Pass at most ${MAX_ALLOWED_HOSTS} --allowHost flags.`,
    );
  }
  if (options.network !== "mocks" && options.network !== "live") {
    throw new SwarmLocalUsageError(
      `--network must be mocks or live, not ${JSON.stringify(options.network)}.`,
    );
  }
  return {
    appUrl,
    appPort,
    allowPorts: [...new Set(allowPorts)].filter((port) => port !== appPort),
    allowHosts: [...new Set(allowHosts)],
    ...parseDescription(options),
    continueFrom: parseContinueFrom(options.continueFrom),
    network: options.network,
    parallelism: parseBoundedInteger(
      "--parallelism",
      options.parallelism,
      MAX_PARALLELISM,
    ),
    maxFlows:
      options.maxFlows == null
        ? null
        : parseBoundedInteger("--maxFlows", options.maxFlows, MAX_FLOWS),
  };
};

const parseAppUrl = (value: string): URL => {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new SwarmLocalUsageError(
      `--appUrl ${JSON.stringify(value)} is not a URL; pass e.g. http://localhost:3000.`,
    );
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new SwarmLocalUsageError(
      `--appUrl must be an http:// or https:// URL, not ${url.protocol}`,
    );
  }
  if (!isLoopbackAppUrl(url)) {
    throw new SwarmLocalUsageError(
      `--appUrl must be served on this machine, not ${url.hostname}: use localhost, a *.localhost name, 127.0.0.1 or [::1], e.g. http://localhost:3000.`,
    );
  }
  if (url.hostname.startsWith("127.") && url.hostname !== "127.0.0.1") {
    throw new SwarmLocalUsageError(
      `--appUrl ${url.hostname} is on this machine, but the connector forwards only 127.0.0.1 of 127.0.0.0/8: use localhost or 127.0.0.1, e.g. http://localhost:${portOf(url)}.`,
    );
  }
  return url;
};

const portOf = (url: URL): number =>
  url.port !== "" ? Number(url.port) : url.protocol === "https:" ? 443 : 80;

const parsePort = (value: string | number): number => {
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new SwarmLocalUsageError(
      `--allowPort ${JSON.stringify(String(value))} is not a port; pass a number from 1 to 65535.`,
    );
  }
  refuseUnforwardablePort(`--allowPort ${port}`, port);
  return port;
};

const refuseUnforwardablePort = (subject: string, port: number): void => {
  const unforwardable = unforwardablePort(port);
  if (unforwardable != null) {
    throw new SwarmLocalUsageError(
      `${subject} is ${unforwardable}: anything that reaches it can run code on this machine, so it's never forwarded.`,
    );
  }
};

const HOSTNAME_PATTERN =
  /^(?=.{1,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.?$/i;

const parseHost = (value: string): string => {
  const host = value.trim().toLowerCase();
  if (!HOSTNAME_PATTERN.test(host) || /^[0-9.]+$/.test(host)) {
    throw new SwarmLocalUsageError(
      `--allowHost ${JSON.stringify(value)} is not a hostname. Pass a name such as app.test; loopback addresses are always allowed on forwarded ports.`,
    );
  }
  return host.endsWith(".") ? host.slice(0, -1) : host;
};

const parseDescription = ({
  description,
  descriptionFile,
}: SwarmLocalOptions): Pick<
  SwarmLocalSettings,
  "description" | "descriptionFile"
> => {
  if (description != null && descriptionFile != null) {
    throw new SwarmLocalUsageError(
      "Pass either --description or --descriptionFile, not both.",
    );
  }
  return {
    description: description?.trim() === "" ? undefined : description,
    descriptionFile:
      descriptionFile == null ? undefined : resolve(descriptionFile),
  };
};

/**
 * Reads `--descriptionFile` through the run's source backend. The description
 * is sent to the cloud, so it's read only from a file the run's source tools
 * would serve anyway: one inside the repository that git would commit, never
 * an ignored file such as `.env` or a symlink out of the repository.
 */
export const readDescriptionFile = async ({
  path,
  repoRoot,
  sourceBackend,
}: {
  path: string;
  repoRoot: string;
  sourceBackend: SourceBackend;
}): Promise<string> => {
  const repoPath = await toRepoPath(path, repoRoot);
  if (repoPath == null) {
    throw new SwarmLocalUsageError(
      `--descriptionFile ${path} is outside the repository at ${repoRoot}. The description is sent to the cloud, so it's read only from a file in the repository that git would commit: move it there, or pass the text with --description.`,
    );
  }
  const file =
    repoPath === ""
      ? null
      : await sourceBackend.readFile({
          path: repoPath,
          maxBytes: 4 * MAX_DESCRIPTION_LENGTH,
        });
  if (file?.kind !== "found" || file.content == null) {
    throw new SwarmLocalUsageError(
      `--descriptionFile ${path} isn't a file git would commit: it's missing, ignored by git, or a symlink out of the repository. The description is sent to the cloud, so it's read only from files the run could already see: use another file, or pass the text with --description.`,
    );
  }
  return file.content;
};

/**
 * `path` relative to the repository root in git's `/` form, or null outside
 * it. The file itself isn't resolved, so a symlink is left for the source
 * backend to refuse or follow.
 */
const toRepoPath = async (
  path: string,
  repoRoot: string,
): Promise<string | null> => {
  let parentDir: string;
  let root: string;
  try {
    [parentDir, root] = await Promise.all([
      realpath(dirname(path)),
      realpath(repoRoot),
    ]);
  } catch (error) {
    throw new SwarmLocalUsageError(
      `Could not read --descriptionFile ${path}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  const repoPath = relative(root, join(parentDir, basename(path)));
  if (
    repoPath === ".." ||
    repoPath.startsWith(`..${sep}`) ||
    isAbsolute(repoPath)
  ) {
    return null;
  }
  return repoPath.split(sep).join("/");
};

const parseContinueFrom = (value: string | undefined): string | undefined => {
  if (value == null) {
    return undefined;
  }
  const trimmed = value.trim();
  if (trimmed === "" || trimmed.length > 64 || /\s/.test(trimmed)) {
    throw new SwarmLocalUsageError(
      "--continueFrom takes an earlier connected run's id, or latest.",
    );
  }
  return trimmed;
};

const parseBoundedInteger = (
  flag: string,
  value: number | undefined,
  max: number,
): number => {
  if (value == null) {
    return max;
  }
  if (!Number.isInteger(value) || value < 1 || value > max) {
    throw new SwarmLocalUsageError(
      `${flag} must be a whole number from 1 to ${max}.`,
    );
  }
  return value;
};
