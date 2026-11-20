import { spawn } from 'node:child_process';
import { rmSync, mkdirSync, writeFileSync } from 'node:fs';

const TARGET_URL = "https://ver8---saarthi-tzmkvprbra-el.a.run.app";
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const USER_DATA = "C:\\Users\\utsav\\AppData\\Local\\Temp\\saarthi_chrome_ver8_full";
const PORT = 9792;

try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
mkdirSync(USER_DATA, { recursive: true });

console.log("Launching headless Chrome on port " + PORT + " for ver8 verification...");
const chrome = spawn(CHROME_PATH, [
  "--headless=new",
  `--remote-debugging-port=${PORT}`,
  "--remote-allow-origins=*",
  "--ignore-certificate-errors",
  "--disable-web-security",
  "--disable-quic",
  "--disable-http2",
  `--user-data-dir=${USER_DATA}`,
  "--window-size=1280,1000",
  "about:blank"
]);

try {
  await new Promise(r => setTimeout(r, 3000));
  const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const target = list[0];
  console.log("Connected to target:", target.url);

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);

  let id = 1;
  const callbacks = new Map();
  const consoleErrors = [];
  const consoleLogs = [];

  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.method === "Runtime.consoleAPICalled") {
      const text = msg.params.args.map(a => a.value || JSON.stringify(a)).join(" ");
      consoleLogs.push(`[${msg.params.type}] ${text}`);
      if (msg.params.type === "error") {
        console.error("BROWSER [error]:", text);
        consoleErrors.push(text);
      }
    } else if (msg.method === "Runtime.exceptionThrown") {
      console.error("BROWSER EXCEPTION:", JSON.stringify(msg.params.exceptionDetails));
      consoleErrors.push(JSON.stringify(msg.params.exceptionDetails));
    }
    if (msg.id && callbacks.has(msg.id)) {
      const cb = callbacks.get(msg.id);
      callbacks.delete(msg.id);
      cb(msg);
    }
  };

  const send = (method, params = {}) => new Promise((resolve) => {
    const msgId = id++;
    callbacks.set(msgId, resolve);
    ws.send(JSON.stringify({ id: msgId, method, params }));
  });

  const evalSafe = async (fnString) => {
    const res = await send("Runtime.evaluate", {
      expression: `(() => {
        try {
          const val = (${fnString})();
          return JSON.stringify(val);
        } catch (e) {
          return JSON.stringify({ error: e.message, stack: e.stack });
        }
      })()`,
      returnByValue: true
    });
    const val = res.result?.result?.value;
    try {
      return val ? JSON.parse(val) : {};
    } catch (e) {
      console.error("JSON parse error:", val);
      return {};
    }
  };

  await send("Page.enable");
  await send("Network.enable");
  await send("Network.setCacheDisabled", { cacheDisabled: true });
  await send("Runtime.enable");

  console.log("Navigating cleanly to", TARGET_URL, "...");
  await send("Page.navigate", { url: TARGET_URL });

  // Wait 4 seconds for full load and initial catalog fetch
  await new Promise(r => setTimeout(r, 4500));

  // 1. Initial State Check (English)
  const initial = await evalSafe(`() => ({
    title: document.title,
    tagline: document.getElementById('i18n-brand-tagline')?.innerText,
    badgeCountInHeader: !!document.getElementById('my-apps-badge-count'),
    badgeCountParentTag: document.getElementById('my-apps-badge-count')?.parentElement?.tagName,
    badgeCountSibling: document.getElementById('my-apps-badge-count')?.previousElementSibling?.id,
    catalogCardsCount: document.querySelectorAll('#catalog-cards-container .catalog-item-card')?.length
  })`);

  console.log("\n=== VER8 INITIAL STATE ===");
  console.log(JSON.stringify(initial, null, 2));

  // 2. Mobile Viewport 360px Header & Layout Check (Requirement 7)
  console.log("\n--- Checking 360px Mobile Viewport ---");
  await send("Emulation.setDeviceMetricsOverride", {
    width: 360,
    height: 800,
    deviceScaleFactor: 2,
    mobile: true
  });
  await new Promise(r => setTimeout(r, 600));

  const check360 = await evalSafe(`() => {
    const title = document.querySelector('.brand-title');
    const tagline = document.querySelector('.brand-tagline');
    const header = document.querySelector('.app-header');
    const actions = document.querySelector('.header-actions-row');
    const titleRect = title?.getBoundingClientRect();
    const taglineRect = tagline?.getBoundingClientRect();
    const actionsRect = actions?.getBoundingClientRect();

    const scrollW = document.documentElement.scrollWidth;
    const clientW = document.documentElement.clientWidth;
    const hasHScroll = scrollW > clientW;

    return {
      viewportWidth: window.innerWidth,
      titleText: title?.innerText,
      taglineText: tagline?.innerText,
      titleWidth: titleRect?.width,
      titleFontSize: window.getComputedStyle(title).fontSize,
      taglineFontSize: window.getComputedStyle(tagline).fontSize,
      taglineWhiteSpace: window.getComputedStyle(tagline).whiteSpace,
      hasHScroll,
      scrollW,
      clientW,
      overlapsActions: titleRect && actionsRect && (titleRect.right > actionsRect.left)
    };
  }`);
  console.log("360px layout metrics:", check360);

  const ss360 = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync("eval/ver8_header_360px.png", Buffer.from(ss360.result.data, "base64"));
  console.log("Saved: eval/ver8_header_360px.png");

  // 3. Test Toast Single Pill Check (Requirement 3)
  console.log("\n--- Testing Single Toast Guarantee ---");
  const toastTest = await evalSafe(`() => {
    showToast("First toast notification");
    showToast("Second toast notification");
    const container = document.getElementById('toast-container');
    const pills = container ? container.querySelectorAll('.toast-pill') : [];
    return {
      pillCount: pills.length,
      currentText: pills[0]?.innerText
    };
  }`);
  console.log("Toast check result:", toastTest);

  // 4. Test My Applications Deadline Format & Header Badge (Requirement 6)
  console.log("\n--- Testing My Applications Deadline Format & Count Badge ---");
  const myAppsCheck = await evalSafe(`() => {
    const apps = getSavedApplications();
    const badge = document.getElementById('my-apps-badge-count');
    const list = document.getElementById('my-apps-list');
    const cards = list ? list.querySelectorAll('.app-card') : [];
    const deadlines = Array.from(cards).map(c => c.querySelector('.app-card-deadline')?.innerText);
    return {
      badgeText: badge?.innerText,
      badgeNextToTitle: badge?.previousElementSibling?.id === 'my-apps-title',
      appsCount: apps.length,
      renderedCount: cards.length,
      deadlines
    };
  }`);
  console.log("My applications check:", myAppsCheck);

  // Capture screenshot of My Applications tracker at 390px
  await send("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true
  });
  await new Promise(r => setTimeout(r, 500));
  await evalSafe(`() => document.getElementById('my-apps-section')?.scrollIntoView({ behavior: 'instant', block: 'start' })`);
  await new Promise(r => setTimeout(r, 500));
  const ssApps = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync("eval/ver8_my_applications_tracker_390px.png", Buffer.from(ssApps.result.data, "base64"));
  console.log("Saved: eval/ver8_my_applications_tracker_390px.png");

  // 5. Run Sample Student Readiness Flow on Desktop (Requirement 1, 2, 4, 5)
  console.log("\n--- Running Sample Student Readiness Flow ---");
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1280,
    height: 1000,
    deviceScaleFactor: 1,
    mobile: false
  });
  await new Promise(r => setTimeout(r, 500));

  await evalSafe(`() => document.getElementById('btn-hero-sample')?.click()`);

  // Wait for flow completion
  let flowDone = false;
  for (let i = 0; i < 35; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const rep = await evalSafe(`() => ({
      active: sampleFlowState?.active,
      done: sampleFlowState?.done,
      total: sampleFlowState?.total,
      stage: document.querySelector('.stepper-item.active .stepper-label')?.innerText,
      issuesCount: document.querySelectorAll('#report-issues-list .issue-comparison-card')?.length,
      fixNameBtn: !!document.getElementById('btn-fix-marksheet-name'),
      speechText: document.getElementById('mascot-speech-text')?.innerText
    })`);

    console.log(`Flow progress [${i + 1}s]:`, rep);
    if (!rep.active && rep.issuesCount >= 3 && rep.fixNameBtn) {
      flowDone = true;
      break;
    }
  }

  // Wait for narration queue to fully empty/log
  await new Promise(r => setTimeout(r, 3500));

  // Retrieve narration history
  const narrations = await evalSafe(`() => window.saarthiNarrationHistory || []`);
  console.log("\n=== FULL NARRATION HISTORY ===");
  narrations.forEach((n, idx) => {
    console.log(`[${idx + 1}] (${n.mascot}) ${n.text}`);
  });

  // Check accuracy of narrations (Requirement 1)
  const sigNarration = narrations.find(n => n.text.toLowerCase().includes("signature") || n.text.includes("हस्ताक्षर"));
  console.log("\nSignature Narration Check:", sigNarration);

  // 6. Inspect Passing Checks & Checkmarks (Requirement 4)
  console.log("\n--- Checking for Double Checkmarks in Passing Checks ---");
  // Expand passing details
  await evalSafe(`() => {
    const det = document.getElementById('report-passing-details');
    if (det) det.open = true;
  }`);
  await new Promise(r => setTimeout(r, 600));

  const checkmarkAudit = await evalSafe(`() => {
    const passingCards = document.querySelectorAll('#passing-checks-list .passing-comparison-card');
    const results = Array.from(passingCards).map(c => ({
      title: c.querySelector('strong:nth-of-type(2)')?.innerText || c.querySelector('.cell-rule .cell-value')?.innerText,
      resultCell: c.querySelector('.cell-result .cell-value')?.innerText
    }));
    const rawHtml = document.getElementById('readiness-report-card')?.innerHTML || '';
    const hasDoubleCheck = rawHtml.includes('✓ ✓');
    return {
      count: passingCards.length,
      results,
      hasDoubleCheck
    };
  }`);
  console.log("Checkmark audit:", checkmarkAudit);

  // 7. Test "Fix it for me" Photo & Signature, then Marksheet Name Fix -> 0 Issues Confetti
  console.log("\n--- Applying Fixes to reach 0 Issues ---");
  console.log("Clicking photo 'Fix it for me'...");
  await evalSafe(`() => document.querySelector('.btn-fix-doc[data-doc="photo"]')?.click()`);
  await new Promise(r => setTimeout(r, 3500));

  console.log("Clicking signature 'Fix it for me'...");
  await evalSafe(`() => document.querySelector('.btn-fix-doc[data-doc="signature"]')?.click()`);
  await new Promise(r => setTimeout(r, 3500));

  // Check issues count after photo and sig
  const intermediateIssues = await evalSafe(`() => document.querySelectorAll('#report-issues-list .issue-comparison-card:not(.card-fixed)')?.length`);
  console.log("Issues remaining after photo & sig fixes (should be 1):", intermediateIssues);

  // Switch to mobile 390px before triggering marksheet name fix to test smooth scroll and confetti on mobile (Requirement 5)
  console.log("\nSwitching to 390px viewport to test smooth scroll & confetti...");
  await send("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true
  });
  await new Promise(r => setTimeout(r, 800));

  console.log("Clicking 'Use the name on my marksheet'...");
  await evalSafe(`() => document.getElementById('btn-fix-marksheet-name')?.click()`);
  await new Promise(r => setTimeout(r, 3500));

  const finalZeroState = await evalSafe(`() => {
    const headline = document.getElementById('report-card-headline');
    const headlineRect = headline?.getBoundingClientRect();
    const inView = headlineRect && headlineRect.top >= 0 && headlineRect.bottom <= window.innerHeight;
    const canvas = document.getElementById('confetti-canvas');
    return {
      headlineText: headline?.innerText,
      headlineTop: headlineRect?.top,
      headlineInView: inView,
      mascotState: document.getElementById('hero-saarthi-mascot')?.className,
      speechText: document.getElementById('mascot-speech-text')?.innerText,
      remainingUnfixedIssues: document.querySelectorAll('#report-issues-list .issue-comparison-card:not(.card-fixed)')?.length,
      confettiCanvasActive: !!canvas
    };
  }`);
  console.log("\n=== 0-ISSUES STATE AT 390PX ===");
  console.log(JSON.stringify(finalZeroState, null, 2));

  // Capture Screenshot: 0-Issues State at 390px
  const ssZero = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync("eval/ver8_zero_issues_390px.png", Buffer.from(ssZero.result.data, "base64"));
  console.log("Saved: eval/ver8_zero_issues_390px.png");

  // 8. Hindi Narration Line Verification
  console.log("\n--- Checking Hindi Narration Lines ---");
  await evalSafe(`() => document.getElementById('btn-lang-toggle')?.click()`);
  await new Promise(r => setTimeout(r, 1000));

  // Run flow in Hindi
  await evalSafe(`() => runSampleStudentFlow()`);
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const rep = await evalSafe(`() => ({ active: sampleFlowState?.active, done: sampleFlowState?.done })`);
    if (!rep.active) break;
  }
  await new Promise(r => setTimeout(r, 3500));

  const hiNarrations = await evalSafe(`() => window.saarthiNarrationHistory || []`);
  console.log("\n=== FULL HINDI NARRATION HISTORY ===");
  hiNarrations.forEach((n, idx) => {
    console.log(`[${idx + 1}] (${n.mascot}) ${n.text}`);
  });

  console.log("\n=== FINAL CONSOLE ERRORS SUMMARY ===");
  console.log("Total console errors:", consoleErrors.length);
  if (consoleErrors.length > 0) {
    console.error("Errors:", consoleErrors);
  }

  chrome.kill();
  try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
  process.exit(consoleErrors.length === 0 ? 0 : 1);

} catch (err) {
  console.error("VERIFICATION RUNNER ERROR:", err);
  chrome.kill();
  try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
  process.exit(1);
}
