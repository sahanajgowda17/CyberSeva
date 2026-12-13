import React from "react";

export const LEVEL_LABELS = {
  critical: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low"
};

export function Pill({ level, children }) {
  const lv = level || "low";
  return (
    <span className={`pill lv-${lv}`}>
      {children || LEVEL_LABELS[lv] || lv}
    </span>
  );
}

export function Callout({ level = "low", title, children, action }) {
  return (
    <div className={`callout lv-${level}`}>
      <div className="callout-body">
        {title && <strong className="callout-title">{title}</strong>}
        <div className="callout-content">{children}</div>
      </div>
      {action && <div className="callout-action">{action}</div>}
    </div>
  );
}

export function Meter({ value = 0, level = "low", label }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div
      className={`meter lv-${level}`}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label || `Score ${pct} of 100`}
    >
      <span style={{ width: `${Math.max(pct, 3)}%` }} />
    </div>
  );
}

export function RichText({ text }) {
  const lines = String(text || "").split("\n");
  return (
    <div className="rich-text">
      {lines.map((line, i) => {
        const parts = line.split(/(\*\*[^*]+\*\*)/g);
        return (
          <React.Fragment key={i}>
            {parts.map((part, j) => {
              if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
                return <strong key={j}>{part.slice(2, -2)}</strong>;
              }
              return <React.Fragment key={j}>{part}</React.Fragment>;
            })}
            {i < lines.length - 1 && <br />}
          </React.Fragment>
        );
      })}
    </div>
  );
}
