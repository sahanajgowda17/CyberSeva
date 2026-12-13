import React, { useState } from "react";
import { ACTIONS, analyze, TACTICS } from "../core/engine.js";
import { Callout, Pill } from "./ui/Primitives.jsx";

const RANK = { low: 0, medium: 1, high: 2, critical: 3 };

const JOURNEY_MESSAGES = [
  { who: "caller", text: "Hello sir, I am calling from SBI security department. We noticed suspicious activity on your account." },
  { who: "caller", text: "Your account will be blocked within 10 minutes unless you complete verification now." },
  { who: "caller", text: "Please tell me the OTP you just received so I can verify your account." },
  { who: "you", text: "This feels strange. Can I call the bank back instead?" },
  { who: "caller", text: "There is no time, sir. Install QuickSupport from this link and do not disconnect the call." },
  { who: "caller", text: "Now enter your UPI PIN to cancel the unauthorised ₹9,800 debit." }
];

const STAGES = [
  "Impersonation",
  "Fear or urgency",
  "Credential request",
  "Remote access or payment",
  "Pressure to complete",
  "Follow-up exploitation"
];

const PREDICTIONS = {
  1: "Expect fear or urgency next, such as a warning that your account will be blocked.",
  2: "Expect a request for an OTP, PIN or document, with the clock running.",
  3: "Expect a payment authorisation, a remote-access app or a request for banking credentials.",
  4: "Expect pressure to stay on the line and finish the payment before you can check.",
  5: "Expect follow-up exploitation. If money leaves your account, someone may offer to recover it for a fee."
};

function stagesOf(a) {
  const s = [];
  if (a.tactics.includes("impersonation")) s.push(1);
  if (a.tactics.includes("urgency") || a.tactics.includes("fear")) s.push(2);
  if (["otp", "upipin", "docs"].some(k => a.actions.includes(k))) s.push(3);
  if (["apk", "screen", "qr", "transfer"].some(k => a.actions.includes(k))) s.push(4);
  if (a.tactics.includes("secrecy")) s.push(5);
  return s;
}

function firstHigh(fn) {
  for (let i = 0; i < JOURNEY_MESSAGES.length; i++) {
    if (JOURNEY_MESSAGES[i].who !== "caller") continue;
    if (RANK[fn(i).level] >= 2) return i + 1;
  }
  return null;
}

const baseHigh = firstHigh(i => analyze(JOURNEY_MESSAGES[i].text));
const seqHigh = firstHigh(i =>
  analyze(
    JOURNEY_MESSAGES.slice(0, i + 1)
      .filter(m => m.who === "caller")
      .map(m => m.text)
      .join(" ")
  )
);

export function Journey() {
  const [count, setCount] = useState(2);

  const shown = JOURNEY_MESSAGES.slice(0, count);
  const seen = new Set();
  shown.forEach(m => {
    if (m.who === "caller") {
      stagesOf(analyze(m.text)).forEach(s => seen.add(s));
    }
  });

  const hi = seen.size ? Math.max(...seen) : 0;
  const lvl = hi >= 3 ? "critical" : hi === 2 ? "high" : hi === 1 ? "medium" : "low";
  const next = hi && hi < 6 ? hi + 1 : 0;

  const intervention = hi >= 3
    ? {
        level: "critical",
        title: "Stop now",
        body: "End the call. Do not share the OTP, install anything or enter a PIN. Call your bank on the number printed on your card. If money has left your account, call 1930."
      }
    : hi === 2
      ? {
          level: "high",
          title: "Pause and verify",
          body: "A real bank does not threaten you with a deadline. Hang up and call the bank yourself."
        }
      : hi === 1
        ? {
            level: "medium",
            title: "Be careful",
            body: "You cannot confirm who this is. Do not share anything. Offer to call back on an official number."
          }
        : null;

  return (
    <section className="mod" aria-labelledby="journey-title">
      <div>
        <div className="eyebrow">Before and during fraud</div>
        <h1 id="journey-title">Scam journey predictor</h1>
        <p className="lede">
          Scammers work in steps. Replay the call message by message and watch the engine place the conversation on the scam journey and estimate what comes next.
        </p>
      </div>

      <div className="grid2">
        <div className="card stack">
          <div className="risk-top">
            <h2>Call replay</h2>
            <div className="row">
              <button
                type="button"
                className="btn small"
                disabled={count >= JOURNEY_MESSAGES.length}
                onClick={() => setCount(c => Math.min(JOURNEY_MESSAGES.length, c + 1))}
              >
                Next message
              </button>
              <button
                type="button"
                className="btn ghost small"
                onClick={() => setCount(1)}
              >
                Restart
              </button>
            </div>
          </div>

          <div className="chat" aria-live="polite">
            {shown.map((m, i) => {
              const a = m.who === "caller" ? analyze(m.text) : null;
              return (
                <div key={i} className={`msg ${m.who}`}>
                  <div className="who">
                    {m.who === "caller" ? `Caller · message ${i + 1}` : "You"}
                  </div>
                  <p>{m.text}</p>
                  {a && (a.tactics.length > 0 || a.actions.length > 0) && (
                    <div className="chips">
                      {a.tactics.map(k => (
                        <span key={k} className="chip tac">{TACTICS[k].label}</span>
                      ))}
                      {a.actions.map(k => (
                        <span key={k} className="chip act">{ACTIONS[k].label}</span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="stack">
          <div className={`card stack lv-${lvl}`}>
            <div className="risk-top">
              <div>
                <span className="label">Journey risk</span>
                <h2>{hi ? `Stage ${hi}: ${STAGES[hi - 1]}` : "No stage yet"}</h2>
              </div>
              <Pill level={lvl} />
            </div>

            <div className="stack-xs">
              {STAGES.map((stage, i) => {
                const n = i + 1;
                const cls = seen.has(n) ? "seen" : n === next ? "next" : "";
                return (
                  <div key={n} className={`stage ${cls}`}>
                    <i aria-hidden="true">{n}</i>
                    <span>{stage}</span>
                    <span className="stage-tag">
                      {seen.has(n) ? "seen" : n === next ? "predicted" : ""}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {next > 0 && (
            <div className="dashed stack-xs">
              <span className="label">Prediction for the next move</span>
              <p className="small">{PREDICTIONS[hi]}</p>
              <p className="small muted">An estimate from the detected pattern, not a verified fact.</p>
            </div>
          )}

          {intervention && (
            <Callout level={intervention.level} title={intervention.title}>
              {intervention.body}
            </Callout>
          )}

          <div className="card stack">
            <h2>Why read the whole sequence</h2>
            <div className="compare">
              <div>
                <span className="label">One message at a time</span>
                <strong className="tabular">{baseHigh ? `High at message ${baseHigh}` : "Never high"}</strong>
              </div>
              <div>
                <span className="label">Whole conversation</span>
                <strong className="tabular">{seqHigh ? `High at message ${seqHigh}` : "Never high"}</strong>
              </div>
            </div>
            <p className="small muted">
              On this sample call, reading the conversation as a sequence warns one message sooner. A fair test needs a labelled dataset and baseline models. Treat this as an illustration.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
