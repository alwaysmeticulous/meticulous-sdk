import { readFileSync } from "fs";
import type { FullStackConfig } from "@alwaysmeticulous/api";
import { parse } from "yaml";
import { CliUserError } from "../utils/cli-user-error";

/**
 * Reads the full-stack config from `--fullStackConfig` (inline YAML or JSON)
 * or `--fullStackConfigFile`. Only the outline is checked here: the Meticulous
 * server validates every field and explains what it rejects.
 */
export const readFullStackConfig = ({
  inline,
  file,
}: {
  inline: string | undefined;
  file: string | undefined;
}): FullStackConfig | undefined => {
  if (inline != null && file != null) {
    throw new CliUserError(
      "Pass only one of --fullStackConfig and --fullStackConfigFile.",
    );
  }
  if (file != null) {
    return parseFullStackConfig(readConfigFile(file), file);
  }
  if (inline != null) {
    return parseFullStackConfig(inline, "--fullStackConfig");
  }
  return undefined;
};

export const parseFullStackConfig = (
  text: string,
  source: string,
): FullStackConfig => {
  let value: unknown;
  try {
    value = parse(text);
  } catch (error) {
    throw new CliUserError(
      `Could not parse the full-stack config in ${source} as YAML or JSON: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  if (
    typeof value !== "object" ||
    value == null ||
    !Array.isArray((value as { components?: unknown }).components)
  ) {
    throw new CliUserError(
      `The full-stack config in ${source} must be an object with a "components" list.`,
    );
  }
  return value as FullStackConfig;
};

const readConfigFile = (file: string): string => {
  try {
    return readFileSync(file, "utf8");
  } catch (error) {
    throw new CliUserError(
      `Could not read the full-stack config file ${file}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
};
