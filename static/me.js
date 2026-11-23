/* My profile: sign-in, consent, vault, opt-in documents, tracked exams, export and delete. */
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const GROUPS = { personal: "Personal", contact: "Contact and address", education: "Education", identity: "Photo ID", preferences: "Exam preferences" };
  const HINTS = {
    full_name: "Spelling must match your Class 10 certificate letter for letter.",
    id_last4: "We never store the full number or an image of the ID.",
    pincode: "6 digits",
    mobile: "10 digits, no +91",
  };
  const DOCS = [
    { type: "photo", label: "Passport photo", accept: "image/jpeg,image/png" },
    { type: "signature", label: "Signature", accept: "image/jpeg,image/png" },
    { type: "marksheet", label: "Class 10 marksheet", accept: "image/jpeg,image/png,application/pdf" },
  ];
  let schema = null;
  let me = null;
  let exams = [];

  function show(view) {
    ["view-signin", "view-consent", "view-profile"].forEach((v) => ($(v).hidden = v !== view));
    $("loading").hidden = !!view;
    $("btn-signout").hidden = view === "view-signin" || !view;
  }

  function flash(el, text, ok = true) {
    el.textContent = text;
    el.className = ok ? "acct-ok" : "acct-err";
    el.hidden = false;
  }

  // ---- Sign in ----
  $("form-email").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("in-email").value.trim();
    const btn = e.submitter;
    btn.disabled = true;
    try {
      const join = new URLSearchParams(location.search).get("join");
      await SA.sendLink(email, "/me" + (join ? "?join=" + encodeURIComponent(join) : ""));
      flash($("email-sent"), "Sign-in link sent to " + email + ". Open it on this device.");
    } catch (err) {
      flash($("email-sent"), "Could not send the link: " + (err.message || err), false);
    } finally {
      btn.disabled = false;
    }
  });
  $("btn-google").addEventListener("click", async () => {
    try { await SA.google(); } catch (err) { flash($("email-sent"), "Google sign-in did not finish: " + (err.message || err), false); }
  });
  $("btn-signout").addEventListener("click", () => SA.signOut());

  // ---- Consent ----
  $("c-minor").addEventListener("change", () => { $("minor-fields").hidden = !$("c-minor").checked; });
  $("form-consent").addEventListener("submit", async (e) => {
    e.preventDefault();
    const minor = $("c-minor").checked;
    if (minor && (!$("c-parent-email").value.trim() || !$("c-parent").checked)) {
      flash($("consent-err"), "Under 18: add a parent or guardian's email and confirm they agree.", false);
      return;
    }
    try {
      me = await SA.api("/api/me/consent", { method: "POST", json: {
        accept_terms: $("c-terms").checked,
        store_documents: $("c-docs").checked,
        marketing: $("c-marketing").checked,
        parent_email: minor ? $("c-parent-email").value.trim() : null,
        parent_consent: minor && $("c-parent").checked,
        source: new URLSearchParams(location.search).get("join") || "direct",
      } });
      await migrateLocal();
      const next = new URLSearchParams(location.search).get("next");
      if (next === "/institute") { location.href = next; return; }
      await joinIfCode();
      renderProfile();
      renderInstitutes();
    } catch (err) {
      flash($("consent-err"), err.message, false);
    }
  });

  // Carry over what the student did before signing in (profile and "Track this" lived in localStorage).
  async function migrateLocal() {
    try {
      const saved = JSON.parse(localStorage.getItem("saarthi_saved_apps") || "[]");
      const ids = saved.map((a) => a.exam_id || a.id).filter(Boolean);
      const merged = Array.from(new Set([...(me.tracked || []), ...ids]));
      if (merged.length !== (me.tracked || []).length) {
        await SA.api("/api/me/tracked", { method: "PUT", json: { tracked: merged } });
        me.tracked = merged;
      }
      const name = localStorage.getItem("saarthi_user_name");
      if (name && !(me.profile || {}).full_name) {
        me = await SA.api("/api/me/profile", { method: "PUT", json: { profile: { full_name: name } } });
      }
    } catch (e) { console.warn("migrate", e); }
  }

  async function joinIfCode() {
    const params = new URLSearchParams(location.search);
    const code = params.get("join");
    if (!code) return;
    try {
      const b = await SA.api("/api/batches/lookup?code=" + encodeURIComponent(code));
      $("join-inst").textContent = b.institute;
      $("join-batch").textContent = b.name;
      $("join-card").hidden = false;
      const done = () => { $("join-card").hidden = true; history.replaceState(null, "", "/me"); };
      $("btn-join").onclick = async () => {
        await SA.api("/api/batches/join", { method: "POST", json: { code } });
        done();
        flash($("save-msg"), "Joined " + b.institute + "'s batch.");
        renderInstitutes();
      };
      $("btn-join-no").onclick = done;
    } catch (e) { console.warn("join", e); }
  }

  async function renderInstitutes() {
    try {
      const { batches } = await SA.api("/api/me/batches");
      $("inst-card").hidden = !batches.length;
      $("inst-list").innerHTML = batches.map((b) => `<div class="acct-row"><span><b>${b.institute.replace(/</g, "&lt;")}</b>, ${b.name.replace(/</g, "&lt;")}</span>
        <button class="acct-link" type="button" data-leave="${b.code}">Leave</button></div>`).join("");
    } catch (e) { console.warn("institutes", e); }
  }
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-leave]");
    if (!b || !confirm("Leave this batch? The institute will stop seeing your readiness.")) return;
    await SA.api("/api/batches/" + encodeURIComponent(b.dataset.leave) + "/membership", { method: "DELETE" });
    renderInstitutes();
  });

  // ---- Profile ----
  function fieldInput(f, value) {
    const id = "pf-" + f.key;
    let input;
    if (f.options) {
      input = document.createElement("select");
      input.innerHTML = '<option value="">Select</option>' + f.options.map((o) => `<option>${esc(o)}</option>`).join("");
      input.value = value || "";
    } else {
      input = document.createElement("input");
      input.type = f.type || "text";
      input.value = value || "";
      if (f.key === "pincode") { input.inputMode = "numeric"; input.maxLength = 6; input.pattern = "\\d{6}"; }
      if (f.key === "mobile") { input.inputMode = "numeric"; input.maxLength = 10; }
      if (f.key === "id_last4") { input.maxLength = 4; }
      if (f.key.endsWith("_year")) { input.inputMode = "numeric"; input.maxLength = 4; }
      if (f.key === "email") input.readOnly = true;
    }
    input.id = id;
    input.name = f.key;
    const wrap = document.createElement("div");
    wrap.className = "acct-field" + (f.key.startsWith("address_line") ? " wide" : "");
    wrap.innerHTML = `<label for="${id}">${f.label}</label>`;
    wrap.appendChild(input);
    if (HINTS[f.key]) wrap.insertAdjacentHTML("beforeend", `<small>${HINTS[f.key]}</small>`);
    return wrap;
  }

  // The home page greets by name; keep its stored first name in step with the saved profile.
  function rememberFirstName() {
    const first = ((me.profile || {}).full_name || "").trim().split(/\s+/)[0] || "";
    if (!first) return;
    const pretty = first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
    try { localStorage.setItem("saarthi_user_name", pretty); } catch (e) {}
  }

  function renderProfile() {
    rememberFirstName();
    show("view-profile");
    $("who").textContent = me.email;
    const form = $("form-profile");
    form.innerHTML = "";
    const profile = me.profile || {};
    Object.entries(GROUPS).forEach(([g, title]) => {
      const fs = document.createElement("fieldset");
      fs.innerHTML = `<legend>${title}</legend>`;
      schema.fields.filter((f) => f.group === g).forEach((f) => fs.appendChild(fieldInput(f, profile[f.key])));
      form.appendChild(fs);
    });
    setMeter(me.completion || 0);
    renderDocs();
    renderExams();
    renderForYou();
    renderActivity();
  }

  // ---- Exams and jobs for you (from the education answers in the profile) ----
  let guideCatalog = null;
  async function renderForYou() {
    const G = window.SaarthiGuide, box = $("foryou-list");
    if (!G || !box) return;
    const profile = me.profile || {};
    G.remember(profile);
    try {
      if (!guideCatalog) {
        await G.load();
        const r = await fetch("/api/catalog");
        guideCatalog = await r.json();
        $("foryou-title").textContent = G.tr("gd_title");
        $("foryou-sub").textContent = G.tr("gd_sub");
      }
    } catch (e) { box.innerHTML = '<p class="acct-fine">Could not load suggestions. Reload the page.</p>'; return; }
    if (!G.levelOf(profile)) {
      box.innerHTML = `<p class="acct-fine">${G.esc(G.tr("gd_empty"))} <a href="#pf-highest_qualification">${G.esc(G.tr("gd_q_level"))}</a></p>`;
      return;
    }
    box.innerHTML = G.renderList(G.recommend(guideCatalog, profile), guideCatalog, (e) => "/?exam=" + encodeURIComponent(e.id));
  }

  // ---- Your activity: tracked exams and the log of forms SAARTHI helped with ----
  const ACT = {
    signup: () => "Created your SAARTHI account",
    profile_complete: () => "Completed your profile",
    doc_saved: (r) => `Saved your ${r.doc_type || "document"}`,
    extension_connected: () => "Connected the Chrome extension",
    form_prefilled: (r) => `Opened your pre-filled ${r.exam || "form"}`,
    autofill_run: (r) => `Autofilled ${r.filled ?? 0} of ${r.fields ?? 0} fields on ${r.page_title || r.portal || "a form"}${r.portal ? " (" + r.portal + ")" : ""}`,
    eligibility_checked: (r) => `Checked eligibility for ${r.exam || "an exam"}${r.verdict ? ": " + String(r.verdict).toLowerCase().replace(/_/g, " ") : ""}`,
    exam_tracked: (r) => `Started tracking ${r.exam || "an exam"}`,
    batch_joined: (r) => `Joined an institute batch${r.code ? " (" + r.code + ")" : ""}`,
  };
  async function renderActivity() {
    const list = $("activity-list"), tr = $("activity-tracked");
    if (!list) return;
    const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const tracked = me.tracked || [];
    tr.innerHTML = tracked.length
      ? `<p class="acct-fine">Tracking ${tracked.length} exam${tracked.length === 1 ? "" : "s"}: ${tracked.map((id) => `<a href="/?exam=${encodeURIComponent(id)}">${esc(id.replace(/^[a-z]+_/, "").toUpperCase())}</a>`).join(", ")}</p>`
      : '<p class="acct-fine">Not tracking any exam yet. Open an exam on the home page and press Track this exam.</p>';
    try {
      const r = await SA.api("/api/me/activity");
      if (!r.activity.length) { list.innerHTML = '<li class="acct-fine">Nothing yet. Open a pre-filled form or use the extension and it shows here.</li>'; return; }
      list.innerHTML = r.activity.slice(0, 15).map((a) => {
        const when = a.at ? new Date(a.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
        return `<li><span>${esc((ACT[a.kind] || (() => a.kind))(a))}</span><time>${esc(when)}</time></li>`;
      }).join("");
    } catch (e) {
      list.innerHTML = '<li class="acct-fine">Could not load your activity. Reload the page.</li>';
    }
  }

  function setMeter(p) {
    $("ring").style.setProperty("--p", p);
    $("pct").textContent = p + "%";
  }

  $("form-profile").addEventListener("submit", async (e) => {
    e.preventDefault();
    const profile = {};
    schema.fields.forEach((f) => { const el = $("pf-" + f.key); if (el && f.key !== "email") profile[f.key] = el.value; });
    const btn = $("btn-save");
    btn.disabled = true;
    try {
      me = await SA.api("/api/me/profile", { method: "PUT", json: { profile } });
      rememberFirstName();
      setMeter(me.completion || 0);
      flash($("save-msg"), "Saved. " + (me.completion || 0) + "% complete.");
      renderExams();
      renderForYou();
    } catch (err) {
      flash($("save-msg"), err.message, false);
    } finally {
      btn.disabled = false;
    }
  });

  // ---- Documents (opt-in) ----
  function renderDocs() {
    const on = !!(me.consent && me.consent.store_documents);
    $("docs-off").hidden = on;
    $("docs-on").hidden = !on;
    if (!on) return;
    const box = $("docs-on");
    box.innerHTML = "";
    DOCS.forEach((d) => {
      const saved = (me.docs || {})[d.type];
      const card = document.createElement("div");
      card.className = "acct-doc";
      card.innerHTML = `<b>${d.label}</b>
        <div class="acct-doc-empty" data-preview>${saved ? "Loading preview" : "Not saved"}</div>
        <div class="acct-doc-status">${saved ? "Saved, " + saved.kb + " KB" : "JPG or PNG" + (d.type === "marksheet" ? " or PDF" : "") + ", under 5 MB"}</div>
        <label class="btn btn-outline btn-sm">${saved ? "Replace" : "Upload"}<input type="file" accept="${d.accept}" hidden></label>
        ${saved ? '<button type="button" class="acct-link" data-del>Delete</button>' : ""}`;
      card.querySelector("input").addEventListener("change", (e) => uploadDoc(d.type, e.target.files[0], card));
      const del = card.querySelector("[data-del]");
      if (del) del.addEventListener("click", () => deleteDoc(d.type));
      box.appendChild(card);
      if (saved && saved.content_type !== "application/pdf") loadPreview(d.type, card.querySelector("[data-preview]"));
      else if (saved) card.querySelector("[data-preview]").textContent = "PDF saved";
    });
  }

  async function loadPreview(type, el) {
    try {
      const res = await SA.api("/api/me/docs/" + type);
      const url = URL.createObjectURL(await res.blob());
      const img = document.createElement("img");
      img.src = url;
      img.alt = type + " preview";
      el.replaceWith(img);
    } catch (e) { el.textContent = "Preview unavailable"; }
  }

  async function uploadDoc(type, file, card) {
    if (!file) return;
    const status = card.querySelector(".acct-doc-status");
    if (file.size > 5 * 1024 * 1024) { status.textContent = "File is over 5 MB."; return; }
    status.textContent = "Saving…";
    const fd = new FormData();
    fd.append("file", file);
    try {
      await SA.api("/api/me/docs/" + type, { method: "POST", body: fd });
      me = await SA.api("/api/me");
      renderDocs();
    } catch (err) { status.textContent = err.message; }
  }

  async function deleteDoc(type) {
    if (!confirm("Delete your saved " + type + "? This cannot be undone.")) return;
    await SA.api("/api/me/docs/" + type, { method: "DELETE" });
    me = await SA.api("/api/me");
    renderDocs();
  }

  $("btn-docs-on").addEventListener("click", async () => {
    if (!confirm("Save your photo, signature and marksheet in your SAARTHI account? You can delete them any time.")) return;
    me = await SA.api("/api/me/consent", { method: "POST", json: Object.assign({}, me.consent, { accept_terms: true, store_documents: true }) });
    renderDocs();
  });

  // ---- Exams ----
  function renderExams() {
    const list = $("exam-list");
    const withForm = exams.filter((e) => e.has_form);
    const tracked = new Set(me.tracked || []);
    withForm.sort((a, b) => (tracked.has(b.id) - tracked.has(a.id)));
    list.innerHTML = withForm.length ? "" : '<p class="acct-fine">No exam forms are mapped yet.</p>';
    withForm.forEach((e) => {
      const a = document.createElement("a");
      a.className = "acct-exam";
      a.href = "/form?exam=" + encodeURIComponent(e.id);
      a.innerHTML = `<span><b>${esc(e.exam || e.id)}</b><small>${esc(e.body)} ${esc(e.session)}</small></span>
        <span class="acct-pill ${tracked.has(e.id) ? "ok" : ""}">${tracked.has(e.id) ? "Tracking" : "Open form"}</span>`;
      list.appendChild(a);
    });
    const others = exams.filter((e) => !e.has_form);
    if (others.length) list.insertAdjacentHTML("beforeend", `<p class="acct-fine">Rules checks are ready for ${others.length} more exams on the home page. Their form fields are being mapped.</p>`);
  }

  // ---- Extension ----
  function extMsg(t, ok = true) { const el = $("ext-msg"); el.textContent = t; el.className = ok ? "acct-fine acct-ok" : "acct-fine acct-err"; }
  function hasExtension() { return document.documentElement.dataset.saarthiExt === "1"; }
  $("btn-ext-connect").addEventListener("click", async () => {
    if (!hasExtension()) { extMsg("Install the SAARTHI Autofill extension in Chrome first, then reload this page.", false); return; }
    try {
      const { key } = await SA.api("/api/me/device-key", { method: "POST" });
      const done = new Promise((res) => {
        const on = (e) => { if (e.source === window && e.data && e.data.source === "saarthi-ext" && e.data.type === "connected") { window.removeEventListener("message", on); res(true); } };
        window.addEventListener("message", on);
        setTimeout(() => res(false), 3000);
      });
      window.postMessage({ source: "saarthi-page", type: "connect", key, email: me.email }, location.origin);
      extMsg((await done) ? "Extension connected. Open an exam form and click the SAARTHI icon." : "The extension did not answer. Reload this page and try again.", true);
    } catch (err) { extMsg(err.message, false); }
  });
  $("btn-ext-revoke").addEventListener("click", async () => {
    const r = await SA.api("/api/me/device-keys", { method: "DELETE" });
    window.postMessage({ source: "saarthi-page", type: "disconnect" }, location.origin);
    extMsg(`Disconnected ${r.revoked} extension${r.revoked === 1 ? "" : "s"}.`);
  });

  // ---- Data rights ----
  $("btn-export").addEventListener("click", async () => {
    const res = await SA.api("/api/me/export");
    const data = res instanceof Response ? await res.blob() : new Blob([JSON.stringify(res, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(data);
    a.download = "saarthi-my-data.json";
    a.click();
  });

  $("btn-delete").addEventListener("click", async () => {
    if (!confirm("Delete your SAARTHI account? Your profile, saved documents and login are removed permanently.")) return;
    try {
      await SA.api("/api/me", { method: "DELETE" });
      try { await SA.user().delete(); } catch (e) { console.warn("auth delete needs recent login", e); await SA.signOut(); }
      alert("Your account and data have been deleted.");
      location.href = "/";
    } catch (err) { alert("Delete failed: " + err.message); }
  });

  // ---- Boot ----
  async function boot(user) {
    if (!user) { show("view-signin"); return; }
    show(null);
    try {
      [schema, exams, me] = await Promise.all([
        schema || fetch("/api/profile-schema").then((r) => r.json()),
        exams.length ? exams : fetch("/api/exams" + (() => { try { const m = JSON.parse(localStorage.getItem("saarthi_my_uploads") || "[]"); return m.length ? "?mine=" + encodeURIComponent(m.join(",")) : ""; } catch (e) { return ""; } })()).then((r) => r.json()).catch(() => []),
        SA.api("/api/me"),
      ]);
      if (!me.registered) {
        $("c-minor").checked = false;
        show("view-consent");
        return;
      }
      const next = new URLSearchParams(location.search).get("next");
      if (next === "/institute") { location.href = next; return; }
      await joinIfCode();
      renderProfile();
      renderInstitutes();
    } catch (err) {
      show("view-signin");
      flash($("email-sent"), "Could not load your account: " + err.message, false);
    }
  }
  SA.onChange(boot);
})();
