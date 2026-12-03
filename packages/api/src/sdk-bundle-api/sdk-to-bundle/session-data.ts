import type { ReplayableEvent } from "../bidirectional/replayable-event";
import type { EventSourceConnectionData } from "./event-source-data";
import type { FailedNetworkRequest } from "./failed-network-request";
import type { HarLog, HarResponse } from "./har-log";
import type { RecordingTimerLag } from "./recording-timer-lag";
import type { StreamingFetchResponseData } from "./streaming-fetch-data";
import type { StreamingXhrResponseData } from "./streaming-xhr-data";
import type { WebSocketConnectionData } from "./websocket-data";

export interface SessionData {
  userEvents: {
    window: WindowData;
    event_log: ReplayableEvent[];
  };

  pollyHAR: {
    pollyHAR?: { [recordingId: `Meticulous_${string}`]: { log: HarLog } };
  };

  /**
   * Note: the name 'randomEvents' is a misnomer: it should be named 'storage'.
   */
  randomEvents: {
    localStorage: {
      state: StorageEntry[];
    };

    /**
     * Only present on recordings since ~Dec 2023
     */
    sessionStorage?: {
      state: StorageEntry[];
    };

    /**
     * Only present on recordings since ~Aug 2024
     */
    indexedDb?: {
      /**
       * createObjectStoreOptions will be omitted when snapshotting an object store entry on the fly.
       * @see IDBObjectStoreMetadata.snapshotEntriesOnRead for more details.
       */
      state: (
        | IDBObjectStoreSnapshot
        | Omit<IDBObjectStoreSnapshot, "createObjectStoreOptions">
      )[];
    };
  };

  /**
   * Only present on recordings since ~March 2024
   */
  webSocketData?: WebSocketConnectionData[];

  /**
   * Only present on recordings since ~Oct 2025
   */
  eventSourceData?: EventSourceConnectionData[];

  /**
   * Only present on recordings since ~Feb 2026.
   */
  streamingFetchData?: StreamingFetchResponseData[];

  /**
   * Only present on recordings since ~Jul 2026.
   */
  streamingXhrData?: StreamingXhrResponseData[];

  /**
   * Fetch and XHR requests that failed at the network level, with no response.
   * Only present on recordings since ~Nov 2026.
   */
  failedNetworkRequests?: FailedNetworkRequest[];

  /**
   * How late timers ran on the recording page, one entry per recorder upload.
   * Only present on recordings that asked for it (Agent swarm, since ~Dec 2026).
   */
  timerLag?: RecordingTimerLag[];

  cookies: Cookie[];
  urlHistory: UrlHistoryEvent[];
  rrwebEvents: unknown[];
  recording_token: string;
  datetime_first_payload: string;
  hostname: string;
  abandoned: boolean;

  /**
   * Only present on recordings since ~Oct 2024
   */
  customData?: CustomData;

  /**
   * @deprecated This isn't set for new sessions.
   */
  requestsBeforeNetworkRecordingStarted?: EarlyRequest[];
  applicationSpecificData?: ApplicationSpecificData;

  /**
   * Only present on recordings since ~May 2025.
   */
  context?: SessionContext;

  /**
   * Optional array of captured expiring image data.
   * Used to generate placeholders during replay.
   * Only present on recordings since ~Oct 2025.
   */
  imageResources?: ExpiringImage[];

  /**
   * The recorded initial navigation response when provided by the customer's code.
   * Only present on some recordings since ~Feb 2026.
   */
  initialNavigationResponse?: HarResponse;

  /**
   * Backend spans captured by the backend recorder.
   * Only present on recordings since ~June 2026.
   */
  backendSpans?: SerializedBackendSpan[];
}

/**
 * Reported by the recorder so replay can tell "this gesture did not happen" from
 * "this recorder never captured that gesture".
 */
export const RECORDER_CAPABILITIES = {
  /** `dblclick`, `pointercancel` and `paste` are recorded, so their absence is meaningful. */
  InputFidelityMarkers: "input-fidelity-markers",
} as const;

export type RecorderCapability =
  (typeof RECORDER_CAPABILITIES)[keyof typeof RECORDER_CAPABILITIES];

export interface WindowData {
  startUrl: string;
  width: number;
  height: number;

  /** Undefined on older sessions: infer nothing from a missing event type. */
  recorderCapabilities?: RecorderCapability[];
}

export interface Cookie {
  name: string;
  value: string;
  domain: string | null;
  expires: number | null;
  path?: string;
  partitioned?: boolean;
  sameSite?: "strict" | "lax" | "none";
  secure?: boolean;
  httpOnly?: boolean;
}

export interface UrlHistoryEvent {
  timestamp: number;

  url: string;

  /**
   * Some frameworks, like next.js expose the router's current URL's pattern e.g. '/projects/[organizationName]/[projectName]'.
   *
   * If so, we include the pattern here.
   */
  urlPattern?: string;
}

export type StorageEntry = { key: string; value: string };

export interface ApplicationSpecificData {
  nextJs?: {
    props?: Record<string, unknown>;
    page?: string;
    query?: Record<string, string>;
    buildId?: string;
    isFallback?: boolean;
    gsp?: boolean;
    gip?: boolean;
    appGip?: boolean;
    scriptLoader?: Record<string, unknown>;
    locale?: string;
    assetPrefix?: string;
  };
  // https://github.com/remix-run/react-router/blob/e099d6927c7ea2bd97bae015e32fa96a6b0c84e0/packages/react-router/lib/dom/global.ts#L5
  reactRouter?: {
    context?: {
      state?: {
        loaderData?: {
          [routeIndex: string]: unknown;
        };
        actionData?: {
          [routeIndex: string]: unknown;
        } | null;
        errors?: {
          [routeIndex: string]: unknown;
        } | null;
      };
      future?: Record<string, unknown>;
      basename?: string;
    };
    // https://github.com/remix-run/react-router/blob/e099d6927c7ea2bd97bae015e32fa96a6b0c84e0/packages/react-router/lib/dom/global.ts#L33
    version?: string;
  };
}

export interface EarlyRequest {
  url: string;
  initiatorType: "fetch" | "xmlhttprequest";
  startTime: number;
  duration: number;
}

export interface IDBObjectStoreMetadata {
  databaseName: string;
  objectStoreName: string;
  /**
   * If true, then we only snapshot the entries as they are read from the object store.
   * This can be useful if the object store is typically large and we don't want to snapshot
   * the entire thing.
   */
  snapshotEntriesOnRead?: boolean;
  serialize?: (value: any) => string;
  deserialize?: (value: string) => any;
  /**
   * For object stores with known data structures, we can estimate the length more efficiently
   * than our standard estimateLength() function by looking at specific fields. If the value
   * returned by this method exceeds the recording environment's maximum IDB entry length,
   * we will not attempt to serialize or record the value.
   */
  estimateLength?: (value: any) => number;
}

/**
 * Currently we only support string keys, but we may support other types in the future.
 * Keys are:
 * - Serialized in recorder/src/storage/storage.ts
 * - Deserialized in puppeteer-utils/src/browser-context/storage.ts
 *
 * @see IDBValidKey for all possible types.
 */
export type SerializedIDBValidKey = StringKey;

interface StringKey {
  type: "string";
  serializedKey: string;
}

export type IDBObjectStoreSnapshot = Pick<
  IDBObjectStoreMetadata,
  "databaseName" | "objectStoreName"
> & {
  createObjectStoreOptions: IDBObjectStoreParameters;
  /**
   * Entry values are serialized with SuperJSON by default. JSON representable objects, arrays and primitives are
   * supported as well as more complex types (e.g. Date, Regex, ArrayBuffer etc.). However, you can add custom
   * serialization logic to the object store metadata to support object store specific types.
   * @see IDBObjectStoreMetadata.serialize
   */
  entries: {
    key?: SerializedIDBValidKey;
    value: string;
    /**
     * This may be present for snapshots taken since ~Dec 2024 when we started using SuperJSON.
     * If it's present, this field stores the SuperJSONResult.meta field, with the stringified
     * text of SuperJSON.json being stored in the value field above.
     */
    valueMeta?: {
      values?: unknown;
      referentialEqualities?: unknown;
    };
  }[];

  /**
   * This is only present on IDB snapshots taken since ~Dec 2024.
   * It contains the indexes of the object store. In particular, these are the arguments that need to be provided to
   * the `createIndex` method on the IDBObjectStore object to re-create the indexes that existed at the time of the
   * snapshot.
   */
  indexes?: IDBIndexSnapshot[];

  /**
   * The schema version of the database at snapshot time (the value of `IDBDatabase.version`).
   *
   * Only present on snapshots taken since this field was added. When seeding, this lets us
   * re-open the database at the version the application expects, so the app's own open call
   * does not trigger a version upgrade. Without it (older snapshots) we fall back to opening
   * without an explicit version, which creates the database at version 1.
   */
  version?: number;
};

/**
 * @deprecated Use {@link IDBObjectStoreSnapshot} instead.
 */
export type IDBObjectStoreWithEntries = IDBObjectStoreSnapshot;

export type IDBIndexSnapshot = {
  name: string;
  keyPath: string | string[];
  options: {
    unique: boolean;
    multiEntry: boolean;
  };
};

export type CustomUserEvent = {
  type: string;
  /**
   * The timestamp based on performance.now() in the browser when the event was recorded.
   */
  timestamp: number;
  data: string;
};

export enum CustomDataSingletonInternalKey {
  /**
   * The preferred color scheme of the device on which the session was recorded.
   * Present on recordings since ~Jan 2025.
   */
  SystemThemePreferredColor = "met-system-theme-preferred-color",

  /**
   * System timezone of the browser the session was recorded on. This is an IANA timezone string,
   * as defined in https://data.iana.org/time-zones/tzdb-2021a/zone1970.tab
   * For example, "America/New_York" or "Europe/Paris".
   * Present on recordings since ~Feb 2025.
   */
  TimezoneName = "met-timezone-name",

  /**
   * The browser's languages as given by `navigator.languages`. This is a comma-separated list of
   * language tags, as defined in RFC 5646:
   * https://datatracker.ietf.org/doc/html/rfc5646
   * Present on recordings since ~Feb 2025.
   */
  Languages = "met-languages",

  /**
   * The user agent of the browser the session was recorded on. As returned by `navigator.userAgent`.
   * Present on recordings since ~May 2025.
   */
  UserAgent = "met-user-agent",

  /**
   * When recording custom data, we don't abandon the recording if we encounter an object that is too large to serialize.
   * However, we still want to track if this happens so we can surface a warning in the UI.
   * Present on recordings since ~May 2025.
   */
  CustomObjectTooLargeToSerialize = "met-custom-object-too-large-to-serialize",

  /**
   * How far the recording page's clock (`Date` and friends) ran ahead of real time, in
   * milliseconds, as a decimal string; negative when it ran behind. The session's other
   * timestamps (`urlHistory`, HAR entries) stay on real time, so replay starts its clock
   * at the session start plus this shift to show the page the time it saw. Absent when the
   * page ran on real time. Set by Meticulous's own recording browsers; replay ignores a
   * shift of more than two years either way.
   */
  PageClockShiftMs = "met-page-clock-shift-ms",
}

export type CustomRecordingType =
  | "context"
  | "feature-flag"
  | "user-id"
  | "user-email"
  | "singleton"
  | "array"
  | "event"
  | "initial-navigation-response";

export type CustomDataSingletonInternalValues = {
  [CustomDataSingletonInternalKey.SystemThemePreferredColor]: "light" | "dark";
  [CustomDataSingletonInternalKey.TimezoneName]: string;
  [CustomDataSingletonInternalKey.Languages]: string;
  [CustomDataSingletonInternalKey.UserAgent]: string;
  [CustomDataSingletonInternalKey.CustomObjectTooLargeToSerialize]: CustomRecordingType;
  [CustomDataSingletonInternalKey.PageClockShiftMs]: string;
};

export type CustomData = {
  singletons: Record<string, string> &
    Partial<CustomDataSingletonInternalValues>;
  arrays: Record<string, string[]>;
  /**
   * Only present on recordings since ~November 2024.
   */
  events?: CustomUserEvent[];
};

/** Supported third-party feature-flag providers whose network responses can be parsed automatically. */
export const FEATURE_FLAG_PROVIDERS = [
  "launchdarkly",
  "statsig",
  "posthog",
  "growthbook",
  "confidence",
] as const;

export type FeatureFlagProvider = (typeof FEATURE_FLAG_PROVIDERS)[number];

/** Supported values for a forced feature-flag override. */
export type FlagOverrideValue = string | boolean;

/** Telemetry from the customer app reading `window.Meticulous.context.getFlagOverride` / `getAllFlagOverrides`. */
export interface FlagOverrideJsApiUsage {
  /**
   * Names passed to `getFlagOverride`. Absent before usage is attached or
   * when neither `getFlagOverride` nor `getAllFlagOverrides` was called;
   * may be empty when only `getAllFlagOverrides` was called.
   */
  consulted?: string[];
  /** The app read every override at once with `getAllFlagOverrides`. */
  readAll?: true;
  /** `consulted` hit its cap, so a name missing from it may still have been asked. */
  truncated?: true;
}

/**
 * Summary of the forced feature-flag overrides offered to a replay/session, how
 * they were delivered, and which values the application or network stubbing observed.
 */
export interface FlagOverrideInjectionRecord {
  overrides: Record<string, FlagOverrideValue>;
  /** Present when the JS API (`getFlagOverride` / `getAllFlagOverrides`) was offered or consulted. */
  jsApi?: FlagOverrideJsApiUsage;
  /** Cookie name when cookie delivery was seeded; absent otherwise. */
  cookieName?: string;
  /**
   * Forced flag keys rewritten onto recorded flag-service responses by
   * network injection, grouped by provider. Absent when no response was rewritten.
   */
  networkInjections?: Partial<Record<FeatureFlagProvider, string[]>>;
  /**
   * Evaluated values reported by the app (e.g. via `recordFeatureFlag`) for
   * forced flags during this run, keyed by flag name. Scoped to forced keys
   * so injection telemetry stays compact. Absent when unavailable or omitted
   * in favor of a separate coverage index.
   */
  reportedFlags?: Record<string, FlagOverrideValue>;
}

/** Provenance values stored on {@link RecordedFeatureFlag.source}. */
export const RECORDED_FEATURE_FLAG_SOURCES = [
  "record-feature-flag",
  ...FEATURE_FLAG_PROVIDERS,
] as const;

export type RecordedFeatureFlagSource =
  (typeof RECORDED_FEATURE_FLAG_SOURCES)[number];

/**
 * One feature flag captured on a recorded session (`SessionData.context`) or on
 * a replay timeline (`replay-context`).
 *
 * Entries come from either:
 * - explicit `window.Meticulous.context.recordFeatureFlag` calls made by the app
 *   at session-recording time or replay time (`source` omitted or `"record-feature-flag"`), or
 * - automatic discovery from third-party flag-service network responses at
 *   session ingestion or during replay (`source` set to the {@link FeatureFlagProvider}).
 */
export interface RecordedFeatureFlag {
  value: string | boolean;
  /** Human-readable name shown in the Meticulous UI in place of the key. */
  label?: string;
  /**
   * Provenance of this entry: omitted (or `"record-feature-flag"`) when
   * explicitly recorded via `recordFeatureFlag` (at record time or replay time),
   * or a {@link FeatureFlagProvider} name when automatically discovered from
   * flag-service network responses (at session ingestion or during replay).
   */
  source?: RecordedFeatureFlagSource;
}

/**
 * How {@link SessionContext.featureFlags} stored a flag before it could carry
 * a label: the bare value. Only sessions and replays recorded before then
 * contain it; remove it, and the code that handles it, once those have aged
 * out of retention.
 */
export type LegacyRecordedFeatureFlag = string | boolean;

/** Marks {@link SessionContext.featureFlags} as holding {@link RecordedFeatureFlag} entries. */
export const FEATURE_FLAGS_SCHEMA_VERSION = "1.0";

export type SessionContext = {
  customContext: Record<string, string | boolean>;
  /**
   * {@link FEATURE_FLAGS_SCHEMA_VERSION} when every entry of `featureFlags` is
   * a {@link RecordedFeatureFlag}. Without it, every entry is a
   * {@link LegacyRecordedFeatureFlag}, even one that looks like an object.
   */
  featureFlagsSchemaVersion?: typeof FEATURE_FLAGS_SCHEMA_VERSION;
  /**
   * Keyed by flag key. Internal code reads this through
   * `readRecordedFeatureFlags` (`@alwaysmeticulous/replay-data-api`), which
   * also handles {@link LegacyRecordedFeatureFlag} entries.
   */
  featureFlags: Record<string, RecordedFeatureFlag | LegacyRecordedFeatureFlag>;
  userId?: string;
  userEmail?: string;
};

/**
 * Only present on recordings since ~Oct 2025.
 */
export interface ExpiringImage {
  url: string;
  initiatorType: "img" | "css" | "video";
  name?: string;
  width: number;
  height: number;
  compressionStrategy: string;
  data: string;
}

export interface HttpSpanAttributes {
  "http.request.method"?: string;
  "http.request.method_original"?: string;
  "http.response.status_code"?: number;
  "http.route"?: string;
  "url.full"?: string;
  "url.path"?: string;
  "url.query"?: string;
  "url.scheme"?: string;
  "server.address"?: string;
  "server.port"?: number;
  "client.address"?: string;
  "network.peer.address"?: string;
  "network.peer.port"?: number;
  "network.protocol.version"?: string;
  "user_agent.original"?: string;
  "user_agent.synthetic.type"?: string;
  "error.type"?: string;

  "http.url"?: string;
  "http.method"?: string;
  "http.target"?: string;
  "http.host"?: string;
  "http.scheme"?: string;
  "http.status_code"?: number;
  "http.status_text"?: string;
  "http.flavor"?: string;
  "http.user_agent"?: string;
  "http.client_ip"?: string;
  "http.server_name"?: string;
  "http.request_content_length"?: number;
  "http.request_content_length_uncompressed"?: number;
  "http.response_content_length"?: number;
  "http.response_content_length_uncompressed"?: number;
  "http.error_name"?: string;
  "http.error_message"?: string;
  "net.host.ip"?: string;
  "net.host.name"?: string;
  "net.host.port"?: number;
  "net.peer.ip"?: string;
  "net.peer.name"?: string;
  "net.peer.port"?: number;
  "net.transport"?: string;

  "http.request.body"?: string;
  "http.request.body.truncated"?: boolean;
  /** Share of the body the stored value represents. Only set when truncated. */
  "http.request.body.captured_percentage"?: number;
  "http.response.body"?: string;
  "http.response.body.truncated"?: boolean;
  /** Share of the body the stored value represents. Only set when truncated. */
  "http.response.body.captured_percentage"?: number;
  /**
   * `"base64"` when the response body's bytes were not UTF-8 (an archive, an image) and so are
   * stored as base64 to be replayed exactly. Absent means the body is stored as its text.
   */
  "http.response.body.encoding"?: "base64";

  "meticulous.frontend_session_id"?: string;

  [key: `http.request.header.${string}`]: string[] | undefined;
  [key: `http.response.header.${string}`]: string[] | undefined;
}

/**
 * Outbound spans recorded by the workerd (Cloudflare Workers) `fetch` shim. Mirrors
 * `CLIENT_TECHNOLOGY_WORKERD_FETCH` in backend-recorder-js, which is the producer — that
 * package deliberately has no dependency on this one, so the value is written there and
 * read here.
 */
export const WORKERD_FETCH_CLIENT_TECHNOLOGY = "workerd-fetch";

export interface SerializedBackendSpan {
  name: string;
  traceId: string;
  spanId: string;
  parentSpanId: string | undefined;
  kind: number;
  status: unknown;
  startTimeMs: number;
  endTimeMs: number;
  durationMs: number;
  attributes: HttpSpanAttributes;
  /**
   * Which client transport recorded this span, e.g. "undici", "prisma",
   * {@link WORKERD_FETCH_CLIENT_TECHNOLOGY}. Absent on SERVER spans and on legacy/native
   * `node:http` CLIENT recordings.
   */
  clientTechnology?: string;
}
