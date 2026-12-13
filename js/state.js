/* Unified VictimState Intelligence Store
 * Connects the Conversational Cybercrime Response Companion with:
 * - Scam Analyzer
 * - Scam Journey Predictor
 * - Trust Verification
 * - Evidence Timeline (keeps user-reported facts strictly separate from AI-inferred links)
 * - Recovery Assistant
 * - Second-Scam Protection (only when user consents)
 * - Family Safety Network (only when user explicitly shares)
 */
(function(global){
  "use strict";

  const STORAGE_KEY = "cyberseva_victim_state_v1";

  function createEmptyIncident(){
    return {
      source: "companion", // 'demo' | 'companion'
      primaryCategory: "suspicious_contact_only",
      tactics: [],
      summaryText: "",
      rawNarrative: "",
      incidentDate: "",
      incidentTime: "",
      elapsedHours: null,
      amountLost: 0,
      txRef: "",
      paymentMode: "",
      channel: "",
      impersonatedOrg: "",
      impersonatedOrgKey: "",
      suspectPhones: [],
      suspectUpiIds: [],
      suspectUrls: [],
      suspiciousApps: [],
      forgedDocument: false,
      threats: false,
      coercion: false,
      privateMediaThreat: false,
      sharedItems: {
        otp: false,
        upiPin: false,
        password: false,
        cardDetails: false,
        apk: false,
        screenShare: false,
        docs: false,
        clickedLink: false,
        moneyTransferred: false
      },
      actionsTaken: {
        called1930: false,
        informedBank: false,
        filedPortal: false,
        reportedChakshu: false,
        uninstalledApp: false,
        changedPasswords: false,
        blockedNumber: false
      },
      reportedEvents: [] // { id, dayLabel, time, type, from, text, source: 'user' }
    };
  }

  function createDemoIncident(){
    const inc = createEmptyIncident();
    inc.source = "demo";
    inc.primaryCategory = "bank_kyc_vishing";
    inc.tactics = ["impersonation", "urgency", "secrecy"];
    inc.summaryText = "Caller posing as SBI security warned of account block, obtained OTP, had QuickSupport installed and UPI PIN entered, resulting in ₹9,800 debit.";
    inc.incidentDate = "Day 1 (Sample Demo)";
    inc.incidentTime = "09:26";
    inc.elapsedHours = 1.5;
    inc.amountLost = 9800;
    inc.txRef = "6102XXXXX482";
    inc.paymentMode = "UPI";
    inc.channel = "Phone call & SMS/WhatsApp";
    inc.impersonatedOrg = "State Bank of India (SBI)";
    inc.impersonatedOrgKey = "sbi";
    inc.suspectPhones = ["98XXX 41207", "70XXX 55318"];
    inc.suspectUpiIds = ["Rewards Desk (UPI)"];
    inc.suspectUrls = ["http://sbi-kyc-update.in/login"];
    inc.suspiciousApps = ["QuickSupport"];
    inc.sharedItems = {
      otp: true,
      upiPin: true,
      password: false,
      cardDetails: false,
      apk: true,
      screenShare: true,
      docs: false,
      moneyTransferred: true
    };
    inc.reportedEvents = [
      { day: 1, time: "09:12", type: "SMS", from: "98XXX 41207", text: "Dear customer, your SBI KYC expires today. Update now: http://sbi-kyc-update.in/login", source: "user" },
      { day: 1, time: "09:20", type: "WhatsApp", from: "98XXX 41207", text: "Sir, I am Rakesh from SBI security. Your account will be blocked in 10 minutes. Please call me.", source: "user" },
      { day: 1, time: "09:26", type: "Call transcript", from: "98XXX 41207", text: "Tell me the OTP you just received. Install QuickSupport and do not disconnect the call. Now enter your UPI PIN to cancel the ₹9,800 debit.", source: "user" },
      { day: 1, time: "09:39", type: "Payment screenshot", from: "Rewards Desk (UPI)", text: "UPI debit ₹9,800. Ref 6102XXXXX482. Status: Successful.", source: "user" },
      { day: 2, time: "10:15", type: "WhatsApp", from: "70XXX 55318", text: "I am from the Cyber Crime Recovery cell. Pay a processing fee of ₹4,500 and your ₹9,800 will be returned within 24 hours.", source: "user" }
    ];
    return inc;
  }

  const listeners = new Set();
  const state = {
    incident: createDemoIncident(),
    companionSynced: false
  };

  function notify(){
    listeners.forEach(fn => {
      try { fn(state); } catch(e) { console.error("VictimState listener error:", e); }
    });
  }

  function subscribe(fn){
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function setIncident(nextIncident, markSynced){
    state.incident = nextIncident;
    if (typeof markSynced === "boolean") state.companionSynced = markSynced;
    saveToSession();
    notify();
  }

  function updateIncident(patchFn){
    patchFn(state.incident);
    saveToSession();
    notify();
  }

  function resetToDemo(){
    state.incident = createDemoIncident();
    state.companionSynced = false;
    try { sessionStorage.removeItem(STORAGE_KEY); } catch(e){}
    notify();
  }

  function saveToSession(){
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
        incident: state.incident,
        companionSynced: state.companionSynced
      }));
    } catch(e){}
  }

  global.VictimState = {
    createEmptyIncident,
    createDemoIncident,
    get: () => state,
    subscribe,
    setIncident,
    updateIncident,
    resetToDemo,
    notify
  };
})(window);
