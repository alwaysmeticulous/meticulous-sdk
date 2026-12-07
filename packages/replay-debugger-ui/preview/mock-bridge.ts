import type { ReplayableEvent } from "../src/lib/event/event.types";
import type { DispatchEvent } from "../src/lib/replay-debugger/replay-debugger.context";

const sampleEvents: (ReplayableEvent & { target: string })[] = [
  { type: "focusin", timeStamp: 620, target: "#name" },
  { type: "pointerdown", timeStamp: 932, target: "#name" },
  { type: "pointerup", timeStamp: 1002, target: "#name" },
  { type: "keydown", timeStamp: 1470, target: "#name", key: "S" },
  { type: "input", timeStamp: 1475, target: "#name", value: "Sample project" },
  { type: "scroll", timeStamp: 2820, target: "window", scrollY: 240 },
  { type: "focusout", timeStamp: 3280, target: "#name" },
  { type: "pointerdown", timeStamp: 3660, target: "#save", clientX: 328 },
  { type: "pointercancel", timeStamp: 3740, target: "#save" },
  { type: "pointerdown", timeStamp: 4210, target: "#save", clientX: 328 },
  { type: "pointerup", timeStamp: 4290, target: "#save", clientX: 328 },
  { type: "click", timeStamp: 4295, target: "#save", clientX: 328 },
];

const events = new URLSearchParams(location.search).has("empty")
  ? []
  : sampleEvents.map((event, position) => ({
      ...event,
      originalEventIndex: 12 + position * 2,
    }));
let index = events.length ? 4 : 0;
let loading = false;

const publish = () => {
  window.__meticulous__replayDebuggerSetState?.({ events, index, loading });
};

const advanceTo = async (position: number) => {
  loading = true;
  publish();
  await new Promise<void>((resolve) => window.setTimeout(resolve, 300));
  // Restart at the beginning instead of closing the preview tab.
  index = position === events.length ? 0 : position;
  loading = false;
  publish();
};

const dispatch: DispatchEvent = async (
  type,
  data: { index?: number } | null,
) => {
  if (type === "ready") {
    publish();
    return;
  }
  if (loading || !events[index]) {
    return;
  }
  switch (type) {
    case "check-next-target":
      console.info("Preview event target:", events[index].target);
      break;
    case "play-next-event":
      await advanceTo(index + 1);
      break;
    case "set-index":
      if (data?.index != null && data.index > index && events[data.index]) {
        await advanceTo(data.index);
      }
      break;
  }
};

window.__meticulous__replayDebuggerDispatchEvent = dispatch;
