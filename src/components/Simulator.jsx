import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import { useVictim } from "../context/VictimContext.jsx";
import { EN_COPY } from "@/copy/en";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusVerdict } from "@/components/ui/StatusVerdict";

const SCENARIOS = [
  {
    t: "Fake refund",
    story: "A caller says your ₹2,000 refund is ready. He asks you to scan a QR code and enter your UPI PIN.",
    options: [
      ["Scan and enter my PIN", "scam", "Not safe. Entering your PIN sends money out. You never need a PIN to get money."],
      ["Hang up and check my shopping app", "clear", "Right. Real refunds show up in the app without any PIN."]
    ]
  },
  {
    t: "Fake police call",
    story: "A man on a video call says you are under digital arrest. He tells you to send ₹50,000 to a safe account.",
    options: [
      ["Stay on the call and pay", "scam", "Not safe. Real police never arrest people on video calls or ask for money."],
      ["End the call and tell family", "clear", "Right. Ending the call stops the pressure. Call 1930 if needed."]
    ]
  },
  {
    t: "Fake job",
    story: "A WhatsApp job offers ₹3,000 a day for liking videos. They ask for ₹8,000 first to unlock bigger tasks.",
    options: [
      ["Pay ₹8,000 to earn more", "scam", "Not safe. Real jobs never ask you to pay money to start work."],
      ["Stop and block the number", "clear", "Right. Save the chat and block them."]
    ]
  }
];

const SCALE_LABELS = [
  { n: 1, text: "1 Not sure" },
  { n: 2, text: "2" },
  { n: 3, text: "3" },
  { n: 4, text: "4" },
  { n: 5, text: "5 Very sure" }
];

const TAKEAWAYS = [
  "Never share an OTP or UPI PIN.",
  "Real police never call to demand money.",
  "Never pay a fee to get a refund or job."
];

export function Simulator() {
  const { navigate } = useVictim();
  const [pre, setPre] = useState(null);
  const [idx, setIdx] = useState(0);
  const [picks, setPicks] = useState([]);
  const [post, setPost] = useState(null);

  return (
    <section className="mod" aria-labelledby="sim-title">
      <PageHeader
        routeId="simulate"
        titleId="sim-title"
        title={EN_COPY.simulate.title}
        intro={EN_COPY.simulate.intro}
      />

      <div className="card stack">
        {pre === null ? (
          <>
            <h2>{EN_COPY.simulate.beforeTitle}</h2>
            <p>{EN_COPY.simulate.beforePrompt}</p>
            <div className="row">
              {SCALE_LABELS.map(item => (
                <button
                  key={item.n}
                  type="button"
                  className="chip-btn"
                  onClick={() => setPre(item.n)}
                >
                  {item.text}
                </button>
              ))}
            </div>
            <p className="small muted">{EN_COPY.simulate.scaleNote}</p>
          </>
        ) : idx < SCENARIOS.length ? (
          (() => {
            const s = SCENARIOS[idx];
            const ans = picks[idx];
            const picked = ans !== undefined ? s.options[ans] : null;
            return (
              <>
                <span className="label">Story {idx + 1} of 3 · {s.t}</span>
                <p>{s.story}</p>
                <div className="stack-xs">
                  {s.options.map((o, j) => (
                    <button
                      key={j}
                      type="button"
                      className={`opt${ans === j ? " picked" : ""}`}
                      disabled={ans !== undefined}
                      onClick={() => {
                        setPicks(prev => {
                          const next = [...prev];
                          next[idx] = j;
                          return next;
                        });
                      }}
                    >
                      {o[0]}
                    </button>
                  ))}
                </div>
                {picked && (
                  <>
                    <StatusVerdict verdict={picked[1]} subtitle={picked[2]} />
                    <div>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => setIdx(i => i + 1)}
                      >
                        {idx < SCENARIOS.length - 1 ? "Next story" : "Finish"}
                      </button>
                    </div>
                  </>
                )}
              </>
            );
          })()
        ) : post === null ? (
          <>
            <h2>{EN_COPY.simulate.afterTitle}</h2>
            <div className="row">
              {SCALE_LABELS.map(item => (
                <button
                  key={item.n}
                  type="button"
                  className="chip-btn"
                  onClick={() => setPost(item.n)}
                >
                  {item.text}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <h2>Well done</h2>
            <p>Confidence: before {pre}/5, after {post}/5.</p>
            <h3>{EN_COPY.simulate.takeawaysTitle}</h3>
            <ul className="plain">
              {TAKEAWAYS.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
            <div>
              <button
                type="button"
                className="btn ghost"
                onClick={() => {
                  setPre(null);
                  setIdx(0);
                  setPicks([]);
                  setPost(null);
                }}
              >
                Practise again
              </button>
            </div>
          </>
        )}
      </div>

      <div className="next-step-bar">
        <button type="button" className="btn" onClick={() => navigate("analyze")}>
          <span>{EN_COPY.simulate.nextLabel}</span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
