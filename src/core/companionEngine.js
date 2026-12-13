/* CYBERSEVA — Conversational Cybercrime Response Companion Engine */
import { SCAM_TYPOLOGIES } from "../data/govDatasets.js";
import { analyze, assessVictimRisk } from "./engine.js";

export const QUICK_SCENARIOS = [
  {
    label: "Bank KYC + OTP + APK",
    text: "I received a call from someone claiming to be from SBI security. They said my KYC expired and my account would be blocked in 10 minutes. I shared an OTP and installed QuickSupport, and ₹18,500 was debited 25 minutes ago via UPI."
  },
  {
    label: "Digital Arrest Video Call",
    text: "Someone called me on WhatsApp video wearing a police uniform claiming to be from CBI Mumbai. They said a parcel with illegal items is in my name and kept me under digital arrest, demanding ₹50,000 to a safe account."
  },
  {
    label: "UPI QR Refund Scam",
    text: "A buyer sent me a QR code on WhatsApp saying I need to scan it and enter my UPI PIN to receive a ₹2,500 refund. ₹2,500 got deducted from my account instead."
  },
  {
    label: "Online Job Task Scam",
    text: "I joined a Telegram part-time job liking videos. After paying me ₹300, they asked me to deposit ₹12,000 for a VIP task and now refuse to let me withdraw unless I pay ₹15,000 tax."
  },
  {
    label: "Suspicious Link Only",
    text: "I got an SMS saying my HDFC account will be suspended today with a link http://hdfc-kyc-verify.in/login. I haven't clicked it or shared anything yet."
  },
  {
    label: "Electricity / Hinglish Call",
    text: "Mera electricity bijli bill update karne ke liye 9876543210 se call aaya, bola aaj raat connection cut ho jayega. Unhone AnyDesk download karwaya aur 15k kat gaye."
  }
];

export const ORG_MATCHERS = [
  { key: "sbi", name: "State Bank of India (SBI)", re: /\bsbi\b|state bank|yono/i },
  { key: "hdfc", name: "HDFC Bank", re: /\bhdfc\b/i },
  { key: "icici", name: "ICICI Bank", re: /\bicici\b|imobile/i },
  { key: "axis", name: "Axis Bank", re: /\baxis\b/i },
  { key: "canara", name: "Canara Bank", re: /\bcanara\b/i },
  { key: "pnb", name: "Punjab National Bank (PNB)", re: /\bpnb\b|punjab national/i },
  { key: "police", name: "Police / CBI / ED / Customs", re: /\bcbi\b|\bed\b|police|crime branch|customs|narcotics|\bncb\b/i },
  { key: "trai", name: "TRAI / DoT", re: /\btrai\b|telecom|dot\b/i },
  { key: "it", name: "Income Tax Department", re: /income tax|\bitr\b/i },
  { key: "epfo", name: "EPFO", re: /\bepfo\b|\bpf\b/i },
  { key: "utility", name: "Electricity / Utility Provider", re: /electricity|bescom|mseb|bijli|power cut/i },
  { key: "courier", name: "FedEx / DHL / India Post", re: /fedex|dhl|india post|bluedart|courier/i },
  { key: "amazon", name: "Amazon India", re: /amazon/i },
  { key: "cyber", name: "Cyber Crime / Recovery Cell", re: /recovery cell|cyber ?cell|cyber ?crime/i },
  { key: "upi", name: "UPI / Payment App", re: /\bnpci\b|\bbhim\b|gpay|google pay|phonepe|paytm/i }
];

export const APP_MATCHERS = [
  { name: "AnyDesk", re: /any ?desk/i },
  { name: "QuickSupport", re: /quick ?support/i },
  { name: "TeamViewer", re: /team ?viewer/i },
  { name: "RustDesk", re: /rust ?desk/i },
  { name: "Unknown .apk file", re: /\.apk\b|\bapk\b/i }
];

function pushUnique(arr, val) {
  if (val && !arr.includes(val)) arr.push(val);
}

export function extractFactsFromTurn(text, inc, pendingQ) {
  const raw = String(text || "").trim();
  const lower = raw.toLowerCase();
  const a = analyze(raw);

  inc.rawNarrative = inc.rawNarrative ? inc.rawNarrative + " " + raw : raw;
  if (raw.length > 12) {
    inc.reportedEvents.push({
      day: 1,
      time: inc.incidentTime || new Date().toTimeString().slice(0, 5),
      type: "Victim Report",
      from: "Reported in Companion",
      text: raw,
      source: "user"
    });
  }

  a.tactics.forEach(t => pushUnique(inc.tactics, t));
  if (a.typologyId && a.typologyId !== "suspicious_contact_only") {
    inc.primaryCategory = a.typologyId;
  } else if (!inc.primaryCategory) {
    inc.primaryCategory = a.typologyId;
  }

  for (const org of ORG_MATCHERS) {
    if (org.re.test(raw)) {
      inc.impersonatedOrg = org.name;
      inc.impersonatedOrgKey = org.key;
      break;
    }
  }

  if (/video call|skype|whatsapp video/i.test(raw)) inc.channel = "Video call (WhatsApp/Skype)";
  else if (/whatsapp/i.test(raw)) inc.channel = inc.channel ? inc.channel : "WhatsApp";
  else if (/telegram/i.test(raw)) inc.channel = "Telegram";
  else if (/\bsms\b|text message/i.test(raw)) inc.channel = inc.channel ? inc.channel : "SMS";
  else if (/\bcall\b|called|phone|caller/i.test(raw)) inc.channel = inc.channel ? inc.channel : "Phone call";
  else if (/email|mail/i.test(raw)) inc.channel = inc.channel ? inc.channel : "Email";

  const crMatch = raw.match(/(\d+(?:\.\d+)?)\s*(?:cr|crore)\b/i);
  const lakhMatch = raw.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lac)s?\b/i);
  const kMatch = raw.match(/(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(?:k|thousand)\b/i);
  const rsMatch = raw.match(/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?)/i) ||
    raw.match(/([\d,]{3,})\s*(?:rupees|debited|deducted|lost|transferred|sent|paid|kat gaye|chale gaye|hoytu)/i) ||
    (pendingQ === "ask_amount" ? raw.match(/\b([\d,]{2,})\b/) : null);
  if (crMatch) {
    const val = Math.round(parseFloat(crMatch[1]) * 10000000);
    if (val > 0) { inc.amountLost = Math.max(inc.amountLost, val); inc.sharedItems.moneyTransferred = true; }
  } else if (lakhMatch) {
    const val = Math.round(parseFloat(lakhMatch[1]) * 100000);
    if (val > 0) { inc.amountLost = Math.max(inc.amountLost, val); inc.sharedItems.moneyTransferred = true; }
  } else if (kMatch) {
    const val = Math.round(parseFloat(kMatch[1]) * 1000);
    if (val > 0) { inc.amountLost = Math.max(inc.amountLost, val); inc.sharedItems.moneyTransferred = true; }
  } else if (rsMatch) {
    const val = Math.round(parseFloat(rsMatch[1].replace(/,/g, "")));
    if (val > 0 && !/^(1930|112)$/.test(rsMatch[1].trim())) {
      inc.amountLost = Math.max(inc.amountLost, val);
      inc.sharedItems.moneyTransferred = true;
    }
  }
  if (/\b(debited|deducted|transferred money|lost money|sent money|paid|kat gaye|chale gaye|hana hoytu|duddu hoytu|cut ho gaye)\b/i.test(raw) && !/\b(no money|no amount|didn'?t|did not|not)\s+(lose|transfer|pay|send|deduct|debit)/i.test(raw)) {
    inc.sharedItems.moneyTransferred = true;
  }

  if (pendingQ === "ask_money_loss") {
    if (/\b(no|none|nothing|didn'?t|not lost|no money)\b/i.test(lower)) {
      inc.sharedItems.moneyTransferred = false;
      inc.amountLost = 0;
      inc._askedMoneyDone = true;
    } else if (/under|less than|10,?000/i.test(lower) && !inc.amountLost) {
      inc.sharedItems.moneyTransferred = true;
      inc._askedMoneyDone = true;
    } else if (/10,?000|50,?000|yes|lost|debited/i.test(lower)) {
      inc.sharedItems.moneyTransferred = true;
      inc._askedMoneyDone = true;
    }
  }

  const minMatch = raw.match(/(\d+)\s*(min|minute|minutes)\s*(ago|back)?/i);
  const hrMatch = raw.match(/(\d+)\s*(hr|hrs|hour|hours)\s*(ago|back)?/i);
  const dayMatch = raw.match(/(\d+)\s*(day|days)\s*(ago|back)?/i);
  if (/just now|few minutes|within last 1 hour|right now/i.test(raw)) {
    inc.elapsedHours = 0.5;
    if (!inc.incidentDate) inc.incidentDate = "Today";
  } else if (minMatch) {
    inc.elapsedHours = Math.max(0.1, parseInt(minMatch[1], 10) / 60);
    if (!inc.incidentDate) inc.incidentDate = "Today";
  } else if (hrMatch) {
    inc.elapsedHours = parseInt(hrMatch[1], 10);
    if (!inc.incidentDate) inc.incidentDate = "Today";
  } else if (/earlier today|today/i.test(raw)) {
    inc.elapsedHours = inc.elapsedHours ?? 4;
    inc.incidentDate = "Today";
  } else if (/yesterday/i.test(raw)) {
    inc.elapsedHours = 24;
    inc.incidentDate = "Yesterday";
  } else if (/1.?3 days/i.test(raw)) {
    inc.elapsedHours = 48;
    inc.incidentDate = "1–3 days ago";
  } else if (dayMatch) {
    inc.elapsedHours = parseInt(dayMatch[1], 10) * 24;
    inc.incidentDate = dayMatch[1] + " days ago";
  } else if (/more than 3 days|last week/i.test(raw)) {
    inc.elapsedHours = 96;
    inc.incidentDate = "More than 3 days ago";
  }

  const phones = raw.match(/(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}|\b[6-9]\d[xX*]{3}[\s-]?\d{5}\b/g);
  if (phones) phones.forEach(p => pushUnique(inc.suspectPhones, p.trim()));

  const upis = raw.match(/\b[a-z0-9._-]{2,}@[a-z]{2,}\b/gi);
  if (upis) upis.forEach(u => pushUnique(inc.suspectUpiIds, u));

  const urls = raw.match(/(https?:\/\/[^\s,]+)|(\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:in|com|co|xyz|top|online|site|app|click|cfd|sbs|buzz)(?:\/[^\s,]*)?)/gi);
  if (urls) urls.forEach(u => pushUnique(inc.suspectUrls, u.replace(/[.,;!?)]+$/, "")));

  const utr = raw.match(/(?:utr|ref(?:erence)?|txn|transaction\s*(?:id|no)?)\s*[:#-]?\s*([a-z0-9]{6,22})/i) ||
    raw.match(/\b(\d{12})\b/);
  if (utr && !inc.txRef) inc.txRef = utr[1];

  if (/\bupi\b|gpay|phonepe|paytm|bhim|qr/i.test(raw)) inc.paymentMode = "UPI";
  else if (/credit card|debit card|card/i.test(raw)) inc.paymentMode = inc.paymentMode || "Card";
  else if (/neft|imps|rtgs|net ?banking/i.test(raw)) inc.paymentMode = inc.paymentMode || "Netbanking / Transfer";

  APP_MATCHERS.forEach(m => {
    if (m.re.test(raw)) {
      pushUnique(inc.suspiciousApps, m.name);
      inc.sharedItems.apk = true;
      if (/any ?desk|quick ?support|team ?viewer|rust ?desk/i.test(raw)) inc.sharedItems.screenShare = true;
    }
  });

  const negPrefix = "(?:didn'?t|did not|do not|don'?t|not|never|haven'?t|no|not yet|only received)";
  const otpNeg = new RegExp(negPrefix + "\\s+(?:share|shared|give|gave|tell|told|send|sent)\\s+(?:my\\s+|any\\s+)?otp", "i").test(raw) || /only received/i.test(raw);
  const pinNeg = new RegExp(negPrefix + "\\s+(?:share|shared|enter|entered|give|gave|put)\\s+(?:my\\s+|any\\s+)?(?:upi\\s*)?pin", "i").test(raw) || /only received/i.test(raw);
  const docsNeg = new RegExp(negPrefix + "\\s+(?:share|shared|send|sent|give|gave)\\s+(?:my\\s+|any\\s+)?(?:aadhaar|aadhar|pan|passport|id|docs|document)", "i").test(raw);

  if (!otpNeg && /\botp\b/i.test(raw) && (/\bshared?\b|\btold\b|\bgave\b|\bsent\b|\bdiya\b|\bde diya\b|\bhelide\b|\bkotte\b/i.test(raw) || pendingQ === "ask_shared")) {
    inc.sharedItems.otp = true;
  }
  if (!pinNeg && /upi\s*-?pin|\bpin\b/i.test(raw) && /\b(enter|entered|shared?|gave|put|told|dala|hakide|kotte)\b/i.test(raw)) {
    inc.sharedItems.upiPin = true;
  }
  if (/password/i.test(raw) && !new RegExp(negPrefix + "\\s+(?:share|give|enter)\\s+(?:my\\s+)?password", "i").test(raw) && /\bshared?|gave|entered\b/i.test(raw)) {
    inc.sharedItems.password = true;
  }
  const cardNeg = new RegExp(negPrefix + "\\s+(?:share|shared|give|gave|enter|entered)\\s+(?:my\\s+|any\\s+)?(?:card|cvv|debit|credit)", "i").test(raw);
  if (!cardNeg && /card number|cvv|expiry|card details/i.test(raw)) {
    inc.sharedItems.cardDetails = true;
  }
  const screenNeg = new RegExp(negPrefix + "\\s+(?:share|shared|allow|allowed|give)\\s+(?:my\\s+)?screen", "i").test(raw);
  if (!screenNeg && /screen ?shar|remote access|screen control/i.test(raw)) {
    inc.sharedItems.screenShare = true;
  }
  if (!docsNeg && /aadhaar|aadhar|pan card|\bpan\b|passport|selfie|id proof/i.test(raw)) {
    inc.sharedItems.docs = true;
  }
  if (/click(ed)?\s+(?:the\s+|that\s+|on\s+|a\s+)?(?:suspicious\s+)?link|opened\s+(?:the\s+)?link/i.test(raw) && !/haven'?t clicked|didn'?t click|did not click|not clicked/i.test(raw)) {
    inc.sharedItems.clickedLink = true;
  }

  if (/warrant|fake (fir|notice|letter|order)|forged/i.test(raw)) inc.forgedDocument = true;
  if (/threat|blackmail|extort|digital arrest|arrest/i.test(raw)) { inc.threats = true; inc.coercion = true; }
  if (/sextortion|morphed|intimate|nude|private (photo|video)/i.test(raw)) { inc.privateMediaThreat = true; inc.threats = true; }

  if (!/\b(not yet|haven'?t|didn'?t|no)\b/i.test(raw)) {
    if (/called 1930|dialed 1930|reported (to|on) 1930|did both/i.test(raw)) inc.actionsTaken.called1930 = true;
    if (/informed (the |my )?bank|called (the |my )?bank|told bank|bank froze|did both/i.test(raw)) inc.actionsTaken.informedBank = true;
    if (/cybercrime\.gov|filed (a )?complaint/i.test(raw)) inc.actionsTaken.filedPortal = true;
    if (/uninstalled|deleted the app|removed (the )?app/i.test(raw)) inc.actionsTaken.uninstalledApp = true;
    if (/changed (my )?(pin|password)/i.test(raw)) inc.actionsTaken.changedPasswords = true;
  }
  if (pendingQ === "ask_reporting" && /\bnot yet\b|\bno\b/i.test(lower)) {
    inc._askedReportingDone = true;
  }
  if (pendingQ === "ask_shared" && /only received|nothing|none/i.test(lower)) {
    inc._askedSharedDone = true;
  }
  if (pendingQ === "ask_evidence_ids") {
    inc._askedEvidenceDone = true;
  }
  if (pendingQ === "ask_coercion_status") {
    if (/ended the call|hung up/i.test(lower)) inc._askedCoercionDone = true;
    if (/still receiving|threats/i.test(lower)) { inc.threats = true; inc._askedCoercionDone = true; }
  }

  const cat = SCAM_TYPOLOGIES[inc.primaryCategory];
  inc.summaryText = (cat ? cat.label : "Reported incident") +
    (inc.impersonatedOrg ? " involving impersonation of " + inc.impersonatedOrg : "") +
    (inc.amountLost > 0 ? ", with ₹" + Number(inc.amountLost).toLocaleString("en-IN") + " reported lost" : "") + ".";
}

export function pickNextQuestion(inc) {
  const hasLoss = inc.amountLost > 0 || inc.sharedItems.moneyTransferred;
  const hasDevice = inc.sharedItems.apk || inc.sharedItems.screenShare;
  const hasCreds = inc.sharedItems.otp || inc.sharedItems.upiPin || inc.sharedItems.password || inc.sharedItems.cardDetails || inc.sharedItems.docs;

  if ((inc.primaryCategory === "digital_arrest" || inc.primaryCategory === "sextortion_blackmail") && !inc._askedCoercionDone) {
    return {
      id: "ask_coercion_status",
      question: "Are you off that call now, or are they still messaging or threatening you? (And did they send any fake warrant or notice?)",
      chips: ["I ended the call", "Still receiving threats", "They sent a fake warrant/PDF"]
    };
  }

  if (!hasLoss && !inc._askedMoneyDone && (hasCreds || hasDevice || inc.channel || inc.impersonatedOrg)) {
    return {
      id: "ask_money_loss",
      question: "Was any money debited or transferred from your bank, UPI, or card? If yes, roughly how much?",
      chips: ["No money lost", "Yes, under ₹10,000", "Yes, ₹10,000–₹50,000", "Yes, over ₹50,000"]
    };
  }

  if (hasLoss && inc.elapsedHours === null) {
    return {
      id: "ask_time",
      question: "Roughly when did the money leave your account? Timing helps determine 1930 Golden Hour and RBI reporting actions.",
      chips: ["Within last 1 hour", "Earlier today", "1–3 days ago", "More than 3 days ago"]
    };
  }

  if (hasLoss && !inc.actionsTaken.called1930 && !inc.actionsTaken.informedBank && !inc._askedReportingDone) {
    return {
      id: "ask_reporting",
      question: "Have you already called 1930 or informed your bank to freeze/flag the transaction?",
      chips: ["Not yet", "Called 1930", "Informed my bank", "Did both"]
    };
  }

  if (!hasCreds && !hasDevice && !inc._askedSharedDone) {
    return {
      id: "ask_shared",
      question: "Did you share any OTP, UPI PIN, password, Aadhaar/PAN, or install any app/APK — or did you only receive the message/call?",
      chips: ["Only received message/call", "Shared OTP / UPI PIN", "Installed app / APK", "Shared Aadhaar / PAN"]
    };
  }

  if ((hasLoss || inc.suspectUrls.length || inc.suspectPhones.length) && !inc._askedEvidenceDone && (!inc.txRef || !inc.suspectPhones.length)) {
    return {
      id: "ask_evidence_ids",
      question: "If you have them handy, share the transaction ID (UTR) or the caller's phone number / UPI ID so I can include them in your complaint draft (or tap 'Skip for now').",
      chips: ["Skip for now"]
    };
  }

  return {
    id: "complete",
    question: "I have organized your facts into the live panels on the right — including risk priority, potentially relevant Indian laws, reporting portals, and an editable complaint draft. Would you like to check anything else or open your recovery plan?",
    chips: ["Sync & open Recovery Checklist", "Review Indian Legal Guidance", "Start a new incident"]
  };
}

export function composeDeterministicReply(inc, nextQ, userMessageCount = 1) {
  const risk = assessVictimRisk(inc);
  const cat = SCAM_TYPOLOGIES[inc.primaryCategory];
  const parts = [];

  if (userMessageCount <= 1) {
    parts.push("Thank you for sharing what happened. Take a steady breath — let's focus on protecting your accounts and guiding your next steps.");
  } else {
    parts.push("Got it, I've updated your incident assessment.");
  }

  if (cat && inc.primaryCategory !== "suspicious_contact_only") {
    parts.push("Based on what you described, this pattern looks closest to **" + cat.label + "** (Urgency: **" + risk.level.toUpperCase() + "**).");
  } else {
    parts.push("Current urgency level: **" + risk.level.toUpperCase() + "**.");
  }

  if ((inc.amountLost > 0 || inc.sharedItems.moneyTransferred) && !inc.actionsTaken.called1930) {
    parts.push("Immediate priority: Call **1930** right away and notify your bank on the official number printed on your card/app so they can try to place a lien on the funds.");
  } else if ((inc.sharedItems.apk || inc.sharedItems.screenShare) && !inc.actionsTaken.uninstalledApp) {
    parts.push("Immediate priority: Switch on Airplane Mode / disconnect internet on that phone, avoid opening banking apps on it, and use a separate trusted device to alert your bank.");
  } else if ((inc.primaryCategory === "digital_arrest" || inc.threats) && !inc._askedCoercionDone) {
    parts.push("Immediate priority: Hang up any video/voice call immediately. No Indian police or agency arrests people on video calls or asks for 'safe account' transfers.");
  }

  if (nextQ && nextQ.question) {
    parts.push(nextQ.question);
  }
  return parts.join("\n\n");
}

export async function enhanceWithGemini(userText, inc, deterministicReply, nextQ, { useGemini, geminiKey }) {
  if (!useGemini || !geminiKey) {
    return { reply: deterministicReply, engineUsed: "Deterministic Hybrid NLU + Rule Engine" };
  }
  try {
    const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + encodeURIComponent(geminiKey);
    const sysPrompt =
      "You are CyberSeva, an empathetic Indian cybercrime response companion. " +
      "Strict safety rules: Never blame the victim. Never pretend to be a police officer, lawyer, banker, or human counsellor. " +
      "Never invent laws, emergency numbers, or claim a complaint was filed. Only reference 1930, 112, cybercrime.gov.in, sancharsaathi.gov.in, or the victim's own bank. " +
      "Keep response under 110 words, warm, calm, and clear. End by asking this exact follow-up question if provided: " + (nextQ ? nextQ.question : "");
    const contextSummary = JSON.stringify({
      category: inc.primaryCategory,
      amountLost: inc.amountLost,
      sharedItems: inc.sharedItems,
      actionsTaken: inc.actionsTaken,
      impersonatedOrg: inc.impersonatedOrg
    });
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{
          role: "user",
          parts: [{ text: sysPrompt + "\n\nExtracted verified state: " + contextSummary + "\nUser said: " + userText }]
        }],
        generationConfig: { temperature: 0.3, maxOutputTokens: 250 }
      })
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (txt && txt.trim()) {
      return { reply: txt.trim(), engineUsed: "Hybrid: Gemini 2.5 Flash + Deterministic Guardrails" };
    }
    return { reply: deterministicReply, engineUsed: "Deterministic Hybrid NLU + Rule Engine (Gemini fallback)" };
  } catch {
    return {
      reply: deterministicReply + "\n\n(Note: Gemini API call failed — fell back to built-in deterministic engine.)",
      engineUsed: "Deterministic Hybrid NLU (API fallback)"
    };
  }
}
