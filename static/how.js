// How it works: tapping a diagram box explains that part in plain words.
(function () {
  const INFO = {
    student: ["Student", "Opens SAARTHI on a phone or laptop. Nothing to install. Checks work as a guest; signing in saves the profile so it is filled only once."],
    webapp: ["SAARTHI website", "Plain HTML, CSS and JavaScript served by the same server, so it loads quickly on slow connections. Shows the checklist, the photo fixer and the PDF page behind each rule. English and Hindi are written by hand; nine more Indian languages are machine translated, and AI answers follow the chosen language."],
    extension: ["Chrome extension", "On the official exam site the student clicks Fill this page. The extension reads the field labels, asks SAARTHI which saved detail fits each one, and fills them. It never clicks submit or pay, and skips CAPTCHA and OTP."],
    api: ["SAARTHI API on Cloud Run", "A Python FastAPI app running on Google Cloud Run in Mumbai. It loads the chosen exam's rules, measures photos with Pillow, asks Gemini to check, fixes photo size, and returns each finding with its page number. Requests are rate limited to keep costs and abuse in check."],
    gemini: ["Gemini on Vertex AI", "Gemini 3.8 Flash handles everyday work: checking photo and signature rules, answering eligibility questions and mapping form fields. Gemini 4 Hydrogen re-reads the full PDFs when a student asks for a deep check. Gemini 3.8 Live answers spoken questions."],
    firestore: ["Cloud Firestore", "Stores each exam's rules with page numbers and quotes, each exam's form fields, signed-in students' profiles, institute batches, and usage and cost counts. Only the server reads and writes it."],
    storage: ["Cloud Storage", "Keeps the official notification PDFs, used to show the cited page as proof. A student's photo, signature and marksheet are saved in a private folder only if they opt in."],
    auth: ["Firebase Authentication", "Google sign-in. The server verifies the sign-in token on every request, and the browser never touches the database directly."],
    pdf: ["Official notification", "The PDF published by the exam body, such as NTA, ICAI, UPSC or SSC. It is the only source of rules."],
    ingest: ["Gemini 3.1 Pro reads it", "Reads every page and pulls out each rule (age limit, photo size, fees, dates, category) and each form field, with the page number and the exact quote."],
    rules: ["Rules with page numbers", "Saved in Firestore and used for every check. A rule that could not be matched to a page is marked Partly verified, so the student knows to check the PDF."]
  };
  const title = document.getElementById("arch-detail-title");
  const body = document.getElementById("arch-detail-body");
  const nodes = document.querySelectorAll(".arch .node");
  function show(node) {
    const info = INFO[node.dataset.k];
    if (!info) return;
    nodes.forEach((n) => n.classList.toggle("is-on", n === node));
    title.textContent = info[0];
    body.innerHTML = "";
    const p = document.createElement("p");
    p.textContent = info[1];
    body.appendChild(p);
  }
  nodes.forEach((node) => {
    node.addEventListener("click", () => show(node));
    node.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); show(node); }
    });
  });
})();
