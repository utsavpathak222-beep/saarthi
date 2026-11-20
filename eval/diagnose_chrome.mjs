import { spawn } from 'node:child_process';
import { rmSync, mkdirSync } from 'node:fs';

const TARGET_URL = "https://ver6---saarthi-tzmkvprbra-el.a.run.app";
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const USER_DATA = "C:\\Users\\utsav\\AppData\\Local\\Temp\\saarthi_chrome_diag";
const PORT = 9777;

try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
mkdirSync(USER_DATA, { recursive: true });

console.log("Starting Chrome...");
const chrome = spawn(CHROME_PATH, [
  "--headless=new",
  `--remote-debugging-port=${PORT}`,
  "--remote-allow-origins=*",
  "--ignore-certificate-errors",
  "--disable-web-security",
  "--disable-quic",
  "--disable-http2",
  `--user-data-dir=${USER_DATA}`,
  "about:blank"
]);

await new Promise(r => setTimeout(r, 3000));
const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const target = list[0];
console.log("Connected to target:", target.url);

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);

let id = 1;
const send = (method, params = {}) => new Promise((resolve) => {
  const msgId = id++;
  const handler = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id === msgId) {
      ws.removeEventListener('message', handler);
      resolve(msg);
    }
  };
  ws.addEventListener('message', handler);
  ws.send(JSON.stringify({ id: msgId, method, params }));
});

await send("Page.enable");
await send("Network.enable");
await send("Runtime.enable");

console.log("Navigating to", TARGET_URL, "...");
const navRes = await send("Page.navigate", { url: TARGET_URL });
console.log("Navigation Result:", JSON.stringify(navRes));

await new Promise(r => setTimeout(r, 4000));

const evalRes = await send("Runtime.evaluate", {
  expression: `JSON.stringify({
    url: window.location.href,
    title: document.title,
    bodyLength: document.body.innerHTML.length,
    snippet: document.body.innerText.slice(0, 300)
  })`
});
console.log("Document Info:", evalRes.result?.result?.value);

chrome.kill();
try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
