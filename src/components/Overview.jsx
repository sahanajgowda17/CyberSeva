import React from "react";
import {
  AlertCircle,
  ArrowRight,
  ChevronRight,
  ExternalLink,
  MessageSquareText,
  PhoneCall,
  Search,
  ShieldCheck
} from "lucide-react";
import { NATIONAL_CONTEXT, SCAM_TYPOLOGIES } from "../data/govDatasets.js";
import { assessVictimRisk, buildActionPlan } from "../core/engine.js";
import { useVictim } from "../context/VictimContext.jsx";
import { LEVEL_LABELS, Pill } from "./ui/Primitives.jsx";

const MORE_TOOLS = [
  {
    id: "recovery",
    title: "Report to 1930 and get a complaint draft",
    desc: "See your next steps in order and copy a draft for cybercrime.gov.in"
  },
  {
    id: "timeline",
    title: "Keep my evidence in order",
    desc: "List calls, messages and payments in the order they happened"
  },
  {
    id: "verify",
    title: "Is this a real bank or government number?",
    desc: "Check a caller, link or website against official Indian records"
  },
  {
    id: "journey",
    title: "What will the scammer try next?",
    desc: "See how a scam call unfolds step by step"
  },
  {
    id: "second",
    title: "Beware of fake recovery agents",
    desc: "Check a follow-up message offering to get your money back for a fee"
  },
  {
    id: "family",
    title: "Ask a family member for help",
    desc: "Share only what you choose with someone you trust"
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

  const isDemo = !companionSynced && incident.source === "demo";
  const showUserCase = !isDemo && (companionSynced || Boolean(incident.rawNarrative) || incident.amountLost > 0);

  const risk = showUserCase ? assessVictimRisk(incident) : null;
  const cat = showUserCase ? SCAM_TYPOLOGIES[incident.primaryCategory] : null;
  const plan = showUserCase ? buildActionPlan(incident) : [];
  const doneCount = showUserCase ? plan.filter(x => recoveryDone[x.id]).length : 0;

  return (
    <section className="mod home-wrap" aria-labelledby="overview-title">
      {/* 1. Hero */}
      <div className="home-hero">
        <h1 id="overview-title" className="home-h1">
          Lost money to online fraud? Act fast. Here's what to do.
        </h1>
        <p className="home-sub">
          Tell us what happened in English, Hindi or Kannada. We'll guide you through each step, one at a time.
        </p>
        <div className="home-hero-actions">
          <button
            type="button"
            className="btn accent huge"
            onClick={() => navigate("companion")}
          >
            <MessageSquareText size={20} strokeWidth={1.75} />
            <span>Get help now</span>
          </button>
          <a className="btn ghost huge" href="tel:1930">
            <PhoneCall size={20} strokeWidth={1.75} />
            <span>Call 1930</span>
          </a>
        </div>
        <p className="small muted">
          Free. No sign-in. What you type stays on your device.
        </p>
      </div>

      {/* 2. "Your case" strip — only when visitor has a real case */}
      {showUserCase && (
        <div className={`card your-case lv-${risk.level}`} role="region" aria-label="Your case">
          <div className="your-case-info">
            <div className="row">
              <strong>Your case</strong>
              <Pill level={risk.level}>{LEVEL_LABELS[risk.level]}</Pill>
            </div>
            <p className="small">
              {cat ? cat.label : "Reported incident"} ·{" "}
              <span className="tabular">
                {incident.amountLost > 0
                  ? `₹${Number(incident.amountLost).toLocaleString("en-IN")} lost`
                  : "₹0 lost"}
              </span>{" "}
              ·{" "}
              <span className="tabular">{doneCount} of {plan.length} steps done</span>
            </p>
          </div>
          <button
            type="button"
            className="btn"
            onClick={() => navigate("recovery")}
          >
            <span>Continue my steps</span>
            <ArrowRight size={16} strokeWidth={1.5} />
          </button>
        </div>
      )}

      {/* 3. What do you need help with? */}
      <div className="stack">
        <h2 className="home-section-title">What do you need help with?</h2>
        <div className="grid3 help-grid">
          <button
            type="button"
            className="help-card featured"
            onClick={() => navigate("companion")}
          >
            <span className="help-icon-wrap">
              <MessageSquareText size={22} strokeWidth={1.6} />
            </span>
            <strong className="help-title">I think I was scammed</strong>
            <span className="help-desc">
              Step-by-step help to report it and try to get your money back.
            </span>
            <span className="help-cta">
              <span>Start now</span>
              <ArrowRight size={16} strokeWidth={1.75} />
            </span>
          </button>

          <button
            type="button"
            className="help-card"
            onClick={() => navigate("analyze")}
          >
            <span className="help-icon-wrap">
              <Search size={22} strokeWidth={1.6} />
            </span>
            <strong className="help-title">Is this message or call safe?</strong>
            <span className="help-desc">
              Paste a message or tell us who called. We'll tell you if it looks like a scam.
            </span>
            <span className="help-cta">
              <span>Check it</span>
              <ArrowRight size={16} strokeWidth={1.75} />
            </span>
          </button>

          <button
            type="button"
            className="help-card"
            onClick={() => navigate("simulate")}
          >
            <span className="help-icon-wrap">
              <ShieldCheck size={22} strokeWidth={1.6} />
            </span>
            <strong className="help-title">Help me stay safe</strong>
            <span className="help-desc">
              Practise spotting scams and set up help from someone you trust.
            </span>
            <span className="help-cta">
              <span>Learn how</span>
              <ArrowRight size={16} strokeWidth={1.75} />
            </span>
          </button>
        </div>
      </div>

      {/* 4. One-line safety tip */}
      <div className="safety-tip" role="note">
        <AlertCircle size={18} strokeWidth={1.6} className="safety-tip-icon" />
        <p className="small">
          <strong>Remember:</strong> the police, CBI, ED and RBI never ask for money over a video call and never ask you to move money to a 'safe account'.
        </p>
      </div>

      {/* 5. Three collapsed <details> sections */}
      <div className="stack-xs">
        <details className="card home-details">
          <summary className="home-summary">
            <span>More tools</span>
            <ChevronRight size={18} strokeWidth={1.6} className="summary-chevron" />
          </summary>
          <div className="more-tools-grid">
            {MORE_TOOLS.map(tool => (
              <a
                key={tool.id}
                href={`#${tool.id}`}
                className="more-tool-link"
                onClick={e => {
                  e.preventDefault();
                  navigate(tool.id);
                }}
              >
                <strong>{tool.title}</strong>
                <span className="small muted">{tool.desc}</span>
              </a>
            ))}
          </div>
        </details>

        <details className="card home-details">
          <summary className="home-summary">
            <span>See an example case</span>
            <ChevronRight size={18} strokeWidth={1.6} className="summary-chevron" />
          </summary>
          <div className="stack home-details-body">
            <p className="small">
              Priya gets an SMS saying her SBI KYC expires today. A caller posing as bank security warns her account will be blocked, asks for an OTP, gets her to install QuickSupport, and has her enter her UPI PIN — ₹9,800 is taken. The next day, a fake "recovery cell" asks for a fee to return it.
            </p>
            <p className="small muted">All names and numbers in this example are made up.</p>
            <div>
              <button
                type="button"
                className="btn ghost"
                onClick={startDemoWalkthrough}
              >
                <span>Walk me through this example</span>
                <ArrowRight size={16} strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </details>

        <details className="card home-details">
          <summary className="home-summary">
            <span>Official sources</span>
            <ChevronRight size={18} strokeWidth={1.6} className="summary-chevron" />
          </summary>
          <div className="stack home-details-body">
            <ul className="plain small">
              {NATIONAL_CONTEXT.notes.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
            <div className="row small">
              <a className="chip" href="https://cybercrime.gov.in/" target="_blank" rel="noopener noreferrer">
                <span>cybercrime.gov.in</span>
                <ExternalLink size={14} strokeWidth={1.5} />
              </a>
              <a className="chip" href="https://sancharsaathi.gov.in/" target="_blank" rel="noopener noreferrer">
                <span>sancharsaathi.gov.in</span>
                <ExternalLink size={14} strokeWidth={1.5} />
              </a>
              <a className="chip" href="https://rbidocs.rbi.org.in/rdocs/content/pdfs/BEAWARE07032022.pdf" target="_blank" rel="noopener noreferrer">
                <span>RBI BE(A)WARE booklet</span>
                <ExternalLink size={14} strokeWidth={1.5} />
              </a>
              <a className="chip" href="https://www.indiacode.nic.in/" target="_blank" rel="noopener noreferrer">
                <span>India Code</span>
                <ExternalLink size={14} strokeWidth={1.5} />
              </a>
            </div>
          </div>
        </details>
      </div>
    </section>
  );
}
