import { spawn } from 'node:child_process';
import { rmSync, mkdirSync, writeFileSync, unlinkSync } from 'node:fs';

const TARGET_URL = "https://ver2---saarthi-tzmkvprbra-el.a.run.app";
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const USER_DATA = "C:\\Users\\utsav\\AppData\\Local\\Temp\\saarthi_chrome_tmp";
const PORT = 9555;

try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
mkdirSync(USER_DATA, { recursive: true });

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

  await send("Page.enable");
  await send("Network.enable");
  await send("Network.setCacheDisabled", { cacheDisabled: true });
  await send("Runtime.enable");

  // Reload page to ensure clean cache and fresh start
  await send("Page.reload", { ignoreCache: true });
  await new Promise(r => setTimeout(r, 3000));

  // If in Hindi, switch to English
  await send("Runtime.evaluate", {
    expression: `
      if (document.documentElement.lang === 'hi' || document.getElementById('lang-toggle-label')?.textContent === 'English') {
        const toggleBtn = document.getElementById('btn-lang-toggle');
        if (toggleBtn) toggleBtn.click();
      }
    `
  });
  await new Promise(r => setTimeout(r, 800));

  // 1. Check Hero section in English
  console.log("\n=== 1. HERO SECTION INSPECTION (ENGLISH) ===");
  const heroData = await send("Runtime.evaluate", {
    expression: `JSON.stringify({
      hasHero: !!document.getElementById('hero-section'),
      headline: document.getElementById('hero-headline')?.innerText,
      sub: document.getElementById('hero-sub')?.innerText,
      btnSampleText: document.getElementById('btn-hero-sample')?.innerText,
      btnCatalogText: document.getElementById('btn-hero-catalog')?.innerText,
      btnVoiceText: document.getElementById('btn-hero-voice')?.innerText,
      liveLineText: document.getElementById('hero-live-text')?.innerText
    })`
  });
  console.log("Hero Data:", JSON.parse(heroData.result.result.value));

  // 2. Click "Try with a sample student (JEE Main 2027)"
  console.log("\n=== 2. TRIGGERING SAMPLE STUDENT FLOW ===");
  await send("Runtime.evaluate", {
    expression: `document.getElementById('btn-hero-sample').click();`
  });

  // Poll for scan overlay to finish and report card to render
  console.log("Polling for parallel checks to complete...");
  let reportReady = false;
  for (let i = 0; i < 35; i++) {
    await new Promise(r => setTimeout(r, 2000));
    const stateRes = await send("Runtime.evaluate", {
      expression: `JSON.stringify({
        overlayDisplay: document.getElementById('scan-overlay-modal')?.style.display,
        reportDisplay: document.getElementById('readiness-report-card')?.style.display,
        issuesCount: document.querySelectorAll('#report-issues-list .report-issue-row').length,
        headline: document.getElementById('report-card-headline')?.innerText,
        ringText: document.getElementById('ring-text-val')?.innerText
      })`
    });
    const state = JSON.parse(stateRes.result.result.value);
    console.log(`Poll [${i + 1}]:`, state);
    if (state.overlayDisplay === 'none' && state.reportDisplay !== 'none' && state.issuesCount >= 3) {
      reportReady = true;
      break;
    }
  }

  // 3. Inspect Report Card in detail
  console.log("\n=== 3. REPORT CARD INSPECTION (ENGLISH) ===");
  const cardDataRes = await send("Runtime.evaluate", {
    expression: `JSON.stringify({
      headline: document.getElementById('report-card-headline')?.innerText,
      sub: document.getElementById('report-card-sub')?.innerText,
      ringText: document.getElementById('ring-text-val')?.innerText,
      ringLabel: document.getElementById('ring-label-text')?.innerText,
      issues: Array.from(document.querySelectorAll('#report-issues-list .report-issue-row')).map(row => ({
        badgeAndTitle: row.querySelector('.report-issue-title')?.innerText,
        observed: row.querySelector('.report-issue-observed')?.innerText,
        fix: row.querySelector('.report-issue-fix')?.innerText,
        cite: row.querySelector('.report-issue-cite')?.innerText
      })),
      passingSummary: document.getElementById('report-passing-summary')?.innerText,
      passingChecks: Array.from(document.querySelectorAll('#report-passing-list .report-passing-row')).map(r => r.textContent?.trim() || r.innerText?.trim())
    })`
  });
  const cardData = JSON.parse(cardDataRes.result.result.value);
  console.log("Report Card Result:\n", JSON.stringify(cardData, null, 2));

  // 4. Capture desktop screenshot
  console.log("\n=== 4. CAPTURING DESKTOP SCREENSHOT ===");
  const scr = await send("Page.captureScreenshot", { format: "png" });
  if (scr.result?.data) {
    writeFileSync("eval/report_card_sample.png", Buffer.from(scr.result.data, "base64"));
    console.log("Saved screenshot to eval/report_card_sample.png");
  }

  // 5. Test Hindi Translation
  console.log("\n=== 5. TESTING HINDI TOGGLE ===");
  await send("Runtime.evaluate", {
    expression: `document.getElementById('btn-lang-toggle').click();`
  });
  await new Promise(r => setTimeout(r, 1200));

  const hindiDataRes = await send("Runtime.evaluate", {
    expression: `JSON.stringify({
      heroHeadline: document.getElementById('hero-headline')?.innerText,
      reportHeadline: document.getElementById('report-card-headline')?.innerText,
      ringLabel: document.getElementById('ring-label-text')?.innerText,
      passingSummary: document.getElementById('report-passing-summary')?.innerText,
      issuesCount: document.querySelectorAll('#report-issues-list .report-issue-row').length,
      issues: Array.from(document.querySelectorAll('#report-issues-list .report-issue-row')).map(row => ({
        badgeAndTitle: row.querySelector('.report-issue-title')?.innerText,
        observed: row.querySelector('.report-issue-observed')?.innerText,
        fix: row.querySelector('.report-issue-fix')?.innerText,
        cite: row.querySelector('.report-issue-cite')?.innerText
      }))
    })`
  });
  console.log("Hindi Data:\n", JSON.stringify(JSON.parse(hindiDataRes.result.result.value), null, 2));

  // 6. Test 390px Mobile Viewport
  console.log("\n=== 6. TESTING 390PX MOBILE VIEWPORT ===");
  await send("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    deviceScaleFactor: 3,
    mobile: true
  });
  await new Promise(r => setTimeout(r, 1000));

  const mobileRes = await send("Runtime.evaluate", {
    expression: `JSON.stringify({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      hasOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
    })`
  });
  console.log("Mobile Viewport Check:", JSON.parse(mobileRes.result.result.value));

  const mobScr = await send("Page.captureScreenshot", { format: "png" });
  if (mobScr.result?.data) {
    writeFileSync("eval/report_card_mobile_390px.png", Buffer.from(mobScr.result.data, "base64"));
    console.log("Saved mobile screenshot to eval/report_card_mobile_390px.png");
  }

  console.log("\n=== 404 NETWORK REQUESTS ===");
  console.log("404 URLs:", notFoundUrls);
  console.log("Total 404s:", notFoundUrls.length);

  console.log("\n=== CONSOLE ERRORS ===");
  console.log("Errors array:", consoleErrors);
  console.log("Total errors:", consoleErrors.length);

  ws.close();
} finally {
  chrome.kill();
  try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
}
