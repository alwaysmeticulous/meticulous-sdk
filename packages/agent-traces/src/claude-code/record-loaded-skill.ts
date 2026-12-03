import { addLoadedSkill } from "../atif/loaded-skills";
import type { AtifStep } from "../types/atif.types";
import type { UserEntry } from "./transcript.types";

const SKILL_DIRECTORY_REGEX = /^Base directory for this skill: (.+)$/;
const COMMAND_NAME_REGEX = /<command-name>\/?([^<\s]+)<\/command-name>/;

/**
 * Claude Code injects a skill's body as a meta line opening with the skill's
 * directory: after the result of the `Skill` call that loaded it (naming the
 * call in `sourceToolUseID`), or after the user's `/name` line. Records the
 * skill on the step that loaded it; the body itself is dropped with the line.
 */
export const recordLoadedSkill = (
  entry: UserEntry,
  texts: string[],
  steps: AtifStep[],
  stepsByToolCallId: Map<string, AtifStep>,
): void => {
  const directory = SKILL_DIRECTORY_REGEX.exec(
    texts[0]?.split("\n", 1)[0]?.trim() ?? "",
  )?.[1]?.trim();
  if (!directory) {
    return;
  }
  const skill = {
    name: directory.split(/[\\/]/).pop() ?? directory,
    skill_file: `${directory}${directory.includes("/") ? "/" : "\\"}SKILL.md`,
  };
  if (entry.sourceToolUseId) {
    const step = stepsByToolCallId.get(entry.sourceToolUseId);
    if (step) {
      addLoadedSkill(step, { ...skill, tool_call_id: entry.sourceToolUseId });
    }
    return;
  }
  const userStep = steps.at(-1);
  if (userStep?.source !== "user") {
    return;
  }
  const commandName =
    typeof userStep.message === "string"
      ? COMMAND_NAME_REGEX.exec(userStep.message)?.[1]
      : undefined;
  addLoadedSkill(userStep, { ...skill, name: commandName ?? skill.name });
};
