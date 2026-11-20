import { spawn } from 'node:child_process';
import { rmSync, mkdirSync, writeFileSync } from 'node:fs';

const TARGET_URL = "https://ver7---saarthi-tzmkvprbra-el.a.run.app";
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const USER_DATA = "C:\\Users\\utsav\\AppData\\Local\\Temp\\saarthi_chrome_ver7_full";
const PORT = 9791;

try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
mkdirSync(USER_DATA, { recursive: true });

console.log("Launching headless Chrome on port " + PORT + " for ver7 verification...");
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
    heroStep1: document.getElementById('hero-step-1')?.innerText,
    heroStep2: document.getElementById('hero-step-2')?.innerText,
    heroStep3: document.getElementById('hero-step-3')?.innerText,
    bentoTitles: Array.from(document.querySelectorAll('#bento-grid-section .tile-title')).map(el => el.innerText),
    floatingBtnVisible: !!document.getElementById('btn-floating-saarthi'),
    floatingBtnSize: {
      w: document.getElementById('btn-floating-saarthi')?.offsetWidth,
      h: document.getElementById('btn-floating-saarthi')?.offsetHeight
    },
    catalogCardsCount: document.querySelectorAll('#catalog-cards-container .catalog-item-card')?.length,
    trackBtnsCount: document.querySelectorAll('.btn-track-catalog')?.length
  })`);

  console.log("\n=== VER7 INITIAL STATE ===");
  console.log(JSON.stringify(initial, null, 2));

  // Capture Screenshot: Desktop Initial Screen
  const ssDesktop = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync("eval/ver7_first_screen_desktop.png", Buffer.from(ssDesktop.result.data, "base64"));

  // 2. Mobile Viewports Check (360px, 390px, 414px) - Requirement 1
  for (const w of [360, 390, 414]) {
    await send("Emulation.setDeviceMetricsOverride", {
      width: w,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true
    });
    await new Promise(r => setTimeout(r, 500));

    const layout = await evalSafe(`() => {
      const header = document.querySelector('.app-header');
      const brand = document.querySelector('.brand');
      const actions = document.querySelector('.header-actions-row');
      const pill = document.querySelector('.hero-pill-tag');
      const headerRect = header?.getBoundingClientRect();
      const brandRect = brand?.getBoundingClientRect();
      const actionsRect = actions?.getBoundingClientRect();
      const pillRect = pill?.getBoundingClientRect();

      const overlapsPill = headerRect && pillRect && (headerRect.bottom > pillRect.top);
      const overlapsBrandActions = brandRect && actionsRect && (brandRect.right > actionsRect.left);
      const docOverflow = document.documentElement.scrollWidth > document.documentElement.clientWidth;

      return {
        viewportWidth: window.innerWidth,
        headerHeight: headerRect?.height,
        overlapsPill,
        overlapsBrandActions,
        docOverflow,
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth
      };
    }`);
    console.log(`Viewport ${w}px layout check:`, layout);
  }

  // Set viewport to 390px for screenshots
  await send("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true
  });
  await new Promise(r => setTimeout(r, 600));

  // Screenshot 1: First screen at 390px (EN)
  const ss390en = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync("eval/ver7_first_screen_390px_en.png", Buffer.from(ss390en.result.data, "base64"));
  console.log("Saved: eval/ver7_first_screen_390px_en.png");

  // Switch to Hindi and capture Screenshot 2: First screen at 390px (HI)
  await evalSafe(`() => document.getElementById('btn-lang-toggle')?.click()`);
  await new Promise(r => setTimeout(r, 1000));
  const ss390hi = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync("eval/ver7_first_screen_390px_hi.png", Buffer.from(ss390hi.result.data, "base64"));
  console.log("Saved: eval/ver7_first_screen_390px_hi.png");

  // Switch back to English for flow verification
  await evalSafe(`() => document.getElementById('btn-lang-toggle')?.click()`);
  await new Promise(r => setTimeout(r, 800));

  // Reset to desktop for flow run
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1280,
    height: 1000,
    deviceScaleFactor: 1,
    mobile: false
  });
  await new Promise(r => setTimeout(r, 500));

  // 3. Test "Track this" / "Save" on catalog card into My applications (Requirement 4)
  console.log("\nTesting 'Track this' on catalog card...");
  const trackRes = await evalSafe(`() => {
    const card = document.querySelector('.catalog-item-card[data-id="icai_ca_jan2027"]') || document.querySelector('.catalog-item-card');
    const trackBtn = card?.querySelector('.btn-track-catalog');
    if (trackBtn) trackBtn.click();
    return { clickedId: trackBtn?.getAttribute('data-id') };
  }`);
  console.log("Clicked Track this on card:", trackRes);

  await new Promise(r => setTimeout(r, 1200));

  const afterTrack = await evalSafe(`() => ({
    toastPill: document.querySelector('.toast-pill')?.innerText,
    savedAppsCount: document.querySelectorAll('#my-apps-list .app-card')?.length,
    savedApps: Array.from(document.querySelectorAll('#my-apps-list .app-card')).map(c => ({
      title: c.querySelector('.app-title')?.innerText,
      tag: c.querySelector('.app-type-tag')?.innerText,
      deadline: c.querySelector('.app-deadline')?.innerText
    }))
  })`);
  console.log("My applications after tracking:", afterTrack);

  // Capture Screenshot: Catalog Card Saved into My Applications
  await evalSafe(`() => document.getElementById('my-apps-section')?.scrollIntoView({ behavior: 'instant', block: 'start' })`);
  await new Promise(r => setTimeout(r, 500));
  const ssTracked = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync("eval/ver7_catalog_tracked.png", Buffer.from(ssTracked.result.data, "base64"));
  console.log("Saved: eval/ver7_catalog_tracked.png");

  // 4. Test Ask Saarthi Drawer & Dynamic Chips (Requirement 6 & 7)
  console.log("\nTesting Ask Saarthi Drawer at 390px...");
  await send("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true
  });
  await new Promise(r => setTimeout(r, 500));

  // Open drawer
  await evalSafe(`() => document.getElementById('btn-floating-saarthi')?.click()`);
  await new Promise(r => setTimeout(r, 800));

  const drawerInfo = await evalSafe(`() => ({
    drawerOpen: document.getElementById('saarthi-drawer')?.classList.contains('open'),
    closeBtnWidth: document.getElementById('btn-close-drawer')?.offsetWidth,
    closeBtnHeight: document.getElementById('btn-close-drawer')?.offsetHeight,
    chips: Array.from(document.querySelectorAll('#drawer-quick-chips .drawer-chip')).map(c => c.innerText)
  })`);
  console.log("Drawer info:", drawerInfo);

  // Ask question via chip 1
  console.log("Asking question via Chip 1: '" + drawerInfo.chips[0] + "'...");
  await evalSafe(`() => document.getElementById('drawer-chip-1')?.click()`);

  for (let i = 0; i < 15; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const ans = await evalSafe(`() => ({
      text: document.querySelector('#drawer-messages .chat-bubble-saarthi:last-child .chat-msg-text')?.innerText,
      quote: document.querySelector('#drawer-messages .chat-bubble-saarthi:last-child .chat-citation-quote')?.innerText,
      source: document.querySelector('#drawer-messages .chat-bubble-saarthi:last-child .chat-citation-source')?.innerText
    })`);
    if (ans.text && !ans.text.includes("consulting") && !ans.text.includes("देख रहा")) {
      console.log(`Drawer answer arrived in ${i + 1}s:`, ans);
      break;
    }
  }

  // Screenshot 4: Drawer at 390px
  const ssDrawer = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync("eval/ver7_drawer_390px.png", Buffer.from(ssDrawer.result.data, "base64"));
  console.log("Saved: eval/ver7_drawer_390px.png");

  // Close drawer
  await evalSafe(`() => document.getElementById('btn-close-drawer')?.click()`);
  await new Promise(r => setTimeout(r, 600));

  // Switch back to desktop for sample student flow
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1280,
    height: 1000,
    deviceScaleFactor: 1,
    mobile: false
  });
  await new Promise(r => setTimeout(r, 500));

  // 5. Test Sample Student Readiness Flow (Requirements 3, 5, 8, 9)
  console.log("\nStarting Sample Student Flow via 'See it work in 10 seconds'...");
  await evalSafe(`() => document.getElementById('btn-hero-sample')?.click()`);

  // Wait for flow completion (up to 30s)
  let reportResult = null;
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const rep = await evalSafe(`() => ({
      pipelineStage: document.querySelector('.stepper-item.active .stepper-label')?.innerText,
      reportDisplay: document.getElementById('readiness-report-card')?.style?.display,
      headline: document.getElementById('report-card-headline')?.innerText,
      issuesCount: document.querySelectorAll('#report-issues-list .issue-comparison-card')?.length,
      fixNameBtn: !!document.getElementById('btn-fix-marksheet-name'),
      eligibilityFile: pipelineProcessState?.eligibility?.file,
      eligibilityPage: pipelineProcessState?.eligibility?.page,
      speechText: document.getElementById('mascot-speech-text')?.innerText,
      mascotClass: document.getElementById('hero-saarthi-mascot')?.className,
      narrationHistoryLength: window.saarthiNarrationHistory?.length || 0
    })`);

    console.log(`Sample flow poll [${i + 1}s]:`, {
      stage: rep.pipelineStage,
      headline: rep.headline,
      issues: rep.issuesCount,
      fixNameBtn: rep.fixNameBtn,
      speech: rep.speechText,
      narrations: rep.narrationHistoryLength
    });

    if (rep.reportDisplay === 'block' && rep.issuesCount >= 3 && rep.fixNameBtn) {
      reportResult = rep;
      break;
    }
  }

  // Wait for narration queue to advance
  await new Promise(r => setTimeout(r, 3000));

  const narrationList = await evalSafe(`() => window.saarthiNarrationHistory || []`);
  console.log("\n=== TIMESTAMPED NARRATION SEQUENCE LIST ===");
  console.log(JSON.stringify(narrationList, null, 2));

  // 6. Test "Fix it for me" on Photo and Signature
  console.log("\nTesting 'Fix it for me' on photo...");
  await evalSafe(`() => document.querySelector('.btn-fix-doc[data-doc="photo"]')?.click()`);
  await new Promise(r => setTimeout(r, 3500));

  const afterPhoto = await evalSafe(`() => ({
    headline: document.getElementById('report-card-headline')?.innerText,
    speechText: document.getElementById('mascot-speech-text')?.innerText,
    remainingIssues: document.querySelectorAll('#report-issues-list .issue-comparison-card')?.length
  })`);
  console.log("After photo fix (should be 2 issues):", afterPhoto);

  console.log("\nTesting 'Fix it for me' on signature...");
  await evalSafe(`() => document.querySelector('.btn-fix-doc[data-doc="signature"]')?.click()`);
  await new Promise(r => setTimeout(r, 3500));

  const afterSig = await evalSafe(`() => ({
    headline: document.getElementById('report-card-headline')?.innerText,
    speechText: document.getElementById('mascot-speech-text')?.innerText,
    remainingIssues: document.querySelectorAll('#report-issues-list .issue-comparison-card')?.length
  })`);
  console.log("After signature fix (should be 1 issue):", afterSig);

  // 7. Test "Use the name on my marksheet: RAHUL KUMAR SHARMA" -> 0 issues -> Confetti & All Clear (Requirement 3)
  console.log("\nTesting 'Use the name on my marksheet: RAHUL KUMAR SHARMA'...");
  await evalSafe(`() => document.getElementById('btn-fix-marksheet-name')?.click()`);
  await new Promise(r => setTimeout(r, 3500));

  const confettiState = await evalSafe(`() => ({
    headline: document.getElementById('report-card-headline')?.innerText,
    speechText: document.getElementById('mascot-speech-text')?.innerText,
    mascotClass: document.getElementById('hero-saarthi-mascot')?.className,
    remainingIssues: document.querySelectorAll('#report-issues-list .issue-comparison-card')?.length,
    passingChecksCount: document.querySelectorAll('#passing-checks-list .passing-check-row')?.length,
    typedProfName: document.getElementById('prof-name')?.value
  })`);
  console.log("\n=== 0-ISSUES CONFETTI STATE ===");
  console.log(JSON.stringify(confettiState, null, 2));

  // Capture Screenshot 3: 0-Issues Confetti State
  await evalSafe(`() => document.getElementById('readiness-report-card')?.scrollIntoView({ behavior: 'instant', block: 'start' })`);
  await new Promise(r => setTimeout(r, 600));
  const ssConfetti = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync("eval/ver7_confetti_zero_issues.png", Buffer.from(ssConfetti.result.data, "base64"));
  console.log("Saved: eval/ver7_confetti_zero_issues.png");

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