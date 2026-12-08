import { initLogger, logNotice } from "@alwaysmeticulous/common";
import type {
  UploadContainerAndTriggerTestRunOptions,
  UploadAndTriggerTestRunResult,
} from "./types";
import { uploadContainer } from "./upload-container";
import {
  describeGitHubRateLimitRetry,
  getGitHubDelayedRetrySkipReason,
} from "./github-rate-limit-retry";

export const uploadContainerAndTriggerTestRun = async ({
  apiToken,
  localImageTag,
  commitSha,
  waitForBase,
  containerPort,
  containerEnv,
  containerHealthCheckEndpoint,
  companionAssets,
  autoDetectCompanionAssets,
  projectId,
  debugContext,
}: UploadContainerAndTriggerTestRunOptions): Promise<UploadAndTriggerTestRunResult> => {
  const logger = initLogger();

  const result = await uploadContainer({
    apiToken,
    localImageTag,
    commitSha,
    waitForBase,
    containerPort,
    containerEnv,
    containerHealthCheckEndpoint,
    ...(companionAssets ? { companionAssets } : {}),
    ...(autoDetectCompanionAssets != null ? { autoDetectCompanionAssets } : {}),
    ...(projectId ? { projectId } : {}),
    ...(debugContext ? { debugContext } : {}),
  });

  let skipReason: UploadAndTriggerTestRunResult["skipReason"];
  let skipMessage: string | undefined;
  if (result.testRun) {
    const organizationName = encodeURIComponent(
      result.testRun.project.organization.name,
    );
    const projectName = encodeURIComponent(result.testRun.project.name);
    const testRunUrl = `https://app.meticulous.ai/projects/${organizationName}/${projectName}/test-runs/${result.testRun.id}`;
    logNotice(`Test run triggered: ${testRunUrl}`);
  } else if (result.commentsDisabledForAuthor) {
    skipReason = "comments_disabled_for_author";
    skipMessage =
      result.message ??
      "Test run skipped because CI comments and checks are disabled for this pull request author.";
    logger.info(skipMessage);
  } else if (result.githubRateLimitRetryScheduled) {
    skipReason = getGitHubDelayedRetrySkipReason(
      result.githubServerErrorRetryScheduled,
    );
    skipMessage = describeGitHubRateLimitRetry(
      result.message,
      result.githubServerErrorRetryScheduled,
    );
    logNotice(skipMessage);
  } else {
    throw new Error(`${result.message ?? "Test run was not created"}`);
  }

  return {
    testRun: result.testRun ?? null,
    ...(skipReason ? { skipReason } : {}),
    ...(skipMessage ? { message: skipMessage } : {}),
  };
};
