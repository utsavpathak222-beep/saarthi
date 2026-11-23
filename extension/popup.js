const $ = (id) => document.getElementById(id);
let cfg = {};

async function load() {
  cfg = await chrome.storage.local.get(["key", "base", "email"]);
  if (cfg.key && !/^(https:\/\/([a-z0-9-]+---)?saarthi-tzmkvprbra-el\.a\.run\.app|http:\/\/localhost:8090)$/.test(cfg.base || "")) {
    await chrome.storage.local.remove(["key", "base", "email"]);  // never send form fields anywhere but SAARTHI
    cfg = {};
  }
  $("on").hidden = !cfg.key;
  $("off").hidden = !!cfg.key;
  $("email").textContent = cfg.email || "your account";
}

function show(html, err) {
  const r = $("result");
  r.innerHTML = html;
  r.className = err ? "err" : "";
  r.hidden = false;
}

async function api(path, opts = {}) {
  const res = await fetch(cfg.base + path, Object.assign({}, opts, {
    headers: Object.assign({ Authorization: "Bearer " + cfg.key }, opts.headers || {}),
  }));
  if (!res.ok) {
    let msg = res.statusText;
    try { msg = (await res.json()).detail || msg; } catch (e) {}
    throw new Error(msg);
  }
  return res;
}

async function docAsB64(type) {
  try {
    const res = await api("/api/me/docs/" + type);
    const blob = await res.blob();
    const buf = new Uint8Array(await blob.arrayBuffer());
    let s = "";
    for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    const ext = blob.type === "image/png" ? "png" : blob.type === "application/pdf" ? "pdf" : "jpg";
    return { b64: btoa(s), type: blob.type, name: `${type}.${ext}` };
  } catch (e) {
    return null;
  }
}

$("open-site").addEventListener("click", () => chrome.tabs.create({ url: "https://saarthi-tzmkvprbra-el.a.run.app/me" }));

$("disconnect").addEventListener("click", async () => {
  try { await api("/api/me/device-keys", { method: "DELETE" }); } catch (e) {}
  await chrome.storage.local.remove(["key", "base", "email"]);
  load();
});

$("fill").addEventListener("click", async () => {
  const btn = $("fill");
  btn.disabled = true;
  btn.textContent = "Reading the form…";
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["filler.js"] });
    const [{ result: page }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => window.__saarthi.collect() });
    if (!page.fields.length && !page.files.length && !page.skipped) throw new Error("No form fields found on this page.");
    btn.textContent = "Matching your profile…";
    const res = await api("/api/autofill/map", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ page_title: page.title, fields: page.fields }),
    });
    const map = await res.json();
    let docs = null;
    if ($("docs").checked && page.files.length) {
      docs = {};
      for (const t of ["photo", "signature", "marksheet"]) { const d = await docAsB64(t); if (d) docs[t] = d; }
    }
    btn.textContent = "Filling…";
    const [{ result: out }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: (f, d) => window.__saarthi.fill(f, d), args: [map.fills, docs] });
    const left = Math.max(0, page.fields.length - out.filled.length - map.skipped);
    const skipped = (page.skipped || 0) + map.skipped;
    const uploads = page.files.length - out.attached.length;
    show(`<b>Filled ${out.filled.length} field${out.filled.length === 1 ? "" : "s"}</b>${out.attached.length ? `, attached ${out.attached.join(", ")}` : ""}.
      <ul><li>${left} left for you (not in your profile, or needs your choice).</li>
      <li>${skipped} skipped on purpose (captcha, OTP, password, payment, declarations).</li>
      ${uploads > 0 ? `<li>${uploads} upload${uploads === 1 ? "" : "s"} for you to attach.</li>` : ""}</ul>
      Check the yellow fields, then submit yourself.`);
  } catch (e) {
    show("Could not fill: " + e.message, true);
  } finally {
    btn.disabled = false;
    btn.textContent = "Fill this page";
  }
});

load();
