import React, { useState } from "react";
import { SCAM_TYPOLOGIES } from "../data/govDatasets.js";
import { buildActionPlan } from "../core/engine.js";
import { useVictim } from "../context/VictimContext.jsx";
import { Callout } from "./ui/Primitives.jsx";

const SHARE_OPTIONS = [
  ["type", "What kind of scam it looks like"],
  ["amount", "Amount lost"],
  ["numbers", "Phone numbers involved"],
  ["evidence", "Screenshots and evidence"],
  ["plan", "My recovery checklist"]
];

export function Family() {
  const { incident } = useVictim();
  const [contacts, setContacts] = useState(["Amma (mother)", "Rohan (brother)"]);
  const [selectedIdx, setSelectedIdx] = useState(1);
  const [share, setShare] = useState({
    type: true,
    amount: true,
    numbers: false,
    evidence: false,
    plan: false
  });
  const [asked, setAsked] = useState(false);
  const [senior, setSenior] = useState(false);
  const [seniorChoice, setSeniorChoice] = useState(null);
  const [newContact, setNewContact] = useState("");
  const [error, setError] = useState("");

  const cat = SCAM_TYPOLOGIES[incident.primaryCategory];
  const selectedName = contacts[selectedIdx] ? contacts[selectedIdx].split(" (")[0] : "your contact";
  const callerName = incident.source === "demo" ? "Priya" : "Your family member";

  const sharedLines = [];
  if (share.type) sharedLines.push(`Looks like: ${cat ? cat.label : "suspicious scam contact"}`);
  if (share.amount) sharedLines.push(`Amount: ₹${Number(incident.amountLost || 0).toLocaleString("en-IN")}`);
  if (share.numbers) sharedLines.push(`Numbers: ${incident.suspectPhones.length ? incident.suspectPhones.join(", ") : "none recorded"}`);
  if (share.evidence) sharedLines.push(`${incident.reportedEvents.length} timeline item(s) logged`);
  if (share.plan) sharedLines.push(`Checklist: ${buildActionPlan(incident).length} priority actions`);

  const handleAddContact = () => {
    const v = newContact.trim();
    if (!v) {
      setError("Enter a contact name first (for example: Meera (sister)).");
      return;
    }
    if (contacts.some(c => c.toLowerCase() === v.toLowerCase())) {
      setError("This contact is already in your trusted contacts list.");
      return;
    }
    setError("");
    setContacts(prev => [...prev, v]);
    setSelectedIdx(contacts.length);
    setNewContact("");
    setAsked(false);
  };

  return (
    <section className="mod" aria-labelledby="family-title">
      <div>
        <div className="eyebrow">Beyond fraud</div>
        <h1 id="family-title">Family cyber safety network</h1>
        <p className="lede">
          Ask someone you trust for help, and decide exactly what they see. Nothing is monitored or shared by default.
        </p>
      </div>

      <div className="grid2">
        <div className="card stack">
          <h2>Trusted contacts</h2>
          <div className="row">
            {contacts.map((c, i) => (
              <button
                key={c}
                type="button"
                className="chip-btn"
                aria-pressed={i === selectedIdx}
                onClick={() => {
                  setSelectedIdx(i);
                  setAsked(false);
                }}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="row-nowrap">
            <input
              type="text"
              value={newContact}
              onChange={e => setNewContact(e.target.value)}
              placeholder="Add a name, e.g. Meera (sister)"
              aria-label="New trusted contact"
            />
            <button type="button" className="btn ghost" onClick={handleAddContact}>
              Add
            </button>
          </div>
          {error && <p className="small err-text" aria-live="polite">{error}</p>}

          <h2>Share with {selectedName}</h2>
          <div>
            {SHARE_OPTIONS.map(([key, label]) => (
              <label key={key} className="toggle">
                <span className="small">{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(share[key])}
                  onChange={e => setShare(prev => ({ ...prev, [key]: e.target.checked }))}
                />
              </label>
            ))}
          </div>

          <div className="row">
            <button type="button" className="btn" onClick={() => setAsked(true)}>
              Ask for help
            </button>
            <button
              type="button"
              className="btn ghost"
              onClick={() => {
                setShare({ type: false, amount: false, numbers: false, evidence: false, plan: false });
                setAsked(true);
              }}
            >
              Stop sharing
            </button>
          </div>
        </div>

        <div className="card stack">
          <h2>What they would receive</h2>
          <div className="phone">
            {asked ? (
              <div className="bubble">
                <strong>{callerName} needs your help.</strong>
                <br />
                They may have been targeted by a scam and want you to call them.
                {sharedLines.length > 0 && (
                  <>
                    <br />
                    <br />
                    {sharedLines.map((line, i) => (
                      <React.Fragment key={i}>
                        {line}
                        {i < sharedLines.length - 1 && <br />}
                      </React.Fragment>
                    ))}
                  </>
                )}
              </div>
            ) : (
              <p className="muted small">
                Press "Ask for help" to preview the message {selectedName} would get.
              </p>
            )}
          </div>
          {asked && (
            <p className="small muted">
              Only these selected details would be shared with {selectedName}. Nothing else is visible to them.
            </p>
          )}
        </div>
      </div>

      <div className={`card stack${senior ? " senior" : ""}`}>
        <div className="risk-top">
          <h2>Simple view for senior citizens</h2>
          <button
            type="button"
            className="btn ghost"
            onClick={() => {
              setSenior(v => !v);
              setSeniorChoice(null);
            }}
          >
            {senior ? "Back to normal size" : "Show the simple view"}
          </button>
        </div>

        {senior ? (
          <div className="stack">
            <p>Pick what is happening right now.</p>
            <button
              type="button"
              className="btn big"
              onClick={() => setSeniorChoice("ask")}
            >
              Someone is asking for my OTP, PIN or money
            </button>
            <button
              type="button"
              className="btn big ghost"
              onClick={() => setSeniorChoice("did")}
            >
              I already shared something or sent money
            </button>
            {seniorChoice === "ask" && (
              <Callout level="critical" title="Stop. Hang up.">
                Do not tell them anything. Call {selectedName} now and tell them what happened.
              </Callout>
            )}
            {seniorChoice === "did" && (
              <Callout level="critical" title="Call 1930 now.">
                Then call your bank on the number on your card, and then call {selectedName}.
              </Callout>
            )}
          </div>
        ) : (
          <p className="muted small">
            Large text, two choices, one clear instruction. Switch it on to try it.
          </p>
        )}
      </div>
    </section>
  );
}
