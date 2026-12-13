import React, { useEffect, useState } from "react";
import { ArrowRight, ExternalLink } from "lucide-react";
import { OFFICIAL_DIRECTORY } from "../data/govDatasets.js";
import { domainCheck } from "../core/engine.js";
import { useVictim } from "../context/VictimContext.jsx";
import { EN_COPY } from "@/copy/en";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusVerdict } from "@/components/ui/StatusVerdict";

const OFFICIAL_HELPLINES = {
  "1930": {
    org: "National Cyber Crime Helpline (I4C / Ministry of Home Affairs)",
    purpose: "Immediate financial cyber fraud reporting (CFCFRMS) to freeze siphoned funds.",
    guidance: "Safe to call directly. Call immediately if money has been debited."
  },
  "112": {
    org: "Emergency Response Support System (Police / State ERSS)",
    purpose: "Immediate police assistance for active threats, coercion, or extortion.",
    guidance: "Safe to call directly in any emergency."
  },
  "14440": {
    org: "Reserve Bank of India (RBI) Sachet / Banking Helpline",
    purpose: "Report unauthorised digital lending apps or banking queries.",
    guidance: "Safe to call directly for official RBI guidance."
  },
  "155260": {
    org: "National Cyber Crime Helpline (Legacy / Alternate Number)",
    purpose: "Citizen financial cyber fraud reporting (migrated to 1930).",
    guidance: "Official government helpline; prefer dialing 1930."
  },
  "1800114000": {
    org: "National Consumer Helpline (Department of Consumer Affairs)",
    purpose: "Official consumer grievance and e-commerce dispute helpline.",
    guidance: "Safe to call directly."
  },
  "1915": {
    org: "National Consumer Helpline (Short Code)",
    purpose: "Official consumer grievance and e-commerce dispute helpline.",
    guidance: "Safe to call directly."
  }
};

const EXTRA_OFFICIAL_DOMAINS = {
  "cybercrime.gov.in": { org: "National Cyber Crime Reporting Portal (I4C / MHA)", purpose: "Official portal for cybercrime complaints." },
  "sancharsaathi.gov.in": { org: "Department of Telecommunications (Chakshu / CEIR)", purpose: "Report scam calls, SMS, WhatsApp, and lost/stolen phones." },
  "rbi.org.in": { org: "Reserve Bank of India (RBI)", purpose: "Official central bank portal and consumer advisories." },
  "cms.rbi.org.in": { org: "RBI Complaint Management System (CMS)", purpose: "Official RBI Ombudsman escalation portal." },
  "cert-in.org.in": { org: "CERT-In (MeitY)", purpose: "Indian Computer Emergency Response Team advisories." },
  "npci.org.in": { org: "National Payments Corporation of India (NPCI)", purpose: "Official UPI / RuPay / IMPS operator." },
  "uidai.gov.in": { org: "UIDAI (Aadhaar)", purpose: "Official Aadhaar portal." },
  "incometax.gov.in": { org: "Income Tax Department (India)", purpose: "Official e-Filing and tax portal." }
};

const URL_SHORTENERS = ["bit.ly", "tinyurl.com", "t.co", "rb.gy", "cutt.ly"];
const PHISHING_KEYWORDS = [
  "sbi", "hdfc", "icici", "axis", "paytm", "phonepe", "gpay",
  "kyc", "refund", "verify", "update", "challan", "customs"
];
const SUSPICIOUS_UPI_KEYWORDS = ["refund", "cashback", "kyc", "support", "care", "police", "cbi"];
const GOV_CLAIM_KEYWORDS = ["sbi", "hdfc", "icici", "axis", "bank", "rbi", "police", "cbi", "ed", "customs", "courier", "trai"];

function normalizeHost(raw) {
  let s = String(raw || "").trim().toLowerCase();
  s = s.replace(/^https?:\/\//, "").split("/")[0].split("?")[0].split("#")[0];
  s = s.replace(/:\d+$/, "").replace(/^www\./, "");
  return s;
}

export function verifyEntity(rawInput, selectedOrg, orgKey = "sbi") {
  const trimmed = String(rawInput || "").trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  const digitsOnly = trimmed.replace(/\D/g, "");
  const looksLikeUrl = /^https?:\/\//i.test(trimmed) || (/\.[a-z]{2,}/i.test(trimmed) && !trimmed.includes("@"));
  const looksLikeUpi = trimmed.includes("@") && !trimmed.includes(" ") && !looksLikeUrl;
  const looksLikePhone = !looksLikeUrl && !looksLikeUpi && (/^[+\d\s()-]{4,}$/.test(trimmed) || /^\d{4,13}$/.test(digitsOnly));

  // 1. Official Indian helplines
  if (looksLikePhone && OFFICIAL_HELPLINES[digitsOnly]) {
    const info = OFFICIAL_HELPLINES[digitsOnly];
    return {
      verdict: "clear",
      subtitle: `VERIFIED Official Helpline (${info.org}): ${info.purpose} ${info.guidance}`
    };
  }

  // 2. Standard 10-digit Indian mobile number (+91 or 6/7/8/9xxxxxxxxx)
  const mobileDigits = digitsOnly.length === 12 && digitsOnly.startsWith("91")
    ? digitsOnly.slice(2)
    : digitsOnly;
  if (looksLikePhone && /^[6-9]\d{9}$/.test(mobileDigits)) {
    const claimsOfficial = GOV_CLAIM_KEYWORDS.some(k => lower.includes(k)) || Boolean(orgKey);
    const orgNote = selectedOrg?.name ? ` (if claiming to be ${selectedOrg.name})` : "";
    return {
      verdict: "scam",
      subtitle: `High Risk${orgNote}: Standard 10-digit personal mobile number (+91 ${mobileDigits}). Indian banks, RBI, and police never use standard 10-digit personal mobile numbers for official notices or verification.${claimsOfficial ? " Hang up and verify independently." : ""}`
    };
  }

  // 3. Suspicious UPI handles
  if (looksLikeUpi) {
    const matchedUpiKw = SUSPICIOUS_UPI_KEYWORDS.find(k => lower.includes(k));
    if (matchedUpiKw) {
      return {
        verdict: "scam",
        subtitle: `High Risk UPI Handle: Contains "${matchedUpiKw}". Fraudsters use fake support/refund/police UPI handles. Remember: you NEVER enter a UPI PIN to receive money.`
      };
    }
    return {
      verdict: "careful",
      subtitle: "Unverified UPI Handle: Confirm the recipient's name inside your UPI app before sending money, or report suspicious requests on sancharsaathi.gov.in (Chakshu)."
    };
  }

  // 4. URL / Domain checks
  if (looksLikeUrl) {
    const host = normalizeHost(trimmed);

    // Check extra official domains & .gov.in / .nic.in
    const extraMatch = Object.keys(EXTRA_OFFICIAL_DOMAINS).find(d => host === d || host.endsWith("." + d));
    if (extraMatch) {
      const info = EXTRA_OFFICIAL_DOMAINS[extraMatch];
      return {
        verdict: "clear",
        subtitle: `VERIFIED Official Domain (${info.org}): ${info.purpose} Always verify the exact spelling in your browser bar.`
      };
    }

    const dc = domainCheck(trimmed, selectedOrg);
    if (dc.state === "match") {
      return {
        verdict: "clear",
        subtitle: `VERIFIED Official Website: Matches ${selectedOrg.name} (${selectedOrg.domains[0]}). ${selectedOrg.channel}`
      };
    }
    if (dc.state === "match_other") {
      return {
        verdict: "clear",
        subtitle: `VERIFIED Official Domain (${dc.orgName}): Official record in CyberSeva's verified directory (note: you selected ${selectedOrg.name}).`
      };
    }

    if (/\.apk(\?|$)/i.test(lower)) {
      return {
        verdict: "scam",
        subtitle: "High Risk (.apk download): Never install APK files from links or WhatsApp/SMS — they are commonly banking malware."
      };
    }
    if (URL_SHORTENERS.some(s => host === s || host.endsWith("." + s))) {
      return {
        verdict: "scam",
        subtitle: "High Risk (URL shortener): Official Indian banks and government portals do not send shortened links for KYC, refunds, or notices."
      };
    }
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
      return {
        verdict: "scam",
        subtitle: "High Risk (raw IP address): Legitimate Indian banks and government portals never use raw IP addresses."
      };
    }
    if (/^http:\/\//i.test(trimmed)) {
      return {
        verdict: "scam",
        subtitle: "High Risk (insecure http:// link): Official banking and government login/payment portals require HTTPS and official domains."
      };
    }
    const matchedBrand = PHISHING_KEYWORDS.find(k => host.includes(k));
    if (matchedBrand) {
      return {
        verdict: "scam",
        subtitle: `High Risk (lookalike domain): "${host}" contains "${matchedBrand}" on an unverified domain. Do not enter credentials, OTPs, or UPI PINs.`
      };
    }
    if (host.endsWith(".gov.in") || host.endsWith(".nic.in")) {
      return {
        verdict: "clear",
        subtitle: `VERIFIED Government of India Domain (${host}): Official .gov.in / .nic.in domain. Confirm the exact department name before submitting sensitive details.`
      };
    }

    return {
      verdict: "careful",
      subtitle: `Unverified Website (${host}): Not in CyberSeva's official Indian bank/government directory. Verify independently via your official bank card/app or sancharsaathi.gov.in (Chakshu).`
    };
  }

  // 5. Fallback for SMS sender IDs or other phone formats
  return {
    verdict: "careful",
    subtitle: "Unverified Caller / SMS Sender ID: Caller IDs and SMS headers can be spoofed. Verify independently via the number on your bank card/app or report on sancharsaathi.gov.in (Chakshu)."
  };
}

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
  const verdictProps = checkedVal ? verifyEntity(checkedVal, org, orgKey) : null;

  const handleCheck = () => {
    const v = inputVal.trim();
    if (!v) {
      setError("Enter a phone number, SMS sender ID, UPI handle, or website first.");
      setCheckedVal("");
      return;
    }
    setError("");
    setCheckedVal(v);
  };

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
              {(org.officialHelpline || org.helpline) && (
                <p>
                  <strong>Official helpline:</strong> {org.officialHelpline || org.helpline}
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
