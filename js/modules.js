/* Existing CyberSeva Modules + Unified VictimState Synchronization */
(function(global){
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const E = global.CYBERSEVA_ENGINE;
  const D = global.CYBERSEVA_DATA;
  const esc = E.esc;

  const LV = { critical: "Critical", high: "High", medium: "Medium", low: "Low" };
  const RANK = { low: 0, medium: 1, high: 2, critical: 3 };
  const pill = l => '<span class="pill lv-' + l + '">' + LV[l] + "</span>";

  function flash(btn, msg){
    const o = btn.dataset.o || btn.textContent;
    btn.dataset.o = o;
    btn.textContent = msg;
    setTimeout(() => { btn.textContent = o; }, 1600);
  }

  async function copyText(text, btn, pre){
    try {
      await navigator.clipboard.writeText(text);
      flash(btn, "Copied");
    } catch (e) {
      if (pre) {
        const r = document.createRange();
        r.selectNodeContents(pre);
        const s = getSelection();
        s.removeAllRanges();
        s.addRange(r);
      }
      flash(btn, "Selected, press copy");
    }
  }

  /* ============ Shell & Navigation ============ */
  const MODS = [
    { id: "overview", label: "Home", group: "" },
    { id: "companion", label: "Incident Helpdesk", group: "Guided Helpdesk" },
    { id: "analyze", label: "Scam and intent analyzer", group: "Before and during" },
    { id: "journey", label: "Scam journey predictor", group: "Before and during" },
    { id: "verify", label: "Trust verification", group: "Before and during" },
    { id: "timeline", label: "Evidence timeline", group: "After" },
    { id: "recovery", label: "Recovery assistant", group: "After" },
    { id: "second", label: "Second-scam protection", group: "Beyond" },
    { id: "family", label: "Family safety", group: "Beyond" },
    { id: "simulate", label: "Scam simulator", group: "Beyond" }
  ];
  const DEMO = ["analyze", "companion", "timeline", "recovery", "second"];
  const DEMO_LABEL = { analyze: "Detect", companion: "AI Helpdesk", timeline: "Investigate", recovery: "Recover", second: "Second-Scam Shield" };
  const S = { demo: false };
  const label = id => MODS.find(m => m.id === id).label;

  function buildShell(){
    let h = "", g = null;
    MODS.forEach(m => {
      if (m.id === "overview") return;
      if (m.group && m.group !== g) {
        h += '<div class="grp">' + m.group + "</div>";
        g = m.group;
      }
      h += '<a href="#' + m.id + '" data-id="' + m.id + '">' + m.label + "</a>";
    });
    $("#nav").innerHTML = h;

    $("#lifeGrid").innerHTML = [
      ["Before and during fraud", "Detect, predict, verify, intervene.", ["analyze", "journey", "verify"], ["Read the requested action and the tactics.", "Place the call on the scam journey and predict the next step.", "Check who is really contacting you."], "blue-top"],
      ["After fraud", "Investigate, report, recover.", ["timeline", "recovery"], ["Rebuild the incident from your evidence.", "Get a prioritized plan, a complaint draft and reminders."], "saffron-top"],
      ["Beyond fraud", "Protect, educate, prevent repeat harm.", ["second", "family", "simulate"], ["Spot fake recovery agents and refund offers.", "Ask family for help, with consent.", "Practice on realistic scams."], "green-top"]
    ].map(c =>
      '<div class="card life ' + c[4] + '"><h2>' + c[0] + '</h2><p class="muted small" style="margin:4px 0 8px">' + c[1] + "</p>" +
      c[2].map((id, i) => '<a class="item" href="#' + id + '"><b>' + label(id) + '</b><span class="small muted">' + c[3][i] + "</span></a>").join("") +
      "</div>"
    ).join("");

    // Render National Context Dataset card on Overview
    const ctxEl = $("#overviewContext");
    if (ctxEl && D.NATIONAL_CONTEXT) {
      ctxEl.innerHTML =
        '<div class="risk-top"><h2>Grounded in Official Indian Cyber Fraud Frameworks</h2><span class="chip">Verified Gov Sources</span></div>' +
        '<ul class="plain small">' + D.NATIONAL_CONTEXT.notes.map(n => "<li>" + esc(n) + "</li>").join("") + "</ul>" +
        '<div class="row small">' +
          '<a class="chip" href="https://cybercrime.gov.in/" target="_blank" rel="noopener">cybercrime.gov.in (I4C / MHA)</a>' +
          '<a class="chip" href="https://sancharsaathi.gov.in/" target="_blank" rel="noopener">sancharsaathi.gov.in (DoT Chakshu)</a>' +
          '<a class="chip" href="https://rbidocs.rbi.org.in/rdocs/content/pdfs/BEAWARE07032022.pdf" target="_blank" rel="noopener">RBI BE(A)WARE Booklet</a>' +
          '<a class="chip" href="https://www.indiacode.nic.in/" target="_blank" rel="noopener">India Code (IT Act &amp; BNS 2023)</a>' +
        "</div>";
    }
    renderDashboard();
  }

  function renderDashboard(){
    const box = $("#dashMetrics");
    if (!box || !global.VictimState) return;
    const vs = global.VictimState.get();
    const inc = vs.incident;
    const risk = E.assessVictimRisk(inc);
    const cat = D.SCAM_TYPOLOGIES[inc.primaryCategory];
    const plan = E.buildActionPlan(inc);
    const doneCount = plan.filter(x => R.done[x.id]).length;
    const isDemo = !vs.companionSynced && inc.source === "demo";

    const exposures = [];
    if (inc.sharedItems.otp) exposures.push("OTP");
    if (inc.sharedItems.upiPin) exposures.push("UPI PIN");
    if (inc.sharedItems.apk || inc.sharedItems.screenShare) exposures.push("Remote App/APK");
    if (inc.sharedItems.docs) exposures.push("ID Docs");
    if (inc.sharedItems.clickedLink) exposures.push("Phishing Link");
    if (inc.threats) exposures.push("Coercion");

    const evs = (inc.reportedEvents || []).slice(-3).reverse();
    const hasTriage = Boolean(vs.companionSynced || inc.rawNarrative || inc.amountLost > 0);
    const hasTimeline = (inc.reportedEvents || []).length > 0;

    box.innerHTML =
      '<div class="card stack">' +
        '<div class="risk-top"><div><span class="label">Live Protection Overview</span><h2>Current Incident Status &amp; Threat Summary</h2></div>' +
          '<span class="chip">' + (isDemo ? "Simulated Demo Case (Bengaluru)" : "Active User Session Data") + "</span></div>" +
        '<div class="kpi-grid">' +
          '<div class="kpi-card lv-' + risk.level + '"><span class="label">Risk Level</span><div class="kpi-val">' + LV[risk.level].toUpperCase() + '</div><div class="kpi-sub">Triage score: ' + risk.score + ' / 100</div></div>' +
          '<div class="kpi-card lv-' + (inc.amountLost > 0 ? "critical" : "medium") + '"><span class="label">Financial &amp; Data Impact</span><div class="kpi-val">' + (inc.amountLost > 0 ? "₹" + Number(inc.amountLost).toLocaleString("en-IN") : "₹0 lost") + '</div><div class="kpi-sub">' + esc(exposures.length ? exposures.join(", ") : "No credential loss logged") + '</div></div>' +
          '<div class="kpi-card lv-' + (hasTimeline ? "high" : "low") + '"><span class="label">Evidence Logged</span><div class="kpi-val">' + (inc.reportedEvents || []).length + ' events</div><div class="kpi-sub">' + esc(cat ? cat.label : "No incident logged") + '</div></div>' +
          '<div class="kpi-card lv-low"><span class="label">Recovery Progress</span><div class="kpi-val">' + doneCount + ' of ' + plan.length + '</div><div class="kpi-sub"><a href="#recovery">Open checklist &amp; draft</a></div></div>' +
        "</div>" +
        '<div class="grid2" style="gap:14px">' +
          '<div class="card flat stack">' +
            '<div class="risk-top"><h3>Recent Suspicious Activity</h3><a class="small" href="#timeline">View full timeline</a></div>' +
            (evs.length
              ? evs.map(ev => '<div class="act-row"><div><div class="small"><b>' + esc(ev.type || "Event") + '</b> · ' + esc(ev.from || "Source") + '</div><div class="small muted">' + esc(ev.text.length > 95 ? ev.text.slice(0, 95) + "…" : ev.text) + '</div></div><span class="chip">' + esc(ev.time || "Day " + (ev.day || 1)) + '</span></div>').join("")
              : '<p class="small muted">No suspicious activity recorded yet.</p>') +
          "</div>" +
          '<div class="card flat stack">' +
            '<div class="risk-top"><h3>Response Workflow Status</h3><a class="small" href="#companion">Continue in Helpdesk</a></div>' +
            '<div class="stage-bar">' +
              '<a class="stage-step on" href="#analyze" style="text-decoration:none;color:inherit"><b>1. Detect</b>Analyze message &amp; URL</a>' +
              '<a class="stage-step' + (hasTriage ? " on" : "") + '" href="#companion" style="text-decoration:none;color:inherit"><b>2. Helpdesk</b>Triage, laws &amp; Q&amp;A</a>' +
              '<a class="stage-step' + (hasTimeline ? " on" : "") + '" href="#timeline" style="text-decoration:none;color:inherit"><b>3. Investigate</b>Evidence &amp; chain</a>' +
              '<a class="stage-step' + (plan.length ? " on" : "") + '" href="#recovery" style="text-decoration:none;color:inherit"><b>4. Recover</b>1930, draft &amp; shield</a>' +
            "</div>" +
            '<p class="small muted">Clearly distinguishes simulated sample case data from live entries made in CyberSeva.</p>' +
          "</div>" +
        "</div>" +
      "</div>";
  }

  function currentId(){
    const id = (location.hash || "#overview").slice(1);
    return MODS.some(m => m.id === id) ? id : "overview";
  }

  function route(){
    const id = currentId();
    $$(".mod").forEach(s => { s.hidden = (s.id !== "m-" + id); });
    $$("#nav a, #topNav a").forEach(a => a.setAttribute("aria-current", a.dataset.id === id ? "page" : "false"));
    renderDemoBar(id);
    renderSyncBanner();
    if (id === "overview") renderDashboard();
    const a = $('#topNav a[aria-current="page"]');
    if (a && a.scrollIntoView && innerWidth <= 960) a.scrollIntoView({ inline: "center", block: "nearest" });
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function renderDemoBar(id){
    const bar = $("#demobar");
    const i = DEMO.indexOf(id);
    if (!S.demo || i < 0) { bar.hidden = true; return; }
    bar.hidden = false;
    bar.innerHTML =
      '<div class="steps">' + DEMO.map((d, j) => '<span class="st' + (j === i ? " on" : j < i ? " done" : "") + '">' + (j + 1) + ". " + DEMO_LABEL[d] + "</span>").join("") + "</div>" +
      '<button id="dBack"' + (i === 0 ? " disabled" : "") + '>Back</button><button class="go" id="dNext">' + (i === DEMO.length - 1 ? "Finish demo" : "Next step") + '</button><button id="dExit">Exit</button>';
    $("#dBack").onclick = () => { location.hash = DEMO[i - 1]; };
    $("#dNext").onclick = () => {
      if (i === DEMO.length - 1) { S.demo = false; location.hash = "overview"; return; }
      const nxt = DEMO[i + 1];
      if (id === "analyze" && nxt === "companion" && $("#anaText") && $("#anaText").value.trim() && global.CyberSevaCompanion && global.CyberSevaCompanion.ingestExternalText) {
        global.CyberSevaCompanion.ingestExternalText($("#anaText").value.trim());
        return;
      }
      location.hash = nxt;
    };
    $("#dExit").onclick = () => { S.demo = false; renderDemoBar(id); };
  }

  function renderSyncBanner(){
    const vs = global.VictimState.get();
    const el = $("#syncBanner");
    if (!el) return;
    const id = currentId();
    const showOn = ["analyze", "verify", "timeline", "recovery", "second", "family"].includes(id);
    if (!vs.companionSynced || !showOn) { el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML =
      '<span class="small"><b>Synced from CyberSeva Incident Helpdesk:</b> ' + esc(vs.incident.summaryText || "Using your reported conversation facts") + '</span>' +
      '<div class="row"><a class="btn ghost small" href="#companion">Back to Helpdesk</a><button type="button" class="btn ghost small" id="resetDemoBtn">Load sample demo instead</button></div>';
    $("#resetDemoBtn").onclick = () => { global.VictimState.resetToDemo(); };
  }

  /* ============ 1. Scam Analyzer ============ */
  const SAMPLES = [
    { k: "Bank KYC SMS", t: "Dear customer, your SBI KYC expires today. Your account will be blocked in 10 minutes. Update immediately or tell me your OTP: http://sbi-kyc-update.in/login" },
    { k: "Bank OTP call", t: "Hello sir, I am calling from SBI security department. Your account will be blocked in 10 minutes. Tell me the OTP you just received to verify your account." },
    { k: "Kannada-English", t: "Nimma bank account block agutte, OTP heli. Your KYC expire aagide, immediately update madi." },
    { k: "Hindi-English", t: "Aapka account band ho jayega. Turant OTP share kijiye aur is link se app install karein: http://sbi-kyc-help.in/app.apk" },
    { k: "UPI refund", t: "Sir, you have a refund of ₹2,000 pending. Scan the QR code and enter your UPI PIN to receive it." },
    { k: "Digital arrest", t: "This is Inspector Verma from Mumbai Crime Branch. A parcel in your name with illegal items was found by customs. You are under digital arrest. Stay on video call, do not tell anyone, and transfer ₹50,000 for clearance." },
    { k: "Genuine OTP SMS", t: "482913 is your OTP for a payment of ₹450 at Amazon. Do not share it with anyone, including bank staff." }
  ];
  const I18N = {
    en: { otp: "Never share an OTP. No bank or agency asks for it.", upipin: "The UPI PIN is only for sending money, never for receiving it.", apk: "Do not install apps from a caller or a link.", screen: "Do not share your screen with someone who contacted you.", qr: "You never need to scan a QR code to receive money.", transfer: "Do not send money to someone you cannot verify.", docs: "Do not send Aadhaar or PAN photos to a stranger.", none: "No scam pattern found. Stay careful anyway.", call: "Call your bank on the number on your card. If money is gone, call 1930." },
    hi: { otp: "OTP किसी को न बताएं। कोई बैंक या विभाग इसे नहीं मांगता।", upipin: "UPI PIN सिर्फ पैसे भेजने के लिए है, पैसे पाने के लिए नहीं।", apk: "फोन करने वाले या किसी लिंक से ऐप इंस्टॉल न करें।", screen: "अनजान व्यक्ति के साथ अपनी स्क्रीन शेयर न करें।", qr: "पैसे पाने के लिए QR स्कैन करने की ज़रूरत नहीं होती।", transfer: "जिसे आप जांच नहीं सकते, उसे पैसे न भेजें।", docs: "आधार या पैन की फोटो अनजान व्यक्ति को न भेजें।", none: "कोई ठगी का पैटर्न नहीं मिला। फिर भी सावधान रहें।", call: "बैंक को कार्ड के पीछे लिखे नंबर पर कॉल करें। पैसे कट गए हों तो 1930 पर कॉल करें।" },
    kn: { otp: "OTP ಯಾರಿಗೂ ಹೇಳಬೇಡಿ. ಯಾವ ಬ್ಯಾಂಕ್ ಅಥವಾ ಇಲಾಖೆಯೂ ಕೇಳುವುದಿಲ್ಲ.", upipin: "UPI PIN ಹಣ ಕಳುಹಿಸಲು ಮಾತ್ರ, ಹಣ ಪಡೆಯಲು ಅಲ್ಲ.", apk: "ಕರೆ ಮಾಡಿದವರು ಅಥವಾ ಲಿಂಕ್‌ನಿಂದ ಆ್ಯಪ್ ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಬೇಡಿ.", screen: "ಅಪರಿಚಿತರೊಂದಿಗೆ ನಿಮ್ಮ ಸ್ಕ್ರೀನ್ ಶೇರ್ ಮಾಡಬೇಡಿ.", qr: "ಹಣ ಪಡೆಯಲು QR ಸ್ಕ್ಯಾನ್ ಮಾಡುವ ಅಗತ್ಯವಿಲ್ಲ.", transfer: "ಪರಿಶೀಲಿಸಲಾಗದವರಿಗೆ ಹಣ ಕಳುಹಿಸಬೇಡಿ.", docs: "ಆಧಾರ್ ಅಥವಾ ಪ್ಯಾನ್ ಫೋಟೋವನ್ನು ಅಪರಿಚಿತರಿಗೆ ಕಳುಹಿಸಬೇಡಿ.", none: "ಯಾವುದೇ ವಂಚನೆಯ ಲಕ್ಷಣ ಕಂಡುಬಂದಿಲ್ಲ. ಆದರೂ ಎಚ್ಚರಿಕೆಯಿಂದಿರಿ.", call: "ಕಾರ್ಡ್ ಹಿಂಭಾಗದ ಸಂಖ್ಯೆಗೆ ಬ್ಯಾಂಕ್‌ಗೆ ಕರೆ ಮಾಡಿ. ಹಣ ಹೋಗಿದ್ದರೆ 1930 ಗೆ ಕರೆ ಮಾಡಿ." }
  };
  const A = { lang: "en" };

  function initAnalyzer(){
    $("#samples").innerHTML = SAMPLES.map((s, i) => '<button class="chip-btn" data-i="' + i + '">' + s.k + "</button>").join("") +
      '<button class="chip-btn" id="anaFromCompanion" hidden>Use Companion incident</button>';
    $("#samples").onclick = e => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.id === "anaFromCompanion") {
        const inc = global.VictimState.get().incident;
        $("#anaText").value = inc.rawNarrative || inc.summaryText || "";
        runAnalyze();
        return;
      }
      $("#anaText").value = SAMPLES[+b.dataset.i].t;
      runAnalyze();
    };
    $("#anaGo").onclick = () => runAnalyze(true);
    const clr = $("#anaClear");
    if (clr) {
      clr.onclick = () => {
        $("#anaText").value = "";
        const err = $("#anaErr");
        if (err) { err.hidden = true; err.textContent = ""; }
        $("#anaOut").innerHTML = '<div class="card stack"><p class="muted">Input cleared. Paste another message, SMS, or call transcript on the left, or pick a sample scenario.</p></div>';
        $("#anaText").focus();
      };
    }
    $("#anaText").value = SAMPLES[0].t;
  }

  function runAnalyze(fromUserClick){
    const raw = $("#anaText").value.trim();
    const out = $("#anaOut");
    const err = $("#anaErr");
    if (!raw) {
      if (fromUserClick && err) {
        err.hidden = false;
        err.textContent = "Please paste a suspicious message or choose one of the sample scenarios above.";
      }
      out.innerHTML = '<div class="card"><p class="muted">Paste a message or choose a sample to see the analysis.</p></div>';
      return;
    }
    if (err) { err.hidden = true; err.textContent = ""; }
    const a = E.analyze(raw);
    const acts = a.actions.map(k => '<span class="chip act">' + E.ACTIONS[k].label + "</span>").join(" ") || '<span class="muted small">None found</span>';
    const tacs = a.tactics.map(k => '<span class="chip tac">' + E.TACTICS[k].label + "</span>").join(" ") || '<span class="muted small">None found</span>';
    const signs = a.tactics.map(k => E.TACTICS[k].sign);
    a.actions.forEach(k => signs.push("Asks you to <b>" + E.ACTIONS[k].label.toLowerCase() + "</b>. Risk: " + E.ACTIONS[k].risk.toLowerCase() + "."));
    if (a.link) signs.push("Contains a link (" + esc(a.link.length > 46 ? a.link.slice(0, 46) + "…" : a.link) + "). Open official sites by typing the address yourself, never from a message.");
    const safe = a.actions.length ? E.ACTIONS[a.actions[0]].safe : (a.level === "low" ? "No scam pattern found. This is a rule-based check, so stay careful with anything unexpected." : "Do not click or reply. Check the claim in the official app or website that you open yourself.");
    const showGloss = a.lang !== "English";
    const scoreFormula = a.score === 0
      ? "0 manipulation tactics and 0 risky action requests detected."
      : a.tactics.length + " tactic(s) × 12 pts + " + a.actions.length + " requested action(s)" +
        (a.tactics.includes("impersonation") && (a.tactics.includes("urgency") || a.tactics.includes("fear")) ? " + 15 pts combined pressure boost" : "") + " (capped at 100).";

    out.innerHTML =
      '<div class="card stack lv-' + a.level + '"><div class="risk-top"><div><span class="label">Suspected category</span><h2>' + a.category + "</h2></div>" + pill(a.level) + "</div>" +
      '<div><div class="meter" role="img" aria-label="Risk score ' + a.score + ' of 100"><span style="width:' + Math.max(a.score, 3) + '%"></span></div><div class="row small muted" style="justify-content:space-between;margin-top:4px"><span>Score basis: ' + esc(scoreFormula) + '</span><span class="mono">' + a.score + " / 100</span></div></div>" +
      '<div class="quote">' + E.highlight(raw) + "</div>" +
      '<div><span class="label">Action the sender wants</span><div class="row">' + acts + "</div></div>" +
      '<div><span class="label">Tactics detected</span><div class="row">' + tacs + "</div></div>" +
      (showGloss ? '<div class="dashed small"><span class="label">Language: ' + a.lang + " (rough normalised reading)</span>" + esc(E.gloss(raw)) + "</div>" : "") +
      (a.score >= 10 || a.link
        ? '<div class="row" style="border-top:1px solid var(--line);padding-top:10px"><button type="button" class="btn saffron" id="anaEscalateBtn">Open in Incident Helpdesk &amp; Log Evidence</button><a class="btn ghost" href="#verify">Verify Sender / Link</a></div>'
        : "") + "</div>" +
      (signs.length ? '<div class="card stack"><h2>Warning signs</h2><ul class="plain">' + signs.map(s => "<li>" + s + "</li>").join("") + "</ul></div>" : "") +
      '<div class="callout lv-low" style="--lv:var(--ok);--lv-soft:var(--ok-soft)"><b>What to do</b>' + safe + "</div>" +
      '<div class="card stack"><div class="risk-top"><h2>In your language</h2><div class="seg" id="langSeg" role="group" aria-label="Language"><button data-l="en">English</button><button data-l="hi" lang="hi">हिन्दी</button><button data-l="kn" lang="kn">ಕನ್ನಡ</button></div></div><div class="lang-box" id="langBox" aria-live="polite"></div></div>';

    const escBtn = $("#anaEscalateBtn");
    if (escBtn && global.CyberSevaCompanion && global.CyberSevaCompanion.ingestExternalText) {
      escBtn.onclick = () => { global.CyberSevaCompanion.ingestExternalText(raw); };
    }

    const paint = () => {
      $$("#langSeg button").forEach(b => b.setAttribute("aria-pressed", b.dataset.l === A.lang));
      const d = I18N[A.lang];
      const parts = a.actions.length ? a.actions.slice(0, 3).map(k => d[k]).concat(d.call) : [a.level === "low" ? d.none : d.call];
      const box = $("#langBox");
      box.lang = A.lang;
      box.innerHTML = parts.map(p => "<p>" + p + "</p>").join("");
    };
    $("#langSeg").onclick = e => { const b = e.target.closest("button"); if (!b) return; A.lang = b.dataset.l; paint(); };
    paint();
  }

  /* ============ 2. Scam Journey Predictor ============ */
  const JM = [
    { who: "caller", text: "Hello sir, I am calling from SBI security department. We noticed suspicious activity on your account." },
    { who: "caller", text: "Your account will be blocked within 10 minutes unless you complete verification now." },
    { who: "caller", text: "Please tell me the OTP you just received so I can verify your account." },
    { who: "you", text: "This feels strange. Can I call the bank back instead?" },
    { who: "caller", text: "There is no time, sir. Install QuickSupport from this link and do not disconnect the call." },
    { who: "caller", text: "Now enter your UPI PIN to cancel the unauthorised ₹9,800 debit." }
  ];
  const STAGES = ["Impersonation", "Fear or urgency", "Credential request", "Remote access or payment", "Pressure to complete", "Follow-up exploitation"];
  const PRED = {
    1: "Expect fear or urgency next, such as a warning that your account will be blocked.",
    2: "Expect a request for an OTP, PIN or document, with the clock running.",
    3: "Expect a payment authorisation, a remote-access app or a request for banking credentials.",
    4: "Expect pressure to stay on the line and finish the payment before you can check.",
    5: "Expect follow-up exploitation. If money leaves your account, someone may offer to recover it for a fee."
  };
  const J = { n: 2, fresh: true };

  function stagesOf(a){
    const s = [];
    if (a.tactics.includes("impersonation")) s.push(1);
    if (a.tactics.includes("urgency") || a.tactics.includes("fear")) s.push(2);
    if (["otp", "upipin", "docs"].some(k => a.actions.includes(k))) s.push(3);
    if (["apk", "screen", "qr", "transfer"].some(k => a.actions.includes(k))) s.push(4);
    if (a.tactics.includes("secrecy")) s.push(5);
    return s;
  }
  function firstHigh(fn){
    for (let i = 0; i < JM.length; i++) {
      if (JM[i].who !== "caller") continue;
      if (RANK[fn(i).level] >= 2) return i + 1;
    }
    return null;
  }
  const baseHigh = firstHigh(i => E.analyze(JM[i].text));
  const seqHigh = firstHigh(i => E.analyze(JM.slice(0, i + 1).filter(m => m.who === "caller").map(m => m.text).join(" ")));

  function renderJourney(){
    const shown = JM.slice(0, J.n);
    $("#jChat").innerHTML = shown.map((m, i) => {
      let chips = "";
      if (m.who === "caller") {
        const a = E.analyze(m.text);
        chips = a.tactics.map(k => '<span class="chip tac">' + E.TACTICS[k].label + "</span>").concat(a.actions.map(k => '<span class="chip act">' + E.ACTIONS[k].label + "</span>")).join("");
      }
      return '<div class="msg ' + m.who + (i === J.n - 1 && !J.fresh ? " new" : "") + '"><div class="who">' + (m.who === "caller" ? "Caller · message " + (i + 1) : "You") + "</div>" + esc(m.text) + (chips ? '<div class="chips">' + chips + "</div>" : "") + "</div>";
    }).join("");
    const seen = new Set();
    shown.forEach(m => { if (m.who === "caller") stagesOf(E.analyze(m.text)).forEach(s => seen.add(s)); });
    const hi = seen.size ? Math.max(...seen) : 0;
    const lvl = hi >= 3 ? "critical" : hi === 2 ? "high" : hi === 1 ? "medium" : "low";
    const next = hi && hi < 6 ? hi + 1 : 0;
    const interv = hi >= 3
      ? { l: "critical", h: "Stop now", b: "End the call. Do not share the OTP, install anything or enter a PIN. Call your bank on the number printed on your card. If money has left your account, call 1930." }
      : hi === 2
        ? { l: "high", h: "Pause and verify", b: "A real bank does not threaten you with a deadline. Hang up and call the bank yourself." }
        : hi === 1
          ? { l: "medium", h: "Be careful", b: "You cannot confirm who this is. Do not share anything. Offer to call back on an official number." }
          : null;

    $("#jOut").innerHTML =
      '<div class="card stack lv-' + lvl + '"><div class="risk-top"><div><span class="label">Journey risk</span><h2>' + (hi ? "Stage " + hi + ": " + STAGES[hi - 1] : "No stage yet") + "</h2></div>" + pill(lvl) + "</div>" +
      '<div class="stack" style="gap:4px">' + STAGES.map((s, i) => { const n = i + 1; const c = seen.has(n) ? "seen" : n === next ? "next" : ""; return '<div class="stage ' + c + '"><i>' + n + "</i><span>" + s + '</span><span class="t">' + (seen.has(n) ? "seen" : n === next ? "predicted" : "") + "</span></div>"; }).join("") + "</div></div>" +
      (next ? '<div class="dashed stack" style="gap:6px"><span class="label">Prediction for the next move</span><p>' + PRED[hi] + '</p><p class="small muted">An estimate from the detected pattern, not a verified fact.</p></div>' : "") +
      (interv ? '<div class="callout lv-' + interv.l + '"><b>' + interv.h + "</b>" + interv.b + "</div>" : "") +
      '<div class="card stack"><h2>Why read the whole sequence?</h2><div class="compare"><div><span class="label">One message at a time</span><b>' + (baseHigh ? "High at message " + baseHigh : "Never high") + '</b></div><div><span class="label">Whole conversation</span><b>' + (seqHigh ? "High at message " + seqHigh : "Never high") + "</b></div></div>" +
      '<p class="small muted">On this one sample call, reading the conversation as a sequence warns one message sooner. A fair test needs a labelled dataset and baseline models. Treat this as an illustration.</p></div>';
    $("#jNext").disabled = J.n >= JM.length;
    J.fresh = false;
  }

  function initJourney(){
    $("#jNext").onclick = () => { if (J.n < JM.length) { J.n++; renderJourney(); } };
    $("#jReset").onclick = () => { J.n = 1; J.fresh = true; renderJourney(); };
    renderJourney();
  }

  /* ============ 3. Trust Verification ============ */
  const ASK = {
    otp: ["Share an OTP", "No bank, agency or company needs your OTP from you."],
    pin: ["Enter a PIN or password", "A PIN is only for you to approve your own payments."],
    money: ["Send or deposit money", "Genuine bodies do not collect money to close a case, release a parcel or clear a refund over a call."],
    app: ["Install an app", "Remote-access and APK installs are how phones get taken over."],
    link: ["Open a link", "Links in messages can be look-alikes. Type official addresses yourself."]
  };

  function initVerify(){
    const DIR = D.OFFICIAL_DIRECTORY;
    $("#vOrg").innerHTML = Object.keys(DIR).map(k => '<option value="' + k + '">' + esc(DIR[k].name) + "</option>").join("");
    $("#vAsk").innerHTML = Object.keys(ASK).map(k => '<label><input type="checkbox" value="' + k + '"' + (k === "otp" || k === "link" ? " checked" : "") + ' style="accent-color:var(--accent)">' + ASK[k][0] + "</label>").join("");
    $("#dirTable").innerHTML = "<thead><tr><th>Organisation</th><th>Official websites</th><th>Official verification rule</th><th>Source</th></tr></thead><tbody>" +
      Object.values(DIR).map(d => "<tr><td><b>" + esc(d.name) + '</b></td><td class="mono">' + esc(d.domains.join(", ")) + "</td><td>" + esc(d.officialHelpline || "") + "</td><td>Official website</td></tr>").join("") +
      "</tbody>";
    ["#vOrg", "#vCh", "#vAsk", "#vDom"].forEach(s => {
      $(s).addEventListener("input", renderVerify);
      $(s).addEventListener("change", renderVerify);
    });
    renderVerify();
  }

  function renderVerify(){
    const DIR = D.OFFICIAL_DIRECTORY;
    const org = DIR[$("#vOrg").value] || DIR.sbi;
    const ch = $("#vCh").value;
    const asks = $$("#vAsk input:checked").map(i => i.value);
    const chn = {
      call: "A caller ID can be faked, so the number you see proves nothing.",
      sms: "Sender names on messages can be imitated and can appear inside genuine message threads.",
      wa: "Anyone can use a bank’s logo and name as a WhatsApp profile.",
      mail: "Display names and logos in email are easy to copy."
    }[ch];
    const dc = $("#vDom").value ? E.domainCheck($("#vDom").value, org) : null;
    let dHtml = "";
    if (dc) {
      const m = {
        match: ["low", "Matches the verified directory", "This address is listed for " + org.name + ". Still, open it by typing it yourself rather than from a link."],
        match_other: ["medium", "Matches " + (dc.orgName || "another official entity"), "This address belongs to " + (dc.orgName || "another listed body") + ", not " + org.name + "."],
        lookalike: ["critical", "Look-alike address", "It contains keywords of " + org.name + " but is not one of its official addresses (" + org.domains.join(", ") + "). Do not open it."],
        suspicious_pattern: ["critical", "High-risk scam URL pattern", "This link matches known phishing/APK lure patterns (e.g., fake KYC, URL shortener, or .apk). Do not open it."],
        unknown: ["high", "Not in the verified directory", "It is not an official address listed for " + org.name + ". Treat it as unverified."]
      }[dc.state];
      dHtml = '<div class="callout lv-' + m[0] + '"><b>' + m[1] + ': <span class="mono">' + esc(dc.d) + "</span></b>" + m[2] + "</div>";
    }
    $("#vOut").innerHTML =
      '<div class="card stack lv-high"><div class="risk-top"><div><span class="label">Identity of the contact</span><h2>Not verified</h2></div>' + pill("high") + "</div>" +
      "<p>Nothing you have told us can confirm that this person works for " + esc(org.name) + ". " + chn + "</p>" +
      (asks.length ? '<div><span class="label">Red flags in what they asked</span><ul class="plain">' + asks.map(k => "<li><b>" + ASK[k][0] + ".</b> " + ASK[k][1] + "</li>").join("") + "</ul></div>" : '<p class="muted small">Tick what they asked you to do to see the red flags.</p>') + "</div>" +
      dHtml +
      '<div class="card stack"><h2>Check it yourself</h2><p>' + esc(org.channel) + '</p><div class="row">' + org.domains.map(d => '<a class="chip" href="https://' + esc(d) + '" target="_blank" rel="noopener">' + esc(d) + "</a>").join("") + "</div>" +
      '<p class="small muted">Say you will call back, hang up, then contact them on a channel you found yourself.</p></div>';
  }

  /* ============ 4. Evidence Timeline ============ */
  const mins = e => (e.day || 1) * 1440 + (+String(e.time || "12:00").slice(0, 2)) * 60 + (+String(e.time || "12:00").slice(3, 5));
  const fmtGap = m => m < 60 ? m + " minutes" : m < 1440 ? Math.round(m / 60) + " hours" : Math.round(m / 1440) + " day(s)";

  function tlRender(){
    const EV = global.VictimState.get().incident.reportedEvents;
    EV.sort((a, b) => mins(a) - mins(b));
    const items = EV.map((e, i) => {
      const a = E.analyze(e.text), ss = E.secondScam(e.text);
      const inf = [];
      const isPay = /payment/i.test(e.type) || /\bdebited\b|\bdeducted\b/i.test(e.text);
      let stage = "Contact";
      if (isPay && /payment/i.test(e.type)) stage = "Financial loss";
      else if (ss.matches.length) stage = "Follow-up exploitation";
      else if (a.actions.length) stage = "Credential or payment request";
      else if (i === 0) stage = "Initial contact";
      else if (a.tactics.includes("urgency") || a.tactics.includes("fear")) stage = "Fear creation";

      const prevSame = EV.slice(0, i).findIndex(p => p.from === e.from && p.from !== "Reported in Companion");
      if (prevSame > -1) inf.push("Same sender as event " + (prevSame + 1) + " (" + esc(e.from) + ").");
      const lk = e.text.match(/(https?:\/\/[^\s]+)/i);
      if (lk) {
        const org = Object.values(D.OFFICIAL_DIRECTORY).find(o => o.kw.some(k => lk[0].toLowerCase().includes(k)));
        const dd = lk[0].replace(/^https?:\/\//, "").split(/[\/?#]/)[0];
        if (org) {
          const r = E.domainCheck(dd, org);
          if (r && r.state === "lookalike") inf.push('Link domain <span class="mono">' + esc(dd) + "</span> imitates " + esc(org.name) + " and is not an official address.");
        }
      }
      if (isPay) {
        const call = [...EV.slice(0, i)].reverse().find(p => /call/i.test(p.type));
        if (call) inf.push("Money left " + fmtGap(mins(e) - mins(call)) + " after the call at " + call.time + ". This fits the PIN/remote-app request in event " + (EV.indexOf(call) + 1) + ".");
      }
      if (ss.matches.length) {
        const pay = EV.slice(0, i).find(p => /payment/i.test(p.type));
        if (pay) inf.push("Arrived " + fmtGap(mins(e) - mins(pay)) + " after the payment in event " + (EV.indexOf(pay) + 1) + ". " + ss.matches.map(m => m.k).join(", ") + ".");
        else inf.push(ss.matches.map(m => m.k).join(", ") + ".");
      }
      const lvl = isPay ? "critical" : ss.matches.length ? "high" : a.level;
      return { e, a, stage, inf, lvl, i };
    });

    $("#tlList").innerHTML = items.length ? items.map(x =>
      '<div class="ev lv-' + x.lvl + '"><div class="head"><span class="stg">' + x.stage + "</span>" + pill(x.lvl) + '<span class="mono small muted">Event ' + (x.i + 1) + "</span></div>" +
      '<div class="reported"><div class="meta">Day ' + (x.e.day || 1) + " · " + esc(x.e.time || "—") + " · " + esc(x.e.type) + " · from " + esc(x.e.from) + "</div>" + esc(x.e.text) + "</div>" +
      '<div class="inferred dashed"><span class="label">Inferred by the engine</span>' +
      '<div class="row">' + x.a.tactics.map(k => '<span class="chip tac">' + E.TACTICS[k].label + "</span>").concat(x.a.actions.map(k => '<span class="chip act">' + E.ACTIONS[k].label + "</span>")).join("") + "</div>" +
      (x.inf.length ? '<ul class="plain small" style="margin-top:8px">' + x.inf.map(s => "<li>" + s + "</li>").join("") + "</ul>" : "") + "</div></div>"
    ).join("") : '<div class="card"><p class="muted">No events recorded yet. Describe your incident in the Companion or add an evidence item below.</p></div>';

    const hasPay = items.some(x => /payment/i.test(x.e.type)) || global.VictimState.get().incident.amountLost > 0;
    const hasRec = items.some(x => E.secondScam(x.e.text).matches.length);
    const hasBank = items.some(x => x.a.actions.some(k => ["otp", "upipin"].includes(k)));
    const parts = [];
    if (hasBank) parts.push("a possible impersonation/credential sequence");
    if (hasPay) parts.push("a suspicious financial loss");
    if (hasRec) parts.push("a possible recovery scam");
    const senders = new Set(EV.map(e => e.from)).size;

    const inc = global.VictimState.get().incident;
    const cat = D.SCAM_TYPOLOGIES[inc.primaryCategory];
    const impactFlags = [];
    if (inc.sharedItems.otp) impactFlags.push("OTP exposed");
    if (inc.sharedItems.upiPin) impactFlags.push("UPI PIN exposed");
    if (inc.sharedItems.apk || inc.sharedItems.screenShare) impactFlags.push("Device / remote-access exposure");
    if (inc.sharedItems.docs) impactFlags.push("Identity documents exposed");
    if (inc.suspectUrls.length) impactFlags.push("Phishing link(s): " + inc.suspectUrls.length);

    $("#tlSummary").innerHTML =
      '<div class="risk-top"><div><span class="label">Structured Investigation Summary</span><h2>' + esc(cat ? cat.label : "Reported Incident Chain") + '</h2></div><span class="chip">' + (inc.source === "demo" ? "Sample Case Evidence" : "Active Incident Evidence") + '</span></div>' +
      "<p>" + EV.length + " pieces of evidence from " + senders + " source(s)" + (parts.length ? " appear consistent with " + parts.join(", then ") + "." : " logged so far.") + "</p>" +
      '<div class="grid2 small" style="gap:10px">' +
        '<div class="reported-box"><b>Potential Financial Impact:</b> ' + (inc.amountLost > 0 ? "₹" + Number(inc.amountLost).toLocaleString("en-IN") + " reported lost" : "₹0 reported so far") + "</div>" +
        '<div class="reported-box"><b>Personal Data / Device Impact:</b> ' + esc(impactFlags.length ? impactFlags.join(", ") : "No credential or device compromise recorded") + "</div>" +
      "</div>" +
      '<div class="row" style="justify-content:space-between">' +
        '<span class="small muted">Review and confirm timeline evidence before generating final recovery filings.</span>' +
        '<a class="btn ghost small" href="#recovery">Review Evidence &amp; Open Recovery Draft</a>' +
      "</div>";
  }

  function initTimeline(){
    $("#aAdd").onclick = () => {
      const text = $("#aText").value.trim();
      const err = $("#aErr");
      if (!text) {
        if (err) { err.hidden = false; err.textContent = "Please describe what the SMS, call, or screenshot showed before adding."; }
        $("#aText").focus();
        return;
      }
      if (err) { err.hidden = true; err.textContent = ""; }
      global.VictimState.updateIncident(inc => {
        inc.reportedEvents.push({
          day: +$("#aDay").value,
          time: $("#aTime").value || "12:00",
          type: $("#aType").value,
          from: $("#aFrom").value.trim() || "Unknown",
          text,
          source: "user"
        });
      });
      $("#aText").value = "";
    };
    tlRender();
  }

  /* ============ 5. Recovery Assistant ============ */
  const R = { done: {} };
  const INTAKE = [
    ["moneyTransferred", "I transferred money"],
    ["otp", "I shared an OTP"],
    ["upiPin", "I entered my UPI PIN"],
    ["apk", "I installed an app or APK"],
    ["screenShare", "I shared my screen or allowed remote access"],
    ["docs", "I shared ID documents"],
    ["threats", "I am being threatened or blackmailed"]
  ];

  function initRecovery(){
    $("#rIntake").innerHTML = INTAKE.map(i => '<label><input type="checkbox" data-k="' + i[0] + '" style="accent-color:var(--accent)">' + i[1] + "</label>").join("");
    $("#rIntake").onchange = e => {
      const k = e.target.dataset.k;
      if (!k) return;
      global.VictimState.updateIncident(inc => {
        if (k === "threats") inc.threats = e.target.checked;
        else inc.sharedItems[k] = e.target.checked;
      });
    };
    $("#rAmt").addEventListener("input", () => {
      global.VictimState.updateIncident(inc => {
        inc.amountLost = Math.max(0, Number($("#rAmt").value) || 0);
        if (inc.amountLost > 0) inc.sharedItems.moneyTransferred = true;
      });
    });
    $("#rRef").addEventListener("input", () => {
      global.VictimState.updateIncident(inc => { inc.txRef = $("#rRef").value.trim(); });
    });
    $("#rCopy").onclick = e => copyText($("#rDraft").textContent, e.currentTarget, $("#rDraft"));

    const rems = ["In 1 hour: call the bank back", "Tonight: review account activity", "Tomorrow 10:00: check complaint status"];
    $("#rRem").innerHTML = rems.map((r, i) => '<button class="chip-btn" aria-pressed="false" data-i="' + i + '">' + r + "</button>").join("");
    $("#rRem").onclick = e => {
      const b = e.target.closest("button");
      if (!b) return;
      b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true");
      const on = $$('#rRem button[aria-pressed="true"]').length;
      $("#rRemOut").textContent = on ? on + " reminder" + (on > 1 ? "s" : "") + " chosen. This demo does not send anything." : "";
    };
    recRender();
  }

  function recRender(){
    const inc = global.VictimState.get().incident;
    // Sync intake controls from VictimState
    $$("#rIntake input").forEach(inp => {
      const k = inp.dataset.k;
      inp.checked = k === "threats" ? Boolean(inc.threats) : Boolean(inc.sharedItems[k]);
    });
    if (document.activeElement !== $("#rAmt")) $("#rAmt").value = inc.amountLost || 0;
    if (document.activeElement !== $("#rRef")) $("#rRef").value = inc.txRef || "";

    const t = E.buildActionPlan(inc);
    $("#rTasks").innerHTML = t.map(x =>
      '<label class="task' + (R.done[x.id] ? " done" : "") + " lv-" + x.lv + '"><input type="checkbox" data-id="' + x.id + '"' + (R.done[x.id] ? " checked" : "") + '><span><span class="tt">' + esc(x.title) + '</span><span class="when">' + esc(x.whenLabel) + '</span><br><span class="small muted">' + esc(x.detail) + (x.portalKey && D.GOV_PORTALS[x.portalKey] ? ' <a href="' + esc(D.GOV_PORTALS[x.portalKey].url) + '" target="_blank" rel="noopener">' + esc(D.GOV_PORTALS[x.portalKey].name) + "</a>" : "") + "</span></span></label>"
    ).join("");
    $$("#rTasks input").forEach(i => { i.onchange = () => { R.done[i.dataset.id] = i.checked; recRender(); }; });
    const d = t.filter(x => R.done[x.id]).length;
    $("#rCount").textContent = d + " of " + t.length + " done";
    $("#rBar").style.width = (t.length ? d / t.length * 100 : 0) + "%";
    $("#rDraft").textContent = E.generateComplaintDraft(inc);
  }

  /* ============ 6. Second-Scam Protection ============ */
  const SSS = [
    { k: "Recovery cell fee", t: "I am from the Cyber Crime Recovery cell. Pay a processing fee of ₹4,500 and your ₹9,800 will be returned within 24 hours." },
    { k: "Refund needs OTP", t: "RBI has approved a refund for victims of UPI fraud. Share the OTP sent to your phone to release the amount." },
    { k: "Lawyer offer", t: "I am an advocate. Our legal team will file a compensation claim in court and recover 3x your loss. Send ₹2,000 as filing charges." },
    { k: "Genuine acknowledgement", t: "Your complaint has been registered. Use your reference number to check the status at cybercrime.gov.in. We never ask for fees or OTPs." }
  ];

  function initSecondScam(){
    $("#ssSamples").innerHTML = SSS.map((s, i) => '<button class="chip-btn" data-i="' + i + '">' + s.k + "</button>").join("");
    $("#ssSamples").onclick = e => { const b = e.target.closest("button"); if (!b) return; $("#ssText").value = SSS[+b.dataset.i].t; runSS(); };
    $("#ssGo").onclick = runSS;
    $("#ssCtx").onchange = runSS;
    $("#ssText").value = SSS[0].t;
    runSS();
  }

  function runSS(){
    const raw = $("#ssText").value.trim(), out = $("#ssOut");
    if (!raw) { out.innerHTML = '<div class="card"><p class="muted">Paste a follow-up message or choose a sample.</p></div>'; return; }
    const r = E.secondScam(raw), ctx = $("#ssCtx").checked;
    const inc = global.VictimState.get().incident;
    const head = r.matches.length ? { critical: "Very likely a second scam", high: "Likely a second scam", low: "" }[r.level] : "No follow-up scam pattern found";
    out.innerHTML =
      '<div class="card stack lv-' + r.level + '"><div class="risk-top"><div><span class="label">Result</span><h2>' + head + "</h2></div>" + pill(r.level) + "</div>" +
      '<div class="quote">' + esc(raw) + "</div>" +
      (r.matches.length
        ? '<div><span class="label">Patterns matched</span><ul class="plain">' + r.matches.map(m => "<li><b>" + m.k + ".</b> " + m.why + "</li>").join("") + (r.guar ? "<li><b>Guaranteed outcome.</b> Nobody can promise to return lost money in a fixed time.</li>" : "") + "</ul></div>"
        : '<p class="muted">This message does not ask for money, an OTP or a PIN. Keep checking anything unexpected.</p>') +
      (ctx && r.matches.length
        ? '<div class="dashed small"><span class="label">Your incident, used with your permission</span>You reported ' + (inc.amountLost > 0 ? "a loss of ₹" + Number(inc.amountLost).toLocaleString("en-IN") : "a suspicious incident") + (inc.paymentMode ? " via " + esc(inc.paymentMode) : "") + ". Contact that arrives afterwards from a new number offering to reverse it is the classic follow-up pattern.</div>"
        : "") + "</div>" +
      (r.matches.length ? '<div class="callout lv-critical"><b>Do not pay or share anything</b>No one can guarantee recovery. Real recovery runs through your bank and your complaint on cybercrime.gov.in, and never asks for a fee. Block the sender and keep the message as evidence.</div>' : "");
  }

  /* ============ 7. Family Cyber Safety Network ============ */
  const F = { contacts: ["Amma (mother)", "Rohan (brother)"], sel: 1, share: { type: true, amount: true, numbers: false, evidence: false, plan: false }, asked: false, senior: false };
  const FSH = [["type", "What kind of scam it looks like"], ["amount", "Amount lost"], ["numbers", "Phone numbers involved"], ["evidence", "Screenshots and evidence"], ["plan", "My recovery checklist"]];

  function famRender(){
    const inc = global.VictimState.get().incident;
    const cat = D.SCAM_TYPOLOGIES[inc.primaryCategory];
    $("#fContacts").innerHTML = F.contacts.map((c, i) => '<button class="chip-btn" aria-pressed="' + (i === F.sel) + '" data-i="' + i + '">' + esc(c) + "</button>").join("");
    $("#fWho").textContent = F.contacts[F.sel] ? F.contacts[F.sel].split(" (")[0] : "";
    $("#fToggles").innerHTML = FSH.map(s => '<label class="toggle"><span>' + s[1] + '</span><input type="checkbox" data-k="' + s[0] + '"' + (F.share[s[0]] ? " checked" : "") + "></label>").join("");
    const nm = F.contacts[F.sel] ? F.contacts[F.sel].split(" (")[0] : "your contact";
    const lines = [];
    if (F.share.type) lines.push("Looks like: " + (cat ? cat.label : "suspicious scam contact"));
    if (F.share.amount) lines.push("Amount: ₹" + Number(inc.amountLost || 0).toLocaleString("en-IN"));
    if (F.share.numbers) lines.push("Numbers: " + (inc.suspectPhones.length ? inc.suspectPhones.join(", ") : "none recorded"));
    if (F.share.evidence) lines.push(inc.reportedEvents.length + " timeline item(s) logged");
    if (F.share.plan) lines.push("Checklist: " + E.buildActionPlan(inc).length + " priority actions");

    const callerName = inc.source === "demo" ? "Priya" : "Your family member";
    if (F.asked) {
      $("#fPhone").innerHTML = '<div class="bubble"><b>' + callerName + ' needs your help.</b><br>They may have been targeted by a scam and want you to call them.' + (lines.length ? "<br><br>" + lines.map(esc).join("<br>") : "") + "</div>";
      $("#fNote").textContent = "Only these selected details would be shared with " + nm + ". Nothing else is visible to them.";
    } else {
      $("#fPhone").innerHTML = '<p class="muted small">Press "Ask for help" to preview the message ' + esc(nm) + " would get.</p>";
      $("#fNote").textContent = "";
    }

    const sen = F.senior;
    $("#fSenior").className = "card stack" + (sen ? " senior" : "");
    $("#fSenior").innerHTML =
      '<div class="risk-top"><h2>Simple view for senior citizens</h2><button class="btn ghost" id="fSenBtn">' + (sen ? "Back to normal size" : "Show the simple view") + "</button></div>" +
      (sen
        ? '<p>Pick what is happening right now.</p><button class="btn big" data-s="ask">Someone is asking for my OTP, PIN or money</button><button class="btn big ghost" data-s="did">I already shared something or sent money</button><div id="fSenOut" class="callout" style="--lv:var(--crit);--lv-soft:var(--crit-soft)" hidden></div>'
        : '<p class="muted">Large text, two choices, one clear instruction. Switch it on to try it.</p>');
    $("#fSenBtn").onclick = () => { F.senior = !F.senior; famRender(); };
    $$("#fSenior [data-s]").forEach(b => {
      b.onclick = () => {
        const o = $("#fSenOut");
        o.hidden = false;
        o.innerHTML = b.dataset.s === "ask"
          ? "<b>Stop. Hang up.</b>Do not tell them anything. Call " + esc(nm) + " now and tell them what happened."
          : "<b>Call 1930 now.</b>Then call your bank on the number on your card, and then call " + esc(nm) + ".";
      };
    });
  }

  function initFamily(){
    $("#fContacts").onclick = e => { const b = e.target.closest("button"); if (!b) return; F.sel = +b.dataset.i; F.asked = false; famRender(); };
    $("#fToggles").onchange = e => { const k = e.target.dataset.k; if (k) { F.share[k] = e.target.checked; famRender(); } };
    $("#fAsk").onclick = () => { F.asked = true; famRender(); };
    $("#fRevoke").onclick = () => { Object.keys(F.share).forEach(k => { F.share[k] = false; }); F.asked = true; famRender(); };
    $("#fAdd").onclick = () => {
      const v = $("#fNew").value.trim();
      const err = $("#fErr");
      if (!v) {
        if (err) { err.hidden = false; err.textContent = "Enter a contact name first (for example: Meera (sister))."; }
        $("#fNew").focus();
        return;
      }
      if (F.contacts.some(c => c.toLowerCase() === v.toLowerCase())) {
        if (err) { err.hidden = false; err.textContent = "This contact is already in your trusted contacts list."; }
        return;
      }
      if (err) { err.hidden = true; err.textContent = ""; }
      F.contacts.push(v);
      F.sel = F.contacts.length - 1;
      $("#fNew").value = "";
      F.asked = false;
      famRender();
    };
    famRender();
  }

  /* ============ 8. Scam Awareness Simulator ============ */
  const SIM = [
    {
      t: "UPI refund",
      story: 'A caller says a ₹2,000 refund for a cancelled order is pending. He sends a QR code and asks you to scan it and enter your UPI PIN "to receive" the money.',
      o: [
        ["Scan the QR code and enter my UPI PIN", "unsafe", "The scan opens a payment, and your PIN approves it. ₹2,000 is not credited. Money is taken from your account instead. Receiving money never needs a PIN."],
        ["Scan the QR code but stop before the PIN", "risky", "Risky. There is no reason to scan at all. The caller now knows your number is active, and a rushed second step is where most people lose money."],
        ["Hang up and check the refund in the shopping app I used", "safe", "Safe. Real refunds show up in the app you ordered from and go back to your account without any action from you."]
      ]
    },
    {
      t: "Digital arrest",
      story: 'A video call from a man in uniform says a parcel with illegal items is in your name. You are "under digital arrest", must stay on camera and must move ₹50,000 to a "safe account" to clear your name.',
      o: [
        ["Stay on camera and transfer the money", "unsafe", "There is no such thing as digital arrest. Staying on camera cuts you off from anyone who could warn you, and the money goes to the scammers."],
        ["Ask for his badge number and stay on the call", "risky", "Risky. A badge number can be invented on the spot, and you are still isolated on the call."],
        ["End the call, tell a family member and report on 1930", "safe", "Safe. No agency arrests or questions people by video call or takes money to close a case. Ending the call breaks the pressure."]
      ]
    },
    {
      t: "Fake job offer",
      story: 'A WhatsApp job pays ₹3,000 a day for liking videos. After two small payouts, the "manager" asks for an ₹8,000 task deposit to unlock a bigger batch that pays much more.',
      o: [
        ["Pay the ₹8,000 to unlock the bigger batch", "unsafe", "The early payouts were bait. The deposit is the scam, and the batches keep growing so you keep paying."],
        ["Pay ₹1,000 first as a test", "risky", "Risky. Any deposit proves you will pay, and the next request will be larger."],
        ["Stop, keep the chat as evidence and report the number", "safe", "Safe. A real employer never charges to start work. Keep the chat and report it on the portal."]
      ]
    }
  ];
  const SIMS = { pre: null, i: 0, pick: [], post: null };
  const COL = { unsafe: "crit", risky: "high", safe: "ok" };

  function simRender(){
    const b = $("#simBox");
    if (SIMS.pre === null) {
      b.innerHTML = '<h2>Before you start</h2><p>If a stranger called you tomorrow with a convincing story about your bank account, how sure are you that you would spot the scam?</p><div class="row" id="scale">' + [1, 2, 3, 4, 5].map(n => '<button class="chip-btn" data-n="' + n + '">' + n + "</button>").join("") + '</div><p class="small muted">1 means not sure at all. 5 means very sure.</p>';
      $("#scale").onclick = e => { const x = e.target.closest("button"); if (!x) return; SIMS.pre = +x.dataset.n; simRender(); };
      return;
    }
    if (SIMS.i < SIM.length) {
      const s = SIM[SIMS.i], ans = SIMS.pick[SIMS.i];
      b.innerHTML =
        '<div class="risk-top"><span class="label" style="margin:0">Scenario ' + (SIMS.i + 1) + " of 3 · " + s.t + '</span><div class="dots">' + SIM.map((_, i) => '<i class="' + (i <= SIMS.i ? "on" : "") + '"></i>').join("") + "</div></div>" +
        '<p style="font-size:17px">' + s.story + '</p><p class="label" style="margin:4px 0 0">What do you do?</p>' +
        s.o.map((o, j) => '<button class="opt' + (ans === j ? " picked lv-" + COL[o[1]] : "") + '" data-j="' + j + '"' + (ans !== undefined ? " disabled" : "") + (ans === j ? ' style="border-color:var(--' + COL[o[1]] + ')"' : "") + ">" + o[0] + "</button>").join("") +
        (ans !== undefined ? '<div class="callout" style="--lv:var(--' + COL[s.o[ans][1]] + ");--lv-soft:var(--" + COL[s.o[ans][1]] + '-soft)" aria-live="polite"><b>' + ({ unsafe: "Unsafe choice", risky: "Risky choice", safe: "Safe choice" })[s.o[ans][1]] + "</b>" + s.o[ans][2] + "</div>" + (s.o[ans][1] !== "safe" ? '<p class="small muted">Safest option: ' + esc(s.o.find(o => o[1] === "safe")[0]) + ".</p>" : "") + '<div><button class="btn" id="simNext">' + (SIMS.i === SIM.length - 1 ? "See my result" : "Next scenario") + "</button></div>" : "");
      $$("#simBox .opt").forEach(x => { x.onclick = () => { SIMS.pick[SIMS.i] = +x.dataset.j; simRender(); }; });
      const nx = $("#simNext");
      if (nx) nx.onclick = () => { SIMS.i++; simRender(); };
      return;
    }
    const safe = SIMS.pick.filter((p, i) => SIM[i].o[p][1] === "safe").length;
    if (SIMS.post === null) {
      b.innerHTML = '<h2>After the scenarios</h2><p>You chose the safe option ' + safe + ' of 3 times. Now, how sure are you that you would spot a scam call?</p><div class="row" id="scale">' + [1, 2, 3, 4, 5].map(n => '<button class="chip-btn" data-n="' + n + '">' + n + "</button>").join("") + "</div>";
      $("#scale").onclick = e => { const x = e.target.closest("button"); if (!x) return; SIMS.post = +x.dataset.n; simRender(); };
      return;
    }
    const d = SIMS.post - SIMS.pre;
    b.innerHTML =
      '<h2>Your result</h2><div class="compare"><div><span class="label">Safe choices</span><b>' + safe + ' of 3</b></div><div><span class="label">Confidence</span><b>' + SIMS.pre + " → " + SIMS.post + "</b></div></div>" +
      "<p>" + (safe === 3 ? "You picked the safe option every time. The common thread is to stop, leave the call and check through a channel you found yourself." : "The safest move in every scenario was to stop, leave the conversation and check through a channel you found yourself.") + (d < 0 ? " Your confidence went down, which can be a healthy result: knowing how convincing these scams are makes you more careful." : "") + "</p>" +
      '<div><button class="btn" id="simAgain">Try again</button></div>';
    $("#simAgain").onclick = () => { SIMS.pre = null; SIMS.i = 0; SIMS.pick = []; SIMS.post = null; simRender(); };
  }

  /* ============ Cross-module State Sync Listener ============ */
  function onVictimStateChange(vs){
    const inc = vs.incident;
    // Sync Trust Verification if impersonated org or URL came from Companion
    if (vs.companionSynced) {
      if (inc.impersonatedOrgKey && D.OFFICIAL_DIRECTORY[inc.impersonatedOrgKey]) {
        $("#vOrg").value = inc.impersonatedOrgKey;
      }
      if (inc.suspectUrls.length) {
        $("#vDom").value = inc.suspectUrls[0];
      }
      renderVerify();
      const anaBtn = $("#anaFromCompanion");
      if (anaBtn) anaBtn.hidden = !(inc.rawNarrative || inc.summaryText);
    }
    renderDashboard();
    tlRender();
    recRender();
    runSS();
    famRender();
    renderSyncBanner();
  }

  /* ============ Boot ============ */
  function boot(){
    buildShell();
    $("#startDemo").onclick = () => {
      S.demo = true;
      global.VictimState.resetToDemo();
      $("#anaText").value = SAMPLES[0].t;
      runAnalyze();
      location.hash = "analyze";
      route();
    };
    const openComp = $("#openCompanionBtn");
    if (openComp) openComp.onclick = () => { location.hash = "companion"; };

    // Accessibility & Theme Controls (GIGW-style top bar)
    $$(".gov-ctl[data-scale]").forEach(btn => {
      btn.onclick = () => {
        const sc = btn.dataset.scale;
        document.documentElement.dataset.scale = sc;
        $$(".gov-ctl[data-scale]").forEach(b => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
      };
    });
    // Explicit Light / Dark theme selector (persisted in localStorage)
    function applyTheme(mode, persist){
      document.documentElement.setAttribute("data-theme", mode);
      $$(".gov-ctl[data-theme-choice]").forEach(btn => {
        btn.setAttribute("aria-pressed", btn.dataset.themeChoice === mode ? "true" : "false");
      });
      if (persist) {
        try { localStorage.setItem("cyberseva-theme", mode); } catch (e) {}
      }
    }
    let initialTheme = "light";
    try {
      const saved = localStorage.getItem("cyberseva-theme");
      if (saved === "light" || saved === "dark") initialTheme = saved;
      else if (matchMedia("(prefers-color-scheme: dark)").matches) initialTheme = "dark";
    } catch (e) {}
    applyTheme(initialTheme, false);
    $$(".gov-ctl[data-theme-choice]").forEach(btn => {
      btn.onclick = () => applyTheme(btn.dataset.themeChoice, true);
    });

    initAnalyzer();
    runAnalyze();
    initJourney();
    initVerify();
    initTimeline();
    initRecovery();
    initSecondScam();
    initFamily();
    simRender();
    if (global.CyberSevaCompanion) global.CyberSevaCompanion.render();

    global.VictimState.subscribe(onVictimStateChange);
    addEventListener("hashchange", route);
    route();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})(window);
