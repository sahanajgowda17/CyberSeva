/* Automated Verification Suite for CyberSeva + ScamSaathi AI */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");

// Minimal browser-like sandbox for testing all modules in Node.js
const sandbox = {
  window: null,
  document: { querySelector: () => null, querySelectorAll: () => [] },
  sessionStorage: {
    _m: {},
    getItem(k) { return this._m[k] || null; },
    setItem(k, v) { this._m[k] = String(v); },
    removeItem(k) { delete this._m[k]; }
  },
  console,
  URL,
  setTimeout,
  clearTimeout
};
sandbox.window = sandbox;
vm.createContext(sandbox);

function loadScript(rel){
  const code = fs.readFileSync(path.join(ROOT, rel), "utf8");
  vm.runInContext(code, sandbox, { filename: rel });
}

loadScript("data/gov-datasets.js");
loadScript("data/legal-corpus.js");
loadScript("js/state.js");
loadScript("js/engine.js");
loadScript("js/companion.js");

const D = sandbox.CYBERSEVA_DATA;
const L = sandbox.CYBERSEVA_LEGAL;
const E = sandbox.CYBERSEVA_ENGINE;
const S = sandbox.VictimState;
const C = sandbox.CyberSevaCompanion;

let passed = 0;
function test(name, fn){
  fn();
  passed++;
  console.log("PASS:", name);
}

test("Verified Gov datasets and Legal corpus loaded", () => {
  assert(D.GOV_PORTALS.helpline1930.contact.includes("1930"));
  assert(D.GOV_PORTALS.ncrp.url === "https://cybercrime.gov.in/");
  assert(D.GOV_PORTALS.chakshu.url === "https://sancharsaathi.gov.in/");
  assert(Object.keys(D.OFFICIAL_DIRECTORY).length >= 12);
  assert(L.PROVISIONS.length >= 9);
  assert(L.LEGAL_SAFETY_DISCLAIMER.includes("potentially relevant"));
  L.PROVISIONS.forEach(p => {
    assert(p.sourceUrl && p.sourceUrl.startsWith("https://"), "Missing official URL for " + p.id);
  });
});

test("Multilingual Analyzer supports EN, HI, KN and flags genuine OTP SMS as low risk", () => {
  const kn = E.analyze("Nimma bank account block agutte, OTP heli. Your KYC expire aagide.");
  assert.strictEqual(kn.lang, "Kannada-English");
  assert(kn.actions.includes("otp"));
  assert(kn.score >= 55);

  const hi = E.analyze("Aapka account band ho jayega. Turant OTP share kijiye.");
  assert.strictEqual(hi.lang, "Hindi-English");
  assert(hi.actions.includes("otp"));

  const ok = E.analyze("482913 is your OTP for a payment of ₹450 at Amazon. Do not share it with anyone, including bank staff.");
  assert.strictEqual(ok.level, "low");
});

test("Companion Scenario 1: Bank KYC + OTP + QuickSupport + ₹18,500 extraction, risk, laws & actions", () => {
  const inc = S.createEmptyIncident();
  C.extractFactsFromTurn(
    "I received a call from someone claiming to be from SBI security. They said my KYC expired. I shared an OTP and installed QuickSupport, and ₹18,500 was debited 25 minutes ago via UPI ref 412398761234.",
    inc,
    "initial"
  );
  assert.strictEqual(inc.primaryCategory, "apk_remote_access");
  assert.strictEqual(inc.impersonatedOrgKey, "sbi");
  assert.strictEqual(inc.amountLost, 18500);
  assert.strictEqual(inc.txRef, "412398761234");
  assert(inc.sharedItems.otp);
  assert(inc.sharedItems.apk);
  assert(inc.sharedItems.screenShare);
  assert(inc.elapsedHours < 1);

  const risk = E.assessVictimRisk(inc);
  assert.strictEqual(risk.level, "critical");
  assert(risk.goldenHourStatus.includes("Golden Hour"));

  const laws = E.matchIndianLaws(inc).map(x => x.id);
  assert(laws.includes("it_66c"));
  assert(laws.includes("it_66d"));
  assert(laws.includes("it_43_66"));
  assert(laws.includes("bns_318"));
  assert(laws.includes("rbi_circular_2017"));

  const plan = E.buildActionPlan(inc).map(x => x.id);
  assert(plan.includes("isolate_device"));
  assert(plan.includes("call_1930"));
  assert(plan.includes("call_bank"));
  assert(plan.includes("file_ncrp"));

  const nextQ = C.pickNextQuestion(inc);
  assert.strictEqual(nextQ.id, "ask_reporting");
});

test("Companion Scenario 2: Digital Arrest triggers BNS 308, 351, 336/340 & IT 66D", () => {
  const inc = S.createEmptyIncident();
  C.extractFactsFromTurn(
    "Someone called on WhatsApp video wearing police uniform claiming to be CBI Mumbai. They sent a fake warrant PDF and said I am under digital arrest and must pay ₹50,000.",
    inc,
    "initial"
  );
  assert.strictEqual(inc.primaryCategory, "digital_arrest");
  assert(inc.forgedDocument);
  assert(inc.threats);

  const laws = E.matchIndianLaws(inc).map(x => x.id);
  assert(laws.includes("it_66d"));
  assert(laws.includes("bns_308"));
  assert(laws.includes("bns_351"));
  assert(laws.includes("bns_336_340"));

  const nextQ = C.pickNextQuestion(inc);
  assert.strictEqual(nextQ.id, "ask_coercion_status");
});

test("Companion Scenario 3: Suspicious SMS Link Only avoids irrelevant money/APK advice and adapts follow-up", () => {
  const inc = S.createEmptyIncident();
  C.extractFactsFromTurn(
    "I got an SMS saying my HDFC account will be suspended today with a link http://hdfc-kyc-verify.in/login. I haven't clicked it or shared anything yet.",
    inc,
    "initial"
  );
  assert.strictEqual(inc.impersonatedOrgKey, "hdfc");
  assert.strictEqual(inc.amountLost, 0);
  assert(!inc.sharedItems.otp);
  assert(!inc.sharedItems.apk);
  assert(inc.suspectUrls.includes("http://hdfc-kyc-verify.in/login"));

  const risk = E.assessVictimRisk(inc);
  assert.strictEqual(risk.level, "medium");

  const plan = E.buildActionPlan(inc).map(x => x.id);
  assert(plan.includes("no_interact"));
  assert(!plan.includes("call_1930"));

  const dc = E.domainCheck("http://hdfc-kyc-verify.in/login", D.OFFICIAL_DIRECTORY.hdfc);
  assert.strictEqual(dc.state, "lookalike");
});

test("Complaint Draft Generator includes disclaimer and never claims automatic submission", () => {
  const inc = S.createDemoIncident();
  const draft = E.generateComplaintDraft(inc);
  assert(draft.includes("NOT been submitted automatically"));
  assert(draft.includes("cybercrime.gov.in"));
  assert(draft.includes("9,800"));
});

test("Trained Hinglish Utility Scam + 15k extraction + Multi-turn adaptive Q&A", () => {
  const inc = S.createEmptyIncident();
  C.extractFactsFromTurn(
    "Mera electricity bijli bill update karne ke liye 9876543210 se call aaya, bola aaj raat connection cut ho jayega. Unhone AnyDesk download karwaya aur 15k kat gaye.",
    inc,
    "initial"
  );
  assert.strictEqual(inc.amountLost, 15000);
  assert(inc.sharedItems.moneyTransferred);
  assert(inc.sharedItems.apk);
  assert(inc.sharedItems.screenShare);
  assert(inc.suspectPhones.includes("9876543210"));
  assert.strictEqual(inc.primaryCategory, "apk_remote_access");

  // Follow-up Turn 2: time elapsed
  const q1 = C.pickNextQuestion(inc);
  assert.strictEqual(q1.id, "ask_time");
  C.extractFactsFromTurn("Within last 1 hour", inc, q1.id);
  assert(inc.elapsedHours <= 1);

  // Follow-up Turn 3: reporting status
  const q2 = C.pickNextQuestion(inc);
  assert.strictEqual(q2.id, "ask_reporting");
  C.extractFactsFromTurn("Did both", inc, q2.id);
  assert(inc.actionsTaken.called1930);
  assert(inc.actionsTaken.informedBank);
});

test("Per-clause negation does not mask actual shared items", () => {
  const inc = S.createEmptyIncident();
  C.extractFactsFromTurn(
    "I didn't share OTP, I only installed AnyDesk and shared my PAN card.",
    inc,
    "initial"
  );
  assert.strictEqual(inc.sharedItems.otp, false);
  assert.strictEqual(inc.sharedItems.apk, true);
  assert.strictEqual(inc.sharedItems.screenShare, true);
  assert.strictEqual(inc.sharedItems.docs, true);
});

console.log("\nAll " + passed + " tests passed.");
