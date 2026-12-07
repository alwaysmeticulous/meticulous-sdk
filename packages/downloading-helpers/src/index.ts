export {
  sanitizeFilename,
  waitToAcquireLockOnFile,
} from "./file-downloads/local-data.utils";
export {
  DOWNLOADED_SCOPES_FILE_NAME,
  LEGACY_PREVIOUSLY_DOWNLOADED_FILE_NAME,
} from "./file-downloads/downloaded-scopes.utils";
export {
  ReplayHasNoArtifactsError,
  TestRunDataWithheldError,
  isReplayHasNoArtifactsError,
  isTestRunDataWithheldError,
} from "./errors";
export { downloadAppContainerLogs } from "./file-downloads/app-container-logs";
export {
  getOrFetchReplay,
  getOrFetchReplayArchive,
  DownloadScope,
  ReplayFileType,
  BestEffortFileType,
  ReplayArchiveOptions,
} from "./scripts/replays";
export {
  getOrFetchRecordedSession,
  getOrFetchRecordedSessionData,
  writeManifest,
  writeStructuredSessionData,
  type SessionsManifest,
  type WriteStructuredSessionOptions,
} from "./file-downloads/sessions";
export {
  getOrFetchTestRunData,
  type TestRunDownloadScope,
  DOWNLOAD_SCOPES as TEST_RUN_DOWNLOAD_SCOPES,
} from "./file-downloads/test-runs";
export { fetchAsset, checkIfAssetsOutdated } from "./scripts/replay-assets";
export { ensureReplayLogTextFiles } from "./file-downloads/replay-log-text-files";
export {
  downloadFile,
  downloadAndExtractFile,
  type DownloadFileOptions,
  streamDownloadAndExtractTar,
  streamDownloadAndExtractTarGz,
  type StreamDownloadAndExtractTarOptions,
  streamDownloadAndInflateTar,
  type StreamDownloadAndInflateTarOptions,
  type InflateTarDownloadStats,
} from "./file-downloads/download-file";
export { downloadAndUnzipJson } from "./file-downloads/download-and-unzip-json";
export { createPresignedUrlRetryConfig } from "./file-downloads/presigned-url-retry";
export {
  unzipNamedEntry,
  unzipSingleEntry,
  unzipSingleEntryToJson,
  unzipSingleEntryToString,
} from "./file-downloads/unzip-single-entry";
export {
  safeExtractZip,
  type SafeExtractZipOptions,
  type SkippedZipEntryReason,
} from "./file-downloads/safe-extract-zip";
export {
  createDownloadProgressBar,
  type DownloadProgressBar,
  type TrackedDownloadStream,
} from "./file-downloads/download-progress";
export { getReplayDir } from "./scripts/replays";
export {
  LEGACY_TIMELINE_JSON_FILE_NAME,
  TIMELINE_NDJSON_FILE_NAME,
  type ReplayTimelineFile,
  type ReplayTimelineFormat,
  forEachTimelineEntryInNdjsonFile,
  parseTimelineNdjson,
  readReplayTimelineFile,
  readReplayTimelineFileSync,
  readReplayTimelineFromDir,
  resolveReplayTimelineFile,
  timelineFormatForFileName,
} from "./file-downloads/replay-timeline";
