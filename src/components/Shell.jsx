import React, { useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Clock,
  Home,
  Menu,
  MessageSquareText,
  PhoneCall,
  Search,
  ShieldAlert,
  ShieldCheck,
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
    demoMode,
    setDemoMode,
    companionSynced,
    incident,
    resetToDemo,
    clearSessionData,
    analyzerSeedText,
    companion
  } = useVictim();

  const [menuOpen, setMenuOpen] = useState(false);
  const [sessionNotice, setSessionNotice] = useState("");
  const menuBtnRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = e => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const handleNavClick = (e, id) => {
    e.preventDefault();
    navigate(id);
    setMenuOpen(false);
  };

  // Group sidebar modules
  const grouped = [];
  let lastGroup = null;
  MODULES.forEach(m => {
    if (m.group && m.group !== lastGroup) {
      grouped.push({ type: "group", label: m.group });
      lastGroup = m.group;
    }
    grouped.push({ type: "item", module: m });
  });

  const demoIdx = DEMO_SEQUENCE.indexOf(route);
  const showDemoBar = demoMode && demoIdx >= 0;
  const showSyncBanner =
    companionSynced && ["analyze", "verify", "timeline", "recovery", "second", "family"].includes(route);

  return (
    <>
      <div className="tricolour" aria-hidden="true" />
      <header className="gov-topbar">
        <div className="gov-topbar-inner">
          <div className="gov-topbar-left">
            <span className="gov-tag">CyberSeva · Citizen Cyber Safety Portal</span>
          </div>
          <div className="gov-topbar-right">
            <div className="ctl-group" role="group" aria-label="Text size">
              <button
                type="button"
                className="gov-ctl"
                aria-pressed={fontScale === "sm"}
                onClick={() => setFontScale("sm")}
                title="Smaller text"
              >
                A-
              </button>
              <button
                type="button"
                className="gov-ctl"
                aria-pressed={fontScale === "md"}
                onClick={() => setFontScale("md")}
                title="Default text"
              >
                A
              </button>
              <button
                type="button"
                className="gov-ctl"
                aria-pressed={fontScale === "lg"}
                onClick={() => setFontScale("lg")}
                title="Larger text"
              >
                A+
              </button>
            </div>
            <div className="ctl-group" role="group" aria-label="Color mode">
              <button
                type="button"
                className="gov-ctl"
                aria-pressed={theme === "light"}
                onClick={() => setTheme("light")}
              >
                Light
              </button>
              <button
                type="button"
                className="gov-ctl"
                aria-pressed={theme === "dark"}
                onClick={() => setTheme("dark")}
              >
                Dark
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="gov-masthead">
        <div className="gov-masthead-inner">
          <div className="masthead-left">
            <button
              ref={menuBtnRef}
              type="button"
              className="btn ghost small menu-btn"
              aria-expanded={menuOpen}
              aria-controls="cyberseva-nav"
              onClick={() => setMenuOpen(v => !v)}
            >
              {menuOpen ? <X size={16} strokeWidth={1.5} /> : <Menu size={16} strokeWidth={1.5} />}
              <span>Menu</span>
            </button>
            <a
              className="masthead-brand"
              href="#overview"
              onClick={e => handleNavClick(e, "overview")}
              aria-label="CyberSeva home"
            >
              <BrandMark />
              <span className="brand-copy">
                <strong className="brand-name">CYBERSEVA</strong>
                <span className="brand-sub">Citizen cyber fraud response and recovery</span>
              </span>
            </a>
          </div>

          <div className="helpline-anchor" role="region" aria-label="Emergency helpline 1930">
            <PhoneCall size={16} strokeWidth={1.5} className="helpline-icon" />
            <div className="helpline-text">
              <span className="helpline-label">Financial fraud helpline</span>
              <span className="helpline-number mono">1930</span>
            </div>
            <span className="helpline-divider" aria-hidden="true" />
            <a
              className="helpline-link"
              href="https://cybercrime.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
            >
              cybercrime.gov.in
            </a>
          </div>
        </div>
      </div>

      <div className="app-shell">
        {menuOpen && (
          <>
            <div
              className="nav-backdrop"
              onClick={() => setMenuOpen(false)}
              aria-hidden="true"
            />
            <aside
              id="cyberseva-nav"
              className="rail open"
              aria-label="Portal navigation"
            >
          <div className="rail-header">
            <span className="rail-title">Navigation</span>
            <button
              type="button"
              className="btn ghost small"
              aria-label="Close navigation menu"
              onClick={() => {
                setMenuOpen(false);
                menuBtnRef.current?.focus();
              }}
            >
              <X size={16} strokeWidth={1.5} />
            </button>
          </div>
          <nav className="nav-box" aria-label="Modules">
            {grouped.map((entry, idx) => {
              if (entry.type === "group") {
                return (
                  <div key={`g-${idx}`} className="nav-grp">
                    {entry.label}
                  </div>
                );
              }
              const m = entry.module;
              const Icon = NAV_ICONS[m.id] || Home;
              const active = route === m.id;
              return (
                <a
                  key={m.id}
                  href={`#${m.id}`}
                  className={`nav-link${active ? " active" : ""}`}
                  aria-current={active ? "page" : undefined}
                  onClick={e => handleNavClick(e, m.id)}
                >
                  <span className="nav-icon-box">
                    <Icon size={16} strokeWidth={1.5} />
                  </span>
                  <span>{m.label}</span>
                </a>
              );
            })}
          </nav>

          <div className="sos-card">
            <div className="sos-head">
              <AlertTriangle size={16} strokeWidth={1.5} />
              <span>Golden Hour action</span>
            </div>
            <p className="sos-num mono">Call 1930</p>
            <p className="sos-desc">
              If money left your account, call 1930 immediately and notify your bank on the official card number.
            </p>
          </div>
            </aside>
          </>
        )}

        <main className="main-content">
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
                <strong>Synced from Incident Helpdesk:</strong>{" "}
                {incident.summaryText || "Using your reported conversation facts"}
              </span>
              <div className="row">
                <button
                  type="button"
                  className="btn ghost small"
                  onClick={() => navigate("companion")}
                >
                  Back to Helpdesk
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

          <footer className="session-footer" aria-label="Session privacy and disclaimer">
            <div className="session-footer-row">
              <div className="small muted">
                <strong>Browser-only session:</strong> No sign-in required. Incident details stay locally in your browser (<code>sessionStorage</code>) until you export them or clear your session.
              </div>
              <div className="row">
                {sessionNotice && (
                  <span className="small muted" role="status">{sessionNotice}</span>
                )}
                <button
                  type="button"
                  className="btn ghost small"
                  onClick={() => {
                    clearSessionData();
                    setSessionNotice("Session data cleared");
                    setTimeout(() => setSessionNotice(""), 2400);
                  }}
                >
                  <Trash2 size={16} strokeWidth={1.5} />
                  <span>Clear session data</span>
                </button>
                <button
                  type="button"
                  className="btn ghost small"
                  onClick={() => {
                    resetToDemo();
                    setSessionNotice("Sample demo loaded");
                    setTimeout(() => setSessionNotice(""), 2400);
                  }}
                >
                  <span>Load sample demo</span>
                </button>
              </div>
            </div>
            <p className="small muted">
              CyberSeva provides rule-based guidance and public Indian government reference sources. It does not replace police, courts, or lawyers, and cannot reverse transactions or guarantee fund recovery.
            </p>
          </footer>
        </main>
      </div>
    </>
  );
}
