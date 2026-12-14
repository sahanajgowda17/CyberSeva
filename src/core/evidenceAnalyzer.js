/* On-Device Evidence Screenshot Text Extraction & Analyzer.
 * Runs 100% locally in the browser ("Nothing leaves your device").
 * Never fabricates UTRs, amounts, or phone numbers when text is missing or unreadable.
 */

import { analyze } from "./engine.js";
import { classifyIntent } from "./intelligenceLayer.js";

export function extractEvidenceDetails(ocrText = "") {
  const text = String(ocrText || "");
  if (!text.trim()) {
    return { amounts: [], utrRefs: [], upiIds: [], phones: [], urls: [] };
  }

  const amounts = [];
  const amtRe = /(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d{1,2})?)/gi;
  let m;
  while ((m = amtRe.exec(text))) {
    const val = m[1].replace(/,/g, "");
    if (val && !amounts.includes(val)) amounts.push(val);
  }

  const utrRefs = [];
  const utrRe = /(?:utr|ref(?:erence)?|txn(?:\s*id)?|rrn|order\s*id)\s*[:#-]?\s*([A-Z0-9]{8,22})/gi;
  while ((m = utrRe.exec(text))) {
    if (m[1] && !utrRefs.includes(m[1])) utrRefs.push(m[1]);
  }
  const twelveDigitRe = /\b(\d{12})\b/g;
  while ((m = twelveDigitRe.exec(text))) {
    if (!utrRefs.includes(m[1])) utrRefs.push(m[1]);
  }

  const upiIds = [];
  const upiRe = /\b([a-z0-9._-]{2,}@[a-z]{2,15})\b/gi;
  while ((m = upiRe.exec(text))) {
    const candidate = m[1].toLowerCase();
    if (!candidate.endsWith(".com") && !candidate.endsWith(".in") && !upiIds.includes(candidate)) {
      upiIds.push(candidate);
    }
  }

  const phones = [];
  const phoneRe = /(?:\+91[\s-]?)?\b([6-9]\d{9})\b/g;
  while ((m = phoneRe.exec(text))) {
    if (!phones.includes(m[1])) phones.push(m[1]);
  }

  const urls = [];
  const urlRe = /(https?:\/\/[^\s]+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:in|com|co|ly|me|xyz|top|online|site|click)\b(?:\/[^\s]*)?)/gi;
  while ((m = urlRe.exec(text))) {
    const clean = m[1].replace(/[.,;!?)]+$/, "");
    if (clean && !urls.includes(clean)) urls.push(clean);
  }

  return { amounts, utrRefs, upiIds, phones, urls };
}

export function analyzeEvidenceText(ocrText = "") {
  const clean = String(ocrText || "").trim();
  const alphaNumCount = (clean.match(/[a-z0-9\u0900-\u097F\u0C80-\u0CFF]/gi) || []).length;

  if (alphaNumCount < 8) {
    return {
      readable: false,
      message: "Could not read clear text from this image. You can type or paste what is shown in the screenshot below.",
      extracted: { amounts: [], utrRefs: [], upiIds: [], phones: [], urls: [] },
      analysis: null,
      intent: null,
      bullets: []
    };
  }

  const extracted = extractEvidenceDetails(clean);
  const analysis = analyze(clean);
  const intent = classifyIntent(clean, {
    amountLost: extracted.amounts[0] ? Number(extracted.amounts[0]) : 0,
    suspectUpiIds: extracted.upiIds,
    suspectPhones: extracted.phones,
    suspectUrls: extracted.urls
  });

  const bullets = [...(analysis.redFlags || [])];
  if (extracted.amounts.length > 0) {
    bullets.push(`Amount spotted in screenshot: ₹${Number(extracted.amounts[0]).toLocaleString("en-IN")}`);
  }
  if (extracted.utrRefs.length > 0) {
    bullets.push(`Transaction / UTR reference spotted: ${extracted.utrRefs[0]}`);
  }
  if (extracted.upiIds.length > 0) {
    bullets.push(`UPI ID spotted: ${extracted.upiIds[0]}`);
  }

  return {
    readable: true,
    message: "",
    extracted,
    analysis,
    intent,
    bullets: bullets.slice(0, 4)
  };
}

export async function extractTextFromImageFile(file) {
  if (!file || typeof window === "undefined") {
    return { ok: false, text: "", reason: "unsupported" };
  }

  if ("TextDetector" in window) {
    try {
      const detector = new window.TextDetector();
      const bitmap = await createImageBitmap(file);
      const blocks = await detector.detect(bitmap);
      if (typeof bitmap.close === "function") bitmap.close();
      const text = blocks.map(b => b.rawValue).filter(Boolean).join("\n").trim();
      if (text) {
        return { ok: true, text, engine: "browser-text-detector" };
      }
      return { ok: false, text: "", reason: "no-text-found" };
    } catch {
      return { ok: false, text: "", reason: "ocr-error" };
    }
  }

  return { ok: false, text: "", reason: "no-browser-ocr" };
}
