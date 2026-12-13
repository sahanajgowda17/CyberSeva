import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { ErrorBoundary } from "./components/ErrorBoundary.jsx";
import "./styles/tailwind.generated.css";

function showFatalBanner(message) {
  const rootEl = document.getElementById("root");
  if (!rootEl || rootEl.childElementCount > 0) return;
  const wrap = document.createElement("div");
  wrap.style.cssText = "max-width:680px;margin:40px auto;padding:20px;font-family:system-ui,sans-serif;border:1px solid #B91C1C;border-left:4px solid #B91C1C;border-radius:8px;background:#FDF2F2;color:#111827";
  const h = document.createElement("h1");
  h.style.cssText = "font-size:18px;margin:0 0 8px";
  h.textContent = "CYBERSEVA failed to start";
  const p = document.createElement("p");
  p.style.cssText = "font-size:14px;margin:0 0 8px";
  p.textContent = "For urgent financial cyber fraud, call 1930 immediately or visit cybercrime.gov.in.";
  const pre = document.createElement("pre");
  pre.style.cssText = "font-size:12px;white-space:pre-wrap;margin:0";
  pre.textContent = String(message || "Unknown startup error");
  wrap.append(h, p, pre);
  rootEl.appendChild(wrap);
}

window.addEventListener("error", event => {
  console.error("CyberSeva window error:", event.error || event.message);
  showFatalBanner(event.error?.message || event.message);
});

window.addEventListener("unhandledrejection", event => {
  console.error("CyberSeva unhandled rejection:", event.reason);
  showFatalBanner(event.reason?.message || String(event.reason));
});

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <React.StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </React.StrictMode>
  );
}
