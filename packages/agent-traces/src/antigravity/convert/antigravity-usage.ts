import type { AtifMetrics } from "../../types/atif.types";
import type { AntigravityUsage } from "../antigravity.types";

/**
 * Antigravity's `input_tokens` excludes cache reads, so ATIF's all-inclusive
 * `prompt_tokens` adds them back. Gemini's caching is implicit, so there are
 * no cache writes, and `output_tokens` already includes thinking.
 */
export const antigravityUsageToMetrics = (
  usage: AntigravityUsage,
): AtifMetrics => ({
  prompt_tokens: usage.inputTokens + usage.cacheReadTokens,
  completion_tokens: usage.outputTokens,
  cached_tokens: usage.cacheReadTokens,
  extra: {
    input_tokens: usage.inputTokens,
    cache_read_input_tokens: usage.cacheReadTokens,
  },
});

const EFFORT_SUFFIX_REGEX = /-(low|medium|high|xhigh|max)$/;

/** Model ids carry the effort the user picked: `gemini-4-carbon-medium`. */
export const reasoningEffortOf = (model: string): string | null =>
  EFFORT_SUFFIX_REGEX.exec(model)?.[1] ?? null;
