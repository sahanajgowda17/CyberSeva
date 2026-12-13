export type PlainVerdictKey = "scam" | "careful" | "clear";

export function riskToVerdict(level?: string): PlainVerdictKey {
  if (level === "critical" || level === "high") return "scam";
  if (level === "medium") return "careful";
  return "clear";
}

export const PLAIN_TACTICS: Record<string, string> = {
  impersonation: "Pretends to be a bank, police, or government office.",
  urgency: "Rushes you so you don't have time to check.",
  fear: "Scares you with arrest, power cut, or account block.",
  lure: "Promises easy money, a job, or a refund.",
  secrecy: "Tells you to stay on the call and tell no one."
};

export const PLAIN_ACTIONS: Record<string, string> = {
  otp: "Don't share the OTP.",
  upipin: "Don't enter your UPI PIN.",
  apk: "Don't install any app from a link.",
  screen: "Don't share your phone screen.",
  qr: "Don't scan a QR code to get money.",
  transfer: "Don't send any money.",
  link: "Don't open the link.",
  docs: "Don't send ID photos.",
  call: "Hang up and call the real number yourself."
};

export const PLAIN_CATEGORIES: Record<string, string> = {
  bank_kyc: "fake bank ID update scam",
  digital_arrest: "fake police or agency video-call scam",
  upi_refund: "fake refund or QR code scam",
  task_job: "fake job or task scam",
  utility_bill: "fake electricity or bill cut-off scam",
  parcel_customs: "fake parcel or customs scam",
  investment: "fake investment scam",
  second_scam: "fake recovery agent scam",
  unknown: "suspicious scam"
};

export const PLAIN_SHARED_ITEMS: Record<string, string> = {
  otp: "OTP",
  upiPin: "UPI PIN",
  apk: "app from a link",
  screenShare: "phone screen",
  docs: "ID documents",
  coerced: "under threat"
};

export function plainActionTitle(id: string, fallback: string, lang: "en" | "hi" | "kn" = "en"): string {
  const mapEn: Record<string, string> = {
    call_1930: "Call 1930 right now",
    freeze_bank: "Tell your bank to freeze your account",
    file_ncrp: "Report on cybercrime.gov.in",
    remove_apk: "Turn off internet and remove unknown apps",
    secure_creds: "Change your bank and UPI PINs",
    preserve_evidence: "Save screenshots and payment receipts",
    check_second_scam: "Ignore anyone offering refunds for a fee",
    block_sim: "Report the scammer's number on Sanchar Saathi",
    banking_ombudsman: "Contact the RBI Ombudsman if the bank delays"
  };
  const mapHi: Record<string, string> = {
    call_1930: "अभी 1930 पर कॉल करें",
    freeze_bank: "अपने बैंक से खाता फ्रीज़ करने को कहें",
    file_ncrp: "cybercrime.gov.in पर रिपोर्ट करें",
    remove_apk: "इंटरनेट बंद करें और अनजान ऐप हटाएं",
    secure_creds: "अपने बैंक पासवर्ड और UPI PIN बदलें",
    preserve_evidence: "स्क्रीनशॉट और भुगतान की रसीदें सहेजें",
    check_second_scam: "फीस लेकर रिफंड दिलाने वालों को अनदेखा करें",
    block_sim: "Sanchar Saathi पर स्कैमर का नंबर रिपोर्ट करें",
    banking_ombudsman: "बैंक देरी करे तो RBI लोकपाल से संपर्क करें"
  };
  const mapKn: Record<string, string> = {
    call_1930: "ಈಗಲೇ 1930 ಗೆ ಕರೆ ಮಾಡಿ",
    freeze_bank: "ನಿಮ್ಮ ಖಾತೆಯನ್ನು ಫ್ರೀಜ್ ಮಾಡಲು ಬ್ಯಾಂಕ್‌ಗೆ ತಿಳಿಸಿ",
    file_ncrp: "cybercrime.gov.in ನಲ್ಲಿ ವರದಿ ಮಾಡಿ",
    remove_apk: "ಇಂಟರ್ನೆಟ್ ಆಫ್ ಮಾಡಿ ಮತ್ತು ಅಪರಿಚಿತ ಆ್ಯಪ್‌ಗಳನ್ನು ತೆಗೆದುಹಾಕಿ",
    secure_creds: "ನಿಮ್ಮ ಬ್ಯಾಂಕ್ ಪಾಸ್‌ವರ್ಡ್ ಮತ್ತು UPI PIN ಬದಲಾಯಿಸಿ",
    preserve_evidence: "ಸ್ಕ್ರೀನ್‌ಶಾಟ್‌ಗಳು ಮತ್ತು ಪಾವತಿ ರಸೀದಿಗಳನ್ನು ಉಳಿಸಿ",
    check_second_scam: "ಶುಲ್ಕ ಪಡೆದು ಮರುಪಾವತಿ ನೀಡುವುದಾಗಿ ಹೇಳುವವರನ್ನು ನಿರ್ಲಕ್ಷಿಸಿ",
    block_sim: "Sanchar Saathi ನಲ್ಲಿ ವಂಚಕರ ಸಂಖ್ಯೆಯನ್ನು ವರದಿ ಮಾಡಿ",
    banking_ombudsman: "ಬ್ಯಾಂಕ್ ವಿಳಂಬ ಮಾಡಿದರೆ RBI ಓಂಬುಡ್ಸ್‌ಮನ್ ಅನ್ನು ಸಂಪರ್ಕಿಸಿ"
  };
  const maps = { en: mapEn, hi: mapHi, kn: mapKn };
  return maps[lang]?.[id] || mapEn[id] || fallback;
}
