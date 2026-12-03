import { asNonEmptyString } from "../utils/json-guards";

/**
 * Antigravity saves a long tool output to `steps/<N>/output.txt` and a
 * background task's log to `tasks/task-<N>.log`, under
 * `brain/<conversation id>/.system_generated/`, where `N` is the call's
 * result step. The agent often reads them back with another tool.
 */
const SAVED_OUTPUT_PATH_REGEX =
  /\/brain\/([A-Za-z0-9_-]{1,128})\/\.system_generated\/(?:steps\/(\d+)\/|tasks\/task-(\d+)\.log$)/;

/** The call whose saved output a tool call's `Path` argument points at, if any. */
export const savedToolOutputCall = (
  args: Record<string, unknown>,
): { conversationId: string; resultStepIndex: number } | null => {
  const path = asNonEmptyString(args["Path"]);
  const match = path ? SAVED_OUTPUT_PATH_REGEX.exec(path) : null;
  const conversationId = match?.[1];
  const stepIndex = match?.[2] ?? match?.[3];
  return conversationId && stepIndex
    ? { conversationId, resultStepIndex: Number(stepIndex) }
    : null;
};
