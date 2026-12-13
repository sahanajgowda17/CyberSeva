/* Verified Government of India Cybercrime Directories, Reporting Portals & Fraud Modus Operandi Datasets.
 * Sources:
 * - Ministry of Home Affairs / I4C National Cyber Crime Reporting Portal: https://cybercrime.gov.in/
 * - Department of Telecommunications Sanchar Saathi (Chakshu & CEIR): https://sancharsaathi.gov.in/
 * - Reserve Bank of India BE(A)WARE Booklet: https://rbidocs.rbi.org.in/rdocs/content/pdfs/BEAWARE07032022.pdf
 * - Reserve Bank of India CMS: https://cms.rbi.org.in/
 * - Press Information Bureau (I4C / 1930 CFCFRMS Releases): https://pib.gov.in/
 */
(function(global){
  "use strict";

  const GOV_PORTALS = {
    helpline1930: {
      id: "helpline1930",
      name: "National Cyber Crime Helpline — 1930",
      operator: "Indian Cyber Crime Coordination Centre (I4C), Ministry of Home Affairs",
      contact: "1930 (Toll-Free)",
      url: "https://cybercrime.gov.in/",
      purpose: "Immediate financial cyber fraud reporting via the Citizen Financial Cyber Fraud Reporting and Management System (CFCFRMS) to place a lien/freeze on siphoned funds.",
      whenToUse: "Call immediately (Golden Hour: ideally within 1–2 hours) whenever money has left your bank, card, UPI, or wallet.",
      requiredInfo: [
        "Victim bank name, account/card/UPI ID",
        "Transaction ID / UTR / reference number",
        "Exact amount debited and date/time",
        "Suspect UPI ID, account number, or mobile number if visible"
      ]
    },
    ncrp: {
      id: "ncrp",
      name: "National Cyber Crime Reporting Portal (NCRP)",
      operator: "Indian Cyber Crime Coordination Centre (I4C), Ministry of Home Affairs",
      contact: "Online portal",
      url: "https://cybercrime.gov.in/",
      tracks: {
        financial: "Report Cyber Crime -> Financial Fraud (UPI, bank, card, loan/job/investment fraud)",
        women_children: "Report Cyber Crime Related to Women/Children (sextortion, non-consensual images, stalking)",
        other: "Report Other Cyber Crime (hacking, impersonation, identity theft, fake profiles, APK malware)"
      },
      purpose: "Official central portal for registering cybercrime complaints and generating an acknowledgement number routed to your State/UT cyber police.",
      whenToUse: "Use for all cybercrimes after immediate bank/1930 action, or immediately for non-financial cybercrimes."
    },
    chakshu: {
      id: "chakshu",
      name: "Sanchar Saathi — Chakshu Portal",
      operator: "Department of Telecommunications (DoT), Government of India",
      contact: "Web portal",
      url: "https://sancharsaathi.gov.in/",
      purpose: "Report suspected fraud communications (calls, SMS, WhatsApp) attempting KYC scams, bank/government impersonation, digital arrest, or sextortion — even if no money was lost.",
      whenToUse: "Use whenever you receive a scam call/SMS/WhatsApp or after an incident to help DoT disconnect the telecom resources."
    },
    rbiCms: {
      id: "rbiCms",
      name: "RBI Complaint Management System (CMS)",
      operator: "Reserve Bank of India",
      contact: "Online escalation portal",
      url: "https://cms.rbi.org.in/",
      purpose: "Formal escalation to the RBI Ombudsman if your bank/NBFC/wallet provider fails to resolve an unauthorised electronic transaction dispute within 30 days or rejects a valid claim.",
      whenToUse: "First report to your bank in writing and obtain a complaint/ticket number; escalate here if unresolved or rejected."
    },
    certIn: {
      id: "certIn",
      name: "CERT-In (Indian Computer Emergency Response Team)",
      operator: "Ministry of Electronics and Information Technology (MeitY)",
      contact: "incident@cert-in.org.in",
      url: "https://www.cert-in.org.in/",
      purpose: "National nodal agency for cybersecurity incident response, malware/APK advisories, and technical vulnerability alerts.",
      whenToUse: "Useful for device/malware advisories or institutional security incidents."
    },
    emergency112: {
      id: "emergency112",
      name: "Emergency Response Support System — 112 & Local Police",
      operator: "State Police / Ministry of Home Affairs",
      contact: "112 (Emergency) / Local Police Station or Cyber Crime Police Station (CEN)",
      url: "https://cybercrime.gov.in/",
      purpose: "Immediate police assistance for active extortion, physical threats, coercion, or lodging a formal FIR with acknowledgement copy from NCRP.",
      whenToUse: "Use immediately if you face active blackmail, threats to safety, ongoing 'digital arrest' intimidation, or when police ask for physical verification of an NCRP complaint."
    }
  };

  // Expanded verified institutions directory (sample dataset grounded in official domains)
  const OFFICIAL_DIRECTORY = {
    sbi: {
      name: "State Bank of India (SBI)",
      domains: ["sbi.co.in", "onlinesbi.sbi", "bank.sbi"],
      kw: ["sbi", "onlinesbi", "yono"],
      officialHelpline: "1800 1234 / 1800 2100 (verify on your debit card or sbi.co.in)",
      channel: "Use the customer-care number printed on the back of your SBI card or inside the official YONO SBI app. Never call a number from an SMS, WhatsApp message, or search engine ad."
    },
    hdfc: {
      name: "HDFC Bank",
      domains: ["hdfcbank.com"],
      kw: ["hdfc"],
      officialHelpline: "Verify via hdfcbank.com or the back of your HDFC card",
      channel: "Use the number printed on your card or inside the official HDFC Bank MobileBanking app. Never use a number sent in a message or search ad."
    },
    icici: {
      name: "ICICI Bank",
      domains: ["icicibank.com"],
      kw: ["icici", "imobile"],
      officialHelpline: "Verify via icicibank.com or your ICICI card",
      channel: "Use the number printed on your card or the official iMobile Pay app. Never trust a number from a caller or SMS."
    },
    axis: {
      name: "Axis Bank",
      domains: ["axisbank.com"],
      kw: ["axis"],
      officialHelpline: "Verify via axisbank.com or your Axis Bank card",
      channel: "Use the official Axis Mobile app or the helpline on the back of your card."
    },
    canara: {
      name: "Canara Bank",
      domains: ["canarabank.com"],
      kw: ["canara"],
      officialHelpline: "Verify via canarabank.com or your Canara Bank card",
      channel: "Use the official Canara ai1 app or the toll-free number on canarabank.com."
    },
    pnb: {
      name: "Punjab National Bank (PNB)",
      domains: ["pnbindia.in"],
      kw: ["pnb", "punjab national"],
      officialHelpline: "Verify via pnbindia.in or your PNB card",
      channel: "Use the official PNB ONE app or the customer-care number on your debit card."
    },
    upi: {
      name: "NPCI / BHIM / UPI App Support",
      domains: ["npci.org.in", "bhimupi.org.in"],
      kw: ["npci", "bhim", "upi", "gpay", "phonepe", "paytm"],
      officialHelpline: "Raise a dispute directly inside your UPI app (Transaction -> Help/Dispute) or via npci.org.in",
      channel: "Money is NEVER received by entering a UPI PIN or scanning a QR code. Always verify transactions inside your own UPI app."
    },
    it: {
      name: "Income Tax Department",
      domains: ["incometax.gov.in", "incometaxindia.gov.in"],
      kw: ["incometax", "income-tax", "itr", "efiling"],
      officialHelpline: "Verify via incometax.gov.in",
      channel: "Type incometax.gov.in yourself and check your e-Filing account messages. The department does not ask for OTPs, UPI PINs, or instant fee transfers on calls."
    },
    police: {
      name: "Police / CBI / ED / Customs / NCB",
      domains: ["cbi.gov.in", "cybercrime.gov.in"],
      kw: ["cbi", "police", "customs", "ncb", "enforcement", "crime branch", "trai"],
      officialHelpline: "Dial 112 (Emergency) or 1930 (Cyber Financial Fraud)",
      channel: "No Indian law enforcement agency conducts 'digital arrest' or questioning via WhatsApp/Skype video calls, nor demands money into 'safe accounts' to close a case. Walk into your nearest police station or dial 112."
    },
    trai: {
      name: "TRAI / DoT (Telecom Authority)",
      domains: ["trai.gov.in", "dot.gov.in", "sancharsaathi.gov.in"],
      kw: ["trai", "telecom", "sim block", "dot"],
      officialHelpline: "Verify via sancharsaathi.gov.in or trai.gov.in",
      channel: "TRAI/DoT never calls individuals threatening to disconnect mobile numbers within 2 hours unless money is paid or a police call is connected."
    },
    epfo: {
      name: "EPFO (Provident Fund)",
      domains: ["epfindia.gov.in"],
      kw: ["epfo", "pf ", "uan"],
      officialHelpline: "Verify via epfindia.gov.in",
      channel: "Never share UAN passwords, Aadhaar OTPs, or pay fees to agents for PF withdrawal."
    },
    amazon: {
      name: "Amazon India",
      domains: ["amazon.in"],
      kw: ["amazon"],
      officialHelpline: "In-app Customer Service at amazon.in",
      channel: "Open the Amazon app directly and go to Your Orders -> Customer Service. Never scan a QR code for a refund."
    },
    courier: {
      name: "India Post / FedEx / DHL",
      domains: ["indiapost.gov.in", "fedex.com", "dhl.com"],
      kw: ["indiapost", "fedex", "dhl", "bluedart", "parcel", "courier"],
      officialHelpline: "Track directly using your consignment number on the official website",
      channel: "Couriers never ask for customs clearance via personal UPI IDs or transfer you to 'police' on a phone call."
    },
    cyber: {
      name: "National Cyber Crime Portal / I4C",
      domains: ["cybercrime.gov.in"],
      kw: ["cybercrime", "recovery cell", "i4c", "cyber cell"],
      officialHelpline: "1930 / cybercrime.gov.in",
      channel: "Genuine cybercrime officials NEVER contact victims on WhatsApp offering to recover lost funds for an advance fee, GST, or processing charge."
    }
  };

  // Modus Operandi dataset grounded in RBI BE(A)WARE Booklet (Mar 2022) & MHA/I4C Advisories
  const SCAM_TYPOLOGIES = {
    bank_kyc_vishing: {
      id: "bank_kyc_vishing",
      label: "Bank Impersonation / KYC Expiry Vishing",
      ncrpCategory: "Financial Fraud — Internet Banking / UPI / Card Fraud",
      source: "RBI BE(A)WARE Booklet (Part A: Vishing & KYC Fraud) & MHA/I4C Advisories",
      sourceUrl: "https://rbidocs.rbi.org.in/rdocs/content/pdfs/BEAWARE07032022.pdf",
      summary: "Fraudsters pose as bank security or KYC staff via SMS/calls, warning that your account will be blocked unless you share an OTP, open a look-alike KYC link, or install a remote-access app.",
      manipulation: "Uses false authority (bank branding) combined with artificial time pressure ('blocked in 10 minutes') so you act before verifying.",
      typicalNextMove: "After getting an OTP or remote-access link, they may attempt rapid UPI/netbanking debits, SIM-linked wallet logins, or ask for your UPI PIN to 'cancel' a fake debit.",
      avoidDoing: [
        "Do not share any OTP, CVV, password, or UPI PIN.",
        "Do not click KYC update links sent via SMS or WhatsApp.",
        "Do not stay on the call while checking your bank app."
      ]
    },
    apk_remote_access: {
      id: "apk_remote_access",
      label: "Malicious APK / Remote Screen-Share Takeover",
      ncrpCategory: "Financial Fraud & Unauthorised System Access",
      source: "RBI BE(A)WARE Booklet (Remote Access Frauds) & MHA/I4C APK Advisories",
      sourceUrl: "https://rbidocs.rbi.org.in/rdocs/content/pdfs/BEAWARE07032022.pdf",
      summary: "Scammers trick victims into installing an .apk file (often disguised as a bank update, traffic challan, PM Kisan/govt scheme, or courier app) or a screen-sharing tool (AnyDesk, QuickSupport, TeamViewer, RustDesk).",
      manipulation: "Once screen sharing or APK permissions (SMS read / Accessibility) are granted, attackers can view OTPs directly on your screen or trigger transactions silently.",
      typicalNextMove: "Attackers read incoming banking OTPs in the background or guide you to open your banking/UPI app while watching your PIN entry.",
      avoidDoing: [
        "Do not open banking or UPI apps on the affected phone while internet is on.",
        "Do not install APK files sent over WhatsApp/Telegram/SMS.",
        "Do not enter passwords on the compromised device until cleaned."
      ]
    },
    digital_arrest: {
      id: "digital_arrest",
      label: "Digital Arrest / Law Enforcement Impersonation",
      ncrpCategory: "Cyber Extortion / Impersonation Financial Fraud",
      source: "MHA / I4C & PIB Public Advisories on 'Digital Arrest'",
      sourceUrl: "https://cybercrime.gov.in/",
      summary: "Callers posing as CBI, Police, Customs, NCB, ED, or TRAI claim a parcel, SIM, or bank account in your name is linked to crimes and keep you isolated on video call under fake 'digital arrest', demanding money for 'verification' or 'clearance'.",
      manipulation: "Combines intense fear of arrest/reputation damage, fake forged warrants/FIRs on screen, and strict secrecy ('do not disconnect or tell family') to prevent reality checks.",
      typicalNextMove: "They escalate pressure to transfer savings into 'RBI/court safe custody accounts' or share Aadhaar/bank balances, and may return later demanding more clearance fees.",
      avoidDoing: [
        "Do NOT stay on the video call — hang up immediately.",
        "Do NOT transfer any money to 'clear your name' or into 'safe accounts'.",
        "Remember: Indian law enforcement NEVER conducts arrests or interrogations via WhatsApp/Skype video calls."
      ]
    },
    upi_qr_refund: {
      id: "upi_qr_refund",
      label: "UPI Collect / QR Code / Fake Refund Scam",
      ncrpCategory: "Financial Fraud — UPI Fraud",
      source: "RBI BE(A)WARE Booklet (QR Code & UPI Collect Scams)",
      sourceUrl: "https://rbidocs.rbi.org.in/rdocs/content/pdfs/BEAWARE07032022.pdf",
      summary: "Scammers send a QR code or UPI collect request claiming you must scan it or enter your UPI PIN to receive a refund, cashback, or buyer payment.",
      manipulation: "Exploits confusion between receiving and paying money: scanning a QR or entering a UPI PIN ONLY authorises money going OUT of your account.",
      typicalNextMove: "If the first debit succeeds, scammers often claim 'server error, try again' to trigger multiple debits.",
      avoidDoing: [
        "Never enter your UPI PIN to receive money.",
        "Never scan a QR code sent by a buyer or 'support agent'.",
        "Never click 'Pay/Approve' on an unexpected UPI collect request."
      ]
    },
    job_task_fraud: {
      id: "job_task_fraud",
      label: "Online Part-Time / Task-Based Job Fraud",
      ncrpCategory: "Financial Fraud — Online Job / Task Fraud",
      source: "MHA / I4C Cyber Dost & NCRP Advisories",
      sourceUrl: "https://cybercrime.gov.in/",
      summary: "Messages offer easy daily income for liking videos, rating hotels, or completing Telegram tasks. After 1–2 tiny payouts to build trust, scammers demand escalating 'deposits' or 'task unlock fees'.",
      manipulation: "Uses small initial payouts (reciprocity & trust building) followed by sunk-cost pressure ('pay ₹15,000 to unlock your frozen ₹40,000 earnings').",
      typicalNextMove: "Even if you pay the requested deposit, fake 'tax', 'credit score', or 'withdrawal fee' demands follow so you keep paying.",
      avoidDoing: [
        "Do not pay any 'registration', 'VIP task', or 'withdrawal tax' fee.",
        "Do not send more money trying to recover trapped task earnings.",
        "Do not install Telegram-distributed investment/task APKs."
      ]
    },
    investment_trading: {
      id: "investment_trading",
      label: "Fake Trading / High-Return Investment Group",
      ncrpCategory: "Financial Fraud — Fake Investment / Trading App",
      source: "I4C / SEBI & RBI Financial Fraud Advisories",
      sourceUrl: "https://cybercrime.gov.in/",
      summary: "Victims are added to WhatsApp/Telegram stock or crypto groups showing fake profit dashboards and asked to deposit funds into mule bank accounts via unofficial trading apps.",
      manipulation: "Social proof from fake group members and fabricated dashboard profits persuade victims to invest larger sums, then block withdrawals behind 'commission/tax' demands.",
      typicalNextMove: "When you try to withdraw, they demand 15–30% 'capital gains tax' or 'SEBI clearance fee' upfront.",
      avoidDoing: [
        "Do not transfer money to personal or unrelated third-party accounts for trading.",
        "Do not pay withdrawal taxes upfront to release fake profits."
      ]
    },
    sextortion_blackmail: {
      id: "sextortion_blackmail",
      label: "Cyber Blackmail / Sextortion / Morphed Media Threat",
      ncrpCategory: "Cyber Crime Related to Women/Children or Cyber Blackmail/Extortion",
      source: "MHA / I4C Cyber Crime Portal Categories",
      sourceUrl: "https://cybercrime.gov.in/",
      summary: "Perpetrators threaten to leak private, recorded, or morphed images/videos to family or social contacts unless money is paid.",
      manipulation: "Exploits shame, panic, and fear of social stigma to coerce repeated payments.",
      typicalNextMove: "Paying rarely stops demands; scammers typically return demanding larger amounts or impersonate 'cyber police' asking for deletion fees.",
      avoidDoing: [
        "Do NOT pay — payment does not guarantee deletion and usually triggers more demands.",
        "Do NOT delete chats or threatening messages before taking screenshots.",
        "Lock social media privacy settings immediately and report."
      ]
    },
    recovery_second_scam: {
      id: "recovery_second_scam",
      label: "Second-Scam / Fake Cyber Recovery Agent",
      ncrpCategory: "Repeat Financial Fraud / Recovery Scam",
      source: "CyberSeva Second-Scam Protection Pattern Library & I4C Warnings",
      sourceUrl: "https://cybercrime.gov.in/",
      summary: "Someone contacts a fraud victim claiming to be from a 'Cyber Recovery Cell', 'RBI Refund Desk', or 'legal team' promising guaranteed recovery for an upfront fee or OTP.",
      manipulation: "Targets distressed victims looking for urgent relief after an initial loss.",
      typicalNextMove: "Extracts an additional advance fee, GST charge, or fresh OTP/PIN.",
      avoidDoing: [
        "Never pay an upfront fee, stamp duty, or GST to recover stolen funds.",
        "Only track official complaints via cybercrime.gov.in or your bank's official channels."
      ]
    },
    suspicious_contact_only: {
      id: "suspicious_contact_only",
      label: "Suspicious Contact / Phishing Attempt (Preventive Check)",
      ncrpCategory: "Preventive Report — Suspected Fraud Communication (Chakshu)",
      source: "DoT Sanchar Saathi Chakshu Portal",
      sourceUrl: "https://sancharsaathi.gov.in/",
      summary: "You received a suspicious message, call, or link without yet losing money or sharing sensitive credentials.",
      manipulation: "Attempts to create curiosity, fear, or urgency to make you click a link or reply.",
      typicalNextMove: "Follow-up calls or reminders may attempt to push you into sharing an OTP or downloading an app.",
      avoidDoing: [
        "Do not click the link, call back the number, or reply.",
        "Do not share personal details even to 'verify' your identity."
      ]
    }
  };

  // Known high-risk phishing/scam indicators for local pre-screening (illustrative + real patterns)
  const SUSPICIOUS_DOMAIN_PATTERNS = [
    /kyc/i, /update[-_]?sbi/i, /sbi[-_]?/i, /hdfc[-_]?/i, /icici[-_]?/i,
    /rbi[-_]?refund/i, /cyber[-_]?recovery/i, /challan/i, /pm[-_]?kisan/i,
    /free[-_]?gift/i, /reward[-_]?claim/i, /\.apk(\?|$)/i, /bit\.ly|tinyurl\.com|cutt\.ly/i,
    /\.(xyz|top|click|cfd|sbs|buzz|icu|tk|ml|ga)(\/|$)/i
  ];

  // Official public context figures (strictly from PIB/MHA releases)
  const NATIONAL_CONTEXT = {
    sourceName: "Press Information Bureau (PIB) / Ministry of Home Affairs (I4C)",
    sourceUrl: "https://pib.gov.in/",
    notes: [
      "MHA's Citizen Financial Cyber Fraud Reporting and Management System (CFCFRMS) via helpline 1930 coordinates directly with banks and payment intermediaries to place liens on suspected mule accounts.",
      "PIB releases from MHA report over ₹8,189 Crore saved across 23.61+ lakh complaints by end of 2025 (scaling past ₹11,158 Crore in 2026 updates), highlighting why immediate 1930 reporting within the Golden Hour is critical."
    ]
  };

  global.CYBERSEVA_DATA = {
    GOV_PORTALS,
    OFFICIAL_DIRECTORY,
    SCAM_TYPOLOGIES,
    SUSPICIOUS_DOMAIN_PATTERNS,
    NATIONAL_CONTEXT
  };
})(window);
