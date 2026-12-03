import type { AgentTraceRawFile } from "../types/raw-envelope.types";

/**
 * One line of `brain/<conversation id>/.system_generated/logs/transcript_full.jsonl`,
 * the readable log Antigravity keeps of each conversation's steps (the
 * canonical store is a protobuf-in-SQLite database we don't read).
 */
export interface AntigravityStepLine {
  stepIndex: number;
  /** `USER_EXPLICIT`, `MODEL` or `SYSTEM`. */
  source: string | null;
  /** `USER_INPUT`, `PLANNER_RESPONSE`, `GENERIC` (a tool result), `SYSTEM_MESSAGE`, `ERROR_MESSAGE`, … */
  type: string;
  /** `DONE`, `ERROR`, `RUNNING` (a background task), … */
  status: string | null;
  /** Second precision. */
  createdAt: string | null;
  content: string | null;
  thinking: string | null;
  error: string | null;
  model: string | null;
  usage: AntigravityUsage | null;
  toolCalls: AntigravityToolCall[];
}

export interface AntigravityUsage {
  /** Uncached input only. */
  inputTokens: number;
  cacheReadTokens: number;
  /** Includes thinking. */
  outputTokens: number;
}

export interface AntigravityToolCall {
  name: string;
  args: Record<string, unknown>;
}

export interface ParsedAntigravityTranscript {
  lines: AntigravityStepLine[];
  malformedLineCount: number;
}

/** A row of `conversation_summaries.db`, as the uploader exports it. */
export interface AntigravityConversationSummary {
  conversationId: string;
  title: string | null;
  workspaceUris: string[];
  parentConversationId: string | null;
  agentName: string | null;
}

/** `brain/<parent>/.system_generated/subagents/<child>.json`. */
export interface AntigravitySubagentDescriptor {
  parentConversationId: string;
  conversationId: string;
  typeName: string | null;
  role: string | null;
  /** The parent's step holding the `invoke_subagent` result. */
  spawnStepIndex: number | null;
}

/** One conversation of a session: the root, or a (possibly nested) subagent. */
export interface AntigravityConversation {
  conversationId: string;
  transcript: ParsedAntigravityTranscript;
  summary: AntigravityConversationSummary | null;
  descriptor: AntigravitySubagentDescriptor | null;
}

export interface AntigravitySessionConversations {
  root: AntigravityConversation;
  /** Every descendant subagent conversation, nested ones included. */
  subagents: AntigravityConversation[];
}

export interface AntigravityPayloadFiles {
  /** The root conversation's id. */
  sessionId: string;
  /**
   * Transcripts and subagent descriptors under `brain/`, plus the session's
   * rows of `conversation_summaries.db` exported as JSON.
   */
  files: AgentTraceRawFile[];
}

export interface PairedToolCall {
  /** Unique across a session's conversations, since subagents reuse step indexes. */
  toolCallId: string;
  name: string;
  /** The `PLANNER_RESPONSE` step that made the call. */
  callStepIndex: number;
  /** The call whose saved output file this call reads, so excluding that call excludes this result too. */
  readsOutputOfCallId: string | null;
}

export interface PairedAntigravityToolCalls {
  /** Per call, in each planner step's call order. */
  callsByStepIndex: Map<number, PairedToolCall[]>;
  /** Keyed by the result's step index. */
  callsByResultStepIndex: Map<number, PairedToolCall>;
}
