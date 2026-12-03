const SKILL_MESSAGE_REGEX =
  /^\s*<skill>\s*<name>([^<]+)<\/name>\s*(?:<path>([^<]+)<\/path>)?/;

/**
 * The skill in a message Codex injects when the user mentions `$name`:
 * `<skill><name>…</name><path>…/SKILL.md</path>` followed by its body.
 */
export const parseSkillMessage = (
  text: string,
): { name: string; skillFile: string | null } | null => {
  const match = SKILL_MESSAGE_REGEX.exec(text);
  const name = match?.[1]?.trim();
  if (!name) {
    return null;
  }
  return { name, skillFile: match?.[2]?.trim() || null };
};
