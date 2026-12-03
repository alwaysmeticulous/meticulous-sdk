/** What `context.json` reports per pair, so the agent knows where to look. */
export interface HeadVsBaseSummary {
  dir: string;
  logsDiffer: boolean | null;
  networkDiffers: boolean | null;
  eventsDiffer: boolean | null;
  /** Head and base replayed different copies of the session, e.g. one patched. */
  sessionsDiffer: boolean | null;
  replaySettingsDiffer: boolean | null;
  featureFlagOverrides: {
    head: Record<string, unknown> | null;
    base: Record<string, unknown> | null;
  } | null;
}

export type HeadVsBaseMap = Record<string, HeadVsBaseSummary>;

export interface Comparison {
  fileName: string;
  title: string;
  baseFile: string;
  headFile: string;
  normalize: (line: string) => string;
  /**
   * Entries that start at the same virtual time (e.g. parallel asset loads)
   * are listed in whichever order they happened to start, so they're compared
   * in content order instead.
   */
  orderWithinSameStart?: boolean;
}
