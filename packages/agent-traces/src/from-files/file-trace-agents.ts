import { AGENT_TRACE_AGENTS, type AgentTraceAgent } from "../types/constants";

/**
 * Devin keeps no transcript files, so its sessions can't be read from files.
 * Antigravity's session spans several files under its data directory and a
 * SQLite database, which only the uploader reads for now.
 */
export type FileTraceAgent = Exclude<AgentTraceAgent, "devin" | "antigravity">;

const NON_FILE_AGENTS: ReadonlySet<AgentTraceAgent> = new Set([
  "devin",
  "antigravity",
]);

export const FILE_TRACE_AGENTS: readonly FileTraceAgent[] =
  AGENT_TRACE_AGENTS.filter(
    (agent): agent is FileTraceAgent => !NON_FILE_AGENTS.has(agent),
  );
