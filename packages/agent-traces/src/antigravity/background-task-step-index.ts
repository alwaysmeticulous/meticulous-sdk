const LEADING_DIGITS_REGEX = /^\d+/;

/**
 * A backgrounded tool call's result step is `RUNNING`; when the task ends,
 * Antigravity injects a `SYSTEM_MESSAGE` from `sender=<conversation id>/task-<N>`
 * holding its full output, where `N` is that result step's index. Null for
 * other messages, including tasks of other conversations.
 */
export const backgroundTaskStepIndex = (
  conversationId: string,
  content: string | null,
): number | null => {
  const marker = `sender=${conversationId}/task-`;
  const start = content?.indexOf(marker) ?? -1;
  if (!content || start === -1) {
    return null;
  }
  const digits = LEADING_DIGITS_REGEX.exec(
    content.slice(start + marker.length),
  )?.[0];
  return digits === undefined ? null : Number(digits);
};
