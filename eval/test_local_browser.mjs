import { spawn } from 'node:child_process';
import { rmSync, mkdirSync } from 'node:fs';

const TARGET_URL = "http://127.0.0.1:8085";
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const USER_DATA = "C:\\Users\\utsav\\AppData\\Local\\Temp\\saarthi_chrome_local_test_v6";

try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
mkdirSync(USER_DATA, { recursive: true });

console.log("Launching headless Chrome on port 9888 with target:", TARGET_URL);
const chrome = spawn(CHROME_PATH, [
  "--headless=new",
  "--remote-debugging-port=9888",
  "--remote-allow-origins=*",
  `--user-data-dir=${USER_DATA}`,
  "--window-size=1280,1000",
  TARGET_URL
]);

setTimeout(async () => {
  try {
    const list = await (await fetch("http://127.0.0.1:9888/json/list")).json();
    const target = list.find(t => t.url && t.url.includes("8085")) || list[0];
    console.log("Connected to local tab:", target.url, target.title);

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

      const consoleErrors = [];

      ws.onmessage = e => {
        const d = JSON.parse(e.data);
        if (d.method === 'Runtime.exceptionThrown') {
          console.error("BROWSER EXCEPTION:", JSON.stringify(d.params.exceptionDetails));
          consoleErrors.push(JSON.stringify(d.params.exceptionDetails));
        }
        if (d.method === 'Runtime.consoleAPICalled') {
          if (d.params.type === 'error') {
            console.error(`BROWSER [error]:`, d.params.args.map(a => a.value || JSON.stringify(a)).join(' '));
            consoleErrors.push(d.params.args.map(a => a.value || JSON.stringify(a)).join(' '));
          }
        }
      };

      await send("Page.enable");
      await send("Runtime.enable");

      // Wait 3 seconds for initial load
      console.log("Waiting for page load...");
      await new Promise(r => setTimeout(r, 3000));

      const pageCheck = await send("Runtime.evaluate", {
        expression: `JSON.stringify({
          readyState: document.readyState,
          title: document.title,
          heroMascotPresent: !!document.getElementById('hero-saarthi-mascot'),
          heroMascotClass: document.getElementById('hero-saarthi-mascot')?.className,
          speechText: document.getElementById('mascot-speech-text')?.innerText,
          nameInputPresent: !!document.getElementById('user-first-name-input'),
          bentoTilesCount: document.querySelectorAll('#bento-grid-section .bento-tile')?.length,
          myAppsCount: document.querySelectorAll('#my-apps-list .app-card')?.length,
          myAppsNudge: document.getElementById('saarthi-nudge-text')?.innerText,
          floatingBtnPresent: !!document.getElementById('btn-floating-saarthi'),
          drawerPresent: !!document.getElementById('saarthi-drawer-overlay'),
          cardsCount: document.querySelectorAll('#catalog-cards-container .catalog-item-card')?.length
        })`
      });
      const check = JSON.parse(pageCheck.result.result.value);
      console.log("PAGE CHECK:", check);

      // Test Name Personalization: type "Rahul" and save
      console.log("Testing Name Personalization: saving name 'Rahul'...");
      await send("Runtime.evaluate", {
        expression: `(() => {
          const input = document.getElementById('user-first-name-input');
          const saveBtn = document.getElementById('btn-save-user-name');
          if (input && saveBtn) {
            input.value = "Rahul";
            saveBtn.click();
          }
        })()`
      });
      await new Promise(r => setTimeout(r, 600));

      const nameCheck = await send("Runtime.evaluate", {
        expression: `JSON.stringify({
          savedNameDisplay: document.getElementById('saved-name-display')?.innerText,
          speechText: document.getElementById('mascot-speech-text')?.innerText,
          storedName: localStorage.getItem('saarthi_user_name')
        })`
      });
      console.log("NAME CHECK:", JSON.parse(nameCheck.result.result.value));

      // Test Drawer toggle: click floating button
      console.log("Testing Chat Drawer open...");
      await send("Runtime.evaluate", {
        expression: `document.getElementById('btn-floating-saarthi')?.click();`
      });
      await new Promise(r => setTimeout(r, 500));

      const drawerCheck = await send("Runtime.evaluate", {
        expression: `JSON.stringify({
          drawerDisplay: document.getElementById('saarthi-drawer-overlay')?.style?.display,
          chipsCount: document.querySelectorAll('#drawer-quick-chips .drawer-chip')?.length,
          drawerMessages: document.querySelectorAll('#drawer-messages .chat-bubble')?.length
        })`
      });
      console.log("DRAWER CHECK:", JSON.parse(drawerCheck.result.result.value));

      // Close drawer
      await send("Runtime.evaluate", {
        expression: `document.getElementById('btn-close-drawer')?.click();`
      });
      await new Promise(r => setTimeout(r, 300));

      // Click "See it work in 10 seconds"
      console.log("Clicking 'See it work in 10 seconds' button...");
      await send("Runtime.evaluate", {
        expression: `document.getElementById('btn-hero-sample')?.click();`
      });

      // Poll up to 10 seconds for completion
      let sampleResult = null;
      for (let i = 0; i < 10; i++) {
        await new Promise(r => setTimeout(r, 1000));
        const repRes = await send("Runtime.evaluate", {
          expression: `JSON.stringify({
            mascotClass: document.getElementById('hero-saarthi-mascot')?.className,
            speechText: document.getElementById('mascot-speech-text')?.innerText,
            pipelineDisplay: document.getElementById('readiness-pipeline-section')?.style?.display,
            stepperStage3: document.getElementById('stepper-stage-3')?.className,
            reportDisplay: document.getElementById('readiness-report-card')?.style?.display,
            headline: document.getElementById('report-card-headline')?.innerText,
            issuesCount: document.querySelectorAll('#report-issues-list .issue-comparison-card')?.length,
            fixBtns: document.querySelectorAll('.btn-fix-doc')?.length
          })`
        });
        const rep = JSON.parse(repRes.result.result.value);
        console.log(`Sample flow poll [${i + 1}]:`, rep);
        if (rep.pipelineDisplay === 'block' && rep.issuesCount >= 3) {
          sampleResult = rep;
          break;
        }
      }

      console.log("\n=== CONSOLE ERRORS SUMMARY ===");
      console.log("Total console errors:", consoleErrors.length);
      if (consoleErrors.length > 0) {
        console.error("Errors:", consoleErrors);
      }

      chrome.kill();
      try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
      process.exit(consoleErrors.length === 0 ? 0 : 1);
    };
  } catch (err) {
    console.error("TEST SCRIPT ERROR:", err);
    chrome.kill();
    try { rmSync(USER_DATA, { recursive: true, force: true }); } catch (e) {}
    process.exit(1);
  }
}, 3000);
