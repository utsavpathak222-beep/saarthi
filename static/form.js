/* Pre-filled form view: every field from the profile, code checks, proof links, copy buttons, print sheet. */
(function () {
  const $ = (id) => document.getElementById(id);
  const examId = new URLSearchParams(location.search).get("exam") || "";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function proofLink(item) {
    if (!item.source || !item.page) return "";
    const url = `/api/page-image?exam_id=${encodeURIComponent(examId)}&file=${encodeURIComponent(item.source)}&page=${item.page}` +
      (item.verified && item.quote ? "&quote=" + encodeURIComponent(item.quote) : "");
    const tag = item.verified ? "Source" : item.on_image ? "Seen on page image" : "Source (check)";
    return ` <a class="pf-proof" href="${url}" target="_blank" rel="noopener">${tag}: p.${item.page}</a>`;
  }

  let signedIn = false;

  // Choices that change from form to form (exam city, paper, post) are saved for this exam only.
  function answerBox(f) {
    if (!signedIn || !f.answer_key) return "";
    return `<form class="pf-answer pf-noprint" data-key="${esc(f.answer_key)}">
      <input type="text" maxlength="120" value="${esc(f.per_exam ? f.value : "")}" aria-label="Your answer for ${esc(f.label)}, this exam only"
        placeholder="${f.status === "filled" && !f.per_exam ? "Different for this exam? Type it" : "Your answer for this exam"}">
      <button class="btn btn-outline" type="submit">Save</button><span class="pf-saved" aria-live="polite"></span></form>`;
  }

  function row(f) {
    const tag = f.per_exam ? ' <span class="acct-pill ok pf-tag">this exam only</span>' : "";
    const valueHtml = f.status === "filled"
      ? `<div class="pf-value">${esc(f.display || f.value)}${tag}${(f.issues || []).map((i) => `<span class="pf-issue">${esc(i)}</span>`).join("")}${answerBox(f)}</div>`
      : f.status === "manual"
        ? `<div class="pf-value manual">${f.answer_key && signedIn ? "Not in your profile: save your answer for this exam, and Autofill will use it" : "Fill on the site"}${answerBox(f)}</div>`
        : `<div class="pf-value missing">Missing in your profile <a class="acct-link pf-noprint" href="/me">Add it</a>${answerBox(f)}</div>`;
    const tools = f.status === "filled" ? `<div class="pf-tools"><button class="btn btn-outline pf-copy" type="button" data-copy="${esc(f.display || f.value)}">Copy</button></div>` : "<div></div>";
    return `<div class="pf-row">
      <div class="pf-label">${esc(f.label)}${f.required ? " *" : ""}
        <small>${f.constraint ? esc(f.constraint) : ""}${proofLink(f)}</small></div>
      ${valueHtml}${tools}</div>`;
  }

  async function render() {
    if (!examId) { $("pf-sections").innerHTML = '<p class="acct-err">No exam selected. <a href="/me">Pick one</a>.</p>'; return; }
    let data;
    try {
      data = await SA.api("/api/forms/" + encodeURIComponent(examId));
    } catch (err) {
      $("pf-sections").innerHTML = `<div class="acct-card"><p class="acct-err">${esc(err.message)}</p></div>`;
      return;
    }
    signedIn = !!data.signed_in;
    document.title = (data.exam || examId) + " form, pre-filled | SAARTHI";
    $("pf-body").textContent = data.body || "";
    $("pf-title").textContent = (data.exam || examId) + ": your form, pre-filled";
    const s = data.summary;
    $("pf-counts").innerHTML =
      `<span class="acct-pill ok">${s.filled} filled</span>` +
      `<span class="acct-pill ${s.missing ? "bad" : "ok"}">${s.missing} missing</span>` +
      `<span class="acct-pill ${s.problems ? "warn" : "ok"}">${s.problems} to fix</span>`;
    const note = data.signed_in
      ? `Fields come from your profile. Field list read from the official documents: ${data.verified_count || 0} quoted from text, ${data.image_count || 0} read from scanned page images (open the page to check).`
      : `<a href="/me">Sign in</a> to fill these from your profile. Below is the field list from the official documents.`;
    $("pf-note").innerHTML = note + " SAARTHI helps you fill the form; it does not apply for you. Check every value against your own documents before you submit on the official site.";
    $("pf-print-note").textContent = "Fill sheet printed from SAARTHI on " + new Date().toLocaleDateString("en-IN") + ". Type these values on the official site. Check each against your certificates. SAARTHI is not an official service; the official notification and website decide.";
    if (/^https?:\/\//i.test(data.official_site || "")) { $("btn-official").href = data.official_site; $("btn-official").hidden = false; }

    if (data.signed_in) loadCheck();
    $("pf-sections").innerHTML = data.sections.map((sec) =>
      `<section class="acct-card pf-section"><h2>${esc(sec.title)}</h2>${sec.fields.map(row).join("")}</section>`).join("");

    if (data.uploads && data.uploads.length) {
      $("pf-uploads").hidden = false;
      const UP = {
        saved: () => "Saved in your profile",
        at_site: () => "Taken live on the site, nothing to upload",
        not_needed: () => "Not needed for your profile",
        needed: () => (data.signed_in && /photo|signature|marksheet/.test(u_doc) ? 'Not saved. <a class="acct-link pf-noprint" href="/me">Add it</a>' : "Keep a scan ready to upload on the site"),
      };
      let u_doc = "";
      $("pf-upload-list").innerHTML = data.uploads.map((u) => { u_doc = u.doc || ""; return `<div class="pf-row">
        <div class="pf-label">${esc(u.label)}<small>${proofLink(u)}</small></div>
        <div class="pf-value ${u.status === "saved" ? "" : "manual"}">${(UP[u.status] || UP.needed)()}</div>
        <div></div></div>`; }).join("");
    }
  }

  const isHindi = () => { try { return localStorage.getItem("saarthi_lang") === "hi"; } catch (e) { return false; } };
  window.addEventListener("saarthi-lang", () => { if (!$("pf-check").hidden) loadCheck(); });

  async function loadCheck() {
    const box = $("pf-check");
    box.hidden = false;
    box.innerHTML = '<h2>Eligibility, fee and deadline</h2><p class="acct-loading">Checking your profile against the official rules…</p>';
    let c;
    try { c = await SA.api("/api/forms/" + encodeURIComponent(examId) + "/check" + (isHindi() ? "?lang=hi" : "")); }
    catch (err) { box.innerHTML = `<h2>Eligibility, fee and deadline</h2><p class="acct-err">${esc(err.message)}</p>`; return; }
    const V = { eligible: ["ok", "You look eligible"], not_eligible: ["bad", "You may not be eligible"], check: ["warn", "Check these points"] };
    const [cls, head] = V[c.verdict] || V.check;
    const reasons = (c.reasons || []).map((r) => `<li class="${r.ok ? "ok" : "warn"}">${esc(r.text)}${r.cite ? proofLink(r.cite) : ""}</li>`).join("");
    const fee = c.fee
      ? `<p><b>Your fee: ₹${esc(c.fee.amount_inr)}</b> <span class="acct-fine">(${esc(c.fee.item)}, ${esc(c.fee.category)})</span>${proofLink(c.fee.cite)}</p>`
      : `<p><b>Fee:</b> ${esc(c.fee_note || "Check the fee table on the official site.")}</p>`;
    const d = c.deadline;
    const dl = d
      ? `<p><b>${({ late_fee: "With late fee, apply by", correction: "Corrections close" })[d.kind] || "Apply by"} ${esc(new Date(d.end + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }))}</b>${d.time ? " " + esc(d.time) : ""} <span class="acct-pill ${d.days_left <= 7 ? "bad" : "ok"}">${d.days_left === 0 ? "Closes today" : d.days_left + " day" + (d.days_left === 1 ? "" : "s") + " left"}</span>${proofLink(d)}</p>`
      : `<p class="acct-fine">No open application, late-fee or correction window left in this notification.</p>`;
    box.innerHTML = `<h2>Eligibility, fee and deadline</h2>
      <p><span class="acct-pill ${cls}">${head}</span></p><ul class="pf-reasons">${reasons}</ul>${fee}${dl}
      <p class="acct-fine">Based on your profile and the rules quoted from the official notification. Confirm on the official site.</p>`;
  }

  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-copy]");
    if (!b) return;
    try { await navigator.clipboard.writeText(b.dataset.copy); } catch (err) { return; }
    const t = b.textContent;
    b.textContent = "Copied";
    setTimeout(() => (b.textContent = t), 1200);
  });
  document.addEventListener("submit", async (e) => {
    const f = e.target.closest(".pf-answer");
    if (!f) return;
    e.preventDefault();
    const btn = f.querySelector("button"), note = f.querySelector(".pf-saved");
    btn.disabled = true; note.textContent = "Saving…";
    try {
      await SA.api("/api/me/exam-answers/" + encodeURIComponent(examId), { method: "PUT", json: { answers: { [f.dataset.key]: f.querySelector("input").value } } });
      note.textContent = "Saved for this exam";
      setTimeout(render, 700);
    } catch (err) {
      note.textContent = err.message;
    } finally { btn.disabled = false; }
  });
  $("btn-print").addEventListener("click", () => window.print());

  let started = false;
  SA.onChange(() => { if (!started) { started = true; render(); } else render(); });
})();
