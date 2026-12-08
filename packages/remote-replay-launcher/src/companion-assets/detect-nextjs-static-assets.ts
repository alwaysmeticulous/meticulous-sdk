import { posix } from "path";
import type Docker from "dockerode";
import { readFileFromContainer } from "./container-files";
import type { DetectedCompanionAssets } from "./detected-companion-assets.types";

type ImageConfig = Pick<
  Docker.ImageInspectInfo["Config"],
  "Cmd" | "Entrypoint" | "WorkingDir"
>;

/**
 * Finds a built Next.js app in the image by its `.next/BUILD_ID`, and the
 * URL path its `.next/static` is served under. Standalone builds don't
 * include `.next/static` unless the Dockerfile copies it in (Next's example
 * Dockerfile does); without it, extraction finds nothing and the upload goes
 * ahead without companion assets.
 */
export const detectNextJsStaticAssets = async ({
  container,
  imageConfig,
}: {
  container: Docker.Container;
  imageConfig: ImageConfig;
}): Promise<DetectedCompanionAssets | null> => {
  for (const appDirectory of getCandidateAppDirectories(imageConfig)) {
    const buildId = await readFileFromContainer(
      container,
      posix.join(appDirectory, ".next", "BUILD_ID"),
    );
    if (buildId == null) {
      continue;
    }
    const requiredServerFiles = await readFileFromContainer(
      container,
      posix.join(appDirectory, ".next", "required-server-files.json"),
    );
    const urlPrefix =
      requiredServerFiles == null
        ? ""
        : getStaticAssetUrlPrefix(JSON.parse(requiredServerFiles));
    return {
      detector: "nextjs",
      pathInImage: posix.join(appDirectory, ".next", "static"),
      urlPath: `${urlPrefix}/_next/static`,
      regex: `^${escapeRegExp(urlPrefix)}/_next/static/`,
    };
  }
  return null;
};

/**
 * Where the app may live, most specific first: the folder of a `server.js`
 * the image runs (standalone output, including monorepos such as
 * `node apps/web/server.js`), the working directory, then `/app`.
 */
const getCandidateAppDirectories = ({
  Cmd,
  Entrypoint,
  WorkingDir,
}: ImageConfig): string[] => {
  const workingDirectory = WorkingDir || "/";
  const commandTokens = [...toArray(Entrypoint), ...toArray(Cmd)]
    .flatMap((part) => part.split(/\s+/))
    .map((token) => token.replace(/^["']|["']$/g, ""));
  const serverJsDirectories = commandTokens
    .filter((token) => posix.basename(token) === "server.js")
    .map((token) => posix.dirname(posix.resolve(workingDirectory, token)));
  return [
    ...new Set([
      ...serverJsDirectories,
      ...(WorkingDir ? [WorkingDir] : []),
      "/app",
    ]),
  ];
};

/**
 * The path Next serves `_next/static` under: `assetPrefix`'s path when set
 * (it replaces `basePath` for static files), else `basePath`. No trailing
 * slash; empty at the root.
 */
const getStaticAssetUrlPrefix = (requiredServerFiles: unknown): string => {
  const config =
    typeof requiredServerFiles === "object" &&
    requiredServerFiles !== null &&
    "config" in requiredServerFiles &&
    typeof requiredServerFiles.config === "object" &&
    requiredServerFiles.config !== null
      ? (requiredServerFiles.config as Record<string, unknown>)
      : {};
  const assetPrefix =
    typeof config.assetPrefix === "string" ? config.assetPrefix : "";
  const basePath = typeof config.basePath === "string" ? config.basePath : "";
  const prefix =
    assetPrefix !== ""
      ? new URL(assetPrefix, "http://localhost").pathname
      : basePath;
  const trimmed = prefix.replace(/\/+$/, "");
  return trimmed === "" || trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
};

const toArray = (value: string | string[] | null | undefined): string[] => {
  if (value == null) {
    return [];
  }
  return Array.isArray(value) ? value : [value];
};

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
