import { truncateObservationContent } from "../../atif/truncate-observation-content";
import type { AtifExtra, AtifStep } from "../../types/atif.types";
import type { AntigravityStepLine, PairedToolCall } from "../antigravity.types";
import { backgroundTaskStepIndex } from "../background-task-step-index";
import { pairAntigravityToolCalls } from "../pair-antigravity-tool-calls";
import {
  antigravityUsageToMetrics,
  reasoningEffortOf,
} from "./antigravity-usage";
import type { BuiltAntigravitySteps } from "./convert-antigravity.types";

/** Step types that only render UI state and carry nothing the model saw. */
const IGNORED_STEP_TYPES = new Set(["CHECKPOINT", "EPHEMERAL_MESSAGE"]);

const USER_REQUEST_REGEX = /<USER_REQUEST>\n?([\s\S]*?)\n?<\/USER_REQUEST>/;

/**
 * One agent step per `PLANNER_RESPONSE`, with each tool call's `GENERIC`
 * result attached to it as an observation.
 */
export const buildAntigravitySteps = (
  conversationId: string,
  lines: AntigravityStepLine[],
): BuiltAntigravitySteps => {
  const { callsByStepIndex, callsByResultStepIndex } = pairAntigravityToolCalls(
    conversationId,
    lines,
  );
  const steps: AtifStep[] = [];
  const agentStepsByStepIndex = new Map<number, AtifStep>();
  const unconvertedStepTypes = new Set<string>();

  for (const line of lines) {
    switch (line.type) {
      case "USER_INPUT":
        steps.push(buildUserStep(line));
        break;
      case "SYSTEM_MESSAGE": {
        const taskStepIndex = backgroundTaskStepIndex(
          conversationId,
          line.content,
        );
        const call =
          taskStepIndex === null
            ? undefined
            : callsByResultStepIndex.get(taskStepIndex);
        steps.push(
          call
            ? buildTaskCompletionStep(line, call)
            : buildSystemMessageStep(line),
        );
        break;
      }
      case "PLANNER_RESPONSE": {
        const step = buildAgentStep(
          line,
          callsByStepIndex.get(line.stepIndex) ?? [],
        );
        agentStepsByStepIndex.set(line.stepIndex, step);
        steps.push(step);
        break;
      }
      case "GENERIC": {
        const call = callsByResultStepIndex.get(line.stepIndex);
        const callStep = call && agentStepsByStepIndex.get(call.callStepIndex);
        if (call && callStep) {
          (callStep.observation ??= { results: [] }).results.push({
            source_call_id: call.toolCallId,
            ...buildToolResult(line, call),
          });
        } else {
          steps.push(buildOrphanResultStep(line));
        }
        break;
      }
      case "ERROR_MESSAGE":
        steps.push(buildErrorStep(line));
        break;
      default:
        if (!IGNORED_STEP_TYPES.has(line.type)) {
          unconvertedStepTypes.add(line.type);
        }
    }
  }
  steps.forEach((step, index) => {
    step.step_id = index + 1;
  });
  return {
    steps,
    unconvertedStepTypes: [...unconvertedStepTypes],
  };
};

/** The CLI wraps the typed prompt with metadata (local time, setting changes). */
const buildUserStep = (line: AntigravityStepLine): AtifStep => {
  const content = line.content ?? "";
  const request = USER_REQUEST_REGEX.exec(content)?.[1];
  return baseStep(line, "user", request ?? content, {
    ...(request !== undefined && request !== content
      ? { wrapped_prompt: true }
      : {}),
  });
};

/**
 * Messages from subagents, the parent agent (a subagent's instructions) and
 * Antigravity itself, injected into the model's context.
 */
const buildSystemMessageStep = (line: AntigravityStepLine): AtifStep =>
  baseStep(line, "user", line.content ?? "", {
    origin_kind: "system_message",
  });

/** A background task's output, reported once it finished. */
const buildTaskCompletionStep = (
  line: AntigravityStepLine,
  call: PairedToolCall,
): AtifStep => {
  const step = baseStep(line, "system", "", {
    origin_kind: "task_completion",
  });
  const result = buildToolResult(line, call);
  step.observation = {
    results: [
      {
        ...result,
        extra: { ...result.extra, orphan_tool_call_id: call.toolCallId },
      },
    ],
  };
  return step;
};

const buildAgentStep = (
  line: AntigravityStepLine,
  calls: PairedToolCall[],
): AtifStep => {
  const step = baseStep(line, "agent", line.content ?? "", {});
  step.llm_call_count = 1;
  if (line.thinking) {
    step.reasoning_content = line.thinking;
  }
  if (line.model) {
    step.model_name = line.model;
    const effort = reasoningEffortOf(line.model);
    if (effort) {
      step.reasoning_effort = effort;
    }
  }
  if (calls.length > 0) {
    step.tool_calls = calls.map((call, index) => ({
      tool_call_id: call.toolCallId,
      function_name: call.name,
      arguments: line.toolCalls[index]?.args ?? {},
    }));
  }
  if (line.usage) {
    step.metrics = antigravityUsageToMetrics(line.usage);
  }
  return step;
};

const buildToolResult = (
  line: AntigravityStepLine,
  call: PairedToolCall | null,
) => {
  const { content, originalLength } = truncateObservationContent(
    line.content ?? "",
  );
  return {
    content,
    extra: {
      is_error: line.status === "ERROR",
      ...(call ? { tool_name: call.name } : {}),
      ...(call?.readsOutputOfCallId
        ? { reads_output_of_tool_call_id: call.readsOutputOfCallId }
        : {}),
      ...(line.status ? { status: line.status } : {}),
      step_index: line.stepIndex,
      ...(originalLength !== null
        ? { truncated: true, original_length_chars: originalLength }
        : {}),
    },
  };
};

/** ATIF only lets `source_call_id` reference a call in the same step. */
const buildOrphanResultStep = (line: AntigravityStepLine): AtifStep => {
  const step = baseStep(line, "system", "", {});
  step.observation = { results: [buildToolResult(line, null)] };
  return step;
};

const buildErrorStep = (line: AntigravityStepLine): AtifStep =>
  baseStep(line, "system", line.content ?? line.error ?? "", {
    is_error: true,
    ...(line.error ? { error: line.error } : {}),
  });

const baseStep = (
  line: AntigravityStepLine,
  source: AtifStep["source"],
  message: string,
  extra: AtifExtra,
): AtifStep => ({
  step_id: 0,
  ...(line.createdAt ? { timestamp: line.createdAt } : {}),
  source,
  message,
  extra: {
    step_index: line.stepIndex,
    step_type: line.type,
    ...extra,
  },
});
