import type { SessionStats } from "../../atif/session-stats.types";
import type { TokenTotals } from "../../atif/token-totals";
import type { AtifStep, AtifTrajectory } from "../../types/atif.types";
import type {
  AntigravityConversation,
  AntigravitySessionConversations,
} from "../antigravity.types";

export interface AntigravitySessionInput extends AntigravitySessionConversations {
  /** Read from the working tree at upload time; the transcript doesn't record it. */
  gitBranch: string | null;
}

export interface ConvertedAntigravitySession {
  trajectory: AtifTrajectory;
  stats: SessionStats;
}

export interface ConvertedConversation {
  conversation: AntigravityConversation;
  trajectory: AtifTrajectory;
  totals: TokenTotals;
}

export interface BuiltAntigravitySteps {
  steps: AtifStep[];
  unconvertedStepTypes: string[];
}
