import { spawn } from 'node:child_process';
import { rmSync, mkdirSync, writeFileSync } from 'node:fs';

const TARGET_URL = "https://ver2---saarthi-tzmkvprbra-el.a.run.app";
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const USER_DATA = "C:\\Users\\utsav\\AppData\\Local\\Temp\\saarthi_chrome_ver2";

try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
mkdirSync(USER_DATA, { recursive: true });

const PORT = 9555;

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
  console.log("Reloading target page with clean cache...");
  await send("Page.reload", { ignoreCache: true });
  await new Promise(r => setTimeout(r, 3000));

  // If in Hindi, switch to English first
  await send("Runtime.evaluate", {
    expression: `
      if (document.documentElement.lang === 'hi' || document.getElementById('lang-toggle-label')?.textContent === 'English') {
        const toggleBtn = document.getElementById('btn-lang-toggle');
        if (toggleBtn) toggleBtn.click();
      }
    `
  });
  await new Promise(r => setTimeout(r, 800));

  // 1. Run sample student flow
  console.log("\n=== 1. TRIGGERING SAMPLE STUDENT FLOW ===");
  await send("Runtime.evaluate", {
    expression: `document.getElementById('btn-hero-sample').click();`
  });

  // Poll for scan overlay to finish and report card to render
  console.log("Polling for parallel checks to complete...");
  let initialIssues = 0;
  for (let i = 0; i < 35; i++) {
    await new Promise(r => setTimeout(r, 2000));
    const stateRes = await send("Runtime.evaluate", {
      expression: `JSON.stringify({
        overlayDisplay: document.getElementById('scan-overlay-modal')?.style.display,
        reportDisplay: document.getElementById('readiness-report-card')?.style.display,
        issuesCount: document.querySelectorAll('#report-issues-list .report-issue-row:not(.row-fixed)').length,
        headline: document.getElementById('report-card-headline')?.innerText,
        ringText: document.getElementById('ring-text-val')?.innerText
      })`
    });
    const state = JSON.parse(stateRes.result.result.value);
    console.log(`Poll [${i + 1}]:`, state);
    if (state.overlayDisplay === 'none' && state.reportDisplay !== 'none' && state.issuesCount >= 3) {
      initialIssues = state.issuesCount;
      break;
    }
  }

  console.log(`Initial failing issues count: ${initialIssues}`);

  // 2. Test "Fix it for me" on Photo
  console.log("\n=== 2. TESTING 'FIX IT FOR ME' ON PHOTO ===");
  const photoFixRes = await send("Runtime.evaluate", {
    expression: `(() => {
      const btn = document.querySelector('.btn-fix-doc[data-doc="photo"]');
      if (!btn) return JSON.stringify({ error: "Photo fix button not found" });
      btn.click();
      return JSON.stringify({ clicked: true });
    })()`
  });
  console.log("Photo Fix Clicked:", JSON.parse(photoFixRes.result.result.value));

  // Wait for photo fix to complete and row to turn green
  let photoFixed = false;
  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const chk = await send("Runtime.evaluate", {
      expression: `JSON.stringify({
        headline: document.getElementById('report-card-headline')?.innerText,
        ringText: document.getElementById('ring-text-val')?.innerText,
        failingCount: document.querySelectorAll('#report-issues-list .report-issue-row:not(.row-fixed)').length,
        fixedRows: Array.from(document.querySelectorAll('.report-issue-row.row-fixed')).map(r => r.innerText)
      })`
    });
    const s = JSON.parse(chk.result.result.value);
    console.log(`Photo fix wait [${i + 1}]:`, s);
    if (s.failingCount === 2 && s.fixedRows.length >= 1) {
      photoFixed = true;
      break;
    }
  }
  console.log("Photo Fixed Successfully:", photoFixed);

  // 3. Test "Fix it for me" on Signature
  console.log("\n=== 3. TESTING 'FIX IT FOR ME' ON SIGNATURE ===");
  const sigFixRes = await send("Runtime.evaluate", {
    expression: `(() => {
      const btn = document.querySelector('.btn-fix-doc[data-doc="signature"]');
      if (!btn) return JSON.stringify({ error: "Signature fix button not found" });
      btn.click();
      return JSON.stringify({ clicked: true });
    })()`
  });
  console.log("Signature Fix Clicked:", JSON.parse(sigFixRes.result.result.value));

  let sigFixed = false;
  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const chk = await send("Runtime.evaluate", {
      expression: `JSON.stringify({
        headline: document.getElementById('report-card-headline')?.innerText,
        ringText: document.getElementById('ring-text-val')?.innerText,
        failingCount: document.querySelectorAll('#report-issues-list .report-issue-row:not(.row-fixed)').length,
        fixedRows: Array.from(document.querySelectorAll('.report-issue-row.row-fixed')).map(r => r.innerText)
      })`
    });
    const s = JSON.parse(chk.result.result.value);
    console.log(`Sig fix wait [${i + 1}]:`, s);
    if (s.failingCount === 1 && s.fixedRows.length >= 2) {
      sigFixed = true;
      break;
    }
  }
  console.log("Signature Fixed Successfully:", sigFixed);

  // 4. Test Proof Viewer Modal (Both Bulletin p.9 and FAQ p.4)
  console.log("\n=== 4. TESTING PROOF VIEWER MODAL ===");
  // 4a. Bulletin p.9 (photo citation)
  const openProofRes = await send("Runtime.evaluate", {
    expression: `(() => {
      const btn = document.querySelector('.btn-proof-link[data-page="9"]');
      if (!btn) return JSON.stringify({ error: "Bulletin p.9 proof button not found" });
      btn.click();
      return JSON.stringify({
        clicked: true,
        file: btn.getAttribute('data-file'),
        page: btn.getAttribute('data-page'),
        quote: btn.getAttribute('data-quote')
      });
    })()`
  });
  console.log("Opened Bulletin Proof Viewer:", JSON.parse(openProofRes.result.result.value));

  let bulletinProofLoaded = false;
  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const pChk = await send("Runtime.evaluate", {
      expression: `(() => {
        const modal = document.getElementById('proof-viewer-modal');
        const img = document.getElementById('proof-page-img');
        const spinner = document.getElementById('proof-loading-spinner');
        return JSON.stringify({
          modalDisplay: modal?.style.display,
          imgDisplay: img?.style.display,
          naturalWidth: img?.naturalWidth,
          naturalHeight: img?.naturalHeight,
          spinnerDisplay: spinner?.style.display,
          fileText: document.getElementById('proof-modal-file')?.innerText,
          pageText: document.getElementById('proof-modal-page')?.innerText,
          quoteText: document.getElementById('proof-quote-text')?.innerText
        });
      })()`
    });
    const ps = JSON.parse(pChk.result.result.value);
    console.log(`Bulletin proof modal wait [${i + 1}]:`, ps);
    if (ps.modalDisplay === 'flex' && ps.imgDisplay === 'block' && ps.naturalWidth > 100) {
      bulletinProofLoaded = true;
      break;
    }
  }
  console.log("Bulletin p.9 Proof Image Rendered & Highlighted:", bulletinProofLoaded);

  // Close proof modal
  await send("Runtime.evaluate", {
    expression: `document.getElementById('btn-close-proof-modal')?.click();`
  });
  await new Promise(r => setTimeout(r, 800));

  // 4b. FAQ p.4 (name mismatch citation)
  const openFaqProofRes = await send("Runtime.evaluate", {
    expression: `(() => {
      const btn = document.querySelector('.btn-proof-link[data-page="4"]') || document.querySelector('.btn-proof-link[data-file*="FAQ"]');
      if (!btn) return JSON.stringify({ error: "FAQ p.4 proof button not found" });
      btn.click();
      return JSON.stringify({
        clicked: true,
        file: btn.getAttribute('data-file'),
        page: btn.getAttribute('data-page'),
        quote: btn.getAttribute('data-quote')
      });
    })()`
  });
  console.log("Opened FAQ Proof Viewer:", JSON.parse(openFaqProofRes.result.result.value));

  let faqProofLoaded = false;
  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const pChk = await send("Runtime.evaluate", {
      expression: `(() => {
        const modal = document.getElementById('proof-viewer-modal');
        const img = document.getElementById('proof-page-img');
        const spinner = document.getElementById('proof-loading-spinner');
        return JSON.stringify({
          modalDisplay: modal?.style.display,
          imgDisplay: img?.style.display,
          naturalWidth: img?.naturalWidth,
          naturalHeight: img?.naturalHeight,
          spinnerDisplay: spinner?.style.display,
          fileText: document.getElementById('proof-modal-file')?.innerText,
          pageText: document.getElementById('proof-modal-page')?.innerText,
          quoteText: document.getElementById('proof-quote-text')?.innerText
        });
      })()`
    });
    const ps = JSON.parse(pChk.result.result.value);
    console.log(`FAQ proof modal wait [${i + 1}]:`, ps);
    if (ps.modalDisplay === 'flex' && ps.imgDisplay === 'block' && ps.naturalWidth > 100) {
      faqProofLoaded = true;
      break;
    }
  }
  console.log("FAQ p.4 Proof Image Rendered & Highlighted:", faqProofLoaded);

  // Close proof modal
  await send("Runtime.evaluate", {
    expression: `document.getElementById('btn-close-proof-modal')?.click();`
  });
  await new Promise(r => setTimeout(r, 600));

  // 5. Test Hindi Translation
  console.log("\n=== 5. TESTING HINDI MODE TRANSLATION ===");
  await send("Runtime.evaluate", {
    expression: `document.getElementById('btn-lang-toggle')?.click();`
  });
  await new Promise(r => setTimeout(r, 1200));

  const hindiDataRes = await send("Runtime.evaluate", {
    expression: `JSON.stringify({
      docLang: document.documentElement.lang,
      reportHeadline: document.getElementById('report-card-headline')?.innerText,
      ringLabel: document.getElementById('ring-label-text')?.innerText,
      issues: Array.from(document.querySelectorAll('#report-issues-list .report-issue-row')).map(row => ({
        badgeAndTitle: row.querySelector('.report-issue-title')?.innerText,
        isFixed: row.classList.contains('row-fixed'),
        observed: row.querySelector('.report-issue-observed')?.innerText,
        fix: row.querySelector('.report-issue-fix')?.innerText,
        fixedText: row.querySelector('.fixed-badge-text')?.innerText,
        downloadText: row.querySelector('.btn-download-fixed')?.innerText,
        cite: row.querySelector('.report-issue-cite')?.innerText
      }))
    })`
  });
  const hindiData = JSON.parse(hindiDataRes.result.result.value);
  console.log("Hindi Mode Data:\n", JSON.stringify(hindiData, null, 2));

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
  const mob = JSON.parse(mobileRes.result.result.value);
  console.log("Mobile Viewport Check (390px):", mob);

  const mobScr = await send("Page.captureScreenshot", { format: "png" });
  if (mobScr.result?.data) {
    writeFileSync("eval/report_card_fixed_390px.png", Buffer.from(mobScr.result.data, "base64"));
    console.log("Saved mobile screenshot to eval/report_card_fixed_390px.png");
  }

  // Switch back to desktop for desktop screenshot
  await send("Emulation.clearDeviceMetricsOverride");
  await new Promise(r => setTimeout(r, 800));

  const deskScr = await send("Page.captureScreenshot", { format: "png" });
  if (deskScr.result?.data) {
    writeFileSync("eval/report_card_fixed_desktop.png", Buffer.from(deskScr.result.data, "base64"));
    console.log("Saved desktop screenshot to eval/report_card_fixed_desktop.png");
  }

  console.log("\n=== NETWORK & CONSOLE CHECK ===");
  console.log("Total 404s:", notFoundUrls.length);
  if (notFoundUrls.length > 0) console.log("404 URLs:", notFoundUrls);
  console.log("Total Console Errors:", consoleErrors.length);
  if (consoleErrors.length > 0) console.log("Console Errors:", consoleErrors);

  ws.close();
} finally {
  chrome.kill();
  try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
}
