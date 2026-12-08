import { rm } from "fs/promises";
import type { CompanionAssetsInfo } from "@alwaysmeticulous/api";
import { initLogger, logProgress } from "@alwaysmeticulous/common";
import {
  uploadAssets,
  uploadAssetsFromTarStream,
  uploadAssetsFromZip,
} from "../asset-upload-utils";
import { getDockerClient, getTarStreamFromImage } from "../docker-utils";
import type { CompanionAssetsOptions } from "../types";
import { extractAutoDetectedCompanionAssets } from "./auto-detect-companion-assets";

interface CompanionAssetsUploadContext {
  apiToken: string | null | undefined;
  commitSha: string;
  localImageTag: string;
  projectId?: string | undefined;
}

/** Uploads the companion assets the caller named. */
export const uploadCompanionAssets = async ({
  companionAssets,
  ...context
}: CompanionAssetsUploadContext & {
  companionAssets: CompanionAssetsOptions;
}): Promise<CompanionAssetsInfo> => {
  const { folder, zip, pathInImage, regex } = companionAssets;
  logProgress(
    `Uploading companion assets from ${folder ?? zip ?? pathInImage}`,
  );
  const opts = getUploadOptions(context);
  const result = folder
    ? await uploadAssets({
        ...opts,
        appDirectory: folder,
        warnIfNoIndexHtml: false,
      })
    : zip
      ? await uploadAssetsFromZip({ ...opts, zipPath: zip })
      : pathInImage
        ? await uploadAssetsFromTarStream({
            ...opts,
            tarStream: await getTarStreamFromImage(
              getDockerClient(),
              context.localImageTag,
              pathInImage,
            ),
          })
        : undefined;
  if (!result) {
    throw new Error(
      "Expected one of folder, zip, or pathInImage to be provided!",
    );
  }
  logProgress(`Companion assets uploaded with ID: ${result.uploadId}`);
  return {
    deploymentUploadId: result.uploadId,
    regex,
    archiveType: result.archiveType,
  };
};

/**
 * Uploads the companion assets found in the image, if any. Never throws: on
 * failure the container is uploaded without companion assets, as it would
 * be without detection.
 */
export const uploadAutoDetectedCompanionAssets = async (
  context: CompanionAssetsUploadContext,
): Promise<CompanionAssetsInfo | undefined> => {
  const extracted = await extractAutoDetectedCompanionAssets({
    docker: getDockerClient(),
    imageTag: context.localImageTag,
  });
  if (extracted == null) {
    return undefined;
  }
  try {
    const result = await uploadAssets({
      ...getUploadOptions(context),
      appDirectory: extracted.folder,
      warnIfNoIndexHtml: false,
    });
    logProgress(`Companion assets uploaded with ID: ${result.uploadId}`);
    return {
      deploymentUploadId: result.uploadId,
      regex: extracted.regex,
      archiveType: result.archiveType,
    };
  } catch (error) {
    initLogger().warn(
      `Failed to upload auto-detected companion assets; uploading without them. ${error instanceof Error ? error.message : String(error)}`,
    );
    return undefined;
  } finally {
    await rm(extracted.folder, { recursive: true, force: true });
  }
};

const getUploadOptions = ({
  apiToken,
  commitSha,
  projectId,
}: CompanionAssetsUploadContext) => ({
  apiToken,
  commitSha,
  waitForBase: false,
  rewrites: [],
  createDeployment: false,
  ...(projectId ? { projectId } : {}),
});
