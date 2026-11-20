import { spawn } from 'node:child_process';
import { rmSync, mkdirSync, writeFileSync } from 'node:fs';

const TARGET_URL = "https://ver4---saarthi-tzmkvprbra-el.a.run.app";
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const USER_DATA = "C:\\Users\\utsav\\AppData\\Local\\Temp\\saarthi_chrome_ver4";

try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
mkdirSync(USER_DATA, { recursive: true });

const PORT = 9557;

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
  await new Promise(r => setTimeout(r, 4500));
  const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const target = list.find(t => t.url && t.url.includes("saarthi")) || list.find(t => t.type === "page") || list[0];
  console.log("Connected to page:", target.url, target.title);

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
    if (res.result?.exceptionDetails) {
      console.error("CDP Eval Exception:", res.result.exceptionDetails);
    }
    const val = res.result?.result?.value;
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

  console.log("Waiting 4s for initial page load...");
  await new Promise(r => setTimeout(r, 4000));

  // Switch to English first if needed
  await evalSafe(`() => {
    if (document.documentElement.lang === 'hi' || document.getElementById('lang-toggle-label')?.textContent === 'English') {
      const toggleBtn = document.getElementById('btn-lang-toggle');
      if (toggleBtn) toggleBtn.click();
    }
    return { switched: true };
  }`);
  await new Promise(r => setTimeout(r, 1000));

  // 1. Run sample student flow in EN
  console.log("\n=== 1. TRIGGERING SAMPLE STUDENT FLOW (ENGLISH) ===");
  await evalSafe(`() => {
    const btn = document.getElementById('btn-hero-sample');
    if (btn) btn.click();
    return { clicked: true };
  }`);

  // Poll for checks to complete
  let enReport = null;
  for (let i = 0; i < 35; i++) {
    await new Promise(r => setTimeout(r, 1200));
    const rep = await evalSafe(`() => {
      const details = document.getElementById('report-passing-details');
      if (details) details.open = true;

      const inputRows = Array.from(document.querySelectorAll('#input-details-box .input-detail-row')).map(r => ({
        label: r.querySelector('.input-detail-label')?.textContent?.trim(),
        val: r.querySelector('.input-detail-val')?.textContent?.trim()
      }));

      const issues = Array.from(document.querySelectorAll('#report-issues-list .issue-comparison-card')).map(r => ({
        badge: r.querySelector('.issue-badge')?.textContent?.trim(),
        input: r.querySelector('.cell-input .cell-value')?.textContent?.trim(),
        rule: r.querySelector('.cell-rule .cell-value')?.textContent?.trim(),
        result: r.querySelector('.cell-result .cell-value')?.textContent?.trim(),
        observed: r.querySelector('.report-issue-observed')?.textContent?.trim(),
        fix: r.querySelector('.report-issue-fix')?.textContent?.trim(),
        fixNote: r.querySelector('.fix-note')?.textContent?.trim()
      }));

      const passingChecks = Array.from(document.querySelectorAll('#report-passing-list .passing-comparison-card')).map(p => ({
        title: p.querySelector('strong:nth-of-type(2)')?.textContent?.trim() || p.querySelector('strong')?.textContent?.trim(),
        detail: p.querySelector('span:last-child')?.textContent?.trim(),
        input: p.querySelector('.cell-input .cell-value')?.textContent?.trim(),
        rule: p.querySelector('.cell-rule .cell-value')?.textContent?.trim(),
        result: p.querySelector('.cell-result .cell-value')?.textContent?.trim()
      }));

      return {
        pipelineDisplay: document.getElementById('readiness-pipeline-section')?.style?.display,
        headline: document.getElementById('report-card-headline')?.textContent?.trim(),
        ringVal: document.getElementById('ring-text-val')?.textContent?.trim(),
        inputRows,
        issuesCount: issues.length,
        issues,
        passingCount: passingChecks.length,
        passingChecks
      };
    }`);

    if (rep.pipelineDisplay === 'block' && rep.issuesCount >= 3 && rep.passingCount >= 3) {
      enReport = rep;
      console.log(`Poll [${i + 1}]: Checks fully complete!`);
      break;
    }
  }

  console.log("\n--- EN REPORT AUDIT ---");
  console.log("Input Details Rows (Panel 1):", enReport.inputRows);
  const class12RowEN = enReport.inputRows.find(r => r.label && r.label.includes("Class 12"));
  console.log("Class 12 Row (EN):", class12RowEN);

  console.log("Passing Checks (EN):", enReport.passingChecks);
  const photoVisualEN = enReport.passingChecks.find(p => p.rule && p.rule.includes("80% face coverage"));
  console.log("Photo Visual Row (EN):", photoVisualEN);

  // Check for any raw key pattern like 'res_' or 'title_' or 'label_' in EN
  const enAllText = JSON.stringify(enReport);
  const enRawKeys = enAllText.match(/\b(res_|title_|label_|fix_|chk_)[a-zA-Z0-9_]+/g) || [];
  console.log("Raw keys detected in EN report:", enRawKeys);

  // 2. Switch to Hindi and re-audit
  console.log("\n=== 2. SWITCHING TO HINDI (HINDI I18N AUDIT) ===");
  await evalSafe(`() => {
    const btn = document.getElementById('btn-lang-toggle');
    if (btn) btn.click();
    return { toggled: true };
  }`);
  await new Promise(r => setTimeout(r, 1500));

  const hiReport = await evalSafe(`() => {
    const details = document.getElementById('report-passing-details');
    if (details) details.open = true;

    const inputRows = Array.from(document.querySelectorAll('#input-details-box .input-detail-row')).map(r => ({
      label: r.querySelector('.input-detail-label')?.textContent?.trim(),
      val: r.querySelector('.input-detail-val')?.textContent?.trim()
    }));

    const issues = Array.from(document.querySelectorAll('#report-issues-list .issue-comparison-card')).map(r => ({
      badge: r.querySelector('.issue-badge')?.textContent?.trim(),
      input: r.querySelector('.cell-input .cell-value')?.textContent?.trim(),
      rule: r.querySelector('.cell-rule .cell-value')?.textContent?.trim(),
      result: r.querySelector('.cell-result .cell-value')?.textContent?.trim(),
      observed: r.querySelector('.report-issue-observed')?.textContent?.trim(),
      fix: r.querySelector('.report-issue-fix')?.textContent?.trim(),
      fixNote: r.querySelector('.fix-note')?.textContent?.trim()
    }));

    const passingChecks = Array.from(document.querySelectorAll('#report-passing-list .passing-comparison-card')).map(p => ({
      title: p.querySelector('strong:nth-of-type(2)')?.textContent?.trim() || p.querySelector('strong')?.textContent?.trim(),
      detail: p.querySelector('span:last-child')?.textContent?.trim(),
      input: p.querySelector('.cell-input .cell-value')?.textContent?.trim(),
      rule: p.querySelector('.cell-rule .cell-value')?.textContent?.trim(),
      result: p.querySelector('.cell-result .cell-value')?.textContent?.trim()
    }));

    return {
      headline: document.getElementById('report-card-headline')?.textContent?.trim(),
      ringVal: document.getElementById('ring-text-val')?.textContent?.trim(),
      inputRows,
      issuesCount: issues.length,
      issues,
      passingCount: passingChecks.length,
      passingChecks
    };
  }`);

  console.log("\n--- HI REPORT AUDIT ---");
  console.log("Input Details Rows (Panel 1 HI):", hiReport.inputRows);
  const class12RowHI = hiReport.inputRows.find(r => r.label && (r.label.includes("कक्षा 12") || r.label.includes("Class 12")));
  console.log("Class 12 Row (HI):", class12RowHI);

  console.log("Passing Checks (HI):", hiReport.passingChecks);
  const photoVisualHI = hiReport.passingChecks.find(p => p.rule && (p.rule.includes("80% face coverage") || p.rule.includes("Bulletin p.9")));
  console.log("Photo Visual Row (HI):", photoVisualHI);

  // Check for any raw key pattern in HI
  const hiAllText = JSON.stringify(hiReport);
  const hiRawKeys = hiAllText.match(/\b(res_|title_|label_|fix_|chk_)[a-zA-Z0-9_]+/g) || [];
  console.log("Raw keys detected in HI report:", hiRawKeys);

  // 3. Test 390px Mobile Viewport & Capture Screenshots
  console.log("\n=== 3. TESTING 390PX MOBILE VIEWPORT ===");
  await send("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true
  });
  await new Promise(r => setTimeout(r, 1200));

  const mobileCheck = await evalSafe(`() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
    hasHorizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
  })`);
  console.log("390px Mobile Viewport Check:", mobileCheck);

  // Screenshot 390px
  const shot390 = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync("eval/report_card_ver4_390px.png", Buffer.from(shot390.result.data, "base64"));
  console.log("Saved mobile screenshot: eval/report_card_ver4_390px.png");

  // Switch back to English & Desktop Viewport
  await evalSafe(`() => {
    const btn = document.getElementById('btn-lang-toggle');
    if (btn) btn.click();
    return { toggled: true };
  }`);
  await new Promise(r => setTimeout(r, 800));

  await send("Emulation.setDeviceMetricsOverride", {
    width: 1280,
    height: 1000,
    deviceScaleFactor: 1,
    mobile: false
  });
  await new Promise(r => setTimeout(r, 1200));

  const shotDesktop = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync("eval/report_card_ver4_desktop.png", Buffer.from(shotDesktop.result.data, "base64"));
  console.log("Saved desktop screenshot: eval/report_card_ver4_desktop.png");

  console.log("\n=== CONSOLE ERROR AUDIT ===");
  console.log("Total console errors:", consoleErrors.length);
  if (consoleErrors.length > 0) {
    console.error("Errors:", consoleErrors);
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
