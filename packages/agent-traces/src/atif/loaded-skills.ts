import type { AtifStep } from "../types/atif.types";
import { asArray, asNonEmptyString, asRecord } from "../utils/json-guards";
import type { AtifLoadedSkill } from "./loaded-skills.types";

/**
 * Key in a step's `extra` for the agent skills the harness loaded into the
 * context without the agent reading the file itself: a skill the user invoked
 * (Claude Code's `/name`, Codex's `$name`), on the user step, or what a skill
 * tool call loaded, on the agent step that made the call.
 */
export const ATIF_EXTRA_LOADED_SKILLS = "loaded_skills";

export const addLoadedSkill = (
  step: AtifStep,
  skill: AtifLoadedSkill,
): void => {
  step.extra = {
    ...step.extra,
    [ATIF_EXTRA_LOADED_SKILLS]: [...getLoadedSkills(step), skill],
  };
};

export const getLoadedSkills = (step: AtifStep): AtifLoadedSkill[] =>
  (asArray(step.extra?.[ATIF_EXTRA_LOADED_SKILLS]) ?? []).flatMap(
    parseLoadedSkill,
  );

const parseLoadedSkill = (value: unknown): AtifLoadedSkill[] => {
  const record = asRecord(value);
  const name = asNonEmptyString(record?.["name"]);
  if (!record || !name) {
    return [];
  }
  const toolCallId = asNonEmptyString(record["tool_call_id"]);
  return [
    {
      name,
      skill_file: asNonEmptyString(record["skill_file"]),
      ...(toolCallId ? { tool_call_id: toolCallId } : {}),
    },
  ];
};
