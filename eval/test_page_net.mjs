import { spawn } from 'node:child_process';
import { rmSync, mkdirSync } from 'node:fs';

const TARGET_URL = "https://ver2---saarthi-tzmkvprbra-el.a.run.app";
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const USER_DATA = "C:\\Users\\utsav\\AppData\\Local\\Temp\\saarthi_chrome_net";

try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
mkdirSync(USER_DATA, { recursive: true });

const PORT = 9557;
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
        console.log("<-- Response received:", msg.params.response.status, msg.params.response.url);
      }
    } else if (msg.method === "Network.loadingFailed") {
      console.log("<-- Loading FAILED:", msg.params.errorText, msg.params.canceled);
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

  // Call openProofViewer directly from JS
  console.log("Calling openProofViewer directly...");
  const res = await send("Runtime.evaluate", {
    expression: `(() => {
      const img = document.getElementById('proof-page-img');
      img.src = '/api/page-image?exam_id=nta_jeemain2027&file=NTA_JEEMain2027_InformationBulletin.pdf&page=9';
      return { set: true, src: img.src };
    })()`,
    returnByValue: true
  });
  console.log("Evaluation result:", res.result?.result?.value);

  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const chk = await send("Runtime.evaluate", {
      expression: `(() => {
        const img = document.getElementById('proof-page-img');
        return {
          complete: img.complete,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          currentSrc: img.currentSrc
        };
      })()`,
      returnByValue: true
    });
    console.log(`Poll [${i}]:`, chk.result?.result?.value);
    if (chk.result?.result?.value?.naturalWidth > 0) break;
  }

  ws.close();
} finally {
  chrome.kill();
  try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
}
