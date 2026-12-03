import type { AgentTraceRawFile } from "../types/raw-envelope.types";
import { rewriteJsonLinesFile } from "../tool-output-exclusion/rewrite-raw-file";
import type { ToolOutputFilter } from "../tool-output-exclusion/tool-output-filter";
import { EXCLUDED_TOOL_OUTPUT } from "../tool-output-exclusion/tool-output-filter";
import { asNumber, asRecord, asString } from "../utils/json-guards";
import { parseAntigravityTranscriptPath } from "./antigravity-paths";
import { backgroundTaskStepIndex } from "./background-task-step-index";
import { pairAntigravityToolCalls } from "./pair-antigravity-tool-calls";
import { parseAntigravityTranscript } from "./parse-antigravity-transcript";

/**
 * Blanks excluded tools' `GENERIC` result lines, and the `SYSTEM_MESSAGE`
 * lines reporting their background tasks' output.
 */
export const stripAntigravityToolOutputs = (
  files: AgentTraceRawFile[],
  filter: ToolOutputFilter,
): AgentTraceRawFile[] =>
  files.map((file) => {
    const conversationId = parseAntigravityTranscriptPath(file.relativePath);
    if (!conversationId) {
      return file;
    }
    const { callsByResultStepIndex } = pairAntigravityToolCalls(
      conversationId,
      parseAntigravityTranscript(file.content).lines,
    );
    return rewriteJsonLinesFile(file, (value) => {
      const line = asRecord(value);
      const resultStepIndex = line && resultStepIndexOf(conversationId, line);
      const call =
        resultStepIndex === null
          ? undefined
          : callsByResultStepIndex.get(resultStepIndex);
      if (
        !line ||
        !call ||
        !(
          filter.isExcluded({ names: [call.name], callId: call.toolCallId }) ||
          filter.isExcluded({ callId: call.readsOutputOfCallId })
        )
      ) {
        return false;
      }
      line["content"] = EXCLUDED_TOOL_OUTPUT;
      if (line["error"] !== undefined && line["error"] !== null) {
        line["error"] = EXCLUDED_TOOL_OUTPUT;
      }
      return true;
    });
  });

const resultStepIndexOf = (
  conversationId: string,
  line: Record<string, unknown>,
): number | null => {
  switch (line["type"]) {
    case "GENERIC":
      return asNumber(line["step_index"]);
    case "SYSTEM_MESSAGE":
      return backgroundTaskStepIndex(conversationId, asString(line["content"]));
    default:
      return null;
  }
};
