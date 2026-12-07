import type { ReactNode, FunctionComponent } from "react";
import { useEffect, useState } from "react";
import {
  ReplayDebuggerContext,
  ReplayDebuggerState,
} from "./replay-debugger.context";

export const ReplayDebuggerProvider: FunctionComponent<{
  children?: ReactNode;
}> = ({ children }) => {
  const [state, setState] = useState<ReplayDebuggerState>({
    events: null,
    index: null,
    loading: true,
  });
  const dispatchEvent = window.__meticulous__replayDebuggerDispatchEvent;

  useEffect(() => {
    window.__meticulous__replayDebuggerSetState = setState;
    if (!dispatchEvent) {
      console.error("No dispatchEvent() function defined!");
      return;
    }
    void dispatchEvent("ready", null);
  }, []);

  if (!dispatchEvent) {
    return null;
  }

  return (
    <ReplayDebuggerContext.Provider value={{ state, dispatchEvent }}>
      {children}
    </ReplayDebuggerContext.Provider>
  );
};
