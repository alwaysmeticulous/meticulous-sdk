import type { FunctionComponent } from "react";
import { useState } from "react";
import logomark from "../../assets/meticulous-mark.svg?inline";
import { cx } from "../../utils/cx";
import { useReplayDebuggerContext } from "../../lib/replay-debugger/replay-debugger.context";
import { ReplayDebuggerProvider } from "../../lib/replay-debugger/replay-debugger.provider";
import { DebuggerButton } from "./debugger-button";
import { EventTimeline } from "./event-timeline";
import { ChevronRightIcon, CursorArrowRaysIcon, PlayIcon } from "./icons";
import { JsonPanel } from "./json-panel";

export const ReplayDebugger: FunctionComponent = () => (
  <ReplayDebuggerProvider>
    <ReplayWorkspace />
  </ReplayDebuggerProvider>
);

const ReplayWorkspace: FunctionComponent = () => {
  const { state, dispatchEvent } = useReplayDebuggerContext();
  const { events, index, loading } = state;
  const currentEvent = index == null ? undefined : events?.[index];
  const status = !events
    ? "Waiting for replay"
    : loading
      ? "Replaying"
      : events.length === 0
        ? "No events"
        : "Paused";

  return (
    <main className="mx-auto flex h-dvh max-w-7xl flex-col overflow-clip bg-base-100 xl:border-x xl:border-zinc-800">
      <header className="shrink-0 border-b border-zinc-800 bg-base-200">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 pt-4 pb-3.5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <img src={logomark} alt="" width={16} height={18} />
            <h1 className="text-lg/6 font-medium text-zinc-50">
              Replay debugger
            </h1>
          </div>
          <span
            role="status"
            className="flex items-center gap-1.5 text-xs text-zinc-350"
          >
            <span
              aria-hidden="true"
              className={cx(
                "size-1.5 rounded-full",
                status === "Replaying" ? "bg-indigo-400" : "bg-zinc-450",
              )}
            />
            {status}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2 px-4 pb-4 sm:px-5">
          <DebuggerButton
            variant="primary"
            disabled={loading || !currentEvent}
            onClick={() => void dispatchEvent("play-next-event", null)}
          >
            <PlayIcon className="size-4 shrink-0" />
            Play next event
          </DebuggerButton>
          <DebuggerButton
            disabled={loading || !currentEvent}
            onClick={() => void dispatchEvent("check-next-target", null)}
            title="Log the next event target in your terminal"
          >
            <CursorArrowRaysIcon className="size-4 shrink-0" />
            Check next event target
          </DebuggerButton>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col md:grid md:grid-cols-[minmax(19rem,2fr)_minmax(0,3fr)]">
        <EventTimeline />
        <section
          aria-labelledby="event-data-heading"
          tabIndex={0}
          className="min-h-0 max-h-[42%] min-w-0 shrink-0 overflow-y-auto overscroll-contain scroll-pt-11 border-t border-zinc-800 focus-visible:-outline-offset-2 md:max-h-none md:border-t-0 md:border-l"
        >
          <div className="sticky top-0 flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1 bg-base-200 px-4 py-2 sm:px-5">
            <h2 id="event-data-heading" className="text-sm font-medium">
              Event data
            </h2>
            {currentEvent && (
              <span className="font-mono text-xs text-zinc-400">JSON</span>
            )}
          </div>
          {currentEvent ? (
            <JsonPanel value={currentEvent} />
          ) : (
            <p className="px-4 py-5 text-[13px] text-zinc-400 sm:px-5">
              {events
                ? "There is no next event to inspect."
                : "Event data will appear when the replay is ready."}
            </p>
          )}
          <DebuggerState />
        </section>
      </div>
    </main>
  );
};

const DebuggerState: FunctionComponent = () => {
  const { state } = useReplayDebuggerContext();
  const [expanded, setExpanded] = useState(false);

  return (
    <details
      className="group border-y border-zinc-800"
      onToggle={(event) => setExpanded(event.currentTarget.open)}
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 bg-base-200 px-4 text-[13px] text-zinc-300 hover:bg-base-300 focus-visible:-outline-offset-2 sm:px-5">
        <ChevronRightIcon className="size-4 text-zinc-400 group-open:rotate-90" />
        Replay debugger state
      </summary>
      {expanded && <JsonPanel value={state} />}
    </details>
  );
};
