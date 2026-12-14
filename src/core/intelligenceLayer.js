/* Deterministic Intent Classifier & Journey Predictor for CYBERSEVA.
 * Grounded strictly in official Indian cybercrime procedures (1930 / NCRP / Chakshu / RBI CMS).
 * Runs 100% client-side with zero external API calls.
 */

export const INTENT_LABELS = {
  ACTIVE_FINANCIAL_LOSS: "Active Financial Loss",
  ACTIVE_DEVICE_COMPROMISE: "Active Device or Credential Compromise",
  SECOND_SCAM_RISK: "Follow-Up Recovery Scam Risk",
  REPORTING_AND_RECOVERY: "Reporting & Recovery Guidance",
  PREVENTIVE_CHECK: "Preventive Scam Check"
};

export function classifyIntent(text = "", incidentState = {}) {
  const t = String(text || "").toLowerCase();
  const inc = incidentState || {};
  const shared = inc.sharedItems || {};

  const scores = {
    ACTIVE_FINANCIAL_LOSS: 0,
    ACTIVE_DEVICE_COMPROMISE: 0,
    SECOND_SCAM_RISK: 0,
    REPORTING_AND_RECOVERY: 0,
    PREVENTIVE_CHECK: 0.15
  };
  const reasons = {
    ACTIVE_FINANCIAL_LOSS: [],
    ACTIVE_DEVICE_COMPROMISE: [],
    SECOND_SCAM_RISK: [],
    REPORTING_AND_RECOVERY: [],
    PREVENTIVE_CHECK: []
  };

  // Financial loss signals (EN / HI / KN)
  if (Number(inc.amountLost) > 0) {
    scores.ACTIVE_FINANCIAL_LOSS += 0.48;
    reasons.ACTIVE_FINANCIAL_LOSS.push(`Detected: ₹${Number(inc.amountLost).toLocaleString("en-IN")} reported lost`);
  }
  if (shared.moneyTransferred || /\b(debited|deducted|lost|transferred|sent money|upi debit|utr|kat gaye|chale gaye|hana hoytu|duddu hoytu)\b/i.test(t)) {
    scores.ACTIVE_FINANCIAL_LOSS += 0.35;
    reasons.ACTIVE_FINANCIAL_LOSS.push("Detected: money debit or transfer mentioned");
  }
  if (inc.elapsedHours !== null && inc.elapsedHours !== undefined && Number(inc.elapsedHours) <= 24) {
    scores.ACTIVE_FINANCIAL_LOSS += 0.12;
    reasons.ACTIVE_FINANCIAL_LOSS.push("Happened recently (within 24 hours)");
  }

  // Device / credential compromise signals
  if (shared.apk || shared.screenShare || (inc.suspiciousApps && inc.suspiciousApps.length > 0) || /\b(anydesk|teamviewer|quicksupport|rustdesk|\.apk|screen ?shar|remote access)\b/i.test(t)) {
    scores.ACTIVE_DEVICE_COMPROMISE += 0.52;
    reasons.ACTIVE_DEVICE_COMPROMISE.push("Detected: remote-access app or unknown APK");
  }
  if (shared.otp || shared.upiPin || shared.password || /\b(shared otp|told otp|entered pin|upi pin|gave password|otp diya|pin diya|otp heli)\b/i.test(t)) {
    scores.ACTIVE_DEVICE_COMPROMISE += 0.36;
    reasons.ACTIVE_DEVICE_COMPROMISE.push("Detected: OTP, UPI PIN, or password shared");
  }

  // Second-scam / fake recovery risk
  if (/\b(recovery cell|recover.{0,20}fee|processing fee|get.{0,15}money back|refund agent|cyber cell officer.{0,20}pay)\b/i.test(t)) {
    scores.SECOND_SCAM_RISK += 0.72;
    reasons.SECOND_SCAM_RISK.push("Detected: recovery-for-a-fee / fake cyber officer pattern");
  }

  // Reporting & recovery intent
  if (/\b(1930|ncrp|cybercrime\.gov\.in|file complaint|complaint draft|freeze|fir|ombudsman|sanchar saathi|chakshu)\b/i.test(t)) {
    scores.REPORTING_AND_RECOVERY += 0.55;
    reasons.REPORTING_AND_RECOVERY.push("Detected: looking for 1930 / NCRP reporting steps");
  }

  // Preventive check signals
  if (/\b(is this real|is this safe|check this|received a link|suspicious sms|unknown call|verify|should i click|should i pay)\b/i.test(t)) {
    scores.PREVENTIVE_CHECK += 0.45;
    reasons.PREVENTIVE_CHECK.push("Detected: checking a suspicious message, caller, or link before acting");
  }
  if (Number(inc.amountLost) === 0 && !shared.otp && !shared.upiPin && !shared.apk && !shared.screenShare && (inc.suspectUrls?.length || inc.suspectPhones?.length)) {
    scores.PREVENTIVE_CHECK += 0.25;
    reasons.PREVENTIVE_CHECK.push("No money lost or credentials shared yet");
  }

  let bestId = "PREVENTIVE_CHECK";
  let bestScore = -1;
  for (const [id, sc] of Object.entries(scores)) {
    if (sc > bestScore) {
      bestScore = sc;
      bestId = id;
    }
  }

  const finalReasons = reasons[bestId].length
    ? reasons[bestId]
    : ["Based on your current case summary"];

  return {
    intentId: bestId,
    label: INTENT_LABELS[bestId],
    confidence: Math.min(0.98, Math.max(0.2, Number(bestScore.toFixed(2)))),
    reasons: finalReasons
  };
}

export const JOURNEY_STAGES = [
  {
    stageNumber: 1,
    title: "Stop the Loss",
    subtitle: "Immediate Action — Call 1930 / Bank Freeze"
  },
  {
    stageNumber: 2,
    title: "Save Your Proof",
    subtitle: "Screenshots, UTR / Transaction ID, Sender Details"
  },
  {
    stageNumber: 3,
    title: "File Official Complaint",
    subtitle: "cybercrime.gov.in / Local Cyber Police"
  },
  {
    stageNumber: 4,
    title: "Stay Safe from Follow-Up Scams",
    subtitle: "Device Cleanup & Scam Alert"
  }
];

export function predictJourney(incidentState = {}, _currentRoute = "journey", recoveryDone = {}) {
  const inc = incidentState || {};
  const shared = inc.sharedItems || {};
  const actions = inc.actionsTaken || {};
  const done = recoveryDone || {};

  const hasLoss = Number(inc.amountLost) > 0 || Boolean(shared.moneyTransferred);
  const hasCompromise = Boolean(
    shared.apk || shared.screenShare || shared.otp || shared.upiPin || shared.password ||
    (inc.suspiciousApps && inc.suspiciousApps.length > 0)
  );
  const evidenceCount = Array.isArray(inc.reportedEvents) ? inc.reportedEvents.length : 0;
  const called1930 = Boolean(actions.called1930 || done.call_1930);
  const informedBank = Boolean(actions.informedBank || done.freeze_bank);
  const filedPortal = Boolean(actions.filedPortal || done.file_ncrp);
  const removedApk = Boolean(actions.uninstalledApp || done.remove_apk);

  // Determine current stage (1 to 4)
  let currentStage = 1;
  if (hasLoss && (!called1930 || !informedBank)) {
    currentStage = 1;
  } else if (hasCompromise && !removedApk) {
    currentStage = 1;
  } else if (evidenceCount === 0 && (hasLoss || hasCompromise)) {
    currentStage = 2;
  } else if (!filedPortal && (hasLoss || hasCompromise || evidenceCount > 0)) {
    currentStage = 3;
  } else if (filedPortal) {
    currentStage = 4;
  } else {
    currentStage = 2;
  }

  const nextSteps = [];

  if (hasLoss && !called1930) {
    nextSteps.push({
      id: "call_1930",
      title: "Call 1930 and alert your bank",
      why: `You reported ₹${Number(inc.amountLost || 0).toLocaleString("en-IN")} lost. Calling 1930 helps place a hold on siphoned funds via CFCFRMS.`,
      urgency: "Do Right Now",
      targetRoute: "recovery",
      actionLabel: "Open 1930 & Bank Checklist"
    });
  }

  if (hasCompromise && !removedApk) {
    nextSteps.push({
      id: "device_cleanup",
      title: "Remove unknown apps & change PINs",
      why: "Your case mentions a remote-access app, APK, OTP, or UPI PIN. Disconnect internet, uninstall unknown apps, and change banking PINs from a safe device.",
      urgency: "Do Right Now",
      targetRoute: "recovery",
      actionLabel: "Open Device Safety Steps"
    });
  }

  if (evidenceCount === 0 || !inc.txRef) {
    nextSteps.push({
      id: "save_evidence",
      title: "Upload screenshots & save UTR / sender details",
      why: "Keeping payment receipts, UTR numbers, and chat screenshots in order makes your cybercrime.gov.in complaint stronger.",
      urgency: hasLoss ? "Within 1 Hour" : "Today",
      targetRoute: "timeline",
      actionLabel: "Go to My Evidence"
    });
  }

  if (!filedPortal && (hasLoss || hasCompromise || evidenceCount > 0)) {
    nextSteps.push({
      id: "file_ncrp",
      title: "File your complaint on cybercrime.gov.in",
      why: "Your official NCRP acknowledgement number routes your case to your State/UT cyber police.",
      urgency: "Within 1 Hour",
      targetRoute: "recovery",
      actionLabel: "Get Complaint Draft"
    });
  }

  if (!hasLoss && !hasCompromise) {
    nextSteps.push({
      id: "verify_sender",
      title: "Verify the caller, link, or UPI ID",
      why: "Check whether the number or website belongs to an official Indian bank or government portal before replying.",
      urgency: "Do Right Now",
      targetRoute: "verify",
      actionLabel: "Check Number or Website"
    });
  }

  nextSteps.push({
    id: "second_scam_shield",
    title: "Watch out for fake recovery calls",
    why: "Official cybercrime teams never charge a processing fee or GST on WhatsApp to return lost money.",
    urgency: "Today",
    targetRoute: "second",
    actionLabel: "Check Fake Recovery Agents"
  });

  const delayRisks = [];
  if (hasLoss && !called1930) {
    delayRisks.push("Delaying a 1930 report reduces the window for banks to freeze or put a hold on transferred funds before they are withdrawn.");
  }
  if (hasCompromise && !removedApk) {
    delayRisks.push("Leaving a remote-access app (AnyDesk/QuickSupport) or malicious APK installed can let scammers continue viewing incoming OTPs.");
  }
  if (delayRisks.length === 0) {
    delayRisks.push("Keep your screenshots and call logs saved, and report suspicious numbers on Sanchar Saathi (Chakshu) so telecom networks can block them.");
  }

  const intent = classifyIntent(inc.rawNarrative || inc.summaryText || "", inc);

  return {
    currentStage,
    stageInfo: JOURNEY_STAGES[currentStage - 1],
    stages: JOURNEY_STAGES,
    intent,
    nextSteps: nextSteps.slice(0, 3),
    delayRisks: delayRisks.slice(0, 2)
  };
}
