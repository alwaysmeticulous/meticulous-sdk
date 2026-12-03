import { existsSync } from "fs";
import { stat, unlink } from "fs/promises";
import type { IncomingMessage } from "http";
import { request as httpRequest } from "http";
import { request as httpsRequest } from "https";
import { join, resolve } from "path";
import type {
  AssetUploadMetadata,
  DeploymentArchiveType,
  TarDeploymentArchiveType,
  TestRun,
  TestRunTriggerDebugContext,
} from "@alwaysmeticulous/api";
import type {
  ProjectIdentifier,
  MultiPartUploadInfo,
} from "@alwaysmeticulous/client";
import {
  getApiToken,
  requestAssetUpload,
  requestGitDiffUpload,
  requestAgenticInstructionsUpload,
  createClient,
  completeAssetUpload,
  getProxyAgent,
  putFileToSignedUrl,
  requestMultipartAssetUpload,
  UploadError,
  retryTransientUploadErrors,
} from "@alwaysmeticulous/client";
import { triggerRunOnDeployment } from "@alwaysmeticulous/client/dist/api/project-deployments.api";
import { executeWithRetry, initLogger } from "@alwaysmeticulous/common";
import * as Sentry from "@sentry/node";
import {
  DEPLOYMENT_IN_PROGRESS_RETRY,
  WAIT_ON_THE_SLOW_SCHEDULE,
} from "./deployment-in-progress";
import { withCompletedUpload } from "./completed-upload";
import { pollWhileBaseNotFound } from "./poll-for-base-test-run";
import { MultipartCompressingUploader } from "./upload-utils/multipart-compressing-uploader";
import {
  getPreferredUploadArchiveType,
  isRejectedArchiveTypeError,
} from "./upload-utils/upload-archive-type";

export interface UploadAssetsOptions extends ProjectIdentifier {
  apiToken: string | null | undefined;
  commitSha: string;
  baseSha?: string | undefined;
  gitDiffOutput?: string | undefined;
  waitForBase?: boolean;
  rewrites?: AssetUploadMetadata["rewrites"];
  createDeployment?: boolean;
  debugContext?: TestRunTriggerDebugContext;
}

export interface UploadAssetsResult {
  uploadId: string;
  archiveType: DeploymentArchiveType;
  testRun?: TestRun | null;
  message?: string;
  commentsDisabledForAuthor?: boolean;
  /**
   * Set when no test run was created because GitHub's primary rate limit was
   * hit while triggering, and the server scheduled a delayed retry that will
   * create the run once the limit resets.
   */
  githubRateLimitRetryScheduled?: boolean;
  /** Set alongside `githubRateLimitRetryScheduled` when the retry is for a GitHub 5xx. */
  githubServerErrorRetryScheduled?: boolean;
}

/**
 * Uploads assets from a directory and returns the upload ID and client for further operations
 */
export const uploadAssets = async (
  opts: UploadAssetsOptions & {
    appDirectory: string;
    warnIfNoIndexHtml?: boolean;
  },
): Promise<UploadAssetsResult> => {
  const logger = initLogger();
  const { appDirectory, warnIfNoIndexHtml, apiToken: apiToken_ } = opts;

  const resolvedAppDirectory = resolve(appDirectory);
  if (!existsSync(resolvedAppDirectory)) {
    throw new Error(`Directory does not exist: ${resolvedAppDirectory}`);
  }

  if (warnIfNoIndexHtml) {
    const indexHtmlPath = join(resolvedAppDirectory, "index.html");
    if (!existsSync(indexHtmlPath)) {
      logger.warn(
        `Warning: No index.html found in the app directory (${resolvedAppDirectory}). ` +
          `This may indicate that your build output is not properly configured for static hosting, unless you expect that the root url is invalid. ` +
          `If you're using Next.js or another framework that requires server-side rendering, ` +
          `you should upload a Docker container instead (the \`ci upload-container\` command).`,
      );
    }
  }

  const apiToken = getApiToken(apiToken_);
  const client = createClient({ apiToken });

  return uploadAssetsStreaming({
    ...opts,
    client,
    folderPath: resolvedAppDirectory,
  });
};

/**
 * Uploads an already-built tar (e.g. read directly out of a Docker image) as
 * a deployment's assets. Same end-to-end flow as {@link uploadAssets}
 * (upload bytes, optionally attach a git diff, complete + wait for base) but
 * for a tar stream instead of a directory on disk.
 */
export const uploadAssetsFromTarStream = async (
  opts: UploadAssetsOptions & { tarStream: NodeJS.ReadableStream },
): Promise<UploadAssetsResult> => {
  const { tarStream, apiToken: apiToken_ } = opts;

  const apiToken = getApiToken(apiToken_);
  const client = createClient({ apiToken });

  const {
    commitSha,
    baseSha,
    gitDiffOutput,
    waitForBase = false,
    rewrites = [],
    createDeployment = true,
    projectId,
    debugContext,
  } = opts;

  const canDeduplicate =
    createDeployment && Boolean(commitSha) && !baseSha && !gitDiffOutput;
  const uploadBytesResult = await uploadAssetBytesFromTarSource({
    client,
    tarStream,
    ...(projectId ? { projectId } : {}),
    ...(canDeduplicate ? { commitSha, deduplicateCommitUpload: true } : {}),
  });
  if ("alreadyUploaded" in uploadBytesResult) {
    return {
      uploadId: uploadBytesResult.uploadId,
      archiveType: uploadBytesResult.archiveType,
      testRun: uploadBytesResult.testRun,
      ...(uploadBytesResult.message
        ? { message: uploadBytesResult.message }
        : {}),
    };
  }
  const { uploadId, multipartUploadInfo, archiveType } = uploadBytesResult;

  if (gitDiffOutput) {
    await uploadGitDiffToS3({
      client,
      uploadId,
      gitDiffOutput,
      ...(projectId ? { projectId } : {}),
    });
  }

  const {
    effectiveUploadId,
    testRun,
    message,
    commentsDisabledForAuthor,
    githubRateLimitRetryScheduled,
    githubServerErrorRetryScheduled,
  } = await completeUploadAndWaitForBase({
    client,
    uploadId,
    commitSha,
    baseSha,
    hasGitDiff: !!gitDiffOutput,
    waitForBase,
    rewrites,
    createDeployment,
    archiveType,
    multipartUploadInfo,
    ...(projectId ? { projectId } : {}),
    ...(debugContext ? { debugContext } : {}),
  });

  return {
    uploadId: effectiveUploadId,
    archiveType,
    testRun,
    ...(message ? { message } : {}),
    ...(commentsDisabledForAuthor ? { commentsDisabledForAuthor: true } : {}),
    ...(githubRateLimitRetryScheduled
      ? { githubRateLimitRetryScheduled: true }
      : {}),
    ...(githubServerErrorRetryScheduled
      ? { githubServerErrorRetryScheduled: true }
      : {}),
  };
};

const completeUploadAndWaitForBase = async ({
  client,
  uploadId,
  commitSha,
  baseSha,
  hasGitDiff,
  waitForBase,
  rewrites,
  createDeployment,
  archiveType,
  multipartUploadInfo,
  projectId,
  debugContext,
}: ProjectIdentifier & {
  client: ReturnType<typeof createClient>;
  uploadId: string;
  commitSha: string;
  baseSha?: string | undefined;
  hasGitDiff?: boolean | undefined;
  waitForBase: boolean;
  rewrites: AssetUploadMetadata["rewrites"];
  createDeployment: boolean;
  archiveType: DeploymentArchiveType;
  multipartUploadInfo?: MultiPartUploadInfo;
  debugContext?: TestRunTriggerDebugContext;
}): Promise<{
  effectiveUploadId: string;
  testRun: TestRun | null;
  message?: string;
  commentsDisabledForAuthor?: boolean;
  githubRateLimitRetryScheduled?: boolean;
  /** Set alongside `githubRateLimitRetryScheduled` when the retry is for a GitHub 5xx. */
  githubServerErrorRetryScheduled?: boolean;
}> => {
  const logger = initLogger();

  const completeAssetUploadArgs = {
    client,
    uploadId,
    commitSha,
    ...(baseSha ? { baseSha } : {}),
    ...(hasGitDiff ? { hasGitDiff } : {}),
    mustHaveBase: waitForBase,
    rewrites,
    createDeployment,
    archiveType,
    ...(multipartUploadInfo ? { multipartUploadInfo } : {}),
    ...(projectId ? { projectId } : {}),
  };

  const triggerRun = async () => {
    // The trigger can outlast the edge timeout; keep coming back on the slow
    // schedule instead of failing a run the backend is still creating.
    // `debugContext` only on the first call — it's the same on every poll.
    const initialResult = await executeWithRetry(
      () =>
        completeAssetUpload({
          ...completeAssetUploadArgs,
          ...WAIT_ON_THE_SLOW_SCHEDULE,
          ...(debugContext ? { debugContext } : {}),
        }),
      { ...DEPLOYMENT_IN_PROGRESS_RETRY, logger },
    );
    const pollResult = await pollWhileBaseNotFound({
      initialResult: {
        testRun: initialResult?.testRun ?? null,
        baseNotFound: initialResult?.baseNotFound,
        extraBasePollTimeoutMs: initialResult?.extraBasePollTimeoutMs,
        message: initialResult?.message,
        commentsDisabledForAuthor: initialResult?.commentsDisabledForAuthor,
        githubRateLimitRetryScheduled:
          initialResult?.githubRateLimitRetryScheduled,
        githubServerErrorRetryScheduled:
          initialResult?.githubServerErrorRetryScheduled,
      },
      retryFn: () =>
        triggerRunOnDeployment({
          ...completeAssetUploadArgs,
          ...WAIT_ON_THE_SLOW_SCHEDULE,
        }),
      fallbackFn: () =>
        triggerRunOnDeployment({
          ...completeAssetUploadArgs,
          ...WAIT_ON_THE_SLOW_SCHEDULE,
          mustHaveBase: false,
        }),
    });
    return {
      ...pollResult,
      effectiveUploadId: initialResult?.reusedSourceDeploymentId ?? uploadId,
    };
  };

  let triggered: Awaited<ReturnType<typeof triggerRun>>;
  try {
    triggered = await triggerRun();
  } catch (error) {
    throw withCompletedUpload(error, { sourceDeploymentId: uploadId });
  }
  const {
    testRun,
    baseNotFound,
    message,
    commentsDisabledForAuthor,
    githubRateLimitRetryScheduled,
    effectiveUploadId,
    githubServerErrorRetryScheduled,
  } = triggered;

  Sentry.captureMessage("Deployment assets marked as uploaded", {
    level: "debug",
    extra: {
      uploadId: effectiveUploadId,
      commitSha: commitSha,
      testRunId: testRun?.id,
      baseNotFound: baseNotFound,
    },
  });
  logger.info(`Deployment assets ${effectiveUploadId} marked as uploaded`);

  return {
    effectiveUploadId,
    testRun: testRun ?? null,
    ...(message ? { message } : {}),
    ...(commentsDisabledForAuthor ? { commentsDisabledForAuthor: true } : {}),
    ...(githubRateLimitRetryScheduled
      ? { githubRateLimitRetryScheduled: true }
      : {}),
    ...(githubServerErrorRetryScheduled
      ? { githubServerErrorRetryScheduled: true }
      : {}),
  };
};

/**
 * Streams a directory's assets to the Meticulous bundle store and returns the
 * `uploadId` + multipart info. This is the "upload the bytes" half of an asset
 * build — it does NOT register a deployment or trigger a run. Shared by the
 * deprecated fused path and the build/trigger split (`uploadBuild`).
 */
type UploadAssetBytesFromTarSourceResult =
  | UploadedAssetBytes
  | {
      alreadyUploaded: true;
      uploadId: string;
      /** The format this client asked for; the reused upload may differ. */
      archiveType: TarDeploymentArchiveType;
      testRun: TestRun;
      message?: string;
    };

export interface UploadedAssetBytes {
  uploadId: string;
  multipartUploadInfo: MultiPartUploadInfo;
  archiveType: TarDeploymentArchiveType;
}

export const uploadAssetBytesFromDirectory = async ({
  client,
  folderPath,
  projectId,
}: ProjectIdentifier & {
  client: ReturnType<typeof createClient>;
  folderPath: string;
}): Promise<UploadedAssetBytes> => {
  const result = await uploadAssetBytesFromTarSource({
    client,
    folderPath,
    projectId,
  });
  if ("alreadyUploaded" in result) {
    throw new Error(
      "Unexpected alreadyUploaded response when deduplicateCommitUpload was not requested",
    );
  }
  return result;
};

/**
 * Streams an already-built tar (e.g. read directly out of a Docker image) to
 * the Meticulous bundle store and returns the `uploadId` + multipart info.
 * Same wire format as {@link uploadAssetBytesFromDirectory}, but skips ever
 * tarring anything from disk ourselves — the caller supplies the tar bytes.
 */
export const uploadAssetBytesFromTarStream = async ({
  client,
  tarStream,
  projectId,
}: ProjectIdentifier & {
  client: ReturnType<typeof createClient>;
  tarStream: NodeJS.ReadableStream;
}): Promise<UploadedAssetBytes> => {
  const result = await uploadAssetBytesFromTarSource({
    client,
    tarStream,
    projectId,
  });
  if ("alreadyUploaded" in result) {
    throw new Error(
      "Unexpected alreadyUploaded response when deduplicateCommitUpload was not requested",
    );
  }
  return result;
};

const uploadAssetBytesFromTarSource = async ({
  client,
  folderPath,
  tarStream,
  projectId,
  commitSha,
  deduplicateCommitUpload,
}: ProjectIdentifier & {
  client: ReturnType<typeof createClient>;
  folderPath?: string | undefined;
  tarStream?: NodeJS.ReadableStream | undefined;
  commitSha?: string | undefined;
  deduplicateCommitUpload?: boolean | undefined;
}): Promise<UploadAssetBytesFromTarSourceResult> => {
  const logger = initLogger();

  const requestUpload = (archiveType: TarDeploymentArchiveType) =>
    requestMultipartAssetUpload({
      client,
      archiveType,
      ...(projectId ? { projectId } : {}),
      ...(commitSha ? { commitSha } : {}),
      ...(deduplicateCommitUpload ? { deduplicateCommitUpload: true } : {}),
    });
  let archiveType = getPreferredUploadArchiveType();
  let multipartResponse: Awaited<ReturnType<typeof requestUpload>>;
  try {
    multipartResponse = await requestUpload(archiveType);
  } catch (error) {
    if (archiveType !== "tar.zst" || !isRejectedArchiveTypeError(error)) {
      throw error;
    }
    logger.info(
      "The Meticulous backend rejected the zstd upload request (HTTP 400), as older backends do; uploading a deflate archive instead",
    );
    archiveType = "tar.d";
    multipartResponse = await requestUpload(archiveType);
  }

  if (multipartResponse.alreadyUploaded && multipartResponse.testRun) {
    logger.info(
      multipartResponse.message ??
        `Reusing recent deployment ${multipartResponse.uploadId} for commit ${commitSha ?? "unknown"}`,
    );
    return {
      alreadyUploaded: true,
      uploadId: multipartResponse.uploadId,
      archiveType,
      testRun: multipartResponse.testRun,
      ...(multipartResponse.message
        ? { message: multipartResponse.message }
        : {}),
    };
  }

  const { uploadId, awsUploadId, uploadPartUrls, uploadChunkSize } =
    multipartResponse;

  logger.info(`Starting streaming upload for deployment ${uploadId}`);

  const uploader = new MultipartCompressingUploader({
    ...(folderPath ? { folderPath } : {}),
    ...(tarStream ? { tarStream } : {}),
    archiveType,
    uploadPartUrls,
    uploadChunkSize,
    awsUploadId,
    uploadId,
    client,
    uploadBufferToSignedUrl,
    ...(projectId ? { projectId } : {}),
  });
  const multipartUploadInfo = await uploader.execute();

  logger.info(
    `Deployment assets ${uploadId} uploaded successfully (${archiveType})`,
  );

  return { uploadId, multipartUploadInfo, archiveType };
};

const uploadAssetsStreaming = async ({
  client,
  folderPath,
  commitSha,
  baseSha,
  gitDiffOutput,
  waitForBase = false,
  rewrites = [],
  createDeployment = true,
  projectId,
  debugContext,
}: UploadAssetsOptions & {
  client: ReturnType<typeof createClient>;
  folderPath: string;
}): Promise<UploadAssetsResult> => {
  const canDeduplicate =
    createDeployment && Boolean(commitSha) && !baseSha && !gitDiffOutput;
  const uploadBytesResult = await uploadAssetBytesFromTarSource({
    client,
    folderPath,
    ...(projectId ? { projectId } : {}),
    ...(canDeduplicate ? { commitSha, deduplicateCommitUpload: true } : {}),
  });
  if ("alreadyUploaded" in uploadBytesResult) {
    return {
      uploadId: uploadBytesResult.uploadId,
      archiveType: uploadBytesResult.archiveType,
      testRun: uploadBytesResult.testRun,
      ...(uploadBytesResult.message
        ? { message: uploadBytesResult.message }
        : {}),
    };
  }
  const { uploadId, multipartUploadInfo, archiveType } = uploadBytesResult;

  if (gitDiffOutput) {
    await uploadGitDiffToS3({
      client,
      uploadId,
      gitDiffOutput,
      ...(projectId ? { projectId } : {}),
    });
  }

  const {
    effectiveUploadId,
    testRun,
    message,
    commentsDisabledForAuthor,
    githubRateLimitRetryScheduled,
    githubServerErrorRetryScheduled,
  } = await completeUploadAndWaitForBase({
    client,
    uploadId,
    commitSha,
    baseSha,
    hasGitDiff: !!gitDiffOutput,
    waitForBase,
    rewrites,
    createDeployment,
    archiveType,
    multipartUploadInfo,
    ...(projectId ? { projectId } : {}),
    ...(debugContext ? { debugContext } : {}),
  });

  return {
    uploadId: effectiveUploadId,
    archiveType,
    testRun,
    ...(message ? { message } : {}),
    ...(commentsDisabledForAuthor ? { commentsDisabledForAuthor: true } : {}),
    ...(githubRateLimitRetryScheduled
      ? { githubRateLimitRetryScheduled: true }
      : {}),
    ...(githubServerErrorRetryScheduled
      ? { githubServerErrorRetryScheduled: true }
      : {}),
  };
};

export const uploadBufferToSignedUrl = async (
  signedUrl: string,
  buffer: Buffer,
  options?: { contentType?: string },
): Promise<string> => {
  return retryTransientUploadErrors(
    () => putBufferToSignedUrl(signedUrl, buffer, options),
    { onRetry: logTransientUploadRetry },
  );
};

const logTransientUploadRetry = (attempt: number, error: unknown): void => {
  const logger = initLogger();
  const reason =
    error instanceof UploadError
      ? `HTTP ${error.statusCode}`
      : error instanceof Error
        ? error.message
        : String(error);
  logger.warn(
    `Transient upload error on attempt ${attempt} (${reason}); will retry...`,
  );
};

const putBufferToSignedUrl = async (
  signedUrl: string,
  buffer: Buffer,
  options?: { contentType?: string },
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const headers: Record<string, string | number> = {
      "Content-Length": buffer.length,
    };
    if (options?.contentType) {
      headers["Content-Type"] = options.contentType;
    }

    const requestFn = signedUrl.startsWith("https:")
      ? httpsRequest
      : httpRequest;
    const req = requestFn(
      signedUrl,
      {
        agent: getProxyAgent(),
        method: "PUT",
        headers,
      },
      (response: IncomingMessage) => {
        let responseData = "";

        response.on("data", (chunk) => {
          responseData += chunk;
        });

        response.on("end", () => {
          if (response.statusCode === 200) {
            resolve(response.headers["etag"] ?? "");
          } else {
            reject(new UploadError(response.statusCode ?? 0, responseData));
          }
        });
      },
    );

    req.on("error", (error) => {
      reject(error);
    });

    req.write(buffer);
    req.end();
  });
};

export const uploadGitDiffToS3 = async ({
  client,
  uploadId,
  gitDiffOutput,
  projectId,
}: ProjectIdentifier & {
  client: ReturnType<typeof createClient>;
  uploadId: string;
  gitDiffOutput: string;
}): Promise<void> => {
  const logger = initLogger();
  const buffer = Buffer.from(gitDiffOutput, "utf-8");

  logger.info(`Uploading git diff to S3 (${buffer.length} bytes)...`);

  const { uploadUrl } = await requestGitDiffUpload({
    client,
    uploadId,
    size: buffer.length,
    ...(projectId ? { projectId } : {}),
  });

  await uploadBufferToSignedUrl(uploadUrl, buffer, {
    contentType: "text/plain",
  });

  logger.info("Git diff uploaded to S3 successfully");
};

export const uploadAgenticInstructionsToS3 = async ({
  client,
  instructions,
  projectId,
}: ProjectIdentifier & {
  client: ReturnType<typeof createClient>;
  instructions: string;
}): Promise<string> => {
  const logger = initLogger();
  const buffer = Buffer.from(instructions, "utf-8");

  logger.info(`Uploading agent instructions to S3 (${buffer.length} bytes)...`);

  const { uploadUrl, instructionsId } = await requestAgenticInstructionsUpload({
    client,
    size: buffer.length,
    ...(projectId ? { projectId } : {}),
  });

  await uploadBufferToSignedUrl(uploadUrl, buffer, {
    contentType: "text/markdown",
  });

  logger.info("Agent instructions uploaded to S3 successfully");
  return instructionsId;
};

/**
 * Uploads a zip of assets to the Meticulous bundle store and returns the
 * `uploadId`. The "upload the bytes" half of a zip asset build — does NOT
 * register a deployment or trigger a run.
 */
export const uploadAssetBytesFromZip = async ({
  client,
  zipPath,
  projectId,
}: ProjectIdentifier & {
  client: ReturnType<typeof createClient>;
  zipPath: string;
}): Promise<{ uploadId: string }> => {
  const result = await uploadAssetBytesFromZipWithDeduplication({
    client,
    zipPath,
    projectId,
  });
  if ("alreadyUploaded" in result) {
    throw new Error(
      "Unexpected alreadyUploaded response when deduplicateCommitUpload was not requested",
    );
  }
  return result;
};

const uploadAssetBytesFromZipWithDeduplication = async ({
  client,
  zipPath,
  projectId,
  commitSha,
  deduplicateCommitUpload,
}: ProjectIdentifier & {
  client: ReturnType<typeof createClient>;
  zipPath: string;
  commitSha?: string | undefined;
  deduplicateCommitUpload?: boolean | undefined;
}): Promise<
  | { uploadId: string }
  | {
      alreadyUploaded: true;
      uploadId: string;
      testRun: TestRun;
      message?: string;
    }
> => {
  const logger = initLogger();
  const fileStats = await stat(zipPath);
  const fileSize = fileStats.size;
  const uploadResponse = await requestAssetUpload({
    client,
    size: fileSize,
    ...(projectId ? { projectId } : {}),
    ...(commitSha ? { commitSha } : {}),
    ...(deduplicateCommitUpload ? { deduplicateCommitUpload: true } : {}),
  });
  if (uploadResponse.alreadyUploaded && uploadResponse.testRun) {
    logger.info(
      uploadResponse.message ??
        `Reusing recent deployment ${uploadResponse.uploadId} for commit ${commitSha ?? "unknown"}`,
    );
    return {
      alreadyUploaded: true,
      uploadId: uploadResponse.uploadId,
      testRun: uploadResponse.testRun,
      ...(uploadResponse.message ? { message: uploadResponse.message } : {}),
    };
  }
  const { uploadId, uploadUrl } = uploadResponse;
  await uploadFileToSignedUrl(zipPath, uploadUrl, fileSize);
  logger.info(`Deployment assets ${uploadId} uploaded successfully`);
  return { uploadId };
};

export const uploadAssetsFromZip = async ({
  apiToken: apiToken_,
  zipPath,
  commitSha,
  baseSha,
  gitDiffOutput,
  waitForBase = false,
  rewrites = [],
  createDeployment = true,
  deleteAfterUpload = false,
  projectId,
  debugContext,
}: UploadAssetsOptions & {
  zipPath: string;
  deleteAfterUpload?: boolean;
}): Promise<UploadAssetsResult> => {
  const logger = initLogger();

  const apiToken = getApiToken(apiToken_);
  const client = createClient({ apiToken });

  const projectIdentifier = projectId ? { projectId } : {};

  try {
    const canDeduplicate =
      createDeployment && Boolean(commitSha) && !baseSha && !gitDiffOutput;
    const uploadZipResult = await uploadAssetBytesFromZipWithDeduplication({
      client,
      zipPath,
      ...projectIdentifier,
      ...(canDeduplicate ? { commitSha, deduplicateCommitUpload: true } : {}),
    });
    if ("alreadyUploaded" in uploadZipResult) {
      return {
        uploadId: uploadZipResult.uploadId,
        archiveType: "zip",
        testRun: uploadZipResult.testRun,
        ...(uploadZipResult.message
          ? { message: uploadZipResult.message }
          : {}),
      };
    }
    const { uploadId } = uploadZipResult;

    if (gitDiffOutput) {
      await uploadGitDiffToS3({
        client,
        uploadId,
        gitDiffOutput,
        ...projectIdentifier,
      });
    }

    const {
      effectiveUploadId,
      testRun,
      message,
      commentsDisabledForAuthor,
      githubRateLimitRetryScheduled,
      githubServerErrorRetryScheduled,
    } = await completeUploadAndWaitForBase({
      client,
      uploadId,
      commitSha,
      baseSha,
      hasGitDiff: !!gitDiffOutput,
      waitForBase,
      rewrites,
      createDeployment,
      archiveType: "zip",
      ...projectIdentifier,
      ...(debugContext ? { debugContext } : {}),
    });

    return {
      uploadId: effectiveUploadId,
      archiveType: "zip",
      testRun,
      ...(message ? { message } : {}),
      ...(commentsDisabledForAuthor ? { commentsDisabledForAuthor: true } : {}),
      ...(githubRateLimitRetryScheduled
        ? { githubRateLimitRetryScheduled: true }
        : {}),
      ...(githubServerErrorRetryScheduled
        ? { githubServerErrorRetryScheduled: true }
        : {}),
    };
  } finally {
    if (deleteAfterUpload) {
      try {
        await unlink(zipPath);
      } catch (error) {
        logger.warn(`Failed to delete temporary file ${zipPath}: ${error}`);
      }
    }
  }
};

const uploadFileToSignedUrl = async (
  filePath: string,
  signedUrl: string,
  expectedFileSize: number,
): Promise<void> => {
  const logger = initLogger();
  const fileStats = await stat(filePath);
  const fileSize = fileStats.size;
  if (fileSize !== expectedFileSize) {
    throw new Error(
      `File size mismatch: expected ${expectedFileSize} bytes, got ${fileSize} bytes`,
    );
  }
  logger.info(`Uploading deployment assets (${fileSize} bytes)...`);

  await retryTransientUploadErrors(
    () =>
      putFileToSignedUrl({
        filePath,
        signedUrl,
        size: fileSize,
        contentType: "application/zip",
      }),
    { onRetry: logTransientUploadRetry },
  );
  logger.info("Successfully uploaded deployment assets");
};
