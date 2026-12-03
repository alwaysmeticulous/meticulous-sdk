import type {
  AssetUploadMetadata,
  CompanionAssetsInfo,
  DeploymentArchiveType,
  DownloadDeploymentResponse,
  SessionFilter,
  TestRun,
  TestRunTriggerDebugContext,
} from "@alwaysmeticulous/api";
import { maybeEnrichFetchError } from "../errors";
import type { MeticulousClient, RequestConfig } from "../types/client.types";
import { assertOpaqueId } from "../utils/opaque-id";

/**
 * Identifies a project for OAuth callers, whose token does not by itself
 * pin a project. The id is the one returned by `oauth/projects` and
 * persisted via `meticulous auth set-project`. Omitted when authenticating
 * with a project-scoped API token (the token already pins the project).
 */
export interface ProjectIdentifier {
  projectId?: string | undefined;
}

export interface RequestAssetUploadParams extends ProjectIdentifier {
  size: number;
  commitSha?: string | undefined;
  deduplicateCommitUpload?: boolean | undefined;
}

export interface RequestAssetUploadResponse {
  uploadId: string;
  uploadUrl: string;
  alreadyUploaded?: boolean;
  testRun?: TestRun;
  message?: string;
}

export interface RequestMultipartAssetUploadParams extends ProjectIdentifier {
  archiveType: DeploymentArchiveType;
  commitSha?: string | undefined;
  deduplicateCommitUpload?: boolean | undefined;
}

export interface RequestMultipartAssetUploadResponse {
  uploadId: string;
  awsUploadId: string;
  uploadPartUrls: string[];
  uploadChunkSize: number;
  alreadyUploaded?: boolean;
  testRun?: TestRun;
  message?: string;
}

export interface RequestUploadPartParams extends ProjectIdentifier {
  uploadId: string;
  awsUploadId: string;
  size: number;
  partNumber: number;
  archiveType: DeploymentArchiveType;
}

export interface RequestUploadPartResponse {
  uploadPartUrl: string;
}

export interface MultiPartUploadInfo {
  awsUploadId: string;
  eTags: string[];
}

export interface RequestGitDiffUploadParams extends ProjectIdentifier {
  uploadId: string;
  size: number;
}

export interface RequestGitDiffUploadResponse {
  uploadUrl: string;
}

export interface RequestDeploymentSourceMapArtifactUploadParams {
  projectDeploymentId: string;
  size: number;
  sourceMapSha256?: string | undefined;
  /** Set when uploading the deployment's single packed map object. */
  sourceMapBundle?: boolean | undefined;
}

export interface RequestDeploymentSourceMapArtifactUploadResponse {
  uploadUrl: string;
}

export interface RequestDeploymentSourceMapArtifactUploadsParams {
  projectDeploymentId: string;
  artifacts: { size: number; sourceMapSha256: string }[];
}

export interface RequestDeploymentSourceMapArtifactUploadsResponse {
  /** One presigned PUT URL per requested artifact, in request order. */
  uploadUrls: string[];
}

export interface TriggerDeploymentSourceMapIngestionParams extends ProjectIdentifier {
  deploymentUploadId: string;
}

export interface TriggerDeploymentSourceMapIngestionResponse {
  scheduled: boolean;
}

export interface GetDeploymentSourceMapMappingArtifactParams {
  projectDeploymentId: string;
  timeoutMs?: number | undefined;
  retry?: RequestConfig<unknown>["retry"];
}

export interface GetDeploymentSourceMapMappingArtifactResponse {
  manifestDownloadUrl: string;
}

export interface GetDeploymentSourceMapArtifactDownloadUrlParams {
  projectDeploymentId: string;
  sourceMapSha256: string;
  timeoutMs?: number | undefined;
  retry?: RequestConfig<unknown>["retry"];
}

export interface GetDeploymentSourceMapArtifactDownloadUrlResponse {
  downloadUrl: string;
}

export interface CompleteAssetUploadParams extends ProjectIdentifier {
  uploadId: string;
  commitSha: string;
  baseSha?: string | undefined;
  hasGitDiff?: boolean | undefined;
  rewrites: AssetUploadMetadata["rewrites"];
  mustHaveBase: boolean;
  createDeployment?: boolean;
  multipartUploadInfo?: MultiPartUploadInfo;
  debugContext?: TestRunTriggerDebugContext | undefined;
  forceUpload?: boolean | undefined;
}

export interface ChunkPathOverlap {
  path: string;
  lowerChunk: { name: string; versionId: string };
  upperChunk: { name: string; versionId: string };
}

export interface CompleteAssetUploadResponse {
  testRun?: TestRun;
  baseNotFound?: boolean;
  reusedSourceDeploymentId?: string;
  /**
   * Set when no test run was created solely because the `sessionFilter` passed
   * on the trigger excluded every session that would otherwise have run.
   */
  allSessionsExcludedBySessionFilter?: boolean;
  /**
   * Set when no test run was created because comments and checks are disabled
   * for the pull request author.
   */
  commentsDisabledForAuthor?: boolean;
  /**
   * Set when no test run was created because GitHub's primary rate limit was
   * hit, or GitHub returned a 5xx, while triggering, and the server scheduled a
   * delayed retry that will create the run later.
   */
  githubRateLimitRetryScheduled?: boolean;
  /** Set alongside `githubRateLimitRetryScheduled` when the retry is for a GitHub 5xx. */
  githubServerErrorRetryScheduled?: boolean;
  /**
   * When set alongside `baseNotFound`, the server is asking the client to
   * extend its default base-polling window by this many milliseconds.
   */
  extraBasePollTimeoutMs?: number;
  message?: string;
  overlaps?: ChunkPathOverlap[];
  overlapsTruncated?: boolean;
}

export interface CompleteContainerUploadParams extends ProjectIdentifier {
  uploadId: string;
  commitSha: string;
  baseSha?: string | undefined;
  hasGitDiff?: boolean | undefined;
  mustHaveBase: boolean;
  isUserVisible?: boolean;
  skipPreprocessing?: boolean;
  containerPort?: number | undefined;
  containerEnv?: ContainerEnvVariable[] | undefined;
  containerHealthCheckEndpoint?: string | undefined;
  companionAssetsInfo?: CompanionAssetsInfo | undefined;
  debugContext?: TestRunTriggerDebugContext | undefined;
  forceUpload?: boolean | undefined;
}

export interface CompleteContainerUploadResponse {
  testRun?: TestRun;
  message?: string;
  baseNotFound?: boolean;
  reusedSourceDeploymentId?: string;
  commentsDisabledForAuthor?: boolean;
  /**
   * Set when no test run was created because GitHub's primary rate limit was
   * hit, or GitHub returned a 5xx, while triggering, and the server scheduled a
   * delayed retry that will create the run later.
   */
  githubRateLimitRetryScheduled?: boolean;
  /** Set alongside `githubRateLimitRetryScheduled` when the retry is for a GitHub 5xx. */
  githubServerErrorRetryScheduled?: boolean;
  /**
   * When set alongside `baseNotFound`, the server is asking the client to
   * extend its default base-polling window by this many milliseconds.
   */
  extraBasePollTimeoutMs?: number;
}

export interface GetContainerDeploymentResponse {
  digest: string;
  size: number;
  pushedAt: string;
  containerPort?: number;
  containerEnv?: ContainerEnvVariable[];
  containerHealthCheckEndpoint?: string;
}

export interface ContainerEnvVariable {
  name: string;
  value: string;
}

/**
 * Builds a `RequestConfig` that puts `projectId` (if present) into the query
 * string. Every project-deployment endpoint reads `projectId` from
 * `@Query("projectId")` on the backend, not from the body.
 */
export const projectIdQuery = (
  projectId: string | undefined,
): { params: { projectId: string } } | undefined =>
  projectId ? { params: { projectId } } : undefined;

export interface TriggerCallOptions {
  retry?: RequestConfig<unknown>["retry"];
}

/**
 * Combines the optional `projectId` query, request timeout and retry policy
 * into a `RequestConfig`, or `undefined` when none of them is set.
 */
const buildRequestConfig = ({
  projectId,
  timeoutMs,
  retry,
}: {
  projectId?: string | undefined;
  timeoutMs?: number | undefined;
  retry?: RequestConfig<unknown>["retry"];
}): RequestConfig<unknown> | undefined => {
  const config = {
    ...projectIdQuery(projectId),
    ...(timeoutMs != null ? { timeout: timeoutMs } : {}),
    ...(retry === undefined ? {} : { retry }),
  };
  return Object.keys(config).length > 0 ? config : undefined;
};

/**
 * Identifies (or overrides) a project for callers of the `agent/*` namespace.
 * Unlike {@link ProjectIdentifier}, `project` is resolved flexibly
 * server-side — a bare id, an `"organization/name"` slug, or a bare name — and
 * falls back to the OAuth caller's stored default project, or an API token's
 * own project, when omitted. An API token may only name projects it has
 * access to (via cross-project access).
 */
export interface AgentProjectOverride {
  project?: string | undefined;
  /**
   * These methods used to accept `projectId`; it's now `project` (resolved
   * flexibly server-side). Typed as `never` so TypeScript callers passing the
   * old field get a compile error rather than silently falling back to the
   * default project; JS callers are caught at runtime by `rejectLegacyProjectId`.
   */
  projectId?: never;
}

/**
 * Fails loudly if a caller passes the removed `projectId` field. Silently
 * ignoring it would fall back to the stored default project — potentially the
 * wrong project — which is exactly the surprise we want to avoid.
 */
const rejectLegacyProjectId = (body: object): void => {
  if ("projectId" in body) {
    throw new Error(
      "`projectId` is not supported by the agent SDK methods — pass `project` " +
        "instead (a project id, `organization/name` slug, or unique project " +
        "name), or omit it to use your default project.",
    );
  }
};

// Exact-match lookup keys server-side; rejected client-side when malformed so
// a leaked error message or file path fails here, not as a server "not found".
const REQUEST_IDENTIFIER_FIELDS = [
  "deploymentId",
  "commitSha",
  "baseSha",
  "baseTestRunId",
] as const;

const assertRequestIdentifiersAreOpaque = (body: object): void => {
  for (const field of REQUEST_IDENTIFIER_FIELDS) {
    const value = (body as Record<string, unknown>)[field];
    if (typeof value === "string") {
      assertOpaqueId(field, value);
    }
  }
};

/**
 * Builds a `RequestConfig` that puts `project` (if present) into the query
 * string. Every `agent/*` endpoint reads it from `@Query("project")` on the
 * backend, not from the body.
 */
const projectQuery = (
  project: string | undefined,
): { params: { project: string } } | undefined =>
  project ? { params: { project } } : undefined;

export const requestAssetUpload = async ({
  client,
  projectId,
  ...body
}: RequestAssetUploadParams & {
  client: MeticulousClient;
}): Promise<RequestAssetUploadResponse> => {
  const { data } = await client.post<RequestAssetUploadResponse>(
    "project-deployments/request-asset-upload",
    body,
    projectIdQuery(projectId),
  );
  return data;
};

export const requestMultipartAssetUpload = async ({
  client,
  projectId,
  ...body
}: RequestMultipartAssetUploadParams & {
  client: MeticulousClient;
}): Promise<RequestMultipartAssetUploadResponse> => {
  const { data } = await client.post<RequestMultipartAssetUploadResponse>(
    "project-deployments/request-multipart-asset-upload",
    body,
    projectIdQuery(projectId),
  );
  return data;
};

export const requestUploadPart = async ({
  client,
  projectId,
  ...body
}: RequestUploadPartParams & {
  client: MeticulousClient;
}): Promise<RequestUploadPartResponse> => {
  const { data } = await client.post<RequestUploadPartResponse>(
    "project-deployments/request-upload-part",
    body,
    projectIdQuery(projectId),
  );
  return data;
};

export const requestGitDiffUpload = async ({
  client,
  projectId,
  ...body
}: RequestGitDiffUploadParams & {
  client: MeticulousClient;
}): Promise<RequestGitDiffUploadResponse> => {
  const { data } = await client.post<RequestGitDiffUploadResponse>(
    "project-deployments/request-git-diff-upload",
    body,
    projectIdQuery(projectId),
  );
  return data;
};

/**
 * Requests a presigned URL for one deployment source-map artifact. The backend
 * derives the object key from the authenticated deployment, so the worker only
 * supplies the object's size and (for maps) its content hash.
 */
export const requestDeploymentSourceMapArtifactUpload = async ({
  client,
  projectDeploymentId,
  ...body
}: RequestDeploymentSourceMapArtifactUploadParams & {
  client: MeticulousClient;
}): Promise<RequestDeploymentSourceMapArtifactUploadResponse> => {
  const { data } =
    await client.post<RequestDeploymentSourceMapArtifactUploadResponse>(
      `project-deployments/${projectDeploymentId}/source-map-mapping-artifact-upload-url`,
      body,
    );
  return data;
};

/**
 * Batched {@link requestDeploymentSourceMapArtifactUpload} for source maps:
 * presigns up to 100 maps in one request.
 */
export const requestDeploymentSourceMapArtifactUploads = async ({
  client,
  projectDeploymentId,
  artifacts,
}: RequestDeploymentSourceMapArtifactUploadsParams & {
  client: MeticulousClient;
}): Promise<RequestDeploymentSourceMapArtifactUploadsResponse> => {
  const { data } =
    await client.post<RequestDeploymentSourceMapArtifactUploadsResponse>(
      `project-deployments/${projectDeploymentId}/source-map-mapping-artifact-upload-urls`,
      { artifacts },
    );
  return data;
};

/**
 * Returns the deployment's completed source-map mapping artifact's manifest
 * download URL, or null when ingestion has not recorded one. Best-effort
 * consumers only: ingestion runs asynchronously after deployment creation.
 */
export const getDeploymentSourceMapMappingArtifact = async ({
  client,
  projectDeploymentId,
  timeoutMs,
  retry,
}: GetDeploymentSourceMapMappingArtifactParams & {
  client: MeticulousClient;
}): Promise<GetDeploymentSourceMapMappingArtifactResponse | null> => {
  const { data } =
    await client.get<GetDeploymentSourceMapMappingArtifactResponse | null>(
      `project-deployments/${encodeURIComponent(projectDeploymentId)}/source-map-mapping-artifact`,
      buildRequestConfig({ timeoutMs, retry }),
    );
  return emptyBodyAsNull(data);
};

/**
 * Returns a presigned download URL for one ingested raw source map, keyed by
 * its sha256, or null when the deployment has no recorded artifact.
 */
export const getDeploymentSourceMapArtifactDownloadUrl = async ({
  client,
  projectDeploymentId,
  sourceMapSha256,
  timeoutMs,
  retry,
}: GetDeploymentSourceMapArtifactDownloadUrlParams & {
  client: MeticulousClient;
}): Promise<GetDeploymentSourceMapArtifactDownloadUrlResponse | null> => {
  const { data } =
    await client.get<GetDeploymentSourceMapArtifactDownloadUrlResponse | null>(
      `project-deployments/${encodeURIComponent(projectDeploymentId)}/source-map-mapping-artifact/maps/${encodeURIComponent(sourceMapSha256)}`,
      buildRequestConfig({ timeoutMs, retry }),
    );
  return emptyBodyAsNull(data);
};

/** The backend serves a `null` return as an empty body, which axios hands back as `""`. */
const emptyBodyAsNull = <T extends object>(data: T | "" | null): T | null =>
  data === "" ? null : data;

/** Explicitly starts source-map ingestion for an uploaded deployment. */
export const triggerDeploymentSourceMapIngestion = async ({
  client,
  deploymentUploadId,
  projectId,
}: TriggerDeploymentSourceMapIngestionParams & {
  client: MeticulousClient;
}): Promise<TriggerDeploymentSourceMapIngestionResponse> => {
  const { data } =
    await client.post<TriggerDeploymentSourceMapIngestionResponse>(
      `project-deployments/${deploymentUploadId}/ingest-source-maps`,
      {},
      projectIdQuery(projectId),
    );
  return data;
};

export const triggerRunOnDeployment = async ({
  client,
  projectId,
  retry,
  ...body
}: CompleteAssetUploadParams &
  TriggerCallOptions & {
    client: MeticulousClient;
  }): Promise<CompleteAssetUploadResponse> => {
  const { data } = await client.post<CompleteAssetUploadResponse>(
    "project-deployments/trigger-run",
    body,
    buildRequestConfig({ projectId, retry }),
  );
  return data;
};

export const completeAssetUpload = async ({
  client,
  projectId,
  retry,
  ...body
}: CompleteAssetUploadParams &
  TriggerCallOptions & {
    client: MeticulousClient;
  }): Promise<CompleteAssetUploadResponse> => {
  const { data } = await client.post<CompleteAssetUploadResponse>(
    "project-deployments/complete-asset-upload-and-maybe-trigger-run",
    body,
    buildRequestConfig({ projectId, retry }),
  );
  return data;
};

export const completeContainerUpload = async ({
  client,
  projectId,
  retry,
  ...body
}: CompleteContainerUploadParams &
  TriggerCallOptions & {
    client: MeticulousClient;
  }): Promise<CompleteContainerUploadResponse> => {
  try {
    const { data } = await client.post<CompleteContainerUploadResponse>(
      "project-deployments/complete-container-upload",
      body,
      buildRequestConfig({ projectId, retry }),
    );
    return data;
  } catch (error) {
    throw maybeEnrichFetchError(error);
  }
};

export type AssetChunkUploadPreviousStatus =
  | "pending_upload"
  | "uploaded"
  | "deleted"
  | "failed_uploading";

export interface RequestAssetChunkUploadParams extends ProjectIdentifier {
  chunkName: string;
  chunkVersionId: string;
  tarballSize: number;
  commitSha?: string | undefined;
  force?: boolean;
}

export type RequestAssetChunkUploadResponse =
  | { alreadyUploaded: true }
  | {
      alreadyUploaded: false;
      tarballUploadUrl: string;
      filesIndexUploadUrl: string;
      previousStatus: AssetChunkUploadPreviousStatus | null;
    };

export interface CompleteAssetChunkUploadParams extends ProjectIdentifier {
  chunkName: string;
  chunkVersionId: string;
  commitSha?: string | undefined;
}

export interface CompleteAssetChunkUploadResponse {
  message: string;
}

export interface ProjectAssetChunkReference {
  name: string;
  versionId: string;
}

export type ProjectAssetChunkVersionLookup = "latest-in-history";

/**
 * A chunk reference as *requested* on the trigger path: either an already
 * concrete {@link ProjectAssetChunkReference}, or a `versionLookup` the server
 * resolves to a concrete version before storing.
 */
export type RequestedProjectAssetChunkReference =
  | ProjectAssetChunkReference
  | {
      name: string;
      versionLookup: ProjectAssetChunkVersionLookup;
    };

export interface CreateRunWithUploadedAssetChunksParams extends ProjectIdentifier {
  commitSha: string;
  isUserVisible?: boolean;
  createDeployment?: boolean;
  assetReferencesManifest: RequestedProjectAssetChunkReference[];
  rewrites?: AssetUploadMetadata["rewrites"];
}

export interface CreateRunWithUploadedAssetChunksResponse {
  /**
   * The server-generated deployment id. Absent when `createDeployment` is false
   * (dry-run that only computes chunk path overlaps and creates nothing). Used
   * to key the git-diff S3 upload and passed back to
   * `triggerRunWithUploadedAssetChunks`.
   */
  sourceDeploymentId?: string;
  overlaps?: ChunkPathOverlap[];
  overlapsTruncated?: boolean;
}

export interface TriggerRunWithUploadedAssetChunksParams extends ProjectIdentifier {
  sourceDeploymentId: string;
  commitSha: string;
  baseSha?: string | undefined;
  hasGitDiff?: boolean | undefined;
  mustHaveBase: boolean;
  isUserVisible?: boolean;
  skipPreprocessing?: boolean;
  /**
   * When set, the run only replays the sessions matching the filter (applied
   * to both the head run and any base run created to compare against).
   */
  sessionFilter?: SessionFilter | undefined;
}

export const createRunWithUploadedAssetChunks = async ({
  client,
  projectId,
  ...body
}: CreateRunWithUploadedAssetChunksParams & {
  client: MeticulousClient;
}): Promise<CreateRunWithUploadedAssetChunksResponse> => {
  const { data } = await client.post<CreateRunWithUploadedAssetChunksResponse>(
    "project-deployments/create-run-with-uploaded-asset-chunks",
    body,
    projectIdQuery(projectId),
  );
  return data;
};

export const triggerRunWithUploadedAssetChunks = async ({
  client,
  projectId,
  retry,
  ...body
}: TriggerRunWithUploadedAssetChunksParams &
  TriggerCallOptions & {
    client: MeticulousClient;
  }): Promise<CompleteAssetUploadResponse> => {
  const { data } = await client.post<CompleteAssetUploadResponse>(
    "project-deployments/trigger-run-with-uploaded-asset-chunks",
    body,
    buildRequestConfig({ projectId, retry }),
  );
  return data;
};

export const requestAssetChunkUpload = async ({
  client,
  projectId,
  ...body
}: RequestAssetChunkUploadParams & {
  client: MeticulousClient;
}): Promise<RequestAssetChunkUploadResponse> => {
  const { data } = await client.post<RequestAssetChunkUploadResponse>(
    "project-deployments/request-asset-chunk-upload",
    body,
    projectIdQuery(projectId),
  );
  return data;
};

export const completeAssetChunkUpload = async ({
  client,
  projectId,
  ...body
}: CompleteAssetChunkUploadParams & {
  client: MeticulousClient;
}): Promise<CompleteAssetChunkUploadResponse> => {
  const { data } = await client.post<CompleteAssetChunkUploadResponse>(
    "project-deployments/complete-asset-chunk-upload",
    body,
    projectIdQuery(projectId),
  );
  return data;
};

export const downloadProjectDeployment = async ({
  client,
  deploymentUploadId,
  includeChunkFilesIndex,
  allowRepackedChunks,
}: {
  client: MeticulousClient;
  deploymentUploadId: string;
  /**
   * For a chunked deployment, also return each chunk's `files.json` URL in
   * `assetChunkFilesIndexUrls`.
   */
  includeChunkFilesIndex?: boolean;
  /**
   * The caller handles a `chunked` response, so a single-archive upload the
   * server has split into chunks may be returned as those chunks.
   */
  allowRepackedChunks?: boolean;
}): Promise<DownloadDeploymentResponse> => {
  const params = {
    ...(includeChunkFilesIndex ? { includeChunkFilesIndex: true } : {}),
    ...(allowRepackedChunks ? { allowRepackedChunks: true } : {}),
  };
  const { data } = await client.get<DownloadDeploymentResponse>(
    `project-deployments/${deploymentUploadId}`,
    Object.keys(params).length > 0 ? { params } : undefined,
  );
  return data;
};

export const getContainerDeployment = async ({
  client,
  deploymentUploadId,
}: {
  client: MeticulousClient;
  deploymentUploadId: string;
}): Promise<GetContainerDeploymentResponse> => {
  const { data } = await client.get<GetContainerDeploymentResponse>(
    `project-deployments/container/${deploymentUploadId}`,
  );
  return data;
};

// ===========================================================================
// Agent namespace: split "upload a build" from "trigger a test run".
// `uploadBuild` registers an ephemeral deployment without triggering; the
// returned `deploymentId` is then passed to `triggerTestRun`. Local uploads
// are deliberately excluded from later commitSha-based discovery.
// ===========================================================================

export type ProjectDeploymentSource = "assetUpload" | "containerUpload";

export interface AgentUploadBuildResponse {
  deploymentId: string;
}

export interface AgentUploadAssetBuildParams extends AgentProjectOverride {
  uploadId: string;
  commitSha: string;
  rewrites: AssetUploadMetadata["rewrites"];
  multipartUploadInfo?: MultiPartUploadInfo;
  archiveType: DeploymentArchiveType;
}

export const agentUploadAssetBuild = async ({
  client,
  project,
  ...body
}: AgentUploadAssetBuildParams & {
  client: MeticulousClient;
}): Promise<AgentUploadBuildResponse> => {
  rejectLegacyProjectId(body);
  const { data } = await client.post<AgentUploadBuildResponse>(
    "agent/upload-build/asset",
    body,
    projectQuery(project),
  );
  return data;
};

export interface AgentUploadContainerBuildParams extends AgentProjectOverride {
  uploadId: string;
  commitSha: string;
  containerPort?: number;
  containerEnv?: ContainerEnvVariable[];
  containerHealthCheckEndpoint?: string;
}

export const agentUploadContainerBuild = async ({
  client,
  project,
  ...body
}: AgentUploadContainerBuildParams & {
  client: MeticulousClient;
}): Promise<AgentUploadBuildResponse> => {
  rejectLegacyProjectId(body);
  const { data } = await client.post<AgentUploadBuildResponse>(
    "agent/upload-build/container",
    body,
    projectQuery(project),
  );
  return data;
};

export interface AgentUploadGitDiffBuildParams extends AgentProjectOverride {
  /**
   * The deployment to attach the diff to, as returned by `uploadBuild`.
   * Exactly one of `deploymentId` or `commitSha` must be provided.
   */
  deploymentId?: string;
  /**
   * Alternative to `deploymentId`: resolves to the most recent non-ephemeral
   * deployment already uploaded for this commit in the project.
   */
  commitSha?: string;
  /**
   * The base the diff is against. Namespaces the diff's S3 object so re-triggers
   * of the same deployment against different bases don't clobber each other.
   * Must match the `baseSha` later passed to `agentTriggerTestRun`.
   */
  baseSha: string;
  size: number;
}

export interface AgentUploadGitDiffBuildResponse extends RequestGitDiffUploadResponse {
  /**
   * The deployment the diff was attached to — the resolved id when the
   * request identified the deployment via `commitSha`. Callers should pin the
   * subsequent `agentTriggerTestRun` call to this id rather than re-passing
   * `commitSha`, so both requests target the same deployment row.
   */
  deploymentId: string;
}

export const agentUploadGitDiffBuild = async ({
  client,
  project,
  ...body
}: AgentUploadGitDiffBuildParams & {
  client: MeticulousClient;
}): Promise<AgentUploadGitDiffBuildResponse> => {
  rejectLegacyProjectId(body);
  assertRequestIdentifiersAreOpaque(body);
  const { data } = await client.post<AgentUploadGitDiffBuildResponse>(
    "agent/upload-build/git-diff",
    body,
    projectQuery(project),
  );
  return data;
};

export interface AgentTriggerTestRunParams extends AgentProjectOverride {
  /**
   * The deployment to run, as returned by `uploadBuild`. Exactly one of
   * `deploymentId` or `commitSha` must be provided.
   */
  deploymentId?: string;
  /**
   * Alternative to `deploymentId`: resolves to the most recent non-ephemeral
   * deployment already uploaded for this commit in the project. Alongside
   * `deploymentId`, the backend instead checks it is that deployment's commit.
   */
  commitSha?: string;
  /**
   * The base commit to compare against. Required unless `baseTestRunId` is
   * set, or the project has no connected repository: there, omitting both
   * triggers a baseline run that later runs on its commit compare against.
   */
  baseSha?: string;
  /**
   * The test run to compare against, instead of looking one up by `baseSha`
   * (which, if also set, must be its commit).
   */
  baseTestRunId?: string;
  /**
   * Optional explicit set of sessions to replay. When provided, the run replays
   * exactly these sessions (for both head and base) instead of the project's
   * auto-selected golden set.
   */
  sessionIds?: string[];
  /**
   * Caps each session replay at this many seconds; sessions longer than the
   * cap are trimmed. Only applied when `sessionIds` is also set — the backend
   * rejects it otherwise. Intended for newly custom-recorded sessions: the cap
   * is applied to both the head run and any fresh base run created to compare
   * against, but a pre-existing base run reused for the comparison keeps
   * whatever cap it originally ran under. Defaults to 300 seconds (5 minutes)
   * when omitted; pass `null` for unlimited. Wins over any project-configured
   * cap.
   */
  maxDurationSeconds?: number | null;
}

export interface AgentTriggerTestRunResponse {
  testRun?: TestRun;
  /** The head commit the run executed against (the deployment's commit). */
  commitSha?: string;
}

export const agentTriggerTestRun = async ({
  client,
  project,
  ...body
}: AgentTriggerTestRunParams & {
  client: MeticulousClient;
}): Promise<AgentTriggerTestRunResponse> => {
  rejectLegacyProjectId(body);
  assertRequestIdentifiersAreOpaque(body);
  const { data } = await client.post<AgentTriggerTestRunResponse>(
    "agent/trigger-test-run",
    body,
    projectQuery(project),
  );
  return data;
};
