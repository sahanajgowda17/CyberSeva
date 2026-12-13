/* Hybrid Deterministic NLU, Risk Triage, Legal Matching, and Personalized Action Engines. */
import {
  GOV_PORTALS,
  OFFICIAL_DIRECTORY,
  SCAM_TYPOLOGIES,
  SUSPICIOUS_DOMAIN_PATTERNS
} from "../data/govDatasets.js";
import { PROVISIONS } from "../data/legalCorpus.js";

export const TACTICS = {
  impersonation: {
    label: "Impersonates an institution",
    sign: "The sender claims to be an official, bank, utility, or agency. A name or caller ID is not proof of identity.",
    re: /calling from|i am from|this is .{0,35} from|claiming to be .{0,30}(bank|police|cbi|officer|staff|manager|executive)|customer care|security department|officer|inspector|executive|cyber ?crime|crime branch|cyber police|\bcbi\b|\bed\b|\brbi\b|\btrai\b|income tax|fedex|dhl|india post|recovery cell|bank team|police|bescom|mseb|electricity|bijli|uidai|\bsbi\b|\bhdfc\b|\bicici\b|\baxis\b|\bpaytm\b|\bphonepe\b|\bgpay\b|airtel|jio|bsnl|customs/i
  },
  urgency: {
    label: "Creates urgency",
    sign: "It pushes you to act within minutes or tonight, so you cannot stop and check.",
    re: /block(ed)?|suspend(ed)?|deactivat(e|ed)|disconnect(ed)?|power cut|within \d+\s*(min|hour|hr)|immediately|right now|right away|no time|turant|abhi\b|jaldi|aaj raat|tonight|today|expire[sd]?|agutte|aagide|band ho|bega\b|today only|last chance|last warning|final notice|deadline|urgent|click.{0,15}verify|update kyc/i
  },
  fear: {
    label: "Uses fear or threat",
    sign: "It threatens arrest, warrant, power cut, account freeze, or legal/reputational harm. Real agencies do not do this over calls or chat.",
    re: /arrest|warrant|police|cyber police|\bcbi\b|\bed\b|narcotics|customs|court|legal action|legal notice|summon|\bfir\b|jail|illegal( parcel)?|penalty|blackmail|extort|leak|viral|drugs|money laundering|seized|case file|freeze|safe account|rbi verification account/i
  },
  lure: {
    label: "Offers a reward, job, or refund",
    sign: "It offers money, high returns, a refund, or easy income you did not verify.",
    re: /refund|cashback|reward|reward point|lottery|prize|you (have )?won|gift|work from home|part.?time|per day|\bearn|guaranteed|double|high returns|profit|commission|likes? video|rating|ipo|stock tip|salary|bonus|vip task/i
  },
  secrecy: {
    label: "Demands secrecy or staying on the call",
    sign: "It tells you to stay on the line or keep quiet, isolating you from anyone who could warn you.",
    re: /do not (tell|disconnect|cut)|don'?t (tell|disconnect|cut)|stay on (the )?(call|line|video)|stay on camera|confidential|keep (this )?secret|mat batana|kisi ko mat|yarigu helabedi|anyone/i
  }
};

const REQ = /\b(tell|share|shared|send|sent|give|gave|enter|entered|read|confirm|asked|asking|forward|verify|submit|type|reply|provide|update|approve|accept|click|heli|helide|kotte|batao|bataiye|diya|de diya|kijiye|dijiye|bhejiye)\b/i;

export const ACTIONS = {
  otp: {
    label: "Share an OTP",
    risk: "Account takeover or unauthorised payment",
    w: 45,
    re: /\botp\b|one.?time (password|pin)|ओटीपी|ಒಟಿಪಿ/i,
    safe: "Do not share the OTP. End the conversation and call your bank on the number printed on your card or in its official app."
  },
  upipin: {
    label: "Enter a UPI PIN, CVV, or approve a collect request",
    risk: "Unauthorised payment from your account",
    w: 45,
    re: /upi\s*-?pin|\bm-?pin\b|atm\s*-?pin|\bcvv\b|password|passcode|enter(ed)? (your |my )?pin|\bpin\b|collect request|approve.{0,15}request|accept.{0,15}request/i,
    safe: "Never enter your UPI PIN, CVV, or approve a collect request to receive money. The PIN is only for sending."
  },
  apk: {
    label: "Install an app or APK",
    risk: "Malware or remote takeover of your phone",
    w: 35,
    re: /\.apk|\bapk\b|\binstall(ed)?|download(ed)? (the |an )?app|quick ?support|any ?desk|team ?viewer|rustdesk/i,
    safe: "Do not install apps or APKs from a link or caller. Disconnect internet/switch on airplane mode if already installed."
  },
  screen: {
    label: "Share your screen",
    risk: "Remote access to banking apps and incoming OTPs",
    w: 35,
    re: /screen ?shar|any ?desk|team ?viewer|quick ?support|rustdesk|remote access|screen control/i,
    safe: "Never share your screen or allow remote access to someone who contacted you."
  },
  qr: {
    label: "Scan a QR code",
    risk: "Scanning pays money out. It never brings money in",
    w: 25,
    re: /\bqr\b|scan(ned)? (the|this|a|karo|kijiye)/i,
    safe: "Do not scan a QR code to receive money. Refunds arrive without scanning or entering a PIN."
  },
  transfer: {
    label: "Transfer money",
    risk: "Direct financial loss",
    w: 35,
    re: /transfer(red)?|send (₹|rs|money)|sent (₹|rs|money)|pay (₹|rs\.?)?\s?\d|paid|deducted|debited|lost|kat gaye|chale gaye|hana hoytu|duddu hoytu|processing fee|registration fee|security deposit|clearance|bhej(o|iye|na| diya)?\b|deposit/i,
    safe: "Do not send money. Verify any claim independently via an official channel you look up yourself."
  },
  docs: {
    label: "Share identity documents",
    risk: "Identity misuse, SIM swap, or fraudulent loan applications",
    w: 25,
    re: /aadhaar|aadhar|pan card|\bpan\b|passport|selfie|id proof|bank statement|kyc document/i,
    safe: "Do not send Aadhaar/PAN copies to unknown contacts. Keep records of what was shared."
  }
};

const GLOSS = {
  nimma: "your", agutte: "will happen", aagide: "has become", heli: "tell", helide: "told", madi: "do",
  kotte: "gave", hana: "money", duddu: "money", hoytu: "is gone",
  aapka: "your", aapki: "your", kijiye: "please do", batao: "tell", bataiye: "tell",
  turant: "immediately", abhi: "now", karein: "do", band: "closed", jayega: "will go",
  paise: "money", kat: "deducted", gaye: "went", diya: "gave"
};

const KN = /agutte|aagide|nimma|\bmadi\b|\bheli\b|helide|kotte|duddu|hana|hoytu|[\u0C80-\u0CFF]/i;
const HI = /aapka|aapki|ho jayega|kijiye|batao|bataiye|turant|paise|kat gaye|chale gaye|de diya|[\u0900-\u097F]/i;
const LINK = /(https?:\/\/[^\s]+)|(\b[a-z0-9-]+(\.[a-z0-9-]+)*\.(in|com|co|ly|me|info|cc|xyz|top|online|site|app|click|cfd|sbs|buzz)\b(\/[^\s]*)?)/i;
const SUSPICIOUS_LINK_RE = /(bit\.ly|tinyurl\.com|t\.co|rb\.gy|cutt\.ly|\.(xyz|top|click|online|site|cfd|sbs|buzz)\b|\.apk\b|https?:\/\/\d{1,3}(?:\.\d{1,3}){3}|^http:\/\/)/i;
const SAFE_SHARE = /(do not|don'?t|never) share( it)?( with anyone)?(,\s*including[^.!\n]*)?/gi;

export function analyze(raw) {
  const text = String(raw || "");
  const hadSafeWarning = /(do not|don'?t|never) share( it)?( with anyone)?/i.test(text);
  const t = text.replace(SAFE_SHARE, " ");
  const linkMatch = text.match(LINK);
  const detectedLink = linkMatch ? linkMatch[0].replace(/[.,;!?)]+$/, "") : null;
  const hasSuspiciousLink = Boolean(detectedLink && SUSPICIOUS_LINK_RE.test(detectedLink));

  const tactics = Object.keys(TACTICS).filter(k => TACTICS[k].re.test(t));
  const actions = Object.keys(ACTIONS).filter(k => ACTIONS[k].re.test(t) && (k !== "otp" || REQ.test(t) || /\bshared?\b/i.test(t)));

  let score = tactics.length * 12 + actions.reduce((s, k) => s + ACTIONS[k].w, 0);
  if (tactics.includes("impersonation") && (tactics.includes("urgency") || tactics.includes("fear"))) score += 15;
  if (hasSuspiciousLink) score += 30;
  else if (detectedLink && (tactics.length > 0 || actions.length > 0)) score += 12;

  // Preserve low-risk classification for genuine transactional bank OTP alerts
  const isGenuineOtpAlert =
    hadSafeWarning &&
    /\botp\b/i.test(text) &&
    !hasSuspiciousLink &&
    !detectedLink &&
    actions.length === 0 &&
    !tactics.includes("urgency") &&
    !tactics.includes("fear") &&
    !tactics.includes("secrecy");

  if (isGenuineOtpAlert) {
    score = Math.min(score, 8);
  }

  score = Math.min(100, score);
  const level = score >= 55 ? "critical" : score >= 30 ? "high" : score >= 10 ? "medium" : "low";

  const redFlags = [];
  if (actions.includes("otp")) redFlags.push("Asks you to share, enter, or verify an OTP — banks never ask for OTPs.");
  if (actions.includes("upipin")) redFlags.push("Asks for a UPI PIN, CVV, password, or collect-request approval — you never need these to receive money.");
  if (actions.includes("apk") || actions.includes("screen")) redFlags.push("Asks to install an APK or remote-access app (AnyDesk/QuickSupport/TeamViewer).");
  if (actions.includes("qr")) redFlags.push("Asks you to scan a QR code — scanning a QR code only sends money out.");
  if (hasSuspiciousLink) redFlags.push(`Contains a suspicious or shortened web link (${detectedLink}).`);
  if (tactics.includes("fear")) redFlags.push("Uses police, CBI, customs, arrest, or legal threats to force compliance.");
  if (tactics.includes("urgency")) redFlags.push("Creates artificial urgency (account block, KYC expiry, or utility disconnection tonight).");
  if (tactics.includes("impersonation") && !isGenuineOtpAlert) redFlags.push("Claims to be a bank, government, courier, or utility official.");

  let category = "No scam pattern found";
  let typologyId = "suspicious_contact_only";
  const has = r => r.test(t);

  if (tactics.length || actions.length || hasSuspiciousLink || has(/scam|fraud|deducted|debited|lost|kat gaye|chale gaye|hoytu/i)) {
    if (has(/digital arrest|arrest|warrant|\bcbi\b|\bed\b|narcotics|customs|safe account/i)) {
      category = "Digital arrest or authority threat";
      typologyId = "digital_arrest";
    } else if (has(/sextortion|blackmail|nude|morphed|intimate|private (video|photo)|leak/i)) {
      category = "Cyber blackmail or sextortion";
      typologyId = "sextortion_blackmail";
    } else if (has(/recover|get (your |my )?money back|recovery cell/i) && has(/fee|charge|gst|deposit/i)) {
      category = "Recovery scam (second-scam)";
      typologyId = "recovery_second_scam";
    } else if (has(/work from home|part.?time|per day|task|like video|telegram task|hotel rating|vip task/i)) {
      category = "Online job or task fraud";
      typologyId = "job_task_fraud";
    } else if (has(/investment|returns|profit|trading|stock group|crypto|double|\bipo\b/i)) {
      category = "Investment or fake trading fraud";
      typologyId = "investment_trading";
    } else if (has(/refund|cashback|\bqr\b/i) && (actions.includes("upipin") || actions.includes("qr") || actions.includes("otp"))) {
      category = "UPI / QR refund scam";
      typologyId = "upi_qr_refund";
    } else if (actions.includes("apk") || actions.includes("screen")) {
      category = "Malicious APK or remote-access takeover";
      typologyId = "apk_remote_access";
    } else if (has(/courier|parcel|fedex|dhl|india post/i)) {
      category = "Courier or customs impersonation";
      typologyId = "digital_arrest";
    } else if (has(/kyc|bank|account|sbi|hdfc|icici|axis|canara|pnb|block|otp|upi|electricity|bescom|mseb|bijli|credit card|reward point|sim/i)) {
      category = "Bank impersonation, utility, or KYC fraud";
      typologyId = "bank_kyc_vishing";
    } else {
      category = "Suspicious request";
      typologyId = "suspicious_contact_only";
    }
  }

  return {
    tactics,
    actions,
    redFlags,
    score,
    level,
    category,
    typologyId,
    link: detectedLink,
    hasSuspiciousLink,
    lang: KN.test(text) ? "Kannada-English" : HI.test(text) ? "Hindi-English" : "English"
  };
}

export function highlightSegments(raw) {
  const str = String(raw || "");
  const all = [...Object.values(TACTICS), ...Object.values(ACTIONS)].map(o => o.re.source).join("|");
  const re = new RegExp(all, "gi");
  const segments = [];
  let last = 0;
  let m;
  while ((m = re.exec(str))) {
    if (!m[0]) { re.lastIndex++; continue; }
    if (m.index > last) {
      segments.push({ text: str.slice(last, m.index), match: false });
    }
    segments.push({ text: str.slice(m.index, m.index + m[0].length), match: true });
    last = m.index + m[0].length;
  }
  if (last < str.length) {
    segments.push({ text: str.slice(last), match: false });
  }
  return segments;
}

export function esc(s) {
  return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

export function highlight(raw) {
  return highlightSegments(raw)
    .map(seg => (seg.match ? '<mark class="hl">' + esc(seg.text) + "</mark>" : esc(seg.text)))
    .join("");
}

export function gloss(raw) {
  return String(raw || "").replace(/\b[a-z]+\b/gi, w => GLOSS[w.toLowerCase()] || w);
}

export function domainCheck(input, org) {
  const d = String(input || "").trim().toLowerCase()
    .replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[\/?#]/)[0];
  if (!d) return null;
  if (org && org.domains.some(o => d === o || d.endsWith("." + o))) {
    return { state: "match", d };
  }
  for (const k of Object.keys(OFFICIAL_DIRECTORY)) {
    if (OFFICIAL_DIRECTORY[k].domains.some(o => d === o || d.endsWith("." + o))) {
      return { state: "match_other", d, orgName: OFFICIAL_DIRECTORY[k].name };
    }
  }
  if (org && org.kw.some(k => d.includes(k.trim()))) {
    return { state: "lookalike", d };
  }
  if (SUSPICIOUS_DOMAIN_PATTERNS.some(rx => rx.test(input))) {
    return { state: "suspicious_pattern", d };
  }
  return { state: "unknown", d };
}

export function assessVictimRisk(f) {
  const reasons = [];
  const immediateConcerns = [];
  let score = 0;

  if (f.amountLost > 0 || f.sharedItems.moneyTransferred) {
    score += 40;
    reasons.push("Financial transfer/debit reported" + (f.amountLost > 0 ? " (₹" + Number(f.amountLost).toLocaleString("en-IN") + ")" : "") + ".");
    immediateConcerns.push("Time-critical fund recovery window: 1930 / bank lien freezing works best within the first hours.");
  }
  if (f.sharedItems.apk || f.sharedItems.screenShare) {
    score += 30;
    reasons.push("Remote-access tool or unverified APK installation reported.");
    immediateConcerns.push("Active device compromise risk: attacker may read incoming SMS OTPs or control banking apps.");
  }
  if (f.sharedItems.otp || f.sharedItems.upiPin || f.sharedItems.password || f.sharedItems.cardDetails) {
    score += 25;
    reasons.push("Sensitive banking/authentication credential exposed (OTP, PIN, password, or card details).");
    immediateConcerns.push("Account takeover or follow-up debits possible until credentials/cards are blocked or rotated.");
  }
  if (f.sharedItems.docs) {
    score += 15;
    reasons.push("Identity documents (Aadhaar/PAN/ID) shared.");
    immediateConcerns.push("Risk of identity impersonation, SIM swap, or unauthorised credit/loan checks.");
  }
  if (f.threats || f.coercion || f.primaryCategory === "digital_arrest" || f.primaryCategory === "sextortion_blackmail") {
    score += 25;
    reasons.push("Coercion, threats, blackmail, or 'digital arrest' intimidation reported.");
    immediateConcerns.push("High psychological pressure; risk of repeated demands unless contact is cut and evidence preserved.");
  }
  if (f.elapsedHours !== null && f.elapsedHours <= 2 && (f.amountLost > 0 || f.sharedItems.otp || f.sharedItems.upiPin)) {
    score += 10;
    reasons.push("Incident occurred very recently (within ~2 hours — Golden Hour).");
  }
  if (score === 0 && (f.suspectUrls.length || f.impersonatedOrg || f.tactics.length)) {
    score = 15;
    reasons.push("Suspicious contact or phishing attempt without confirmed money or credential loss yet.");
  }

  score = Math.min(100, score);
  const level = score >= 60 ? "critical" : score >= 35 ? "high" : score >= 15 ? "medium" : "low";

  let goldenHourStatus = "Not applicable (no financial loss reported yet).";
  if (f.amountLost > 0 || f.sharedItems.moneyTransferred) {
    if (f.elapsedHours !== null && f.elapsedHours <= 2) {
      goldenHourStatus = "Inside Golden Hour (<= 2 hrs): Call 1930 and your bank right now to maximise chance of lien/freeze.";
    } else if (f.elapsedHours !== null && f.elapsedHours <= 24) {
      goldenHourStatus = "Within 24 hours: Call 1930 and your bank immediately — funds may still be traceable across layers.";
    } else if (f.elapsedHours !== null && f.elapsedHours <= 72) {
      goldenHourStatus = "Within 72 hours (3 days): Still inside RBI's 3-working-day reporting window; report to bank, 1930 & cybercrime.gov.in now.";
    } else {
      goldenHourStatus = "More than 72 hours or unknown elapsed time: Still report immediately on 1930, cybercrime.gov.in, and your bank in writing.";
    }
  }

  let rbiWindowStatus = "Notify bank immediately if banking credentials or funds are involved.";
  if (f.amountLost > 0 || f.sharedItems.otp || f.sharedItems.upiPin || f.sharedItems.cardDetails) {
    rbiWindowStatus = "Under RBI Circular DBR.No.Leg.BC.78/09.07.005/2017-18, notifying your bank immediately stops liability for any further unauthorised transactions after reporting (and preserves 3-working-day protection for third-party breaches).";
  }

  return { level, score, reasons, immediateConcerns, goldenHourStatus, rbiWindowStatus };
}

export function matchIndianLaws(f) {
  return PROVISIONS
    .filter(p => p.relevanceRule(f))
    .map(p => ({
      ...p,
      supportingFacts: p.factBuilder(f),
      missingFacts: p.missingChecklist(f)
    }));
}

export function buildActionPlan(f) {
  const tasks = [];
  const add = (id, priority, whenLabel, lv, title, detail, why, portalKey) => {
    tasks.push({ id, priority, whenLabel, lv, title, detail, why, portalKey });
  };

  const hasLoss = f.amountLost > 0 || f.sharedItems.moneyTransferred;
  const hasDevice = f.sharedItems.apk || f.sharedItems.screenShare || f.suspiciousApps.length > 0;
  const hasCreds = f.sharedItems.otp || f.sharedItems.upiPin || f.sharedItems.password || f.sharedItems.cardDetails;

  if (hasDevice && !f.actionsTaken.uninstalledApp) {
    add("isolate_device", 0, "Do immediately", "critical",
      "Disconnect internet / switch on Airplane Mode on the affected phone",
      "Do not open banking or UPI apps on that phone. Use a different, trusted device to call your bank or change passwords. Uninstall " + (f.suspiciousApps.length ? f.suspiciousApps.join(", ") : "the suspicious app/APK") + " or get a trusted technician to remove Accessibility/Device Admin permissions.",
      "Remote-access apps and malicious APKs can read your screen and intercept live SMS OTPs in the background.",
      null);
  }

  if (hasLoss && !f.actionsTaken.called1930) {
    add("call_1930", 0, "Golden Hour · Now", "critical",
      "Call 1930 (National Cyber Financial Fraud Helpline) immediately",
      "Keep your bank name, transaction ID/UTR (" + (f.txRef || "from bank SMS") + "), exact amount, and time ready. Ask them to log the complaint in CFCFRMS.",
      "1930 alerts receiving banks and wallets in real time to place a lien/freeze before scammers withdraw the money.",
      "helpline1930");
  }

  if ((hasLoss || hasCreds) && !f.actionsTaken.informedBank) {
    add("call_bank", 0, "Do immediately", "critical",
      "Contact your bank / payment provider via the official number on your card or app",
      "Report the fraud/exposed credentials, ask to freeze netbanking/UPI/card immediately, and collect a written complaint ticket or reference number.",
      "Formal bank notification freezes compromised channels and establishes your reporting timestamp under RBI's Customer Liability framework.",
      "rbiCms");
  }

  if (f.threats || f.coercion || f.primaryCategory === "digital_arrest" || f.primaryCategory === "sextortion_blackmail") {
    add("cut_coercion", 0, "Do immediately", "critical",
      "Hang up the video/voice call and stop all payments",
      "No Indian police, CBI, ED, or court arrests or questions people on video calls or collects 'safe account' deposits. Dial 112 if you feel physically unsafe.",
      "Staying on the call keeps you isolated; paying blackmail or fake clearance fees triggers further demands.",
      "emergency112");
  }

  if (!hasLoss && !hasCreds && !hasDevice) {
    add("no_interact", 0, "Do now", "high",
      "Do not click links, reply, scan QR codes, or call back the sender",
      "Ignore the urgency and independently check the official app or website by typing the address yourself.",
      "Most scams rely on forcing a rushed action before you verify the sender.",
      null);
  }

  if (hasCreds && !f.actionsTaken.changedPasswords) {
    add("rotate_creds", 1, "Today", "high",
      "Change UPI PIN, banking passwords, and email password (from a clean device)",
      "Review recent bank statements and active logged-in sessions on email/UPI apps for any unfamiliar activity.",
      "Stops attackers from reusing exposed credentials or resetting passwords silently.",
      null);
  }

  if (f.sharedItems.docs) {
    add("protect_docs", 1, "Today", "high",
      "Monitor PAN/Aadhaar misuse and check your credit report",
      "Note exactly which documents were shared. Watch for unknown loan alerts or new mobile SIMs issued in your name (check via Sanchar Saathi TAFCOP).",
      "Shared KYC documents can be misused for fraudulent loans or SIM activations.",
      "chakshu");
  }

  add("preserve_evidence", 1, "Today", "high",
    "Preserve all evidence without altering originals",
    "Take clear screenshots of SMS, WhatsApp/Telegram chats, caller numbers, fake warrants/links, bank debit SMS, and transaction receipts.",
    "Exact timestamps, UTRs, and URLs are needed for 1930, NCRP, and police verification.",
    null);

  if (!f.actionsTaken.filedPortal) {
    add("file_ncrp", 1, "Today", "high",
      "File a formal complaint on cybercrime.gov.in and save the acknowledgement number",
      "Use the structured draft generated below. Select '" + (hasLoss ? "Report Cyber Crime -> Financial Fraud" : f.primaryCategory === "sextortion_blackmail" ? "Report Cyber Crime Related to Women/Children" : "Report Other Cyber Crime") + "'.",
      "Creates an official NCRP record routed to your State/UT cyber police station.",
      "ncrp");
  }

  if ((f.suspectPhones.length || f.suspectUrls.length) && !f.actionsTaken.reportedChakshu) {
    add("report_chakshu", 2, "Today / This week", "medium",
      "Report the scammer's phone number, SMS, or WhatsApp on Sanchar Saathi (Chakshu)",
      "Submit the suspected fraud communication details so DoT can investigate and block the telecom resource.",
      "Helps disconnect fraudulent numbers before they target other citizens.",
      "chakshu");
  }

  if (hasLoss) {
    add("avoid_recovery_scam", 2, "Stay alert", "medium",
      "Ignore anyone contacting you promising guaranteed refund/recovery for a fee",
      "Do not pay GST, legal filing fees, or share OTPs with 'recovery cells'.",
      "Victims are frequently targeted by second-scam fraudsters shortly after a loss.",
      null);
  }

  return tasks.sort((a, b) => a.priority - b.priority);
}

const SS_RULES = [
  { k: "Advance-fee recovery scam", why: "It asks you to pay first to get your money back. Genuine recovery never needs an upfront fee.", t: s => /(fee|charge|processing|gst|tax|deposit|stamp)/i.test(s) && /(refund|recover|return|get back|release|compensation|money back)/i.test(s) && /(pay|send|transfer|deposit|\d)/i.test(s) },
  { k: "Fake cybercrime or recovery officer", why: "Real police or cyber cells do not contact victims by WhatsApp to arrange recovery. Use cybercrime.gov.in and your bank.", t: s => /(cyber ?crime|recovery cell|cyber cell|inspector|officer|nodal)/i.test(s) && /(case|complaint|fir|recover|money)/i.test(s) },
  { k: "Fake refund officer", why: "Refunds are credited to you directly. They never need your OTP, PIN, or a QR scan.", t: s => /refund/i.test(s) && /(otp|pin\b|qr|link|click)/i.test(s) },
  { k: "Fraudulent legal representative", why: "A lawyer who contacts you unsolicited and asks for filing charges is a known trap targeting victims.", t: s => /(advocate|lawyer|legal (team|expert|representative)|court order|compensation claim)/i.test(s) },
  { k: "Fake government refund scheme", why: "Government bodies do not announce individual victim payouts by private message.", t: s => /(government (scheme|refund|fund)|rbi.{0,25}(refund|compensation)|victim (relief|compensation)|ministry)/i.test(s) }
];

export function secondScam(text) {
  const matches = SS_RULES.filter(r => r.t(text)).map(r => ({ k: r.k, why: r.why }));
  const guar = /(guarantee|100%|within \d+ ?(hours|days)|assured|sure.?shot)/i.test(text);
  return { matches, guar, level: matches.length >= 2 || (matches.length && guar) ? "critical" : matches.length ? "high" : "low" };
}

export function generateComplaintDraft(f) {
  const lines = [];
  lines.push("CYBERCRIME COMPLAINT DRAFT (FOR REVIEW BEFORE FILING AT cybercrime.gov.in)");
  lines.push("Note: This is a user-reviewed draft prepared by CyberSeva. It has NOT been submitted automatically.");
  lines.push("");
  const catObj = SCAM_TYPOLOGIES[f.primaryCategory];
  lines.push("1. Suspected Category: " + (catObj ? catObj.label : "Suspected Cyber Fraud / Impersonation"));
  lines.push("   NCRP Track: " + (catObj ? catObj.ncrpCategory : "Report Financial / Other Cyber Crime"));
  lines.push("2. Date & Approximate Time: " + (f.incidentDate || "[Enter date]") + " at " + (f.incidentTime || "[Enter time]"));
  lines.push("3. Channel of Contact: " + (f.channel || "[Phone call / SMS / WhatsApp / Video call / Website]"));
  lines.push("4. Allegedly Impersonated Organisation: " + (f.impersonatedOrg || "None / Not applicable"));
  lines.push("5. Suspect Contact / Identifiers:");
  lines.push("   - Phone/WhatsApp Numbers: " + (f.suspectPhones.length ? f.suspectPhones.join(", ") : "[Add caller number if available]"));
  lines.push("   - Receiving UPI ID / Account: " + (f.suspectUpiIds.length ? f.suspectUpiIds.join(", ") : "[Add from bank/UPI statement]"));
  lines.push("   - Suspicious URLs / Links: " + (f.suspectUrls.length ? f.suspectUrls.join(", ") : "None reported"));
  lines.push("   - Suspicious Apps / APKs: " + (f.suspiciousApps.length ? f.suspiciousApps.join(", ") : "None reported"));
  lines.push("");
  lines.push("6. Incident Summary (Confirmed Facts):");
  if (f.rawNarrative) {
    lines.push("   " + f.rawNarrative);
  } else if (f.summaryText) {
    lines.push("   " + f.summaryText);
  } else {
    lines.push("   [Briefly describe how the contact started and what happened.]");
  }

  const shared = [];
  if (f.sharedItems.otp) shared.push("OTP");
  if (f.sharedItems.upiPin) shared.push("UPI PIN");
  if (f.sharedItems.password) shared.push("Password");
  if (f.sharedItems.cardDetails) shared.push("Card details");
  if (f.sharedItems.apk) shared.push("Installed APK/app");
  if (f.sharedItems.screenShare) shared.push("Screen-sharing / remote access");
  if (f.sharedItems.docs) shared.push("Identity documents (Aadhaar/PAN)");
  lines.push("7. Credentials / Access Compromised: " + (shared.length ? shared.join(", ") : "None reported"));

  if (f.amountLost > 0 || f.sharedItems.moneyTransferred) {
    lines.push("8. Financial Loss Details:");
    lines.push("   - Amount Debited/Transferred: ₹" + (f.amountLost > 0 ? Number(f.amountLost).toLocaleString("en-IN") : "[Enter exact amount]"));
    lines.push("   - Payment Mode: " + (f.paymentMode || "[UPI / Netbanking / Card / Wallet]"));
    lines.push("   - Transaction ID / UTR: " + (f.txRef || "[Copy exact UTR/Ref from bank SMS or statement]"));
  } else {
    lines.push("8. Financial Loss: ₹0 (No money transferred / preventive report)");
  }

  if (f.threats || f.coercion) {
    lines.push("9. Threats / Coercion: Threats, blackmail, or intimidation were reported. Screenshots preserved.");
  }

  const doneActions = [];
  if (f.actionsTaken.called1930) doneActions.push("Called 1930");
  if (f.actionsTaken.informedBank) doneActions.push("Informed bank");
  if (f.actionsTaken.uninstalledApp) doneActions.push("Removed suspicious app/remote access");
  if (f.actionsTaken.changedPasswords) doneActions.push("Changed PIN/passwords");
  lines.push("");
  lines.push("10. Actions Already Taken: " + (doneActions.length ? doneActions.join(", ") : "Pending"));
  lines.push("    1930 Acknowledgement / Ticket No.: [Add if received]");
  lines.push("    Bank Complaint Reference No.: [Add if received]");
  lines.push("");
  lines.push("11. Attached Evidence Checklist: [ ] Call logs  [ ] SMS/Chat screenshots  [ ] Bank/UPI transaction receipt  [ ] URL/App screenshot");
  return lines.join("\n");
}

export { GOV_PORTALS, OFFICIAL_DIRECTORY, SCAM_TYPOLOGIES };
