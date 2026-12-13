import React, { useState } from "react";
import { OFFICIAL_DIRECTORY, SCAM_TYPOLOGIES } from "../data/govDatasets.js";
import { ACTIONS, analyze, domainCheck, secondScam, TACTICS } from "../core/engine.js";
import { useVictim } from "../context/VictimContext.jsx";
import { Pill } from "./ui/Primitives.jsx";

const mins = e =>
  (e.day || 1) * 1440 +
  Number(String(e.time || "12:00").slice(0, 2)) * 60 +
  Number(String(e.time || "12:00").slice(3, 5));

const fmtGap = m =>
  m < 60 ? `${m} minutes` : m < 1440 ? `${Math.round(m / 60)} hours` : `${Math.round(m / 1440)} day(s)`;

export function Timeline() {
  const { incident, updateIncident, navigate } = useVictim();

  const [evType, setEvType] = useState("SMS");
  const [evDay, setEvDay] = useState("1");
  const [evTime, setEvTime] = useState("12:00");
  const [evFrom, setEvFrom] = useState("");
  const [evText, setEvText] = useState("");
  const [error, setError] = useState("");

  const EV = [...(incident.reportedEvents || [])].sort((a, b) => mins(a) - mins(b));

  const items = EV.map((e, i) => {
    const a = analyze(e.text);
    const ss = secondScam(e.text);
    const inf = [];
    const isPay = /payment/i.test(e.type) || /\bdebited\b|\bdeducted\b/i.test(e.text);
    let stage = "Contact";
    if (isPay && /payment/i.test(e.type)) stage = "Financial loss";
    else if (ss.matches.length) stage = "Follow-up exploitation";
    else if (a.actions.length) stage = "Credential or payment request";
    else if (i === 0) stage = "Initial contact";
    else if (a.tactics.includes("urgency") || a.tactics.includes("fear")) stage = "Fear creation";

    const prevSame = EV.slice(0, i).findIndex(p => p.from === e.from && p.from !== "Reported in Companion");
    if (prevSame > -1) inf.push(`Same sender as event ${prevSame + 1} (${e.from}).`);

    const lk = e.text.match(/(https?:\/\/[^\s]+)/i);
    if (lk) {
      const org = Object.values(OFFICIAL_DIRECTORY).find(o => o.kw.some(k => lk[0].toLowerCase().includes(k)));
      const dd = lk[0].replace(/^https?:\/\//, "").split(/[\/?#]/)[0];
      if (org) {
        const r = domainCheck(dd, org);
        if (r && r.state === "lookalike") {
          inf.push(`Link domain ${dd} imitates ${org.name} and is not an official address.`);
        }
      }
    }

    if (isPay) {
      const call = [...EV.slice(0, i)].reverse().find(p => /call/i.test(p.type));
      if (call) {
        inf.push(`Money left ${fmtGap(mins(e) - mins(call))} after the call at ${call.time}. This fits the PIN/remote-app request in event ${EV.indexOf(call) + 1}.`);
      }
    }

    if (ss.matches.length) {
      const pay = EV.slice(0, i).find(p => /payment/i.test(p.type));
      if (pay) {
        inf.push(`Arrived ${fmtGap(mins(e) - mins(pay))} after the payment in event ${EV.indexOf(pay) + 1}. ${ss.matches.map(m => m.k).join(", ")}.`);
      } else {
        inf.push(`${ss.matches.map(m => m.k).join(", ")}.`);
      }
    }

    const lvl = isPay ? "critical" : ss.matches.length ? "high" : a.level;
    return { e, a, stage, inf, lvl, i };
  });

  const hasPay = items.some(x => /payment/i.test(x.e.type)) || incident.amountLost > 0;
  const hasRec = items.some(x => secondScam(x.e.text).matches.length > 0);
  const hasBank = items.some(x => x.a.actions.some(k => ["otp", "upipin"].includes(k)));
  const parts = [];
  if (hasBank) parts.push("a possible impersonation/credential sequence");
  if (hasPay) parts.push("a suspicious financial loss");
  if (hasRec) parts.push("a possible recovery scam");
  const senders = new Set(EV.map(e => e.from)).size;

  const cat = SCAM_TYPOLOGIES[incident.primaryCategory];
  const impactFlags = [];
  if (incident.sharedItems.otp) impactFlags.push("OTP exposed");
  if (incident.sharedItems.upiPin) impactFlags.push("UPI PIN exposed");
  if (incident.sharedItems.apk || incident.sharedItems.screenShare) impactFlags.push("Device / remote-access exposure");
  if (incident.sharedItems.docs) impactFlags.push("Identity documents exposed");
  if (incident.suspectUrls.length) impactFlags.push(`Phishing link(s): ${incident.suspectUrls.length}`);

  const handleAdd = () => {
    const text = evText.trim();
    if (!text) {
      setError("Describe what the SMS, call, or screenshot showed before adding.");
      return;
    }
    setError("");
    updateIncident(inc => {
      inc.reportedEvents.push({
        day: Number(evDay) || 1,
        time: evTime || "12:00",
        type: evType,
        from: evFrom.trim() || "Unknown",
        text,
        source: "user"
      });
    });
    setEvText("");
  };

  return (
    <section className="mod" aria-labelledby="timeline-title">
      <div>
        <div className="eyebrow">After fraud</div>
        <h1 id="timeline-title">Scam chain mapper and evidence timeline</h1>
        <p className="lede">
          Messages, calls, screenshots, and payments, put in order. What you reported stays separate from what the engine infers, so you can check each link before relying on it.
        </p>
      </div>

      <div className="card stack">
        <div className="risk-top">
          <div>
            <span className="label">Structured investigation summary</span>
            <h2>{cat ? cat.label : "Reported incident chain"}</h2>
          </div>
          <span className="meta-tag">
            {incident.source === "demo" ? "Sample case evidence" : "Active incident evidence"}
          </span>
        </div>
        <p className="small">
          {EV.length} pieces of evidence from {senders} source(s)
          {parts.length ? ` appear consistent with ${parts.join(", then ")}.` : " logged so far."}
        </p>
        <div className="grid2 small">
          <div className="reported-box">
            <strong>Potential financial impact:</strong>{" "}
            {incident.amountLost > 0
              ? `₹${Number(incident.amountLost).toLocaleString("en-IN")} reported lost`
              : "₹0 reported so far"}
          </div>
          <div className="reported-box">
            <strong>Personal data / device impact:</strong>{" "}
            {impactFlags.length ? impactFlags.join(", ") : "No credential or device compromise recorded"}
          </div>
        </div>
        <div className="composer-actions">
          <span className="small muted">Review and confirm timeline evidence before generating final recovery filings.</span>
          <a
            className="btn ghost small"
            href="#recovery"
            onClick={e => { e.preventDefault(); navigate("recovery"); }}
          >
            Review evidence and open draft
          </a>
        </div>
      </div>

      <div className="key">
        <span><i className="sw rep" aria-hidden="true" />Reported by you</span>
        <span><i className="sw inf" aria-hidden="true" />Inferred by the engine</span>
      </div>

      {items.length ? (
        <div className="tl">
          {items.map(x => (
            <div key={x.i} className={`ev lv-${x.lvl}`}>
              <div className="head">
                <span className="stg">{x.stage}</span>
                <Pill level={x.lvl} />
                <span className="mono small muted tabular">Event {x.i + 1}</span>
              </div>
              <div className="reported">
                <div className="meta">
                  Day {x.e.day || 1} · {x.e.time || "—"} · {x.e.type} · from {x.e.from}
                </div>
                <p className="small">{x.e.text}</p>
              </div>
              <div className="inferred dashed">
                <span className="label">Inferred by the engine</span>
                <div className="row">
                  {x.a.tactics.map(k => (
                    <span key={k} className="chip tac">{TACTICS[k].label}</span>
                  ))}
                  {x.a.actions.map(k => (
                    <span key={k} className="chip act">{ACTIONS[k].label}</span>
                  ))}
                </div>
                {x.inf.length > 0 && (
                  <ul className="plain small mt-2">
                    {x.inf.map((s, idx) => <li key={idx}>{s}</li>)}
                  </ul>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card">
          <p className="muted small">
            No events recorded yet. Describe your incident in the Companion or add an evidence item below.
          </p>
        </div>
      )}

      <details className="card">
        <summary className="legal-summary">
          <strong>Add another piece of evidence</strong>
        </summary>
        <div className="stack settings-body">
          <div className="grid3">
            <div>
              <label className="label" htmlFor="aType">Type</label>
              <select id="aType" value={evType} onChange={e => setEvType(e.target.value)}>
                <option>SMS</option>
                <option>WhatsApp</option>
                <option>Call transcript</option>
                <option>Payment screenshot</option>
                <option>Email</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="aDay">Day</label>
              <select id="aDay" value={evDay} onChange={e => setEvDay(e.target.value)}>
                <option value="1">Day 1</option>
                <option value="2">Day 2</option>
                <option value="3">Day 3</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="aTime">Time</label>
              <input type="time" id="aTime" value={evTime} onChange={e => setEvTime(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="aFrom">From (number, UPI ID or name)</label>
            <input
              type="text"
              id="aFrom"
              value={evFrom}
              onChange={e => setEvFrom(e.target.value)}
              placeholder="e.g. 70XXX 55318"
            />
          </div>
          <div>
            <label className="label" htmlFor="aText">What it said or showed</label>
            <textarea
              id="aText"
              value={evText}
              onChange={e => setEvText(e.target.value)}
            />
          </div>
          <div>
            <button type="button" className="btn" onClick={handleAdd}>Add to timeline</button>
          </div>
          {error && <p className="small err-text" aria-live="polite">{error}</p>}
        </div>
      </details>
    </section>
  );
}
