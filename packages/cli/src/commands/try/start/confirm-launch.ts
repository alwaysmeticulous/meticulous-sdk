import confirm from "@inquirer/confirm";

/** Claude Code takes over the terminal, so let the user read the summary first. */
export const confirmLaunch = async (): Promise<boolean> =>
  confirm({ message: "Start Claude Code now?", default: true });
