import React from "react";
import { AlertTriangle, CheckCircle2, ShieldAlert } from "lucide-react";
import { riskToVerdict, type PlainVerdictKey } from "@/copy/plain";
import { VERDICT_COPY } from "@/copy/index";
import { useVictim } from "@/context/VictimContext.jsx";

export interface StatusVerdictProps {
  level?: string;
  verdict?: PlainVerdictKey;
  subtitle?: string;
}

const CONFIG: Record<
  PlainVerdictKey,
  {
    lvClass: string;
    label: string;
    defaultSub?: string;
    Icon: typeof ShieldAlert;
  }
> = {
  scam: {
    lvClass: "lv-critical",
    label: "Looks like a scam",
    Icon: ShieldAlert
  },
  careful: {
    lvClass: "lv-medium",
    label: "Be careful",
    Icon: AlertTriangle
  },
  clear: {
    lvClass: "lv-low",
    label: "No clear warning signs",
    defaultSub: "Not sure? Don't act. Call your bank.",
    Icon: CheckCircle2
  }
};

export function StatusVerdict({ level, verdict, subtitle }: StatusVerdictProps) {
  const { lang } = useVictim();
  const key = verdict || riskToVerdict(level);
  const { lvClass, Icon } = CONFIG[key];
  const localized = VERDICT_COPY[lang as "en" | "hi" | "kn"]?.[key] || VERDICT_COPY.en[key];
  const label = localized.label;
  const sub = subtitle || localized.defaultSub;

  return (
    <div className={`status-verdict ${lvClass}`} role="status" aria-live="polite">
      <div className="status-verdict-row">
        <Icon size={24} strokeWidth={2} aria-hidden="true" className="status-verdict-icon" />
        <strong className="status-verdict-label">{label}</strong>
      </div>
      {sub && <p className="status-verdict-sub">{sub}</p>}
    </div>
  );
}
