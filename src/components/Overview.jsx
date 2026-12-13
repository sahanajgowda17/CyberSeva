import React from "react";
import { ArrowRight, ExternalLink, MessageSquareText, Play, Search } from "lucide-react";
import { NATIONAL_CONTEXT, SCAM_TYPOLOGIES } from "../data/govDatasets.js";
import { assessVictimRisk, buildActionPlan } from "../core/engine.js";
import { useVictim } from "../context/VictimContext.jsx";
import { Callout, LEVEL_LABELS } from "./ui/Primitives.jsx";

const LIFECYCLE_GROUPS = [
  {
    title: "Before and during fraud",
    subtitle: "Detect, predict, verify, intervene",
    items: [
      { id: "analyze", label: "Scam analyzer", desc: "Read the requested action and manipulation tactics" },
      { id: "journey", label: "Journey predictor", desc: "Place the call on the scam journey and predict the next step" },
      { id: "verify", label: "Trust verification", desc: "Check who is really contacting you against official directories" }
    ]
  },
  {
    title: "After fraud",
    subtitle: "Investigate, report, recover",
    items: [
      { id: "timeline", label: "Evidence timeline", desc: "Rebuild the incident from your evidence, separating facts from inferences" },
      { id: "recovery", label: "Recovery & 1930", desc: "Get a prioritized plan, an editable complaint draft, and reminders" }
    ]
  },
  {
    title: "Beyond fraud",
    subtitle: "Protect, educate, prevent repeat harm",
    items: [
      { id: "second", label: "Second-scam shield", desc: "Spot fake recovery agents and advance-fee refund offers" },
      { id: "family", label: "Family safety", desc: "Ask a trusted contact for help with explicit consent controls" },
      { id: "simulate", label: "Scam simulator", desc: "Practice three realistic scenarios and measure confidence" }
    ]
  }
];

export function Overview() {
  const {
    incident,
    companionSynced,
    recoveryDone,
    navigate,
    startDemoWalkthrough
  } = useVictim();

  const risk = assessVictimRisk(incident);
  const cat = SCAM_TYPOLOGIES[incident.primaryCategory];
  const plan = buildActionPlan(incident);
  const doneCount = plan.filter(x => recoveryDone[x.id]).length;
  const isDemo = !companionSynced && incident.source === "demo";

  const exposures = [];
  if (incident.sharedItems.otp) exposures.push("OTP");
  if (incident.sharedItems.upiPin) exposures.push("UPI PIN");
  if (incident.sharedItems.apk || incident.sharedItems.screenShare) exposures.push("Remote App/APK");
  if (incident.sharedItems.docs) exposures.push("ID Docs");
  if (incident.sharedItems.clickedLink) exposures.push("Phishing Link");
  if (incident.threats) exposures.push("Coercion");

  const recentEvents = (incident.reportedEvents || []).slice(-3).reverse();
  const hasTriage = Boolean(companionSynced || incident.rawNarrative || incident.amountLost > 0);
  const hasTimeline = (incident.reportedEvents || []).length > 0;

  return (
    <section className="mod" aria-labelledby="overview-title">
      <Callout level="high" title="Public advisory">
        No government agency, Police, CBI, ED, or RBI conducts "digital arrest" over video calls or asks you to transfer money to a "safe account". Call <strong>1930</strong> immediately for financial fraud.
      </Callout>

      <div className="hero-card">
        <div className="eyebrow">Citizen digital fraud helpdesk</div>
        <h1 id="overview-title">Report, verify, and recover from digital fraud step by step</h1>
        <p className="lede">
          Describe what happened in English, Hindi, or Kannada to triage urgency, check RBI reporting windows and Indian legal provisions, organize evidence, and prepare a complaint draft for{" "}
          <a href="https://cybercrime.gov.in/" target="_blank" rel="noopener noreferrer">cybercrime.gov.in</a>.
        </p>
        <div className="hero-actions">
          <button
            type="button"
            className="btn accent big"
            onClick={() => navigate("companion")}
          >
            <MessageSquareText size={16} strokeWidth={1.5} />
            <span>Open Incident Helpdesk</span>
          </button>
          <button
            type="button"
            className="btn ghost big"
            onClick={startDemoWalkthrough}
          >
            <Play size={16} strokeWidth={1.5} />
            <span>Start Bank KYC demo</span>
          </button>
          <a
            className="quiet-link"
            href="#analyze"
            onClick={e => { e.preventDefault(); navigate("analyze"); }}
          >
            <Search size={16} strokeWidth={1.5} />
            <span>Analyze a message</span>
          </a>
        </div>
      </div>

      {/* Live Protection Overview */}
      <div className="card stack">
        <div className="risk-top">
          <div>
            <span className="label">Live protection overview</span>
            <h2>Current incident status and threat summary</h2>
          </div>
          <span className="meta-tag">
            {isDemo ? "Simulated demo case (Bengaluru)" : "Active session data"}
          </span>
        </div>

        <div className="kpi-grid">
          <div className={`kpi-card lv-${risk.level}`}>
            <span className="label">Risk level</span>
            <div className="kpi-val tabular">{LEVEL_LABELS[risk.level]}</div>
            <div className="kpi-sub tabular">Triage score: {risk.score} / 100</div>
          </div>
          <div className={`kpi-card lv-${incident.amountLost > 0 ? "critical" : "medium"}`}>
            <span className="label">Financial impact</span>
            <div className="kpi-val tabular">
              {incident.amountLost > 0 ? `₹${Number(incident.amountLost).toLocaleString("en-IN")}` : "₹0"}
            </div>
            <div className="kpi-sub">
              {exposures.length ? exposures.join(", ") : "No credential loss logged"}
            </div>
          </div>
          <div className={`kpi-card lv-${hasTimeline ? "high" : "low"}`}>
            <span className="label">Evidence logged</span>
            <div className="kpi-val tabular">{(incident.reportedEvents || []).length} events</div>
            <div className="kpi-sub">{cat ? cat.label : "No incident logged"}</div>
          </div>
          <div className="kpi-card lv-low">
            <span className="label">Recovery progress</span>
            <div className="kpi-val tabular">{doneCount} of {plan.length}</div>
            <div className="kpi-sub">
              <a href="#recovery" onClick={e => { e.preventDefault(); navigate("recovery"); }}>
                Open checklist and draft
              </a>
            </div>
          </div>
        </div>

        <div className="grid2-asym">
          <div className="card flat stack">
            <div className="risk-top">
              <h3>Recent suspicious activity</h3>
              <a
                className="small"
                href="#timeline"
                onClick={e => { e.preventDefault(); navigate("timeline"); }}
              >
                View full timeline
              </a>
            </div>
            {recentEvents.length ? (
              <div className="act-list">
                {recentEvents.map((ev, idx) => (
                  <div key={idx} className="act-row">
                    <div>
                      <div className="small">
                        <strong>{ev.type || "Event"}</strong> · {ev.from || "Source"}
                      </div>
                      <div className="small muted">
                        {ev.text.length > 95 ? `${ev.text.slice(0, 95)}…` : ev.text}
                      </div>
                    </div>
                    <span className="meta-tag mono">{ev.time || `Day ${ev.day || 1}`}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="small muted">No suspicious activity recorded yet.</p>
            )}
          </div>

          <div className="card flat stack">
            <div className="risk-top">
              <h3>Response workflow</h3>
              <a
                className="small"
                href="#companion"
                onClick={e => { e.preventDefault(); navigate("companion"); }}
              >
                Continue in Helpdesk
              </a>
            </div>
            <div className="stage-bar">
              <a
                className="stage-step on"
                href="#analyze"
                onClick={e => { e.preventDefault(); navigate("analyze"); }}
              >
                <strong>1. Detect</strong>
                <span>Analyze message and URL</span>
              </a>
              <a
                className={`stage-step${hasTriage ? " on" : ""}`}
                href="#companion"
                onClick={e => { e.preventDefault(); navigate("companion"); }}
              >
                <strong>2. Helpdesk</strong>
                <span>Triage, laws and Q&amp;A</span>
              </a>
              <a
                className={`stage-step${hasTimeline ? " on" : ""}`}
                href="#timeline"
                onClick={e => { e.preventDefault(); navigate("timeline"); }}
              >
                <strong>3. Investigate</strong>
                <span>Evidence and chain</span>
              </a>
              <a
                className={`stage-step${plan.length ? " on" : ""}`}
                href="#recovery"
                onClick={e => { e.preventDefault(); navigate("recovery"); }}
              >
                <strong>4. Recover</strong>
                <span>1930, draft and shield</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Lifecycle modules */}
      <div className="grid3">
        {LIFECYCLE_GROUPS.map(grp => (
          <div key={grp.title} className="card life stack">
            <div>
              <h2>{grp.title}</h2>
              <p className="muted small">{grp.subtitle}</p>
            </div>
            <div className="life-list">
              {grp.items.map(item => (
                <a
                  key={item.id}
                  className="life-item"
                  href={`#${item.id}`}
                  onClick={e => { e.preventDefault(); navigate(item.id); }}
                >
                  <div className="life-item-head">
                    <strong>{item.label}</strong>
                    <ArrowRight size={16} strokeWidth={1.5} className="muted" />
                  </div>
                  <span className="small muted">{item.desc}</span>
                </a>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Sample Walkthrough + Official Sources */}
      <div className="grid2">
        <div className="card flat stack">
          <h2>Sample case walkthrough (Bengaluru)</h2>
          <p className="small">
            Priya receives an SMS claiming her SBI KYC expires today. Minutes later a caller posing as bank security warns her account will be blocked, asks for an OTP, gets her to install QuickSupport, and has her enter her UPI PIN. ₹9,800 is debited. The next day, a fake "recovery cell" asks for a fee to return the money.
          </p>
          <p className="muted small">All names, phone numbers, and transaction references in the sample case are fictional.</p>
        </div>

        <div className="card stack">
          <div className="risk-top">
            <h2>Official Indian cyber fraud frameworks</h2>
            <span className="meta-tag">Verified sources</span>
          </div>
          <ul className="plain small">
            {NATIONAL_CONTEXT.notes.map((note, idx) => (
              <li key={idx}>{note}</li>
            ))}
          </ul>
          <div className="row small">
            <a className="chip" href="https://cybercrime.gov.in/" target="_blank" rel="noopener noreferrer">
              <span>cybercrime.gov.in (I4C / MHA)</span>
              <ExternalLink size={14} strokeWidth={1.5} />
            </a>
            <a className="chip" href="https://sancharsaathi.gov.in/" target="_blank" rel="noopener noreferrer">
              <span>sancharsaathi.gov.in (Chakshu)</span>
              <ExternalLink size={14} strokeWidth={1.5} />
            </a>
            <a className="chip" href="https://rbidocs.rbi.org.in/rdocs/content/pdfs/BEAWARE07032022.pdf" target="_blank" rel="noopener noreferrer">
              <span>RBI BE(A)WARE Booklet</span>
              <ExternalLink size={14} strokeWidth={1.5} />
            </a>
            <a className="chip" href="https://www.indiacode.nic.in/" target="_blank" rel="noopener noreferrer">
              <span>India Code (IT Act &amp; BNS 2023)</span>
              <ExternalLink size={14} strokeWidth={1.5} />
            </a>
          </div>
        </div>
      </div>

      <p className="foot">
        This civic prototype runs locally in your browser using rule-based checks and public Indian government reference sources. It helps you prepare and organize details — it does not replace police, courts, or lawyers, and cannot reverse transactions or guarantee fund recovery.
      </p>
    </section>
  );
}
