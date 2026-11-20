import { spawn } from 'node:child_process';
import { rmSync, mkdirSync, writeFileSync } from 'node:fs';

const TARGET_URL = "https://ver3---saarthi-tzmkvprbra-el.a.run.app";
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const USER_DATA = "C:\\Users\\utsav\\AppData\\Local\\Temp\\saarthi_chrome_ver3";

try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
mkdirSync(USER_DATA, { recursive: true });

const PORT = 9556;

console.log("Launching headless Chrome on port", PORT, "with target:", TARGET_URL);
const chrome = spawn(CHROME_PATH, [
  "--headless=new",
  `--remote-debugging-port=${PORT}`,
  "--remote-allow-origins=*",
  `--user-data-dir=${USER_DATA}`,
  "--window-size=1280,1000",
  TARGET_URL
]);

try {
  await new Promise(r => setTimeout(r, 4000));
  const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const target = list.find(t => t.url && t.url.includes("saarthi")) || list.find(t => t.type === "page") || list[0];
  console.log("Connected to page:", target.url, target.title);

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);

  let id = 1;
  const callbacks = new Map();
  const consoleErrors = [];
  const consoleLogs = [];
  const notFoundUrls = [];

  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.method === "Network.responseReceived") {
      if (msg.params.response.status === 404) {
        notFoundUrls.push(msg.params.response.url);
      }
    } else if (msg.method === "Runtime.consoleAPICalled") {
      const text = msg.params.args.map(a => a.value || JSON.stringify(a)).join(" ");
      consoleLogs.push(`[${msg.params.type}] ${text}`);
      if (msg.params.type === "error") {
        consoleErrors.push(text);
      }
    } else if (msg.method === "Runtime.exceptionThrown") {
      consoleErrors.push(JSON.stringify(msg.params.exceptionDetails));
    }
    if (msg.id && callbacks.has(msg.id)) {
      callbacks.get(msg.id)(msg);
      callbacks.delete(msg.id);
    }
  };

  function send(method, params = {}) {
    return new Promise((resolve) => {
      const msgId = id++;
      callbacks.set(msgId, resolve);
      ws.send(JSON.stringify({ id: msgId, method, params }));
    });
  }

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
    if (res.error) {
      console.error("CDP Error:", res.error);
    }
    if (res.result?.exceptionDetails) {
      console.error("CDP Eval Exception:", res.result.exceptionDetails);
    }
    const val = res.result?.result?.value;
    if (!val) {
      console.log("DEBUG: val is falsy, raw res was:", JSON.stringify(res));
    }
    try {
      return val ? JSON.parse(val) : {};
    } catch (e) {
      console.error("JSON parse error on eval value:", val);
      return {};
    }
  };

  await send("Page.enable");
  await send("Network.enable");
  await send("Network.setCacheDisabled", { cacheDisabled: true });
  await send("Runtime.enable");

  // Wait for page to be fully loaded
  console.log("Waiting 4s for initial page load and catalog fetch...");
  await new Promise(r => setTimeout(r, 4000));

  // If in Hindi, switch to English first
  await evalSafe(`() => {
    if (document.documentElement.lang === 'hi' || document.getElementById('lang-toggle-label')?.textContent === 'English') {
      const toggleBtn = document.getElementById('btn-lang-toggle');
      if (toggleBtn) toggleBtn.click();
    }
    return { switched: true };
  }`);
  await new Promise(r => setTimeout(r, 1000));

  // Verify Hero 3-step strip
  const heroCheck = await evalSafe(`() => ({
    heroHeadline: document.getElementById('hero-headline')?.innerText,
    heroStep1: document.getElementById('hero-step-1')?.innerText,
    heroStep2: document.getElementById('hero-step-2')?.innerText,
    heroStep3: document.getElementById('hero-step-3')?.innerText
  })`);
  console.log("Hero Check:", heroCheck);

  // 1. Run sample student flow
  console.log("\n=== 1. TRIGGERING SAMPLE STUDENT FLOW ===");
  await evalSafe(`() => {
    const btn = document.getElementById('btn-hero-sample');
    if (btn) btn.click();
    return { clicked: true };
  }`);

  // Poll for pipeline and report card to render
  console.log("Polling for parallel checks to complete...");
  let initialIssues = 0;
  let repData = null;
  for (let i = 0; i < 35; i++) {
    await new Promise(r => setTimeout(r, 1500));
    const rep = await evalSafe(`() => ({
      pipelineDisplay: document.getElementById('readiness-pipeline-section')?.style?.display,
      stepperStage1: document.getElementById('stepper-stage-1')?.className,
      stepperStage2: document.getElementById('stepper-stage-2')?.className,
      stepperStage3: document.getElementById('stepper-stage-3')?.className,
      inputDocsCount: document.querySelectorAll('#input-docs-list .input-doc-card')?.length,
      inputDocs: Array.from(document.querySelectorAll('#input-docs-list .input-doc-card')).map(d => ({
        name: d.querySelector('.input-doc-name')?.innerText,
        size: d.querySelector('.input-doc-size')?.innerText
      })),
      processChecksCount: document.querySelectorAll('#process-checks-list .process-check-row')?.length,
      processChecks: Array.from(document.querySelectorAll('#process-checks-list .process-check-row')).map(c => ({
        name: c.querySelector('.process-check-name')?.innerText,
        meta: c.querySelector('.process-check-meta')?.innerText,
        className: c.className
      })),
      processFooter: document.getElementById('process-footer-text')?.innerText,
      reportDisplay: document.getElementById('readiness-report-card')?.style?.display,
      headline: document.getElementById('report-card-headline')?.innerText,
      ringVal: document.getElementById('ring-text-val')?.innerText,
      issuesCount: document.querySelectorAll('#report-issues-list .issue-comparison-card')?.length,
      issues: Array.from(document.querySelectorAll('#report-issues-list .issue-comparison-card')).map(r => ({
        badge: r.querySelector('.issue-badge')?.innerText,
        input: r.querySelector('.cell-input .cell-value')?.innerText,
        rule: r.querySelector('.cell-rule .cell-value')?.innerText,
        result: r.querySelector('.cell-result .cell-value')?.innerText,
        observed: r.querySelector('.report-issue-observed')?.innerText,
        fix: r.querySelector('.report-issue-fix')?.innerText,
        fixNote: r.querySelector('.fix-note')?.innerText,
        hasFixBtn: !!r.querySelector('.btn-fix-doc'),
        hasProofBtn: !!r.querySelector('.btn-proof-link')
      })),
      passingSummary: document.getElementById('report-passing-summary')?.innerText,
      passingCount: document.querySelectorAll('#report-passing-list .passing-comparison-card')?.length,
      passingChecks: Array.from(document.querySelectorAll('#report-passing-list .passing-comparison-card')).map(p => ({
        title: p.querySelector('strong')?.textContent?.trim(),
        detail: p.querySelector('span')?.textContent?.trim(),
        input: p.querySelector('.cell-input .cell-value')?.textContent?.trim(),
        rule: p.querySelector('.cell-rule .cell-value')?.textContent?.trim(),
        result: p.querySelector('.cell-result .cell-value')?.textContent?.trim()
      }))
    })`);

    console.log(`Poll [${i + 1}]: Pipeline: ${rep.pipelineDisplay}, Headline: "${rep.headline}", Ring: ${rep.ringVal}, Issues: ${rep.issuesCount}, Passing: ${rep.passingCount}`);

    if (rep.pipelineDisplay === 'block' && rep.issuesCount >= 3) {
      initialIssues = rep.issuesCount;
      repData = rep;
      console.log("\n=== PIPELINE STATE CAPTURED ===");
      console.log("Input Docs:", JSON.stringify(rep.inputDocs, null, 2));
      console.log("Process Checks:", JSON.stringify(rep.processChecks, null, 2));
      console.log("Process Footer:", rep.processFooter);
      console.log("Issues List (Comparison Cards):", JSON.stringify(rep.issues, null, 2));
      console.log("Passing Checks:", JSON.stringify(rep.passingChecks, null, 2));
      break;
    }
  }

  // Verification Assertions on Initial Report:
  console.log("\n=== AUDITING ITEM 1: Dynamic Date & Rule Text ===");
  const windowRow = repData.passingChecks.find(p => p.rule && (p.rule.includes("Closes") || p.rule.includes("Bulletin p.6")));
  const eligRow = repData.passingChecks.find(p => p.rule && p.rule.includes("Bulletin p.22"));
  console.log("Window Row:", windowRow);
  console.log("Eligibility Row:", eligRow);

  console.log("\n=== AUDITING ITEM 3: Signature 438.3 KB Units Consistency ===");
  const sigThumb = repData.inputDocs.find(d => d.name?.toUpperCase().includes("SIGNATURE"));
  const sigIssue = repData.issues.find(i => i.badge?.includes("SIGNATURE"));
  console.log("Signature Thumbnail:", sigThumb);
  console.log("Signature Issue Card:", sigIssue);

  console.log("\n=== AUDITING ITEM 4: Ring Value (Initial 3/6) ===");
  console.log("Initial Ring Value:", repData.ringVal);

  console.log("\n=== AUDITING ITEM 5: Fix Note per Doc Type ===");
  const photoIssue = repData.issues.find(i => i.badge?.includes("PHOTO"));
  console.log("Photo Fix Note:", photoIssue?.fixNote);
  console.log("Signature Fix Note:", sigIssue?.fixNote);

  // 2. Test "Fix it for me" on Photo
  console.log("\n=== 2. TESTING FIX IT FOR ME (PHOTO) ===");
  const photoFixClicked = await evalSafe(`() => {
    const btn = document.querySelector(".btn-fix-doc[data-doc='photo']");
    if (btn) { btn.click(); return { clicked: true }; }
    return { clicked: false, error: "Photo fix button not found" };
  }`);
  console.log("Photo Fix clicked:", photoFixClicked);

  // Poll for photo fix
  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const s = await evalSafe(`() => ({
      headline: document.getElementById('report-card-headline')?.innerText,
      ringVal: document.getElementById('ring-text-val')?.innerText,
      issuesCount: document.querySelectorAll('#report-issues-list .issue-comparison-card:not(.card-fixed)')?.length,
      hasFixedPill: !!document.querySelector('.card-fixed'),
      photoInputVal: document.querySelector('.card-fixed .cell-input .cell-value')?.innerText,
      photoResultVal: document.querySelector('.card-fixed .cell-result .cell-value')?.innerText,
      hasDownloadBtn: !!document.querySelector('.btn-download-fixed')
    })`);
    if (s.hasFixedPill) {
      console.log(`Photo fix verified in ${i + 1}s (Ring: ${s.ringVal}):`, s);
      break;
    }
  }

  // 3. Test "Fix it for me" on Signature
  console.log("\n=== 3. TESTING FIX IT FOR ME (SIGNATURE) ===");
  const sigFixClicked = await evalSafe(`() => {
    const btn = document.querySelector(".btn-fix-doc[data-doc='signature']");
    if (btn) { btn.click(); return { clicked: true }; }
    return { clicked: false, error: "Signature fix button not found" };
  }`);
  console.log("Signature Fix clicked:", sigFixClicked);

  // Poll for signature fix
  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const s = await evalSafe(`() => ({
      headline: document.getElementById('report-card-headline')?.innerText,
      ringVal: document.getElementById('ring-text-val')?.innerText,
      fixedCardsCount: document.querySelectorAll('.issue-comparison-card.card-fixed')?.length,
      sigInputVal: Array.from(document.querySelectorAll('.card-fixed')).find(c => c.innerText.includes('Signature'))?.querySelector('.cell-input .cell-value')?.innerText,
      hasDownloadBtn: !!document.querySelector('.btn-download-fixed')
    })`);
    if (s.fixedCardsCount >= 2) {
      console.log(`Signature fix verified in ${i + 1}s (Ring: ${s.ringVal}):`, s);
      break;
    }
  }

  // 4. Test Official Page Proof Viewer & Mobile 390px Button Clipping Audit
  console.log("\n=== 4. TESTING PROOF VIEWER & CLOSE BUTTON AT 390PX ===");
  // Set mobile viewport to 390px first
  await send("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true
  });
  await new Promise(r => setTimeout(r, 1000));

  const proofClicked = await evalSafe(`() => {
    const btn = document.querySelector(".btn-proof-link");
    if (btn) { btn.click(); return { clicked: true, file: btn.getAttribute('data-file'), page: btn.getAttribute('data-page') }; }
    return { clicked: false };
  }`);
  console.log("Proof button clicked at 390px:", proofClicked);

  // Wait for proof modal to display
  await new Promise(r => setTimeout(r, 3500));
  const proofModalState = await evalSafe(`() => {
    const modal = document.getElementById('proof-viewer-modal');
    const card = document.querySelector('.proof-modal-card');
    const btnClose = document.getElementById('btn-close-proof-modal');
    const btnRect = btnClose ? btnClose.getBoundingClientRect() : null;
    const cardRect = card ? card.getBoundingClientRect() : null;

    return {
      display: modal?.style?.display,
      title: document.getElementById('proof-modal-title')?.innerText,
      file: document.getElementById('proof-modal-file')?.innerText,
      page: document.getElementById('proof-modal-page')?.innerText,
      quote: document.getElementById('proof-quote-text')?.innerText,
      imgDisplay: document.getElementById('proof-page-img')?.style?.display,
      scrollTop: document.getElementById('proof-image-container')?.scrollTop,
      windowWidth: window.innerWidth,
      cardRect: cardRect ? { left: cardRect.left, right: cardRect.right, width: cardRect.width } : null,
      btnCloseRect: btnRect ? { left: btnRect.left, right: btnRect.right, width: btnRect.width } : null,
      isCloseButtonClipped: btnRect ? (btnRect.right > window.innerWidth || btnRect.left < 0) : true
    };
  }`);
  console.log("Proof Modal State at 390px:", proofModalState);

  // Close proof modal
  await evalSafe(`() => {
    document.getElementById('btn-close-proof-modal')?.click();
    return { closed: true };
  }`);
  await new Promise(r => setTimeout(r, 800));

  // 5. Test Hindi Language Toggle & Hindi Fix Notes
  console.log("\n=== 5. TESTING HINDI I18N ===");
  await evalSafe(`() => {
    document.getElementById('btn-lang-toggle')?.click();
    return { toggled: true };
  }`);
  await new Promise(r => setTimeout(r, 1200));

  const hiState = await evalSafe(`() => ({
    lang: document.documentElement.lang,
    heroHeadline: document.getElementById('hero-headline')?.innerText,
    heroStep1: document.getElementById('hero-step-1')?.innerText,
    stage1: document.getElementById('i18n-stage-1')?.innerText,
    panel1Title: document.getElementById('i18n-panel-1-title')?.innerText,
    panel2Title: document.getElementById('i18n-panel-2-title')?.innerText,
    panel3Title: document.getElementById('i18n-panel-3-title')?.innerText,
    yourInputLabel: document.querySelector('.cell-input .cell-label')?.innerText,
    officialRuleLabel: document.querySelector('.cell-rule .cell-label')?.innerText,
    resultLabel: document.querySelector('.cell-result .cell-label')?.innerText
  })`);
  console.log("Hindi Translations Check:", hiState);

  // Toggle back to English
  await evalSafe(`() => {
    document.getElementById('btn-lang-toggle')?.click();
    return { toggled: true };
  }`);
  await new Promise(r => setTimeout(r, 1200));

  // 6. Test 390px Mobile Viewport & Capture Screenshots
  console.log("\n=== 6. CAPTURING SCREENSHOTS (390PX & DESKTOP) ===");
  const overflowCheck = await send("Runtime.evaluate", {
    expression: `JSON.stringify({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      hasHorizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      pipelineWidth: document.getElementById('readiness-pipeline-section')?.offsetWidth
    })`
  });
  console.log("Mobile 390px Overflow Check:", JSON.parse(overflowCheck.result.result.value));

  // Screenshot 390px
  const shot390 = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync("eval/report_card_ver3_390px.png", Buffer.from(shot390.result.data, "base64"));
  console.log("Saved mobile screenshot: eval/report_card_ver3_390px.png");

  // Restore Desktop Viewport & Screenshot
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1280,
    height: 1000,
    deviceScaleFactor: 1,
    mobile: false
  });
  await new Promise(r => setTimeout(r, 1500));

  const shotDesktop = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync("eval/report_card_ver3_desktop.png", Buffer.from(shotDesktop.result.data, "base64"));
  console.log("Saved desktop screenshot: eval/report_card_ver3_desktop.png");

  console.log("\n=== FINAL CONSOLE ERROR AUDIT ===");
  console.log("Total console errors:", consoleErrors.length);
  if (consoleErrors.length > 0) {
    console.error("Console Errors:", consoleErrors);
  } else {
    console.log("PASS: 0 console errors detected throughout entire test run!");
  }

  chrome.kill();
  try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
  process.exit(consoleErrors.length === 0 ? 0 : 1);
} catch (err) {
  console.error("TEST EXECUTION ERROR:", err);
  chrome.kill();
  try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
  process.exit(1);
}
