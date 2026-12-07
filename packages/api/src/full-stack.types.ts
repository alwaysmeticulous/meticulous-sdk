/**
 * How an uploaded app runs in an Agent swarm full-stack run: the containers it
 * is made of ("components"), the services each one needs beside it (a
 * database, say), and what happens to its outbound HTTP calls. Visual replays
 * of the same upload ignore it.
 *
 * Service fields name the app's environment variables; Meticulous generates
 * every value (address, port, credentials) when it starts the service.
 */
export interface FullStackConfig {
  /** The first component is the one the browser opens. */
  components: FullStackComponent[];
  /** Browser requests that must reach a component other than the first. */
  routes?: FullStackRoute[];
}

export interface FullStackComponent {
  /** Unique within the config. */
  name: string;
  /**
   * The image to run. Omitted: the upload's main image. Otherwise the name of
   * an extra image pushed with the same upload.
   */
  image?: string;
  /** The port the component listens on. Defaults to the upload's container port. */
  port?: number;
  /** HTTP path that answers 2xx once the component is ready. Defaults to the upload's. */
  healthCheck?: string;
  /** Picks the proxy and certificate environment variables the runtime honours. */
  runtime?: FullStackRuntime;
  /** Constant environment overrides, applied only on full-stack runs. */
  env?: Record<string, string>;
  /** Services started beside this component, reachable on 127.0.0.1. */
  services?: FullStackService[];
  outbound?: FullStackOutbound;
  /** Commands run in this component's image before it starts, e.g. migrations. */
  setup?: string[][];
  /**
   * Environment variables set to another component's in-cluster URL, keyed by
   * variable name, e.g. `{ API_URL: "api" }`.
   */
  componentUrlEnvVars?: Record<string, string>;
}

export type FullStackRuntime =
  | "go"
  | "node"
  | "python"
  | "ruby"
  | "java"
  | "dotnet"
  | "php"
  | "other";

export type FullStackService = FullStackPostgresService;

export type FullStackServiceTechnology = FullStackService["technology"];

/**
 * A Postgres database. At least one `*EnvVar` field is required: each names an
 * environment variable of the component that receives that connection detail.
 */
export interface FullStackPostgresService {
  technology: "postgres";
  /** Unique across the config. Defaults to the technology. */
  name?: string;
  /** Major version, e.g. "17". */
  version?: string;
  /** Database name. Defaults to "app". */
  database?: string;
  /** Receives `postgres://<user>:<password>@<host>:<port>/<database>?sslmode=disable`. */
  connectionStringEnvVar?: string;
  hostEnvVar?: string;
  portEnvVar?: string;
  /** Receives `<host>:<port>`. */
  hostPortEnvVar?: string;
  databaseEnvVar?: string;
  userEnvVar?: string;
  passwordEnvVar?: string;
}

/**
 * - `proxy-env`: route outbound HTTP(S) through Meticulous's proxy using the
 *   standard proxy and certificate environment variables.
 * - `transparent`: redirect outbound traffic at the network level, for clients
 *   that ignore proxy environment variables.
 * - `recorder`: the app runs the Meticulous backend recorder, which hands its
 *   outbound calls to Meticulous itself.
 * - `none`: outbound calls go straight to the network.
 */
export type FullStackInterception =
  | "proxy-env"
  | "transparent"
  | "recorder"
  | "none";

export interface FullStackOutbound {
  /** Defaults to `proxy-env`. */
  interception?: FullStackInterception;
  /**
   * Host patterns (`*` matches any run of characters) whose calls fail when no
   * mock answers them, instead of reaching the real service.
   */
  blockedHosts?: string[];
}

export type FullStackRoute = FullStackPathRoute | FullStackHostRoute;

/** Requests to the first component's origin under `pathPrefix` go to `component`. */
export interface FullStackPathRoute {
  pathPrefix: string;
  component: string;
}

/** Requests to `host` go to `component`. */
export interface FullStackHostRoute {
  host: string;
  component: string;
}
