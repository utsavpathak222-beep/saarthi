import { spawn } from 'node:child_process';
import { rmSync, mkdirSync, writeFileSync } from 'node:fs';

const TARGET_URL = process.argv[2] || "https://ver2---saarthi-tzmkvprbra-el.a.run.app";
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const USER_DATA = "C:\\Users\\utsav\\saarthi\\.chrome_tmp";

console.log(`Testing Target URL: ${TARGET_URL}`);

try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
mkdirSync(USER_DATA, { recursive: true });

console.log("Launching headless Chrome on port 9222...");
const chrome = spawn(CHROME_PATH, [
  "--headless=new",
  "--remote-debugging-port=9222",
  "--remote-allow-origins=*",
  `--user-data-dir=${USER_DATA}`,
  "--window-size=1280,1000",
  TARGET_URL
], { stdio: "ignore" });

try {
  await new Promise(r => setTimeout(r, 2500));

  console.log("Getting page target from /json/list...");
  const listRes = await fetch("http://127.0.0.1:9222/json/list");
  const targets = await listRes.json();
  const pageTarget = targets.find(t => t.type === "page") || targets[0];
  const wsUrl = pageTarget.webSocketDebuggerUrl;

  console.log(`Connecting WebSocket to: ${wsUrl}...`);
  const ws = new WebSocket(wsUrl);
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

  await send("Page.enable");
  await send("Runtime.enable");

  console.log("Navigating directly to TARGET_URL via CDP...");
  await send("Page.navigate", { url: TARGET_URL });

  console.log("Waiting for page load and hero rendering...");
  await new Promise(r => setTimeout(r, 5000));

  // 1. Verify Hero Elements
  console.log("Checking Hero Elements...");
  const heroCheck = await send("Runtime.evaluate", {
    expression: `(() => {
      const hero = document.getElementById('hero-section');
      const headline = document.getElementById('hero-headline');
      const sub = document.getElementById('hero-sub');
      const btnSample = document.getElementById('btn-hero-sample');
      const btnCatalog = document.getElementById('btn-hero-catalog');
      const btnVoice = document.getElementById('btn-hero-voice');
      const liveLine = document.getElementById('hero-live-text');
      return {
        hasHero: !!hero,
        headline: headline ? headline.textContent.trim() : null,
        sub: sub ? sub.textContent.trim() : null,
        hasBtnSample: !!btnSample,
        btnSampleText: btnSample ? btnSample.textContent.trim() : null,
        hasBtnCatalog: !!btnCatalog,
        btnCatalogText: btnCatalog ? btnCatalog.textContent.trim() : null,
        hasBtnVoice: !!btnVoice,
        btnVoiceText: btnVoice ? btnVoice.textContent.trim() : null,
        liveLineText: liveLine ? liveLine.textContent.trim() : null
      };
    })()`,
    returnByValue: true
  });
  console.log("Hero Check Result:", JSON.stringify(heroCheck.result?.result?.value, null, 2));

  // 2. Click "Try with a sample student"
  console.log("Clicking 'Try with a sample student (JEE Main 2027)' button...");
  await send("Runtime.evaluate", {
    expression: `document.getElementById('btn-hero-sample').click();`
  });

  console.log("Waiting for parallel checks to complete and report card to render (up to 45s)...");
  // Poll until scan overlay is hidden and report card is visible
  let completed = false;
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 1500));
    const checkState = await send("Runtime.evaluate", {
      expression: `(() => {
        const overlay = document.getElementById('scan-overlay-modal');
        const report = document.getElementById('readiness-report-card');
        return {
          overlayVisible: overlay ? overlay.style.display !== 'none' : false,
          reportVisible: report ? report.style.display !== 'none' : false,
          issuesCount: document.querySelectorAll('#report-issues-list .report-issue-row').length
        };
      })()`,
      returnByValue: true
    });
    const state = checkState.result?.result?.value;
    console.log(`Poll [${i + 1}]:`, state);
    if (state && !state.overlayVisible && state.reportVisible && state.issuesCount > 0) {
      completed = true;
      break;
    }
  }

  // 3. Inspect Report Card in detail
  console.log("Inspecting Report Card details...");
  const reportDetails = await send("Runtime.evaluate", {
    expression: `(() => {
      const headline = document.getElementById('report-card-headline');
      const ringText = document.getElementById('ring-text-val');
      const ringLabel = document.getElementById('ring-label-text');
      const issues = Array.from(document.querySelectorAll('#report-issues-list .report-issue-row')).map(row => {
        return {
          title: row.querySelector('.report-issue-title')?.textContent.trim(),
          fix: row.querySelector('.report-issue-fix')?.textContent.trim(),
          cite: row.querySelector('.report-issue-cite')?.textContent.trim()
        };
      });
      const passingSummary = document.getElementById('report-passing-summary');
      const passingRows = Array.from(document.querySelectorAll('#report-passing-list .report-passing-row')).map(r => r.textContent.trim());
      return {
        headline: headline ? headline.textContent.trim() : null,
        ringText: ringText ? ringText.textContent.trim() : null,
        ringLabel: ringLabel ? ringLabel.textContent.trim() : null,
        issuesCount: issues.length,
        issues,
        passingSummary: passingSummary ? passingSummary.textContent.trim() : null,
        passingRows
      };
    })()`,
    returnByValue: true
  });
  console.log("Report Card Result:", JSON.stringify(reportDetails.result?.result?.value, null, 2));

  // 4. Capture screenshot of the report card
  console.log("Capturing screenshot of the Report Card...");
  const screenshotRes = await send("Page.captureScreenshot", { format: "png" });
  if (screenshotRes.result?.data) {
    const buf = Buffer.from(screenshotRes.result.data, "base64");
    writeFileSync("eval/report_card_sample.png", buf);
    console.log("Saved screenshot to eval/report_card_sample.png");
  }

  // 5. Test Hindi Toggle
  console.log("Toggling Hindi...");
  await send("Runtime.evaluate", {
    expression: `document.getElementById('btn-lang-toggle').click();`
  });
  await new Promise(r => setTimeout(r, 1200));

  const hindiCheck = await send("Runtime.evaluate", {
    expression: `(() => {
      const heroHeadline = document.getElementById('hero-headline');
      const reportHeadline = document.getElementById('report-card-headline');
      const ringLabel = document.getElementById('ring-label-text');
      const docNotes = Array.from(document.querySelectorAll('#docs-checklist-list .text-neutral-mid[style*="font-size: 14px"]')).map(el => el.textContent.trim());
      return {
        heroHeadline: heroHeadline ? heroHeadline.textContent.trim() : null,
        reportHeadline: reportHeadline ? reportHeadline.textContent.trim() : null,
        ringLabel: ringLabel ? ringLabel.textContent.trim() : null,
        docNotes
      };
    })()`,
    returnByValue: true
  });
  console.log("Hindi Check Result:", JSON.stringify(hindiCheck.result?.result?.value, null, 2));

  // 6. Test 390px Mobile Viewport
  console.log("Testing 390px mobile viewport...");
  await send("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    deviceScaleFactor: 3,
    mobile: true
  });
  await new Promise(r => setTimeout(r, 1000));

  const mobileCheck = await send("Runtime.evaluate", {
    expression: `(() => {
      return {
        bodyWidth: document.body.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
        hasHorizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
      };
    })()`,
    returnByValue: true
  });
  console.log("Mobile 390px Check Result:", JSON.stringify(mobileCheck.result?.result?.value, null, 2));

  // Capture mobile screenshot
  const mobileScreenshotRes = await send("Page.captureScreenshot", { format: "png" });
  if (mobileScreenshotRes.result?.data) {
    const buf = Buffer.from(mobileScreenshotRes.result.data, "base64");
    writeFileSync("eval/report_card_mobile_390px.png", buf);
    console.log("Saved mobile screenshot to eval/report_card_mobile_390px.png");
  }

  console.log("\nConsole errors:", consoleErrors);
  console.log("Total console errors:", consoleErrors.length);

  ws.close();
} finally {
  chrome.kill();
  try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
}
