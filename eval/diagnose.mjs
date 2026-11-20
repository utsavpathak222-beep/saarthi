import { spawn } from 'node:child_process';
import { rmSync, mkdirSync } from 'node:fs';

const TARGET_URL = "http://127.0.0.1:8085";
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const USER_DATA = "C:\\Users\\utsav\\AppData\\Local\\Temp\\saarthi_chrome_diag";

try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
mkdirSync(USER_DATA, { recursive: true });

const chrome = spawn(CHROME_PATH, [
  "--headless=new",
  "--remote-debugging-port=9222",
  "--remote-allow-origins=*",
  `--user-data-dir=${USER_DATA}`,
  TARGET_URL
]);

setTimeout(async () => {
  try {
    const list = await (await fetch("http://127.0.0.1:9222/json/list")).json();
    const target = list.find(t => t.type === "page") || list[0];
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    ws.onopen = async () => {
      let id = 1;
      const send = (m, p = {}) => new Promise(res => {
        const i = id++;
        const fn = e => {
          const d = JSON.parse(e.data);
          if (d.id === i) {
            ws.removeEventListener('message', fn);
            res(d);
          }
        };
        ws.addEventListener('message', fn);
        ws.send(JSON.stringify({ id: i, method: m, params: p }));
      });

      await send("Page.enable");
      await send("Runtime.enable");

      ws.onmessage = e => {
        const d = JSON.parse(e.data);
        if (d.method === 'Runtime.exceptionThrown') {
          console.error("BROWSER EXCEPTION:", JSON.stringify(d.params.exceptionDetails));
        }
        if (d.method === 'Runtime.consoleAPICalled') {
          console.log(`BROWSER [${d.params.type}]:`, d.params.args.map(a => a.value || JSON.stringify(a)).join(' '));
        }
      };

      await send("Runtime.evaluate", { expression: "document.getElementById('btn-hero-sample').click();" });
      console.log("Clicked btn-hero-sample, waiting 4 seconds...");
      await new Promise(r => setTimeout(r, 4000));

      const res = await send("Runtime.evaluate", {
        expression: `JSON.stringify({
          headline: document.getElementById('report-card-headline')?.innerText,
          issuesCount: document.querySelectorAll('#report-issues-list .report-issue-row').length,
          issues: Array.from(document.querySelectorAll('#report-issues-list .report-issue-row')).map(r => ({
            title: r.querySelector('.report-issue-title')?.innerText,
            observed: r.querySelector('.report-issue-observed')?.innerText,
            fix: r.querySelector('.report-issue-fix')?.innerText,
            hasFixBtn: !!r.querySelector('.btn-fix-doc'),
            hasProofBtn: !!r.querySelector('.btn-proof-link')
          }))
        })`
      });
      console.log("LOCAL TEST RESULT:", JSON.parse(res.result.result.value));
      chrome.kill();
      try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
      process.exit(0);
    };
  } catch (err) {
    console.error("LOCAL TEST ERROR:", err);
    chrome.kill();
    try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
    process.exit(1);
  }
}, 3000);
