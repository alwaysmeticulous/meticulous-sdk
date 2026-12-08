export interface DetectedCompanionAssets {
  /** Which detector matched, for logs. */
  detector: "nextjs";
  /** Directory inside the image whose contents are served. */
  pathInImage: string;
  /** URL path the directory's contents are served under, e.g. `/_next/static`. */
  urlPath: string;
  /** Matched against request pathnames, as `--companionAssetsRegex` is. */
  regex: string;
}
