import { cleanUserText } from "./clean-message-text";
import type { CursorUserEntry } from "./cursor-transcript.types";
import { parseAttachedSkills } from "./parse-attached-skills";

export const toUserEntry = (raw: string): CursorUserEntry => ({
  kind: "user",
  ...cleanUserText(raw),
  attachedSkills: parseAttachedSkills(raw),
});
