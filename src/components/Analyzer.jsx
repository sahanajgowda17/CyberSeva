import React, { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { ACTIONS, analyze, highlightSegments, TACTICS } from "../core/engine.js";
import { useVictim } from "../context/VictimContext.jsx";
import { EN_COPY } from "@/copy/en";
import { PLAIN_ACTIONS, PLAIN_TACTICS, riskToVerdict } from "@/copy/plain";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusVerdict } from "@/components/ui/StatusVerdict";
import { FlowButton } from "@/components/ui/flow-button";

const SAMPLES = [
  {
    k: "Fake bank SMS",
    t: "Dear customer, your SBI KYC expires today. Your account will be blocked in 10 minutes. Update immediately or tell me your OTP: http://sbi-kyc-update.in/login"
  },
  {
    k: "UPI refund trick",
    t: "Sir, you have a refund of ₹2,000 pending. Scan the QR code and enter your UPI PIN to receive it."
  },
  {
    k: "Safe bank OTP",
    t: "482913 is your OTP for a payment of ₹450 at Amazon. Do not share it with anyone, including bank staff."
  }
];

const I18N = {
  en: {
    otp: "Don't share the OTP. No bank asks for it.",
    upipin: "Don't enter your UPI PIN. You never need it to get money.",
    apk: "Don't install any app from a link or caller.",
    screen: "Don't share your phone screen with anyone.",
    qr: "Don't scan a QR code to receive money.",
    transfer: "Don't send money to anyone you cannot verify.",
    docs: "Don't send Aadhaar or PAN photos to a stranger.",
    none: "No warning signs found. Still, stay careful.",
    call: "Call your bank using the number on your card."
  },
  hi: {
    otp: "OTP किसी को न बताएं। कोई बैंक इसे नहीं मांगता।",
    upipin: "UPI PIN न डालें। पैसे पाने के लिए PIN नहीं लगता।",
    apk: "किसी लिंक या कॉल से ऐप इंस्टॉल न करें।",
    screen: "किसी अनजान व्यक्ति को अपनी स्क्रीन न दिखाएं।",
    qr: "पैसे पाने के लिए QR कोड स्कैन न करें।",
    transfer: "बिना जांच किए किसी को पैसे न भेजें।",
    docs: "आधार या पैन की फोटो किसी अनजान को न भेजें।",
    none: "कोई खतरा नहीं दिखा। फिर भी सावधान रहें।",
    call: "अपने बैंक कार्ड के पीछे लिखे नंबर पर कॉल करें।"
  },
  kn: {
    otp: "OTP ಯಾರಿಗೂ ಹೇಳಬೇಡಿ. ಯಾವ ಬ್ಯಾಂಕೂ ಇದನ್ನು ಕೇಳುವುದಿಲ್ಲ.",
    upipin: "UPI PIN ಹಾಕಬೇಡಿ. ಹಣ ಪಡೆಯಲು PIN ಬೇಕಾಗಿಲ್ಲ.",
    apk: "ಲಿಂಕ್ ಅಥವಾ ಕರೆಯಿಂದ ಆ್ಯಪ್ ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಬೇಡಿ.",
    screen: "ಅಪರಿಚಿತರೊಂದಿಗೆ ನಿಮ್ಮ ಸ್ಕ್ರೀನ್ ಹಂಚಿಕೊಳ್ಳಬೇಡಿ.",
    qr: "ಹಣ ಪಡೆಯಲು QR ಸ್ಕ್ಯಾನ್ ಮಾಡಬೇಡಿ.",
    transfer: "ಪರಿಶೀಲಿಸದೆ ಯಾರಿಗೂ ಹಣ ಕಳುಹಿಸಬೇಡಿ.",
    docs: "ಆಧಾರ್ ಅಥವಾ ಪ್ಯಾನ್ ಫೋಟೋ ಕಳುಹಿಸಬೇಡಿ.",
    none: "ಯಾವುದೇ ವಂಚನೆ ಲಕ್ಷಣ ಕಾಣಲಿಲ್ಲ. ಆದರೂ ಎಚ್ಚರವಿರಲಿ.",
    call: "ನಿಮ್ಮ ಬ್ಯಾಂಕ್ ಕಾರ್ಡ್ ಹಿಂದಿರುವ ಸಂಖ್ಯೆಗೆ ಕರೆ ಮಾಡಿ."
  }
};

export function Analyzer() {
  const { demoMode, setAnalyzerSeedText, companion, navigate, lang, setLang, copy } = useVictim();
  const [text, setText] = useState(() => (demoMode ? SAMPLES[0].t : ""));
  const [analyzedText, setAnalyzedText] = useState(() => (demoMode ? SAMPLES[0].t : ""));
  const [error, setError] = useState("");

  useEffect(() => {
    setAnalyzerSeedText(text);
  }, [text, setAnalyzerSeedText]);

  const handleCheck = (nextText = text) => {
    const trimmed = nextText.trim();
    if (!trimmed) {
      setError("Paste a message first, or pick an example below.");
      setAnalyzedText("");
      return;
    }
    setError("");
    setAnalyzedText(trimmed);
  };

  const a = analyzedText ? analyze(analyzedText) : null;
  const verdict = a ? riskToVerdict(a.level) : null;
  const segments = analyzedText ? highlightSegments(analyzedText) : [];

  const todoBullets = a
    ? [
      ...a.actions.map(k => I18N[lang][k]).filter(Boolean),
      ...(verdict !== "clear"
        ? [
          "Do not click links or share OTP/PIN. Check the sender or link in Verify.",
          "Call 1930 immediately if money was debited or you shared a PIN/OTP."
        ]
        : []),
      I18N[lang][a.actions.length ? "call" : "none"]
      ].slice(0, 4)
    : [];

  const whyBullets = a
    ? [
      ...(a.redFlags || []),
      ...a.tactics.map(k => PLAIN_TACTICS[k] || TACTICS[k]?.sign).filter(Boolean),
      ...a.actions.map(k => PLAIN_ACTIONS[k]).filter(Boolean),
        ...(a.link && !a.hasSuspiciousLink ? ["It has a web link. Never open bank links from a message."] : [])
      ].slice(0, 4)
    : [];

  return (
    <section className="mod" aria-labelledby="ana-title" lang={lang}>
      <PageHeader
        routeId="analyze"
        titleId="ana-title"
        title={copy.analyze.title}
        intro={copy.analyze.intro}
      />

      <div className="card stack">
        <div>
          <label className="label" htmlFor="anaText">
            {copy.analyze.inputLabel}
          </label>
          <textarea
            id="anaText"
            spellCheck={false}
            value={text}
            onChange={e => setText(e.target.value)}
            rows={4}
          />
        </div>

        {error && (
          <p className="small err-text" role="alert">
            {error}
          </p>
        )}

        <div className="row">
          <button type="button" className="btn" onClick={() => handleCheck(text)}>
            {copy.analyze.checkBtn}
          </button>
          {analyzedText && (
            <button
              type="button"
              className="btn ghost"
              onClick={() => {
                setText("");
                setAnalyzedText("");
                setError("");
              }}
            >
              Clear
            </button>
          )}
        </div>

        <p className="small muted">{copy.common.langHonestyNote}</p>

        <div className="example-chips">
          <span className="label">{copy.common.tryExample}</span>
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

      {a && (
        <div className="card stack" aria-live="polite">
          <StatusVerdict level={a.level} />

          <div className="stack-xs">
            <div className="risk-top">
              <h2>{copy.analyze.whatToDo}</h2>
              <div className="seg" role="group" aria-label="Language">
                <button type="button" aria-pressed={lang === "en"} onClick={() => setLang("en")}>
                  English
                </button>
                <button type="button" lang="hi" aria-pressed={lang === "hi"} onClick={() => setLang("hi")}>
                  हिन्दी
                </button>
                <button type="button" lang="kn" aria-pressed={lang === "kn"} onClick={() => setLang("kn")}>
                  ಕನ್ನಡ
                </button>
              </div>
            </div>
            <ul className="plain" lang={lang === "en" ? undefined : lang}>
              {todoBullets.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          {whyBullets.length > 0 && (
            <div className="stack-xs">
              <h3>{copy.analyze.whyWeThinkSo}</h3>
              <ul className="plain small">
                {whyBullets.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
              <div className="quote small">
                {segments.map((seg, i) =>
                  (seg.match || seg.hit) ? <mark key={i}>{seg.text}</mark> : <React.Fragment key={i}>{seg.text}</React.Fragment>
                )}
              </div>
            </div>
          )}

          <div className="row">
            {verdict !== "clear" && (
              <FlowButton
                text={copy.analyze.nextHelpBtn}
                variant="saffron"
                size="md"
                onClick={() => companion.ingestExternalText(analyzedText)}
              />
            )}
            <a
              href="#verify"
              className="btn ghost"
              onClick={e => {
                e.preventDefault();
                navigate("verify");
              }}
            >
              <span>{copy.analyze.checkSenderLink}</span>
              <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
            </a>
          </div>

          <details className="secondary-panel">
            <summary className="small">{copy.analyze.howWeDecided}</summary>
            <div className="stack-xs small muted">
              <p>Score: {a.score} / 100 ({a.level})</p>
              <p>{a.formula}</p>
            </div>
          </details>
        </div>
      )}
    </section>
  );
}
