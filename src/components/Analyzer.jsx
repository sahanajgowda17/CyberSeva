import React, { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { ACTIONS, analyze, gloss, highlightSegments, TACTICS } from "../core/engine.js";
import { useVictim } from "../context/VictimContext.jsx";
import { Callout, Meter, Pill } from "./ui/Primitives.jsx";

const SAMPLES = [
  { k: "Bank KYC SMS", t: "Dear customer, your SBI KYC expires today. Your account will be blocked in 10 minutes. Update immediately or tell me your OTP: http://sbi-kyc-update.in/login" },
  { k: "Bank OTP call", t: "Hello sir, I am calling from SBI security department. Your account will be blocked in 10 minutes. Tell me the OTP you just received to verify your account." },
  { k: "Kannada-English", t: "Nimma bank account block agutte, OTP heli. Your KYC expire aagide, immediately update madi." },
  { k: "Hindi-English", t: "Aapka account band ho jayega. Turant OTP share kijiye aur is link se app install karein: http://sbi-kyc-help.in/app.apk" },
  { k: "UPI refund", t: "Sir, you have a refund of ₹2,000 pending. Scan the QR code and enter your UPI PIN to receive it." },
  { k: "Digital arrest", t: "This is Inspector Verma from Mumbai Crime Branch. A parcel in your name with illegal items was found by customs. You are under digital arrest. Stay on video call, do not tell anyone, and transfer ₹50,000 for clearance." },
  { k: "Genuine OTP SMS", t: "482913 is your OTP for a payment of ₹450 at Amazon. Do not share it with anyone, including bank staff." }
];

const I18N = {
  en: {
    otp: "Never share an OTP. No bank or agency asks for it.",
    upipin: "The UPI PIN is only for sending money, never for receiving it.",
    apk: "Do not install apps from a caller or a link.",
    screen: "Do not share your screen with someone who contacted you.",
    qr: "You never need to scan a QR code to receive money.",
    transfer: "Do not send money to someone you cannot verify.",
    docs: "Do not send Aadhaar or PAN photos to a stranger.",
    none: "No scam pattern found. Stay careful anyway.",
    call: "Call your bank on the number on your card. If money is gone, call 1930."
  },
  hi: {
    otp: "OTP किसी को न बताएं। कोई बैंक या विभाग इसे नहीं मांगता।",
    upipin: "UPI PIN सिर्फ पैसे भेजने के लिए है, पैसे पाने के लिए नहीं।",
    apk: "फोन करने वाले या किसी लिंक से ऐप इंस्टॉल न करें।",
    screen: "अनजान व्यक्ति के साथ अपनी स्क्रीन शेयर न करें।",
    qr: "पैसे पाने के लिए QR स्कैन करने की ज़रूरत नहीं होती।",
    transfer: "जिसे आप जांच नहीं सकते, उसे पैसे न भेजें।",
    docs: "आधार या पैन की फोटो अनजान व्यक्ति को न भेजें।",
    none: "कोई ठगी का पैटर्न नहीं मिला। फिर भी सावधान रहें।",
    call: "बैंक को कार्ड के पीछे लिखे नंबर पर कॉल करें। पैसे कट गए हों तो 1930 पर कॉल करें।"
  },
  kn: {
    otp: "OTP ಯಾರಿಗೂ ಹೇಳಬೇಡಿ. ಯಾವ ಬ್ಯಾಂಕ್ ಅಥವಾ ಇಲಾಖೆಯೂ ಕೇಳುವುದಿಲ್ಲ.",
    upipin: "UPI PIN ಹಣ ಕಳುಹಿಸಲು ಮಾತ್ರ, ಹಣ ಪಡೆಯಲು ಅಲ್ಲ.",
    apk: "ಕರೆ ಮಾಡಿದವರು ಅಥವಾ ಲಿಂಕ್‌ನಿಂದ ಆ್ಯಪ್ ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಬೇಡಿ.",
    screen: "ಅಪರಿಚಿತರೊಂದಿಗೆ ನಿಮ್ಮ ಸ್ಕ್ರೀನ್ ಶೇರ್ ಮಾಡಬೇಡಿ.",
    qr: "ಹಣ ಪಡೆಯಲು QR ಸ್ಕ್ಯಾನ್ ಮಾಡುವ ಅಗತ್ಯವಿಲ್ಲ.",
    transfer: "ಪರಿಶೀಲಿಸಲಾಗದವರಿಗೆ ಹಣ ಕಳುಹಿಸಬೇಡಿ.",
    docs: "ಆಧಾರ್ ಅಥವಾ ಪ್ಯಾನ್ ಫೋಟೋವನ್ನು ಅಪರಿಚಿತರಿಗೆ ಕಳುಹಿಸಬೇಡಿ.",
    none: "ಯಾವುದೇ ವಂಚನೆಯ ಲಕ್ಷಣ ಕಂಡುಬಂದಿಲ್ಲ. ಆದರೂ ಎಚ್ಚರಿಕೆಯಿಂದಿರಿ.",
    call: "ಕಾರ್ಡ್ ಹಿಂಭಾಗದ ಸಂಖ್ಯೆಗೆ ಬ್ಯಾಂಕ್‌ಗೆ ಕರೆ ಮಾಡಿ. ಹಣ ಹೋಗಿದ್ದರೆ 1930 ಗೆ ಕರೆ ಮಾಡಿ."
  }
};

export function Analyzer() {
  const { incident, companionSynced, setAnalyzerSeedText, companion, navigate } = useVictim();
  const [text, setText] = useState(SAMPLES[0].t);
  const [analyzedText, setAnalyzedText] = useState(SAMPLES[0].t);
  const [lang, setLang] = useState("en");
  const [error, setError] = useState("");

  useEffect(() => {
    setAnalyzerSeedText(text);
  }, [text, setAnalyzerSeedText]);

  const handleAnalyze = (nextText = text, fromClick = false) => {
    const trimmed = nextText.trim();
    if (!trimmed) {
      if (fromClick) {
        setError("Paste a suspicious message or choose one of the sample scenarios above.");
      }
      setAnalyzedText("");
      return;
    }
    setError("");
    setAnalyzedText(trimmed);
  };

  const handleClear = () => {
    setText("");
    setAnalyzedText("");
    setError("");
  };

  const hasCompanionText = companionSynced && Boolean(incident.rawNarrative || incident.summaryText);

  const a = analyzedText ? analyze(analyzedText) : null;
  const segments = analyzedText ? highlightSegments(analyzedText) : [];
  const signs = a ? [
    ...a.tactics.map(k => ({ text: TACTICS[k].sign, bold: null })),
    ...a.actions.map(k => ({
      text: `Risk: ${ACTIONS[k].risk.toLowerCase()}.`,
      bold: `Asks you to ${ACTIONS[k].label.toLowerCase()}.`
    })),
    ...(a.link
      ? [{
          text: `Contains a link (${a.link.length > 46 ? a.link.slice(0, 46) + "…" : a.link}). Open official sites by typing the address yourself, never from a message.`,
          bold: null
        }]
      : [])
  ] : [];

  const safeMsg = a
    ? (a.actions.length
        ? ACTIONS[a.actions[0]].safe
        : a.level === "low"
          ? "No scam pattern found. This is a rule-based check, so stay careful with anything unexpected."
          : "Do not click or reply. Check the claim in the official app or website that you open yourself.")
    : "";

  const scoreFormula = a
    ? (a.score === 0
        ? "0 manipulation tactics and 0 risky action requests detected."
        : `${a.tactics.length} tactic(s) × 12 pts + ${a.actions.length} requested action(s)${
            a.tactics.includes("impersonation") && (a.tactics.includes("urgency") || a.tactics.includes("fear"))
              ? " + 15 pts combined pressure boost"
              : ""
          } (capped at 100).`)
    : "";

  const i18nDict = I18N[lang];
  const i18nLines = a
    ? (a.actions.length
        ? [...a.actions.slice(0, 3).map(k => i18nDict[k]), i18nDict.call]
        : [a.level === "low" ? i18nDict.none : i18nDict.call])
    : [];

  return (
    <section className="mod" aria-labelledby="analyze-title">
      <div>
        <div className="eyebrow">Before and during fraud</div>
        <h1 id="analyze-title">Scam and intent analyzer</h1>
        <p className="lede">
          Paste a message, SMS, or call transcript. It identifies the action the sender wants you to take, the tactics used, and what to do instead. English, Hindi-English, and Kannada-English are supported.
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
                    handleAnalyze(s.t);
                  }}
                >
                  {s.k}
                </button>
              ))}
              {hasCompanionText && (
                <button
                  type="button"
                  className="chip-btn"
                  onClick={() => {
                    const incText = incident.rawNarrative || incident.summaryText || "";
                    setText(incText);
                    handleAnalyze(incText);
                  }}
                >
                  Use Companion incident
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="label" htmlFor="anaText">Message or transcript</label>
            <textarea
              id="anaText"
              spellCheck={false}
              value={text}
              onChange={e => setText(e.target.value)}
            />
          </div>

          <div className="row">
            <button type="button" className="btn" onClick={() => handleAnalyze(text, true)}>
              Analyze
            </button>
            <button type="button" className="btn ghost" onClick={handleClear}>
              Clear
            </button>
            <span className="muted small">Runs locally in browser</span>
          </div>

          {error && (
            <p className="small err-text" aria-live="polite">{error}</p>
          )}
        </div>

        <div className="stack">
          {!a ? (
            <div className="card">
              <p className="muted small">
                Paste a message or choose a sample on the left to see the analysis.
              </p>
            </div>
          ) : (
            <>
              <div className={`card stack lv-${a.level}`}>
                <div className="risk-top">
                  <div>
                    <span className="label">Suspected category</span>
                    <h2>{a.category}</h2>
                  </div>
                  <Pill level={a.level} />
                </div>

                <div>
                  <Meter value={a.score} level={a.level} label={`Risk score ${a.score} of 100`} />
                  <div className="score-meta small muted">
                    <span>{scoreFormula}</span>
                    <span className="mono tabular">{a.score} / 100</span>
                  </div>
                </div>

                <div className="quote">
                  {segments.map((seg, i) =>
                    seg.match ? <mark key={i} className="hl">{seg.text}</mark> : <React.Fragment key={i}>{seg.text}</React.Fragment>
                  )}
                </div>

                <div>
                  <span className="label">Action the sender wants</span>
                  <div className="row">
                    {a.actions.length ? (
                      a.actions.map(k => (
                        <span key={k} className="chip act">{ACTIONS[k].label}</span>
                      ))
                    ) : (
                      <span className="muted small">None found</span>
                    )}
                  </div>
                </div>

                <div>
                  <span className="label">Tactics detected</span>
                  <div className="row">
                    {a.tactics.length ? (
                      a.tactics.map(k => (
                        <span key={k} className="chip tac">{TACTICS[k].label}</span>
                      ))
                    ) : (
                      <span className="muted small">None found</span>
                    )}
                  </div>
                </div>

                {a.lang !== "English" && (
                  <div className="dashed small">
                    <span className="label">Language: {a.lang} (rough normalised reading)</span>
                    <p>{gloss(analyzedText)}</p>
                  </div>
                )}

                {(a.score >= 10 || a.link) && (
                  <div className="row divider-top">
                    <button
                      type="button"
                      className="btn accent"
                      onClick={() => companion.ingestExternalText(analyzedText)}
                    >
                      <span>Open in Incident Helpdesk</span>
                      <ArrowRight size={16} strokeWidth={1.5} />
                    </button>
                    <a
                      className="btn ghost"
                      href="#verify"
                      onClick={e => { e.preventDefault(); navigate("verify"); }}
                    >
                      Verify sender or link
                    </a>
                  </div>
                )}
              </div>

              {signs.length > 0 && (
                <div className="card stack">
                  <h2>Warning signs</h2>
                  <ul className="plain small">
                    {signs.map((s, idx) => (
                      <li key={idx}>
                        {s.bold && <><strong>{s.bold}</strong>{" "}</>}
                        {s.text}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <Callout level="low" title="What to do">
                {safeMsg}
              </Callout>

              <div className="card stack">
                <div className="risk-top">
                  <h2>In your language</h2>
                  <div className="seg" role="group" aria-label="Language">
                    <button
                      type="button"
                      aria-pressed={lang === "en"}
                      onClick={() => setLang("en")}
                    >
                      English
                    </button>
                    <button
                      type="button"
                      lang="hi"
                      aria-pressed={lang === "hi"}
                      onClick={() => setLang("hi")}
                    >
                      हिन्दी
                    </button>
                    <button
                      type="button"
                      lang="kn"
                      aria-pressed={lang === "kn"}
                      onClick={() => setLang("kn")}
                    >
                      ಕನ್ನಡ
                    </button>
                  </div>
                </div>
                <div className="lang-box" lang={lang} aria-live="polite">
                  {i18nLines.map((line, i) => <p key={i}>{line}</p>)}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
