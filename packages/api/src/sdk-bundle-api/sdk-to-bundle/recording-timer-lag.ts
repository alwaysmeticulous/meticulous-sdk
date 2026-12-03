/**
 * How late JavaScript timers ran on the recording page, over one stretch of
 * the recording (one recorder upload). A timer that fires late while
 * recording can take the app down a different path than replay, which runs
 * timers on time: a zero-delay timer that should have beaten a network
 * response loses the race, for example.
 *
 * The recorder schedules its own timer every `intervalMs` on the page's
 * native `setTimeout` and notes how late each one fires. It also notes the
 * browser's long animation frames (or long tasks where those aren't
 * supported), the main-thread work that makes timers late.
 *
 * All timestamps are real wall-clock epoch milliseconds, unaffected by any
 * clock the page itself sees.
 *
 * Only present on recordings that asked for it (Agent swarm, since ~Dec 2026).
 */
export interface RecordingTimerLag {
  /** Start of the stretch this covers. */
  startedAt: number;
  /** End of the stretch this covers. */
  endedAt: number;
  /** How often the probe timer was scheduled. */
  intervalMs: number;
  /** How late a probe timer must be to be listed in `lateTimers`. */
  lateThresholdMs: number;

  /** Probe timers that fired, late or not. */
  timerCount: number;
  /** Probe timers at least `lateThresholdMs` late, listed or not. */
  lateTimerCount: number;
  /** The latest any probe timer fired. */
  maxLagMs: number;
  /**
   * Late probe timers as `[dueAt, lagMs]`: when it was due and how much later
   * it fired. Capped, so it may list fewer than `lateTimerCount`.
   */
  lateTimers: Array<[dueAt: number, lagMs: number]>;

  /** The entry type `longTasks` holds. */
  longTaskType: "long-animation-frame" | "longtask" | "unsupported";
  /**
   * Long animation frames or long tasks that ended in this stretch. The first
   * stretch also includes those the browser buffered from before `startedAt`
   * (the page's load before the probe started).
   */
  longTaskCount: number;
  /** Their total duration. */
  longTaskTotalMs: number;
  /**
   * Long animation frames or long tasks as `[startedAt, durationMs,
   * blockingMs]`. `blockingMs` is how long it blocked input beyond 50 ms
   * (equal to `durationMs - 50` for long tasks). Capped, so it may list fewer
   * than `longTaskCount`. In the first stretch, `startedAt` can be before the
   * stretch's own `startedAt` (see `longTaskCount`).
   */
  longTasks: Array<[startedAt: number, durationMs: number, blockingMs: number]>;
}
