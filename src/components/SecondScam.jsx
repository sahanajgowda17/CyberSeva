import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import { secondScam } from "../core/engine.js";
import { useVictim } from "../context/VictimContext.jsx";
import { EN_COPY } from "@/copy/en";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusVerdict } from "@/components/ui/StatusVerdict";

const SAMPLES = [
  {
    k: "Fee for refund",
    t: "I am from the Cyber Crime Recovery cell. Pay a processing fee of ₹4,500 and your ₹9,800 will be returned within 24 hours."
  },
  {
    k: "OTP for refund",
    t: "RBI has approved a refund for victims of UPI fraud. Share the OTP sent to your phone to release the amount."
  },
  {
    k: "Official receipt",
    t: "Your complaint has been registered. Use your reference number to check the status at cybercrime.gov.in. We never ask for fees or OTPs."
  }
];

const PLAIN_WHY = [
  "They ask you to pay first.",
  "Real police don't use WhatsApp.",
  "No one can promise a refund."
];

export function SecondScam() {
  const { incident, companionSynced, navigate } = useVictim();
  const hasRealCase =
    incident.source !== "demo" &&
    (companionSynced || Boolean(incident.rawNarrative) || incident.amountLost > 0);

  const [text, setText] = useState("");
  const [checkedText, setCheckedText] = useState("");
  const [useContext, setUseContext] = useState(hasRealCase);
  const [error, setError] = useState("");

  const handleCheck = (val = text) => {
    const trimmed = val.trim();
    if (!trimmed) {
      setError("Paste a message first, or pick an example.");
      setCheckedText("");
      return;
    }
    setError("");
    setCheckedText(trimmed);
  };

  const res = checkedText ? secondScam(checkedText) : null;
  const isScam = res && res.matches.length > 0;

  return (
    <section className="mod" aria-labelledby="second-title">
      <PageHeader
        routeId="second"
        titleId="second-title"
        title={EN_COPY.second.title}
        intro={EN_COPY.second.intro}
      />

      <div className="card stack">
        <p>
          <strong>{EN_COPY.second.rule}</strong>
        </p>

        <div>
          <label className="label" htmlFor="ssText">
            {EN_COPY.second.inputLabel}
          </label>
          <textarea
            id="ssText"
            rows={3}
            spellCheck={false}
            value={text}
            onChange={e => setText(e.target.value)}
          />
        </div>

        {hasRealCase && (
          <label className="check-row-top">
            <input
              type="checkbox"
              checked={useContext}
              onChange={e => setUseContext(e.target.checked)}
            />
            <span className="small">{EN_COPY.second.useContextLabel}</span>
          </label>
        )}

        {error && <p className="small err-text" role="alert">{error}</p>}

        <div>
          <button type="button" className="btn" onClick={() => handleCheck(text)}>
            {EN_COPY.second.checkBtn}
          </button>
        </div>

        <div className="example-chips">
          <span className="label">{EN_COPY.common.tryExample}</span>
          <div className="row">
            {SAMPLES.map(s => (
              <button
                key={s.k}
                type="button"
                className="chip-btn"
                onClick={() => {
                  setText(s.t);
                  handleCheck(s.t);
                }}
              >
                {s.k}
              </button>
            ))}
          </div>
        </div>
      </div>

      {res && (
        <div className="card stack" aria-live="polite">
          <StatusVerdict
            level={isScam ? res.level : "low"}
            subtitle={isScam ? EN_COPY.second.stopPayText : undefined}
          />
          {isScam && (
            <div className="stack-xs">
              <h3>{EN_COPY.second.whyTitle}</h3>
              <ul className="plain small">
                {PLAIN_WHY.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="next-step-bar">
        <button type="button" className="btn ghost" onClick={() => navigate("recovery")}>
          <span>{EN_COPY.second.nextLabel}</span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
