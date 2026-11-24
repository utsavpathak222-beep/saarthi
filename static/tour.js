/* SAARTHI guided tour: a one-minute sneak peek, a short presenter walk-through (core steps), and the full feature tour.
   Spotlight + card, Back / Next, arrow keys or a clicker (PageUp / PageDown), Esc to end.
   The tour can cross pages (/me, /form, /demo-portal, /institute, /stats); the current step is
   kept in sessionStorage so it resumes after each page load. */
(function () {
  const KEY = "saarthi_tour_step";
  const HOME = "/";

  // Each step: page, target (selector or list; first visible wins), title, body, optional enter/leave.
  // core: true marks the short presenter path; the full tour shows every step.
  const ALL = [
    { page: HOME, core: true, title: "A quick tour of SAARTHI",
      body: "SAARTHI makes sure a student's exam form is right before they submit it. It reads the official notification, checks the student's details and documents against every rule, fixes what it can, and fills the official form from their profile. Everything you see is live. Use Next, the arrow keys or a clicker; Esc ends the tour." },
    { core: true, page: HOME, target: "#hero-section", title: "The problem",
      body: "Seven exams alone took about 2.5 crore applications in their latest cycle. Each form can be rejected for a small thing: a photo a few KB too large, a name that does not match the Class 10 marksheet, a certificate dated too early. The rules sit in a long PDF (the JEE bulletin is 93 pages), and most exam bodies allow few corrections after submission. Today a student either reads it alone or pays a cyber cafe ₹50 to ₹400 to fill the form." },
    { page: HOME, target: "#btn-lang-toggle", title: "11 languages",
      body: "The whole app works in English, Hindi and nine other Indian languages. Dates, page numbers and quotes from the notification stay exactly as printed." },
    { page: HOME, target: "#catalog-section", title: "Exams and jobs, grouped by field",
      body: "The catalog lists exams and government jobs by field, with their current status. Search by name, or open any card to see its rules.",
      enter: () => clickIf("#btn-hero-catalog", false) },
    { page: HOME, target: ["#guide-toggle", "#guide-panel"], title: "Not sure what to apply for?",
      body: "A student answers four questions: highest qualification, Class 12 subjects, degree subject and teacher training. SAARTHI lists the exams and jobs that fit. It is guidance; the notification's own rules always decide." },
    { core: true, page: HOME, target: ["#pipeline-stepper", "#readiness-card"], title: "A live check, start to finish",
      body: "Here is a sample student, Rahul, applying for JEE Main 2027. His photo and signature are too large and his form name is shortened. Watch the three stages: Input, Check, Report.",
      enter: (s) => runSample(s), running: true },
    { page: HOME, target: ["#panel-process", "#readiness-card"], title: "Every check cites a page",
      body: "Each check runs against a rule taken from the information bulletin. The panel shows the rule, the page it came from, and how long the check took.",
      enter: () => ensureSample() },
    { core: true, page: HOME, target: ["#readiness-report-card", "#panel-output"], title: "The readiness report",
      body: "One score and a short list of what will get the form rejected, most serious first. Passing items are folded away so the student sees only what needs action.",
      enter: () => ensureSample() },
    { core: true, page: HOME, target: [".btn-fix-doc", "#report-issues-list"], title: "Fix it for me",
      body: "For a photo or signature that breaks the size or dimension rule, one tap resizes it to the exact spec in the bulletin. You can click it now to show the fix live.",
      enter: () => ensureSample() },
    { core: true, page: HOME, target: ["#proof-viewer-modal .proof-modal-card", "#proof-viewer-modal"], title: "Proof from the official page",
      body: "Any rule opens the actual bulletin page with the line highlighted. Nothing is taken on trust: the student, a parent or a teacher can check it in one tap.",
      enter: () => ensureSample().then(openProof), leave: closeProof },
    { page: HOME, target: "#btn-track-active-exam", title: "Track this exam",
      body: "Tracking saves the exam to the student's list with its deadlines and a calendar link, so the last date is not missed.",
      enter: () => ensureSample() },
    { page: HOME, target: "#voice-assistant-bar", title: "Ask by voice",
      body: "Students who find forms hard to read can just ask out loud, in their own language, and hear the answer with the page it came from." },
    { page: HOME, target: ["#eligibility-content", "#apply-status-tag"], title: "Eligibility, with the reason",
      body: "SAARTHI answers whether this student can apply and quotes the rule that decides it, with the page number." },
    { page: HOME, target: ["#full-checklist-details", "#docs-checklist-list"], title: "Full checklist, traps and dates",
      body: "Every document with its size and format, the common mistakes that cause rejections, and each deadline with a calendar link.",
      enter: () => { const d = document.querySelector("#full-checklist-details"); if (d && !d.open) d.open = true; } },
    { page: HOME, target: ["#btn-floating-saarthi"], title: "Ask any form question",
      body: "The Ask SAARTHI button opens a chat on any page. Typed questions get a short answer with the page and quote it is based on. If the notification does not say, SAARTHI says so instead of guessing." },
    { page: HOME, target: ["details.admin-details"], title: "Adding a new notification",
      enter: () => { const d = document.querySelector("details.admin-details"); if (d) d.open = true; },
      leave: () => { const d = document.querySelector("details.admin-details"); if (d) d.open = false; },
      body: "When a new notification comes out, its PDF is uploaded here. Gemini reads it and pulls out each rule with the page and the exact line, so a new exam is ready in minutes." },
    { page: HOME, target: "#btn-my-profile", title: "One profile for every form",
      body: "Next: the student's own profile. Signing in keeps it safe and reuses it across every form they fill in a year." },
    { core: true, page: "/me", target: ["#form-profile", "#view-signin"], title: "The profile vault",
      body: "Name exactly as on the Class 10 marksheet, date of birth, category, marks and contact details, saved once and reused for the 5 to 10 forms a student fills in a year. Only the last 4 digits of an ID are kept; Aadhaar images are never stored. Every form SAARTHI helps with is logged in the student's account.",
      missing: "Sign in to show this part live." },
    { page: "/me", target: ["#activity-card", "#view-signin"], title: "Every form, on record",
      body: "Each exam the student tracks and every form SAARTHI helps with is logged in their account: pre-filled forms, autofill runs and eligibility checks. The student sees their own history; we see only totals. This tells us which exams students actually apply for.",
      missing: "Sign in to show this part live." },
    { page: "/me", target: ["#foryou-card", "#view-signin"], title: "Exams and jobs for you",
      body: "From the profile, SAARTHI lists the exams and jobs this student qualifies for, and each one opens a form already filled in.",
      missing: "Sign in to show this part live." },
    { page: "/me", target: ["#docs-card", "#view-signin"], title: "Documents, only if the student agrees",
      body: "Photo, signature and marksheet are stored only when the student turns this on, and can be deleted at any time.",
      missing: "Sign in to show this part live." },
    { page: "/me", target: ["#btn-export", "#btn-delete", "#view-signin"], title: "Their data, their control",
      body: "Download everything SAARTHI holds, or delete the account and all its data in one step.",
      missing: "Sign in to show this part live." },
    { page: "/me", target: ["#ext-card", "#view-signin"], title: "Connect the Chrome extension",
      body: "SAARTHI Autofill is a Chrome extension, pinned at the top right of this browser. Connect extension links it to this account once. The student can cut the link any time with Disconnect all. It is a working prototype, not yet on the Chrome Web Store.",
      missing: "Sign in to show this part live." },
    { core: true, page: "/form?exam=nta_jeemain2027", target: ["#pf-sections", "#main-content"], title: "Your form, pre-filled",
      body: "The JEE Main application, filled from the profile and checked rule by rule. Missing fields are marked, each field has a copy button, and the sheet prints for a cyber cafe operator.",
      missing: "Sign in to show this part live." },
    { page: "/demo-portal", target: "#app", title: "A sample exam portal",
      body: "This page stands in for an official portal; we never test on real government sites. Its labels are worded differently from the profile on purpose. On a real portal the student registers and logs in here themselves." },
    { core: true, page: "/demo-portal", place: "topright", title: "Watch the extension fill this form", fill: true,
      body: "This sample page stands in for an official portal; we never test on real government sites, and its labels are worded differently from the profile on purpose. On a real portal the student logs in, then clicks the SAARTHI icon in the Chrome toolbar and presses Fill this page. The button below sends the same command to the installed extension, so each step is visible." },
    { core: true, page: "/demo-portal", target: ['[title^="Filled by SAARTHI"]'], targetUp: "table", place: "topright", title: "Filled, and left for the student",
      body: "Every yellow box came from the profile; hover one to see which value. OTP, captcha and password stay empty. On each page the student presses Save and Next and fills again. On the upload page the photo and signature are attached, resized to the limit printed on that form. Payment and the declaration stay with the student, who checks every field and submits.",
      missing: "No yellow fields yet: press Back and use the fill button, or click the SAARTHI icon in the toolbar." },
    { core: true, page: "/institute", target: ["#view-batch", "#view-list", "#view-signin"], title: "For coaching institutes",
      // Open the first batch so the panel sees student rows, not just the list of batches.
      enter: async () => {
        if (location.search.includes("batch=")) return;
        for (let i = 0; i < 20; i++) {  // the batch list loads after sign-in; wait up to 3 s for it
          const a = document.querySelector("#batch-list a.inst-batch");
          if (a) { a.click(); return; }
          if (document.querySelector("#view-signin") && visible(document.querySelector("#view-signin"))) return;
          await wait(150);
        }
      },
      body: "This is who pays. An institute creates a batch and shares a join link. It sees each student's profile progress, documents ready and next deadline, and exports a CSV. One rejected form costs an institute a result, so it pays per student per season; students never pay.",
      missing: "Sign in to show this part live." },
    { core: true, page: "/how-it-works", side: true, target: ["#arch-title"], targetUp: "section", title: "Where the data comes from",
      body: "The only source is the exam body's own notification PDF. When it is published, Gemini 3.1 Pro on Vertex AI reads every page once and saves each rule and form field to Firestore with its page and exact quote. Student checks then run against those rules on Cloud Run, with Gemini 3.8 Flash for answers, photos and form labels (and a backup Gemini model if it is slow). Tap any box for detail." },
    { core: true, page: "/how-it-works", side: true, target: ["#proof-title"], targetUp: "section", title: "Why not just ask a chatbot?",
      body: "A chatbot can summarise a PDF. It cannot measure a file, resize it to spec, check this student's documents, fill the form or prove where a rule came from. And we measure it: 47 to 49 of 53 graded questions right across three runs, 15 of 15 JEE answers on the right page, 5 of 5 out-of-scope questions refused, about ₹0.92 per answer." },
    { core: true, page: "/how-it-works", side: true, target: ["#scale-title"], targetUp: "section", title: "Built on Google Cloud",
      body: "Four Gemini models on Vertex AI, Cloud Run, Firestore, Cloud Storage, Firebase Authentication, Cloud Build and Cloud Scheduler. The app and all student data stay in Mumbai; Gemini is called through Vertex AI. The expensive read happens once per notification, not per student; repeat questions are cached; every paid step has a daily cap." },
    { core: true, page: "/how-it-works", side: true, target: ["#biz-title"], targetUp: "section", title: "Who pays",
      body: "Students never pay. Coaching institutes pay per student per season, cyber cafes and CSC operators pay per form, and edtech apps license the rules as an API. These are pilot prices; we have no paying customers yet. Next is a free pilot season for coaching institutes during the JEE and NEET windows." },
    { page: "/how-it-works", side: true, target: ["#cost-title"], targetUp: "section", title: "Every step, its tech and its cost",
      body: "Each step of the pipeline with the tool behind it and whether it costs us anything. Most steps are plain code and free; Gemini calls are paid per use and capped daily." },
    { page: "/how-it-works", side: true, target: ["#reach-title"], targetUp: "section", title: "How details reach the official site",
      body: "SAARTHI has no link to any government system. Details travel through the student's own browser: autofill on a laptop, copy buttons on a phone, or a printed sheet for a cyber cafe." },
    { page: "/how-it-works", side: true, target: ["#scope-title"], targetUp: "section", title: "What we do, and what the student does",
      body: "SAARTHI never submits, pays, logs in or handles OTPs. The student registers, checks every field, pays and submits. Their responsibility for the form stays with them." },
    { page: "/stats", target: [".metrics-grid", "main"], title: "Live numbers",
      body: "Exams ready, verified rules, answers served, response time and cost per answer, read from live logs. Nothing on this page is typed in by hand." },
    { core: true, page: "/stats", side: true, target: [".metrics-grid", "main"], title: "That is SAARTHI",
      body: "Exams ready, rules matched to a page, answers given and cost per answer, all live from the database. SAARTHI checks, fixes and fills exam forms with every rule traced to the official page. It is built for any exam that publishes a notification PDF, and it is not an official NTA, ICAI or UPSC service: the student always checks and submits.", last: true },
  ];

  // Sneak peek: the crux in about a minute. Plays on its own (auto = ms to hold a step); Next, Pause and Esc still work.
  const PEEK = [
    { page: HOME, target: ["#pipeline-stepper", "#readiness-card"], title: "A live check: Rahul's JEE Main form",
      body: "A sample student applies for JEE Main 2027. SAARTHI checks his photo, signature, name, dates and eligibility against the official notification.",
      enter: (s) => runSample(s), running: true, runText: "Checking against the notification", doneText: "Checked", auto: 1500 },
    { page: HOME, target: ["#readiness-report-card", "#panel-output"], title: "3 things would get this form rejected",
      body: "Most serious first: a photo and a signature over the size limit, and a name that doesn't match the Class 10 marksheet.",
      enter: () => ensureSample(), auto: 6000 },
    { page: HOME, target: ["#proof-viewer-modal .proof-modal-card", "#proof-viewer-modal"], title: "Every rule, proved on the official page",
      body: "Tap any check and the notification page opens with the exact line highlighted. Nothing is taken on trust.",
      enter: () => ensureSample().then(openProof), leave: closeProof, auto: 6500 },
    { page: HOME, target: ["#readiness-report-card", "#panel-output"], title: "Fixed in one tap",
      body: "SAARTHI resizes the photo and signature to the exact limit and matches the name to the marksheet. The form is ready to submit.",
      enter: () => ensureSample().then(fixAll), running: true, runText: "Fixing", doneText: "Fixed", auto: 4500 },
    { page: "/demo-portal", place: "topright", title: "Then it fills the official form", fill: true, autoFill: true,
      body: "The student saves a profile once. On the exam portal, the SAARTHI Chrome extension fills every field it can and leaves OTP, captcha, payment and submit to the student. This page stands in for a real portal.",
      last: true },
  ];

  const MODE_KEY = "saarthi_tour_mode";
  function readMode() { try { const m = sessionStorage.getItem(MODE_KEY); return m === "full" || m === "peek" ? m : "core"; } catch (e) { return "core"; } }
  function stepsFor(m) { return m === "full" ? ALL : m === "peek" ? PEEK : ALL.filter((x) => x.core); }
  let mode = readMode();
  let STEPS = stepsFor(mode);
  let autoT = 0, paused = false;

  // ---------- helpers that reach into the home page app ----------
  let samplePromise = null;
  function app() { return window.SaarthiApp || {}; }
  function visible(el) {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden";
  }
  function clickIf(sel, needVisible = true) {
    const el = document.querySelector(sel);
    if (el && (!needVisible || visible(el))) el.click();
  }
  function runSample(step) {
    if (!samplePromise && app().runSample) {
      samplePromise = Promise.resolve(app().runSample()).catch(() => {});
    }
    return samplePromise || Promise.resolve();
  }
  function ensureSample() {
    const card = document.querySelector("#readiness-report-card");
    if (samplePromise) return samplePromise;
    if (card && visible(card) && document.querySelector("#report-issues-list")?.children.length) return Promise.resolve();
    return runSample();
  }
  function openProof() {
    const btn = [...document.querySelectorAll("#readiness-card .btn-proof-link, .btn-proof-link")].find(visible)
      || document.querySelector(".btn-proof-link");
    if (btn) btn.click();
    return wait(400);
  }
  function closeProof() {
    const m = document.querySelector("#proof-viewer-modal");
    if (m && visible(m)) {
      if (app().closeProof) app().closeProof(); else clickIf("#btn-close-proof-modal");
    }
  }
  function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }
  // Press every fix on the report in turn (photo, signature, then the marksheet name) and wait for each to finish.
  async function fixAll() {
    for (let n = 0; n < 4; n++) {
      const b = [...document.querySelectorAll(".btn-fix-doc")].find((x) => visible(x) && !x.disabled);
      if (!b) break;
      const doc = b.getAttribute("data-doc");
      b.click();
      for (let i = 0; i < 100; i++) {  // up to 15 s per document
        await wait(150);
        const still = [...document.querySelectorAll(`.btn-fix-doc[data-doc="${doc}"]`)].find((x) => visible(x) && !x.disabled);
        if (!still) break;
      }
    }
    const nb = document.querySelector(".btn-fix-marksheet-name");
    if (nb && visible(nb) && !nb.disabled) { nb.click(); await wait(1500); }
    await wait(600);
  }
  function autoNext(step, my, ms) {
    clearTimeout(autoT);
    if (mode !== "peek" || step.last || !ms) return;
    autoT = setTimeout(() => { if (my === token && !paused) go(idx + 1); }, ms);
  }
  function togglePause() {
    paused = !paused;
    const b = card && card.querySelector(".st-pause");
    if (b) b.textContent = paused ? "Play" : "Pause";
    if (!paused && idx >= 0) autoNext(STEPS[idx], token, 1500);
  }

  // ---------- page matching ----------
  function pathOf(p) { return p.split("?")[0]; }
  function here() { return location.pathname.replace(/\/+$/, "") || "/"; }
  function onPage(step) { return pathOf(step.page) === here(); }

  // ---------- UI ----------
  const CSS = `
  .st-hole{position:fixed;z-index:2147483000;pointer-events:none;border-radius:14px;
    box-shadow:0 0 0 3px #F59E0B,0 0 0 9999px rgba(17,14,48,.58);transition:top .25s,left .25s,width .25s,height .25s,opacity .2s}
  .st-hole.st-none{top:50%!important;left:50%!important;width:0!important;height:0!important;box-shadow:0 0 0 9999px rgba(17,14,48,.58)}
  .st-card{position:fixed;z-index:2147483001;width:min(360px,calc(100vw - 32px));background:#fff;color:#1E1B4B;
    border-radius:16px;box-shadow:0 18px 50px -12px rgba(17,14,48,.55),0 0 0 1px rgba(55,48,163,.12);
    font:15px/1.5 "Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",sans-serif;padding:18px 18px 14px;transition:top .25s,left .25s}
  .st-card *{box-sizing:border-box}
  .st-card [hidden]{display:none!important}
  .st-top{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px}
  .st-count{font-size:12.5px;font-weight:700;color:#B45309}
  .st-x{border:0;background:none;color:#6B6894;font:inherit;font-size:13px;cursor:pointer;padding:4px 6px;border-radius:8px}
  .st-x:hover{background:#F1F0FB;color:#1E1B4B}
  .st-bar{height:3px;background:#EEEDF8;border-radius:3px;overflow:hidden;margin-bottom:12px}
  .st-bar i{display:block;height:100%;background:linear-gradient(90deg,#F59E0B,#C2410C);transition:width .3s}
  .st-title{font-size:17px;font-weight:800;margin:0 0 6px;color:#27216F;letter-spacing:-.01em}
  .st-body{margin:0;color:#3D3A63}
  .st-note{margin:8px 0 0;font-size:13px;color:#B45309}
  .st-run{display:flex;align-items:center;gap:8px;margin:10px 0 0;font-size:13.5px;font-weight:600;color:#3730A3}
  .st-run.st-done{color:#047857}
  .st-spin{width:14px;height:14px;border-radius:50%;border:2px solid #C7C5F2;border-top-color:#3730A3;animation:st-spin .8s linear infinite}
  @keyframes st-spin{to{transform:rotate(360deg)}}
  .st-fill{margin-top:12px}.st-card .st-fill-btn{width:100%;background:#C2410C;border-color:#C2410C;color:#fff}.st-card .st-fill-btn:hover{background:#9A3412}
  .st-log{margin:10px 0 0;padding-left:20px;font-size:13.5px;color:#3D3A63}.st-log li{margin:3px 0}
  .st-log li.st-ok{color:#047857}.st-log li.st-err{color:#B91C1C}
  .st-more{margin:8px 0 0}.st-more .st-x{padding-left:0;text-decoration:underline}
  .st-nav{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:14px}
  .st-keys{font-size:12px;color:#8A87AD}
  .st-btns{display:flex;gap:8px}
  .st-btn{font:inherit;font-weight:700;font-size:14px;border-radius:10px;padding:8px 16px;cursor:pointer;border:1px solid #D8D6F3;background:#fff;color:#3730A3}
  .st-btn:hover{background:#F5F4FD}
  .st-btn[disabled]{opacity:.4;cursor:default}
  .st-next{background:#3730A3;border-color:#3730A3;color:#fff}
  .st-next:hover{background:#2E2891}
  .st-btn:focus-visible,.st-x:focus-visible{outline:3px solid #F59E0B;outline-offset:2px}
  @media (max-width:640px){
    .st-card{left:12px!important;right:12px;top:auto!important;bottom:12px;width:auto;padding:14px 14px 12px;font-size:14px}
    .st-title{font-size:16px}.st-keys{display:none}
  }
  @media (prefers-reduced-motion:reduce){.st-hole,.st-card,.st-bar i{transition:none}.st-spin{animation:none}}`;

  let idx = -1, hole, card, raf = 0, targetEl = null, token = 0;

  function build() {
    if (card) return;
    const st = document.createElement("style");
    st.textContent = CSS;
    document.head.appendChild(st);
    hole = document.createElement("div");
    hole.className = "st-hole st-none";
    card = document.createElement("div");
    card.className = "st-card";
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-live", "polite");
    card.setAttribute("aria-label", "SAARTHI guided tour");
    card.innerHTML = `<div class="st-top"><span class="st-count"></span><button type="button" class="st-x">End tour</button></div>
      <div class="st-bar"><i></i></div><h3 class="st-title"></h3><p class="st-body"></p><p class="st-note" hidden></p>
      <p class="st-run" hidden><span class="st-spin"></span><span class="st-run-t">Running the check</span></p>
      <div class="st-fill" hidden><button type="button" class="st-btn st-fill-btn">Fill this page with SAARTHI Autofill</button><ol class="st-log"></ol></div>
      <p class="st-more" hidden><button type="button" class="st-x st-full">See every feature (full tour)</button></p>
      <div class="st-nav"><span class="st-keys">Arrow keys or clicker</span><div class="st-btns">
      <button type="button" class="st-btn st-pause" hidden>Pause</button><button type="button" class="st-btn st-back">Back</button><button type="button" class="st-btn st-next">Next</button></div></div>`;
    document.body.append(hole, card);
    card.querySelector(".st-top .st-x").onclick = end;
    card.querySelector(".st-full").onclick = () => start(mode === "peek" ? "core" : "full");
    card.querySelector(".st-pause").onclick = togglePause;
    card.querySelector(".st-fill-btn").onclick = runExtensionFill;
    card.querySelector(".st-back").onclick = () => go(idx - 1);
    card.querySelector(".st-next").onclick = () => (STEPS[idx].last ? end() : go(idx + 1));
    document.addEventListener("keydown", onKey, true);
  }

  function onKey(e) {
    if (idx < 0) return;
    const tag = (e.target.tagName || "").toLowerCase();
    const typing = tag === "input" || tag === "textarea" || tag === "select" || e.target.isContentEditable;
    if (e.key === "Escape") { e.preventDefault(); end(); return; }
    if (typing) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); STEPS[idx].last ? end() : go(idx + 1); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); go(idx - 1); }
  }

  function findTarget(step) {
    if (!step.target) return null;
    const list = Array.isArray(step.target) ? step.target : [step.target];
    for (const sel of list) {
      let el = [...document.querySelectorAll(sel)].find(visible);
      if (el && step.targetUp) el = el.closest(step.targetUp) || el;
      if (el) return el;
    }
    return null;
  }

  async function go(n) {
    if (n < 0 || n >= STEPS.length) return;
    const prev = STEPS[idx];
    if (prev && prev.leave && onPage(prev)) { try { prev.leave(); } catch (e) {} }
    const step = STEPS[n];
    try { sessionStorage.setItem(KEY, String(n)); } catch (e) {}
    if (!onPage(step)) { location.href = step.page; return; }
    idx = n;
    const my = ++token;
    build();
    render(step, null);
    let pending = null;
    if (step.enter) { try { pending = step.enter(step); } catch (e) {} }
    if (step.running && pending && pending.then) {
      setRun(step.runText || "Running the check", false);
      pending.then(() => {
        if (my !== token) return;
        setRun(step.doneText || "Check finished. Next shows the results.", true);
        autoNext(step, my, step.auto);
      });
    }
    if (step.autoFill) setTimeout(() => { if (my === token && card) runExtensionFill(); }, 700);
    // Targets can appear a moment later (after a check or a modal opens); look for up to 3 s.
    const waitFor = step.running ? 600 : (pending && pending.then ? 8000 : 3000);
    const t0 = performance.now();
    if (pending && pending.then && !step.running) await Promise.race([pending, wait(waitFor)]);
    let el = findTarget(step);
    while (!el && step.target && performance.now() - t0 < 3000 && my === token) { await wait(150); el = findTarget(step); }
    if (my !== token) return;
    targetEl = el;
    render(step, el);
    if (!step.running) autoNext(step, my, step.auto);
    if (el) {
      scrollToEl(el);
      // Late content (catalog, check results) can push the target away; re-centre unless the presenter scrolled.
      userScrolled = false;
      [900, 1900, 3000, 4500].forEach((ms) => setTimeout(() => {
        if (my !== token || userScrolled || !document.contains(el)) return;
        const r = el.getBoundingClientRect();
        if (r.top < 0 || r.top > window.innerHeight * 0.55) scrollToEl(el);
      }, ms));
    }
  }
  let userScrolled = false;
  ["wheel", "touchmove"].forEach((ev) => window.addEventListener(ev, () => { userScrolled = true; }, { passive: true }));

  function setRun(text, done) {
    const r = card.querySelector(".st-run");
    r.hidden = false;
    r.classList.toggle("st-done", !!done);
    r.querySelector(".st-spin").style.display = done ? "none" : "";
    r.querySelector(".st-run-t").textContent = text;
  }

  function render(step, el) {
    card.querySelector(".st-count").textContent = `${idx + 1} of ${STEPS.length}`;
    card.querySelector(".st-bar i").style.width = `${((idx + 1) / STEPS.length) * 100}%`;
    document.documentElement.classList.toggle("st-side", !!step.side && window.innerWidth > 1100);
    card.querySelector(".st-title").textContent = step.title;
    card.querySelector(".st-body").textContent = step.body;
    const note = card.querySelector(".st-note");
    note.hidden = !(step.target && step.missing && (!el || el.id === "view-signin"));
    note.textContent = step.missing || "";
    if (!step.running) card.querySelector(".st-run").hidden = true;
    card.querySelector(".st-fill").hidden = !step.fill;
    if (!step.fill) card.querySelector(".st-log").innerHTML = "";
    card.querySelector(".st-more").hidden = !(step.last && mode !== "full");
    card.querySelector(".st-full").textContent = mode === "peek" ? "Watch the full demo" : "See every feature (full tour)";
    card.querySelector(".st-pause").hidden = mode !== "peek" || !!step.last;
    card.querySelector(".st-keys").textContent = mode === "peek" ? "Plays on its own" : "Arrow keys or clicker";
    card.querySelector(".st-back").disabled = idx === 0;
    card.querySelector(".st-next").textContent = step.last ? "Finish" : "Next";
    targetEl = el;
    if (!raf) raf = requestAnimationFrame(tick);
    card.querySelector(".st-next").focus({ preventScroll: true });
  }

  function scrollToEl(el) {
    const r = el.getBoundingClientRect();
    const vh = window.innerHeight;
    const mobile = window.innerWidth <= 640;
    const room = mobile ? vh - 230 : vh;
    let top = r.top + window.scrollY - (r.height < room * 0.7 ? (room - r.height) / 2 : 80);
    window.scrollTo({ top: Math.max(0, top), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  // Follows the target every frame, so auto-scrolling and late layout changes never leave the spotlight behind.
  function tick() {
    raf = 0;
    if (idx < 0 || !card) return;
    const vw = window.innerWidth, vh = window.innerHeight, pad = 8;
    const el = targetEl && document.contains(targetEl) && visible(targetEl) ? targetEl : null;
    if (!el) {
      hole.classList.add("st-none");
      // place:"topright" keeps the card near the browser toolbar, where the extension icon is.
      if (vw > 640 && STEPS[idx].place === "topright") { card.style.left = `${vw - card.offsetWidth - 16}px`; card.style.top = "16px"; }
      else if (vw > 640) { card.style.left = `${(vw - card.offsetWidth) / 2}px`; card.style.top = `${Math.max(16, (vh - card.offsetHeight) / 2)}px`; }
    } else {
      hole.classList.remove("st-none");
      const r = el.getBoundingClientRect();
      const top = Math.max(r.top - pad, 6), bottom = Math.min(r.bottom + pad, vh - 6);
      const left = Math.max(r.left - pad, 6), right = Math.min(r.right + pad, vw - 6);
      Object.assign(hole.style, { top: `${top}px`, left: `${left}px`, width: `${Math.max(0, right - left)}px`, height: `${Math.max(0, bottom - top)}px` });
      // side: the page is shifted left (html.st-side), so the card sits in the free column on the right.
      if (STEPS[idx].side && document.documentElement.classList.contains("st-side")) {
        card.style.left = `${vw - card.offsetWidth - 20}px`; card.style.top = `${Math.min(Math.max(16, top), vh - card.offsetHeight - 16)}px`;
      } else if (vw > 640) placeCard({ top, bottom, left, right }, vw, vh);
    }
    raf = requestAnimationFrame(tick);
  }

  function placeCard(h, vw, vh) {
    const cw = card.offsetWidth, ch = card.offsetHeight, gap = 14;
    let top, left;
    if (vh - h.bottom >= ch + gap + 8) { top = h.bottom + gap; left = h.left; }
    else if (h.top >= ch + gap + 8) { top = h.top - ch - gap; left = h.left; }
    else if (vw - h.right >= cw + gap + 8) { left = h.right + gap; top = h.top; }
    else if (h.left >= cw + gap + 8) { left = h.left - cw - gap; top = h.top; }
    else { left = vw - cw - 20; top = vh - ch - 20; }
    left = Math.min(Math.max(16, left), vw - cw - 16);
    top = Math.min(Math.max(16, top), vh - ch - 16);
    card.style.left = `${left}px`;
    card.style.top = `${top}px`;
  }

  // ---------- live fill through the installed extension (sample portal only) ----------
  function logLine(text, cls) {
    const li = document.createElement("li");
    li.textContent = text;
    if (cls) li.className = cls;
    card.querySelector(".st-log").appendChild(li);
    return li;
  }
  function runExtensionFill() {
    const btn = card.querySelector(".st-fill-btn");
    card.querySelector(".st-log").innerHTML = "";
    const root = document.documentElement.dataset;
    if (!root.saarthiExt) { logLine("The SAARTHI Autofill extension is not installed in this browser. Install it from My profile, then reload this page.", "st-err"); return; }
    if (!root.saarthiExtFill) { logLine("This copy of the extension is older. Reload it on chrome://extensions, or click the SAARTHI icon in the toolbar and press Fill this page.", "st-err"); return; }
    btn.disabled = true;
    btn.textContent = "Filling…";
    const lines = {};
    let timer = 0;
    function onMsg(e) {
      if (e.source !== window || !e.data || e.data.source !== "saarthi-ext") return;
      const d = e.data;
      if (d.type === "progress") {
        if (d.stage === "read") lines.read = logLine("Reading the form: labels, field types and dropdown options only.");
        if (d.stage === "match") { if (lines.read) lines.read.className = "st-ok"; lines.match = logLine(`Found ${d.detail.fields} fields. SAARTHI is matching each label to the student's profile…`); }
        if (d.stage === "fill") { if (lines.match) lines.match.className = "st-ok"; logLine(`Matched ${d.detail.matched}. Filling them in yellow…`, "st-ok"); }
      }
      if (d.type === "filled") done(d);
    }
    function done(d) {
      clearTimeout(timer);
      window.removeEventListener("message", onMsg);
      btn.disabled = false;
      btn.textContent = "Fill this page again";
      if (!d.ok) { logLine("Could not fill: " + (d.error || "unknown error"), "st-err"); return; }
      const r = d.result;
      logLine(`Filled ${r.filled} fields${r.attached && r.attached.length ? ", attached " + r.attached.join(" and ") : ""}. ${r.skipped} skipped on purpose (captcha, OTP, password). ${r.left} left for the student.`, "st-ok");
      (r.notes || []).forEach((n) => logLine(n));
      setRun(STEPS[idx] && STEPS[idx].last ? "Done. Every yellow field came from the profile." : "Done. Press Next to see what was filled.", true);
    }
    timer = setTimeout(() => done({ ok: false, error: "no answer from the extension. Click the SAARTHI icon in the toolbar instead." }), 60000);
    window.addEventListener("message", onMsg);
    window.postMessage({ source: "saarthi-page", type: "fill" }, location.origin);
  }

  function end() {
    const step = STEPS[idx];
    if (step && step.leave) { try { step.leave(); } catch (e) {} }
    try { sessionStorage.removeItem(KEY); sessionStorage.removeItem(MODE_KEY); } catch (e) {}
    idx = -1; token++;
    clearTimeout(autoT); paused = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    document.documentElement.classList.remove("st-side");
    hole && hole.remove(); card && card.remove();
    hole = card = null;
    document.removeEventListener("keydown", onKey, true);
  }

  function start(m) {
    if (idx >= 0) end();
    mode = m === "full" || m === "peek" ? m : "core";
    try { sessionStorage.setItem(MODE_KEY, mode); } catch (e) {}
    STEPS = stepsFor(mode);
    window.SaarthiTour.steps = STEPS;
    if (here() !== HOME) { try { sessionStorage.setItem(KEY, "0"); } catch (e) {} location.href = HOME; return; }
    samplePromise = null;
    window.scrollTo({ top: 0 });
    go(0);
  }

  function resume() {
    let n = -1;
    try { n = parseInt(sessionStorage.getItem(KEY), 10); } catch (e) {}
    if (!(n >= 0 && n < STEPS.length)) return;
    if (!onPage(STEPS[n])) return;
    // Let the page's own scripts render first (sign-in state, lists).
    setTimeout(() => go(n), 700);
  }

  window.SaarthiTour = { start, end, steps: STEPS };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", resume);
  else resume();
})();
