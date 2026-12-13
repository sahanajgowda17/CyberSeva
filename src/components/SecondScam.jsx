import React, { useState } from "react";
import { secondScam } from "../core/engine.js";
import { useVictim } from "../context/VictimContext.jsx";
import { Callout, Pill } from "./ui/Primitives.jsx";

const SAMPLES = [
  {
    k: "Recovery cell fee",
    t: "I am from the Cyber Crime Recovery cell. Pay a processing fee of ₹4,500 and your ₹9,800 will be returned within 24 hours."
  },
  {
    k: "Refund needs OTP",
    t: "RBI has approved a refund for victims of UPI fraud. Share the OTP sent to your phone to release the amount."
  },
  {
    k: "Lawyer offer",
    t: "I am an advocate. Our legal team will file a compensation claim in court and recover 3x your loss. Send ₹2,000 as filing charges."
  },
  {
    k: "Genuine acknowledgement",
    t: "Your complaint has been registered. Use your reference number to check the status at cybercrime.gov.in. We never ask for fees or OTPs."
  }
];

export function SecondScam() {
  const { incident } = useVictim();
  const [text, setText] = useState(SAMPLES[0].t);
  const [checkedText, setCheckedText] = useState(SAMPLES[0].t);
  const [useContext, setUseContext] = useState(true);

  const trimmed = checkedText.trim();
  const res = trimmed ? secondScam(trimmed) : null;
  const heading = res
    ? (res.matches.length
        ? { critical: "Very likely a second scam", high: "Likely a second scam", low: "" }[res.level]
        : "No follow-up scam pattern found")
    : "";

  return (
    <section className="mod" aria-labelledby="second-title">
      <div>
        <div className="eyebrow">Beyond fraud</div>
        <h1 id="second-title">Second-scam protection</h1>
        <p className="lede">
          People who have lost money are often contacted again by someone offering to get it back. Paste any follow-up message to check it against known patterns.
        </p>
      </div>

      <div className="grid2">
        <div className="card stack">
          <div>
            <span className="label">Try a sample</span>
            <div className="row">
              {SAMPLES.map(s => (
                <button
                  key={s.k}
                  type="button"
                  className="chip-btn"
                  onClick={() => {
                    setText(s.t);
                    setCheckedText(s.t);
                  }}
                >
                  {s.k}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label" htmlFor="ssText">Follow-up message</label>
            <textarea
              id="ssText"
              spellCheck={false}
              value={text}
              onChange={e => setText(e.target.value)}
            />
          </div>

          <label className="check-row-top">
            <input
              type="checkbox"
              checked={useContext}
              onChange={e => setUseContext(e.target.checked)}
            />
            <span className="small">
              Use my reported incident as context.{" "}
              <span className="muted">Only with your permission. Switch off to analyze the message alone.</span>
            </span>
          </label>

          <div>
            <button type="button" className="btn" onClick={() => setCheckedText(text)}>
              Check message
            </button>
          </div>
        </div>

        <div className="stack">
          {!res ? (
            <div className="card">
              <p className="muted small">Paste a follow-up message or choose a sample.</p>
            </div>
          ) : (
            <>
              <div className={`card stack lv-${res.level}`}>
                <div className="risk-top">
                  <div>
                    <span className="label">Result</span>
                    <h2>{heading}</h2>
                  </div>
                  <Pill level={res.level} />
                </div>

                <div className="quote">{trimmed}</div>

                {res.matches.length > 0 ? (
                  <div>
                    <span className="label">Patterns matched</span>
                    <ul className="plain small">
                      {res.matches.map((m, i) => (
                        <li key={i}>
                          <strong>{m.k}.</strong> {m.why}
                        </li>
                      ))}
                      {res.guar && (
                        <li>
                          <strong>Guaranteed outcome.</strong> Nobody can promise to return lost money in a fixed time.
                        </li>
                      )}
                    </ul>
                  </div>
                ) : (
                  <p className="muted small">
                    This message does not ask for money, an OTP, or a PIN. Keep checking anything unexpected.
                  </p>
                )}

                {useContext && res.matches.length > 0 && (
                  <div className="dashed small">
                    <span className="label">Your incident, used with your permission</span>
                    <p>
                      You reported{" "}
                      {incident.amountLost > 0
                        ? `a loss of ₹${Number(incident.amountLost).toLocaleString("en-IN")}`
                        : "a suspicious incident"}
                      {incident.paymentMode ? ` via ${incident.paymentMode}` : ""}. Contact that arrives afterwards from a new number offering to reverse it is the classic follow-up pattern.
                    </p>
                  </div>
                )}
              </div>

              {res.matches.length > 0 && (
                <Callout level="critical" title="Do not pay or share anything">
                  No one can guarantee recovery. Real recovery runs through your bank and your complaint on cybercrime.gov.in, and never asks for a fee. Block the sender and keep the message as evidence.
                </Callout>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
