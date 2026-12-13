import React, { useState } from "react";
import { ArrowRight, Copy, ExternalLink } from "lucide-react";
import { analyze, secondScam } from "../core/engine.js";
import { useVictim } from "../context/VictimContext.jsx";
import { EN_COPY } from "@/copy/en";
import { PLAIN_CATEGORIES, PLAIN_SHARED_ITEMS } from "@/copy/plain";
import { PageHeader } from "@/components/ui/PageHeader";

const mins = e =>
  (e.day || 1) * 1440 +
  Number(String(e.time || "12:00").slice(0, 2)) * 60 +
  Number(String(e.time || "12:00").slice(3, 5));

export function Timeline() {
  const { incident, updateIncident } = useVictim();

  const [showAdd, setShowAdd] = useState(false);
  const [evType, setEvType] = useState("SMS");
  const [evDay, setEvDay] = useState("1");
  const [evTime, setEvTime] = useState("12:00");
  const [evFrom, setEvFrom] = useState("");
  const [evText, setEvText] = useState("");
  const [error, setError] = useState("");
  const [copyStatus, setCopyStatus] = useState(EN_COPY.timeline.copyPoliceBtn);

  const EV = [...(incident.reportedEvents || [])].sort((a, b) => mins(a) - mins(b));
  const senders = new Set(EV.map(e => e.from).filter(Boolean)).size || 1;
  const catLabel = PLAIN_CATEGORIES[incident.primaryCategory] || "suspicious scam";

  const sharedList = [];
  if (incident.sharedItems?.otp) sharedList.push(PLAIN_SHARED_ITEMS.otp);
  if (incident.sharedItems?.upiPin) sharedList.push(PLAIN_SHARED_ITEMS.upiPin);
  if (incident.sharedItems?.apk) sharedList.push(PLAIN_SHARED_ITEMS.apk);
  if (incident.sharedItems?.screenShare) sharedList.push(PLAIN_SHARED_ITEMS.screenShare);
  if (incident.sharedItems?.docs) sharedList.push(PLAIN_SHARED_ITEMS.docs);

  const handleAdd = e => {
    e.preventDefault();
    if (!evText.trim()) {
      setError("Write what happened first.");
      return;
    }
    setError("");
    updateIncident(inc => {
      inc.reportedEvents.push({
        day: Number(evDay) || 1,
        time: evTime || "12:00",
        type: evType,
        from: evFrom.trim() || "Unknown",
        text: evText.trim()
      });
    });
    setEvText("");
    setEvFrom("");
    setShowAdd(false);
  };

  const handleCopyPolice = async () => {
    const lines = EV.map(
      item => `Day ${item.day || 1}, ${item.time || "12:00"} (${item.type} - ${item.from}): ${item.text}`
    ).join("\n");
    try {
      await navigator.clipboard.writeText(lines);
      setCopyStatus("Copied");
      setTimeout(() => setCopyStatus(EN_COPY.timeline.copyPoliceBtn), 1600);
    } catch {
      setCopyStatus("Press Ctrl+C");
    }
  };

  return (
    <section className="mod" aria-labelledby="timeline-title">
      <PageHeader
        routeId="timeline"
        titleId="timeline-title"
        title={EN_COPY.timeline.title}
        intro={EN_COPY.timeline.intro}
      />

      {EV.length === 0 ? (
        <div className="card stack">
          <h2>{EN_COPY.timeline.emptyTitle}</h2>
          <div>
            <button type="button" className="btn" onClick={() => setShowAdd(v => !v)}>
              {EN_COPY.timeline.addBtn}
            </button>
          </div>
          <div className="stack-xs">
            <span className="label">{EN_COPY.timeline.collectTitle}</span>
            <ul className="plain small">
              {EN_COPY.timeline.collectItems.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <div className="card stack">
          <p>
            We found {EV.length} {EV.length === 1 ? "thing" : "things"} from {senders}{" "}
            {senders === 1 ? "sender" : "senders"}. It looks like a {catLabel}.
          </p>

          {sharedList.length > 0 && (
            <p className="small">
              <strong>What you may have shared:</strong> {sharedList.join(", ")}
            </p>
          )}

          <ul className="plain stack-xs">
            {EV.map((item, i) => {
              const a = analyze(item.text);
              const ss = secondScam(item.text);
              const suspicious = ss.matches.length
                ? "Asks for a fee to get money back."
                : a.actions.length
                  ? "Asks for a code, PIN, or app."
                  : a.tactics.length
                    ? "Uses pressure or fear."
                    : "";
              return (
                <li key={i} className="card stack-xs">
                  <div className="small muted">
                    Day {item.day || 1}, {item.time || "12:00"} · {item.type}
                  </div>
                  <p>{item.text}</p>
                  {suspicious && (
                    <details className="secondary-panel">
                      <summary className="small">{EN_COPY.timeline.weNoticed}</summary>
                      <p className="small muted">{suspicious}</p>
                    </details>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="row">
            <button type="button" className="btn" onClick={handleCopyPolice}>
              <Copy size={16} aria-hidden="true" />
              <span>{copyStatus}</span>
            </button>
            <button type="button" className="btn ghost" onClick={() => setShowAdd(v => !v)}>
              {EN_COPY.timeline.addBtn}
            </button>
          </div>
        </div>
      )}

      {showAdd && (
        <form className="card stack" onSubmit={handleAdd}>
          <div className="row">
            <div>
              <label className="label" htmlFor="evType">Type</label>
              <select id="evType" value={evType} onChange={e => setEvType(e.target.value)}>
                <option value="SMS">SMS</option>
                <option value="Call">Call</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="Payment">Payment</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="evDay">Day</label>
              <input id="evDay" type="number" min="1" value={evDay} onChange={e => setEvDay(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="evTime">Time</label>
              <input id="evTime" type="time" value={evTime} onChange={e => setEvTime(e.target.value)} />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="evFrom">Phone number or sender</label>
            <input id="evFrom" type="text" value={evFrom} onChange={e => setEvFrom(e.target.value)} />
          </div>

          <div>
            <label className="label" htmlFor="evText">What happened</label>
            <textarea id="evText" rows={3} value={evText} onChange={e => setEvText(e.target.value)} />
          </div>

          {error && <p className="small err-text" role="alert">{error}</p>}

          <div className="row">
            <button type="submit" className="btn">Save</button>
            <button type="button" className="btn ghost" onClick={() => setShowAdd(false)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="next-step-bar">
        <a
          className="btn ghost"
          href="https://cybercrime.gov.in/"
          target="_blank"
          rel="noopener noreferrer"
        >
          <span>{EN_COPY.timeline.nextLabel}</span>
          <span className="sr-only"> (opens in a new tab)</span>
          <ExternalLink size={16} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
