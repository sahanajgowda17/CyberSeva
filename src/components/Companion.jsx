import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, Mic, MicOff, PhoneCall, Send } from "lucide-react";
import { SCAM_TYPOLOGIES } from "../data/govDatasets.js";
import { assessVictimRisk, buildActionPlan, matchIndianLaws } from "../core/engine.js";
import { QUICK_SCENARIOS } from "../core/companionEngine.js";
import { useVictim } from "../context/VictimContext.jsx";
import { EN_COPY } from "@/copy/en";
import { COMPANION_SCENARIO_LABELS } from "@/copy/index";
import { PLAIN_CATEGORIES, plainActionTitle } from "@/copy/plain";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusVerdict } from "@/components/ui/StatusVerdict";
import { FlowButton } from "@/components/ui/flow-button";

const PLAIN_SCENARIO_LABELS = [
  "Fake bank call",
  "Fake police video call",
  "Refund or QR code trick",
  "Job or task scam"
];

function splitBotReply(text) {
  const clean = String(text || "").trim();
  const words = clean.split(/\s+/);
  if (words.length <= 40) return { short: clean, rest: "" };
  const short = words.slice(0, 38).join(" ") + "…";
  return { short, rest: clean };
}

function renderFormattedText(text) {
  const str = String(text || "");
  const parts = str.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function Companion() {
  const { companion, navigate, lang, setLang, copy } = useVictim();
  const {
    messages,
    incident,
    processing,
    speechLang,
    setSpeechLang,
    sendMessage
  } = companion;

  const [inputText, setInputText] = useState("");
  const [voiceStatus, setVoiceStatus] = useState("");
  const [listening, setListening] = useState(false);

  const recognitionRef = useRef(null);
  const msgEndRef = useRef(null);

  useEffect(() => {
    msgEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, processing]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch { /* noop */ }
      }
    };
  }, []);

  const hasFacts = Boolean(
    incident.rawNarrative ||
    incident.amountLost > 0 ||
    messages.some(m => m.who === "user")
  );

  const risk = hasFacts ? assessVictimRisk(incident) : null;
  const plan = hasFacts ? buildActionPlan(incident).slice(0, 3) : [];
  const laws = hasFacts ? matchIndianLaws(incident) : [];
  const catLabel = PLAIN_CATEGORIES[incident.primaryCategory] || SCAM_TYPOLOGIES[incident.primaryCategory]?.label || "suspicious scam";

  const handleSend = () => {
    const trimmed = inputText.trim();
    if (!trimmed) {
      setVoiceStatus("Tell us what happened, or pick an example below.");
      return;
    }
    setVoiceStatus("");
    setInputText("");
    sendMessage(trimmed);
  };

  const toggleVoice = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceStatus("Voice input is not supported in this browser. Please type instead.");
      return;
    }
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }
    const rec = new SpeechRec();
    rec.lang = lang === "hi" ? "hi-IN" : lang === "kn" ? "kn-IN" : (speechLang || "en-IN");
    rec.interimResults = true;
    rec.continuous = false;
    recognitionRef.current = rec;
    setListening(true);

    let finalTranscript = "";
    rec.onresult = e => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalTranscript += t + " ";
        else interim += t;
      }
      setInputText((finalTranscript + interim).trim());
    };
    rec.onerror = () => {
      setListening(false);
      setVoiceStatus("Could not hear clearly. Please try again or type.");
    };
    rec.onend = () => {
      setListening(false);
    };
    rec.start();
  };

  return (
    <section className="mod" aria-labelledby="companion-title" lang={lang}>
      <PageHeader
        routeId="companion"
        titleId="companion-title"
        title={copy.companion.title}
        intro={copy.companion.intro}
      />

      <div className={hasFacts ? "grid2" : "stack"}>
        {/* Chat Card */}
        <div className="card stack">
            <div className="companion-chat-frame" aria-live="polite">
              {messages.map((m, idx) => {
                const isBot = m.who === "bot";
                const { short, rest } = isBot ? splitBotReply(m.text) : { short: m.text, rest: "" };
                return (
                  <div key={idx} className={`msg-bubble ${isBot ? "bot" : "user"}`}>
                    <p>{renderFormattedText(short)}</p>
                    {rest && (
                      <details className="secondary-panel">
                        <summary className="small">{copy.companion.readMore}</summary>
                        <p className="small">{renderFormattedText(rest)}</p>
                      </details>
                    )}
                    {m.chips?.length > 0 && idx === messages.length - 1 && (
                      <div className="row mt-2">
                        {m.chips.slice(0, 3).map((chip, cIdx) => (
                          <button
                            key={cIdx}
                            type="button"
                            className="chip-btn"
                            onClick={() => sendMessage(chip)}
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
              <div ref={msgEndRef} />
            </div>

            <div className="row">
              <button
                type="button"
                className="btn ghost"
                onClick={toggleVoice}
                aria-pressed={listening}
              >
                {listening ? <MicOff size={18} aria-hidden="true" /> : <Mic size={18} aria-hidden="true" />}
                <span>{listening ? copy.companion.stopSpeakBtn : copy.companion.speakBtn}</span>
              </button>

              <div className="seg" role="group" aria-label="Language">
                <button
                  type="button"
                  aria-pressed={lang === "en"}
                  onClick={() => { setLang("en"); setSpeechLang("en-IN"); }}
                >
                  English
                </button>
                <button
                  type="button"
                  lang="hi"
                  aria-pressed={lang === "hi"}
                  onClick={() => { setLang("hi"); setSpeechLang("hi-IN"); }}
                >
                  हिन्दी
                </button>
                <button
                  type="button"
                  lang="kn"
                  aria-pressed={lang === "kn"}
                  onClick={() => { setLang("kn"); setSpeechLang("kn-IN"); }}
                >
                  ಕನ್ನಡ
                </button>
              </div>
            </div>

            <div>
              <label className="label" htmlFor="compInput">
                {copy.companion.inputLabel}
              </label>
              <textarea
                id="compInput"
                rows={3}
                value={inputText}
                onChange={e => setInputText(e.target.value)}
                onKeyDown={e => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
              />
            </div>

            {voiceStatus && (
              <p className="small err-text" role="status">
                {voiceStatus}
              </p>
            )}

            <div className="row">
              <button
                type="button"
                className="btn"
                disabled={processing}
                onClick={handleSend}
              >
                <Send size={16} aria-hidden="true" />
                <span>{copy.companion.sendBtn}</span>
              </button>
            </div>

            <p className="small muted">{copy.common.langHonestyNote}</p>

            <div className="example-chips">
              <span className="label">{copy.common.tryExample}</span>
              <div className="row">
                {QUICK_SCENARIOS.slice(0, 4).map((sc, idx) => (
                  <button
                    key={sc.label}
                    type="button"
                    className="chip-btn"
                    onClick={() => sendMessage(sc.text)}
                  >
                    {(COMPANION_SCENARIO_LABELS[lang] || PLAIN_SCENARIO_LABELS)[idx] || sc.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right panel: hidden until first message is analysed */}
          {hasFacts && risk && (
            <div className="card stack" aria-live="polite">
              <h2>{EN_COPY.companion.whatWeFound}</h2>
              <StatusVerdict level={risk.level} subtitle={`Looks like a ${catLabel}.`} />

              <div className="stack-xs">
                <h3>{EN_COPY.companion.doTheseNow}</h3>
                <ul className="plain">
                  {plan.map(step => (
                    <li key={step.id}>{plainActionTitle(step.id, step.title)}</li>
                  ))}
                </ul>
              </div>

              <div className="row">
                <FlowButton
                  text={copy.common.call1930}
                  href="tel:1930"
                  variant="primary"
                  size="md"
                  icon={<PhoneCall size={18} aria-hidden="true" />}
                />
                <button
                  type="button"
                  className="btn"
                  onClick={() => navigate("recovery")}
                >
                  <span>{copy.companion.openTodoBtn}</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>

              <div>
                <a
                  href="#journey"
                  className="small"
                  onClick={e => {
                    e.preventDefault();
                    navigate("journey");
                  }}
                >
                  Next step on your journey →
                </a>
              </div>

              <details className="secondary-panel">
                <summary className="small">{EN_COPY.common.moreDetails}</summary>
                <div className="stack-xs small">
                  {risk.reasons?.length > 0 && (
                    <div>
                      <strong>Why we think so</strong>
                      <ul className="plain">
                        {risk.reasons.map((r, i) => <li key={i}>{r}</li>)}
                      </ul>
                    </div>
                  )}
                  {laws.length > 0 && (
                    <div>
                      <strong>Which laws apply</strong>
                      <ul className="plain">
                        {laws.map(l => (
                          <li key={l.code}>
                            {l.code} — {l.title}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div>
                    <strong>What you told us / what we guess</strong>
                    <p className="muted">
                      You told us: {incident.summaryText || "your message"}. We guess: {catLabel}.
                    </p>
                  </div>
                </div>
              </details>
            </div>
          )}
        </div>

        {hasFacts && (
          <div className="next-step-bar">
            <button type="button" className="btn" onClick={() => navigate("recovery")}>
              <span>{EN_COPY.companion.nextLabel}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        )}
    </section>
  );
}
