# CYBERSEVA — Citizen Cyber Fraud Response & Recovery Portal

Modular React application for Indian citizen cyber fraud response, scam detection, evidence timeline mapping, recovery checklist & complaint drafting, second-scam protection, family safety network, scam simulator, and the **Conversational Cybercrime Response Companion** (`en-IN`, `hi-IN`, `kn-IN`).

## Running & Verifying

```bash
# Install dependencies
npm install

# Run the Vite development server (http://127.0.0.1:5173)
npm run dev

# Run the deterministic NLU, legal matching, and domain verification test suite
npm test

# Build production bundle into dist/
npm run build

# Serve the production build using the zero-dependency Node static server (http://127.0.0.1:8080)
npm start
```

## Architecture

- `src/data/govDatasets.js` — Official Indian cybercrime portals (`1930`, `cybercrime.gov.in`, `sancharsaathi.gov.in`, `cms.rbi.org.in`, `cert-in.org.in`, `112`), verified institution domains, and RBI/I4C scam typologies.
- `src/data/legalCorpus.js` — Informational references to IT Act 2000, Bharatiya Nyaya Sanhita (BNS) 2023, and RBI Customer Liability Circular (`RBI/2017-18/15`), with non-advisory disclaimers.
- `src/core/incidentState.js` — Incident state schema and Bengaluru sample demo dataset.
- `src/core/engine.js` — Deterministic multilingual NLU (`en`, `hi`, `kn`), risk triage, law matching, action plan builder, second-scam detector, and complaint draft generator.
- `src/core/companionEngine.js` — Multi-turn fact extraction, adaptive follow-up question engine, deterministic reply composer, and optional in-memory BYOK Gemini phrasing.
- `src/context/VictimContext.jsx` — React context synchronizing incident state, theme (`cyberseva-theme`), font scale (`A-` / `A` / `A+`), and hash routing across all modules.
- `src/components/` — `Shell`, `Overview`, `Companion`, `Analyzer`, `Journey`, `Verify`, `Timeline`, `Recovery`, `SecondScam`, `Family`, `Simulator`.
