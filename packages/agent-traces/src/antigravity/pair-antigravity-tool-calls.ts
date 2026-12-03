import type {
  AntigravityStepLine,
  PairedAntigravityToolCalls,
  PairedToolCall,
} from "./antigravity.types";
import { savedToolOutputCall } from "./saved-tool-output-call";

/**
 * The transcript gives tool calls no ids. Antigravity runs the calls of a
 * `PLANNER_RESPONSE` at step `i` as steps `i+1`, `i+2`, … in call order,
 * each a `GENERIC` step holding the result, so a call's id is that step's
 * index. Calls that were cancelled before running have no result line.
 */
export const pairAntigravityToolCalls = (
  conversationId: string,
  lines: AntigravityStepLine[],
): PairedAntigravityToolCalls => {
  const callsByStepIndex = new Map<number, PairedToolCall[]>();
  const callsByResultStepIndex = new Map<number, PairedToolCall>();
  for (const line of lines) {
    if (line.type !== "PLANNER_RESPONSE" || line.toolCalls.length === 0) {
      continue;
    }
    const calls = line.toolCalls.map((call, offset) => {
      const resultStepIndex = line.stepIndex + 1 + offset;
      const savedOutput = savedToolOutputCall(call.args);
      const paired: PairedToolCall = {
        toolCallId: antigravityToolCallId(conversationId, resultStepIndex),
        name: call.name,
        callStepIndex: line.stepIndex,
        readsOutputOfCallId: savedOutput
          ? antigravityToolCallId(
              savedOutput.conversationId,
              savedOutput.resultStepIndex,
            )
          : null,
      };
      callsByResultStepIndex.set(resultStepIndex, paired);
      return paired;
    });
    callsByStepIndex.set(line.stepIndex, calls);
  }
  return { callsByStepIndex, callsByResultStepIndex };
};

export const antigravityToolCallId = (
  conversationId: string,
  resultStepIndex: number,
): string => `${conversationId}/${resultStepIndex}`;
