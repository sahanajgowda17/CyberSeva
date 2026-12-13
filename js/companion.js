/* CYBERSEVA – Conversational Cybercrime Response Companion
 * Tagline: Tell us what happened. Understand the threat. Know what to do next.
 * Implements:
 * - Conversation Intelligence Layer (multi-turn NLU + Web Speech API voice + optional Gemini BYOK with deterministic guardrails)
 * - Adaptive Follow-up Question Engine
 * - Incident Explanation Engine (confirmed facts vs system possibilities)
 * - Victim Risk & Urgency Assessment
 * - Personalized Action & Police/Complaint Navigator
 * - Indian Cyber Law Guidance Engine (IT Act 2000, BNS 2023, RBI Circular)
 * - Automated Evidence Summary & Editable Complaint Draft
 * - Live Bi-directional Sync with Existing CyberSeva Modules
 */
(function(global){
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const QUICK_SCENARIOS = [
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

  const ORG_MATCHERS = [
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

  const APP_MATCHERS = [
    { name: "AnyDesk", re: /any ?desk/i },
    { name: "QuickSupport", re: /quick ?support/i },
    { name: "TeamViewer", re: /team ?viewer/i },
    { name: "RustDesk", re: /rust ?desk/i },
    { name: "Unknown .apk file", re: /\.apk\b|\bapk\b/i }
  ];

  const COMPANION = {
    messages: [],
    incident: null,
    activeTab: "triage",
    pendingQuestionId: null,
    speechLang: "en-IN",
    recognition: null,
    listening: false,
    geminiKey: "",
    useGemini: false,
    processing: false,
    lastEngineLabel: "Deterministic Hybrid NLU + Rule Engine",
    customDraftEdited: false,
    customDraftText: ""
  };

  function initIncident(){
    COMPANION.incident = global.VictimState.createEmptyIncident();
    COMPANION.incident.source = "companion";
    COMPANION.messages = [
      {
        who: "bot",
        engine: "",
        text: "I'm sorry this happened. Please don't panic or blame yourself — scammers use rehearsed scripts meant to rush people.\n\nTell me in your own words what happened (or use Voice input). You don't need technical terms. I'll help you check the urgency, see which Indian laws and reporting portals apply, and prepare a complaint draft.",
        chips: []
      }
    ];
    COMPANION.pendingQuestionId = "initial";
    COMPANION.customDraftEdited = false;
    COMPANION.customDraftText = "";
  }

  function pushUnique(arr, val){
    if (val && !arr.includes(val)) arr.push(val);
  }

  // Extract structured facts from natural-language user message + context of last question
  function extractFactsFromTurn(text, inc, pendingQ){
    const E = global.CYBERSEVA_ENGINE;
    const raw = String(text || "").trim();
    const lower = raw.toLowerCase();
    const a = E.analyze(raw);

    // Append raw narrative
    inc.rawNarrative = inc.rawNarrative ? (inc.rawNarrative + " " + raw) : raw;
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

    // Tactics & Category update (preserve stronger category if already detected)
    a.tactics.forEach(t => pushUnique(inc.tactics, t));
    if (a.typologyId && a.typologyId !== "suspicious_contact_only") {
      inc.primaryCategory = a.typologyId;
    } else if (!inc.primaryCategory) {
      inc.primaryCategory = a.typologyId;
    }

    // Extract Impersonated Organisation
    for (const org of ORG_MATCHERS) {
      if (org.re.test(raw)) {
        inc.impersonatedOrg = org.name;
        inc.impersonatedOrgKey = org.key;
        break;
      }
    }

    // Channel detection
    if (/video call|skype|whatsapp video/i.test(raw)) inc.channel = "Video call (WhatsApp/Skype)";
    else if (/whatsapp/i.test(raw)) inc.channel = inc.channel ? inc.channel : "WhatsApp";
    else if (/telegram/i.test(raw)) inc.channel = "Telegram";
    else if (/\bsms\b|text message/i.test(raw)) inc.channel = inc.channel ? inc.channel : "SMS";
    else if (/\bcall\b|called|phone|caller/i.test(raw)) inc.channel = inc.channel ? inc.channel : "Phone call";
    else if (/email|mail/i.test(raw)) inc.channel = inc.channel ? inc.channel : "Email";

    // Extract Amounts (handles ₹18,500, Rs 50000, 15k, 2.5 lakh/lac, 1 cr/crore)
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

    // Handle direct answers to pending follow-up questions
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

    // Elapsed time extraction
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

    // Phone numbers (excluding 1930, 112)
    const phones = raw.match(/(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}|\b[6-9]\d[xX*]{3}[\s-]?\d{5}\b/g);
    if (phones) phones.forEach(p => pushUnique(inc.suspectPhones, p.trim()));

    // UPI IDs
    const upis = raw.match(/\b[a-z0-9._-]{2,}@[a-z]{2,}\b/gi);
    if (upis) upis.forEach(u => pushUnique(inc.suspectUpiIds, u));

    // URLs / domains
    const urls = raw.match(/(https?:\/\/[^\s,]+)|(\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:in|com|co|xyz|top|online|site|app|click|cfd|sbs|buzz)(?:\/[^\s,]*)?)/gi);
    if (urls) urls.forEach(u => pushUnique(inc.suspectUrls, u.replace(/[.,;!?)]+$/, "")));

    // Transaction Reference / UTR (8-16 alphanumeric after ref/utr/id, or 12-digit number)
    const utr = raw.match(/(?:utr|ref(?:erence)?|txn|transaction\s*(?:id|no)?)\s*[:#-]?\s*([a-z0-9]{6,22})/i) ||
                raw.match(/\b(\d{12})\b/);
    if (utr && !inc.txRef) inc.txRef = utr[1];

    // Payment Mode
    if (/\bupi\b|gpay|phonepe|paytm|bhim|qr/i.test(raw)) inc.paymentMode = "UPI";
    else if (/credit card|debit card|card/i.test(raw)) inc.paymentMode = inc.paymentMode || "Card";
    else if (/neft|imps|rtgs|net ?banking/i.test(raw)) inc.paymentMode = inc.paymentMode || "Netbanking / Transfer";

    // Suspicious Apps
    APP_MATCHERS.forEach(m => {
      if (m.re.test(raw)) {
        pushUnique(inc.suspiciousApps, m.name);
        inc.sharedItems.apk = true;
        if (/any ?desk|quick ?support|team ?viewer|rust ?desk/i.test(raw)) inc.sharedItems.screenShare = true;
      }
    });

    // Shared items (per-item negation so "didn't share OTP, installed AnyDesk" still catches AnyDesk!)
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

    // Threats, forged documents, private media
    if (/warrant|fake (fir|notice|letter|order)|forged/i.test(raw)) inc.forgedDocument = true;
    if (/threat|blackmail|extort|digital arrest|arrest/i.test(raw)) { inc.threats = true; inc.coercion = true; }
    if (/sextortion|morphed|intimate|nude|private (photo|video)/i.test(raw)) { inc.privateMediaThreat = true; inc.threats = true; }

    // Actions already taken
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

    // Build readable summary
    const cat = global.CYBERSEVA_DATA.SCAM_TYPOLOGIES[inc.primaryCategory];
    inc.summaryText = (cat ? cat.label : "Reported incident") +
      (inc.impersonatedOrg ? " involving impersonation of " + inc.impersonatedOrg : "") +
      (inc.amountLost > 0 ? ", with ₹" + Number(inc.amountLost).toLocaleString("en-IN") + " reported lost" : "") + ".";
  }

  // Adaptive Follow-up Question Engine
  function pickNextQuestion(inc){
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

  function composeDeterministicReply(inc, nextQ){
    const E = global.CYBERSEVA_ENGINE;
    const risk = E.assessVictimRisk(inc);
    const cat = global.CYBERSEVA_DATA.SCAM_TYPOLOGIES[inc.primaryCategory];
    const parts = [];

    if (COMPANION.messages.filter(m => m.who === "user").length === 1) {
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

  // Optional Free/BYOK Gemini API integration (only runs when user explicitly enables & provides a key)
  async function enhanceWithGemini(userText, inc, deterministicReply, nextQ){
    if (!COMPANION.useGemini || !COMPANION.geminiKey) {
      return { reply: deterministicReply, engineUsed: "Deterministic Hybrid NLU + Rule Engine" };
    }
    try {
      const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + encodeURIComponent(COMPANION.geminiKey);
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
      const txt = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts && data.candidates[0].content.parts[0] && data.candidates[0].content.parts[0].text;
      if (txt && txt.trim()) {
        return { reply: txt.trim(), engineUsed: "Hybrid: Gemini 2.5 Flash + Deterministic Guardrails" };
      }
      return { reply: deterministicReply, engineUsed: "Deterministic Hybrid NLU + Rule Engine (Gemini fallback)" };
    } catch (err) {
      return {
        reply: deterministicReply + "\n\n_(Note: Gemini API call failed — fell back to built-in deterministic engine.)_",
        engineUsed: "Deterministic Hybrid NLU (API fallback)"
      };
    }
  }

  async function handleUserMessage(rawText){
    const text = String(rawText || "").trim();
    const statusEl = $("#cVoiceStatus");
    if (!text) {
      if (statusEl) statusEl.textContent = "Please describe what happened or pick one of the sample situations above.";
      return;
    }
    if (COMPANION.processing) return;
    if (statusEl) statusEl.textContent = "";

    if (text === "Sync & open Recovery Checklist") {
      syncToPlatform("recovery");
      return;
    }
    if (text === "Review Indian Legal Guidance") {
      COMPANION.activeTab = "legal";
      renderWorkbench();
      return;
    }
    if (text === "Start a new incident") {
      initIncident();
      renderCompanion();
      return;
    }

    COMPANION.messages.push({ who: "user", text });
    COMPANION.processing = true;
    renderChat();

    extractFactsFromTurn(text, COMPANION.incident, COMPANION.pendingQuestionId);
    const nextQ = pickNextQuestion(COMPANION.incident);
    COMPANION.pendingQuestionId = nextQ.id;

    const detReply = composeDeterministicReply(COMPANION.incident, nextQ);
    const out = await enhanceWithGemini(text, COMPANION.incident, detReply, nextQ);

    COMPANION.processing = false;
    COMPANION.lastEngineLabel = out.engineUsed;
    COMPANION.messages.push({
      who: "bot",
      engine: out.engineUsed,
      text: out.reply,
      chips: nextQ.chips || []
    });

    // Automatically sync live state across platform
    global.VictimState.setIncident(JSON.parse(JSON.stringify(COMPANION.incident)), true);

    renderChat();
    renderWorkbench();
  }

  function syncToPlatform(targetHash){
    global.VictimState.setIncident(JSON.parse(JSON.stringify(COMPANION.incident)), true);
    if (targetHash) location.hash = targetHash;
  }

  // Real Web Speech API integration
  function toggleVoice(){
    const SpeechRec = global.SpeechRecognition || global.webkitSpeechRecognition;
    const statusEl = $("#cVoiceStatus");
    if (!SpeechRec) {
      if (statusEl) statusEl.textContent = "Speech-to-text is not supported in this browser (try Chrome or Edge). You can type normally.";
      return;
    }
    if (COMPANION.listening && COMPANION.recognition) {
      COMPANION.recognition.stop();
      return;
    }
    const rec = new SpeechRec();
    rec.lang = COMPANION.speechLang || "en-IN";
    rec.interimResults = true;
    rec.continuous = false;
    COMPANION.recognition = rec;
    COMPANION.listening = true;
    updateVoiceBtn();

    let finalTranscript = "";
    rec.onresult = e => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalTranscript += t + " ";
        else interim += t;
      }
      const inp = $("#cInput");
      if (inp) inp.value = (finalTranscript + interim).trim();
      if (statusEl) statusEl.textContent = "Listening (" + rec.lang + ")… Speak naturally, then stop or press Send.";
    };
    rec.onerror = e => {
      COMPANION.listening = false;
      updateVoiceBtn();
      if (statusEl) statusEl.textContent = "Voice input stopped (" + (e.error || "unavailable") + "). Check microphone permission or type below.";
    };
    rec.onend = () => {
      COMPANION.listening = false;
      updateVoiceBtn();
      if (statusEl && finalTranscript.trim()) {
        statusEl.textContent = "Voice captured. Review or edit above, then press Send.";
      }
    };
    try {
      rec.start();
    } catch (err) {
      COMPANION.listening = false;
      updateVoiceBtn();
      if (statusEl) statusEl.textContent = "Could not start microphone: " + err.message;
    }
  }

  function updateVoiceBtn(){
    const b = $("#cVoiceBtn");
    if (!b) return;
    b.setAttribute("aria-pressed", COMPANION.listening ? "true" : "false");
    b.textContent = COMPANION.listening ? "Stop mic" : "Voice input";
  }

  function formatRichText(text){
    const E = global.CYBERSEVA_ENGINE;
    return E.esc(text)
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
      .replace(/_(.+?)_/g, "<em>$1</em>")
      .replace(/\n/g, "<br>");
  }

  function renderChat(){
    const list = $("#cMessages");
    if (!list) return;
    const E = global.CYBERSEVA_ENGINE;
    const totalMsgs = COMPANION.messages.length;
    list.innerHTML = COMPANION.messages.map((m, idx) => {
      const isLast = idx === totalMsgs - 1;
      const chipsHtml = (m.who === "bot" && isLast && m.chips && m.chips.length)
        ? '<div class="chips">' + m.chips.map(c => '<button type="button" class="chip-btn c-quick-chip" data-val="' + E.esc(c) + '">' + E.esc(c) + '</button>').join("") + "</div>"
        : "";
      return '<div class="msg ' + (m.who === "user" ? "you" : "bot") + '">' +
        '<div class="who">' + (m.who === "user" ? "You" : "CyberSeva Helpdesk") + "</div>" +
        '<div>' + formatRichText(m.text) + "</div>" +
        chipsHtml +
        "</div>";
    }).join("") + (COMPANION.processing ? '<div class="msg bot"><div class="who">CyberSeva Helpdesk</div><span class="muted">Checking details…</span></div>' : "");

    list.scrollTop = list.scrollHeight;
  }

  function renderWorkbench(){
    const box = $("#cWorkbench");
    if (!box) return;
    const E = global.CYBERSEVA_ENGINE;
    const D = global.CYBERSEVA_DATA;
    const L = global.CYBERSEVA_LEGAL;
    const inc = COMPANION.incident;
    const risk = E.assessVictimRisk(inc);
    const cat = D.SCAM_TYPOLOGIES[inc.primaryCategory] || D.SCAM_TYPOLOGIES.suspicious_contact_only;
    const laws = E.matchIndianLaws(inc);
    const actions = E.buildActionPlan(inc);
    const hasFacts = Boolean(inc.rawNarrative || inc.amountLost || inc.impersonatedOrg || inc.sharedItems.otp || inc.sharedItems.apk || inc.suspectUrls.length);

    // Update top risk strip
    const strip = $("#cRiskStrip");
    if (strip) {
      strip.className = "card stack lv-" + risk.level;
      strip.innerHTML =
        '<div class="risk-top">' +
          '<div><span class="label">Incident Assessment</span><h2>' + E.esc(hasFacts ? cat.label : "Waiting for incident details") + '</h2></div>' +
          '<span class="pill lv-' + risk.level + '">' + risk.level.toUpperCase() + "</span>" +
        "</div>" +
        (hasFacts
          ? '<p class="small">' + E.esc(risk.goldenHourStatus) + '</p>' +
            '<div class="row small">' +
              '<a class="chip" href="#recovery">Synced to Recovery (' + actions.length + ' steps)</a>' +
              '<a class="chip" href="#timeline">Synced to Timeline (' + inc.reportedEvents.length + ' events)</a>' +
            "</div>"
          : '<p class="small muted">Describe what happened in the chat or pick a sample situation to see urgency triage, relevant Indian laws, reporting portals, and an editable complaint draft.</p>');
    }

    // Tabs navigation
    const tabs = [
      { id: "triage", label: "Threat & Risk" },
      { id: "actions", label: "Action & Police (" + actions.length + ")" },
      { id: "legal", label: "Indian Laws (" + laws.length + ")" },
      { id: "evidence", label: "Evidence & Draft" }
    ];
    const tabBar = $("#cTabs");
    if (tabBar) {
      tabBar.innerHTML = tabs.map(t =>
        '<button type="button" data-tab="' + t.id + '" aria-pressed="' + (COMPANION.activeTab === t.id) + '">' + E.esc(t.label) + "</button>"
      ).join("");
    }

    if (COMPANION.activeTab === "triage") {
      const confirmed = [];
      if (inc.impersonatedOrg) confirmed.push("Alleged impersonation of " + inc.impersonatedOrg);
      if (inc.channel) confirmed.push("Contact channel: " + inc.channel);
      if (inc.sharedItems.otp) confirmed.push("OTP shared");
      if (inc.sharedItems.upiPin) confirmed.push("UPI PIN entered/exposed");
      if (inc.sharedItems.apk || inc.sharedItems.screenShare) confirmed.push("Remote-access app / APK installed (" + (inc.suspiciousApps.join(", ") || "unverified app") + ")");
      if (inc.sharedItems.docs) confirmed.push("Identity documents (Aadhaar/PAN) shared");
      if (inc.amountLost > 0) confirmed.push("Reported loss: ₹" + Number(inc.amountLost).toLocaleString("en-IN"));
      if (inc.threats) confirmed.push("Threats / digital arrest / coercion reported");

      box.innerHTML =
        '<div class="card stack">' +
          '<h2>1. Risk &amp; Urgency Reasons</h2>' +
          (risk.reasons.length
            ? '<ul class="plain small">' + risk.reasons.map(r => "<li>" + E.esc(r) + "</li>").join("") + "</ul>"
            : '<p class="small muted">Share what happened to compute risk factors.</p>') +
          (risk.immediateConcerns.length
            ? '<div><span class="label">Immediate Concerns</span><ul class="plain small">' + risk.immediateConcerns.map(c => "<li>" + E.esc(c) + "</li>").join("") + "</ul></div>"
            : "") +
          '<div class="callout" style="--lv:var(--accent);--lv-soft:var(--accent-soft)"><b>RBI Zero/Limited Liability Window</b><span class="small">' + E.esc(risk.rbiWindowStatus) + '</span></div>' +
          '<p class="small muted">Triage note: Urgency levels prioritize protective action. They are not a guarantee of financial loss or recovery outcome.</p>' +
        "</div>" +
        '<div class="card stack">' +
          '<h2>2. Incident Explanation (Facts vs Possibilities)</h2>' +
          '<div class="reported-box"><span class="label">Confirmed by You (Reported Facts)</span>' +
            (confirmed.length
              ? '<ul class="plain small">' + confirmed.map(c => "<li>" + E.esc(c) + "</li>").join("") + "</ul>"
              : '<p class="small muted">No specific facts extracted yet.</p>') +
          "</div>" +
          '<div class="dashed stack" style="gap:8px">' +
            '<span class="label">System Possibility &amp; Modus Operandi (' + E.esc(cat.source) + ')</span>' +
            '<p class="small"><b>What may have happened:</b> ' + E.esc(cat.summary) + "</p>" +
            '<p class="small"><b>How manipulation typically works:</b> ' + E.esc(cat.manipulation) + "</p>" +
            '<p class="small"><b>What could happen next:</b> ' + E.esc(cat.typicalNextMove) + "</p>" +
            '<div><span class="label">What to Avoid Doing</span><ul class="plain small">' + cat.avoidDoing.map(a => "<li>" + E.esc(a) + "</li>").join("") + "</ul></div>" +
          "</div>" +
        "</div>";
    } else if (COMPANION.activeTab === "actions") {
      box.innerHTML =
        '<div class="card stack">' +
          '<div class="risk-top"><h2>Personalized Response Plan</h2><a class="btn ghost small" href="#recovery">Open full Checklist</a></div>' +
          '<div class="tasks">' + actions.map(a =>
            '<div class="task lv-' + a.lv + '">' +
              '<div style="grid-column:1 / -1">' +
                '<div class="row" style="justify-content:space-between"><b>' + E.esc(a.title) + '</b><span class="when" style="margin-left:0">' + E.esc(a.whenLabel) + "</span></div>" +
                '<p class="small" style="margin-top:4px">' + E.esc(a.detail) + "</p>" +
                '<p class="small muted" style="margin-top:4px"><b>Why this matters:</b> ' + E.esc(a.why) + "</p>" +
                (a.portalKey && D.GOV_PORTALS[a.portalKey]
                  ? '<div class="row" style="margin-top:6px"><a class="chip" href="' + E.esc(D.GOV_PORTALS[a.portalKey].url) + '" target="_blank" rel="noopener">' + E.esc(D.GOV_PORTALS[a.portalKey].name) + " (" + E.esc(D.GOV_PORTALS[a.portalKey].contact) + ")</a></div>"
                  : "") +
              "</div>" +
            "</div>"
          ).join("") + "</div>" +
        "</div>" +
        '<div class="card stack">' +
          '<h2>Police &amp; Official Reporting Navigator</h2>' +
          '<p class="small muted">CyberSeva helps prepare your details — you must file the complaint yourself on official portals.</p>' +
          Object.values(D.GOV_PORTALS).map(p =>
            '<div class="reported-box">' +
              '<div class="row" style="justify-content:space-between"><b>' + E.esc(p.name) + '</b><a class="chip" href="' + E.esc(p.url) + '" target="_blank" rel="noopener">Official site</a></div>' +
              '<p class="small muted">' + E.esc(p.operator) + " · <b>" + E.esc(p.contact) + "</b></p>" +
              '<p class="small" style="margin-top:4px">' + E.esc(p.whenToUse) + "</p>" +
            "</div>"
          ).join("") +
        "</div>";
    } else if (COMPANION.activeTab === "legal") {
      box.innerHTML =
        '<div class="callout lv-medium" style="--lv:var(--med);--lv-soft:var(--med-soft)">' +
          "<b>Important Legal Safety Notice</b>" +
          '<span class="small">' + E.esc(L.LEGAL_SAFETY_DISCLAIMER) + "</span>" +
        "</div>" +
        (laws.length
          ? laws.map((p, idx) =>
              '<details class="card stack"' + (idx < 2 ? " open" : "") + ">" +
                '<summary style="cursor:pointer"><b>' + E.esc(p.act) + " — " + E.esc(p.section) + ": " + E.esc(p.title) + '</b> <span class="chip" style="margin-left:6px">Potentially relevant</span></summary>' +
                '<div class="stack" style="margin-top:12px">' +
                  '<p class="small"><b>Simple explanation:</b> ' + E.esc(p.simpleExplanation) + "</p>" +
                  '<p class="small"><b>Statutory scope:</b> ' + E.esc(p.punishmentSummary) + "</p>" +
                  '<p class="small"><b>Why it may be relevant:</b> ' + E.esc(p.whyRelevant) + "</p>" +
                  '<div><span class="label">Confirmed Facts Supporting Relevance</span>' +
                    (p.supportingFacts.length
                      ? '<ul class="plain small">' + p.supportingFacts.map(f => "<li>" + E.esc(f) + "</li>").join("") + "</ul>"
                      : '<p class="small muted">Based on general incident category; add exact facts in Evidence tab.</p>') +
                  "</div>" +
                  '<div><span class="label">Information Still Needed / Verify</span><ul class="plain small">' + p.missingFacts.map(m => "<li>" + E.esc(m) + "</li>").join("") + "</ul></div>" +
                  '<div class="row"><a class="chip" href="' + E.esc(p.sourceUrl) + '" target="_blank" rel="noopener">Official source: ' + E.esc(p.sourceLabel) + "</a></div>" +
                "</div>" +
              "</details>"
            ).join("")
          : '<div class="card"><p class="small muted">Describe what happened (e.g., OTP shared, impersonation, money deducted, threats, or APK installed) to view potentially relevant provisions from the IT Act 2000, BNS 2023, and RBI circulars.</p></div>');
    } else if (COMPANION.activeTab === "evidence") {
      const draft = COMPANION.customDraftEdited ? COMPANION.customDraftText : E.generateComplaintDraft(inc);
      const sharedList = [];
      if (inc.sharedItems.otp) sharedList.push("OTP");
      if (inc.sharedItems.upiPin) sharedList.push("UPI PIN");
      if (inc.sharedItems.password) sharedList.push("Password");
      if (inc.sharedItems.cardDetails) sharedList.push("Card/CVV");
      if (inc.sharedItems.apk) sharedList.push("APK/Remote App");
      if (inc.sharedItems.screenShare) sharedList.push("Screen Share");
      if (inc.sharedItems.docs) sharedList.push("ID Documents");
      if (inc.sharedItems.clickedLink) sharedList.push("Clicked Link");
      if (inc.sharedItems.moneyTransferred) sharedList.push("Money Transfer");

      const takenList = [];
      if (inc.actionsTaken.called1930) takenList.push("Called 1930");
      if (inc.actionsTaken.informedBank) takenList.push("Informed Bank");
      if (inc.actionsTaken.filedPortal) takenList.push("Filed NCRP Complaint");
      if (inc.actionsTaken.uninstalledApp) takenList.push("Removed Suspicious App");
      if (inc.actionsTaken.changedPasswords) takenList.push("Changed Passwords/PINs");

      const evidenceChecklist = [
        "Screenshots of SMS, WhatsApp chats, or caller ID / call log",
        inc.amountLost > 0 ? "Bank/UPI debit SMS, statement line, and UTR/Transaction reference" : "Any payment link, QR screenshot, or demand message received",
        (inc.suspectUrls.length || inc.suspiciousApps.length) ? "Suspicious URLs or installed app/APK name & permissions screenshots" : "Record of any links, websites, or handles mentioned",
        "1930 call reference number / bank complaint ticket number (if reported)"
      ];

      box.innerHTML =
        '<div class="card stack">' +
          '<h2>Automated Incident Summary &amp; Chronological Timeline</h2>' +
          '<p class="small">' + E.esc(inc.summaryText || ("Suspected " + cat.label + (inc.amountLost > 0 ? " involving ₹" + Number(inc.amountLost).toLocaleString("en-IN") : ""))) + "</p>" +
          '<div class="grid2 small" style="gap:8px">' +
            '<div class="reported-box"><b>Shared / Exposed:</b> ' + E.esc(sharedList.join(", ") || "None reported yet") + "</div>" +
            '<div class="reported-box"><b>Actions Already Taken:</b> ' + E.esc(takenList.join(", ") || "None confirmed yet") + "</div>" +
          "</div>" +
          (inc.reportedEvents.length
            ? '<div><span class="label">Chronological Timeline</span><ul class="plain small">' +
                inc.reportedEvents.map((ev, idx) => "<li><b>Step " + (idx + 1) + " (" + E.esc(ev.time || "Reported") + " · " + E.esc(ev.type || "Message") + "):</b> " + E.esc(ev.text) + "</li>").join("") +
              "</ul></div>"
            : "") +
          '<div><span class="label">Evidence Checklist to Preserve</span><ul class="plain small">' +
            evidenceChecklist.map(item => "<li>" + E.esc(item) + "</li>").join("") +
          "</ul></div>" +
        "</div>" +
        '<div class="card stack">' +
          '<h2>Editable Incident Facts (Review &amp; Correct)</h2>' +
          '<p class="small muted">Correcting any field below updates the complaint draft, risk triage, and synced modules immediately.</p>' +
          '<div class="grid2" style="gap:10px">' +
            '<div><label class="label" for="eDate">Date</label><input type="text" id="eDate" value="' + E.esc(inc.incidentDate) + '" placeholder="e.g. Today / 13 Dec 2026"></div>' +
            '<div><label class="label" for="eTime">Time</label><input type="text" id="eTime" value="' + E.esc(inc.incidentTime) + '" placeholder="e.g. 14:30"></div>' +
            '<div><label class="label" for="eAmt">Amount Lost (₹)</label><input type="number" id="eAmt" min="0" value="' + E.esc(inc.amountLost || 0) + '"></div>' +
            '<div><label class="label" for="eRef">Transaction ID / UTR</label><input type="text" id="eRef" value="' + E.esc(inc.txRef) + '" placeholder="e.g. 412398761234"></div>' +
            '<div><label class="label" for="ePhones">Suspect Phone(s)</label><input type="text" id="ePhones" value="' + E.esc(inc.suspectPhones.join(", ")) + '" placeholder="Comma-separated"></div>' +
            '<div><label class="label" for="eUpi">Suspect UPI / Account</label><input type="text" id="eUpi" value="' + E.esc(inc.suspectUpiIds.join(", ")) + '" placeholder="e.g. scam@ybl"></div>' +
          "</div>" +
          '<div><label class="label" for="eUrls">Suspicious URLs or Apps</label><input type="text" id="eUrls" value="' + E.esc([...inc.suspectUrls, ...inc.suspiciousApps].join(", ")) + '" placeholder="Links or APK/app names"></div>' +
        "</div>" +
        '<div class="card stack">' +
          '<div class="risk-top"><h2>Editable Complaint Draft</h2><div class="row"><button type="button" class="btn ghost" id="cCopyDraft">Copy</button><button type="button" class="btn ghost" id="cDlTxt">Download .txt</button><button type="button" class="btn ghost" id="cDlJson">Export .json</button></div></div>' +
          '<p class="small muted">Review carefully and submit yourself at <a href="https://cybercrime.gov.in/" target="_blank" rel="noopener">cybercrime.gov.in</a>. Never submitted automatically.</p>' +
          '<textarea id="cDraftArea" style="min-height:240px;font-family:var(--f-mono);font-size:12.5px">' + E.esc(draft) + "</textarea>" +
        "</div>" +
        '<div class="card stack">' +
          '<h2>Use This Incident Across CyberSeva</h2>' +
          '<div class="row">' +
            '<a class="btn ghost" href="#recovery">Recovery Assistant</a>' +
            '<a class="btn ghost" href="#timeline">Evidence Timeline</a>' +
            '<a class="btn ghost" href="#verify">Trust Verification</a>' +
            '<a class="btn ghost" href="#family">Family Safety (with consent)</a>' +
          "</div>" +
        "</div>";

      // Bind inline edits
      const bindField = (id, fn) => {
        const el = $(id);
        if (!el) return;
        el.addEventListener("change", () => {
          fn(el.value);
          COMPANION.customDraftEdited = false;
          global.VictimState.setIncident(JSON.parse(JSON.stringify(COMPANION.incident)), true);
          renderWorkbench();
        });
      };
      bindField("#eDate", v => { inc.incidentDate = v.trim(); });
      bindField("#eTime", v => { inc.incidentTime = v.trim(); });
      bindField("#eAmt", v => { inc.amountLost = Math.max(0, Number(v) || 0); inc.sharedItems.moneyTransferred = inc.amountLost > 0; });
      bindField("#eRef", v => { inc.txRef = v.trim(); });
      bindField("#ePhones", v => { inc.suspectPhones = v.split(",").map(s => s.trim()).filter(Boolean); });
      bindField("#eUpi", v => { inc.suspectUpiIds = v.split(",").map(s => s.trim()).filter(Boolean); });
      bindField("#eUrls", v => {
        const parts = v.split(",").map(s => s.trim()).filter(Boolean);
        inc.suspectUrls = parts.filter(p => /http|\.[a-z]{2,}/i.test(p));
        inc.suspiciousApps = parts.filter(p => !/http|\.[a-z]{2,}/i.test(p));
      });

      const area = $("#cDraftArea");
      if (area) {
        area.addEventListener("input", () => {
          COMPANION.customDraftEdited = true;
          COMPANION.customDraftText = area.value;
        });
      }
      const copyBtn = $("#cCopyDraft");
      if (copyBtn && area) {
        copyBtn.onclick = async () => {
          try { await navigator.clipboard.writeText(area.value); copyBtn.textContent = "Copied"; setTimeout(() => { copyBtn.textContent = "Copy"; }, 1600); }
          catch (e) { area.select(); copyBtn.textContent = "Selected"; }
        };
      }
      const dlTxt = $("#cDlTxt");
      if (dlTxt && area) {
        dlTxt.onclick = () => downloadBlob("cyberseva-complaint-draft.txt", area.value, "text/plain");
      }
      const dlJson = $("#cDlJson");
      if (dlJson) {
        dlJson.onclick = () => downloadBlob("cyberseva-incident-dossier.json", JSON.stringify({
          generatedAt: new Date().toISOString(),
          disclaimer: L.LEGAL_SAFETY_DISCLAIMER,
          incident: inc,
          riskTriage: risk,
          potentiallyRelevantLaws: laws.map(l => ({ act: l.act, section: l.section, title: l.title, supportingFacts: l.supportingFacts, sourceUrl: l.sourceUrl })),
          actionPlan: actions
        }, null, 2), "application/json");
      }
    }
  }

  function downloadBlob(filename, content, mime){
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function renderCompanion(){
    const starters = $("#cStarters");
    if (starters && !starters.dataset.bound) {
      starters.dataset.bound = "1";
      starters.innerHTML = QUICK_SCENARIOS.map((s, i) =>
        '<button type="button" class="chip-btn" data-idx="' + i + '">' + global.CYBERSEVA_ENGINE.esc(s.label) + "</button>"
      ).join("");
      starters.onclick = e => {
        const b = e.target.closest("button");
        if (!b) return;
        initIncident();
        renderChat();
        handleUserMessage(QUICK_SCENARIOS[+b.dataset.idx].text);
      };
    }

    const tabs = $("#cTabs");
    if (tabs && !tabs.dataset.bound) {
      tabs.dataset.bound = "1";
      tabs.onclick = e => {
        const b = e.target.closest("button");
        if (!b) return;
        COMPANION.activeTab = b.dataset.tab;
        renderWorkbench();
      };
    }

    const msgBox = $("#cMessages");
    if (msgBox && !msgBox.dataset.bound) {
      msgBox.dataset.bound = "1";
      msgBox.onclick = e => {
        const b = e.target.closest(".c-quick-chip");
        if (!b) return;
        handleUserMessage(b.dataset.val);
      };
    }

    const sendBtn = $("#cSendBtn");
    const inp = $("#cInput");
    if (sendBtn && !sendBtn.dataset.bound) {
      sendBtn.dataset.bound = "1";
      sendBtn.onclick = () => {
        if (!inp) return;
        const v = inp.value;
        inp.value = "";
        handleUserMessage(v);
      };
      inp.addEventListener("keydown", e => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          const v = inp.value;
          inp.value = "";
          handleUserMessage(v);
        }
      });
    }

    const voiceBtn = $("#cVoiceBtn");
    if (voiceBtn && !voiceBtn.dataset.bound) {
      voiceBtn.dataset.bound = "1";
      voiceBtn.onclick = toggleVoice;
    }
    const voiceLang = $("#cVoiceLang");
    if (voiceLang && !voiceLang.dataset.bound) {
      voiceLang.dataset.bound = "1";
      voiceLang.onchange = () => { COMPANION.speechLang = voiceLang.value; };
    }
    const resetBtn = $("#cResetBtn");
    if (resetBtn && !resetBtn.dataset.bound) {
      resetBtn.dataset.bound = "1";
      resetBtn.onclick = () => {
        initIncident();
        global.VictimState.resetToDemo();
        renderChat();
        renderWorkbench();
      };
    }

    const aiToggle = $("#cUseGemini");
    const aiKey = $("#cGeminiKey");
    if (aiToggle && !aiToggle.dataset.bound) {
      aiToggle.dataset.bound = "1";
      aiToggle.onchange = () => {
        COMPANION.useGemini = aiToggle.checked;
        COMPANION.geminiKey = aiKey ? aiKey.value.trim() : "";
        COMPANION.lastEngineLabel = (COMPANION.useGemini && COMPANION.geminiKey)
          ? "Hybrid: Gemini 2.5 Flash + Deterministic Guardrails"
          : "Deterministic Hybrid NLU + Rule Engine";
        renderWorkbench();
      };
    }
    if (aiKey && !aiKey.dataset.bound) {
      aiKey.dataset.bound = "1";
      aiKey.addEventListener("input", () => {
        COMPANION.geminiKey = aiKey.value.trim();
        COMPANION.lastEngineLabel = (COMPANION.useGemini && COMPANION.geminiKey)
          ? "Hybrid: Gemini 2.5 Flash + Deterministic Guardrails"
          : "Deterministic Hybrid NLU + Rule Engine";
      });
    }

    renderChat();
    renderWorkbench();
  }

  async function ingestExternalText(rawText){
    const text = String(rawText || "").trim();
    if (!text) return;
    initIncident();
    COMPANION.activeTab = "triage";
    location.hash = "companion";
    renderCompanion();
    await handleUserMessage(text);
  }

  initIncident();
  global.CyberSevaCompanion = {
    render: renderCompanion,
    handleUserMessage,
    ingestExternalText,
    extractFactsFromTurn,
    pickNextQuestion
  };
})(window);
