import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createDemoIncident, createEmptyIncident, STORAGE_KEY } from "../core/incidentState.js";
import {
  composeDeterministicReply,
  enhanceWithGemini,
  extractFactsFromTurn,
  pickNextQuestion
} from "../core/companionEngine.js";
import { getStorageStatus } from "../services/caseSyncService.js";

export const MODULES = [
  { id: "overview", label: "Overview", group: "" },
  { id: "companion", label: "Incident Helpdesk", group: "Guided response" },
  { id: "analyze", label: "Scam analyzer", group: "Before and during" },
  { id: "journey", label: "Journey predictor", group: "Before and during" },
  { id: "verify", label: "Trust verification", group: "Before and during" },
  { id: "timeline", label: "Evidence timeline", group: "After fraud" },
  { id: "recovery", label: "Recovery & 1930", group: "After fraud" },
  { id: "second", label: "Second-scam shield", group: "Beyond fraud" },
  { id: "family", label: "Family safety", group: "Beyond fraud" },
  { id: "simulate", label: "Scam simulator", group: "Beyond fraud" }
];

export const DEMO_SEQUENCE = ["analyze", "companion", "timeline", "recovery", "second"];
export const DEMO_LABELS = {
  analyze: "Detect",
  companion: "Helpdesk",
  timeline: "Investigate",
  recovery: "Recover",
  second: "Second-scam shield"
};

const INITIAL_BOT_MESSAGE = {
  who: "bot",
  engine: "",
  text:
    "I'm sorry this happened. Please don't panic or blame yourself — scammers use rehearsed scripts meant to rush people.\n\nTell me in your own words what happened (or use Voice input). You don't need technical terms. I'll help you check the urgency, see which Indian laws and reporting portals apply, and prepare a complaint draft.",
  chips: []
};

function resolveRouteFromHash() {
  const raw = (typeof window !== "undefined" ? window.location.hash : "").replace(/^#/, "");
  return MODULES.some(m => m.id === raw) ? raw : "overview";
}

function getInitialTheme() {
  try {
    const saved = localStorage.getItem("cyberseva-theme");
    if (saved === "light" || saved === "dark") return saved;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
  } catch {
    // ignore storage errors
  }
  return "light";
}

const VictimContext = createContext(null);

export function VictimProvider({ children }) {
  const [incident, setIncidentState] = useState(() => createDemoIncident());
  const [companionSynced, setCompanionSynced] = useState(false);
  const [route, setRouteState] = useState(() => resolveRouteFromHash());
  const [demoMode, setDemoMode] = useState(false);
  const [theme, setThemeState] = useState(() => getInitialTheme());
  const [fontScale, setFontScale] = useState("md");
  const [recoveryDone, setRecoveryDone] = useState({});
  const [analyzerSeedText, setAnalyzerSeedText] = useState(null);

  // Companion state (kept in memory; optional Gemini key never persisted)
  const [compMessages, setCompMessages] = useState([INITIAL_BOT_MESSAGE]);
  const [compIncident, setCompIncident] = useState(() => {
    const inc = createEmptyIncident();
    inc.source = "companion";
    return inc;
  });
  const [compActiveTab, setCompActiveTab] = useState("triage");
  const [compPendingQ, setCompPendingQ] = useState("initial");
  const [compProcessing, setCompProcessing] = useState(false);
  const [compEngineLabel, setCompEngineLabel] = useState("Deterministic Hybrid NLU + Rule Engine");
  const [speechLang, setSpeechLang] = useState("en-IN");
  const [useGemini, setUseGemini] = useState(false);
  const [geminiKey, setGeminiKey] = useState("");
  const [customDraftEdited, setCustomDraftEdited] = useState(false);
  const [customDraftText, setCustomDraftText] = useState("");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute("data-scale", fontScale);
  }, [fontScale]);

  useEffect(() => {
    const onHash = () => {
      setRouteState(resolveRouteFromHash());
      try { window.scrollTo(0, 0); } catch { /* noop */ }
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const navigate = useCallback(id => {
    const target = MODULES.some(m => m.id === id) ? id : "overview";
    if (window.location.hash !== "#" + target) {
      window.location.hash = target;
    } else {
      setRouteState(target);
      try { window.scrollTo(0, 0); } catch { /* noop */ }
    }
  }, []);

  const setTheme = useCallback(nextTheme => {
    setThemeState(nextTheme);
    try { localStorage.setItem("cyberseva-theme", nextTheme); } catch { /* noop */ }
  }, []);

  const persistSession = useCallback((nextInc, synced) => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ incident: nextInc, companionSynced: synced }));
    } catch { /* noop */ }
  }, []);

  const setIncident = useCallback((nextIncident, markSynced) => {
    const cloned = JSON.parse(JSON.stringify(nextIncident));
    setIncidentState(cloned);
    if (typeof markSynced === "boolean") {
      setCompanionSynced(markSynced);
      persistSession(cloned, markSynced);
    } else {
      persistSession(cloned, companionSynced);
    }
  }, [companionSynced, persistSession]);

  const updateIncident = useCallback(patchFn => {
    setIncidentState(prev => {
      const next = JSON.parse(JSON.stringify(prev));
      patchFn(next);
      persistSession(next, companionSynced);
      return next;
    });
  }, [companionSynced, persistSession]);

  const resetToDemo = useCallback(() => {
    const demo = createDemoIncident();
    setIncidentState(demo);
    setCompanionSynced(false);
    setRecoveryDone({});
    try { sessionStorage.removeItem(STORAGE_KEY); } catch { /* noop */ }
  }, []);

  const clearSessionData = useCallback(() => {
    const empty = createEmptyIncident();
    empty.source = "companion";
    setIncidentState(empty);
    setCompanionSynced(false);
    setRecoveryDone({});
    setAnalyzerSeedText(null);
    setCompIncident(empty);
    setCompMessages([INITIAL_BOT_MESSAGE]);
    setCompPendingQ("initial");
    setCustomDraftEdited(false);
    setCustomDraftText("");
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* noop */
    }
  }, []);

  const toggleRecoveryTask = useCallback(id => {
    setRecoveryDone(prev => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const resetCompanion = useCallback((alsoResetGlobal = false) => {
    const empty = createEmptyIncident();
    empty.source = "companion";
    setCompIncident(empty);
    setCompMessages([INITIAL_BOT_MESSAGE]);
    setCompPendingQ("initial");
    setCustomDraftEdited(false);
    setCustomDraftText("");
    if (alsoResetGlobal) {
      resetToDemo();
    }
  }, [resetToDemo]);

  const sendCompanionMessage = useCallback(async (rawText, overrideFresh = false) => {
    const text = String(rawText || "").trim();
    if (!text || compProcessing) return;

    if (text === "Sync & open Recovery Checklist") {
      setIncident(compIncident, true);
      navigate("recovery");
      return;
    }
    if (text === "Review Indian Legal Guidance") {
      setCompActiveTab("legal");
      return;
    }
    if (text === "Start a new incident") {
      resetCompanion(false);
      return;
    }

    const baseInc = overrideFresh
      ? Object.assign(createEmptyIncident(), { source: "companion" })
      : JSON.parse(JSON.stringify(compIncident));
    const baseMsgs = overrideFresh ? [INITIAL_BOT_MESSAGE] : compMessages;
    const pendingId = overrideFresh ? "initial" : compPendingQ;

    const updatedMsgs = [...baseMsgs, { who: "user", text }];
    setCompMessages(updatedMsgs);
    setCompProcessing(true);

    extractFactsFromTurn(text, baseInc, pendingId);
    const nextQ = pickNextQuestion(baseInc);
    setCompPendingQ(nextQ.id);
    setCompIncident(baseInc);

    const userMsgCount = updatedMsgs.filter(m => m.who === "user").length;
    const detReply = composeDeterministicReply(baseInc, nextQ, userMsgCount);
    const out = await enhanceWithGemini(text, baseInc, detReply, nextQ, { useGemini, geminiKey });

    setCompProcessing(false);
    setCompEngineLabel(out.engineUsed);
    setCompMessages(prev => [
      ...prev,
      { who: "bot", engine: out.engineUsed, text: out.reply, chips: nextQ.chips || [] }
    ]);

    setIncident(baseInc, true);
  }, [
    compIncident,
    compMessages,
    compPendingQ,
    compProcessing,
    geminiKey,
    navigate,
    resetCompanion,
    setIncident,
    useGemini
  ]);

  const updateCompanionIncident = useCallback(patchFn => {
    setCompIncident(prev => {
      const next = JSON.parse(JSON.stringify(prev));
      patchFn(next);
      setCustomDraftEdited(false);
      setIncident(next, true);
      return next;
    });
  }, [setIncident]);

  const ingestExternalText = useCallback(async rawText => {
    const text = String(rawText || "").trim();
    if (!text) return;
    setCompActiveTab("triage");
    navigate("companion");
    await sendCompanionMessage(text, true);
  }, [navigate, sendCompanionMessage]);

  const startDemoWalkthrough = useCallback(() => {
    setDemoMode(true);
    resetToDemo();
    navigate("analyze");
  }, [navigate, resetToDemo]);

  const value = useMemo(() => ({
    incident,
    companionSynced,
    route,
    navigate,
    demoMode,
    setDemoMode,
    startDemoWalkthrough,
    theme,
    setTheme,
    fontScale,
    setFontScale,
    recoveryDone,
    toggleRecoveryTask,
    analyzerSeedText,
    setAnalyzerSeedText,
    setIncident,
    updateIncident,
    resetToDemo,
    clearSessionData,
    storageStatus: getStorageStatus(),
    companion: {
      messages: compMessages,
      incident: compIncident,
      activeTab: compActiveTab,
      setActiveTab: setCompActiveTab,
      processing: compProcessing,
      engineLabel: compEngineLabel,
      speechLang,
      setSpeechLang,
      useGemini,
      setUseGemini,
      geminiKey,
      setGeminiKey,
      customDraftEdited,
      setCustomDraftEdited,
      customDraftText,
      setCustomDraftText,
      sendMessage: sendCompanionMessage,
      reset: resetCompanion,
      updateIncident: updateCompanionIncident,
      ingestExternalText
    }
  }), [
    incident,
    companionSynced,
    route,
    navigate,
    demoMode,
    startDemoWalkthrough,
    theme,
    setTheme,
    fontScale,
    recoveryDone,
    toggleRecoveryTask,
    analyzerSeedText,
    setIncident,
    updateIncident,
    resetToDemo,
    clearSessionData,
    compMessages,
    compIncident,
    compActiveTab,
    compProcessing,
    compEngineLabel,
    speechLang,
    useGemini,
    geminiKey,
    customDraftEdited,
    customDraftText,
    sendCompanionMessage,
    resetCompanion,
    updateCompanionIncident,
    ingestExternalText
  ]);

  return <VictimContext.Provider value={value}>{children}</VictimContext.Provider>;
}

export function useVictim() {
  const ctx = useContext(VictimContext);
  if (!ctx) throw new Error("useVictim must be used within VictimProvider");
  return ctx;
}
