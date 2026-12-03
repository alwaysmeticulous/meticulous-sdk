/**
 * Raw file paths are relative to Antigravity's data directory
 * (`~/.gemini/antigravity-cli`).
 */
export const ANTIGRAVITY_CONVERSATION_SUMMARIES_FILE =
  "conversation_summaries.json";

const CONVERSATION_ID = "([A-Za-z0-9_-]{1,128})";

export const antigravityTranscriptPath = (conversationId: string): string =>
  `brain/${conversationId}/.system_generated/logs/transcript_full.jsonl`;

export const antigravitySubagentDescriptorPath = (
  parentConversationId: string,
  childConversationId: string,
): string =>
  `brain/${parentConversationId}/.system_generated/subagents/${childConversationId}.json`;

const TRANSCRIPT_PATH_REGEX = new RegExp(
  `^brain/${CONVERSATION_ID}/\\.system_generated/logs/transcript_full\\.jsonl$`,
);
const SUBAGENT_DESCRIPTOR_PATH_REGEX = new RegExp(
  `^brain/${CONVERSATION_ID}/\\.system_generated/subagents/${CONVERSATION_ID}\\.json$`,
);

export const parseAntigravityTranscriptPath = (
  relativePath: string,
): string | null => TRANSCRIPT_PATH_REGEX.exec(relativePath)?.[1] ?? null;

export const parseAntigravitySubagentDescriptorPath = (
  relativePath: string,
): { parentConversationId: string; conversationId: string } | null => {
  const match = SUBAGENT_DESCRIPTOR_PATH_REGEX.exec(relativePath);
  return match?.[1] && match[2]
    ? { parentConversationId: match[1], conversationId: match[2] }
    : null;
};
