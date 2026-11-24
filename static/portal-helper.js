/* Side panel on the sample portal: explains how SAARTHI Autofill works and lets a viewer run it from the page.
   It talks to the installed extension through bridge.js; on real portals the student uses the toolbar icon. */
(function () {
  const css = `
  #sa-help{font:14px/1.45 "Plus Jakarta Sans",system-ui,"Segoe UI",sans-serif;color:#1E1B4B;background:#fff;border:1px solid #D8D6F3;
    border-radius:14px;box-shadow:0 10px 30px -12px rgba(17,14,48,.35);padding:14px 14px 12px;max-width:860px;margin:14px auto 0}
  #sa-help h3{margin:0 0 6px;font-size:15px;color:#27216F}
  #sa-help ol{margin:0 0 10px;padding-left:18px}#sa-help li{margin:3px 0}
  #sa-help .sa-st{font-size:12.5px;color:#6B6894;margin:0 0 8px}
  #sa-help button{width:100%;font:inherit;font-weight:700;border:0;border-radius:10px;padding:9px 12px;background:#3730A3;color:#fff;cursor:pointer}
  #sa-help button[disabled]{opacity:.6;cursor:default}
  #sa-help .sa-log{margin:8px 0 0;padding-left:18px;font-size:13px}#sa-help .sa-log li.ok{color:#047857}#sa-help .sa-log li.err{color:#B91C1C}
  body:has(.st-card) #sa-help{display:none}
  @media (min-width:1380px){#sa-help{position:fixed;right:16px;top:120px;width:236px;margin:0;z-index:5}}`;
  const st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  const box = document.createElement("aside");
  box.id = "sa-help";
  box.setAttribute("aria-label", "How SAARTHI Autofill works");
  box.innerHTML = `<h3>How SAARTHI Autofill works</h3>
    <ol>
      <li>The student logs in to the portal and solves the captcha or OTP.</li>
      <li>They click the SAARTHI icon in the Chrome toolbar, pick which exam this form is for, and press Fill this page.</li>
      <li>The extension reads the labels; SAARTHI matches each one to the profile, plus the answers saved for that exam (exam city, paper), and fills it in yellow. Photo and signature are resized to the limit written on the form.</li>
      <li>The student checks each field, presses Save and Next, and fills again. Payment and submit stay with them.</li>
    </ol>
    <p class="sa-st" id="sa-st">Looking for the extension…</p>
    <button type="button" id="sa-fill">Fill this page now</button>
    <ol class="sa-log" id="sa-log"></ol>`;
  const main = document.querySelector("main");
  main.parentNode.insertBefore(box, main);

  const $ = (id) => document.getElementById(id);
  const ds = document.documentElement.dataset;
  function line(t, c) { const li = document.createElement("li"); li.textContent = t; if (c) li.className = c; $("sa-log").appendChild(li); return li; }

  function onMsg(e) {
    if (e.source !== window || !e.data || e.data.source !== "saarthi-ext") return;
    const d = e.data;
    if (d.type === "status") $("sa-st").textContent = d.connected ? `Extension connected${d.email ? " as " + d.email : ""}.` : "Extension installed, not connected yet: open My profile on SAARTHI and click Connect extension.";
    if (d.type === "progress" && !document.querySelector(".st-card")) {
      if (d.stage === "read") line("Reading labels, field types and options…");
      if (d.stage === "match") line(`Found ${d.detail.fields} fields. Matching them to the profile…`);
      if (d.stage === "fill") line(`Matched ${d.detail.matched}. Filling in yellow…`, "ok");
    }
    if (d.type === "filled" && busy) {
      busy = false;
      $("sa-fill").disabled = false;
      $("sa-fill").textContent = "Fill this page again";
      if (d.ok) {
        const r = d.result;
        line(`Filled ${r.filled}${r.attached && r.attached.length ? ", attached " + r.attached.join(" and ") : ""}. ${r.skipped} skipped on purpose (captcha, OTP, password). ${r.left} left for the student.`, "ok");
        line(r.examId ? "Used the answers saved for the exam picked in the extension." : "No exam picked in the extension, so only the shared profile was used.");
        (r.notes || []).forEach((n) => line(n));
      }
      else line("Could not fill: " + d.error, "err");
    }
  }
  window.addEventListener("message", onMsg);
  let busy = false;

  function check() {
    if (!ds.saarthiExt) { $("sa-st").textContent = "The extension is not installed in this browser. Install it from My profile on SAARTHI."; $("sa-fill").disabled = true; return; }
    if (!ds.saarthiExtFill) { $("sa-st").textContent = "This copy of the extension is older: use the toolbar icon, or reload it on chrome://extensions."; $("sa-fill").disabled = true; return; }
    window.postMessage({ source: "saarthi-page", type: "status" }, location.origin);
  }
  $("sa-fill").onclick = () => {
    $("sa-log").innerHTML = "";
    busy = true;
    $("sa-fill").disabled = true;
    $("sa-fill").textContent = "Filling…";
    window.postMessage({ source: "saarthi-page", type: "fill" }, location.origin);
  };
  // bridge.js runs at document_start, but give it a moment on slow loads.
  setTimeout(check, 300);
})();
