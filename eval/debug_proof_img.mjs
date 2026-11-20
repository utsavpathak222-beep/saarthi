import { spawn } from 'node:child_process';
import { rmSync, mkdirSync } from 'node:fs';

const TARGET_URL = "https://ver2---saarthi-tzmkvprbra-el.a.run.app";
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const USER_DATA = "C:\\Users\\utsav\\AppData\\Local\\Temp\\saarthi_chrome_dbg";

try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
mkdirSync(USER_DATA, { recursive: true });

const PORT = 9556;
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
    if (msg.method === "Network.responseReceived") {
      console.log("Network response:", msg.params.response.url, msg.params.response.status);
    } else if (msg.method === "Network.loadingFailed") {
      console.log("Network loading failed:", msg.params);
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
  await new Promise(r => setTimeout(r, 8000));

  console.log("Clicking proof button for Bulletin p.9...");
  await send("Runtime.evaluate", {
    expression: `(() => {
      const btn = document.querySelector('.btn-proof-link[data-page="9"]');
      if (btn) btn.click();
    })()`
  });

  for (let i = 0; i < 15; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const r = await send("Runtime.evaluate", {
      expression: `(() => {
        const img = document.getElementById('proof-page-img');
        const spinner = document.getElementById('proof-loading-spinner');
        return {
          src: img ? img.src : null,
          complete: img ? img.complete : null,
          naturalWidth: img ? img.naturalWidth : null,
          display: img ? img.style.display : null,
          spinnerText: spinner ? spinner.innerText : null
        };
      })()`,
      returnByValue: true
    });
    console.log(`Poll [${i}]:`, r.result?.result?.value);
    if (r.result?.result?.value?.naturalWidth > 0) break;
  }

  ws.close();
} finally {
  chrome.kill();
  try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
}
