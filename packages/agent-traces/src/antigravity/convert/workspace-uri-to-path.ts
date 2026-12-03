import { fileURLToPath } from "url";

/** `file:///Users/me/My%20Repo` → `/Users/me/My Repo`; null for other schemes. */
export const workspaceUriToPath = (uri: string | null): string | null => {
  if (!uri?.startsWith("file://")) {
    return null;
  }
  try {
    return fileURLToPath(uri) || null;
  } catch {
    return null;
  }
};
