import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:8080";
const AFTER_DIR = path.resolve("verification/after");
fs.mkdirSync(AFTER_DIR, { recursive: true });

const BUDGETS = {
  companion: 60,
  analyze: 45,
  verify: 45,
  journey: 60,
  timeline: 60,
  recovery: 90,
  second: 50,
  family: 60,
  simulate: 60
};

const BANNED_JARGON = [
  "triage",
  "modus operandi",
  "typology",
  "inferred",
  "structured investigation",
  "golden hour",
  "facts vs possibilities",
  "advance-fee",
  "ncrp",
  "cfcrms",
  "chakshu",
  "sessionstorage",
  "gemini"
];

function countSyllables(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 0;
  if (w.length <= 3) return 1;
  const cleaned = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "");
  const m = cleaned.match(/[aeiouy]{1,2}/g);
  return m ? m.length : 1;
}

function fleschKincaidGrade(text) {
  const sentences = Math.max(1, text.split(/[.!?]+/).filter(s => s.trim().length > 0).length);
  const words = text.match(/[A-Za-z]+/g) || [];
  if (words.length === 0) return 0;
  const syllables = words.reduce((acc, w) => acc + countSyllables(w), 0);
  const grade = 0.39 * (words.length / sentences) + 11.8 * (syllables / words.length) - 15.59;
  return Math.max(0, Number(grade.toFixed(1)));
}

async function launchBrowser() {
  for (const opts of [{ headless: true }, { headless: true, channel: "chrome" }, { headless: true, channel: "msedge" }]) {
    try {
      return await chromium.launch(opts);
    } catch {
      // try next launcher
    }
  }
  throw new Error("Could not launch Chromium, Chrome, or Edge.");
}

async function getVisibleMainText(page) {
  return page.evaluate(() => {
    const main = document.querySelector("main");
    if (!main) return "";
    const clone = main.cloneNode(true);
    // Remove footer, closed <details> body (keep summary), and .sr-only
    clone.querySelectorAll("footer, .sr-only, option").forEach(el => el.remove());
    clone.querySelectorAll("details:not([open])").forEach(det => {
      const sum = det.querySelector("summary");
      const sumText = sum ? sum.textContent : "";
      det.innerHTML = sumText ? `<span>${sumText}</span>` : "";
    });
    // Add sentence boundary after block elements for accurate readability scoring
    clone.querySelectorAll("h1, h2, h3, p, li, button, label, a, summary").forEach(el => {
      const t = (el.textContent || "").trim();
      if (t && !/[.!?]$/.test(t)) {
        el.append(". ");
      }
    });
    return (clone.textContent || "").replace(/\s+/g, " ").trim();
  });
}

async function run() {
  const browser = await launchBrowser();
  const passed = [];
  const failed = [];
  const wordReport = {};

  const ok = (name, detail = "") => {
    passed.push({ name, detail });
    console.log(`PASS: ${name}${detail ? ` — ${detail}` : ""}`);
  };
  const fail = (name, detail = "") => {
    failed.push({ name, detail });
    console.error(`FAIL: ${name}${detail ? ` — ${detail}` : ""}`);
  };

  try {
    // 1. Word budget, jargon, readability, empty-state (1280x800)
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();

    for (const [route, limit] of Object.entries(BUDGETS)) {
      await page.goto(`${BASE_URL}/#${route}`, { waitUntil: "networkidle" });
      await page.waitForTimeout(300);
      const text = await getVisibleMainText(page);
      const words = text ? text.split(/\s+/).filter(Boolean) : [];
      const wc = words.length;
      const grade = fleschKincaidGrade(text);
      wordReport[route] = { words: wc, limit, grade };

      if (wc <= limit) ok(`Word budget (#${route})`, `${wc}/${limit} words`);
      else fail(`Word budget (#${route})`, `${wc}/${limit} words (text: "${text.slice(0, 120)}...")`);

      if (grade <= 8) ok(`Readability (#${route})`, `FK grade ${grade}`);
      else fail(`Readability (#${route})`, `FK grade ${grade} > 8`);

      const lower = text.toLowerCase();
      const hits = BANNED_JARGON.filter(term => lower.includes(term));
      if (hits.length === 0) ok(`Jargon scan (#${route})`, "0 banned terms");
      else fail(`Jargon scan (#${route})`, `Found: ${hits.join(", ")}`);

      // Empty-state check (excluding simulator stories which naturally mention ₹ in practice stories)
      const forbiddenDemo = ["Priya", "Amma", "Rohan"].filter(n => text.includes(n));
      const hasVerdict = await page.locator(".status-verdict, .pill").count();
      if (forbiddenDemo.length === 0 && hasVerdict === 0) {
        ok(`Empty state (#${route})`, "No demo names, risk pills, or verdicts");
      } else {
        fail(`Empty state (#${route})`, JSON.stringify({ forbiddenDemo, hasVerdict }));
      }
    }

    // 2. Demo EXAMPLE strip check across pages
    await page.goto(`${BASE_URL}/#overview`, { waitUntil: "networkidle" });
    await page.locator("summary", { hasText: "See an example case" }).click();
    await page.getByRole("button", { name: /Walk me through this example/i }).click();
    await page.waitForTimeout(250);
    for (const r of ["analyze", "recovery", "timeline", "second"]) {
      await page.goto(`${BASE_URL}/#${r}`, { waitUntil: "networkidle" });
      const stripText = await page.locator(".example-strip").textContent();
      if (stripText && stripText.includes("EXAMPLE")) {
        ok(`EXAMPLE strip (#${r})`, "Visible when demo active");
      } else {
        fail(`EXAMPLE strip (#${r})`, "Missing EXAMPLE strip");
      }
    }
    await page.getByRole("button", { name: "Clear example" }).click();
    await ctx.close();

    // 3. axe-core on all 10 routes in light, dark, and simple view
    const allRoutes = ["overview", ...Object.keys(BUDGETS)];
    for (const mode of ["light", "dark", "simple"]) {
      const aCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      await aCtx.addInitScript(m => {
        localStorage.setItem("cyberseva-theme", m === "dark" ? "dark" : "light");
        localStorage.setItem("cyberseva-simple", m === "simple" ? "true" : "false");
      }, mode);
      const aPage = await aCtx.newPage();
      for (const r of allRoutes) {
        await aPage.goto(`${BASE_URL}/#${r}`, { waitUntil: "networkidle" });
        await aPage.waitForTimeout(350);
        const res = await new AxeBuilder({ page: aPage }).analyze();
        const bad = res.violations.filter(v => v.impact === "serious" || v.impact === "critical");
        if (bad.length === 0) {
          ok(`axe-core (${mode} #${r})`, "0 serious/critical");
        } else {
          fail(`axe-core (${mode} #${r})`, JSON.stringify(bad.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) }))));
        }
      }
      await aCtx.close();
    }

    // 4. After screenshots (1280x800 and 390x844, normal and simple)
    for (const [vpName, vp] of [["desktop", { width: 1280, height: 800 }], ["mobile", { width: 390, height: 844 }]]) {
      for (const simple of [false, true]) {
        const sCtx = await browser.newContext({ viewport: vp });
        await sCtx.addInitScript(s => {
          localStorage.setItem("cyberseva-theme", "light");
          localStorage.setItem("cyberseva-simple", s ? "true" : "false");
        }, simple);
        const sPage = await sCtx.newPage();
        for (const r of Object.keys(BUDGETS)) {
          await sPage.goto(`${BASE_URL}/#${r}`, { waitUntil: "networkidle" });
          await sPage.waitForTimeout(250);
          const suffix = simple ? "-simple" : "";
          await sPage.screenshot({ path: path.join(AFTER_DIR, `${vpName}${suffix}-${r}.png`) });
        }
        await sCtx.close();
      }
    }
    ok("After screenshots", "Saved 36 screenshots to verification/after/");
  } finally {
    await browser.close();
  }

  console.log("\n=== WORD & READABILITY REPORT ===");
  console.log(JSON.stringify(wordReport, null, 2));
  console.log(`\nPassed: ${passed.length}, Failed: ${failed.length}`);
  if (failed.length > 0) {
    console.error("Failures:", JSON.stringify(failed, null, 2));
    process.exitCode = 1;
  }
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
