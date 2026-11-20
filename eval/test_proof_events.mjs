import { spawn } from 'node:child_process';
import { rmSync, mkdirSync } from 'node:fs';

const TARGET_URL = "https://ver2---saarthi-tzmkvprbra-el.a.run.app";
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const USER_DATA = "C:\\Users\\utsav\\AppData\\Local\\Temp\\saarthi_chrome_ev";

try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
mkdirSync(USER_DATA, { recursive: true });

const PORT = 9558;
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
  const target = list.find(t => t.url && t.url.includes("saarthi")) || list[0];

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);

  let id = 1;
  const callbacks = new Map();
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.method === "Network.requestWillBeSent") {
      if (msg.params.request.url.includes("page-image")) {
        console.log("--> Request sent:", msg.params.request.url);
      }
    } else if (msg.method === "Network.responseReceived") {
      if (msg.params.response.url.includes("page-image")) {
        console.log("<-- Response:", msg.params.response.status, msg.params.response.url);
      }
    } else if (msg.method === "Network.loadingFailed") {
      console.log("<-- Loading FAILED:", msg.params);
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
  await send("Runtime.enable");

  console.log("Triggering sample flow...");
  await send("Runtime.evaluate", { expression: `document.getElementById('btn-hero-sample').click();` });
  
  // Wait until scan overlay is hidden and report card is visible
  console.log("Waiting for report card to be fully rendered...");
  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const chk = await send("Runtime.evaluate", {
      expression: `JSON.stringify({
        overlayDisplay: document.getElementById('scan-overlay-modal')?.style.display,
        issuesCount: document.querySelectorAll('#report-issues-list .report-issue-row').length
      })`
    });
    const c = JSON.parse(chk.result.result.value);
    if (c.overlayDisplay === 'none' && c.issuesCount >= 3) {
      console.log("Report card ready with issues:", c.issuesCount);
      break;
    }
  }

  console.log("Clicking Bulletin p.9 proof button...");
  const clickRes = await send("Runtime.evaluate", {
    expression: `(() => {
      const btn = document.querySelector('.btn-proof-link[data-page="9"]');
      if (!btn) return { error: "No btn found" };
      btn.click();
      return {
        clicked: true,
        file: btn.getAttribute('data-file'),
        page: btn.getAttribute('data-page')
      };
    })()`,
    returnByValue: true
  });
  console.log("Click result:", clickRes.result?.result?.value);

  for (let i = 0; i < 15; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const chk = await send("Runtime.evaluate", {
      expression: `(() => {
        const img = document.getElementById('proof-page-img');
        const spinner = document.getElementById('proof-loading-spinner');
        return {
          imgSrc: img?.src,
          imgComplete: img?.complete,
          imgDisplay: img?.style.display,
          naturalWidth: img?.naturalWidth,
          naturalHeight: img?.naturalHeight,
          spinnerDisplay: spinner?.style.display,
          spinnerText: spinner?.innerText
        };
      })()`,
      returnByValue: true
    });
    console.log(`Poll [${i}]:`, chk.result?.result?.value);
    if (chk.result?.result?.value?.naturalWidth > 0 && chk.result?.result?.value?.imgDisplay === 'block') {
      console.log("SUCCESS! Bulletin page 9 image loaded and displayed.");
      break;
    }
  }

  // Close modal
  await send("Runtime.evaluate", { expression: `document.getElementById('btn-close-proof-modal')?.click();` });
  await new Promise(r => setTimeout(r, 800));

  // Click FAQ p.4 proof button
  console.log("\nClicking FAQ p.4 proof button...");
  const faqClickRes = await send("Runtime.evaluate", {
    expression: `(() => {
      const btn = document.querySelector('.btn-proof-link[data-page="4"]') || document.querySelector('.btn-proof-link[data-file*="FAQ"]');
      if (!btn) return { error: "No FAQ btn found" };
      btn.click();
      return {
        clicked: true,
        file: btn.getAttribute('data-file'),
        page: btn.getAttribute('data-page')
      };
    })()`,
    returnByValue: true
  });
  console.log("FAQ click result:", faqClickRes.result?.result?.value);

  for (let i = 0; i < 15; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const chk = await send("Runtime.evaluate", {
      expression: `(() => {
        const img = document.getElementById('proof-page-img');
        const spinner = document.getElementById('proof-loading-spinner');
        return {
          imgSrc: img?.src,
          imgComplete: img?.complete,
          imgDisplay: img?.style.display,
          naturalWidth: img?.naturalWidth,
          naturalHeight: img?.naturalHeight,
          spinnerDisplay: spinner?.style.display,
          spinnerText: spinner?.innerText
        };
      })()`,
      returnByValue: true
    });
    console.log(`FAQ Poll [${i}]:`, chk.result?.result?.value);
    if (chk.result?.result?.value?.naturalWidth > 0 && chk.result?.result?.value?.imgDisplay === 'block') {
      console.log("SUCCESS! FAQ page 4 image loaded and displayed.");
      break;
    }
  }

  ws.close();
} finally {
  chrome.kill();
  try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
}
