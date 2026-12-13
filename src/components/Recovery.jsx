import React, { useState } from "react";
import { Copy, ExternalLink } from "lucide-react";
import { GOV_PORTALS } from "../data/govDatasets.js";
import { buildActionPlan, generateComplaintDraft } from "../core/engine.js";
import { useVictim } from "../context/VictimContext.jsx";
import { Callout, Meter } from "./ui/Primitives.jsx";

const INTAKE = [
  ["moneyTransferred", "I transferred money"],
  ["otp", "I shared an OTP"],
  ["upiPin", "I entered my UPI PIN"],
  ["apk", "I installed an app or APK"],
  ["screenShare", "I shared my screen or allowed remote access"],
  ["docs", "I shared ID documents"],
  ["threats", "I am being threatened or blackmailed"]
];

const REMINDERS = [
  "In 1 hour: call the bank back",
  "Tonight: review account activity",
  "Tomorrow 10:00: check complaint status"
];

export function Recovery() {
  const { incident, updateIncident, recoveryDone, toggleRecoveryTask, navigate } = useVictim();
  const [selectedRems, setSelectedRems] = useState({});
  const [copyStatus, setCopyStatus] = useState("Copy draft");

  const tasks = buildActionPlan(incident);
  const doneCount = tasks.filter(x => recoveryDone[x.id]).length;
  const pct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;
  const draft = generateComplaintDraft(incident);
  const activeRemsCount = Object.values(selectedRems).filter(Boolean).length;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      setCopyStatus("Copied");
      setTimeout(() => setCopyStatus("Copy draft"), 1600);
    } catch {
      setCopyStatus("Press Ctrl+C");
    }
  };

  return (
    <section className="mod" aria-labelledby="recovery-title">
      <div>
        <div className="eyebrow">After fraud</div>
        <h1 id="recovery-title">Recovery assistant</h1>
        <p className="lede">
          Tell it what happened (or sync directly from the Incident Helpdesk). It returns a checklist in the order that matters, tracks what you finish, and drafts your complaint.
        </p>
      </div>

      <Callout level="critical" title="If money has left your account, call 1930 now and tell your bank">
        1930 is the national cyber financial fraud helpline. Speed matters, and recovery is never guaranteed.
      </Callout>

      <Callout
        level="high"
        title="Watch out for secondary recovery scams"
        action={
          <a
            className="btn ghost small"
            href="#second"
            onClick={e => { e.preventDefault(); navigate("second"); }}
          >
            Check a follow-up message
          </a>
        }
      >
        Fraudsters often contact victims later posing as a "cyber recovery cell" or lawyer asking for a processing fee. Never pay upfront to recover lost funds.
      </Callout>

      <div className="grid2">
        <div className="card stack">
          <h2>What happened</h2>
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

          <div className="grid2">
            <div>
              <label className="label" htmlFor="rAmt">Amount lost (₹)</label>
              <input
                type="number"
                id="rAmt"
                min="0"
                value={incident.amountLost || 0}
                onChange={e => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  updateIncident(inc => {
                    inc.amountLost = val;
                    if (val > 0) inc.sharedItems.moneyTransferred = true;
                  });
                }}
              />
            </div>
            <div>
              <label className="label" htmlFor="rRef">Transaction reference</label>
              <input
                type="text"
                id="rRef"
                spellCheck={false}
                value={incident.txRef}
                onChange={e => updateIncident(inc => { inc.txRef = e.target.value; })}
              />
            </div>
          </div>
        </div>

        <div className="card stack">
          <div className="risk-top">
            <h2>Your checklist</h2>
            <span className="small muted tabular">{doneCount} of {tasks.length} done</span>
          </div>
          <Meter value={pct} level="low" label={`${doneCount} of ${tasks.length} checklist items completed`} />
          <div className="tasks">
            {tasks.map(x => {
              const isDone = Boolean(recoveryDone[x.id]);
              const portal = x.portalKey ? GOV_PORTALS[x.portalKey] : null;
              return (
                <label key={x.id} className={`task${isDone ? " done" : ""} lv-${x.lv}`}>
                  <input
                    type="checkbox"
                    checked={isDone}
                    onChange={() => toggleRecoveryTask(x.id)}
                  />
                  <span className="task-body">
                    <span className="task-head">
                      <span className="tt">{x.title}</span>
                      <span className={`when lv-${x.lv}`}>{x.whenLabel}</span>
                    </span>
                    <span className="small muted">{x.detail}</span>
                    {portal && (
                      <span className="task-portal">
                        <a href={portal.url} target="_blank" rel="noopener noreferrer">
                          {portal.name} <ExternalLink size={12} strokeWidth={1.5} />
                        </a>
                      </span>
                    )}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid2">
        <div className="card stack">
          <div className="risk-top">
            <h2>Complaint draft</h2>
            <button type="button" className="btn ghost small" onClick={handleCopy}>
              <Copy size={16} strokeWidth={1.5} />
              <span>{copyStatus}</span>
            </button>
          </div>
          <p className="muted small">
            Review and correct it before you file it on{" "}
            <a href="https://cybercrime.gov.in" target="_blank" rel="noopener noreferrer">cybercrime.gov.in</a>.
          </p>
          <pre className="draft">{draft}</pre>
        </div>

        <div className="card stack">
          <h2>Reminders</h2>
          <p className="muted small">
            Pick the follow-ups you want. The full product asks permission first and sends them as notifications.
          </p>
          <div className="row">
            {REMINDERS.map((r, i) => (
              <button
                key={i}
                type="button"
                className="chip-btn"
                aria-pressed={Boolean(selectedRems[i])}
                onClick={() => setSelectedRems(prev => ({ ...prev, [i]: !prev[i] }))}
              >
                {r}
              </button>
            ))}
          </div>
          {activeRemsCount > 0 && (
            <p className="small muted" aria-live="polite">
              {activeRemsCount} reminder{activeRemsCount > 1 ? "s" : ""} chosen. This prototype does not send notifications.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
