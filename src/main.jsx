import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.jsx";
import { ErrorBoundary, Fallback } from "./ui/Fallback.jsx";
import { webglSupported } from "./webgl.js";
import "./styles.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {webglSupported() ? <ErrorBoundary><App /></ErrorBoundary> : <Fallback reason="webgl" />}
  </React.StrictMode>,
);

// Offline play in production builds (the dev server would cache modules it means to hot-reload).
if (import.meta.env.PROD && typeof navigator !== "undefined" && "serviceWorker" in navigator) {
  window.addEventListener("load", () => { navigator.serviceWorker.register("./sw.js").catch(() => {}); });
}
