/**
 * Turns the run getter's processing message, polled while the run goes on,
 * into a few progress lines. The message is the only progress the getter
 * gives before the run ends: it names the run's status and, once the plan
 * exists, `(done/total cases done)`. An unrecognised message prints nothing.
 */
export const createRunProgressNotices = ({
  parallelism,
  notice,
}: {
  parallelism: number;
  notice: (line: string) => void;
}): ((processingMessage: string) => void) => {
  let planningShown = false;
  let shown: { done: number; total: number } | null = null;
  return (processingMessage) => {
    const counts = parseCaseCounts(processingMessage);
    if (counts == null) {
      if (
        !planningShown &&
        shown == null &&
        / is running\b/.test(processingMessage)
      ) {
        planningShown = true;
        notice("Planning tests…");
      }
      return;
    }
    if (shown == null) {
      notice(
        `Planned ${counts.total} ${plural(counts.total, "flow")}. ${
          counts.total > parallelism
            ? `Running up to ${parallelism} at a time…`
            : "Running them…"
        }`,
      );
      shown = { done: 0, total: counts.total };
    }
    if (counts.done !== shown.done || counts.total !== shown.total) {
      shown = counts;
      notice(
        `${counts.done} of ${counts.total} ${plural(counts.total, "flow")} done.`,
      );
    }
  };
};

const parseCaseCounts = (
  message: string,
): { done: number; total: number } | null => {
  const match = /\((\d+)\/(\d+) cases done\)/.exec(message);
  if (match == null) {
    return null;
  }
  const done = Number(match[1]);
  const total = Number(match[2]);
  return total > 0 && done <= total ? { done, total } : null;
};

const plural = (count: number, noun: string): string =>
  count === 1 ? noun : `${noun}s`;
