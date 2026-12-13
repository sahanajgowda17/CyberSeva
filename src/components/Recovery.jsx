import React, { useState } from "react";
import { ArrowRight, Copy, Download, ExternalLink, PhoneCall } from "lucide-react";
import { buildActionPlan, generateComplaintDraft } from "../core/engine.js";
import { useVictim } from "../context/VictimContext.jsx";
import { RECOVERY_EXTRA } from "@/copy/index";
import { plainActionTitle } from "@/copy/plain";
import { PageHeader } from "@/components/ui/PageHeader";
import { FlowButton } from "@/components/ui/flow-button";
import { Meter } from "./ui/Primitives.jsx";

const INTAKE = [
  ["otp", "Did you share an OTP?"],
  ["apk", "Did you install an app from a link?"],
  ["screenShare", "Did you share your screen?"],
  ["docs", "Did you share ID documents?"],
  ["threats", "Is someone threatening you?"]
];

const REMINDERS = [
  "In 1 hour: call bank",
  "Tonight: check account",
  "Tomorrow: check complaint"
];

function shortLine(text) {
  const clean = String(text || "").trim();
  const words = clean.split(/\s+/);
  if (words.length <= 15) return { short: clean, rest: "" };
  return { short: words.slice(0, 14).join(" ") + "…", rest: clean };
}

function groupUrgency(task) {
  const w = String(task.when || "").toLowerCase();
  if (task.level === "critical" || w.includes("immediate") || w.includes("now")) return "now";
  if (task.level === "high" || w.includes("today")) return "today";
  return "later";
}

function downloadText(filename, content) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Recovery() {
  const { incident, updateIncident, recoveryDone, toggleRecoveryTask, navigate, lang, copy } = useVictim();
  const [selectedRems, setSelectedRems] = useState({});
  const [copyStatus, setCopyStatus] = useState(copy.recovery.copyTextBtn);

  const tasks = buildActionPlan(incident);
  const doneCount = tasks.filter(x => recoveryDone[x.id]).length;
  const pct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;
  const draft = generateComplaintDraft(incident);

  const nowTasks = tasks.filter(t => groupUrgency(t) === "now").slice(0, 3);
  const todayTasks = tasks.filter(t => groupUrgency(t) === "today");
  const laterTasks = tasks.filter(t => groupUrgency(t) === "later");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      setCopyStatus("Copied");
      setTimeout(() => setCopyStatus(copy.recovery.copyTextBtn), 1600);
    } catch {
      setCopyStatus("Press Ctrl+C");
    }
  };

  const renderTask = t => {
    const { short, rest } = shortLine(t.why || t.detail);
    return (
      <li key={t.id} className="card stack-xs">
        <label className="check-row-top">
          <input
            type="checkbox"
            checked={Boolean(recoveryDone[t.id])}
            onChange={() => toggleRecoveryTask(t.id)}
          />
          <strong>{plainActionTitle(t.id, t.title, lang)}</strong>
        </label>
        {short && <p className="small muted">{short}</p>}
        {rest && (
          <details className="secondary-panel">
            <summary className="small">{copy.common.how}</summary>
            <p className="small muted">{rest}</p>
          </details>
        )}
        {t.portal && (
          <div>
            <a className="btn ghost small" href={t.portal} target="_blank" rel="noopener noreferrer">
              <span>{t.portalLabel || "Open website"}</span>
              <span className="sr-only"> (opens in a new tab)</span>
              <ExternalLink size={14} aria-hidden="true" />
            </a>
          </div>
        )}
      </li>
    );
  };

  return (
    <section className="mod" aria-labelledby="recovery-title" lang={lang}>
      <PageHeader
        routeId="recovery"
        titleId="recovery-title"
        title={copy.recovery.title}
        intro={copy.recovery.intro}
      />

      {/* Top urgent card */}
      <div className="card lv-critical stack">
        <div className="risk-top">
          <div>
            <h2>{copy.recovery.topCallTitle}</h2>
            <p className="small muted">{copy.recovery.topCallSub}</p>
          </div>
          <FlowButton
            text={copy.common.call1930}
            href="tel:1930"
            variant="primary"
            size="md"
            icon={<PhoneCall size={18} aria-hidden="true" />}
          />
        </div>
        <a
          href="#second"
          className="small"
          onClick={e => {
            e.preventDefault();
            navigate("second");
          }}
        >
          {copy.recovery.secondScamLink}
        </a>
      </div>

      {/* Progress & Do now */}
      <div className="card stack">
        <div className="risk-top">
          <h2>{copy.recovery.doNowGroup}</h2>
          <span className="small tabular">{doneCount} of {tasks.length} steps done</span>
        </div>
        <Meter value={pct} level="low" label="Recovery progress" />
        <ul className="plain stack-xs">
          {nowTasks.map(renderTask)}
        </ul>

        {todayTasks.length > 0 && (
          <details className="secondary-panel">
            <summary className="small">
              {copy.recovery.todayGroup} ({todayTasks.length} steps)
            </summary>
            <ul className="plain stack-xs mt-2">{todayTasks.map(renderTask)}</ul>
          </details>
        )}

        {laterTasks.length > 0 && (
          <details className="secondary-panel">
            <summary className="small">
              {copy.recovery.laterGroup} ({laterTasks.length} steps)
            </summary>
            <ul className="plain stack-xs mt-2">{laterTasks.map(renderTask)}</ul>
          </details>
        )}
      </div>

      {/* Optional intake questions */}
      <details className="card secondary-panel">
        <summary className="small"><strong>{copy.recovery.whatHappened}</strong></summary>
        <div className="stack-xs mt-2">
          <div className="checks">
            {INTAKE.map(([k, label]) => {
              const checked = k === "threats" ? Boolean(incident.threats) : Boolean(incident.sharedItems[k]);
              return (
                <label key={k}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={e => {
                      const val = e.target.checked;
                      updateIncident(inc => {
                        if (k === "threats") inc.threats = val;
                        else inc.sharedItems[k] = val;
                      });
                    }}
                  />
                  <span>{label}</span>
                </label>
              );
            })}
          </div>
          <div className="row">
            <div>
              <label className="label" htmlFor="rAmt">{copy.recovery.amountLabel}</label>
              <input
                id="rAmt"
                type="number"
                min="0"
                value={incident.amountLost || ""}
                onChange={e => updateIncident(inc => { inc.amountLost = Number(e.target.value) || 0; })}
              />
            </div>
            <div>
              <label className="label" htmlFor="rRef">{copy.recovery.refLabel}</label>
              <input
                id="rRef"
                type="text"
                value={incident.txRef || ""}
                onChange={e => updateIncident(inc => { inc.txRef = e.target.value; })}
              />
            </div>
          </div>
        </div>
      </details>

      {/* Complaint ready */}
      <div className="card stack">
        <h2>{copy.recovery.complaintReady}</h2>
        <p className="small muted">{RECOVERY_EXTRA[lang].englishDraftNote}</p>
        <div className="row">
          <button type="button" className="btn" onClick={handleCopy}>
            <Copy size={16} aria-hidden="true" />
            <span>{copyStatus}</span>
          </button>
          <a
            className="btn ghost"
            href="https://cybercrime.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>{copy.recovery.openPortalBtn}</span>
            <span className="sr-only"> (opens in a new tab)</span>
            <ExternalLink size={16} aria-hidden="true" />
          </a>
          <button
            type="button"
            className="btn ghost"
            onClick={() => downloadText("cyberseva-complaint.txt", draft)}
          >
            <Download size={16} aria-hidden="true" />
            <span>{copy.recovery.downloadBtn}</span>
          </button>
        </div>

        <details className="secondary-panel">
          <summary className="small">{copy.recovery.previewSummary}</summary>
          <pre className="wrap-pre mt-2" lang="en">{draft}</pre>
        </details>
      </div>

      {/* Reminders */}
      <div className="card stack-xs">
        <span className="label">{copy.recovery.remindersTitle}</span>
        <div className="row">
          {REMINDERS.map(r => (
            <button
              key={r}
              type="button"
              className="chip-btn"
              aria-pressed={Boolean(selectedRems[r])}
              onClick={() => setSelectedRems(prev => ({ ...prev, [r]: !prev[r] }))}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="next-step-bar">
        <button type="button" className="btn ghost" onClick={() => navigate("timeline")}>
          <span>{copy.recovery.nextLabel}</span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
