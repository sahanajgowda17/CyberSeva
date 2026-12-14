import React, { useEffect, useRef, useState } from "react";
import { Copy, ExternalLink, ImagePlus, Trash2 } from "lucide-react";
import { analyze, secondScam } from "../core/engine.js";
import { analyzeEvidenceText, extractTextFromImageFile } from "../core/evidenceAnalyzer.js";
import { useVictim } from "../context/VictimContext.jsx";
import { PLAIN_CATEGORIES, PLAIN_SHARED_ITEMS } from "@/copy/plain";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusVerdict } from "@/components/ui/StatusVerdict";

const mins = e =>
  (e.day || 1) * 1440 +
  Number(String(e.time || "12:00").slice(0, 2)) * 60 +
  Number(String(e.time || "12:00").slice(3, 5));

export function Timeline() {
  const { incident, updateIncident, copy, lang } = useVictim();

  const [showAdd, setShowAdd] = useState(false);
  const [evType, setEvType] = useState("SMS");
  const [evDay, setEvDay] = useState("1");
  const [evTime, setEvTime] = useState("12:00");
  const [evFrom, setEvFrom] = useState("");
  const [evText, setEvText] = useState("");
  const [error, setError] = useState("");
  const [copyStatus, setCopyStatus] = useState(copy.timeline.copyPoliceBtn);

  // On-device screenshot upload & analyzer state (memory-only, never uploaded)
  const fileInputRef = useRef(null);
  const [shotPreviewUrl, setShotPreviewUrl] = useState("");
  const [shotFileName, setShotFileName] = useState("");
  const [shotText, setShotText] = useState("");
  const [shotOcrNote, setShotOcrNote] = useState("");
  const [shotResult, setShotResult] = useState(null);
  const [shotAddedMsg, setShotAddedMsg] = useState("");

  useEffect(() => {
    return () => {
      if (shotPreviewUrl) URL.revokeObjectURL(shotPreviewUrl);
    };
  }, [shotPreviewUrl]);

  const EV = [...(incident.reportedEvents || [])].sort((a, b) => mins(a) - mins(b));
  const senders = new Set(EV.map(e => e.from).filter(Boolean)).size || 1;
  const catLabel = PLAIN_CATEGORIES[incident.primaryCategory] || "suspicious scam";

  const sharedList = [];
  if (incident.sharedItems?.otp) sharedList.push(PLAIN_SHARED_ITEMS.otp);
  if (incident.sharedItems?.upiPin) sharedList.push(PLAIN_SHARED_ITEMS.upiPin);
  if (incident.sharedItems?.apk) sharedList.push(PLAIN_SHARED_ITEMS.apk);
  if (incident.sharedItems?.screenShare) sharedList.push(PLAIN_SHARED_ITEMS.screenShare);
  if (incident.sharedItems?.docs) sharedList.push(PLAIN_SHARED_ITEMS.docs);

  const handleScreenshotSelect = async file => {
    if (!file) return;
    if (shotPreviewUrl) URL.revokeObjectURL(shotPreviewUrl);
    const url = URL.createObjectURL(file);
    setShotPreviewUrl(url);
    setShotFileName(file.name);
    setShotAddedMsg("");
    setShotOcrNote("Checking screenshot on your device...");

    const ocr = await extractTextFromImageFile(file);
    if (ocr.ok && ocr.text) {
      setShotText(ocr.text);
      setShotOcrNote("Text read on your device.");
      setShotResult(analyzeEvidenceText(ocr.text));
    } else {
      setShotText("");
      setShotResult(analyzeEvidenceText(""));
      setShotOcrNote("Could not read text automatically in this browser. You can type or paste what the screenshot shows below.");
    }
  };

  const handleRemoveScreenshot = () => {
    if (shotPreviewUrl) URL.revokeObjectURL(shotPreviewUrl);
    setShotPreviewUrl("");
    setShotFileName("");
    setShotText("");
    setShotOcrNote("");
    setShotResult(null);
    setShotAddedMsg("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleAddScreenshotToCase = () => {
    if (!shotResult?.readable) return;
    const ext = shotResult.extracted;
    updateIncident(inc => {
      inc.reportedEvents.push({
        day: 1,
        time: new Date().toTimeString().slice(0, 5),
        type: "Screenshot",
        from: ext.upiIds[0] || ext.phones[0] || ext.urls[0] || shotFileName || "Screenshot",
        text: shotText.trim()
      });
      if (!inc.amountLost && ext.amounts[0]) {
        inc.amountLost = Number(ext.amounts[0]) || 0;
        inc.sharedItems.moneyTransferred = true;
      }
      if (!inc.txRef && ext.utrRefs[0]) inc.txRef = ext.utrRefs[0];
      ext.upiIds.forEach(u => { if (!inc.suspectUpiIds.includes(u)) inc.suspectUpiIds.push(u); });
      ext.phones.forEach(p => { if (!inc.suspectPhones.includes(p)) inc.suspectPhones.push(p); });
      ext.urls.forEach(u => { if (!inc.suspectUrls.includes(u)) inc.suspectUrls.push(u); });
    });
    setShotAddedMsg("Added to My Evidence & your case.");
  };

  const handleAdd = e => {
    e.preventDefault();
    if (!evText.trim()) {
      setError("Write what happened first.");
      return;
    }
    setError("");
    updateIncident(inc => {
      inc.reportedEvents.push({
        day: Number(evDay) || 1,
        time: evTime || "12:00",
        type: evType,
        from: evFrom.trim() || "Unknown",
        text: evText.trim()
      });
    });
    setEvText("");
    setEvFrom("");
    setShowAdd(false);
  };

  const handleCopyPolice = async () => {
    const lines = EV.map(
      item => `Day ${item.day || 1}, ${item.time || "12:00"} (${item.type} - ${item.from}): ${item.text}`
    ).join("\n");
    try {
      await navigator.clipboard.writeText(lines);
      setCopyStatus("Copied");
      setTimeout(() => setCopyStatus(copy.timeline.copyPoliceBtn), 1600);
    } catch {
      setCopyStatus("Press Ctrl+C");
    }
  };

  return (
    <section className="mod" aria-labelledby="timeline-title" lang={lang}>
      <PageHeader
        routeId="timeline"
        titleId="timeline-title"
        title={copy.timeline.title}
        intro={copy.timeline.intro}
      />

      {/* Screenshot Upload & On-Device Evidence Analyzer */}
      <div className="card stack">
        <div className="stack-xs">
          <h2>Check &amp; add a screenshot</h2>
          <p className="small muted">
            Upload a UPI receipt, bank SMS, WhatsApp chat, or call log. Checked on your device only. Nothing is uploaded.
          </p>
        </div>

        <div className="row" style={{ flexWrap: "wrap", gap: "0.5rem", alignItems: "center" }}>
          <input
            ref={fileInputRef}
            id="evidenceShotInput"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={e => handleScreenshotSelect(e.target.files?.[0])}
          />
          <button
            type="button"
            className="btn ghost"
            onClick={() => fileInputRef.current?.click()}
          >
            <ImagePlus size={16} aria-hidden="true" />
            <span>Upload a screenshot</span>
          </button>
          {shotFileName && (
            <button
              type="button"
              className="btn ghost small"
              onClick={handleRemoveScreenshot}
            >
              <Trash2 size={14} aria-hidden="true" />
              <span>Remove ({shotFileName})</span>
            </button>
          )}
        </div>

        {shotPreviewUrl && (
          <div className="stack-xs">
            <img
              src={shotPreviewUrl}
              alt={`Uploaded screenshot ${shotFileName}`}
              style={{ maxHeight: "180px", maxWidth: "100%", borderRadius: "8px", objectFit: "contain", alignSelf: "flex-start" }}
            />
            {shotOcrNote && <p className="small muted">{shotOcrNote}</p>}

            <div>
              <label className="label" htmlFor="shotTextFallback">
                Text from screenshot (edit or paste if needed)
              </label>
              <textarea
                id="shotTextFallback"
                rows={3}
                value={shotText}
                placeholder="Paste or type the message, UTR, amount, or link shown in your screenshot..."
                onChange={e => {
                  const val = e.target.value;
                  setShotText(val);
                  setShotResult(analyzeEvidenceText(val));
                  setShotAddedMsg("");
                }}
              />
            </div>

            {shotResult && !shotResult.readable && (
              <p className="small muted">{shotResult.message}</p>
            )}

            {shotResult?.readable && (
              <div className="stack-xs">
                <StatusVerdict level={shotResult.analysis.level} />

                {shotResult.bullets.length > 0 && (
                  <ul className="plain small">
                    {shotResult.bullets.map((b, idx) => (
                      <li key={idx}>{b}</li>
                    ))}
                  </ul>
                )}

                {(shotResult.extracted.amounts.length > 0 ||
                  shotResult.extracted.utrRefs.length > 0 ||
                  shotResult.extracted.upiIds.length > 0 ||
                  shotResult.extracted.phones.length > 0 ||
                  shotResult.extracted.urls.length > 0) && (
                  <div className="small muted">
                    <strong>Extracted details:</strong>{" "}
                    {[
                      shotResult.extracted.amounts[0] && `Amount: ₹${shotResult.extracted.amounts[0]}`,
                      shotResult.extracted.utrRefs[0] && `UTR/Ref: ${shotResult.extracted.utrRefs[0]}`,
                      shotResult.extracted.upiIds[0] && `UPI: ${shotResult.extracted.upiIds[0]}`,
                      shotResult.extracted.phones[0] && `Phone: ${shotResult.extracted.phones[0]}`,
                      shotResult.extracted.urls[0] && `Link: ${shotResult.extracted.urls[0]}`
                    ].filter(Boolean).join(" · ")}
                  </div>
                )}

                <div className="row" style={{ alignItems: "center", gap: "0.75rem" }}>
                  <button type="button" className="btn" onClick={handleAddScreenshotToCase}>
                    Add to My Evidence &amp; Case
                  </button>
                  {shotAddedMsg && <span className="small" role="status">{shotAddedMsg}</span>}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {EV.length === 0 ? (
        <div className="card stack">
          <h2>{copy.timeline.emptyTitle}</h2>
          <div>
            <button type="button" className="btn" onClick={() => setShowAdd(v => !v)}>
              {copy.timeline.addBtn}
            </button>
          </div>
          <div className="stack-xs">
            <span className="label">{copy.timeline.collectTitle}</span>
            <ul className="plain small">
              {copy.timeline.collectItems.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <div className="card stack">
          <p>
            We found {EV.length} {EV.length === 1 ? "thing" : "things"} from {senders}{" "}
            {senders === 1 ? "sender" : "senders"}. It looks like a {catLabel}.
          </p>

          {sharedList.length > 0 && (
            <p className="small">
              <strong>What you may have shared:</strong> {sharedList.join(", ")}
            </p>
          )}

          <ul className="plain stack-xs">
            {EV.map((item, i) => {
              const a = analyze(item.text);
              const ss = secondScam(item.text);
              const suspicious = ss.matches.length
                ? "Asks for a fee to get money back."
                : a.actions.length
                  ? "Asks for a code, PIN, or app."
                  : a.tactics.length
                    ? "Uses pressure or fear."
                    : "";
              return (
                <li key={i} className="card stack-xs">
                  <div className="small muted">
                    Day {item.day || 1}, {item.time || "12:00"} · {item.type}
                  </div>
                  <p>{item.text}</p>
                  {suspicious && (
                    <details className="secondary-panel">
                      <summary className="small">{copy.timeline.weNoticed}</summary>
                      <p className="small muted">{suspicious}</p>
                    </details>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="row">
            <button type="button" className="btn" onClick={handleCopyPolice}>
              <Copy size={16} aria-hidden="true" />
              <span>{copyStatus}</span>
            </button>
            <button type="button" className="btn ghost" onClick={() => setShowAdd(v => !v)}>
              {copy.timeline.addBtn}
            </button>
          </div>
        </div>
      )}

      {showAdd && (
        <form className="card stack" onSubmit={handleAdd}>
          <div className="row">
            <div>
              <label className="label" htmlFor="evType">Type</label>
              <select id="evType" value={evType} onChange={e => setEvType(e.target.value)}>
                <option value="SMS">SMS</option>
                <option value="Call">Call</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="Payment">Payment</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="evDay">Day</label>
              <input id="evDay" type="number" min="1" value={evDay} onChange={e => setEvDay(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="evTime">Time</label>
              <input id="evTime" type="time" value={evTime} onChange={e => setEvTime(e.target.value)} />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="evFrom">Phone number or sender</label>
            <input id="evFrom" type="text" value={evFrom} onChange={e => setEvFrom(e.target.value)} />
          </div>

          <div>
            <label className="label" htmlFor="evText">What happened</label>
            <textarea id="evText" rows={3} value={evText} onChange={e => setEvText(e.target.value)} />
          </div>

          {error && <p className="small err-text" role="alert">{error}</p>}

          <div className="row">
            <button type="submit" className="btn">Save</button>
            <button type="button" className="btn ghost" onClick={() => setShowAdd(false)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="next-step-bar">
        <a
          className="btn ghost"
          href="https://cybercrime.gov.in/"
          target="_blank"
          rel="noopener noreferrer"
        >
          <span>{copy.timeline.nextLabel}</span>
          <span className="sr-only"> (opens in a new tab)</span>
          <ExternalLink size={16} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
