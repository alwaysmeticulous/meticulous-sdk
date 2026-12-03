import { createHash } from "crypto";

// The replay cuts long bodies in the timeline to their start plus this marker,
// with an md5 of the rest. Keep in sync with the replay's
// `buildTruncationMarker`, which this published package can't import.
const TRUNCATED_BODY =
  /^([\s\S]*)\.\.\. \(truncated, remainder has md5 hash '([0-9a-f]{32})'\)$/;

interface ResponseLike {
  response?: { content?: { text?: string; encoding?: string } };
}

/**
 * The full body of the response a replay served: the timeline's copy when it
 * wasn't cut short, otherwise the recording's, but only if it is exactly what
 * was served (same start, md5 of the rest), since the replay can rewrite a
 * recording before serving it.
 */
export const resolveServedResponseText = (
  served: ResponseLike,
  recording: ResponseLike | undefined,
): string | undefined => {
  const servedText = getText(served);
  if (servedText == null) {
    return undefined;
  }
  const truncated = TRUNCATED_BODY.exec(servedText);
  if (truncated == null) {
    return servedText;
  }
  const [, start, remainderHash] = truncated;
  const recordedText = recording == null ? undefined : getText(recording);
  if (
    recordedText == null ||
    !recordedText.startsWith(start) ||
    createHash("md5").update(recordedText.slice(start.length)).digest("hex") !==
      remainderHash
  ) {
    return undefined;
  }
  return recordedText;
};

const getText = (entry: ResponseLike): string | undefined => {
  const content = entry.response?.content;
  return content?.encoding === "base64" ? undefined : content?.text;
};
