export interface ReplaySettingsComparison {
  /** Lines for `head-vs-base/<pair>/replay-settings.txt`. */
  lines: string[];
  /** Dotted paths of the settings that differ. */
  differingSettings: string[];
  headFlagOverrides: Record<string, unknown> | null;
  baseFlagOverrides: Record<string, unknown> | null;
}
