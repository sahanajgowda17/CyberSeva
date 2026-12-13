import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createDemoIncident, createEmptyIncident, STORAGE_KEY } from "../core/incidentState.js";
import {
  composeDeterministicReply,
  enhanceWithGemini,
  extractFactsFromTurn,
  pickNextQuestion
} from "../core/companionEngine.js";
import {
  deleteCaseDraft,
  getStorageStatus,
  loadCaseDraft,
  saveCaseDraft
} from "../services/caseSyncService.js";
import { getCopy } from "../copy/index.ts";

export const MODULES = [
  { id: "overview", label: "Home", group: "" },
  { id: "companion", label: "Get help now", group: "I need help" },
  { id: "recovery", label: "Report to 1930 and my to-do list", group: "I need help" },
  { id: "timeline", label: "My evidence", group: "I need help" },
  { id: "second", label: "Fake recovery agents", group: "I need help" },
  { id: "analyze", label: "Check a message", group: "Is this safe?" },
  { id: "verify", label: "Check a number or website", group: "Is this safe?" },
  { id: "journey", label: "What happens next in a scam", group: "Is this safe?" },
  { id: "family", label: "Ask family for help", group: "Stay safe" },
  { id: "simulate", label: "Practise spotting scams", group: "Stay safe" }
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
  text: "I'm sorry this happened. It's not your fault. Tell me what happened, in your own words.",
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
  } catch {
    // ignore storage errors
  }
  return "light";
}

function getInitialSimpleView() {
  try {
    return localStorage.getItem("cyberseva-simple") === "true";
  } catch {
    return false;
  }
}

function getInitialLang() {
  try {
    const saved = localStorage.getItem("cyberseva-lang");
    if (saved === "en" || saved === "hi" || saved === "kn") return saved;
  } catch {
    // ignore storage errors
  }
  return "en";
}

const VictimContext = createContext(null);

export function VictimProvider({ children }) {
  const [incident, setIncidentState] = useState(() => createEmptyIncident());
  const [companionSynced, setCompanionSynced] = useState(false);
  const [route, setRouteState] = useState(() => resolveRouteFromHash());
  const [demoMode, setDemoMode] = useState(false);
  const [theme, setThemeState] = useState(() => getInitialTheme());
  const [fontScale, setFontScale] = useState("md");
  const [simpleView, setSimpleViewState] = useState(() => getInitialSimpleView());
  const [lang, setLangState] = useState(() => getInitialLang());
  const [recoveryDone, setRecoveryDone] = useState({});
  const [analyzerSeedText, setAnalyzerSeedText] = useState(null);
  const [savedCaseId, setSavedCaseId] = useState("");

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
  const [speechLang, setSpeechLang] = useState(() => {
    const initial = getInitialLang();
    return initial === "hi" ? "hi-IN" : initial === "kn" ? "kn-IN" : "en-IN";
  });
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
    document.documentElement.setAttribute("data-simple", simpleView ? "true" : "false");
  }, [simpleView]);

  useEffect(() => {
    document.documentElement.lang = lang;
    const titles = {
      en: "CyberSeva — Cyber Fraud Help & Recovery",
      hi: "CyberSeva — साइबर धोखाधड़ी सहायता और रिकवरी",
      kn: "CyberSeva — ಸೈಬರ್ ವಂಚನೆ ಸಹಾಯ ಮತ್ತು ಮರುಪಡೆಯುವಿಕೆ"
    };
    document.title = titles[lang] || titles.en;
  }, [lang]);

  const setLang = useCallback(nextLang => {
    const valid = nextLang === "hi" || nextLang === "kn" ? nextLang : "en";
    setLangState(valid);
    setSpeechLang(valid === "hi" ? "hi-IN" : valid === "kn" ? "kn-IN" : "en-IN");
    try { localStorage.setItem("cyberseva-lang", valid); } catch { /* noop */ }
  }, []);

  const copy = useMemo(() => getCopy(lang), [lang]);

  const setSimpleView = useCallback(next => {
    const val = Boolean(next);
    setSimpleViewState(val);
    try { localStorage.setItem("cyberseva-simple", String(val)); } catch { /* noop */ }
  }, []);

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
    setDemoMode(false);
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

  const saveCase = useCallback(async () => {
    const activeIncident = companionSynced ? incident : (compIncident.summaryText || compIncident.rawNarrative || compIncident.reportedEvents?.length ? compIncident : incident);
    const res = await saveCaseDraft(activeIncident, savedCaseId || null);
    if (res.ok && res.caseId) {
      setSavedCaseId(res.caseId);
    }
    return res;
  }, [compIncident, companionSynced, incident, savedCaseId]);

  const resumeCase = useCallback(async id => {
    const res = await loadCaseDraft(id);
    if (res.ok && res.incident) {
      setIncidentState(res.incident);
      setCompIncident(res.incident);
      setCompanionSynced(true);
      setSavedCaseId(res.caseId || "");
      persistSession(res.incident, true);
    }
    return res;
  }, [persistSession]);

  const deleteSavedCase = useCallback(async () => {
    if (!savedCaseId) return { ok: false, error: "No saved Case ID" };
    const res = await deleteCaseDraft(savedCaseId);
    if (res.ok) {
      setSavedCaseId("");
    }
    return res;
  }, [savedCaseId]);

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
    simpleView,
    setSimpleView,
    lang,
    setLang,
    copy,
    recoveryDone,
    toggleRecoveryTask,
    analyzerSeedText,
    setAnalyzerSeedText,
    setIncident,
    updateIncident,
    resetToDemo,
    clearSessionData,
    savedCaseId,
    saveCase,
    resumeCase,
    deleteSavedCase,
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
    simpleView,
    setSimpleView,
    lang,
    setLang,
    copy,
    recoveryDone,
    toggleRecoveryTask,
    analyzerSeedText,
    setIncident,
    updateIncident,
    resetToDemo,
    clearSessionData,
    savedCaseId,
    saveCase,
    resumeCase,
    deleteSavedCase,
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
