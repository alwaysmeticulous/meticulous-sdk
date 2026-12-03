import type { AgentTraceRawFile } from "../types/raw-envelope.types";
import {
  asArray,
  asNonEmptyString,
  asNumber,
  asRecord,
  asString,
} from "../utils/json-guards";
import type {
  AntigravityConversationSummary,
  AntigravitySessionConversations,
  AntigravitySubagentDescriptor,
} from "./antigravity.types";
import {
  ANTIGRAVITY_CONVERSATION_SUMMARIES_FILE,
  parseAntigravitySubagentDescriptorPath,
  parseAntigravityTranscriptPath,
} from "./antigravity-paths";
import { parseAntigravityTranscript } from "./parse-antigravity-transcript";

/**
 * Splits a session's raw files into its root conversation and every
 * subagent conversation descending from it, in the order they were found.
 */
export const readAntigravityFiles = (
  sessionId: string,
  files: AgentTraceRawFile[],
): AntigravitySessionConversations => {
  const transcripts = new Map<string, string>();
  const descriptors = new Map<string, AntigravitySubagentDescriptor>();
  let summaries = new Map<string, AntigravityConversationSummary>();
  for (const file of files) {
    const transcriptId = parseAntigravityTranscriptPath(file.relativePath);
    const descriptorIds = parseAntigravitySubagentDescriptorPath(
      file.relativePath,
    );
    if (transcriptId) {
      transcripts.set(transcriptId, file.content);
    } else if (descriptorIds) {
      descriptors.set(
        descriptorIds.conversationId,
        parseDescriptor(descriptorIds, file.content),
      );
    } else if (file.relativePath === ANTIGRAVITY_CONVERSATION_SUMMARIES_FILE) {
      summaries = parseSummaries(file.content);
    }
  }
  const toConversation = (conversationId: string) => ({
    conversationId,
    transcript: parseAntigravityTranscript(
      transcripts.get(conversationId) ?? "",
    ),
    summary: summaries.get(conversationId) ?? null,
    descriptor: descriptors.get(conversationId) ?? null,
  });
  return {
    root: toConversation(sessionId),
    subagents: findDescendants(sessionId, descriptors)
      .filter((id) => transcripts.has(id))
      .map(toConversation),
  };
};

const findDescendants = (
  rootId: string,
  descriptors: Map<string, AntigravitySubagentDescriptor>,
): string[] => {
  const found: string[] = [];
  const seen = new Set([rootId]);
  const queue = [rootId];
  while (queue.length > 0) {
    const parentId = queue.shift();
    for (const descriptor of descriptors.values()) {
      if (
        descriptor.parentConversationId === parentId &&
        !seen.has(descriptor.conversationId)
      ) {
        seen.add(descriptor.conversationId);
        found.push(descriptor.conversationId);
        queue.push(descriptor.conversationId);
      }
    }
  }
  return found;
};

const parseDescriptor = (
  ids: { parentConversationId: string; conversationId: string },
  content: string,
): AntigravitySubagentDescriptor => {
  const raw = parseJsonRecord(content);
  const descriptor = asRecord(raw?.["subagentDescriptor"]);
  return {
    ...ids,
    typeName: asNonEmptyString(descriptor?.["typeName"]),
    role: asNonEmptyString(descriptor?.["role"]),
    spawnStepIndex: asNumber(raw?.["spawnStepIndex"]),
  };
};

const parseSummaries = (
  content: string,
): Map<string, AntigravityConversationSummary> => {
  const rows = asArray(parseJsonRecord(content)?.["conversations"]) ?? [];
  return new Map(
    rows.flatMap((value) => {
      const row = asRecord(value);
      const conversationId = asNonEmptyString(row?.["conversationId"]);
      if (!row || !conversationId) {
        return [];
      }
      const summary: AntigravityConversationSummary = {
        conversationId,
        title: asNonEmptyString(asString(row["title"])?.trim()),
        workspaceUris: (asArray(row["workspaceUris"]) ?? []).flatMap(
          (uri) => asNonEmptyString(uri) ?? [],
        ),
        parentConversationId: asNonEmptyString(row["parentConversationId"]),
        agentName: asNonEmptyString(row["agentName"]),
      };
      return [[conversationId, summary] as const];
    }),
  );
};

const parseJsonRecord = (content: string): Record<string, unknown> | null => {
  try {
    return asRecord(JSON.parse(content));
  } catch {
    return null;
  }
};
