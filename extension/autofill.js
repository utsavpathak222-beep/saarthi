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

// Which saved document a file box wants, from its label.
function saarthiDocFor(label) {
  const l = (label || "").toLowerCase();
  if (/sign/.test(l)) return "signature";
  if (/photo|picture|image of (the )?candidate/.test(l)) return "photo";
  if (/mark ?sheet|10th|class x\b|matric/.test(l)) return "marksheet";
  return null;
}

// The size limit the portal prints next to the box, e.g. "JPG, 10 to 200 KB", "max 50 KB", "up to 1 MB".
function saarthiKbRange(label) {
  const t = (label || "").toLowerCase().replace(/,/g, " ");
  let m = t.match(/(\d+(?:\.\d+)?)\s*(?:kb|k)?\s*(?:to|-|–|and)\s*(\d+(?:\.\d+)?)\s*kb/);
  if (m && +m[1] < +m[2]) return { min: +m[1], max: +m[2] };
  m = t.match(/(?:max(?:imum)?|up ?to|not (?:more than|exceed\w*)|less than|below|under|within)\D{0,12}(\d+(?:\.\d+)?)\s*(kb|mb)/);
  if (m) return { max: +m[1] * (m[2] === "mb" ? 1000 : 1) };
  m = t.match(/(?:min(?:imum)?|at least|more than)\D{0,12}(\d+(?:\.\d+)?)\s*kb/);
  if (m) return { min: +m[1] };
  return {};
}

// The saved document, fitted to this box: the portal's own label wins, then the exam's notification.
async function saarthiDoc(cfg, type, examId, range, jpegOnly) {
  const q = new URLSearchParams();
  if (examId) q.set("exam_id", examId);
  if (range.min) q.set("min_kb", range.min);
  if (range.max) q.set("max_kb", range.max);
  if (jpegOnly) q.set("jpeg_only", "true");
  let res;
  try {
    res = await saarthiApi(cfg, "/api/me/docs/" + type + (q.toString() ? "?" + q : ""));
  } catch (e) {
    return null;
  }
  const blob = await res.blob();
  const buf = new Uint8Array(await blob.arrayBuffer());
  let s = "";
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  const ext = blob.type === "image/png" ? "png" : blob.type === "application/pdf" ? "pdf" : "jpg";
  return { b64: btoa(s), type: blob.type, name: `${type}.${ext}`, kb: Math.round(buf.length / 1024), fit: res.headers.get("X-Saarthi-Fit") || "", which: type };
}

// progress(stage, detail) is called as each step starts: "read", "match", "fill".
// examId (optional) adds that exam's saved answers and document limits.
async function saarthiFill(tabId, withDocs, progress = () => {}, examId = "") {
  const cfg = await saarthiConfig();
  if (!cfg.key) throw new Error("Not connected. On SAARTHI, open My profile and click Connect extension.");
  progress("read", {});
  await chrome.scripting.executeScript({ target: { tabId }, files: ["filler.js"] });
  const [{ result: page }] = await chrome.scripting.executeScript({ target: { tabId }, func: () => window.__saarthi.collect() });
  if (!page.fields.length && !page.files.length && !page.skipped) throw new Error("No form fields found on this page.");
  progress("match", { fields: page.fields.length });
  const map = page.fields.length ? await (await saarthiApi(cfg, "/api/autofill/map", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ exam_id: examId || null, page_title: page.title, portal: (() => { try { return new URL(page.url).host; } catch (e) { return ""; } })(), fields: page.fields }),
  })).json() : { fills: [], skipped: 0 };
  let docs = null;
  const notes = [];
  if (withDocs && page.files.length) {
    docs = {};
    for (const f of page.files) {
      const type = saarthiDocFor(f.label);
      if (!type) continue;
      const range = saarthiKbRange(f.label);
      const jpegOnly = !!f.accept && !/png|image\/\*/i.test(f.accept) && /jpe?g/i.test(f.accept);
      const d = await saarthiDoc(cfg, type, examId, range, jpegOnly);
      if (!d) { notes.push(`${type}: not saved in your profile`); continue; }
      const kbExact = (d.b64.length * 3) / 4 / 1000;
      if ((range.max && kbExact > range.max) || (range.min && kbExact * 1000 < range.min * 1024)) {
        notes.push(`${type} is ${d.kb} KB; this form wants ${range.min || 0} to ${range.max || "any"} KB, so it was not attached`);
        continue;
      }
      if (d.fit) notes.push(`${type} resized ${d.fit} for this form`);
      docs[f.index] = d;
    }
  }
  progress("fill", { matched: map.fills.length });
  const [{ result: out }] = await chrome.scripting.executeScript({ target: { tabId }, func: (f, d) => window.__saarthi.fill(f, d), args: [map.fills, docs] });
  return {
    read: page.fields.length,
    filled: out.filled.length,
    attached: out.attached,
    notes,
    left: Math.max(0, page.fields.length - out.filled.length - map.skipped),
    skipped: (page.skipped || 0) + map.skipped,
    uploads: page.files.length - out.attached.length,
  };
}
