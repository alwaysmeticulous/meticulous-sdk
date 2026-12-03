import { readGitBranch } from "../identity/read-git-branch";
import type { SessionPayload } from "../upload/session-payload.types";
import type { AntigravityPayloadFiles } from "./antigravity.types";
import { convertAntigravitySession } from "./convert/convert-antigravity-session";
import { workspaceUriToPath } from "./convert/workspace-uri-to-path";
import { readAntigravityFiles } from "./read-antigravity-files";

export const buildAntigravityPayload = (
  { sessionId, files }: AntigravityPayloadFiles,
  converterVersion: string,
): SessionPayload => {
  const { root, subagents } = readAntigravityFiles(sessionId, files);
  const cwd = workspaceUriToPath(root.summary?.workspaceUris[0] ?? null);
  const { trajectory, stats } = convertAntigravitySession(
    { root, subagents, gitBranch: readGitBranch(cwd) },
    converterVersion,
  );
  return {
    envelope: {
      envelopeVersion: 1,
      agent: "antigravity",
      sessionId,
      projectDirName: null,
      files,
    },
    trajectory,
    stats,
  };
};
