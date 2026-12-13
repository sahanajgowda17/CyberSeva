import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import { useVictim } from "../context/VictimContext.jsx";
import { EN_COPY } from "@/copy/en";
import { PageHeader } from "@/components/ui/PageHeader";

const STEPS = [
  {
    label: "Fake message",
    callerLine: "Your bank account will close today.",
    advice: "Real banks don't threaten you in a message."
  },
  {
    label: "Phone call",
    callerLine: "I am calling from bank security. Stay on the line.",
    advice: "Hang up. Call the number on your bank card."
  },
  {
    label: "Asks for a code",
    callerLine: "Tell me the OTP or install this app now.",
    advice: "Never share an OTP or install apps from a call."
  },
  {
    label: "Money taken",
    callerLine: "Enter your UPI PIN to stop the payment.",
    advice: "Hang up now and call 1930 right away."
  }
];

export function Journey() {
  const { navigate } = useVictim();
  const [stepIdx, setStepIdx] = useState(0);
  const current = STEPS[stepIdx];

  return (
    <section className="mod" aria-labelledby="journey-title">
      <PageHeader
        routeId="journey"
        titleId="journey-title"
        title={EN_COPY.journey.title}
        intro={EN_COPY.journey.intro}
      />

      <div className="card stack">
        <div className="journey-strip" role="list" aria-label="Scam steps">
          {STEPS.map((st, idx) => {
            const cls = idx === stepIdx ? "here" : idx < stepIdx ? "done" : "";
            return (
              <div
                key={st.label}
                role="listitem"
                className={`journey-node ${cls}`}
                aria-current={idx === stepIdx ? "step" : undefined}
              >
                {idx === stepIdx ? `You are here: ${st.label}` : st.label}
              </div>
            );
          })}
        </div>

        <p className="quote">"{current.callerLine}"</p>

        <p>
          <strong>{EN_COPY.journey.whatToDoNow}:</strong> {current.advice}
        </p>

        <div className="row">
          <button
            type="button"
            className="btn"
            disabled={stepIdx >= STEPS.length - 1}
            onClick={() => setStepIdx(i => Math.min(STEPS.length - 1, i + 1))}
          >
            {EN_COPY.journey.nextMsgBtn}
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => setStepIdx(0)}
          >
            {EN_COPY.journey.resetBtn}
          </button>
        </div>
      </div>

      <div className="next-step-bar">
        <button type="button" className="btn ghost" onClick={() => navigate("analyze")}>
          <span>{EN_COPY.journey.nextLabel}</span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
