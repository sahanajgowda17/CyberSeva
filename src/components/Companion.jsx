import React, { useEffect, useRef, useState } from "react";
import { Copy, Download, ExternalLink, Mic, MicOff, RotateCcw, Send } from "lucide-react";
import { GOV_PORTALS, SCAM_TYPOLOGIES } from "../data/govDatasets.js";
import { LEGAL_SAFETY_DISCLAIMER } from "../data/legalCorpus.js";
import {
  assessVictimRisk,
  buildActionPlan,
  generateComplaintDraft,
  matchIndianLaws
} from "../core/engine.js";
import { QUICK_SCENARIOS } from "../core/companionEngine.js";
import { useVictim } from "../context/VictimContext.jsx";
import { Callout, Pill, RichText } from "./ui/Primitives.jsx";

function downloadBlob(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Companion() {
  const { companion, navigate } = useVictim();
  const {
    messages,
    incident,
    activeTab,
    setActiveTab,
    processing,
    speechLang,
    setSpeechLang,
    useGemini,
    setUseGemini,
    geminiKey,
    setGeminiKey,
    customDraftEdited,
    setCustomDraftEdited,
    customDraftText,
    setCustomDraftText,
    sendMessage,
    reset,
    updateIncident
  } = companion;

  const [inputText, setInputText] = useState("");
  const [voiceStatus, setVoiceStatus] = useState("");
  const [listening, setListening] = useState(false);
  const [copyStatus, setCopyStatus] = useState("Copy");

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

  const handleSend = () => {
    const trimmed = inputText.trim();
    if (!trimmed) {
      setVoiceStatus("Describe what happened or pick one of the sample situations above.");
      return;
    }
    setVoiceStatus("");
    setInputText("");
    sendMessage(trimmed);
  };

  const toggleVoice = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceStatus("Speech-to-text is not supported in this browser (try Chrome or Edge). You can type normally.");
      return;
    }
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }
    const rec = new SpeechRec();
    rec.lang = speechLang || "en-IN";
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
      setVoiceStatus(`Listening (${rec.lang})… Speak naturally, then stop or press Send.`);
    };
    rec.onerror = e => {
      setListening(false);
      setVoiceStatus(`Voice input stopped (${e.error || "unavailable"}). Check microphone permission or type below.`);
    };
    rec.onend = () => {
      setListening(false);
      if (finalTranscript.trim()) {
        setVoiceStatus("Voice captured. Review or edit above, then press Send.");
      }
    };
    try {
      rec.start();
    } catch (err) {
      setListening(false);
      setVoiceStatus(`Could not start microphone: ${err.message}`);
    }
  };

  const risk = assessVictimRisk(incident);
  const cat = SCAM_TYPOLOGIES[incident.primaryCategory] || SCAM_TYPOLOGIES.suspicious_contact_only;
  const laws = matchIndianLaws(incident);
  const actions = buildActionPlan(incident);
  const hasFacts = Boolean(
    incident.rawNarrative ||
    incident.amountLost ||
    incident.impersonatedOrg ||
    incident.sharedItems.otp ||
    incident.sharedItems.apk ||
    incident.suspectUrls.length
  );

  const confirmed = [];
  if (incident.impersonatedOrg) confirmed.push(`Alleged impersonation of ${incident.impersonatedOrg}`);
  if (incident.channel) confirmed.push(`Contact channel: ${incident.channel}`);
  if (incident.sharedItems.otp) confirmed.push("OTP shared");
  if (incident.sharedItems.upiPin) confirmed.push("UPI PIN entered/exposed");
  if (incident.sharedItems.apk || incident.sharedItems.screenShare) {
    confirmed.push(`Remote-access app / APK installed (${incident.suspiciousApps.join(", ") || "unverified app"})`);
  }
  if (incident.sharedItems.docs) confirmed.push("Identity documents (Aadhaar/PAN) shared");
  if (incident.amountLost > 0) confirmed.push(`Reported loss: ₹${Number(incident.amountLost).toLocaleString("en-IN")}`);
  if (incident.threats) confirmed.push("Threats / digital arrest / coercion reported");

  const draft = customDraftEdited ? customDraftText : generateComplaintDraft(incident);

  const sharedList = [];
  if (incident.sharedItems.otp) sharedList.push("OTP");
  if (incident.sharedItems.upiPin) sharedList.push("UPI PIN");
  if (incident.sharedItems.password) sharedList.push("Password");
  if (incident.sharedItems.cardDetails) sharedList.push("Card/CVV");
  if (incident.sharedItems.apk) sharedList.push("APK/Remote App");
  if (incident.sharedItems.screenShare) sharedList.push("Screen Share");
  if (incident.sharedItems.docs) sharedList.push("ID Documents");
  if (incident.sharedItems.clickedLink) sharedList.push("Clicked Link");
  if (incident.sharedItems.moneyTransferred) sharedList.push("Money Transfer");

  const takenList = [];
  if (incident.actionsTaken.called1930) takenList.push("Called 1930");
  if (incident.actionsTaken.informedBank) takenList.push("Informed Bank");
  if (incident.actionsTaken.filedPortal) takenList.push("Filed NCRP Complaint");
  if (incident.actionsTaken.uninstalledApp) takenList.push("Removed Suspicious App");
  if (incident.actionsTaken.changedPasswords) takenList.push("Changed Passwords/PINs");

  const evidenceChecklist = [
    "Screenshots of SMS, WhatsApp chats, or caller ID / call log",
    incident.amountLost > 0
      ? "Bank/UPI debit SMS, statement line, and UTR/Transaction reference"
      : "Any payment link, QR screenshot, or demand message received",
    incident.suspectUrls.length || incident.suspiciousApps.length
      ? "Suspicious URLs or installed app/APK name & permissions screenshots"
      : "Record of any links, websites, or handles mentioned",
    "1930 call reference number / bank complaint ticket number (if reported)"
  ];

  const tabs = [
    { id: "triage", label: "Threat & risk" },
    { id: "actions", label: `Action & police (${actions.length})` },
    { id: "legal", label: `Indian laws (${laws.length})` },
    { id: "evidence", label: "Evidence & draft" }
  ];

  const handleCopyDraft = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      setCopyStatus("Copied");
      setTimeout(() => setCopyStatus("Copy"), 1600);
    } catch {
      setCopyStatus("Press Ctrl+C");
    }
  };

  return (
    <section className="mod" aria-labelledby="companion-title">
      <div>
        <div className="eyebrow">Conversational cybercrime response companion</div>
        <h1 id="companion-title">Tell us what happened. Understand the threat. Know what to do next</h1>
        <p className="lede">
          Explain the incident in your own words by typing or voice input. CyberSeva asks targeted follow-up questions, separates confirmed facts from possibilities, lists potentially relevant Indian laws, and syncs your details across all modules.
        </p>
      </div>

      <div className="comp-grid">
        {/* LEFT: CHAT + VOICE */}
        <div className="card comp-chat-card">
          <div className="risk-top">
            <h2>Incident conversation</h2>
            <button
              type="button"
              className="btn ghost small"
              onClick={() => reset(true)}
            >
              <RotateCcw size={16} strokeWidth={1.5} />
              <span>Start fresh</span>
            </button>
          </div>

          <div>
            <span className="label">Sample situations</span>
            <div className="row">
              {QUICK_SCENARIOS.map(s => (
                <button
                  key={s.label}
                  type="button"
                  className="chip-btn"
                  onClick={() => sendMessage(s.text, true)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="comp-messages" aria-live="polite">
            {messages.map((m, idx) => {
              const isLast = idx === messages.length - 1;
              return (
                <div key={idx} className={`msg ${m.who === "user" ? "you" : "bot"}`}>
                  <div className="who">{m.who === "user" ? "You" : "CyberSeva Helpdesk"}</div>
                  <RichText text={m.text} />
                  {m.who === "bot" && isLast && m.chips && m.chips.length > 0 && (
                    <div className="chips">
                      {m.chips.map(c => (
                        <button
                          key={c}
                          type="button"
                          className="chip-btn"
                          onClick={() => sendMessage(c)}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            {processing && (
              <div className="msg bot">
                <div className="who">CyberSeva Helpdesk</div>
                <span className="muted">Checking details…</span>
              </div>
            )}
            <div ref={msgEndRef} />
          </div>

          <div className="comp-composer">
            <textarea
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Describe what happened in your own words (e.g. 'Someone called from SBI, I shared an OTP and ₹15,000 was debited 20 mins ago')"
              aria-label="Describe what happened"
            />
            <div className="composer-actions">
              <div className="row">
                <button
                  type="button"
                  className={`btn ghost small${listening ? " voice-active" : ""}`}
                  aria-pressed={listening}
                  onClick={toggleVoice}
                >
                  {listening ? <MicOff size={16} strokeWidth={1.5} /> : <Mic size={16} strokeWidth={1.5} />}
                  <span>{listening ? "Stop mic" : "Voice input"}</span>
                </button>
                <select
                  className="select-compact"
                  value={speechLang}
                  onChange={e => setSpeechLang(e.target.value)}
                  aria-label="Speech language"
                >
                  <option value="en-IN">English (IN)</option>
                  <option value="hi-IN">हिन्दी (HI)</option>
                  <option value="kn-IN">ಕನ್ನಡ (KN)</option>
                </select>
              </div>
              <button type="button" className="btn" onClick={handleSend}>
                <Send size={16} strokeWidth={1.5} />
                <span>Send</span>
              </button>
            </div>
            {voiceStatus && (
              <p className="small muted" aria-live="polite">{voiceStatus}</p>
            )}
          </div>
        </div>

        {/* RIGHT: LIVE INTELLIGENCE WORKBENCH */}
        <div className="stack">
          <div className={`card stack lv-${risk.level}`}>
            <div className="risk-top">
              <div>
                <span className="label">Incident assessment</span>
                <h2>{hasFacts ? cat.label : "Waiting for incident details"}</h2>
              </div>
              <Pill level={risk.level} />
            </div>
            {hasFacts ? (
              <>
                <p className="small">{risk.goldenHourStatus}</p>
                <div className="row small">
                  <a
                    className="chip"
                    href="#recovery"
                    onClick={e => { e.preventDefault(); navigate("recovery"); }}
                  >
                    Synced to Recovery ({actions.length} steps)
                  </a>
                  <a
                    className="chip"
                    href="#timeline"
                    onClick={e => { e.preventDefault(); navigate("timeline"); }}
                  >
                    Synced to Timeline ({incident.reportedEvents.length} events)
                  </a>
                </div>
              </>
            ) : (
              <p className="small muted">
                Describe what happened in the chat or pick a sample situation to see urgency triage, relevant Indian laws, reporting portals, and an editable complaint draft.
              </p>
            )}
          </div>

          <div className="comp-tabs" role="tablist" aria-label="Companion insights">
            {tabs.map(t => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={activeTab === t.id}
                onClick={() => setActiveTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          {activeTab === "triage" && (
            <div className="stack">
              <div className="card stack">
                <h2>1. Risk and urgency reasons</h2>
                {risk.reasons.length ? (
                  <ul className="plain small">
                    {risk.reasons.map((r, i) => <li key={i}>{r}</li>)}
                  </ul>
                ) : (
                  <p className="small muted">Share what happened to compute risk factors.</p>
                )}
                {risk.immediateConcerns.length > 0 && (
                  <div>
                    <span className="label">Immediate concerns</span>
                    <ul className="plain small">
                      {risk.immediateConcerns.map((c, i) => <li key={i}>{c}</li>)}
                    </ul>
                  </div>
                )}
                <Callout level="low" title="RBI zero/limited liability window">
                  {risk.rbiWindowStatus}
                </Callout>
                <p className="small muted">
                  Triage note: Urgency levels prioritize protective action. They are not a guarantee of financial loss or recovery outcome.
                </p>
              </div>

              <div className="card stack">
                <h2>2. Incident explanation (facts vs possibilities)</h2>
                <div className="reported-box">
                  <span className="label">Confirmed by you (reported facts)</span>
                  {confirmed.length ? (
                    <ul className="plain small">
                      {confirmed.map((c, i) => <li key={i}>{c}</li>)}
                    </ul>
                  ) : (
                    <p className="small muted">No specific facts extracted yet.</p>
                  )}
                </div>
                <div className="dashed stack">
                  <span className="label">System possibility &amp; modus operandi ({cat.source})</span>
                  <p className="small"><strong>What may have happened:</strong> {cat.summary}</p>
                  <p className="small"><strong>How manipulation typically works:</strong> {cat.manipulation}</p>
                  <p className="small"><strong>What could happen next:</strong> {cat.typicalNextMove}</p>
                  <div>
                    <span className="label">What to avoid doing</span>
                    <ul className="plain small">
                      {cat.avoidDoing.map((a, i) => <li key={i}>{a}</li>)}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "actions" && (
            <div className="stack">
              <div className="card stack">
                <div className="risk-top">
                  <h2>Personalized response plan</h2>
                  <a
                    className="btn ghost small"
                    href="#recovery"
                    onClick={e => { e.preventDefault(); navigate("recovery"); }}
                  >
                    Open full checklist
                  </a>
                </div>
                <div className="tasks">
                  {actions.map(a => (
                    <div key={a.id} className={`task-info lv-${a.lv}`}>
                      <div className="task-info-head">
                        <strong>{a.title}</strong>
                        <span className={`when lv-${a.lv}`}>{a.whenLabel}</span>
                      </div>
                      <p className="small">{a.detail}</p>
                      <p className="small muted"><strong>Why this matters:</strong> {a.why}</p>
                      {a.portalKey && GOV_PORTALS[a.portalKey] && (
                        <div className="row">
                          <a
                            className="chip"
                            href={GOV_PORTALS[a.portalKey].url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <span>{GOV_PORTALS[a.portalKey].name} ({GOV_PORTALS[a.portalKey].contact})</span>
                            <ExternalLink size={14} strokeWidth={1.5} />
                          </a>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="card stack">
                <h2>Police &amp; official reporting navigator</h2>
                <p className="small muted">
                  CyberSeva helps prepare your details — you must file the complaint yourself on official portals.
                </p>
                {Object.values(GOV_PORTALS).map(p => (
                  <div key={p.id} className="reported-box stack-xs">
                    <div className="risk-top">
                      <strong>{p.name}</strong>
                      <a className="chip" href={p.url} target="_blank" rel="noopener noreferrer">
                        <span>Official site</span>
                        <ExternalLink size={14} strokeWidth={1.5} />
                      </a>
                    </div>
                    <p className="small muted">{p.operator} · <strong>{p.contact}</strong></p>
                    <p className="small">{p.whenToUse}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "legal" && (
            <div className="stack">
              <Callout level="medium" title="Important legal safety notice">
                {LEGAL_SAFETY_DISCLAIMER}
              </Callout>
              {laws.length ? (
                laws.map((p, idx) => (
                  <details key={p.id} className="card stack" open={idx < 2}>
                    <summary className="legal-summary">
                      <strong>{p.act} — {p.section}: {p.title}</strong>
                      <span className="meta-tag">Potentially relevant</span>
                    </summary>
                    <div className="stack legal-body">
                      <p className="small"><strong>Simple explanation:</strong> {p.simpleExplanation}</p>
                      <p className="small"><strong>Statutory scope:</strong> {p.punishmentSummary}</p>
                      <p className="small"><strong>Why it may be relevant:</strong> {p.whyRelevant}</p>
                      <div>
                        <span className="label">Confirmed facts supporting relevance</span>
                        {p.supportingFacts.length ? (
                          <ul className="plain small">
                            {p.supportingFacts.map((f, i) => <li key={i}>{f}</li>)}
                          </ul>
                        ) : (
                          <p className="small muted">Based on general incident category; add exact facts in Evidence tab.</p>
                        )}
                      </div>
                      <div>
                        <span className="label">Information still needed / verify</span>
                        <ul className="plain small">
                          {p.missingFacts.map((m, i) => <li key={i}>{m}</li>)}
                        </ul>
                      </div>
                      <div className="row">
                        <a className="chip" href={p.sourceUrl} target="_blank" rel="noopener noreferrer">
                          <span>Official source: {p.sourceLabel}</span>
                          <ExternalLink size={14} strokeWidth={1.5} />
                        </a>
                      </div>
                    </div>
                  </details>
                ))
              ) : (
                <div className="card">
                  <p className="small muted">
                    Describe what happened (e.g., OTP shared, impersonation, money deducted, threats, or APK installed) to view potentially relevant provisions from the IT Act 2000, BNS 2023, and RBI circulars.
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === "evidence" && (
            <div className="stack">
              <div className="card stack">
                <h2>Incident summary and timeline</h2>
                <p className="small">
                  {incident.summaryText || `Suspected ${cat.label}${incident.amountLost > 0 ? ` involving ₹${Number(incident.amountLost).toLocaleString("en-IN")}` : ""}`}
                </p>
                <div className="grid2 small">
                  <div className="reported-box">
                    <strong>Shared / exposed:</strong> {sharedList.join(", ") || "None reported yet"}
                  </div>
                  <div className="reported-box">
                    <strong>Actions taken:</strong> {takenList.join(", ") || "None confirmed yet"}
                  </div>
                </div>
                {incident.reportedEvents.length > 0 && (
                  <div>
                    <span className="label">Chronological timeline</span>
                    <ul className="plain small">
                      {incident.reportedEvents.map((ev, idx) => (
                        <li key={idx}>
                          <strong>Step {idx + 1} ({ev.time || "Reported"} · {ev.type || "Message"}):</strong> {ev.text}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div>
                  <span className="label">Evidence checklist to preserve</span>
                  <ul className="plain small">
                    {evidenceChecklist.map((item, idx) => <li key={idx}>{item}</li>)}
                  </ul>
                </div>
              </div>

              <div className="card stack">
                <h2>Editable incident facts</h2>
                <p className="small muted">
                  Correcting any field updates the complaint draft, risk triage, and synced modules immediately.
                </p>
                <div className="grid2">
                  <div>
                    <label className="label" htmlFor="eDate">Date</label>
                    <input
                      type="text"
                      id="eDate"
                      value={incident.incidentDate}
                      onChange={e => updateIncident(inc => { inc.incidentDate = e.target.value; })}
                      placeholder="e.g. Today / 13 Dec 2026"
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="eTime">Time</label>
                    <input
                      type="text"
                      id="eTime"
                      value={incident.incidentTime}
                      onChange={e => updateIncident(inc => { inc.incidentTime = e.target.value; })}
                      placeholder="e.g. 14:30"
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="eAmt">Amount lost (₹)</label>
                    <input
                      type="number"
                      id="eAmt"
                      min="0"
                      value={incident.amountLost || 0}
                      onChange={e => updateIncident(inc => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        inc.amountLost = val;
                        inc.sharedItems.moneyTransferred = val > 0;
                      })}
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="eRef">Transaction ID / UTR</label>
                    <input
                      type="text"
                      id="eRef"
                      value={incident.txRef}
                      onChange={e => updateIncident(inc => { inc.txRef = e.target.value; })}
                      placeholder="e.g. 412398761234"
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="ePhones">Suspect phone(s)</label>
                    <input
                      type="text"
                      id="ePhones"
                      value={incident.suspectPhones.join(", ")}
                      onChange={e => updateIncident(inc => {
                        inc.suspectPhones = e.target.value.split(",").map(s => s.trim()).filter(Boolean);
                      })}
                      placeholder="Comma-separated"
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="eUpi">Suspect UPI / account</label>
                    <input
                      type="text"
                      id="eUpi"
                      value={incident.suspectUpiIds.join(", ")}
                      onChange={e => updateIncident(inc => {
                        inc.suspectUpiIds = e.target.value.split(",").map(s => s.trim()).filter(Boolean);
                      })}
                      placeholder="e.g. scam@ybl"
                    />
                  </div>
                </div>
                <div>
                  <label className="label" htmlFor="eUrls">Suspicious URLs or apps</label>
                  <input
                    type="text"
                    id="eUrls"
                    value={[...incident.suspectUrls, ...incident.suspiciousApps].join(", ")}
                    onChange={e => updateIncident(inc => {
                      const parts = e.target.value.split(",").map(s => s.trim()).filter(Boolean);
                      inc.suspectUrls = parts.filter(p => /http|\.[a-z]{2,}/i.test(p));
                      inc.suspiciousApps = parts.filter(p => !/http|\.[a-z]{2,}/i.test(p));
                    })}
                    placeholder="Links or APK/app names"
                  />
                </div>
              </div>

              <div className="card stack">
                <div className="risk-top">
                  <h2>Editable complaint draft</h2>
                  <div className="row">
                    <button type="button" className="btn ghost small" onClick={handleCopyDraft}>
                      <Copy size={16} strokeWidth={1.5} />
                      <span>{copyStatus}</span>
                    </button>
                    <button
                      type="button"
                      className="btn ghost small"
                      onClick={() => downloadBlob("cyberseva-complaint-draft.txt", draft, "text/plain")}
                    >
                      <Download size={16} strokeWidth={1.5} />
                      <span>Download .txt</span>
                    </button>
                    <button
                      type="button"
                      className="btn ghost small"
                      onClick={() => downloadBlob(
                        "cyberseva-incident-dossier.json",
                        JSON.stringify({
                          generatedAt: new Date().toISOString(),
                          disclaimer: LEGAL_SAFETY_DISCLAIMER,
                          incident,
                          riskTriage: risk,
                          potentiallyRelevantLaws: laws.map(l => ({
                            act: l.act,
                            section: l.section,
                            title: l.title,
                            supportingFacts: l.supportingFacts,
                            sourceUrl: l.sourceUrl
                          })),
                          actionPlan: actions
                        }, null, 2),
                        "application/json"
                      )}
                    >
                      <Download size={16} strokeWidth={1.5} />
                      <span>Export .json</span>
                    </button>
                  </div>
                </div>
                <p className="small muted">
                  Review carefully and submit yourself at{" "}
                  <a href="https://cybercrime.gov.in/" target="_blank" rel="noopener noreferrer">cybercrime.gov.in</a>. Never submitted automatically.
                </p>
                <textarea
                  className="draft-textarea"
                  value={draft}
                  onChange={e => {
                    setCustomDraftEdited(true);
                    setCustomDraftText(e.target.value);
                  }}
                  aria-label="Editable complaint draft"
                />
              </div>

              <div className="card stack">
                <h2>Use this incident across CyberSeva</h2>
                <div className="row">
                  <a className="btn ghost small" href="#recovery" onClick={e => { e.preventDefault(); navigate("recovery"); }}>
                    Recovery assistant
                  </a>
                  <a className="btn ghost small" href="#timeline" onClick={e => { e.preventDefault(); navigate("timeline"); }}>
                    Evidence timeline
                  </a>
                  <a className="btn ghost small" href="#verify" onClick={e => { e.preventDefault(); navigate("verify"); }}>
                    Trust verification
                  </a>
                  <a className="btn ghost small" href="#family" onClick={e => { e.preventDefault(); navigate("family"); }}>
                    Family safety (with consent)
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <details className="card flat">
        <summary className="small muted legal-summary">
          <strong>Technical &amp; optional Gemini API settings</strong>
          <span>Runs offline with rule-based extraction by default</span>
        </summary>
        <div className="stack settings-body">
          <p className="small muted">
            By default, CyberSeva extracts facts locally using deterministic rules and RBI / I4C / India Code datasets. You can optionally enter a Gemini API key below for conversational phrasing while keeping legal citations and 1930 guidance strictly rule-enforced.
          </p>
          <div className="grid2">
            <label className="check-row">
              <input
                type="checkbox"
                checked={useGemini}
                onChange={e => setUseGemini(e.target.checked)}
              />
              <span className="small">Use optional Gemini API phrasing</span>
            </label>
            <input
              type="password"
              value={geminiKey}
              onChange={e => setGeminiKey(e.target.value)}
              placeholder="Optional Gemini API key (memory only)"
              aria-label="Optional Gemini API key"
            />
          </div>
        </div>
      </details>
    </section>
  );
}
