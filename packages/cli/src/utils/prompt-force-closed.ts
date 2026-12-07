/**
 * Ctrl-C in an `@inquirer/*` prompt rejects with `ExitPromptError`. Matched by
 * name because each `@inquirer/core` copy has its own class. Code that catches
 * errors around a prompt must rethrow these so the command stops.
 */
export const isPromptForceClosed = (error: unknown): boolean =>
  error instanceof Error && error.name === "ExitPromptError";
