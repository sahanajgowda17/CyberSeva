import React, { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { OFFICIAL_DIRECTORY } from "../data/govDatasets.js";
import { domainCheck } from "../core/engine.js";
import { useVictim } from "../context/VictimContext.jsx";
import { Callout, Pill } from "./ui/Primitives.jsx";

const ASK_OPTIONS = {
  otp: ["Share an OTP", "No bank, agency or company needs your OTP from you."],
  pin: ["Enter a PIN or password", "A PIN is only for you to approve your own payments."],
  money: ["Send or deposit money", "Genuine bodies do not collect money to close a case, release a parcel or clear a refund over a call."],
  app: ["Install an app", "Remote-access and APK installs are how phones get taken over."],
  link: ["Open a link", "Links in messages can be look-alikes. Type official addresses yourself."]
};

const CHANNEL_NOTE = {
  call: "A caller ID can be faked, so the number you see proves nothing.",
  sms: "Sender names on messages can be imitated and can appear inside genuine message threads.",
  wa: "Anyone can use a bank's logo and name as a WhatsApp profile.",
  mail: "Display names and logos in email are easy to copy."
};

export function Verify() {
  const { incident, companionSynced } = useVictim();
  const orgKeys = Object.keys(OFFICIAL_DIRECTORY);

  const [orgKey, setOrgKey] = useState("sbi");
  const [channel, setChannel] = useState("call");
  const [asks, setAsks] = useState({ otp: true, pin: false, money: false, app: false, link: true });
  const [domainInput, setDomainInput] = useState("http://sbi-kyc-update.in/login");

  useEffect(() => {
    if (companionSynced) {
      if (incident.impersonatedOrgKey && OFFICIAL_DIRECTORY[incident.impersonatedOrgKey]) {
        setOrgKey(incident.impersonatedOrgKey);
      }
      if (incident.suspectUrls.length > 0) {
        setDomainInput(incident.suspectUrls[0]);
      }
    }
  }, [companionSynced, incident.impersonatedOrgKey, incident.suspectUrls]);

  const org = OFFICIAL_DIRECTORY[orgKey] || OFFICIAL_DIRECTORY.sbi;
  const selectedAsks = Object.keys(ASK_OPTIONS).filter(k => asks[k]);
  const dc = domainInput ? domainCheck(domainInput, org) : null;

  let domainCallout = null;
  if (dc) {
    const map = {
      match: [
        "low",
        `Matches the verified directory: ${dc.d}`,
        `This address is listed for ${org.name}. Still, open it by typing it yourself rather than from a link.`
      ],
      match_other: [
        "medium",
        `Matches ${dc.orgName || "another official entity"}: ${dc.d}`,
        `This address belongs to ${dc.orgName || "another listed body"}, not ${org.name}.`
      ],
      lookalike: [
        "critical",
        `Look-alike address: ${dc.d}`,
        `It contains keywords of ${org.name} but is not one of its official addresses (${org.domains.join(", ")}). Do not open it.`
      ],
      suspicious_pattern: [
        "critical",
        `High-risk scam URL pattern: ${dc.d}`,
        "This link matches known phishing/APK lure patterns (e.g., fake KYC, URL shortener, or .apk). Do not open it."
      ],
      unknown: [
        "high",
        `Not in the verified directory: ${dc.d}`,
        `It is not an official address listed for ${org.name}. Treat it as unverified.`
      ]
    }[dc.state];
    domainCallout = { level: map[0], title: map[1], text: map[2] };
  }

  return (
    <section className="mod" aria-labelledby="verify-title">
      <div>
        <div className="eyebrow">Before and during fraud</div>
        <h1 id="verify-title">Trust verification assistant</h1>
        <p className="lede">
          A name, a caller ID, or a convincing voice proves nothing. Say who is contacting you and what they asked, and get the official way to check for yourself.
        </p>
      </div>

      <div className="grid2">
        <div className="card stack">
          <div>
            <label className="label" htmlFor="vOrg">They say they are from</label>
            <select id="vOrg" value={orgKey} onChange={e => setOrgKey(e.target.value)}>
              {orgKeys.map(k => (
                <option key={k} value={k}>{OFFICIAL_DIRECTORY[k].name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor="vCh">They reached you by</label>
            <select id="vCh" value={channel} onChange={e => setChannel(e.target.value)}>
              <option value="call">Phone call</option>
              <option value="sms">SMS</option>
              <option value="wa">WhatsApp</option>
              <option value="mail">Email</option>
            </select>
          </div>

          <div>
            <span className="label">They asked you to</span>
            <div className="checks">
              {Object.keys(ASK_OPTIONS).map(k => (
                <label key={k}>
                  <input
                    type="checkbox"
                    checked={Boolean(asks[k])}
                    onChange={e => setAsks(prev => ({ ...prev, [k]: e.target.checked }))}
                  />
                  <span>{ASK_OPTIONS[k][0]}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="label" htmlFor="vDom">A link or website they gave you (optional)</label>
            <input
              type="text"
              id="vDom"
              spellCheck={false}
              value={domainInput}
              onChange={e => setDomainInput(e.target.value)}
            />
          </div>
        </div>

        <div className="stack">
          <div className="card stack lv-high">
            <div className="risk-top">
              <div>
                <span className="label">Identity of the contact</span>
                <h2>Not verified</h2>
              </div>
              <Pill level="high" />
            </div>
            <p className="small">
              Nothing you have told us can confirm that this person works for {org.name}. {CHANNEL_NOTE[channel]}
            </p>
            {selectedAsks.length > 0 ? (
              <div>
                <span className="label">Red flags in what they asked</span>
                <ul className="plain small">
                  {selectedAsks.map(k => (
                    <li key={k}>
                      <strong>{ASK_OPTIONS[k][0]}.</strong> {ASK_OPTIONS[k][1]}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="muted small">Tick what they asked you to do to see the red flags.</p>
            )}
          </div>

          {domainCallout && (
            <Callout level={domainCallout.level} title={domainCallout.title}>
              {domainCallout.text}
            </Callout>
          )}

          <div className="card stack">
            <h2>Check it yourself</h2>
            <p className="small">{org.channel}</p>
            <div className="row">
              {org.domains.map(d => (
                <a
                  key={d}
                  className="chip"
                  href={`https://${d}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>{d}</span>
                  <ExternalLink size={14} strokeWidth={1.5} />
                </a>
              ))}
            </div>
            <p className="small muted">
              Say you will call back, hang up, then contact them on a channel you found yourself.
            </p>
          </div>
        </div>
      </div>

      <div className="card stack">
        <div>
          <h2>Verified Indian institutions directory</h2>
          <p className="muted small">Grounded in official Indian bank and government portal domains.</p>
        </div>
        <div className="scroll-x">
          <table className="dir">
            <thead>
              <tr>
                <th>Organisation</th>
                <th>Official websites</th>
                <th>Official verification rule</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              {Object.values(OFFICIAL_DIRECTORY).map(d => (
                <tr key={d.name}>
                  <td><strong>{d.name}</strong></td>
                  <td className="mono">{d.domains.join(", ")}</td>
                  <td>{d.officialHelpline || ""}</td>
                  <td>Official website</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
