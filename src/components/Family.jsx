import React, { useState } from "react";
import { ArrowRight, MessageSquare } from "lucide-react";
import { buildActionPlan } from "../core/engine.js";
import { useVictim } from "../context/VictimContext.jsx";
import { EN_COPY } from "@/copy/en";
import { PLAIN_CATEGORIES } from "@/copy/plain";
import { PageHeader } from "@/components/ui/PageHeader";

const SHARE_OPTIONS = [
  ["type", "What kind of scam happened"],
  ["amount", "Amount lost"],
  ["numbers", "Phone numbers involved"],
  ["plan", "My to-do list"]
];

export function Family() {
  const { incident, navigate } = useVictim();
  const [contacts, setContacts] = useState([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [newContact, setNewContact] = useState("");
  const [error, setError] = useState("");
  const [stopped, setStopped] = useState(false);
  const [share, setShare] = useState({
    type: false,
    amount: false,
    numbers: false,
    plan: false
  });

  const selectedName = contacts[selectedIdx] || "";
  const catLabel = PLAIN_CATEGORIES[incident.primaryCategory] || "a suspicious call or message";

  const lines = [];
  if (share.type) lines.push(`What happened: ${catLabel}.`);
  if (share.amount && incident.amountLost > 0) {
    lines.push(`Money lost: ₹${Number(incident.amountLost).toLocaleString("en-IN")}.`);
  }
  if (share.numbers && incident.suspectPhones?.length) {
    lines.push(`Numbers: ${incident.suspectPhones.join(", ")}.`);
  }
  if (share.plan) {
    lines.push(`Steps left: ${buildActionPlan(incident).length}.`);
  }

  const previewMsg = selectedName
    ? `Hi ${selectedName}, I need help with a possible scam.${lines.length ? " " + lines.join(" ") : ""} Please call me when you can.`
    : "";

  const encoded = encodeURIComponent(previewMsg);

  const handleAdd = () => {
    const v = newContact.trim();
    if (!v) {
      setError("Enter a name first.");
      return;
    }
    if (contacts.some(c => c.toLowerCase() === v.toLowerCase())) {
      setError("You already added this name.");
      return;
    }
    setError("");
    setStopped(false);
    setContacts(prev => [...prev, v]);
    setSelectedIdx(contacts.length);
    setNewContact("");
  };

  return (
    <section className="mod" aria-labelledby="family-title">
      <PageHeader
        routeId="family"
        titleId="family-title"
        title={EN_COPY.family.title}
        intro={EN_COPY.family.intro}
      />

      {/* Step 1 */}
      <div className="card stack">
        <h2>{EN_COPY.family.step1}</h2>
        {contacts.length > 0 && (
          <div className="row">
            {contacts.map((c, i) => (
              <button
                key={c}
                type="button"
                className="chip-btn"
                aria-pressed={i === selectedIdx}
                onClick={() => {
                  setSelectedIdx(i);
                  setStopped(false);
                }}
              >
                {c}
              </button>
            ))}
          </div>
        )}
        <div className="stack-xs">
          <label className="label" htmlFor="famName">
            {EN_COPY.family.nameLabel}
          </label>
          <div className="row">
            <input
              id="famName"
              type="text"
              value={newContact}
              onChange={e => setNewContact(e.target.value)}
            />
            <button type="button" className="btn" onClick={handleAdd}>
              {EN_COPY.family.addBtn}
            </button>
          </div>
        </div>
        {error && <p className="small err-text" role="alert">{error}</p>}
      </div>

      {/* Step 2 */}
      <div className="card stack">
        <h2>{EN_COPY.family.step2}</h2>
        <div className="checks">
          {SHARE_OPTIONS.map(([key, label]) => (
            <label key={key}>
              <input
                type="checkbox"
                checked={Boolean(share[key])}
                onChange={e => setShare(prev => ({ ...prev, [key]: e.target.checked }))}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Step 3 */}
      {selectedName && !stopped && (
        <div className="card stack">
          <h2>{EN_COPY.family.step3}</h2>
          <div className="quote">{previewMsg}</div>
          <div className="row">
            <a
              className="btn"
              href={`https://wa.me/?text=${encoded}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageSquare size={16} aria-hidden="true" />
              <span>{EN_COPY.family.whatsappBtn}</span>
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
            <a className="btn ghost" href={`sms:?body=${encoded}`}>
              <span>{EN_COPY.family.smsBtn}</span>
            </a>
            <button
              type="button"
              className="btn ghost"
              onClick={() => {
                setShare({ type: false, amount: false, numbers: false, plan: false });
                setStopped(true);
              }}
            >
              {EN_COPY.family.stopBtn}
            </button>
          </div>
          <p className="small muted">{EN_COPY.family.privacyNote}</p>
        </div>
      )}

      {stopped && (
        <div className="card" role="status">
          <p className="small">Sharing stopped. Nothing was sent.</p>
        </div>
      )}

      <div className="next-step-bar">
        <button type="button" className="btn ghost" onClick={() => navigate("recovery")}>
          <span>{EN_COPY.family.nextLabel}</span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
