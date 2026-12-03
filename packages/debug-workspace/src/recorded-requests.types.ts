export interface RecordedRequest {
  _order?: number;
  startedDateTime?: string;
  _meticulousNetworkPatched?: string;
  request?: { url?: string; method?: string; postData?: { text?: string } };
  response?: {
    status?: number;
    content?: { text?: string; size?: number; encoding?: string };
  };
}

export interface SessionWithRequests {
  pollyHAR?: {
    pollyHAR?: Record<string, { log?: { entries?: RecordedRequest[] } }>;
  };
}

export interface NumberedRecording {
  /** 1-based position in the order the requests started: `#<number>`. */
  number: number;
  entry: RecordedRequest;
  recordingName: string;
}
