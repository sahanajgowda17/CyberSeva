import React, { useState } from "react";
import { Callout } from "./ui/Primitives.jsx";

const SCENARIOS = [
  {
    t: "UPI refund",
    story: 'A caller says a ₹2,000 refund for a cancelled order is pending. He sends a QR code and asks you to scan it and enter your UPI PIN "to receive" the money.',
    options: [
      ["Scan the QR code and enter my UPI PIN", "unsafe", "The scan opens a payment, and your PIN approves it. ₹2,000 is not credited. Money is taken from your account instead. Receiving money never needs a PIN."],
      ["Scan the QR code but stop before the PIN", "risky", "Risky. There is no reason to scan at all. The caller now knows your number is active, and a rushed second step is where most people lose money."],
      ["Hang up and check the refund in the shopping app I used", "safe", "Safe. Real refunds show up in the app you ordered from and go back to your account without any action from you."]
    ]
  },
  {
    t: "Digital arrest",
    story: 'A video call from a man in uniform says a parcel with illegal items is in your name. You are "under digital arrest", must stay on camera and must move ₹50,000 to a "safe account" to clear your name.',
    options: [
      ["Stay on camera and transfer the money", "unsafe", "There is no such thing as digital arrest. Staying on camera cuts you off from anyone who could warn you, and the money goes to the scammers."],
      ["Ask for his badge number and stay on the call", "risky", "Risky. A badge number can be invented on the spot, and you are still isolated on the call."],
      ["End the call, tell a family member and report on 1930", "safe", "Safe. No agency arrests or questions people by video call or takes money to close a case. Ending the call breaks the pressure."]
    ]
  },
  {
    t: "Fake job offer",
    story: 'A WhatsApp job pays ₹3,000 a day for liking videos. After two small payouts, the "manager" asks for an ₹8,000 task deposit to unlock a bigger batch that pays much more.',
    options: [
      ["Pay the ₹8,000 to unlock the bigger batch", "unsafe", "The early payouts were bait. The deposit is the scam, and the batches keep growing so you keep paying."],
      ["Pay ₹1,000 first as a test", "risky", "Risky. Any deposit proves you will pay, and the next request will be larger."],
      ["Stop, keep the chat as evidence and report the number", "safe", "Safe. A real employer never charges to start work. Keep the chat and report it on the portal."]
    ]
  }
];

const OUTCOME_LEVEL = { unsafe: "critical", risky: "high", safe: "low" };
const OUTCOME_TITLE = { unsafe: "Unsafe choice", risky: "Risky choice", safe: "Safe choice" };

export function Simulator() {
  const [pre, setPre] = useState(null);
  const [idx, setIdx] = useState(0);
  const [picks, setPicks] = useState([]);
  const [post, setPost] = useState(null);

  const safeCount = picks.filter((p, i) => SCENARIOS[i]?.options[p]?.[1] === "safe").length;

  return (
    <section className="mod" aria-labelledby="sim-title">
      <div>
        <div className="eyebrow">Beyond fraud</div>
        <h1 id="sim-title">Scam awareness simulator</h1>
        <p className="lede">
          Three realistic scenarios. Choose what you would do, see what happens, and compare your confidence before and after.
        </p>
      </div>

      <div className="card stack sim-box">
        {pre === null ? (
          <>
            <h2>Before you start</h2>
            <p className="small">
              If a stranger called you tomorrow with a convincing story about your bank account, how sure are you that you would spot the scam?
            </p>
            <div className="row">
              {[1, 2, 3, 4, 5].map(n => (
                <button
                  key={n}
                  type="button"
                  className="chip-btn"
                  onClick={() => setPre(n)}
                >
                  {n}
                </button>
              ))}
            </div>
            <p className="small muted">1 means not sure at all. 5 means very sure.</p>
          </>
        ) : idx < SCENARIOS.length ? (
          (() => {
            const s = SCENARIOS[idx];
            const ans = picks[idx];
            const picked = ans !== undefined ? s.options[ans] : null;
            const safest = s.options.find(o => o[1] === "safe");
            return (
              <>
                <div className="risk-top">
                  <span className="label">Scenario {idx + 1} of 3 · {s.t}</span>
                  <div className="dots" aria-hidden="true">
                    {SCENARIOS.map((_, i) => (
                      <i key={i} className={i <= idx ? "on" : ""} />
                    ))}
                  </div>
                </div>
                <p className="sim-story">{s.story}</p>
                <span className="label">What do you do?</span>
                <div className="stack-xs">
                  {s.options.map((o, j) => {
                    const isPicked = ans === j;
                    const lv = OUTCOME_LEVEL[o[1]];
                    return (
                      <button
                        key={j}
                        type="button"
                        className={`opt${isPicked ? ` picked lv-${lv}` : ""}`}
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
                    );
                  })}
                </div>
                {picked && (
                  <>
                    <Callout level={OUTCOME_LEVEL[picked[1]]} title={OUTCOME_TITLE[picked[1]]}>
                      {picked[2]}
                    </Callout>
                    {picked[1] !== "safe" && safest && (
                      <p className="small muted">Safest option: {safest[0]}.</p>
                    )}
                    <div>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => setIdx(i => i + 1)}
                      >
                        {idx === SCENARIOS.length - 1 ? "See my result" : "Next scenario"}
                      </button>
                    </div>
                  </>
                )}
              </>
            );
          })()
        ) : post === null ? (
          <>
            <h2>After the scenarios</h2>
            <p className="small">
              You chose the safe option {safeCount} of 3 times. Now, how sure are you that you would spot a scam call?
            </p>
            <div className="row">
              {[1, 2, 3, 4, 5].map(n => (
                <button
                  key={n}
                  type="button"
                  className="chip-btn"
                  onClick={() => setPost(n)}
                >
                  {n}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <h2>Your result</h2>
            <div className="compare">
              <div>
                <span className="label">Safe choices</span>
                <strong className="tabular">{safeCount} of 3</strong>
              </div>
              <div>
                <span className="label">Confidence</span>
                <strong className="tabular">{pre} → {post}</strong>
              </div>
            </div>
            <p className="small">
              {safeCount === 3
                ? "You picked the safe option every time. The common thread is to stop, leave the call and check through a channel you found yourself."
                : "The safest move in every scenario was to stop, leave the conversation and check through a channel you found yourself."}
              {post - pre < 0
                ? " Your confidence went down, which can be a healthy result: knowing how convincing these scams are makes you more careful."
                : ""}
            </p>
            <div>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setPre(null);
                  setIdx(0);
                  setPicks([]);
                  setPost(null);
                }}
              >
                Try again
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
