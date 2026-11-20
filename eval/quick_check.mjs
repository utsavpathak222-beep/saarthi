import { spawn } from 'node:child_process';
import { rmSync, mkdirSync } from 'node:fs';

const TARGET_URL = "https://ver2---saarthi-tzmkvprbra-el.a.run.app";
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const USER_DATA = "C:\\Users\\utsav\\AppData\\Local\\Temp\\saarthi_chrome_chk";

try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
mkdirSync(USER_DATA, { recursive: true });

const chrome = spawn(CHROME_PATH, [
  "--headless=new",
  "--remote-debugging-port=9666",
  "--remote-allow-origins=*",
  `--user-data-dir=${USER_DATA}`,
  TARGET_URL
]);

setTimeout(async () => {
  try {
    const list = await (await fetch("http://127.0.0.1:9666/json/list")).json();
    const target = list.find(t => t.url && t.url.includes("saarthi")) || list[0];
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
          console.error("PAGE EXCEPTION:", JSON.stringify(d.params.exceptionDetails));
        }
        if (d.method === 'Runtime.consoleAPICalled') {
          console.log(`PAGE [${d.params.type}]:`, d.params.args.map(a => a.value || JSON.stringify(a)).join(' '));
        }
      };

      console.log("Waiting for initial load...");
      await new Promise(r => setTimeout(r, 2000));

      console.log("Triggering click on btn-hero-sample...");
      await send("Runtime.evaluate", {
        expression: `document.getElementById('btn-hero-sample')?.click();`
      });

      // Poll every second for up to 15 seconds
      for (let i = 0; i < 15; i++) {
        await new Promise(r => setTimeout(r, 1000));
        const res = await send("Runtime.evaluate", {
          expression: `JSON.stringify({
            overlay: document.getElementById('scan-overlay-modal')?.style?.display,
            report: document.getElementById('readiness-report-card')?.style?.display,
            headline: document.getElementById('report-card-headline')?.innerText,
            issues: document.querySelectorAll('#report-issues-list .report-issue-row')?.length,
            failingIssues: document.querySelectorAll('#report-issues-list .report-issue-row:not(.row-fixed)')?.length
          })`
        });
        const val = JSON.parse(res.result.result.value);
        console.log(`Poll [${i + 1}]:`, val);
        if (val.overlay === 'none' && val.report !== 'none' && val.issues >= 3) {
          console.log("SUCCESS! All 3 issues rendered!");
          break;
        }
      }

      chrome.kill();
      try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
      process.exit(0);
    };
  } catch (err) {
    console.error("ERROR:", err);
    chrome.kill();
    try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
    process.exit(1);
  }
}, 3000);
