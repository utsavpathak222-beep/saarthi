/* Institute dashboard: batches, join codes, student readiness, CSV export. */
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const code = new URLSearchParams(location.search).get("batch");

  function show(view) {
    ["view-signin", "view-list", "view-batch"].forEach((v) => ($(v).hidden = v !== view));
    $("loading").hidden = !!view;
  }

  async function renderList() {
    show("view-list");
    const { batches } = await SA.api("/api/batches");
    $("batch-list").innerHTML = batches.length
      ? batches.map((b) => `<a class="inst-batch" href="/institute?batch=${encodeURIComponent(b.code)}">
          <b>${esc(b.name)}</b><span>${esc(b.institute)}</span>
          <span class="acct-pill">${b.member_count || 0} student${b.member_count === 1 ? "" : "s"}</span>
          <span class="inst-code">${esc(b.code)}</span></a>`).join("")
      : '<p class="acct-fine">No batches yet. Create one below.</p>';
  }

  const tick = (v) => (v ? '<span class="acct-pill ok">Saved</span>' : '<span class="acct-pill warn">Missing</span>');

  async function renderBatch() {
    show("view-batch");
    const b = await SA.api("/api/batches/" + encodeURIComponent(code));
    const link = location.origin + "/me?join=" + b.code;
    $("b-inst").textContent = b.institute;
    $("b-name").textContent = b.name;
    $("b-code").textContent = b.code;
    $("b-link").textContent = location.host + "/me";
    $("btn-copy-link").onclick = async (e) => {
      try { await navigator.clipboard.writeText(link); e.target.textContent = "Copied"; } catch (err) {}
    };
    const s = b.summary;
    const stat = (n, label, cls) => `<div class="acct-card inst-stat ${cls || ""}"><b>${n}</b><span>${label}</span></div>`;
    $("b-stats").innerHTML =
      stat(s.students, "students joined") +
      stat(`${s.profile_complete}/${s.students}`, "profiles complete", s.profile_complete < s.students ? "warn" : "") +
      stat(`${s.docs_ready}/${s.students}`, "photo and signature saved", s.docs_ready < s.students ? "warn" : "") +
      stat(s.deadline_7d, "with a deadline in 7 days", s.deadline_7d ? "bad" : "");
    $("b-empty").hidden = b.members.length > 0;
    $("b-rows").innerHTML = b.members.map((m) => {
      const pctCls = m.profile_pct === 100 ? "ok" : m.profile_pct >= 60 ? "warn" : "bad";
      const dl = m.next_deadline
        ? `${esc(m.next_exam)}${m.window === "late_fee" ? " (late fee)" : m.window === "correction" ? " (corrections)" : ""}<br><span class="acct-pill ${m.days_left <= 7 ? "bad" : "ok"}">${m.days_left === 0 ? "Closes today" : m.days_left + " days"}</span>`
        : '<span class="acct-fine">None tracked</span>';
      return `<tr><td><b>${esc(m.name || "(no name yet)")}</b><br><span class="acct-fine">${esc(m.email)}</span></td>
        <td><span class="acct-pill ${pctCls}">${m.profile_pct}%</span></td>
        <td>${tick(m.photo)}</td><td>${tick(m.signature)}</td><td>${tick(m.marksheet)}</td>
        <td>${m.tracked}</td><td>${dl}</td></tr>`;
    }).join("");
    $("btn-csv").onclick = async (e) => {
      e.preventDefault();
      const res = await SA.api(`/api/batches/${encodeURIComponent(b.code)}/export.csv`);
      const url = URL.createObjectURL(await res.blob());
      const a = Object.assign(document.createElement("a"), { href: url, download: `saarthi-${b.code}.csv` });
      a.click();
      URL.revokeObjectURL(url);
    };
  }

  $("form-batch").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const b = await SA.api("/api/batches", { method: "POST", json: { institute: $("in-inst").value, name: $("in-name").value } });
      location.href = "/institute?batch=" + encodeURIComponent(b.code);
    } catch (err) {
      $("list-err").textContent = err.message;
      $("list-err").hidden = false;
    }
  });

  SA.onChange(async (user) => {
    if (!user) { show("view-signin"); return; }
    try {
      code ? await renderBatch() : await renderList();
    } catch (err) {
      show("view-list");
      $("batch-list").innerHTML = `<p class="acct-err">${esc(err.message)}</p>`;
    }
  });
})();
