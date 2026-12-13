export const GLOSSARY = {
  kyc: "Bank ID update. Real banks never ask for this over a call or link.",
  apk: "An app file sent via a link. Installing it can give scammers phone control.",
  ncrp: "National Cyber Crime Reporting Portal (cybercrime.gov.in) run by Indian police.",
  otp: "One-time password. Never share it with anyone.",
  upiPin: "Your secret payment code. You never need it to receive money."
} as const;

export const EN_COPY = {
  common: {
    home: "Home",
    call1930: "Call 1930",
    privacyLine: "Private. Nothing leaves your device.",
    clearDataBtn: "Clear my data",
    clearDialogTitle: "Delete everything you typed?",
    clearDialogConfirm: "Delete",
    clearDialogCancel: "Cancel",
    disclaimer:
      "CyberSeva gives guidance only. It is not the police or a lawyer, and cannot promise to get your money back.",
    privacyDetailsSummary: "Privacy details",
    privacyDetailsBody:
      "No sign-in is needed. What you type stays in your browser (sessionStorage) until you clear it or close the tab.",
    advancedSummary: "Advanced (for developers)",
    exampleStrip: "EXAMPLE — this is not your case.",
    clearExample: "Clear example",
    tryExample: "Try an example",
    moreDetails: "More details",
    how: "How?",
    langHonestyNote:
      "We understand English, Hindi and Kannada best. You can still describe what happened in your own words."
  },
  companion: {
    title: "Tell us what happened",
    intro: "Type or speak. We'll tell you what to do first.",
    greeting:
      "I'm sorry this happened. It's not your fault. Tell me what happened, in your own words.",
    speakBtn: "Speak instead",
    stopSpeakBtn: "Stop listening",
    inputLabel: "What happened?",
    sendBtn: "Send",
    readMore: "Read more",
    whatWeFound: "What we found",
    doTheseNow: "Do these now",
    openTodoBtn: "Open my to-do list",
    nextLabel: "Next: your to-do list"
  },
  analyze: {
    title: "Check a message",
    intro: "Paste it here. We'll tell you if it looks like a scam.",
    inputLabel: "Paste the message here",
    checkBtn: "Check",
    whatToDo: "What to do",
    whyWeThinkSo: "Why we think so",
    howWeDecided: "How we decided",
    checkSenderLink: "Check the sender",
    nextHelpBtn: "Lost money? Get help now"
  },
  verify: {
    title: "Check a number or website",
    intro: "Enter a website link or who called you. We'll check if it's real.",
    inputLabel: "Phone number or website",
    orgLabel: "Who they say they are",
    checkBtn: "Check",
    officialTitle: "Official ways to reach them",
    nextLabel: "Next: check a message"
  },
  journey: {
    title: "What happens next in a scam",
    intro: "Scammers follow a script. See where a call is going.",
    nextMsgBtn: "Next message",
    resetBtn: "Start over",
    whatToDoNow: "What to do now",
    nextLabel: "Next: check a message"
  },
  timeline: {
    title: "My evidence",
    intro: "Keep every message, call and payment in order.",
    emptyTitle: "Nothing here yet",
    addBtn: "Add what happened",
    collectTitle: "What to keep",
    collectItems: [
      "Screenshots of chats.",
      "Caller phone numbers.",
      "Payment receipts."
    ],
    weNoticed: "We noticed",
    copyPoliceBtn: "Copy for police",
    nextLabel: "Next: report on cybercrime.gov.in"
  },
  recovery: {
    title: "Your to-do list",
    intro: "Do these in order. Start at the top.",
    topCallTitle: "Money gone? Call 1930 now",
    topCallSub: "Then tell your bank.",
    secondScamLink: "Someone offering to get your money back? Check it.",
    whatHappened: "What happened?",
    amountLabel: "Amount lost (optional, ₹)",
    refLabel: "Complaint number (optional)",
    doNowGroup: "Do now (first hour)",
    todayGroup: "Today",
    laterGroup: "Later",
    complaintReady: "Your complaint is ready",
    copyTextBtn: "Copy text",
    openPortalBtn: "Open cybercrime.gov.in",
    downloadBtn: "Download",
    previewSummary: "Preview",
    remindersTitle: "Save a reminder",
    nextLabel: "Next: keep your evidence"
  },
  second: {
    title: "Fake recovery agents",
    intro: "Scammers may call again, offering to get your money back.",
    rule: "No one can get your money back for a fee. Never pay.",
    inputLabel: "Paste their message",
    checkBtn: "Check",
    useContextLabel: "Use my case details (stays on your device)",
    stopPayText: "Don't pay. Block them. Keep the message.",
    whyTitle: "Why",
    nextLabel: "Next: your to-do list"
  },
  family: {
    title: "Ask someone you trust",
    intro: "Choose who to ask and what they can see.",
    step1: "1. Who will you ask?",
    nameLabel: "Name (for example: Meera)",
    addBtn: "Add",
    step2: "2. What can they see?",
    step3: "3. Send",
    whatsappBtn: "Send on WhatsApp",
    smsBtn: "Send as SMS",
    stopBtn: "Stop sharing",
    privacyNote: "Nothing leaves your device until you tap send in your own app.",
    nextLabel: "Back to your to-do list"
  },
  simulate: {
    title: "Practise spotting scams",
    intro: "Three short stories. Pick what you would do.",
    beforeTitle: "Before you start",
    beforePrompt: "How sure are you that you can spot a scam call?",
    scaleNote: "1 Not sure · 5 Very sure",
    afterTitle: "How sure are you now?",
    takeawaysTitle: "Three things to remember",
    nextLabel: "Check a real message"
  }
} as const;
