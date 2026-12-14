import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import { createEmptyIncident } from "../core/incidentState.js";
import { predictJourney } from "../core/intelligenceLayer.js";
import { useVictim } from "../context/VictimContext.jsx";
import { PageHeader } from "@/components/ui/PageHeader";

const SAMPLE_SITUATIONS = [
  {
    id: "upi_loss",
    label: "Lost money on UPI just now",
    build: () => {
      const inc = createEmptyIncident();
      inc.amountLost = 9800;
      inc.elapsedHours = 0.5;
      inc.rawNarrative = "I sent ₹9,800 via UPI 30 minutes ago after a fake bank KYC call.";
      inc.sharedItems.moneyTransferred = true;
      inc.sharedItems.upiPin = true;
      return inc;
    }
  },
  {
    id: "suspicious_link",
    label: "Got a suspicious link/call",
    build: () => {
      const inc = createEmptyIncident();
      inc.rawNarrative = "I got an SMS saying my SBI KYC expires today with http://sbi-kyc-update.xyz. Is this safe?";
      inc.suspectUrls = ["http://sbi-kyc-update.xyz"];
      return inc;
    }
  },
  {
    id: "unknown_app",
    label: "Installed an unknown app",
    build: () => {
      const inc = createEmptyIncident();
      inc.rawNarrative = "Caller told me to install QuickSupport and share OTP.";
      inc.suspiciousApps = ["QuickSupport"];
      inc.sharedItems.apk = true;
      inc.sharedItems.screenShare = true;
      inc.sharedItems.otp = true;
      return inc;
    }
  }
];

export function Journey() {
  const { incident, recoveryDone, navigate, copy, lang } = useVictim();
  const [sampleId, setSampleId] = useState(null);

  const activeSample = SAMPLE_SITUATIONS.find(s => s.id === sampleId);
  const activeIncident = activeSample ? activeSample.build() : incident;
  const prediction = predictJourney(activeIncident, "journey", recoveryDone);

  return (
    <section className="mod" aria-labelledby="journey-title" lang={lang}>
      <PageHeader
        routeId="journey"
        titleId="journey-title"
        title={copy.journey.title}
        intro={copy.journey.intro}
      />

      {/* Sample situation selector */}
      <div className="card stack-xs">
        <span className="label">Try with a sample situation</span>
        <div className="row" style={{ flexWrap: "wrap", gap: "0.5rem" }}>
          {SAMPLE_SITUATIONS.map(s => (
            <button
              key={s.id}
              type="button"
              className="chip-btn"
              aria-pressed={sampleId === s.id}
              onClick={() => setSampleId(prev => (prev === s.id ? null : s.id))}
            >
              {s.label}
            </button>
          ))}
          {sampleId && (
            <button
              type="button"
              className="btn ghost small"
              onClick={() => setSampleId(null)}
            >
              Use my live case
            </button>
          )}
        </div>
      </div>

      {/* 4-Stage Journey Predictor */}
      <div className="card stack">
        <div className="row" style={{ justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
          <div>
            <span className="badge">{prediction.intent.label}</span>
            <p className="small muted" style={{ marginTop: "0.35rem" }}>
              {prediction.intent.reasons.join(" · ")}
            </p>
          </div>
          <span className="small muted">
            Stage {prediction.currentStage} of 4
          </span>
        </div>

        <div className="journey-strip" role="list" aria-label="Recovery stages">
          {prediction.stages.map(st => {
            const cls =
              st.stageNumber === prediction.currentStage
                ? "here"
                : st.stageNumber < prediction.currentStage
                  ? "done"
                  : "";
            return (
              <div
                key={st.stageNumber}
                role="listitem"
                className={`journey-node ${cls}`}
                aria-current={st.stageNumber === prediction.currentStage ? "step" : undefined}
              >
                {st.stageNumber === prediction.currentStage
                  ? `You are here: ${st.stageNumber}. ${st.title}`
                  : `${st.stageNumber}. ${st.title}`}
              </div>
            );
          })}
        </div>

        <p className="small muted">
          <strong>{prediction.stageInfo.title}:</strong> {prediction.stageInfo.subtitle}
        </p>

        {/* Top 3 Predicted Next Steps */}
        <div className="stack-xs">
          <h3>Predicted next steps</h3>
          <ul className="plain stack-xs">
            {prediction.nextSteps.map(step => (
              <li key={step.id} className="card stack-xs">
                <div className="row" style={{ justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                  <strong>{step.title}</strong>
                  <span className="badge">{step.urgency}</span>
                </div>
                <p className="small muted">{step.why}</p>
                <div>
                  <button
                    type="button"
                    className="btn ghost small"
                    onClick={() => navigate(step.targetRoute)}
                  >
                    <span>{step.actionLabel}</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Calm Risk Note */}
        <div className="status-banner" role="note">
          <strong className="small">What could happen if delayed:</strong>
          <ul className="plain small muted" style={{ marginTop: "0.25rem" }}>
            {prediction.delayRisks.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="next-step-bar">
        <button type="button" className="btn ghost" onClick={() => navigate("analyze")}>
          <span>{copy.journey.nextLabel}</span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
