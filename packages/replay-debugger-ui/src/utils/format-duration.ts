/** `mm:ss.SSS`, where minutes keep counting past 59 (e.g. 62:03.004). */
export const formatDuration = (millis: number): string => {
  const totalMillis = Math.floor(millis);
  const minutes = Math.floor(totalMillis / 60_000);
  const seconds = Math.floor((totalMillis % 60_000) / 1000);
  const ms = totalMillis % 1000;
  return `${pad(minutes, 2)}:${pad(seconds, 2)}.${pad(ms, 3)}`;
};

/** ISO 8601 duration for a `<time dateTime>` attribute, e.g. `PT65.432S`. */
export const toIsoDuration = (millis: number): string =>
  `PT${Math.round(millis) / 1000}S`;

const pad = (value: number, length: number) =>
  String(value).padStart(length, "0");
