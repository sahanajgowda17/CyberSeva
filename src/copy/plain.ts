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

export function plainActionTitle(id: string, fallback: string): string {
  const map: Record<string, string> = {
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
  return map[id] || fallback;
}
