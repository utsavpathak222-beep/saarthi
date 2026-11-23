// Shared fill flow, used by the toolbar popup and by the background worker (demo button on SAARTHI's sample portal).
// Steps: read the page's fields, ask SAARTHI which profile value fits each, fill them. Never submits anything.
const SAARTHI_BASE = /^(https:\/\/([a-z0-9-]+---)?(saarthi-tzmkvprbra-el\.a\.run\.app|saarthi-321232997426\.asia-south1\.run\.app)|http:\/\/localhost:8090)$/;

async function saarthiConfig() {
  const cfg = await chrome.storage.local.get(["key", "base", "email"]);
  if (cfg.key && !SAARTHI_BASE.test(cfg.base || "")) {
    await chrome.storage.local.remove(["key", "base", "email"]); // never send form fields anywhere but SAARTHI
    return {};
  }
  return cfg;
}

async function saarthiApi(cfg, path, opts = {}) {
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

async function saarthiDoc(cfg, type) {
  try {
    const blob = await (await saarthiApi(cfg, "/api/me/docs/" + type)).blob();
    const buf = new Uint8Array(await blob.arrayBuffer());
    let s = "";
    for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    const ext = blob.type === "image/png" ? "png" : blob.type === "application/pdf" ? "pdf" : "jpg";
    return { b64: btoa(s), type: blob.type, name: `${type}.${ext}` };
  } catch (e) {
    return null;
  }
}

// progress(stage, detail) is called as each step starts: "read", "match", "fill".
async function saarthiFill(tabId, withDocs, progress = () => {}) {
  const cfg = await saarthiConfig();
  if (!cfg.key) throw new Error("Not connected. On SAARTHI, open My profile and click Connect extension.");
  progress("read", {});
  await chrome.scripting.executeScript({ target: { tabId }, files: ["filler.js"] });
  const [{ result: page }] = await chrome.scripting.executeScript({ target: { tabId }, func: () => window.__saarthi.collect() });
  if (!page.fields.length && !page.files.length && !page.skipped) throw new Error("No form fields found on this page.");
  progress("match", { fields: page.fields.length });
  const map = await (await saarthiApi(cfg, "/api/autofill/map", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ page_title: page.title, portal: (() => { try { return new URL(page.url).host; } catch (e) { return ""; } })(), fields: page.fields }),
  })).json();
  let docs = null;
  if (withDocs && page.files.length) {
    docs = {};
    for (const t of ["photo", "signature", "marksheet"]) { const d = await saarthiDoc(cfg, t); if (d) docs[t] = d; }
  }
  progress("fill", { matched: map.fills.length });
  const [{ result: out }] = await chrome.scripting.executeScript({ target: { tabId }, func: (f, d) => window.__saarthi.fill(f, d), args: [map.fills, docs] });
  return {
    read: page.fields.length,
    filled: out.filled.length,
    attached: out.attached,
    left: Math.max(0, page.fields.length - out.filled.length - map.skipped),
    skipped: (page.skipped || 0) + map.skipped,
    uploads: page.files.length - out.attached.length,
  };
}
