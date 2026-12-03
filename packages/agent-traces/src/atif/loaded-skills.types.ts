export interface AtifLoadedSkill {
  name: string;
  /** The skill's `SKILL.md`, when the harness recorded where it lives. */
  skill_file: string | null;
  /** The skill tool call that loaded it; absent when the user invoked it. */
  tool_call_id?: string;
}
