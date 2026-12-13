import { EN_COPY } from "./en";
import { HI_COPY } from "./hi";
import { KN_COPY } from "./kn";

export type LangCode = "en" | "hi" | "kn";

export const COPY_BY_LANG = {
  en: EN_COPY,
  hi: HI_COPY,
  kn: KN_COPY
} as const;

function mergeWithFallback<T extends Record<string, unknown>>(base: T, override: Partial<T>): T {
  const out: Record<string, unknown> = { ...base };
  for (const key of Object.keys(base)) {
    const bVal = base[key];
    const oVal = override?.[key];
    if (oVal === undefined || oVal === null || oVal === "") continue;
    if (typeof bVal === "object" && !Array.isArray(bVal) && typeof oVal === "object" && !Array.isArray(oVal)) {
      out[key] = mergeWithFallback(bVal as Record<string, unknown>, oVal as Record<string, unknown>);
    } else {
      out[key] = oVal;
    }
  }
  return out as T;
}

export function getCopy(lang: LangCode = "en") {
  if (lang === "hi") return mergeWithFallback(EN_COPY, HI_COPY);
  if (lang === "kn") return mergeWithFallback(EN_COPY, KN_COPY);
  return EN_COPY;
}

export function formatCopy(template: string, vars: Record<string, string | number> = {}): string {
  return String(template || "").replace(/\{(\w+)\}/g, (_, k) =>
    vars[k] !== undefined ? String(vars[k]) : `{${k}}`
  );
}

export const NAV_LABELS: Record<LangCode, Record<string, string>> = {
  en: {
    overview: "Home",
    companion: "Get help now",
    recovery: "Report to 1930 and my to-do list",
    timeline: "My evidence",
    second: "Fake recovery agents",
    analyze: "Check a message",
    verify: "Check a number or website",
    journey: "What happens next in a scam",
    family: "Ask family for help",
    simulate: "Practise spotting scams"
  },
  hi: {
    overview: "होम",
    companion: "अभी मदद लें",
    recovery: "1930 पर रिपोर्ट और टू-डू सूची",
    timeline: "मेरे सबूत",
    second: "नकली रिकवरी एजेंट",
    analyze: "संदेश जांचें",
    verify: "नंबर या वेबसाइट जांचें",
    journey: "स्कैम में आगे क्या होता है",
    family: "परिवार से मदद मांगें",
    simulate: "स्कैम पहचानने का अभ्यास"
  },
  kn: {
    overview: "ಮುಖಪುಟ",
    companion: "ಈಗಲೇ ಸಹಾಯ ಪಡೆಯಿರಿ",
    recovery: "1930 ವರದಿ ಮತ್ತು ಮಾಡಬೇಕಾದ ಪಟ್ಟಿ",
    timeline: "ನನ್ನ ಸಾಕ್ಷ್ಯಗಳು",
    second: "ನಕಲಿ ರಿಕವರಿ ಏಜೆಂಟ್‌ಗಳು",
    analyze: "ಸಂದೇಶವನ್ನು ಪರಿಶೀಲಿಸಿ",
    verify: "ಸಂಖ್ಯೆ ಅಥವಾ ವೆಬ್‌ಸೈಟ್ ಪರಿಶೀಲಿಸಿ",
    journey: "ವಂಚನೆಯಲ್ಲಿ ಮುಂದೆ ಏನಾಗುತ್ತದೆ",
    family: "ಕುಟುಂಬದ ಸಹಾಯ ಕೇಳಿ",
    simulate: "ವಂಚನೆ ಗುರುತಿಸುವ ಅಭ್ಯಾಸ"
  }
};

export const SHELL_COPY: Record<LangCode, {
  textAndColours: string;
  saveCase: string;
  updateCase: string;
  copyId: string;
  deleteSaved: string;
  resumePlaceholder: string;
  resumeBtn: string;
  savedAs: string;
  savedOffline: string;
  deletedMsg: string;
  resumedMsg: string;
  caseNotFound: string;
}> = {
  en: {
    textAndColours: "Text & colours",
    saveCase: "Save case",
    updateCase: "Update {id}",
    copyId: "Copy ID ({id})",
    deleteSaved: "Delete saved case",
    resumePlaceholder: "Case ID (e.g. CS-XXXX)",
    resumeBtn: "Resume",
    savedAs: "Saved as {id}",
    savedOffline: "Saved locally (server offline)",
    deletedMsg: "Saved case deleted from server",
    resumedMsg: "Resumed {id}",
    caseNotFound: "Case not found"
  },
  hi: {
    textAndColours: "टेक्स्ट और रंग",
    saveCase: "केस सहेजें",
    updateCase: "{id} अपडेट करें",
    copyId: "ID कॉपी करें ({id})",
    deleteSaved: "सहेजा गया केस हटाएं",
    resumePlaceholder: "केस ID (जैसे CS-XXXX)",
    resumeBtn: "खोलें",
    savedAs: "{id} के रूप में सहेजा गया",
    savedOffline: "स्थानीय रूप से सहेजा गया (सर्वर ऑफ़लाइन)",
    deletedMsg: "सहेजा गया केस सर्वर से हटा दिया गया",
    resumedMsg: "{id} फिर से खोला गया",
    caseNotFound: "केस नहीं मिला"
  },
  kn: {
    textAndColours: "ಪಠ್ಯ ಮತ್ತು ಬಣ್ಣಗಳು",
    saveCase: "ಪ್ರಕರಣ ಉಳಿಸಿ",
    updateCase: "{id} ನವೀಕರಿಸಿ",
    copyId: "ID ಕಾಪಿ ಮಾಡಿ ({id})",
    deleteSaved: "ಉಳಿಸಿದ ಪ್ರಕರಣ ಅಳಿಸಿ",
    resumePlaceholder: "ಪ್ರಕರಣ ID (ಉದಾ. CS-XXXX)",
    resumeBtn: "ತೆರೆಯಿರಿ",
    savedAs: "{id} ಎಂದು ಉಳಿಸಲಾಗಿದೆ",
    savedOffline: "ಸ್ಥಳೀಯವಾಗಿ ಉಳಿಸಲಾಗಿದೆ (ಸರ್ವರ್ ಆಫ್‌ಲೈನ್)",
    deletedMsg: "ಉಳಿಸಿದ ಪ್ರಕರಣವನ್ನು ಸರ್ವರ್‌ನಿಂದ ಅಳಿಸಲಾಗಿದೆ",
    resumedMsg: "{id} ಮತ್ತೆ ತೆರೆಯಲಾಗಿದೆ",
    caseNotFound: "ಪ್ರಕರಣ ಕಂಡುಬಂದಿಲ್ಲ"
  }
};

export const OVERVIEW_COPY: Record<LangCode, {
  title: string;
  intro: string;
  call1930: string;
  fileOnline: string;
  scammedCardTitle: string;
  scammedCardSub: string;
  scammedCardBtn: string;
  safeCardTitle: string;
  safeCardSub: string;
  safeCardBtn: string;
  staySafeTitle: string;
  staySafeSub: string;
  staySafeBtn: string;
  moreTools: string;
}> = {
  en: {
    title: "Got a suspicious call or lost money?",
    intro: "Take one calm step at a time. No login needed. Everything stays on your device.",
    call1930: "Call 1930",
    fileOnline: "File a complaint online",
    scammedCardTitle: "I think I was scammed",
    scammedCardSub: "Tell us what happened and get your immediate 1930 & bank steps.",
    scammedCardBtn: "Get help now",
    safeCardTitle: "Is this message or call safe?",
    safeCardSub: "Paste a suspicious SMS, WhatsApp, or check a caller/website.",
    safeCardBtn: "Check a message",
    staySafeTitle: "Help me stay safe",
    staySafeSub: "Ask a family member for help or practise spotting scam calls.",
    staySafeBtn: "Ask family for help",
    moreTools: "More tools"
  },
  hi: {
    title: "क्या आपको कोई संदिग्ध कॉल आया या पैसे कट गए?",
    intro: "एक-एक शांत कदम उठाएं। लॉग-इन की जरूरत नहीं है। सब कुछ आपके डिवाइस पर ही रहता है।",
    call1930: "1930 पर कॉल करें",
    fileOnline: "ऑनलाइन शिकायत दर्ज करें",
    scammedCardTitle: "मुझे लगता है मेरे साथ स्कैम हुआ है",
    scammedCardSub: "बताएं क्या हुआ और तुरंत 1930 व बैंक के कदम पाएं।",
    scammedCardBtn: "अभी मदद लें",
    safeCardTitle: "क्या यह संदेश या कॉल सुरक्षित है?",
    safeCardSub: "संदिग्ध SMS या WhatsApp पेस्ट करें, या नंबर/वेबसाइट जांचें।",
    safeCardBtn: "संदेश जांचें",
    staySafeTitle: "सुरक्षित रहने में मदद करें",
    staySafeSub: "परिवार के किसी सदस्य से मदद लें या स्कैम कॉल पहचानने का अभ्यास करें।",
    staySafeBtn: "परिवार से मदद मांगें",
    moreTools: "अन्य टूल"
  },
  kn: {
    title: "ಅನುಮಾನಾಸ್ಪದ ಕರೆ ಬಂದಿದೆಯೇ ಅಥವಾ ಹಣ ಕಳೆದುಕೊಂಡಿದ್ದೀರಾ?",
    intro: "ಶಾಂತವಾಗಿ ಒಂದೊಂದೇ ಹೆಜ್ಜೆ ಇಡಿ. ಲಾಗಿನ್ ಅಗತ್ಯವಿಲ್ಲ. ಎಲ್ಲವೂ ನಿಮ್ಮ ಸಾಧನದಲ್ಲೇ ಇರುತ್ತದೆ.",
    call1930: "1930 ಗೆ ಕರೆ ಮಾಡಿ",
    fileOnline: "ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ದೂರು ದಾಖಲಿಸಿ",
    scammedCardTitle: "ನನಗೆ ವಂಚನೆಯಾಗಿದೆ ಎಂದು ಭಾವಿಸುತ್ತೇನೆ",
    scammedCardSub: "ಏನಾಯಿತು ಎಂದು ತಿಳಿಸಿ ಮತ್ತು ತಕ್ಷಣದ 1930 ಹಾಗೂ ಬ್ಯಾಂಕ್ ಕ್ರಮಗಳನ್ನು ಪಡೆಯಿರಿ.",
    scammedCardBtn: "ಈಗಲೇ ಸಹಾಯ ಪಡೆಯಿರಿ",
    safeCardTitle: "ಈ ಸಂದೇಶ ಅಥವಾ ಕರೆ ಸುರಕ್ಷಿತವೇ?",
    safeCardSub: "ಅನುಮಾನಾಸ್ಪದ SMS, WhatsApp ಪೇಸ್ಟ್ ಮಾಡಿ ಅಥವಾ ಸಂಖ್ಯೆ/ವೆಬ್‌ಸೈಟ್ ಪರಿಶೀಲಿಸಿ.",
    safeCardBtn: "ಸಂದೇಶವನ್ನು ಪರಿಶೀಲಿಸಿ",
    staySafeTitle: "ಸುರಕ್ಷಿತವಾಗಿರಲು ಸಹಾಯ ಮಾಡಿ",
    staySafeSub: "ಕುಟುಂಬದವರ ಸಹಾಯ ಕೇಳಿ ಅಥವಾ ವಂಚನೆ ಕರೆಗಳನ್ನು ಗುರುತಿಸಲು ಅಭ್ಯಾಸ ಮಾಡಿ.",
    staySafeBtn: "ಕುಟುಂಬದ ಸಹಾಯ ಕೇಳಿ",
    moreTools: "ಇನ್ನಷ್ಟು ಸಾಧನಗಳು"
  }
};

export const VERDICT_COPY: Record<LangCode, Record<"scam" | "careful" | "clear", { label: string; defaultSub?: string }>> = {
  en: {
    scam: { label: "Looks like a scam" },
    careful: { label: "Be careful" },
    clear: { label: "No clear warning signs", defaultSub: "Not sure? Don't act. Call your bank." }
  },
  hi: {
    scam: { label: "यह स्कैम जैसा लगता है" },
    careful: { label: "सावधान रहें" },
    clear: { label: "कोई स्पष्ट चेतावनी संकेत नहीं", defaultSub: "पक्का नहीं है? कोई कदम न उठाएं। अपने बैंक को कॉल करें।" }
  },
  kn: {
    scam: { label: "ಇದು ವಂಚನೆಯಂತೆ ಕಾಣುತ್ತಿದೆ" },
    careful: { label: "ಎಚ್ಚರಿಕೆಯಿಂದಿರಿ" },
    clear: { label: "ಯಾವುದೇ ಸ್ಪಷ್ಟ ಎಚ್ಚರಿಕೆ ಚಿಹ್ನೆಗಳಿಲ್ಲ", defaultSub: "ಖಚಿತವಿಲ್ಲವೇ? ಏನೂ ಮಾಡಬೇಡಿ. ನಿಮ್ಮ ಬ್ಯಾಂಕ್‌ಗೆ ಕರೆ ಮಾಡಿ." }
  }
};

export const RECOVERY_EXTRA: Record<LangCode, { englishDraftNote: string }> = {
  en: {
    englishDraftNote: "Official Indian cybercrime portals (cybercrime.gov.in) and police stations process formal complaints in English."
  },
  hi: {
    englishDraftNote: "नोट: भारतीय साइबर क्राइम पोर्टल (cybercrime.gov.in) और पुलिस स्टेशन औपचारिक शिकायतें अंग्रेज़ी में स्वीकार करते हैं, इसलिए नीचे दिया गया ड्राफ्ट अंग्रेज़ी में रखा गया है।"
  },
  kn: {
    englishDraftNote: "ಗಮನಿಸಿ: ಭಾರತೀಯ ಸೈಬರ್ ಕ್ರೈಮ್ ಪೋರ್ಟಲ್ (cybercrime.gov.in) ಮತ್ತು ಪೊಲೀಸ್ ಠಾಣೆಗಳು ಅಧಿಕೃತ ದೂರುಗಳನ್ನು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಸ್ವೀಕರಿಸುವುದರಿಂದ, ಕೆಳಗಿನ ದೂರು ಕರಡು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿದೆ."
  }
};

export const COMPANION_SCENARIO_LABELS: Record<LangCode, readonly string[]> = {
  en: [
    "Fake bank call",
    "Fake police video call",
    "Refund or QR code trick",
    "Job or task scam"
  ],
  hi: [
    "नकली बैंक कॉल",
    "नकली पुलिस वीडियो कॉल",
    "रिफंड या QR कोड चाल",
    "नौकरी या टास्क स्कैम"
  ],
  kn: [
    "ನಕಲಿ ಬ್ಯಾಂಕ್ ಕರೆ",
    "ನಕಲಿ ಪೊಲೀಸ್ ವಿಡಿಯೋ ಕರೆ",
    "ರಿಫಂಡ್ ಅಥವಾ QR ಕೋಡ್ ವಂಚನೆ",
    "ಉದ್ಯೋಗ ಅಥವಾ ಟಾಸ್ಕ್ ವಂಚನೆ"
  ]
};
