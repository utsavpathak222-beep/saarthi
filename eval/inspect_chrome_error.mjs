import { spawn } from 'node:child_process';
import { rmSync, mkdirSync } from 'node:fs';

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const USER_DATA = "C:\\Users\\utsav\\saarthi\\.chrome_tmp";

try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
mkdirSync(USER_DATA, { recursive: true });

const chrome = spawn(CHROME_PATH, [
  "--headless=new",
  "--remote-debugging-port=9222",
  "--remote-allow-origins=*",
  `--user-data-dir=${USER_DATA}`,
  "https://ver2---saarthi-tzmkvprbra-el.a.run.app"
]);

await new Promise(r => setTimeout(r, 4000));
const list = await (await fetch("http://127.0.0.1:9222/json/list")).json();
const target = list.find(t => t.type === "page") || list[0];
console.log("Target:", target.url, target.title);

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);

ws.onmessage = e => {
  const d = JSON.parse(e.data);
  if (d.id === 1) {
    console.log("Details:\n", d.result.result.value);
    ws.close();
    chrome.kill();
    process.exit(0);
  }
};

ws.send(JSON.stringify({
  id: 1,
  method: "Runtime.evaluate",
  params: { expression: "document.body.innerText" }
}));
