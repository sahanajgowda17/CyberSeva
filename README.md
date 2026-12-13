# CYBERSEVA

**Beyond Scam Detection – Predict, Prevent, Intervene, Investigate & Recover**  
Built for **Hack for Social Cause 2027 (State-Level Screening)** — preserving every existing CyberSeva module while introducing the **Conversational Cybercrime Response Companion** (`#companion`) and persistent Light/Dark mode support.

> *Tell us what happened. Understand the threat. Know what to do next.*

---

## What Was Added & Improved

### New Flagship Feature: Conversational Cybercrime Response Companion (`#companion`)
1. **Conversational Incident Understanding & Slot-Filling NLU (`js/companion.js`, `js/engine.js`)**
   - Victims explain what happened naturally in plain language (or via browser speech-to-text in English `en-IN`, Hindi `hi-IN`, or Kannada `kn-IN`, plus Hinglish/Kanglish phrases).
   - Extracts scam typology, impersonated institution (banks, TRAI, CBI/Police, utilities/electricity), amounts (`₹`, `Rs`, `k`, `lakh`, `cr`), elapsed time, phone numbers, UPI IDs, suspicious URLs, remote-access/APK apps (`AnyDesk`, `QuickSupport`, `TeamViewer`, `RustDesk`, `.apk`), transaction UTRs, compromised credentials (with per-clause negation handling), and actions already taken.
2. **Adaptive Follow-up Question Engine**
   - Asks only the highest-priority missing question relevant to the reported scenario (with one-tap quick replies for distressed users).
3. **Incident Explanation Engine (Facts vs. Possibilities)**
   - Strictly separates **Confirmed by You (Reported Facts)** from **System Possibilities & Modus Operandi** and **What to Avoid Doing**.
4. **Transparent Victim Risk & Urgency Assessment**
   - Evaluates financial loss, Golden Hour (`1930` CFCFRMS window), RBI 3-working-day liability window (`DBR.No.Leg.BC.78/09.07.005/2017-18`), credential exposure, APK/screen-share device compromise, ID document exposure, and coercion/threats.
5. **Personalized Action Plan & Police/Complaint Navigator**
   - Generates ordered steps (`Do immediately`, `Today`, `Stay alert`) with rationale and direct links to official portals (`1930`, `cybercrime.gov.in`, `sancharsaathi.gov.in`, `cms.rbi.org.in`, `cert-in.org.in`, `112`).
6. **Verified Indian Cyber Law Guidance Engine (`data/legal-corpus.js`)**
   - Matches potentially relevant provisions from **Information Technology Act, 2000** (Sections 43, 66, 66C, 66D, 66E, 67), **Bharatiya Nyaya Sanhita (BNS), 2023** (Sections 308, 318, 319, 336, 340, 351), and **RBI Master Circular RBI/2017-18/15**.
   - Shows supporting confirmed facts, missing facts to check, official India Code / RBI links, and mandatory non-advisory legal disclaimers.
7. **Editable Evidence Summary & Complaint Draft**
   - Victims can inline-edit extracted dates, amounts, UTRs, numbers, and URLs, edit the complaint draft, copy it, or export `.txt` / `.json`.
8. **Unified Cross-Module Sync (`js/state.js`)**
   - Incident facts sync automatically across **Trust Verification**, **Evidence Timeline**, **Recovery Assistant**, **Second-Scam Protection**, and **Family Safety Network** (with explicit consent).

### Preserved Existing Modules
All original CyberSeva modules remain intact and fully functional, including the 6-step Guided Demo:
- Overview & Guided Demo (`#overview`)
- Scam & Intent Analyzer (`#analyze`) — EN / HI / KN support
- Scam Journey Predictor (`#journey`)
- Trust Verification Assistant (`#verify`) — expanded verified Indian directory
- Scam Chain Mapper & Evidence Timeline (`#timeline`)
- Recovery Assistant (`#recovery`)
- Second-Scam Protection (`#second`)
- Family Cyber Safety Network + Senior Citizen Simple View (`#family`)
- Scam Awareness Simulator (`#simulate`)

---

## Official Government Sources & Datasets Used

- **National Cyber Crime Reporting Portal (NCRP) & 1930 Helpline (I4C, MHA):** `https://cybercrime.gov.in/`
- **DoT Sanchar Saathi — Chakshu Fraud Reporting Portal:** `https://sancharsaathi.gov.in/`
- **RBI BE(A)WARE Booklet on Modus Operandi of Financial Fraudsters:** `https://rbidocs.rbi.org.in/rdocs/content/pdfs/BEAWARE07032022.pdf`
- **RBI Customer Liability Circular (`DBR.No.Leg.BC.78/09.07.005/2017-18`) & CMS:** `https://www.rbi.org.in/` · `https://cms.rbi.org.in/`
- **India Code (IT Act 2000 & Bharatiya Nyaya Sanhita 2023):** `https://www.indiacode.nic.in/`
- **CERT-In:** `https://www.cert-in.org.in/`
- **Press Information Bureau (MHA / I4C 1930 CFCFRMS statistics):** `https://pib.gov.in/`

---

## Hybrid AI & Implementation Transparency

- **Default Mode (Offline-Ready, Zero Cost):** Uses deterministic multi-turn NLU, pattern rules, and structured Indian government/legal datasets directly in the browser. No fake LLM calls are made.
- **Voice Input:** Uses the browser's native Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition` in Chrome/Edge). Gracefully falls back to text input if unsupported.
- **Optional Gemini API Mode (BYOK):** Users can optionally provide a Google AI Studio Gemini API key (`gemini-2.5-flash`) inside the Companion settings panel for conversational phrasing while deterministic rules strictly enforce all Indian laws, `1930`, and official portal links.

---

## Setup & Testing

### Option 1: Run via Local Node.js Server (Recommended)
```bash
node server.js
```
Open `http://127.0.0.1:8080` in Chrome or Edge (required for Web Speech API voice input).

### Option 2: Open Directly
Double-click `index.html` in your browser (works over `file://` with zero build step).

### UI & Accessibility Highlights
- Indian e-Governance civic interface with **Light / Dark mode** toggle (`localStorage`-persisted) and font scaling (`A-`, `A`, `A+`).
- Responsive desktop & mobile layouts.

### Run Automated Verification Suite (8 tests)
```bash
node tests/verify.js
```
