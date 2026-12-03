import type { AtifLoadedSkill } from "../../atif/loaded-skills.types";

const ATTACHED_SKILLS_BLOCK_REGEX =
  /<manually_attached_skills>([\s\S]*?)<\/manually_attached_skills>/;
const SKILL_HEADER_REGEX = /^Skill Name: (.+)\r?\nPath: (.+)$/gm;

/**
 * The skills the user invoked (`/name`), which Cursor inlines ahead of the
 * prompt as `<manually_attached_skills>` with a `Skill Name:` and `Path:`
 * header per skill, followed by its body.
 */
export const parseAttachedSkills = (raw: string): AtifLoadedSkill[] => {
  const block = ATTACHED_SKILLS_BLOCK_REGEX.exec(raw)?.[1];
  if (!block) {
    return [];
  }
  return [...block.matchAll(SKILL_HEADER_REGEX)].flatMap((match) => {
    const name = match[1]?.trim();
    return name ? [{ name, skill_file: match[2]?.trim() || null }] : [];
  });
};
