import { mkdtemp, rm } from "fs/promises";
import { tmpdir } from "os";
import { join } from "path";
import { initLogger } from "@alwaysmeticulous/common";
import type Docker from "dockerode";
import { extractDirectoryFromContainer } from "./container-files";
import { detectNextJsStaticAssets } from "./detect-nextjs-static-assets";

export interface ExtractedCompanionAssets {
  /** A new temp directory laid out by URL path; the caller removes it. */
  folder: string;
  regex: string;
}

/**
 * Looks inside a local image for static files it can serve as companion
 * assets and extracts them into a new temp directory, laid out by URL path.
 *
 * Best-effort: returns null, and logs why, when nothing is found or anything
 * fails, so the container is uploaded without companion assets as before.
 */
export const extractAutoDetectedCompanionAssets = async ({
  docker,
  imageTag,
}: {
  docker: Docker;
  imageTag: string;
}): Promise<ExtractedCompanionAssets | null> => {
  const logger = initLogger();
  try {
    const { Config: imageConfig } = await docker.getImage(imageTag).inspect();
    return await withCreatedContainer(docker, imageTag, async (container) => {
      const detected = await detectNextJsStaticAssets({
        container,
        imageConfig,
      });
      if (detected == null) {
        logger.info("No companion assets detected in the image.");
        return null;
      }
      const folder = await mkdtemp(
        join(tmpdir(), "meticulous-companion-assets-"),
      );
      try {
        const found = await extractDirectoryFromContainer(
          container,
          detected.pathInImage,
          join(folder, detected.urlPath),
        );
        if (!found) {
          logger.info(
            `Found a ${detected.detector} build but no ${detected.pathInImage} in the image; uploading without companion assets.`,
          );
          await rm(folder, { recursive: true, force: true });
          return null;
        }
      } catch (error) {
        await rm(folder, { recursive: true, force: true });
        throw error;
      }
      logger.info(
        `Auto-detected companion assets (${detected.detector}): serving ${detected.pathInImage} from the image for requests matching ${detected.regex}`,
      );
      return { folder, regex: detected.regex };
    });
  } catch (error) {
    logger.warn(
      `Could not auto-detect companion assets; uploading without them. ${error instanceof Error ? error.message : String(error)}`,
    );
    return null;
  }
};

/** Runs `fn` against a container created, never started, from the image. */
const withCreatedContainer = async <T>(
  docker: Docker,
  imageTag: string,
  fn: (container: Docker.Container) => Promise<T>,
): Promise<T> => {
  const container = await docker.createContainer({ Image: imageTag });
  try {
    return await fn(container);
  } finally {
    await container.remove({ force: true }).catch(() => {
      // Best-effort: a container that never started is inert.
    });
  }
};
