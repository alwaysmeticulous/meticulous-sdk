import {
  asArray,
  asNonEmptyString,
  asNumber,
  asRecord,
  asString,
} from "../utils/json-guards";
import type {
  AntigravityStepLine,
  AntigravityToolCall,
  AntigravityUsage,
  ParsedAntigravityTranscript,
} from "./antigravity.types";

/** Lines that don't parse, or lack a step index or type, are counted and skipped. */
export const parseAntigravityTranscript = (
  content: string,
): ParsedAntigravityTranscript => {
  const lines: AntigravityStepLine[] = [];
  let malformedLineCount = 0;
  for (const text of content.split("\n")) {
    if (text.trim() === "") {
      continue;
    }
    const line = parseLine(text);
    if (line) {
      lines.push(line);
    } else {
      malformedLineCount++;
    }
  }
  lines.sort((a, b) => a.stepIndex - b.stepIndex);
  return { lines, malformedLineCount };
};

const parseLine = (text: string): AntigravityStepLine | null => {
  let raw: Record<string, unknown> | null;
  try {
    raw = asRecord(JSON.parse(text));
  } catch {
    return null;
  }
  const stepIndex = asNumber(raw?.["step_index"]);
  const type = asNonEmptyString(raw?.["type"]);
  if (!raw || stepIndex === null || !type) {
    return null;
  }
  return {
    stepIndex,
    source: asNonEmptyString(raw["source"]),
    type,
    status: asNonEmptyString(raw["status"]),
    createdAt: parseTimestamp(raw["created_at"]),
    content: asString(raw["content"]),
    thinking: asNonEmptyString(raw["thinking"]),
    error: asNonEmptyString(raw["error"]),
    model: asNonEmptyString(raw["model"]),
    usage: parseUsage(raw),
    toolCalls: (asArray(raw["tool_calls"]) ?? []).flatMap(parseToolCall),
  };
};

const parseUsage = (raw: Record<string, unknown>): AntigravityUsage | null => {
  const inputTokens = asNumber(raw["input_tokens"]);
  const outputTokens = asNumber(raw["output_tokens"]);
  if (inputTokens === null && outputTokens === null) {
    return null;
  }
  return {
    inputTokens: inputTokens ?? 0,
    cacheReadTokens: asNumber(raw["cache_read_tokens"]) ?? 0,
    outputTokens: outputTokens ?? 0,
  };
};

const parseToolCall = (value: unknown): AntigravityToolCall[] => {
  const call = asRecord(value);
  const name = asNonEmptyString(call?.["name"]);
  return name ? [{ name, args: asRecord(call?.["args"]) ?? {} }] : [];
};

const parseTimestamp = (value: unknown): string | null => {
  const text = asNonEmptyString(value);
  if (!text) {
    return null;
  }
  const ms = Date.parse(text);
  return Number.isNaN(ms) ? null : new Date(ms).toISOString();
};
