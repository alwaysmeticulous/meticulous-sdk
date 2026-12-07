import {
  isFetchError,
  isMissingCredentialsError,
  isRejectedCredentialsError,
} from "@alwaysmeticulous/client";
import { initLogger } from "@alwaysmeticulous/common";
import { readCompletedUpload } from "@alwaysmeticulous/remote-replay-launcher";
import { SENTRY_FLUSH_TIMEOUT } from "@alwaysmeticulous/sentry";
import * as Sentry from "@sentry/node";
import {
  ciUploadFields,
  printCiJson,
  type CiFailureReason,
  type CiSkipReason,
  type CiUploadFields,
} from "../commands/ci/ci-command-result";
import { CliUserError } from "../utils/cli-user-error";
import { toAuthFailureCliUserError } from "../utils/handle-auth-failure";
import { OutOfDateCLIError } from "../utils/out-of-date-client-error";
import { isPromptForceClosed } from "../utils/prompt-force-closed";

/** String options safe to report as given; other strings may hold tokens or free text. */
const REPORTED_STRING_OPTIONS = new Set(["logLevel", "log-level"]);
/** Command names, such as `swarm-local`; anything else positional may be free text. */
const COMMAND_WORD = /^[a-z]+(-[a-z]+)*$/;

/**
 * Reports which options a command ran with, but only the values of flags,
 * numbers, command names and {@link REPORTED_STRING_OPTIONS}: other values,
 * such as `--apiToken` or `--description`, are only marked as set.
 */
export const toReportedOptions = (
  options: Record<string, unknown>,
): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(options)
      .filter(([name, value]) => name !== "$0" && value !== undefined)
      .map(([name, value]) => [name, reportedValue(name, value)]),
  );

const reportedValue = (name: string, value: unknown): unknown => {
  if (name === "_" && Array.isArray(value)) {
    return value.map((word) =>
      typeof word === "string" && COMMAND_WORD.test(word) ? word : "[set]",
    );
  }
  if (typeof value === "boolean" || typeof value === "number") {
    return value;
  }
  return REPORTED_STRING_OPTIONS.has(name) && typeof value === "string"
    ? value
    : "[set]";
};

export const setOptions: (options: unknown) => void = (options) => {
  Sentry.setContext(
    "invoke-options",
    toReportedOptions((options ?? {}) as Record<string, unknown>),
  );
};

/**
 * A handler may resolve to an exit code, for commands whose result (not just
 * success or an error) decides it.
 */
export const wrapHandler = function wrapHandler_<T>(
  handler: (args: T) => Promise<void | number>,
  options: { structuredErrors?: boolean } = {},
): (args: T) => Promise<void> {
  return async (args: T) => {
    await handler(args)
      .then(async (exitCode) => {
        const currentSpan = Sentry.getActiveSpan();
        if (currentSpan) {
          currentSpan.setStatus({ code: 1 });
          currentSpan.end();
        }
        await Sentry.flush(SENTRY_FLUSH_TIMEOUT.toMillis());

        // This is required: otherwise the process will hang for a while,
        // presumably waiting on some setTimeout to trigger
        process.exit(typeof exitCode === "number" ? exitCode : 0);
      })
      .catch(async (error) => {
        const exitCode = reportHandlerError(error, {
          json:
            options.structuredErrors === true &&
            (args as { json?: boolean }).json === true,
        });
        const currentSpan = Sentry.getActiveSpan();
        if (currentSpan) {
          currentSpan.setStatus({ code: 2 });
          currentSpan.end();
        }
        await Sentry.flush(SENTRY_FLUSH_TIMEOUT.toMillis());

        // Don't display the help text which can obscure the error
        process.exit(exitCode);
      });
  };
};

const reportHandlerError = (
  rawError: unknown,
  { json }: { json: boolean },
): number => {
  if (isPromptForceClosed(rawError)) {
    return SIGINT_EXIT_CODE;
  }
  const logger = initLogger();
  const error = toCliUserErrorIfExpected(rawError);

  // User-facing errors: message already explains what to do, and the
  // failure is expected (no Sentry, no --help tip, no stack).
  if (error instanceof CliUserError) {
    logger[error.severity](error.message);
    if (json) {
      const fields = uploadFieldsFromError(error);
      if (error.outcome === "skipped" && error.reason) {
        printCiJson({
          outcome: "skipped",
          reason: error.reason as CiSkipReason,
          message: error.message,
          testRunId: null,
          status: null,
          ...fields,
        });
      } else {
        printCiJson({
          outcome: "failed",
          reason: (error.reason as CiFailureReason | undefined) ?? "usage",
          message: error.message,
          ...(error.testRunId ? { testRunId: error.testRunId } : {}),
          ...fields,
        });
      }
    }
    return error.exitCode;
  }

  const message = getErrorMessage(error);
  if (isFetchError(error)) {
    logger.error(error.message);
    if (
      error.response?.data &&
      error.response.data.error &&
      error.response.data.message
    ) {
      logger.error(error.response.data.message);
    }
    logger.debug(error);
  } else if (error instanceof Error) {
    logger.error(error.message);
    logger.debug(error);
  } else {
    logger.error(error);
  }
  if (json) {
    printCiJson({
      outcome: "failed",
      reason: classifyFailureReason(error),
      message,
      ...uploadFieldsFromError(error),
    });
  }
  logger.info("");
  logger.info(
    "Tip: run `meticulous <command> --help` for help on a particular command, or `meticulous --help` for a list of the available commands.",
  );
  Sentry.captureException(error);
  return 1;
};

/**
 * What a shell reports for a process killed by Ctrl-C (128 + SIGINT). A
 * cancelled prompt exits with it, without an error report: the user chose to stop.
 */
const SIGINT_EXIT_CODE = 130;

// A 401/403 from the Meticulous API client is explained by the client (why
// no credential was sent) or by which credential it rejected, so report it like
// any other user error. Other 401/403s (e.g. a presigned upload URL) are not
// tagged and stay unexpected.
const toCliUserErrorIfExpected = (error: unknown): unknown => {
  if (!isMissingCredentialsError(error) && !isRejectedCredentialsError(error)) {
    return error;
  }
  return (
    toAuthFailureCliUserError(error, {
      sourceDeploymentId: readCompletedUpload(error)?.sourceDeploymentId,
    }) ?? error
  );
};

const uploadFieldsFromError = (error: unknown): CiUploadFields => {
  if (error instanceof CliUserError) {
    return ciUploadFields({
      sourceDeploymentId: error.sourceDeploymentId,
      testRunUrl: error.testRunUrl,
    });
  }
  return ciUploadFields(readCompletedUpload(error) ?? {});
};

const getErrorMessage = (error: unknown): string => {
  if (isFetchError(error)) {
    return error.response?.data?.message ?? error.message;
  }
  return error instanceof Error ? error.message : String(error);
};

const classifyFailureReason = (error: unknown): CiFailureReason => {
  if (error instanceof OutOfDateCLIError) {
    return "cli_out_of_date";
  }
  if (isFetchError(error)) {
    const status = error.response?.status;
    return status === 401 || status === 403 ? "auth" : "remote";
  }
  const code = (error as NodeJS.ErrnoException | null)?.code;
  if (
    code === "ENOENT" ||
    code === "EACCES" ||
    code === "EPERM" ||
    code === "ENOTDIR"
  ) {
    return "environment";
  }
  return "unexpected";
};
