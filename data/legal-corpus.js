/* Verified Indian Cyber Law & Financial Liability Knowledge Base.
 * Sources:
 * - Information Technology Act, 2000 (India Code: https://www.indiacode.nic.in/)
 * - Bharatiya Nyaya Sanhita (BNS), 2023 (effective July 1, 2024; India Code: https://www.indiacode.nic.in/)
 * - RBI Circular RBI/2017-18/15 (DBR.No.Leg.BC.78/09.07.005/2017-18, July 6, 2017): https://www.rbi.org.in/
 *
 * LEGAL SAFETY NOTICE:
 * Entries below are informational references to potentially relevant Indian statutory provisions.
 * They do NOT constitute legal advice, a determination of guilt, or a definitive legal classification.
 * Final applicability is determined by police, investigating agencies, competent authorities, and qualified legal professionals.
 */
(function(global){
  "use strict";

  const LEGAL_SAFETY_DISCLAIMER =
    "Legal guidance notice: These provisions are shown only as potentially relevant Indian legal references based on the facts you shared. They do not establish guilt or guarantee that a specific section applies. Final legal classification is made by police, competent authorities, and qualified legal professionals.";

  const PROVISIONS = [
    {
      id: "it_66c",
      act: "Information Technology Act, 2000",
      section: "Section 66C",
      title: "Punishment for identity theft",
      nature: "Criminal offence (Chapter XI)",
      punishmentSummary: "Imprisonment up to 3 years and fine up to ₹1 lakh (per statutory text).",
      simpleExplanation: "Covers dishonestly or fraudulently using another person's password, PIN, electronic signature, or unique identification feature (such as banking credentials or OTP-protected access).",
      relevanceRule: f => f.sharedItems.otp || f.sharedItems.upiPin || f.sharedItems.password || f.sharedItems.cardDetails || f.sharedItems.docs,
      whyRelevant: "Relevant when someone obtains or misuses your OTP, UPI PIN, banking password, card details, or identity credentials.",
      factBuilder: f => {
        const out = [];
        if (f.sharedItems.otp) out.push("You reported sharing an OTP.");
        if (f.sharedItems.upiPin) out.push("You reported entering or exposing a UPI PIN.");
        if (f.sharedItems.password) out.push("You reported sharing account/banking passwords.");
        if (f.sharedItems.cardDetails) out.push("You reported sharing card details.");
        if (f.sharedItems.docs) out.push("You reported sharing Aadhaar/PAN/identity documents.");
        return out;
      },
      missingChecklist: f => {
        const m = [];
        if (!f.txRef && f.amountLost > 0) m.push("Bank/UPI transaction reference showing unauthorised use");
        if (!f.suspectPhones.length && !f.suspectUpiIds.length) m.push("Caller phone number, account, or handle used");
        m.push("Screenshots of messages or logs showing credential request");
        return m;
      },
      sourceLabel: "India Code — Information Technology Act, 2000 (Sec. 66C)",
      sourceUrl: "https://www.indiacode.nic.in/"
    },
    {
      id: "it_66d",
      act: "Information Technology Act, 2000",
      section: "Section 66D",
      title: "Punishment for cheating by personation by using computer resource",
      nature: "Criminal offence (Chapter XI)",
      punishmentSummary: "Imprisonment up to 3 years and fine up to ₹1 lakh (per statutory text).",
      simpleExplanation: "Covers cheating someone by pretending to be another person or official (impersonation) using a phone call, SMS, WhatsApp, email, website, or computer resource.",
      relevanceRule: f => Boolean(f.impersonatedOrg) || ["bank_kyc_vishing", "digital_arrest", "recovery_second_scam"].includes(f.primaryCategory),
      whyRelevant: "Relevant when a caller, message, or fake website pretends to be a bank staff member, government/police officer, courier, or recovery cell.",
      factBuilder: f => {
        const out = [];
        if (f.impersonatedOrg) out.push("Sender/caller allegedly impersonated: " + f.impersonatedOrg + ".");
        if (f.channel) out.push("Contact occurred via electronic communication (" + f.channel + ").");
        if (f.suspectUrls.length) out.push("Suspicious URL/link shared: " + f.suspectUrls.join(", ") + ".");
        return out;
      },
      missingChecklist: f => {
        const m = [];
        if (!f.suspectPhones.length) m.push("Caller phone number or WhatsApp number");
        if (!f.incidentDate) m.push("Exact date and time of the impersonation call/message");
        m.push("Call recording/transcript or screenshots of the impersonation message");
        return m;
      },
      sourceLabel: "India Code — Information Technology Act, 2000 (Sec. 66D)",
      sourceUrl: "https://www.indiacode.nic.in/"
    },
    {
      id: "bns_318",
      act: "Bharatiya Nyaya Sanhita (BNS), 2023",
      section: "Section 318",
      title: "Cheating (including Section 318(4): cheating and dishonestly inducing delivery of property)",
      nature: "Criminal offence (Chapter XVII, effective July 1, 2024)",
      punishmentSummary: "Up to 3 years under Sec. 318(2); up to 7 years and fine under Sec. 318(4) where property/money is dishonestly induced.",
      simpleExplanation: "Covers deceiving someone to dishonestly make them transfer money, deliver property, or act in a way that causes financial or reputational harm.",
      relevanceRule: f => f.amountLost > 0 || f.sharedItems.moneyTransferred || ["job_task_fraud", "investment_trading", "upi_qr_refund", "bank_kyc_vishing", "recovery_second_scam"].includes(f.primaryCategory),
      whyRelevant: "Potentially relevant when deception was used to induce a money transfer, UPI payment, deposit, or financial loss.",
      factBuilder: f => {
        const out = [];
        if (f.amountLost > 0) out.push("Reported financial loss: ₹" + Number(f.amountLost).toLocaleString("en-IN") + ".");
        if (f.txRef) out.push("Transaction reference provided: " + f.txRef + ".");
        if (f.suspectUpiIds.length) out.push("Receiving UPI/account details: " + f.suspectUpiIds.join(", ") + ".");
        return out;
      },
      missingChecklist: f => {
        const m = [];
        if (!f.txRef) m.push("Exact UTR / UPI Transaction ID");
        if (!f.amountLost) m.push("Exact amount debited or transferred");
        m.push("Bank statement or payment app receipt showing debit");
        return m;
      },
      sourceLabel: "India Code — Bharatiya Nyaya Sanhita, 2023 (Sec. 318)",
      sourceUrl: "https://www.indiacode.nic.in/"
    },
    {
      id: "bns_319",
      act: "Bharatiya Nyaya Sanhita (BNS), 2023",
      section: "Section 319",
      title: "Cheating by personation",
      nature: "Criminal offence (Chapter XVII, effective July 1, 2024)",
      punishmentSummary: "Imprisonment up to 5 years, or fine, or both (per BNS Sec. 319(2)).",
      simpleExplanation: "Applies when someone cheats by pretending to be a real or imaginary person — for example, impersonating a bank officer, CBI inspector, or cyber cell official.",
      relevanceRule: f => Boolean(f.impersonatedOrg) || ["bank_kyc_vishing", "digital_arrest", "recovery_second_scam"].includes(f.primaryCategory),
      whyRelevant: "Often evaluated alongside IT Act Section 66D when impersonation is used to deceive a victim.",
      factBuilder: f => {
        const out = [];
        if (f.impersonatedOrg) out.push("Caller/sender claimed identity of: " + f.impersonatedOrg + ".");
        if (f.amountLost > 0 || f.sharedItems.otp || f.sharedItems.upiPin) out.push("Deception aimed at inducing credential disclosure or money transfer.");
        return out;
      },
      missingChecklist: f => {
        const m = [];
        m.push("Exact name/designation claimed by the impersonator");
        if (!f.suspectPhones.length) m.push("Phone number, caller ID, or profile screenshot");
        return m;
      },
      sourceLabel: "India Code — Bharatiya Nyaya Sanhita, 2023 (Sec. 319)",
      sourceUrl: "https://www.indiacode.nic.in/"
    },
    {
      id: "it_43_66",
      act: "Information Technology Act, 2000",
      section: "Sections 43 & 66",
      title: "Unauthorised access / introducing contaminants (APK malware / remote takeover)",
      nature: "Sec. 43 (Civil compensation) & Sec. 66 (Criminal offence if dishonest/fraudulent)",
      punishmentSummary: "Sec. 43 provides compensation; Sec. 66 provides imprisonment up to 3 years or fine up to ₹5 lakh, or both.",
      simpleExplanation: "Covers accessing a phone/computer without permission, extracting data, or introducing malicious apps/APKs or unauthorised remote control.",
      relevanceRule: f => f.sharedItems.apk || f.sharedItems.screenShare || f.suspiciousApps.length > 0,
      whyRelevant: "Potentially relevant when a scammer tricks you into installing an unverified APK or using remote-access tools to take over your device or read SMS/OTPs.",
      factBuilder: f => {
        const out = [];
        if (f.sharedItems.apk) out.push("You reported installing an app or APK file at the caller's instruction.");
        if (f.sharedItems.screenShare) out.push("You reported granting screen-sharing / remote access.");
        if (f.suspiciousApps.length) out.push("Application(s) named: " + f.suspiciousApps.join(", ") + ".");
        return out;
      },
      missingChecklist: () => [
        "App name, package name, or download link/APK source",
        "Screenshots of installed app or WhatsApp message carrying the APK",
        "Preserve evidence before uninstalling if safe (or note exact app name)"
      ],
      sourceLabel: "India Code — Information Technology Act, 2000 (Sec. 43 & 66)",
      sourceUrl: "https://www.indiacode.nic.in/"
    },
    {
      id: "bns_308",
      act: "Bharatiya Nyaya Sanhita (BNS), 2023",
      section: "Section 308",
      title: "Extortion",
      nature: "Criminal offence (effective July 1, 2024)",
      punishmentSummary: "General extortion under Sec. 308(2) up to 7 years, or fine, or both (higher terms for aggravated threats).",
      simpleExplanation: "Covers intentionally putting someone in fear of injury (including harm to reputation, arrest, or property) to dishonestly make them transfer money or property.",
      relevanceRule: f => f.threats || f.coercion || ["digital_arrest", "sextortion_blackmail"].includes(f.primaryCategory),
      whyRelevant: "Potentially relevant in 'digital arrest' scams, fake warrant threats, or cyber blackmail/sextortion where fear is used to extract money.",
      factBuilder: f => {
        const out = [];
        if (f.primaryCategory === "digital_arrest") out.push("Incident matches threat-based 'digital arrest' / authority intimidation.");
        if (f.threats || f.coercion) out.push("You reported receiving threats, blackmail, or coercion.");
        if (f.amountLost > 0) out.push("Money transfer was induced under threat/fear.");
        return out;
      },
      missingChecklist: () => [
        "Screenshots/recordings of the threatening messages or video call",
        "Exact wording of threats or demands made",
        "Details of any money demanded or paid"
      ],
      sourceLabel: "India Code — Bharatiya Nyaya Sanhita, 2023 (Sec. 308)",
      sourceUrl: "https://www.indiacode.nic.in/"
    },
    {
      id: "bns_351",
      act: "Bharatiya Nyaya Sanhita (BNS), 2023",
      section: "Section 351",
      title: "Criminal intimidation (including Section 351(4): anonymous threats)",
      nature: "Criminal offence (effective July 1, 2024)",
      punishmentSummary: "Up to 2 years under Sec. 351(2); up to 7 years for severe threats; up to 2 additional years for anonymous communication under Sec. 351(4).",
      simpleExplanation: "Covers threatening someone with harm to person, reputation, or property to alarm them or force them to do something they are not legally required to do.",
      relevanceRule: f => f.threats || f.coercion || ["digital_arrest", "sextortion_blackmail"].includes(f.primaryCategory),
      whyRelevant: "Potentially relevant when scammers threaten arrest, police action, or leaking private/morphed media via anonymous numbers or accounts.",
      factBuilder: f => {
        const out = [];
        if (f.threats) out.push("You reported threats or intimidation.");
        if (f.suspectPhones.length) out.push("Communication came from suspect contact(s): " + f.suspectPhones.join(", ") + ".");
        return out;
      },
      missingChecklist: () => [
        "Call logs and screenshots of threatening messages",
        "Any unknown/anonymous profile links or handles used"
      ],
      sourceLabel: "India Code — Bharatiya Nyaya Sanhita, 2023 (Sec. 351)",
      sourceUrl: "https://www.indiacode.nic.in/"
    },
    {
      id: "bns_336_340",
      act: "Bharatiya Nyaya Sanhita (BNS), 2023",
      section: "Sections 336 & 340",
      title: "Forgery & using forged electronic record as genuine",
      nature: "Criminal offence (Chapter XVIII, effective July 1, 2024)",
      punishmentSummary: "Sec. 336(3) forgery for cheating up to 7 years and fine; Sec. 340(2) using a forged electronic record as genuine carries the same punishment.",
      simpleExplanation: "Explicitly covers making or using fake electronic documents — such as forged CBI/ED arrest warrants, fake court notices, fake RBI letters, or forged bank KYC notices — to cheat someone.",
      relevanceRule: f => f.forgedDocument || f.primaryCategory === "digital_arrest",
      whyRelevant: "Potentially relevant if the scammer sent fake warrants, FIR PDFs, RBI seals, or forged official letters on WhatsApp or video call.",
      factBuilder: f => {
        const out = [];
        if (f.forgedDocument) out.push("You reported receiving a suspected fake warrant, notice, or official PDF.");
        if (f.primaryCategory === "digital_arrest") out.push("Digital arrest scams commonly rely on forged police/court/RBI documents.");
        return out;
      },
      missingChecklist: () => [
        "Copy/screenshot of the fake warrant, FIR, or notice sent by the caller"
      ],
      sourceLabel: "India Code — Bharatiya Nyaya Sanhita, 2023 (Sec. 336 & 340)",
      sourceUrl: "https://www.indiacode.nic.in/"
    },
    {
      id: "it_66e_67",
      act: "Information Technology Act, 2000",
      section: "Sections 66E & 67",
      title: "Violation of privacy / publishing obscene material in electronic form",
      nature: "Criminal offence (Chapter XI)",
      punishmentSummary: "Sec. 66E up to 3 years or ₹2 lakh fine; Sec. 67 up to 3 years & ₹5 lakh fine (first conviction).",
      simpleExplanation: "Protects against capturing, publishing, or transmitting private images without consent or transmitting obscene electronic material.",
      relevanceRule: f => f.primaryCategory === "sextortion_blackmail" || f.privateMediaThreat,
      whyRelevant: "Potentially relevant in sextortion or non-consensual intimate/morphed image threats.",
      factBuilder: () => ["You reported blackmail involving private or morphed images/video."],
      missingChecklist: () => [
        "Preserve threatening messages, handles, and URLs (avoid forwarding explicit media unnecessarily; keep screenshots of threats for police)"
      ],
      sourceLabel: "India Code — Information Technology Act, 2000 (Sec. 66E & 67)",
      sourceUrl: "https://www.indiacode.nic.in/"
    },
    {
      id: "rbi_circular_2017",
      act: "RBI Master Circular RBI/2017-18/15",
      section: "DBR.No.Leg.BC.78/09.07.005/2017-18",
      title: "Customer Protection — Limiting Liability in Unauthorised Electronic Banking Transactions",
      nature: "Banking regulatory protection (dated July 6, 2017)",
      punishmentSummary: "Determines customer vs bank liability based on fault and how fast you notify the bank (3-working-day window).",
      simpleExplanation: "Explains when a customer has zero or limited liability. Even if an OTP/PIN was compromised, reporting immediately stops your liability for ANY further unauthorised transactions occurring after you inform the bank.",
      relevanceRule: f => f.amountLost > 0 || f.sharedItems.otp || f.sharedItems.upiPin || f.sharedItems.cardDetails,
      whyRelevant: "Guides why immediate written notification to your bank (within 3 working days — and immediately if credentials were exposed) directly protects your rights.",
      factBuilder: f => {
        const out = [];
        if (f.amountLost > 0) out.push("Unauthorised/induced electronic transaction reported.");
        if (f.elapsedHours !== null && f.elapsedHours <= 72) out.push("Reported within 72 hours (inside the critical 3-working-day reporting window).");
        if (f.sharedItems.otp || f.sharedItems.upiPin) out.push("Note: When credentials like OTP/PIN were shared, reporting immediately protects against subsequent transactions after notification.");
        return out;
      },
      missingChecklist: () => [
        "Written complaint ticket / acknowledgement timestamp from your bank",
        "Bank SMS alerts showing when debits occurred"
      ],
      sourceLabel: "Reserve Bank of India — Customer Liability Circular (July 6, 2017)",
      sourceUrl: "https://www.rbi.org.in/"
    }
  ];

  global.CYBERSEVA_LEGAL = {
    LEGAL_SAFETY_DISCLAIMER,
    PROVISIONS
  };
})(window);
