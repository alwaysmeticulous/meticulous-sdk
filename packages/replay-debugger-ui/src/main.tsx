import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ReplayDebugger } from "./components/replay-debugger/replay-debugger";
import "./style/global.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ReplayDebugger />
  </StrictMode>,
);
