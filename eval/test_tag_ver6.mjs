import { spawn } from 'node:child_process';
import { rmSync, mkdirSync, writeFileSync } from 'node:fs';

const TARGET_URL = "https://ver6---saarthi-tzmkvprbra-el.a.run.app";
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const USER_DATA = "C:\\Users\\utsav\\AppData\\Local\\Temp\\saarthi_chrome_ver6_test";
const PORT = 9988;

try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
mkdirSync(USER_DATA, { recursive: true });

console.log(`Launching headless Chrome on port ${PORT} with target: ${TARGET_URL}`);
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

  // Navigate explicitly to ensure fresh clean load
  console.log("Navigating cleanly to target URL...");
  await send("Page.navigate", { url: TARGET_URL });
  
  // Wait until document is ready and title has SAARTHI
  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const titleCheck = await evalSafe(`() => document.title`);
    console.log(`Page load check [${i + 1}s]: title = "${titleCheck}"`);
    if (titleCheck && titleCheck.includes("SAARTHI")) break;
  }
  await new Promise(r => setTimeout(r, 2000));

  // 1. Initial State Check (English)
  const initial = await evalSafe(`() => ({
    title: document.title,
    tagline: document.getElementById('i18n-brand-tagline')?.innerText,
    heroMascotClass: document.getElementById('hero-saarthi-mascot')?.className,
    mascotSpeech: document.getElementById('mascot-speech-text')?.innerText,
    nameInput: !!document.getElementById('user-first-name-input'),
    primaryBtn: document.getElementById('btn-hero-sample')?.innerText,
    secondaryBtn1: document.getElementById('btn-hero-catalog')?.innerText,
    secondaryBtn2: document.getElementById('btn-hero-voice')?.innerText,
    step1: document.getElementById('hero-step-1')?.innerText,
    step2: document.getElementById('hero-step-2')?.innerText,
    step3: document.getElementById('hero-step-3')?.innerText,
    bentoCount: document.querySelectorAll('#bento-grid-section .bento-tile')?.length,
    myAppsCount: document.querySelectorAll('#my-apps-list .app-card')?.length,
    myAppsNudge: document.getElementById('saarthi-nudge-text')?.innerText,
    floatingBtn: !!document.getElementById('btn-floating-saarthi'),
    drawerOverlay: !!document.getElementById('saarthi-drawer-overlay'),
    catalogCardsCount: document.querySelectorAll('#catalog-cards-container .catalog-item-card')?.length
  })`);

  console.log("\n=== VER6 INITIAL STATE ===");
  console.log(JSON.stringify(initial, null, 2));

  // Capture Screenshot 1: Desktop First Screen
  const ss1 = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync("eval/ver6_first_screen_desktop.png", Buffer.from(ss1.result.data, "base64"));
  console.log("Saved: eval/ver6_first_screen_desktop.png");

  // 2. Test Name Personalization: "Rahul"
  console.log("\nTesting Name Personalization: setting name to 'Rahul'...");
  await evalSafe(`() => {
    const inp = document.getElementById('user-first-name-input');
    const btn = document.getElementById('btn-save-user-name');
    if (inp && btn) {
      inp.value = "Rahul";
      btn.click();
    }
  }`);
  await new Promise(r => setTimeout(r, 800));

  const nameCheck = await evalSafe(`() => ({
    savedNameDisplay: document.getElementById('saved-name-display')?.innerText,
    mascotSpeech: document.getElementById('mascot-speech-text')?.innerText,
    storedName: localStorage.getItem('saarthi_user_name')
  })`);
  console.log("Personalization result:", nameCheck);

  // 3. Test Ask Saarthi Chat Drawer
  console.log("\nTesting Ask Saarthi Chat Drawer...");
  await evalSafe(`() => document.getElementById('btn-floating-saarthi')?.click()`);
  await new Promise(r => setTimeout(r, 600));

  console.log("Asking question via Chip 1: 'Can I use blue pen?'...");
  await evalSafe(`() => document.getElementById('drawer-chip-1')?.click()`);

  let drawerAnswer = null;
  for (let i = 0; i < 15; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const ans = await evalSafe(`() => ({
      messagesCount: document.querySelectorAll('#drawer-messages .chat-bubble')?.length,
      lastText: document.querySelector('#drawer-messages .chat-bubble-saarthi:last-child .chat-msg-text')?.innerText,
      lastQuote: document.querySelector('#drawer-messages .chat-bubble-saarthi:last-child .chat-citation-quote')?.innerText,
      hasProofBtn: !!document.querySelector('#drawer-messages .chat-bubble-saarthi:last-child .btn-chat-proof'),
      mascotClass: document.getElementById('drawer-mascot')?.className
    })`);
    if (ans.lastText && !ans.lastText.includes("consulting") && !ans.lastText.includes("देख रहा")) {
      drawerAnswer = ans;
      console.log(`Drawer answer arrived in ${i + 1}s:`, ans);
      break;
    }
  }

  // Screenshot: Drawer open with citation
  const ssDrawer = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync("eval/ver6_chat_drawer_citation.png", Buffer.from(ssDrawer.result.data, "base64"));
  console.log("Saved: eval/ver6_chat_drawer_citation.png");

  // Close drawer
  await evalSafe(`() => document.getElementById('btn-close-drawer')?.click()`);
  await new Promise(r => setTimeout(r, 400));

  // 4. Test Bento Grid click navigation & My Applications status cycling
  console.log("\nTesting Bento Grid tile 'Track' navigation...");
  await evalSafe(`() => document.getElementById('tile-track')?.click()`);
  await new Promise(r => setTimeout(r, 500));

  console.log("Cycling My Applications status pill...");
  await evalSafe(`() => document.querySelector('#my-apps-list .status-pill')?.click()`);
  await new Promise(r => setTimeout(r, 300));
  const appStatus1 = await evalSafe(`() => document.querySelector('#my-apps-list .status-pill .status-text')?.innerText`);
  console.log("Status after click 1:", appStatus1);

  // Capture Screenshot: My Applications Tracking
  const ssTrack = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync("eval/ver6_my_applications_tracking.png", Buffer.from(ssTrack.result.data, "base64"));
  console.log("Saved: eval/ver6_my_applications_tracking.png");

  // 5. Test Sample Student Readiness Flow ("See it work in 10 seconds")
  console.log("\nStarting Sample Student Flow via 'See it work in 10 seconds'...");
  await evalSafe(`() => document.getElementById('btn-hero-sample')?.click()`);

  // Check live process narration during check
  await new Promise(r => setTimeout(r, 800));
  const narrationCheck = await evalSafe(`() => ({
    mascotClass: document.getElementById('hero-saarthi-mascot')?.className,
    speechText: document.getElementById('mascot-speech-text')?.innerText
  })`);
  console.log("Live Process Narration (mid-check):", narrationCheck);

  // Poll for completion (up to 25s)
  let sampleResult = null;
  for (let i = 0; i < 25; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const rep = await evalSafe(`() => ({
      mascotClass: document.getElementById('hero-saarthi-mascot')?.className,
      speechText: document.getElementById('mascot-speech-text')?.innerText,
      pipelineDisplay: document.getElementById('readiness-pipeline-section')?.style?.display,
      stepperStage3: document.getElementById('stepper-stage-3')?.className,
      reportDisplay: document.getElementById('readiness-report-card')?.style?.display,
      headline: document.getElementById('report-card-headline')?.innerText,
      issuesCount: document.querySelectorAll('#report-issues-list .issue-comparison-card')?.length,
      fixBtns: Array.from(document.querySelectorAll('.btn-fix-doc')).map(b => b.getAttribute('data-doc')),
      issues: Array.from(document.querySelectorAll('#report-issues-list .issue-comparison-card')).map(r => ({
        badge: r.querySelector('.issue-badge')?.innerText,
        input: r.querySelector('.cell-input .cell-value')?.innerText,
        rule: r.querySelector('.cell-rule .cell-value')?.innerText,
        result: r.querySelector('.cell-result .cell-value')?.innerText,
        observed: r.querySelector('.observed-line')?.innerText,
        fix: r.querySelector('.report-issue-fix')?.innerText,
        hasProofBtn: !!r.querySelector('.btn-proof-link')
      }))
    })`);

    console.log(`Sample flow poll [${i + 1}s]:`, {
      mascot: rep.mascotClass,
      speech: rep.speechText,
      headline: rep.headline,
      issues: rep.issuesCount
    });

    if (rep.reportDisplay === 'block' && rep.issuesCount >= 3) {
      sampleResult = rep;
      break;
    }
  }

  console.log("\n=== SAMPLE FLOW REPORT CARD RESULT ===");
  console.log(JSON.stringify(sampleResult, null, 2));

  // 6. Test "Fix it for me" on Photo and Signature
  console.log("\nTesting 'Fix it for me' on photo...");
  await evalSafe(`() => document.querySelector('.btn-fix-doc[data-doc="photo"]')?.click()`);
  await new Promise(r => setTimeout(r, 3500));

  const afterPhotoFix = await evalSafe(`() => ({
    headline: document.getElementById('report-card-headline')?.innerText,
    speechText: document.getElementById('mascot-speech-text')?.innerText,
    mascotClass: document.getElementById('hero-saarthi-mascot')?.className,
    fixedBadges: Array.from(document.querySelectorAll('.fixed-badge-tag')).map(el => el.innerText)
  })`);
  console.log("After photo fix:", afterPhotoFix);

  console.log("\nTesting 'Fix it for me' on signature...");
  await evalSafe(`() => document.querySelector('.btn-fix-doc[data-doc="signature"]')?.click()`);
  await new Promise(r => setTimeout(r, 3500));

  const afterSigFix = await evalSafe(`() => ({
    headline: document.getElementById('report-card-headline')?.innerText,
    speechText: document.getElementById('mascot-speech-text')?.innerText,
    mascotClass: document.getElementById('hero-saarthi-mascot')?.className,
    fixedBadges: Array.from(document.querySelectorAll('.fixed-badge-tag')).map(el => el.innerText)
  })`);
  console.log("After signature fix:", afterSigFix);

  // 7. Test Mobile Viewport (390px)
  console.log("\nTesting Mobile Viewport (390px)...");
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
    hasHorizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    heroMascotVisible: !!document.getElementById('hero-saarthi-mascot'),
    floatingBtnVisible: !!document.getElementById('btn-floating-saarthi'),
    reportVisible: !!document.getElementById('readiness-report-card')
  })`);
  console.log("Mobile (390px) Check:", mobileCheck);

  const ssMobile = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync("eval/ver6_first_screen_390px.png", Buffer.from(ssMobile.result.data, "base64"));
  console.log("Saved: eval/ver6_first_screen_390px.png");

  // 8. Test Hindi Translation Toggle
  console.log("\nTesting Hindi Translation Toggle...");
  await evalSafe(`() => document.getElementById('btn-lang-toggle')?.click()`);
  await new Promise(r => setTimeout(r, 1200));

  const hindiCheck = await evalSafe(`() => ({
    tagline: document.getElementById('i18n-brand-tagline')?.innerText,
    mascotSpeech: document.getElementById('mascot-speech-text')?.innerText,
    primaryBtn: document.getElementById('btn-hero-sample')?.innerText,
    myAppsTitle: document.getElementById('i18n-my-apps-title')?.innerText,
    rawKeysFound: Array.from(document.querySelectorAll('*')).some(el => el.innerText && el.innerText.includes('res_'))
  })`);
  console.log("Hindi Check:", hindiCheck);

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
