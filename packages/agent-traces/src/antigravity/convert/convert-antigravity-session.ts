import { computeActivityStats } from "../../atif/activity-stats";
import { buildLeafTrajectory } from "../../atif/build-leaf-trajectory";
import { linkSubagentToToolCall } from "../../atif/link-subagent";
import { titleFromPrompt } from "../../atif/title-from-prompt";
import {
  addTokenTotals,
  countModels,
  sumStepTokens,
} from "../../atif/token-totals";
import type { AtifExtra, AtifTrajectory } from "../../types/atif.types";
import type { AntigravityConversation } from "../antigravity.types";
import { antigravityToolCallId } from "../pair-antigravity-tool-calls";
import { buildAntigravitySteps } from "./build-antigravity-steps";
import type {
  AntigravitySessionInput,
  ConvertedAntigravitySession,
  ConvertedConversation,
} from "./convert-antigravity.types";
import { workspaceUriToPath } from "./workspace-uri-to-path";

const ANTIGRAVITY_AGENT_NAME = "antigravity";

/**
 * Converts a root conversation and its subagent conversations into one ATIF
 * document: subagents are embedded flat in `subagent_trajectories` (even
 * when nested) and referenced from the `invoke_subagent` call that spawned
 * them.
 */
export const convertAntigravitySession = (
  { root, subagents, gitBranch }: AntigravitySessionInput,
  converterVersion: string,
): ConvertedAntigravitySession => {
  const sessionId = root.conversationId;
  const main = convertConversation(sessionId, root, null, {});
  const children = subagents.map((conversation) =>
    convertConversation(sessionId, conversation, conversation.conversationId, {
      parent_conversation_id:
        conversation.descriptor?.parentConversationId ?? null,
      agent_type:
        conversation.descriptor?.typeName ??
        conversation.summary?.agentName ??
        null,
      role: conversation.descriptor?.role ?? null,
    }),
  );
  linkSubagents(sessionId, [main, ...children], children);

  const all = [main, ...children];
  const allTrajectories = all.map(({ trajectory }) => trajectory);
  const totals = all.map((c) => c.totals).reduce(addTokenTotals);
  const cwd = workspaceUriToPath(root.summary?.workspaceUris[0] ?? null);
  const title =
    root.summary?.title ?? titleFromPrompt(firstPrompt(main.trajectory));
  const trajectory: AtifTrajectory = {
    ...main.trajectory,
    notes:
      `Converted from Antigravity's conversation transcripts by meticulous-agent-traces ${converterVersion}. ` +
      "Timestamps have second precision, tool calls cancelled before running have no result, " +
      "and Antigravity does not record its version in the transcript. " +
      "final_metrics totals include every embedded subagent trajectory; total_steps counts root steps only.",
    final_metrics: {
      total_prompt_tokens: totals.promptTokens,
      total_completion_tokens: totals.completionTokens,
      total_cached_tokens: totals.cachedTokens,
      total_steps: main.trajectory.steps.length,
      extra: {
        includes_subagent_trajectories: true,
        total_cache_creation_tokens: totals.cacheCreationTokens,
        total_steps_including_subagents: allTrajectories.reduce(
          (sum, t) => sum + t.steps.length,
          0,
        ),
      },
    },
    extra: {
      ...main.trajectory.extra,
      cwd,
      gitBranch,
      title,
      workspace_count: root.summary?.workspaceUris.length ?? 0,
    },
    ...(children.length > 0
      ? { subagent_trajectories: children.map((c) => c.trajectory) }
      : {}),
  };
  const timestamps = [root, ...subagents]
    .flatMap(({ transcript }) =>
      transcript.lines.flatMap((line) => line.createdAt ?? []),
    )
    .sort();
  return {
    trajectory,
    stats: {
      cwd,
      gitBranch,
      gitBranches: gitBranch ? [gitBranch] : [],
      pullRequests: [],
      agentVersion: null,
      entrypoint: null,
      permissionModes: [],
      title,
      models: countModels(allTrajectories).map(([model]) => model),
      startedAt: timestamps[0] ?? null,
      endedAt: timestamps.at(-1) ?? null,
      stepCount: main.trajectory.steps.length,
      subagentCount: children.length,
      totals,
      reportedCostUsd: null,
      activity: computeActivityStats(trajectory, allTrajectories),
    },
  };
};

const convertConversation = (
  sessionId: string,
  conversation: AntigravityConversation,
  trajectoryId: string | null,
  extra: AtifExtra,
): ConvertedConversation => {
  const { steps, unconvertedStepTypes } = buildAntigravitySteps(
    conversation.conversationId,
    conversation.transcript.lines,
  );
  const totals = sumStepTokens(steps);
  const { malformedLineCount } = conversation.transcript;
  return {
    conversation,
    totals,
    trajectory: buildLeafTrajectory({
      sessionId,
      trajectoryId,
      agentName: ANTIGRAVITY_AGENT_NAME,
      agentVersion: "unknown",
      steps,
      totals,
      extra: {
        ...extra,
        ...(unconvertedStepTypes.length > 0
          ? { unconverted_step_types: unconvertedStepTypes }
          : {}),
        ...(malformedLineCount > 0
          ? { malformed_line_count: malformedLineCount }
          : {}),
      },
    }),
  };
};

/** Links each subagent to the `invoke_subagent` call in its parent that spawned it. */
const linkSubagents = (
  sessionId: string,
  conversations: ConvertedConversation[],
  children: ConvertedConversation[],
) => {
  const byId = new Map(
    conversations.map((c) => [c.conversation.conversationId, c]),
  );
  for (const child of children) {
    const descriptor = child.conversation.descriptor;
    const parent = descriptor && byId.get(descriptor.parentConversationId);
    if (!parent || descriptor.spawnStepIndex === null) {
      continue;
    }
    linkSubagentToToolCall(
      [parent.trajectory],
      antigravityToolCallId(
        descriptor.parentConversationId,
        descriptor.spawnStepIndex,
      ),
      {
        trajectory_id: child.conversation.conversationId,
        session_id: sessionId,
        extra: { agent_type: descriptor.typeName },
      },
    );
  }
};

const firstPrompt = (trajectory: AtifTrajectory): string | null => {
  const step = trajectory.steps.find(
    (candidate) =>
      candidate.source === "user" &&
      candidate.extra?.["origin_kind"] === undefined,
  );
  return typeof step?.message === "string" ? step.message : null;
};
