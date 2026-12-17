import React, { Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import { ErrorBoundary, Fallback } from "./ui/Fallback.jsx";
import { webglSupported } from "./webgl.js";
import "./styles.css";

// The game (and three.js) loads only when WebGL works, so the help page stays small.
const App = lazy(() => import("./App.jsx").then((m) => ({ default: m.App })));

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {webglSupported() ? <ErrorBoundary><Suspense fallback={null}><App /></Suspense></ErrorBoundary> : <Fallback reason="webgl" />}
  </React.StrictMode>,
);

// Offline play in production builds (the dev server would cache modules it means to hot-reload).
if (import.meta.env.PROD && typeof navigator !== "undefined" && "serviceWorker" in navigator) {
  window.addEventListener("load", () => { navigator.serviceWorker.register("./sw.js").catch(() => {}); });
}
