export interface ReplayableEvent {
  type: string;
  timeStamp: number;
  originalEventIndex?: number;
  [key: string]: unknown;
}
