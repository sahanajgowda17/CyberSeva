import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:8080";
const SCREENSHOT_DIR = path.resolve("verification/screenshots");
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

const results = {
  passed: [],
  failed: [],
  axe: [],
  screenshots: []
};

function ok(name, detail = "") {
  results.passed.push({ name, detail });
  console.log(`PASS: ${name}${detail ? ` — ${detail}` : ""}`);
}

function fail(name, detail = "") {
  results.failed.push({ name, detail });
  console.error(`FAIL: ${name}${detail ? ` — ${detail}` : ""}`);
}

async function launchBrowser() {
  for (const opts of [{ headless: true }, { headless: true, channel: "chrome" }, { headless: true, channel: "msedge" }]) {
    try {
      return await chromium.launch(opts);
    } catch {
      // try next launcher
    }
  }
  throw new Error("Could not launch Chromium, Chrome, or Edge via Playwright.");
}

async function run() {
  const browser = await launchBrowser();

  try {
    // =========================================================================
    // 1. Desktop (1280x900) Screenshots, Console/404, Links, FlowButton, Keyboard
    // =========================================================================
    const desktopCtx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await desktopCtx.newPage();

    const consoleErrors = [];
    const badResponses = [];
    page.on("console", msg => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("response", res => {
      if (res.status() >= 400 && res.url().startsWith(BASE_URL)) {
        badResponses.push(`${res.status()} ${res.url()}`);
      }
    });

    await page.goto(`${BASE_URL}/#overview`, { waitUntil: "networkidle" });

    // Screenshot 1: landing top with "Call 1930" hovered
    const callBtn = page.locator('.landing-hero a[href="tel:1930"]');
    await callBtn.waitFor({ state: "visible" });
    await callBtn.hover();
    await page.waitForTimeout(750);
    const shot1 = path.join(SCREENSHOT_DIR, "desktop-landing-top-hover.png");
    await page.screenshot({ path: shot1 });
    results.screenshots.push(shot1);

    // Verify <a> FlowButton ("File a complaint online") text colour follows Tailwind classes
    const fileBtn = page.locator('.landing-hero a[href="https://cybercrime.gov.in/"]');
    const restColor = await fileBtn.evaluate(el => getComputedStyle(el).color);
    await fileBtn.hover();
    await page.waitForTimeout(750);
    const hoverColor = await fileBtn.evaluate(el => getComputedStyle(el).color);
    if (restColor === "rgb(255, 255, 255)" && hoverColor === "rgb(11, 18, 30)") {
      ok("FlowButton <a> cascade", `rest=${restColor}, hover=${hoverColor}`);
    } else {
      fail("FlowButton <a> cascade", `expected rest=rgb(255, 255, 255) & hover=rgb(11, 18, 30), got rest=${restColor} & hover=${hoverColor}`);
    }

    // Verify FlowButton links & external attributes
    const callHref = await callBtn.getAttribute("href");
    const fileHref = await fileBtn.getAttribute("href");
    const fileTarget = await fileBtn.getAttribute("target");
    const fileRel = await fileBtn.getAttribute("rel");
    const fileSrOnly = await fileBtn.locator(".sr-only").textContent();
    if (
      callHref === "tel:1930" &&
      fileHref === "https://cybercrime.gov.in/" &&
      fileTarget === "_blank" &&
      fileRel === "noopener noreferrer" &&
      fileSrOnly?.includes("opens in a new tab")
    ) {
      ok("Hero FlowButton links", "tel:1930 and external cybercrime.gov.in verified");
    } else {
      fail("Hero FlowButton links", JSON.stringify({ callHref, fileHref, fileTarget, fileRel, fileSrOnly }));
    }

    // Verify expanding circle covers "File a complaint online" at Larger text size
    await page.evaluate(() => document.documentElement.setAttribute("data-scale", "lg"));
    await fileBtn.hover();
    await page.waitForTimeout(750);
    const circleCovers = await fileBtn.evaluate(el => {
      const btnRect = el.getBoundingClientRect();
      const circle = el.querySelector("span[aria-hidden='true']");
      if (!circle) return { ok: false, reason: "no circle element" };
      const cRect = circle.getBoundingClientRect();
      return {
        ok: cRect.width >= btnRect.width && cRect.height >= btnRect.height,
        btn: { w: Math.round(btnRect.width), h: Math.round(btnRect.height) },
        circle: { w: Math.round(cRect.width), h: Math.round(cRect.height) }
      };
    });
    if (circleCovers.ok) {
      ok("FlowButton circle coverage at Larger text", JSON.stringify(circleCovers));
    } else {
      fail("FlowButton circle coverage at Larger text", JSON.stringify(circleCovers));
    }
    await page.evaluate(() => document.documentElement.setAttribute("data-scale", "md"));

    // Screenshot 2: landing bottom closing banner
    await page.locator(".landing-closing").scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    const shot2 = path.join(SCREENSHOT_DIR, "desktop-landing-bottom.png");
    await page.screenshot({ path: shot2 });
    results.screenshots.push(shot2);

    // Screenshot 3: open dropdown ("I need help")
    await page.evaluate(() => window.scrollTo(0, 0));
    const helpTrigger = page.locator("button.nav-dd-trigger", { hasText: "I need help" });
    await helpTrigger.click();
    await page.locator(".nav-dd-panel").waitFor({ state: "visible" });
    const shot3 = path.join(SCREENSHOT_DIR, "desktop-dropdown-open.png");
    await page.screenshot({ path: shot3 });
    results.screenshots.push(shot3);
    await page.keyboard.press("Escape");

    // Keyboard tests: skip link, dropdown Enter/Space/Escape, focus not hidden behind sticky header
    await page.goto("about:blank");
    await page.goto(`${BASE_URL}/#overview`, { waitUntil: "networkidle" });
    await page.keyboard.press("Tab");
    const firstFocusedClass = await page.evaluate(() => document.activeElement?.className || "");
    if (firstFocusedClass.includes("skip-link")) {
      await page.keyboard.press("Enter");
      const mainId = await page.evaluate(() => document.activeElement?.id);
      if (mainId === "main") {
        ok("Skip link", "First Tab lands on .skip-link and Enter focuses #main");
      } else {
        fail("Skip link", `Enter focused #${mainId} instead of #main`);
      }
    } else {
      fail("Skip link", `First Tab focused '${firstFocusedClass}' instead of .skip-link`);
    }

    // Test dropdown triggers with Enter, Space, Escape
    for (const label of ["I need help", "Is this safe?", "Stay safe"]) {
      const trig = page.locator("button.nav-dd-trigger", { hasText: label });
      await trig.focus();
      await page.keyboard.press("Enter");
      const expAfterEnter = await trig.getAttribute("aria-expanded");
      await page.keyboard.press("Escape");
      const expAfterEsc = await trig.getAttribute("aria-expanded");
      const focusReturned = await trig.evaluate(el => document.activeElement === el);

      await page.keyboard.press("Space");
      const expAfterSpace = await trig.getAttribute("aria-expanded");
      await page.keyboard.press("Escape");

      if (expAfterEnter === "true" && expAfterEsc === "false" && expAfterSpace === "true" && focusReturned) {
        ok(`Keyboard dropdown (${label})`, "Enter/Space open, Escape closes and returns focus");
      } else {
        fail(`Keyboard dropdown (${label})`, JSON.stringify({ expAfterEnter, expAfterEsc, expAfterSpace, focusReturned }));
      }
    }

    // Tab through landing page and check focus is never hidden behind sticky header
    await page.goto(`${BASE_URL}/#overview`, { waitUntil: "networkidle" });
    let hiddenFocusIssues = [];
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press("Tab");
      const info = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el || el === document.body) return null;
        const header = document.querySelector(".site-header");
        const inHeader = header?.contains(el);
        const isSkipLink = el.classList?.contains("skip-link");
        const hRect = header?.getBoundingClientRect();
        const eRect = el.getBoundingClientRect();
        return {
          tag: el.tagName,
          text: (el.textContent || "").trim().slice(0, 30),
          inHeader,
          obscured: !inHeader && !isSkipLink && hRect && eRect.height > 0 && eRect.top < hRect.bottom - 2 && eRect.bottom > hRect.top
        };
      });
      if (info?.obscured) {
        hiddenFocusIssues.push(info);
      }
    }
    if (hiddenFocusIssues.length === 0) {
      ok("Focus visibility under sticky header", "No focused elements obscured by .site-header");
    } else {
      fail("Focus visibility under sticky header", JSON.stringify(hiddenFocusIssues));
    }

    // Keyboard focus triggers FlowButton animation
    await fileBtn.focus();
    await page.waitForTimeout(750);
    const focusColor = await fileBtn.evaluate(el => getComputedStyle(el).color);
    if (focusColor === "rgb(11, 18, 30)") {
      ok("FlowButton keyboard focus animation", `focus color=${focusColor}`);
    } else {
      fail("FlowButton keyboard focus animation", `expected rgb(11, 18, 30), got ${focusColor}`);
    }

    // Screenshot 5: #analyze scrolled down 400px with header still pinned
    await page.goto(`${BASE_URL}/#analyze`, { waitUntil: "networkidle" });
    await page.evaluate(() => window.scrollTo(0, 400));
    await page.waitForTimeout(200);
    const headerTop = await page.locator(".site-header").evaluate(el => el.getBoundingClientRect().top);
    const shot5 = path.join(SCREENSHOT_DIR, "desktop-analyze-scrolled.png");
    await page.screenshot({ path: shot5 });
    results.screenshots.push(shot5);
    if (Math.abs(headerTop) <= 1) {
      ok("Sticky header on #analyze scroll", `header top=${headerTop}px`);
    } else {
      fail("Sticky header on #analyze scroll", `header top=${headerTop}px`);
    }

    // Deep link #recovery loads directly
    await page.goto(`${BASE_URL}/#recovery`, { waitUntil: "networkidle" });
    const recH1 = await page.locator("main h1").textContent();
    if (recH1 && recH1.trim().length > 0) {
      ok("Deep link #recovery", `h1="${recH1.trim()}"`);
    } else {
      fail("Deep link #recovery", "Missing h1");
    }

    // Every nav link reaches the right route
    const expectedRoutes = [
      "overview", "companion", "recovery", "timeline", "second",
      "analyze", "verify", "journey", "family", "simulate"
    ];
    let routeFailures = [];
    for (const r of expectedRoutes) {
      await page.goto(`${BASE_URL}/#${r}`, { waitUntil: "networkidle" });
      const hash = await page.evaluate(() => window.location.hash);
      const h1 = await page.locator("main h1").textContent();
      if (hash !== `#${r}` || !h1?.trim()) {
        routeFailures.push({ r, hash, h1 });
      }
    }
    if (routeFailures.length === 0) {
      ok("All 10 routes", "All routes load with non-empty h1");
    } else {
      fail("All 10 routes", JSON.stringify(routeFailures));
    }

    // Demo walkthrough runs to the end
    await page.goto(`${BASE_URL}/#overview`, { waitUntil: "networkidle" });
    await page.locator("summary", { hasText: "See an example case" }).click();
    await page.getByRole("button", { name: /Walk me through this example/i }).click();
    for (let step = 0; step < 5; step++) {
      const btn = page.locator(".demobar-actions button.btn.accent");
      await btn.waitFor({ state: "visible" });
      await btn.click();
      await page.waitForTimeout(150);
    }
    const endHash = await page.evaluate(() => window.location.hash);
    if (endHash === "#overview") {
      ok("Demo walkthrough", "Completed all 5 steps and returned to #overview");
    } else {
      fail("Demo walkthrough", `Ended at ${endHash} instead of #overview`);
    }

    if (consoleErrors.length === 0 && badResponses.length === 0) {
      ok("Console & network", "0 console errors, 0 HTTP >= 400 responses");
    } else {
      fail("Console & network", JSON.stringify({ consoleErrors, badResponses }));
    }

    await desktopCtx.close();

    // =========================================================================
    // 2. Reduced Motion FlowButton Check
    // =========================================================================
    const rmCtx = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      reducedMotion: "reduce"
    });
    const rmPage = await rmCtx.newPage();
    await rmPage.goto(`${BASE_URL}/#overview`, { waitUntil: "networkidle" });
    const rmFileBtn = rmPage.locator('.landing-hero a[href="https://cybercrime.gov.in/"]');
    const rmCheck = await rmFileBtn.evaluate(el => {
      const circle = el.querySelector("span[aria-hidden='true']");
      const circleDisplay = circle ? getComputedStyle(circle).display : null;
      const transitionDur = getComputedStyle(el).transitionDuration;
      return { circleDisplay, transitionDur };
    });
    if (rmCheck.circleDisplay === "none" && (rmCheck.transitionDur === "0s" || rmCheck.transitionDur === "0ms")) {
      ok("FlowButton reduced-motion", JSON.stringify(rmCheck));
    } else {
      fail("FlowButton reduced-motion", JSON.stringify(rmCheck));
    }
    await rmCtx.close();

    // =========================================================================
    // 3. Mobile (390x844) & Narrow (320px) & 200% Zoom Reflow
    // =========================================================================
    const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mPage = await mobileCtx.newPage();
    await mPage.goto(`${BASE_URL}/#overview`, { waitUntil: "networkidle" });
    await mPage.locator("button.mobile-menu-toggle").click();
    await mPage.locator("#mobile-nav-panel").waitFor({ state: "visible" });
    const shot4 = path.join(SCREENSHOT_DIR, "mobile-menu-open.png");
    await mPage.screenshot({ path: shot4 });
    results.screenshots.push(shot4);
    await mobileCtx.close();

    // 320px reflow + FlowButton label/arrow overlap check
    const narrowCtx = await browser.newContext({ viewport: { width: 320, height: 640 } });
    const nPage = await narrowCtx.newPage();
    const reflowIssues = [];
    for (const r of ["overview", "companion", "analyze", "recovery"]) {
      await nPage.goto(`${BASE_URL}/#${r}`, { waitUntil: "networkidle" });
      const overflow = await nPage.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth
      }));
      if (overflow.scrollWidth > overflow.innerWidth) {
        reflowIssues.push({ route: r, ...overflow });
      }
    }
    await nPage.goto(`${BASE_URL}/#overview`, { waitUntil: "networkidle" });
    const arrowOverlap = await nPage.locator('.landing-hero a[href="https://cybercrime.gov.in/"]').evaluate(el => {
      const svgs = el.querySelectorAll("svg");
      const rightArrow = svgs[svgs.length - 1];
      const labelSpan = el.querySelector("span.relative > span:not([aria-hidden])");
      if (!rightArrow || !labelSpan) return { ok: false, reason: "missing elements" };
      const aRect = rightArrow.getBoundingClientRect();
      const lRect = labelSpan.getBoundingClientRect();
      return {
        ok: lRect.right <= aRect.left + 1,
        labelRight: Math.round(lRect.right),
        arrowLeft: Math.round(aRect.left)
      };
    });
    if (reflowIssues.length === 0 && arrowOverlap.ok) {
      ok("320px reflow & FlowButton label/arrow", JSON.stringify(arrowOverlap));
    } else {
      fail("320px reflow & FlowButton label/arrow", JSON.stringify({ reflowIssues, arrowOverlap }));
    }
    await narrowCtx.close();

    // 200% zoom equivalent (640x450 CSS viewport)
    const zoomCtx = await browser.newContext({ viewport: { width: 640, height: 450 } });
    const zPage = await zoomCtx.newPage();
    const zoomIssues = [];
    for (const r of ["overview", "companion", "analyze", "recovery"]) {
      await zPage.goto(`${BASE_URL}/#${r}`, { waitUntil: "networkidle" });
      const overflow = await zPage.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth
      }));
      if (overflow.scrollWidth > overflow.innerWidth) {
        zoomIssues.push({ route: r, ...overflow });
      }
    }
    if (zoomIssues.length === 0) {
      ok("200% zoom reflow", "0 horizontal overflow across tested routes");
    } else {
      fail("200% zoom reflow", JSON.stringify(zoomIssues));
    }
    await zoomCtx.close();

    // =========================================================================
    // 4. axe-core Accessibility Audit on #overview, #companion, #analyze, #recovery (light + dark)
    // =========================================================================
    for (const theme of ["light", "dark"]) {
      const axeCtx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      await axeCtx.addInitScript(t => {
        localStorage.setItem("cyberseva-theme", t);
      }, theme);
      const aPage = await axeCtx.newPage();

      for (const r of ["overview", "companion", "analyze", "recovery"]) {
        await aPage.goto(`${BASE_URL}/#${r}`, { waitUntil: "networkidle" });
        await aPage.waitForTimeout(350);
        const axeRes = await new AxeBuilder({ page: aPage }).analyze();
        const seriousOrCritical = axeRes.violations.filter(
          v => v.impact === "serious" || v.impact === "critical"
        );
        results.axe.push({
          theme,
          route: r,
          totalViolations: axeRes.violations.length,
          seriousOrCriticalCount: seriousOrCritical.length,
          violations: axeRes.violations.map(v => ({
            id: v.id,
            impact: v.impact,
            help: v.help,
            nodes: v.nodes.map(n => n.target)
          }))
        });
        if (seriousOrCritical.length === 0) {
          ok(`axe-core (${theme} #${r})`, `${axeRes.violations.length} total, 0 serious/critical`);
        } else {
          fail(
            `axe-core (${theme} #${r})`,
            JSON.stringify(seriousOrCritical.map(v => ({ id: v.id, impact: v.impact, targets: v.nodes.map(n => n.target) })))
          );
        }
      }
      await axeCtx.close();
    }
  } finally {
    await browser.close();
  }

  console.log("\n=== SUMMARY ===");
  console.log(`Passed: ${results.passed.length}`);
  console.log(`Failed: ${results.failed.length}`);
  console.log("Screenshots:", results.screenshots);
  if (results.failed.length > 0) {
    console.error("Failures:", JSON.stringify(results.failed, null, 2));
    process.exitCode = 1;
  }
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
