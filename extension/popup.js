const $ = (id) => document.getElementById(id);
let cfg = {};

let host = "";

async function loadExams() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    host = tab && tab.url ? new URL(tab.url).host : "";
  } catch (e) { host = ""; }
  let ctx = { exams: [], suggested: null };
  try { ctx = await (await saarthiApi(cfg, "/api/me/autofill-context?portal=" + encodeURIComponent(host))).json(); } catch (e) {}
  const sel = $("exam");
  ctx.exams.forEach((x) => { const o = document.createElement("option"); o.value = x.id; o.textContent = x.name; sel.appendChild(o); });
  const saved = (await chrome.storage.local.get("examByHost")).examByHost || {};
  const pick = saved[host] !== undefined ? saved[host] : ctx.suggested || "";
  if ([...sel.options].some((o) => o.value === pick)) sel.value = pick;
  if (!ctx.exams.length) $("exam-hint").textContent = "Track an exam on SAARTHI to pick it here. Without one, SAARTHI fills from your profile only.";
  else if (ctx.suggested && sel.value === ctx.suggested) $("exam-hint").textContent = "Picked from this site's address. Change it if this form is for another exam.";
}

async function load() {
  cfg = await saarthiConfig();
  $("on").hidden = !cfg.key;
  $("off").hidden = !!cfg.key;
  $("email").textContent = cfg.email || "your account";
  if (cfg.key) loadExams();
}

$("exam").addEventListener("change", async () => {
  const saved = (await chrome.storage.local.get("examByHost")).examByHost || {};
  saved[host] = $("exam").value;
  await chrome.storage.local.set({ examByHost: saved });
});

function show(html, err) {
  const r = $("result");
  r.innerHTML = html;
  r.className = err ? "err" : "";
  r.hidden = false;
}

$("open-site").addEventListener("click", () => chrome.tabs.create({ url: "https://saarthi-321232997426.asia-south1.run.app/me" }));

$("disconnect").addEventListener("click", async () => {
  try { await saarthiApi(cfg, "/api/me/device-keys", { method: "DELETE" }); } catch (e) {}
  await chrome.storage.local.remove(["key", "base", "email", "examByHost"]);
  load();
});

const LABEL = { read: "Reading the form…", match: "Matching your profile…", fill: "Filling…" };

$("fill").addEventListener("click", async () => {
  const btn = $("fill");
  btn.disabled = true;
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const r = await saarthiFill(tab.id, $("docs").checked, (stage) => { btn.textContent = LABEL[stage]; }, $("exam").value);
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    show(`<b>Filled ${r.filled} field${r.filled === 1 ? "" : "s"}</b>${r.attached.length ? `, attached ${r.attached.join(", ")}` : ""}.
      <ul><li>${r.left} left for you (not in your profile, or needs your choice).</li>
      <li>${r.skipped} skipped on purpose (captcha, OTP, password, payment, declarations).</li>
      ${r.uploads > 0 ? `<li>${r.uploads} upload${r.uploads === 1 ? "" : "s"} for you to attach.</li>` : ""}</ul>
      ${r.notes && r.notes.length ? `<div class="notes">${r.notes.map(esc).join("<br>")}</div>` : ""}
      Check the yellow fields, then submit yourself.`);
  } catch (e) {
    show("Could not fill: " + e.message, true);
  } finally {
    btn.disabled = false;
    btn.textContent = "Fill this page";
  }
});

load();
