// Injected into the form page only when the student clicks "Fill this page".
// Reads field labels, then fills values SAARTHI returns. It never clicks submit, pay or any button.
(function () {
  if (window.__saarthi) return;
  // Checkboxes are skipped: on exam portals they are declarations the student must tick personally.
  const SKIP_TYPES = new Set(["hidden", "submit", "button", "image", "reset", "password", "checkbox"]);
  // Same rule as the server: never read or fill OTP, captcha, PIN, payment or declaration boxes.
  const SENSITIVE = /captcha|\botp\b|one.?time|password|passcode|\bpin\b(?!\s*code)|\bcvv\b|card.?(no|number)|expiry|\bupi\b|net.?banking|\bifsc\b|account.?(no|number)|security.?(code|answer|question)|aadhaar|verif\w*.?code|characters? (shown|in the image)|declar|i agree|undertak|hereby|i accept|i confirm|certify/i;
  // "OTP will be sent" under a mobile label is a hint about that field, not an OTP box.
  const HINT = /\([^)]*\)|\botp\s+(will|would|shall)\s+be\s+sent[^.]*/gi;
  // A field named "pin" whose label says Pin Code is the postal code, not a PIN.
  const POSTAL = /pin\s*-?code|pincode|postal|zip/i;
  const isSensitive = (label, name) => {
    const l = String(label).replace(HINT, " ");
    if (SENSITIVE.test(l)) return true;
    return !POSTAL.test(l) && SENSITIVE.test(name || "");
  };

  function shown(node) {
    if (!node || node.closest("[hidden], [aria-hidden=true]")) return false;
    if (typeof node.checkVisibility === "function") return node.checkVisibility({ checkOpacity: false, checkVisibilityCSS: true });
    return node.getClientRects().length > 0 && getComputedStyle(node).visibility !== "hidden";
  }

  function visible(el) {
    if (el.disabled || el.readOnly) return false;
    // Radios and file inputs are often styled invisible inside a visible label or button.
    const host = el.type === "radio" || el.type === "file" ? el.closest("label") || el.parentElement : el;
    return shown(host);
  }

  function text(node) { return (node && (node.innerText || node.textContent) || "").replace(/\s+/g, " ").trim(); }

  function labelFor(el) {
    if (el.id) {
      const l = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      if (l && text(l)) return text(l);
    }
    const wrap = el.closest("label");
    if (wrap && text(wrap)) return text(wrap);
    if (el.getAttribute("aria-label")) return el.getAttribute("aria-label");
    const lb = el.getAttribute("aria-labelledby");
    if (lb) { const t = lb.split(/\s+/).map((id) => text(document.getElementById(id))).join(" "); if (t) return t; }
    const cell = el.closest("td,th");
    if (cell && cell.previousElementSibling && text(cell.previousElementSibling)) return text(cell.previousElementSibling);
    let p = el.previousElementSibling;
    for (let i = 0; p && i < 3; i++, p = p.previousElementSibling) if (text(p)) return text(p).slice(0, 120);
    const parent = el.parentElement;
    if (parent) { const t = text(parent).slice(0, 120); if (t) return t; }
    return el.title || "";
  }

  function radioLabel(r) {
    if (r.id) { const l = document.querySelector(`label[for="${CSS.escape(r.id)}"]`); if (l) return text(l); }
    const wrap = r.closest("label");
    if (wrap) return text(wrap);
    const n = r.nextSibling;
    return (n && (n.textContent || "").trim()) || r.value;
  }

  function groupLabel(radios) {
    const fs = radios[0].closest("fieldset");
    if (fs && fs.querySelector("legend")) return text(fs.querySelector("legend"));
    const cell = radios[0].closest("td");
    if (cell && cell.previousElementSibling) return text(cell.previousElementSibling);
    const box = radios[0].closest("[role=radiogroup], .form-group, div");
    if (box && box.getAttribute("aria-label")) return box.getAttribute("aria-label");
    let p = box;
    for (let i = 0; p && i < 3; i++) {
      const lab = p.querySelector("label:not(:has(input)), .label, legend");
      if (lab && !lab.contains(radios[0])) return text(lab);
      p = p.parentElement;
    }
    return radios[0].name;
  }

  function collect() {
    const fields = [];
    const files = [];
    const seenRadio = new Set();
    let idx = 0;
    let skipped = 0; // boxes SAARTHI leaves alone on purpose, shown in the popup
    // Clear markers from an earlier step so a stale index can never point at the wrong box.
    document.querySelectorAll("[data-saarthi-idx], [data-saarthi-file]").forEach((el) => {
      delete el.dataset.saarthiIdx;
      delete el.dataset.saarthiFile;
    });
    document.querySelectorAll("input, select, textarea").forEach((el) => {
      const type = (el.type || el.tagName).toLowerCase();
      if (SKIP_TYPES.has(type) || !visible(el)) {
        if ((type === "password" || type === "checkbox") && visible(el)) skipped++;
        return;
      }
      if (type === "file") {
        el.dataset.saarthiFile = String(files.length);
        files.push({ index: files.length, label: labelFor(el), accept: el.accept || "" });
        return;
      }
      if (type === "radio") {
        if (!el.name || seenRadio.has(el.name)) return;
        seenRadio.add(el.name);
        const group = Array.from(document.querySelectorAll(`input[type=radio][name="${CSS.escape(el.name)}"]`));
        const gl = groupLabel(group);
        if (isSensitive(gl, el.name)) { skipped++; return; }
        group.forEach((r) => (r.dataset.saarthiIdx = String(idx)));
        fields.push({ index: idx++, label: groupLabel(group), name: el.name, type: "radio", placeholder: "", options: group.map(radioLabel) });
        return;
      }
      if (isSensitive(labelFor(el) + " " + (el.placeholder || ""), el.name || el.id)) { skipped++; return; }
      el.dataset.saarthiIdx = String(idx);
      fields.push({
        index: idx++, label: labelFor(el), name: el.name || el.id || "", type: el.tagName === "SELECT" ? "select" : type,
        placeholder: el.placeholder || "",
        options: el.tagName === "SELECT" ? Array.from(el.options).filter((o) => o.value !== "").map((o) => o.text.trim()) : [],
      });
    });
    return { title: document.title, url: location.href, fields, files, skipped };
  }

  function setNative(el, value) {
    const proto = el.tagName === "SELECT" ? HTMLSelectElement.prototype : el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, "value").set;
    setter.call(el, value);
    ["input", "change", "blur"].forEach((t) => el.dispatchEvent(new Event(t, { bubbles: true })));
  }

  function mark(el, key) {
    el.style.outline = "2px solid #F59E0B";
    el.style.outlineOffset = "1px";
    el.style.backgroundColor = "#FFFBEB";
    el.title = "Filled by SAARTHI from your profile (" + key + "). Check it.";
  }

  function fill(fills, docs) {
    const done = [];
    fills.forEach((f) => {
      const els = document.querySelectorAll(`[data-saarthi-idx="${f.index}"]`);
      if (!els.length) return;
      const el = els[0];
      if (el.type === "checkbox" || isSensitive(el.type === "radio" ? "" : labelFor(el), el.name)) return;
      if (el.type === "radio") {
        const target = Array.from(els).find((r) => radioLabel(r) === f.value || r.value === f.value);
        if (target) { target.click(); mark(target.closest("label") || target, f.key); done.push(f.key); }
        return;
      }
      if (el.tagName === "SELECT") {
        const opt = Array.from(el.options).find((o) => o.text.trim() === f.value || o.value === f.value);
        if (!opt) return;
        setNative(el, opt.value);
      } else {
        setNative(el, f.value);
      }
      mark(el, f.key);
      done.push(f.key);
    });

    const attached = [];
    if (docs) {
      document.querySelectorAll("[data-saarthi-file]").forEach((input) => {
        const label = labelFor(input).toLowerCase();
        const which = /sign/.test(label) ? "signature" : /photo|picture|image of (the )?candidate/.test(label) ? "photo" : /mark ?sheet|10th|class x\b|matric/.test(label) ? "marksheet" : null;
        const d = which && docs[which];
        if (!d) return;
        if (input.accept && !input.accept.split(",").some((a) => { a = a.trim(); return a === d.type || (a.endsWith("/*") && d.type.startsWith(a.slice(0, -1))) || d.name.toLowerCase().endsWith(a); })) return;
        const bytes = Uint8Array.from(atob(d.b64), (c) => c.charCodeAt(0));
        const dt = new DataTransfer();
        dt.items.add(new File([bytes], d.name, { type: d.type }));
        input.files = dt.files;
        input.dispatchEvent(new Event("change", { bubbles: true }));
        mark(input, which);
        attached.push(which);
      });
    }

    let bar = document.getElementById("saarthi-bar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "saarthi-bar";
      bar.setAttribute("role", "status");
      bar.style.cssText = "position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:2147483647;background:#312E81;color:#fff;padding:10px 16px;border-radius:10px;font:600 14px system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.25);max-width:92vw;";
      document.body.appendChild(bar);
    }
    bar.textContent = `SAARTHI filled ${done.length} field${done.length === 1 ? "" : "s"}${attached.length ? " and attached " + attached.join(", ") : ""}. Highlighted in yellow. Review each one. SAARTHI did not submit anything.`;
    setTimeout(() => bar.remove(), 12000);
    return { filled: done, attached };
  }

  window.__saarthi = { collect, fill };
})();
