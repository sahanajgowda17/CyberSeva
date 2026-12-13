import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  Clock,
  Home,
  Menu,
  MessageSquareText,
  PhoneCall,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Users,
  X
} from "lucide-react";
import {
  DEMO_LABELS,
  DEMO_SEQUENCE,
  MODULES,
  useVictim
} from "../context/VictimContext.jsx";
import { formatCopy, NAV_LABELS, SHELL_COPY } from "../copy/index.ts";

const NAV_ICONS = {
  overview: Home,
  companion: MessageSquareText,
  analyze: Search,
  journey: Activity,
  verify: ShieldCheck,
  timeline: Clock,
  recovery: PhoneCall,
  second: ShieldAlert,
  family: Users,
  simulate: BookOpen
};

function BrandMark() {
  return (
    <svg width="32" height="32" viewBox="0 0 36 36" aria-hidden="true" className="brand-mark">
      <path d="M18 3 5 8.5v8.5c0 7.8 5.4 13.3 13 16 7.6-2.7 13-8.2 13-16V8.5z" fill="#0B4084" />
      <path d="M9 12h18" stroke="#FF9933" strokeWidth="2.2" strokeLinecap="round" />
      <path d="m12.5 18.8 3.8 3.8L24 14.5" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M11.5 26h13" stroke="#138808" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Shell({ children }) {
  const {
    route,
    navigate,
    theme,
    setTheme,
    fontScale,
    setFontScale,
    simpleView,
    setSimpleView,
    lang,
    setLang,
    copy,
    demoMode,
    setDemoMode,
    companionSynced,
    incident,
    resetToDemo,
    clearSessionData,
    analyzerSeedText,
    savedCaseId,
    saveCase,
    resumeCase,
    deleteSavedCase,
    companion
  } = useVictim();

  const [resumeInput, setResumeInput] = useState("");
  const [caseStatusMsg, setCaseStatusMsg] = useState("");

  const [openDropdown, setOpenDropdown] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sessionNotice, setSessionNotice] = useState("");
  const clearDialogRef = useRef(null);

  const headerRef = useRef(null);
  const mainRef = useRef(null);
  const triggerRefs = useRef({});
  const hoverOpenedAtRef = useRef({});
  const settingsBtnRef = useRef(null);
  const mobileMenuBtnRef = useRef(null);
  const isFirstRender = useRef(true);

  useEffect(() => {
    const activeMod = MODULES.find(m => m.id === route);
    if (activeMod) {
      document.title = `${activeMod.label} · CYBERSEVA`;
    }
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const h1 = mainRef.current?.querySelector("h1");
    if (h1) {
      if (!h1.hasAttribute("tabindex")) h1.setAttribute("tabindex", "-1");
      h1.focus({ preventScroll: true });
    } else {
      mainRef.current?.focus({ preventScroll: true });
    }
  }, [route]);

  // Build top-level Home link and grouped dropdowns dynamically from MODULES
  const { homeModule, navGroups } = useMemo(() => {
    const home = MODULES.find(m => m.id === "overview") || MODULES[0];
    const groupsMap = new Map();
    MODULES.forEach(m => {
      if (m.id === "overview") return;
      const g = m.group || "More";
      if (!groupsMap.has(g)) groupsMap.set(g, []);
      groupsMap.get(g).push(m);
    });
    const groups = Array.from(groupsMap.entries()).map(([label, items]) => ({
      label,
      items
    }));
    return { homeModule: home, navGroups: groups };
  }, []);

  const canHover = () =>
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(hover: hover)").matches;

  // Close dropdowns / popovers / mobile menu on click outside or Escape
  useEffect(() => {
    const onPointerDown = e => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setOpenDropdown(null);
        setSettingsOpen(false);
        setMobileMenuOpen(false);
      }
    };
    const onKeyDown = e => {
      if (e.key !== "Escape") return;
      if (openDropdown) {
        const key = openDropdown;
        setOpenDropdown(null);
        triggerRefs.current[key]?.focus();
      } else if (settingsOpen) {
        setSettingsOpen(false);
        settingsBtnRef.current?.focus();
      } else if (mobileMenuOpen) {
        setMobileMenuOpen(false);
        mobileMenuBtnRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [openDropdown, settingsOpen, mobileMenuOpen]);

  const handleNavClick = (e, id) => {
    e.preventDefault();
    navigate(id);
    setOpenDropdown(null);
    setSettingsOpen(false);
    setMobileMenuOpen(false);
  };

  const demoIdx = DEMO_SEQUENCE.indexOf(route);
  const showDemoBar = demoMode && demoIdx >= 0;
  const showExampleStrip = incident.source === "demo" && !companionSynced;
  const showSyncBanner =
    companionSynced && ["analyze", "verify", "timeline", "recovery", "second", "family"].includes(route);

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to main content
      </a>
      <header className="site-header" ref={headerRef}>
        <div className="tricolour" aria-hidden="true" />
        <div className="header-inner">
          <a
            className="masthead-brand"
            href={`#${homeModule.id}`}
            onClick={e => handleNavClick(e, homeModule.id)}
          >
            <BrandMark />
            <span className="brand-copy">
              <strong className="brand-name">CYBERSEVA</strong>
              <span className="brand-sub">Help after online fraud</span>
            </span>
          </a>

          {/* Desktop Navigation */}
          <nav className="desktop-nav" aria-label="Primary navigation">
            <a
              href={`#${homeModule.id}`}
              className={`nav-top-link${route === homeModule.id ? " active" : ""}`}
              aria-current={route === homeModule.id ? "page" : undefined}
              onClick={e => handleNavClick(e, homeModule.id)}
            >
              {homeModule.label}
            </a>

            {navGroups.map(group => {
              const isOpen = openDropdown === group.label;
              const isGroupActive = group.items.some(item => item.id === route);
              return (
                <div
                  key={group.label}
                  className={`nav-dd-wrap${isOpen ? " open" : ""}`}
                  onMouseEnter={() => {
                    if (canHover()) {
                      setOpenDropdown(prev => {
                        if (prev !== group.label) {
                          hoverOpenedAtRef.current[group.label] = Date.now();
                        }
                        return group.label;
                      });
                      setSettingsOpen(false);
                    }
                  }}
                  onMouseLeave={() => {
                    if (canHover()) {
                      setOpenDropdown(prev => (prev === group.label ? null : prev));
                    }
                  }}
                >
                  <button
                    ref={el => { triggerRefs.current[group.label] = el; }}
                    type="button"
                    className={`nav-top-link nav-dd-trigger${isGroupActive ? " active" : ""}`}
                    aria-expanded={isOpen}
                    aria-haspopup="true"
                    onClick={() => {
                      setSettingsOpen(false);
                      setOpenDropdown(prev => {
                        if (prev === group.label) {
                          const openedAt = hoverOpenedAtRef.current[group.label] || 0;
                          if (Date.now() - openedAt < 400) {
                            hoverOpenedAtRef.current[group.label] = 0;
                            return group.label;
                          }
                          return null;
                        }
                        return group.label;
                      });
                    }}
                  >
                    <span>{group.label}</span>
                    <ChevronDown size={15} strokeWidth={1.75} className="nav-chevron" aria-hidden="true" />
                  </button>

                  {isOpen && (
                    <div className="nav-dd-panel" role="menu" aria-label={group.label}>
                      {group.items.map(item => {
                        const Icon = NAV_ICONS[item.id] || Home;
                        const active = route === item.id;
                        return (
                          <a
                            key={item.id}
                            href={`#${item.id}`}
                            role="menuitem"
                            className={`nav-dd-item${active ? " active" : ""}`}
                            aria-current={active ? "page" : undefined}
                            onClick={e => handleNavClick(e, item.id)}
                          >
                            <Icon size={17} strokeWidth={1.6} className="nav-dd-icon" aria-hidden="true" />
                            <span>{NAV_LABELS[lang]?.[item.id] || item.label}</span>
                          </a>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Right-side utility & emergency controls */}
          <div className="header-actions">
            <div className="seg" role="group" aria-label="Language">
              <button
                type="button"
                aria-pressed={lang === "en"}
                onClick={() => setLang("en")}
              >
                EN
              </button>
              <button
                type="button"
                lang="hi"
                aria-pressed={lang === "hi"}
                onClick={() => setLang("hi")}
              >
                हिं
              </button>
              <button
                type="button"
                lang="kn"
                aria-pressed={lang === "kn"}
                onClick={() => setLang("kn")}
              >
                ಕ
              </button>
            </div>
            <div className="settings-wrap">
              <button
                ref={settingsBtnRef}
                type="button"
                className="btn ghost small settings-btn"
                aria-expanded={settingsOpen}
                aria-haspopup="true"
                aria-label={SHELL_COPY[lang].textAndColours}
                onClick={() => {
                  setOpenDropdown(null);
                  setMobileMenuOpen(false);
                  setSettingsOpen(v => !v);
                }}
              >
                <SlidersHorizontal size={16} strokeWidth={1.6} aria-hidden="true" />
                <span className="settings-btn-label">{SHELL_COPY[lang].textAndColours}</span>
              </button>

              {settingsOpen && (
                <div className="settings-popover" role="dialog" aria-label="Text size and colour mode">
                  <div className="settings-row">
                    <span className="label">Text size</span>
                    <div className="seg" role="group" aria-label="Text size">
                      <button
                        type="button"
                        aria-pressed={fontScale === "sm"}
                        onClick={() => setFontScale("sm")}
                      >
                        Smaller
                      </button>
                      <button
                        type="button"
                        aria-pressed={fontScale === "md"}
                        onClick={() => setFontScale("md")}
                      >
                        Normal
                      </button>
                      <button
                        type="button"
                        aria-pressed={fontScale === "lg"}
                        onClick={() => setFontScale("lg")}
                      >
                        Larger
                      </button>
                    </div>
                  </div>

                  <div className="settings-row">
                    <span className="label">Colours</span>
                    <div className="seg" role="group" aria-label="Colour mode">
                      <button
                        type="button"
                        aria-pressed={theme === "light"}
                        onClick={() => setTheme("light")}
                      >
                        Light
                      </button>
                      <button
                        type="button"
                        aria-pressed={theme === "dark"}
                        onClick={() => setTheme("dark")}
                      >
                        Dark
                      </button>
                    </div>
                  </div>

                  <div className="settings-row">
                    <span className="label">Simple view</span>
                    <span className="small muted">Bigger text, fewer options</span>
                    <div className="seg" role="group" aria-label="Simple view">
                      <button
                        type="button"
                        aria-pressed={!simpleView}
                        onClick={() => setSimpleView(false)}
                      >
                        Standard
                      </button>
                      <button
                        type="button"
                        aria-pressed={simpleView}
                        onClick={() => setSimpleView(true)}
                      >
                        Simple
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <a className="btn call-btn small" href="tel:1930">
              <PhoneCall size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>{copy.common.call1930}</span>
            </a>

            <button
              ref={mobileMenuBtnRef}
              type="button"
              className="btn ghost small mobile-menu-toggle"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-panel"
              onClick={() => {
                setSettingsOpen(false);
                setMobileMenuOpen(v => !v);
              }}
            >
              {mobileMenuOpen ? <X size={18} strokeWidth={1.75} /> : <Menu size={18} strokeWidth={1.75} />}
              <span>Menu</span>
            </button>
          </div>
        </div>

        {/* Mobile full-width navigation panel */}
        {mobileMenuOpen && (
          <nav
            id="mobile-nav-panel"
            className="mobile-nav-panel"
            aria-label="Mobile navigation"
          >
            <a
              href={`#${homeModule.id}`}
              className={`mobile-nav-link${route === homeModule.id ? " active" : ""}`}
              aria-current={route === homeModule.id ? "page" : undefined}
              onClick={e => handleNavClick(e, homeModule.id)}
            >
              <Home size={18} strokeWidth={1.6} aria-hidden="true" />
              <span>{homeModule.label}</span>
            </a>

            {navGroups.map(group => (
              <div key={group.label} className="mobile-nav-group">
                <div className="mobile-nav-heading">{group.label}</div>
                {group.items.map(item => {
                  const Icon = NAV_ICONS[item.id] || Home;
                  const active = route === item.id;
                  return (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      className={`mobile-nav-link${active ? " active" : ""}`}
                      aria-current={active ? "page" : undefined}
                      onClick={e => handleNavClick(e, item.id)}
                    >
                      <Icon size={18} strokeWidth={1.6} aria-hidden="true" />
                      <span>{NAV_LABELS[lang]?.[item.id] || item.label}</span>
                    </a>
                  );
                })}
              </div>
            ))}
          </nav>
        )}
      </header>

      <div className="app-shell">
        <main id="main" ref={mainRef} tabIndex={-1} className="main-content">
          {showExampleStrip && (
            <div className="example-strip" role="status" aria-live="polite">
              <span>
                <strong>EXAMPLE</strong> — this is not your case.
              </span>
              <button
                type="button"
                className="btn ghost small"
                onClick={clearSessionData}
              >
                Clear example
              </button>
            </div>
          )}

          {showDemoBar && (
            <div className="demobar" role="region" aria-label="Guided demo walkthrough">
              <div className="demobar-steps">
                {DEMO_SEQUENCE.map((d, j) => (
                  <span
                    key={d}
                    className={`st${j === demoIdx ? " on" : j < demoIdx ? " done" : ""}`}
                  >
                    {j + 1}. {DEMO_LABELS[d]}
                  </span>
                ))}
              </div>
              <div className="demobar-actions">
                <button
                  type="button"
                  className="btn ghost small"
                  disabled={demoIdx === 0}
                  onClick={() => navigate(DEMO_SEQUENCE[demoIdx - 1])}
                >
                  <ArrowLeft size={16} strokeWidth={1.5} />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  className="btn accent small"
                  onClick={() => {
                    if (demoIdx === DEMO_SEQUENCE.length - 1) {
                      setDemoMode(false);
                      navigate("overview");
                      return;
                    }
                    const nxt = DEMO_SEQUENCE[demoIdx + 1];
                    if (route === "analyze" && nxt === "companion" && analyzerSeedText) {
                      companion.ingestExternalText(analyzerSeedText);
                      return;
                    }
                    navigate(nxt);
                  }}
                >
                  <span>{demoIdx === DEMO_SEQUENCE.length - 1 ? "Finish demo" : "Next step"}</span>
                  <ArrowRight size={16} strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  className="btn ghost small"
                  onClick={() => setDemoMode(false)}
                >
                  Exit
                </button>
              </div>
            </div>
          )}

          {showSyncBanner && (
            <div className="sync-banner" role="status">
              <span className="small">
                <strong>Synced from your case:</strong>{" "}
                {incident.summaryText || "Using your reported conversation facts"}
              </span>
              <div className="row">
                <button
                  type="button"
                  className="btn ghost small"
                  onClick={() => navigate("companion")}
                >
                  Back to Get help now
                </button>
                <button
                  type="button"
                  className="btn ghost small"
                  onClick={resetToDemo}
                >
                  Load sample demo instead
                </button>
              </div>
            </div>
          )}

          {children}

          <section className="sync-banner" aria-label="Save or resume case">
            <div className="row" style={{ flexWrap: "wrap", gap: "0.5rem", alignItems: "center", width: "100%", justifyContent: "space-between" }}>
              <div className="row" style={{ flexWrap: "wrap", gap: "0.5rem", alignItems: "center" }}>
                <button
                  type="button"
                  className="btn ghost small"
                  onClick={async () => {
                    const res = await saveCase();
                    if (res.ok && res.persistedToServer) {
                      setCaseStatusMsg(formatCopy(SHELL_COPY[lang].savedAs, { id: res.caseId }));
                    } else if (res.ok && res.fallback) {
                      setCaseStatusMsg(SHELL_COPY[lang].savedOffline);
                    } else {
                      setCaseStatusMsg(res.error || "Save failed");
                    }
                    setTimeout(() => setCaseStatusMsg(""), 3500);
                  }}
                >
                  {savedCaseId ? formatCopy(SHELL_COPY[lang].updateCase, { id: savedCaseId }) : SHELL_COPY[lang].saveCase}
                </button>
                {savedCaseId && (
                  <>
                    <button
                      type="button"
                      className="btn ghost small"
                      onClick={() => {
                        try {
                          navigator.clipboard?.writeText(savedCaseId);
                          setCaseStatusMsg(`Copied ${savedCaseId}`);
                        } catch {
                          setCaseStatusMsg(`Case ID: ${savedCaseId}`);
                        }
                        setTimeout(() => setCaseStatusMsg(""), 2500);
                      }}
                    >
                      {formatCopy(SHELL_COPY[lang].copyId, { id: savedCaseId })}
                    </button>
                    <button
                      type="button"
                      className="btn ghost small"
                      onClick={async () => {
                        const res = await deleteSavedCase();
                        setCaseStatusMsg(res.ok ? SHELL_COPY[lang].deletedMsg : (res.error || "Delete failed"));
                        setTimeout(() => setCaseStatusMsg(""), 3000);
                      }}
                    >
                      {SHELL_COPY[lang].deleteSaved}
                    </button>
                  </>
                )}
              </div>

              <form
                className="row"
                style={{ gap: "0.4rem", alignItems: "center" }}
                onSubmit={async e => {
                  e.preventDefault();
                  const res = await resumeCase(resumeInput);
                  if (res.ok) {
                    setResumeInput("");
                    setCaseStatusMsg(formatCopy(SHELL_COPY[lang].resumedMsg, { id: res.caseId }));
                  } else {
                    setCaseStatusMsg(res.error || SHELL_COPY[lang].caseNotFound);
                  }
                  setTimeout(() => setCaseStatusMsg(""), 3500);
                }}
              >
                <input
                  type="text"
                  value={resumeInput}
                  onChange={e => setResumeInput(e.target.value)}
                  placeholder={SHELL_COPY[lang].resumePlaceholder}
                  aria-label="Resume case by ID"
                  style={{ width: "10.5rem", padding: "0.3rem 0.5rem", fontSize: "0.85rem" }}
                />
                <button type="submit" className="btn ghost small">
                  {SHELL_COPY[lang].resumeBtn}
                </button>
              </form>
            </div>
            {caseStatusMsg && (
              <span className="small muted" role="status" style={{ marginTop: "0.25rem", display: "block" }}>
                {caseStatusMsg}
              </span>
            )}
          </section>

          <footer className="session-footer" aria-label="Privacy and disclaimer">
            <div className="session-footer-row">
              <p className="small">
                {copy.common.privacyLine}
              </p>
              <div className="row">
                {sessionNotice && (
                  <span className="small muted" role="status">{sessionNotice}</span>
                )}
                <button
                  type="button"
                  className="btn ghost small"
                  onClick={() => clearDialogRef.current?.showModal()}
                >
                  <Trash2 size={16} strokeWidth={1.5} aria-hidden="true" />
                  <span>{copy.common.clearDataBtn}</span>
                </button>
              </div>
            </div>
            <p className="small muted">
              {copy.common.disclaimer}
            </p>

            <div className="footer-details-row">
              <details className="footer-details">
                <summary className="small">{copy.common.privacyDetailsSummary}</summary>
                <p className="small muted">
                  {copy.common.privacyDetailsBody}
                </p>
              </details>

              <details className="footer-details">
                <summary className="small">{copy.common.advancedSummary}</summary>
                <div className="stack-xs">
                  <label className="check-row-top small">
                    <input
                      type="checkbox"
                      checked={companion.useGemini}
                      onChange={e => companion.setUseGemini(e.target.checked)}
                    />
                    <span>Enable optional Gemini API wording refinement</span>
                  </label>
                  {companion.useGemini && (
                    <div className="stack-xs">
                      <label className="label" htmlFor="footerGeminiKey">Gemini API key (memory only)</label>
                      <input
                        id="footerGeminiKey"
                        type="password"
                        value={companion.geminiKey}
                        onChange={e => companion.setGeminiKey(e.target.value)}
                        placeholder="AIza..."
                      />
                    </div>
                  )}
                </div>
              </details>
            </div>

            <dialog ref={clearDialogRef} className="confirm-dialog" aria-labelledby="clear-dialog-title">
              <h2 id="clear-dialog-title">Delete everything you typed?</h2>
              <p className="small muted">This clears your messages, evidence, and to-do progress from this browser.</p>
              <div className="row">
                <button
                  type="button"
                  className="btn call-btn"
                  onClick={() => {
                    clearSessionData();
                    clearDialogRef.current?.close();
                    setSessionNotice("Data cleared");
                    setTimeout(() => setSessionNotice(""), 2400);
                  }}
                >
                  Delete
                </button>
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => clearDialogRef.current?.close()}
                >
                  Cancel
                </button>
              </div>
            </dialog>
          </footer>
        </main>
      </div>
    </>
  );
}
