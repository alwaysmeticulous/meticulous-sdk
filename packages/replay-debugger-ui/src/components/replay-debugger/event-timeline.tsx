import type { FunctionComponent } from "react";
import { useLayoutEffect, useRef } from "react";
import { useReplayDebuggerContext } from "../../lib/replay-debugger/replay-debugger.context";
import { cx } from "../../utils/cx";
import { formatDuration, toIsoDuration } from "../../utils/format-duration";
import { DebuggerButton } from "./debugger-button";
import {
  ArrowDownTrayIcon,
  ArrowUpTrayIcon,
  ArrowsUpDownIcon,
  CursorArrowRaysIcon,
  CursorArrowRippleIcon,
  FingerPrintIcon,
  PencilSquareIcon,
  PlayIcon,
  StopBeforeIcon,
  StopIcon,
} from "./icons";

export const EventTimeline: FunctionComponent = () => {
  const { state, dispatchEvent } = useReplayDebuggerContext();
  const { events, index, loading } = state;
  const listRef = useRef<HTMLOListElement>(null);
  const currentRowRef = useRef<HTMLLIElement>(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    const row = currentRowRef.current;
    if (!list || !row) {
      return;
    }

    // Keep the current row in view without scrolling the surrounding workspace.
    revealRow(list, row);

    let previousHeight = list.clientHeight;
    const observer = new ResizeObserver(() => {
      const height = list.clientHeight;
      const rowBottom = row.offsetTop + row.offsetHeight;
      // Only follow the current event if shrinking the list hid a visible row.
      if (
        height < previousHeight &&
        row.offsetTop >= list.scrollTop &&
        rowBottom <= list.scrollTop + previousHeight
      ) {
        revealRow(list, row);
      }
      previousHeight = height;
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, [events, index]);

  return (
    <section
      aria-labelledby="user-events-heading"
      className="flex min-h-0 min-w-0 flex-1 flex-col"
    >
      <div className="flex min-h-11 shrink-0 items-center gap-2 bg-base-200 px-4 sm:px-5">
        <h2 id="user-events-heading" className="text-sm font-medium">
          User events
        </h2>
        {events != null && (
          <span className="font-mono text-xs tabular-nums text-zinc-400">
            {events.length.toLocaleString()}
          </span>
        )}
      </div>
      {events?.length ? (
        <ol
          ref={listRef}
          role="list"
          aria-labelledby="user-events-heading"
          tabIndex={0}
          className="relative min-h-0 flex-auto divide-y divide-zinc-800/70 overflow-y-auto overscroll-contain focus-visible:-outline-offset-2"
        >
          {events.map((event, position) => {
            const isCurrent = position === index;
            const isUpcoming = index != null && position > index;
            const eventNumber = event.originalEventIndex ?? position;

            return (
              <li
                key={position}
                ref={isCurrent ? currentRowRef : undefined}
                aria-current={isCurrent ? "step" : undefined}
                className={cx(
                  "grid min-h-10 grid-cols-[auto_minmax(0,1fr)_auto_2rem] items-center gap-x-2 px-4 sm:px-5",
                  isCurrent && "bg-primary-selected",
                )}
              >
                <EventIcon type={event.type} current={isCurrent} />
                <span className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 py-1 text-[13px] leading-4">
                  <span className="truncate" title={event.type}>
                    {event.type}
                  </span>
                  <span className="font-mono text-xs text-zinc-400">
                    #{eventNumber}
                  </span>
                </span>
                <time
                  dateTime={toIsoDuration(event.timeStamp)}
                  className="font-mono text-xs tabular-nums text-zinc-400"
                >
                  {formatDuration(event.timeStamp)}
                </time>
                {(isCurrent || isUpcoming) && (
                  <DebuggerButton
                    variant="ghost"
                    disabled={loading}
                    aria-label={`${isCurrent ? "Play" : "Stop before"} event #${eventNumber}`}
                    title={
                      isCurrent
                        ? `Play event #${eventNumber}`
                        : `Play earlier events and stop before event #${eventNumber}`
                    }
                    onClick={() =>
                      void (isCurrent
                        ? dispatchEvent("play-next-event", null)
                        : dispatchEvent("set-index", { index: position }))
                    }
                  >
                    {isCurrent ? (
                      <PlayIcon className="size-4" />
                    ) : (
                      <StopBeforeIcon className="size-4" />
                    )}
                  </DebuggerButton>
                )}
              </li>
            );
          })}
          <li className="flex min-h-10 items-center gap-2 px-4 text-[13px] text-zinc-400 sm:px-5">
            <StopIcon className="size-4" />
            End of replay
          </li>
        </ol>
      ) : (
        <p className="px-4 py-5 text-[13px] text-zinc-400 sm:px-5">
          {events
            ? "This replay has no user events."
            : "User events will appear when the replay is ready."}
        </p>
      )}
    </section>
  );
};

const revealRow = (list: HTMLOListElement, row: HTMLLIElement): void => {
  const rowTop = row.offsetTop;
  const rowBottom = rowTop + row.offsetHeight;
  if (rowTop < list.scrollTop) {
    list.scrollTop = rowTop;
  } else if (rowBottom > list.scrollTop + list.clientHeight) {
    list.scrollTop = rowBottom - list.clientHeight;
  }
};

const EventIcon: FunctionComponent<{ type: string; current: boolean }> = ({
  type,
  current,
}) => {
  const Icon = getEventIcon(type);

  return (
    <span
      aria-hidden="true"
      className={cx(
        "flex size-4 items-center justify-center",
        current ? "text-indigo-200" : "text-zinc-400",
      )}
    >
      {Icon ? (
        <Icon className="size-4" />
      ) : (
        <span className="size-1.5 rounded-full bg-current" />
      )}
    </span>
  );
};

const getEventIcon = (type: string) => {
  switch (type) {
    case "scroll":
      return ArrowsUpDownIcon;
    case "focusin":
    case "focus":
      return ArrowDownTrayIcon;
    case "focusout":
    case "blur":
      return ArrowUpTrayIcon;
    case "tap":
    case "click":
    case "mousedown":
    case "mouseup":
    case "pointerdown":
    case "pointerup":
      return CursorArrowRaysIcon;
    case "mouseenter":
    case "mouseleave":
    case "pointerenter":
    case "pointerleave":
    case "pointerover":
    case "pointerout":
    case "pointermove":
    case "pointerrawupdate":
    case "pointercancel":
    case "gotpointercapture":
    case "lostpointercapture":
      return CursorArrowRippleIcon;
    case "touchstart":
    case "touchend":
    case "touchmove":
    case "touchcancel":
      return FingerPrintIcon;
    case "keypress":
    case "keydown":
    case "keyup":
    case "input":
      return PencilSquareIcon;
    default:
      return null;
  }
};
