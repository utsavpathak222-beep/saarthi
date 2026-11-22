/* SAARTHI guide: groups the catalog, finds similar options, and suggests exams and jobs from a student's
   qualification. Rules come from config/catalog_meta.json (sent with /api/catalog as entry.guide).
   Guidance only: the notification's own eligibility rules always decide. */
(function () {
  const EN = {
    gd_title: "Exams and jobs for you",
    gd_sub: "Matched on the usual minimum qualification. Always confirm age limits and marks in the notification.",
    gd_btn: "Not sure what to apply for? Find exams and jobs for me",
    gd_show: "Show my options",
    gd_hide: "Hide",
    gd_empty: "Add your highest qualification to see suggestions.",
    gd_none: "Nothing in the catalog fits these answers yet. New notifications are added every week.",
    gd_fit_yes: "Fits your qualification",
    gd_fit_maybe: "Check one detail",
    gd_need_pcm: "Needs Physics and Maths in Class 12.",
    gd_need_pcb: "Needs Physics, Chemistry and Biology in Class 12.",
    gd_need_eng: "Needs an engineering degree.",
    gd_need_sci: "Needs a science degree.",
    gd_need_med: "Needs a dental, AYUSH or medical degree.",
    gd_need_commerce: "Needs a commerce background.",
    gd_need_edu: "Needs teacher training (D.El.Ed or B.Ed).",
    gd_add_detail: "Add this to your answers to confirm.",
    gd_similar: "Similar:",
    gd_also: "Also consider",
    gd_open: "Open",
    gd_st_open: "Applications open",
    gd_st_upcoming: "Opening soon",
    gd_st_not_released: "Notification not out yet",
    gd_st_closed: "Closed this cycle",
    gd_q_level: "Highest qualification so far",
    gd_q_stream: "Class 12 subjects",
    gd_q_field: "Degree subject (if in college)",
    gd_q_teacher: "Teacher training (D.El.Ed or B.Ed)",
    gd_pick: "Choose",
    gd_saved_tip: "Sign in and save your profile to keep these answers.",
    gd_profile_link: "Edit your answers in your profile",
  };
  const LEVELS = ["Class 10", "Class 12 (appearing)", "Class 12 (passed)", "Graduation (final year)",
    "Graduation (completed)", "Post-graduation (final year)", "Post-graduation (completed)"];
  const STREAMS = ["Science (PCM)", "Science (PCB)", "Science (PCMB)", "Commerce", "Arts / Humanities", "Other"];
  const FIELDS = ["Engineering / Technology", "Science", "Commerce", "Arts / Humanities", "Agriculture",
    "Medical / Dental / AYUSH", "Law", "Management", "Other"];
  const TEACHER = ["No", "Pursuing", "Completed"];
  const ITEM_LEVEL = { c10: 1, c12a: 2, c12: 3, ugf: 4, ug: 5, pgf: 6, pg: 7, govt: 99 };
  const STATUS_RANK = { open: 0, upcoming: 1, not_released: 2, closed: 3 };

  let dict = {};
  function lang() { try { return localStorage.getItem("saarthi_lang") || "en"; } catch (e) { return "en"; } }
  async function load(code) {
    code = code || lang();
    dict = {};
    if (code === "en") return;
    try {
      const r = await fetch(`/static/i18n/${code}.json`);
      if (r.ok) dict = await r.json();
    } catch (e) { /* English fallback */ }
  }
  function tr(key, fallback) { return dict[key] || EN[key] || fallback || key; }
  // Option values stay English (they are stored in the profile); only the visible label is translated.
  function optLabel(v) { return tr("gdo_" + v.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""), v); }
  function groupLabel(g, groups) { return tr("gc_" + g, (groups || {})[g] || g); }
  function note(entry) { return entry.guide ? tr("gn_" + entry.id, entry.guide.note) : ""; }
  function statusLabel(entry) { return tr("gd_st_" + (entry.status_as_of || "not_released"), ""); }

  function levelOf(p) {
    p = p || {};
    const i = LEVELS.indexOf(p.highest_qualification);
    if (i >= 0) return i + 1;
    if (p.grad_year || p.grad_degree) return 5;
    if (p.class12_status === "Passed") return 3;
    if (p.class12_status === "Appearing") return 2;
    if (p.class10_board || p.class10_year) return 1;
    return 0;
  }

  // One requirement such as "pcm" or "eng|sci": true, false, or null when the profile does not say.
  function meets(need, p) {
    const s = p.class12_stream || "", f = p.grad_field || "", tt = p.teacher_training || "";
    const one = (n) => {
      switch (n) {
        case "pcm": return s ? /PCM/.test(s) : null;
        case "pcb": return s ? /PCB|PCMB/.test(s) : null;
        case "eng": return f ? /^Engineering/.test(f) : null;
        case "sci": return f ? /^Science/.test(f) : null;
        case "med": return f ? /^Medical/.test(f) : null;
        case "commerce": return f ? /^Commerce/.test(f) : (s ? s === "Commerce" : null);
        case "edu": return tt === "Pursuing" || tt === "Completed"; // a credential people state when they hold it
        default: return null;
      }
    };
    const parts = need.split("|").map(one);
    if (parts.some((x) => x === true)) return true;
    if (parts.every((x) => x === false)) return false;
    return null;
  }

  // {fit: "yes" | "maybe" | "no", missing: [need]} for one catalog entry.
  function match(entry, p) {
    const g = entry.guide;
    const u = levelOf(p);
    if (!g || !u) return { fit: "no", missing: [] };
    const min = ITEM_LEVEL[g.min] || 0, max = g.max ? ITEM_LEVEL[g.max] : 99;
    if (u < min || u > max) return { fit: "no", missing: [] };
    const missing = [];
    for (const need of g.needs || []) {
      const ok = meets(need, p || {});
      if (ok === false) return { fit: "no", missing: [] };
      if (ok === null) missing.push(need);
    }
    return { fit: missing.length ? "maybe" : "yes", missing };
  }

  function allEntries(catalog) { return (catalog.exams || []).concat(catalog.jobs || []); }

  // Order: clear fit, then options tied to the student's subject (GATE for engineers), then open now,
  // then entry level closest to theirs (so a graduate sees graduate-level posts before Class 10 ones).
  function recommend(catalog, p) {
    const u = levelOf(p);
    const specific = (r) => (r.fit === "yes" && (r.entry.guide.needs || []).length ? 0 : 1);
    const gap = (r) => Math.max(0, u - (ITEM_LEVEL[r.entry.guide.min] || 0)) >= 3 ? 1 : 0;
    return allEntries(catalog)
      .map((e) => Object.assign({ entry: e }, match(e, p)))
      .filter((r) => r.fit !== "no")
      .sort((a, b) => (a.fit === "yes" ? 0 : 1) - (b.fit === "yes" ? 0 : 1)
        || specific(a) - specific(b)
        || gap(a) - gap(b)
        || (STATUS_RANK[a.entry.status_as_of] ?? 2) - (STATUS_RANK[b.entry.status_as_of] ?? 2)
        || (a.entry.badge === "ready" ? 0 : 1) - (b.entry.badge === "ready" ? 0 : 1));
  }

  function similar(catalog, id, n = 4) {
    const all = allEntries(catalog);
    const me = all.find((e) => e.id === id);
    if (!me || !me.guide) return [];
    const out = [];
    (me.guide.related || []).forEach((rid) => { const e = all.find((x) => x.id === rid); if (e) out.push(e); });
    all.filter((e) => e.id !== id && e.guide && e.guide.group === me.guide.group && !out.includes(e))
      .forEach((e) => out.push(e));
    return out.slice(0, n);
  }

  // Sections of entries in the configured group order; anything without a group goes last.
  function grouped(entries, catalog) {
    const order = catalog.group_order || [];
    const by = {};
    entries.forEach((e) => { const g = (e.guide && e.guide.group) || "_other"; (by[g] = by[g] || []).push(e); });
    const keys = Object.keys(by).sort((a, b) => {
      const ia = order.indexOf(a), ib = order.indexOf(b);
      return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
    });
    return keys.map((g) => ({ group: g, label: g === "_other" ? tr("gc__other", "Other") : groupLabel(g, catalog.groups), items: by[g] }));
  }

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

  // Recommendation list as HTML. linkFor(entry) returns the href for the Open link.
  function renderList(recs, catalog, linkFor) {
    if (!recs.length) return `<p class="gd-none">${esc(tr("gd_none"))}</p>`;
    return `<ul class="gd-list">${recs.map((r) => {
      const e = r.entry;
      const miss = r.missing.map((m) => tr("gd_need_" + m)).join(" ");
      return `<li class="gd-item gd-${r.fit}">
        <div class="gd-main">
          <a class="gd-name" href="${esc(linkFor(e))}">${esc(e.name)}</a>
          <span class="gd-group">${esc(groupLabel(e.guide.group, catalog.groups))}</span>
          <p class="gd-note">${esc(note(e))}</p>
          ${miss ? `<p class="gd-miss">${esc(miss)} ${esc(tr("gd_add_detail"))}</p>` : ""}
        </div>
        <div class="gd-side">
          <span class="gd-status gd-st-${esc(e.status_as_of || "not_released")}">${esc(statusLabel(e))}</span>
          <span class="gd-fit">${esc(tr(r.fit === "yes" ? "gd_fit_yes" : "gd_fit_maybe"))}</span>
        </div>
      </li>`;
    }).join("")}</ul>`;
  }

  function selectHtml(id, label, values, current) {
    return `<label class="gd-q" for="${id}"><span>${esc(label)}</span>
      <select id="${id}"><option value="">${esc(tr("gd_pick"))}</option>${values.map((v) =>
        `<option value="${esc(v)}" ${v === current ? "selected" : ""}>${esc(optLabel(v))}</option>`).join("")}</select></label>`;
  }

  function questionsHtml(p, prefix) {
    p = p || {};
    return selectHtml(prefix + "level", tr("gd_q_level"), LEVELS, p.highest_qualification)
      + selectHtml(prefix + "stream", tr("gd_q_stream"), STREAMS, p.class12_stream)
      + selectHtml(prefix + "field", tr("gd_q_field"), FIELDS, p.grad_field)
      + selectHtml(prefix + "teacher", tr("gd_q_teacher"), TEACHER, p.teacher_training);
  }

  function readQuestions(prefix) {
    const v = (k) => (document.getElementById(prefix + k) || {}).value || "";
    return { highest_qualification: v("level"), class12_stream: v("stream"), grad_field: v("field"), teacher_training: v("teacher") };
  }

  const KEY = "saarthi_guide";
  function remember(p) {
    const keep = {};
    ["highest_qualification", "class12_stream", "grad_field", "teacher_training"].forEach((k) => { if (p && p[k]) keep[k] = p[k]; });
    try { localStorage.setItem(KEY, JSON.stringify(keep)); } catch (e) {}
  }
  function recall() { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } }

  window.SaarthiGuide = { EN, load, tr, levelOf, match, recommend, similar, grouped, groupLabel, note, statusLabel,
    renderList, questionsHtml, readQuestions, remember, recall, esc };
})();
