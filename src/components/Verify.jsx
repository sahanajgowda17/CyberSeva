import React, { useEffect, useState } from "react";
import { ArrowRight, ExternalLink } from "lucide-react";
import { OFFICIAL_DIRECTORY } from "../data/govDatasets.js";
import { domainCheck } from "../core/engine.js";
import { useVictim } from "../context/VictimContext.jsx";
import { EN_COPY } from "@/copy/en";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusVerdict } from "@/components/ui/StatusVerdict";

export function Verify() {
  const { incident, companionSynced, navigate } = useVictim();
  const orgKeys = Object.keys(OFFICIAL_DIRECTORY);

  const [orgKey, setOrgKey] = useState("sbi");
  const [inputVal, setInputVal] = useState("");
  const [checkedVal, setCheckedVal] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (companionSynced) {
      if (incident.impersonatedOrgKey && OFFICIAL_DIRECTORY[incident.impersonatedOrgKey]) {
        setOrgKey(incident.impersonatedOrgKey);
      }
      if (incident.suspectUrls?.length > 0) {
        setInputVal(incident.suspectUrls[0]);
        setCheckedVal(incident.suspectUrls[0]);
      }
    }
  }, [companionSynced, incident.impersonatedOrgKey, incident.suspectUrls]);

  const org = OFFICIAL_DIRECTORY[orgKey] || OFFICIAL_DIRECTORY.sbi;
  const trimmed = checkedVal.trim();
  const looksLikePhone = trimmed && /^[+\d\s()-]{6,}$/.test(trimmed);
  const dc = trimmed && !looksLikePhone ? domainCheck(trimmed, org) : null;

  const handleCheck = () => {
    const v = inputVal.trim();
    if (!v) {
      setError("Enter a phone number or website first.");
      setCheckedVal("");
      return;
    }
    setError("");
    setCheckedVal(v);
  };

  let verdictProps = null;
  if (looksLikePhone) {
    verdictProps = {
      verdict: "careful",
      subtitle: "Caller IDs can be faked. Hang up and call the real number below."
    };
  } else if (dc) {
    if (dc.state === "match") {
      verdictProps = {
        verdict: "clear",
        subtitle: `This is the real ${org.name} website.`
      };
    } else if (dc.state === "match_other") {
      verdictProps = {
        verdict: "careful",
        subtitle: `This belongs to ${dc.orgName || "another office"}, not ${org.name}.`
      };
    } else {
      verdictProps = {
        verdict: "scam",
        subtitle: "This is NOT official. Don't use it."
      };
    }
  }

  return (
    <section className="mod" aria-labelledby="verify-title">
      <PageHeader
        routeId="verify"
        titleId="verify-title"
        title={EN_COPY.verify.title}
        intro={EN_COPY.verify.intro}
      />

      <div className="card stack">
        <div>
          <label className="label" htmlFor="vInput">
            {EN_COPY.verify.inputLabel}
          </label>
          <input
            id="vInput"
            type="text"
            value={inputVal}
            onChange={e => setInputVal(e.target.value)}
          />
        </div>

        <details className="secondary-panel">
          <summary className="small">{EN_COPY.verify.orgLabel} (optional)</summary>
          <div className="mt-2">
            <select id="vOrg" aria-label={EN_COPY.verify.orgLabel} value={orgKey} onChange={e => setOrgKey(e.target.value)}>
              {orgKeys.map(k => (
                <option key={k} value={k}>
                  {OFFICIAL_DIRECTORY[k].name}
                </option>
              ))}
            </select>
          </div>
        </details>

        {error && (
          <p className="small err-text" role="alert">
            {error}
          </p>
        )}

        <div>
          <button type="button" className="btn" onClick={handleCheck}>
            {EN_COPY.verify.checkBtn}
          </button>
        </div>
      </div>

      {verdictProps && (
        <div className="card stack" aria-live="polite">
          <StatusVerdict verdict={verdictProps.verdict} subtitle={verdictProps.subtitle} />

          <details className="secondary-panel">
            <summary className="small">{EN_COPY.verify.officialTitle}</summary>
            <div className="stack-xs small">
              {org.helpline && (
                <p>
                  <strong>Official helpline:</strong> {org.helpline}
                </p>
              )}
              {org.domains?.length > 0 && (
                <p>
                  <strong>Official website:</strong>{" "}
                  <a
                    href={`https://${org.domains[0]}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {org.domains[0]}
                    <span className="sr-only"> (opens in a new tab)</span>
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                </p>
              )}
            </div>
          </details>
        </div>
      )}

      <div className="next-step-bar">
        <button type="button" className="btn ghost" onClick={() => navigate("analyze")}>
          <span>{EN_COPY.verify.nextLabel}</span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
