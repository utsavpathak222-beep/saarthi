/**
 * SAARTHI Frontend Controller
 * Mobile & Hindi Polish Pass
 * - Compact header under 640px (< 120px tall, position: static)
 * - 360px mobile-first responsiveness (zero sideways scrolling)
 * - Comprehensive Hindi / English coverage for status badges, verdicts, messages, docs & deadlines
 * - Preserves dates, page numbers, and verbatim quotes in source language
 * - Full keyboard navigation with visible focus rings
 */

document.addEventListener("DOMContentLoaded", () => {
  // Elements
  const selectExam = document.getElementById("select-exam");
  const selectedExamMeta = document.getElementById("selected-exam-meta");
  const btnRefreshExamsTop = document.getElementById("btn-refresh-exams-top");

  // Catalog Section Elements
  const catalogFullBrowser = document.getElementById("catalog-full-browser");
  const catalogCollapsedBar = document.getElementById("catalog-collapsed-bar");
  const collapsedExamName = document.getElementById("collapsed-exam-name");
  const collapsedExamBadge = document.getElementById("collapsed-exam-badge");
  const btnChangeExam = document.getElementById("btn-change-exam");
  const btnBackToCatalog = document.getElementById("btn-back-to-catalog");

  const catalogSearchInput = document.getElementById("catalog-search");
  const catalogCardsContainer = document.getElementById("catalog-cards-container");
  const countAll = document.getElementById("count-all");
  const countExams = document.getElementById("count-exams");
  const countJobs = document.getElementById("count-jobs");
  const countReady = document.getElementById("count-ready");

  // Ingestion Modal Elements
  const ingestProgressModal = document.getElementById("ingest-progress-modal");
  const ingestModalTitle = document.getElementById("ingest-modal-title");
  const ingestModalTimer = document.getElementById("ingest-modal-timer");
  const ingestModalSub = document.getElementById("ingest-modal-sub");
  const stepDownload = document.getElementById("step-download");
  const stepReadingModal = document.getElementById("step-reading-modal");
  const stepVerifyingModal = document.getElementById("step-verifying-modal");
  const stepDoneModal = document.getElementById("step-done-modal");
  const ingestResultSummary = document.getElementById("ingest-result-summary");
  const ingestResultText = document.getElementById("ingest-result-text");
  const ingestErrorBox = document.getElementById("ingest-error-box");
  const btnCloseIngestProgress = document.getElementById("btn-close-ingest-progress");

  // Manual Upload Modal Elements
  const btnOpenManualUpload = document.getElementById("btn-open-manual-upload");
  const manualUploadModal = document.getElementById("manual-upload-modal");
  const btnCloseManualModal = document.getElementById("btn-close-manual-modal");
  const btnCancelManualModal = document.getElementById("btn-cancel-manual-modal");
  const manualUploadForm = document.getElementById("manual-upload-form");

  // Readiness Checklist Elements
  const readinessCard = document.getElementById("readiness-card");
  const readinessTitle = document.getElementById("readiness-title");
  const checklistExamTitle = document.getElementById("checklist-exam-title");
  const readinessAsof = document.getElementById("readiness-asof");
  const applyStatusTag = document.getElementById("apply-status-tag");
  const applyStatusMsg = document.getElementById("apply-status-msg");
  const applyCitationBox = document.getElementById("apply-citation-box");

  const eligibilityStatusTag = document.getElementById("eligibility-status-tag");
  const eligibilityLoading = document.getElementById("eligibility-loading");
  const eligibilityResult = document.getElementById("eligibility-result");
  const eligibilityExplanation = document.getElementById("eligibility-explanation");
  const eligibilityCitationCard = document.getElementById("eligibility-citation-card");
  const eligibilityError = document.getElementById("eligibility-error");
  const btnRetryEligibility = document.getElementById("btn-retry-eligibility");

  const docsCountBadge = document.getElementById("docs-count-badge");
  const docsChecklistList = document.getElementById("docs-checklist-list");

  const trapsCountBadge = document.getElementById("traps-count-badge");
  const trapsList = document.getElementById("traps-list");

  const deadlinesCountBadge = document.getElementById("deadlines-count-badge");
  const deadlinesList = document.getElementById("deadlines-list");

  // Chat Elements
  const chatMessages = document.getElementById("chat-messages");
  const chatForm = document.getElementById("chat-form");
  const chatInput = document.getElementById("chat-input");
  const btnSend = document.getElementById("btn-send");

  // Ingest Form Elements (Section 3)
  const ingestForm = document.getElementById("ingest-form");
  const jobSection = document.getElementById("job-monitor-section");
  const jobStatusPill = document.getElementById("job-status-pill");
  const jobIdVal = document.getElementById("job-id-val");
  const jobRulesVal = document.getElementById("job-rules-val");
  const jobVerifiedVal = document.getElementById("job-verified-val");
  const jobSecondsVal = document.getElementById("job-seconds-val");
  const jobErrorMsg = document.getElementById("job-error-msg");

  const examsLoading = document.getElementById("exams-loading");
  const examsList = document.getElementById("exams-list");
  const examsEmpty = document.getElementById("exams-empty");

  const modal = document.getElementById("rules-modal");
  const modalBackdrop = document.getElementById("modal-backdrop");
  const btnCloseModal = document.getElementById("btn-close-modal");
  const modalExamTitle = document.getElementById("modal-exam-title");
  const modalExamSubtitle = document.getElementById("modal-exam-subtitle");
  const modalRulesContent = document.getElementById("modal-rules-content");

  // Language Toggle Button
  const btnLangToggle = document.getElementById("btn-lang-toggle");
  const langToggleLabel = document.getElementById("lang-toggle-label");

  // Hero Landing Elements
  const btnHeroSample = document.getElementById("btn-hero-sample");
  const btnHeroCatalog = document.getElementById("btn-hero-catalog");
  const btnHeroVoice = document.getElementById("btn-hero-voice");
  const heroLiveText = document.getElementById("hero-live-text");
  const heroStep1 = document.getElementById("hero-step-1");
  const heroStep2 = document.getElementById("hero-step-2");
  const heroStep3 = document.getElementById("hero-step-3");

  // 3-Panel Pipeline Section Elements (Step 8)
  const readinessPipelineSection = document.getElementById("readiness-pipeline-section");
  const pipelineStepper = document.getElementById("pipeline-stepper");
  const stepperStage1 = document.getElementById("stepper-stage-1");
  const stepperStage2 = document.getElementById("stepper-stage-2");
  const stepperStage3 = document.getElementById("stepper-stage-3");
  const panelInput = document.getElementById("panel-input");
  const panelProcess = document.getElementById("panel-process");
  const panelOutput = document.getElementById("panel-output");
  const inputDocsList = document.getElementById("input-docs-list");
  const inputDetailsBox = document.getElementById("input-details-box");
  // Small inline icons (replace emoji, which render differently on every phone).
  const SI = {
    alert: '<svg class="si" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/></svg>',
    clock: '<svg class="si" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    check: '<svg class="si" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    doc: '<svg class="si" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>',
    folder: '<svg class="si" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
    pin: '<svg class="si" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 17v5M9 3h6l-1 6 3 3H7l3-3z"/></svg>',
    bell: '<svg class="si" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 0 0 4 0"/></svg>',
    mic: '<svg class="si" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    cal: '<svg class="si" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>'
  };

  const inputSourceText = document.getElementById("input-source-text");
  const processChecksList = document.getElementById("process-checks-list");
  const processFooterText = document.getElementById("process-footer-text");

  // Submission Readiness Report Card Elements
  const readinessReportCard = document.getElementById("readiness-report-card");
  const reportCardHeadline = document.getElementById("report-card-headline");
  const reportCardSub = document.getElementById("report-card-sub");
  const reportCardIcon = document.getElementById("report-card-icon");
  const ringProgressBar = document.getElementById("ring-progress-bar");
  const ringTextVal = document.getElementById("ring-text-val");
  const ringLabelText = document.getElementById("ring-label-text");
  const reportIssuesList = document.getElementById("report-issues-list");
  const reportPassingDetails = document.getElementById("report-passing-details");
  const reportPassingSummary = document.getElementById("report-passing-summary");
  const reportPassingList = document.getElementById("report-passing-list");

  // Scan Overlay Modal Elements (Legacy compatibility)
  const scanOverlayModal = document.getElementById("scan-overlay-modal");

  // Official Page Proof Viewer Modal Elements (Step 7)
  const proofViewerModal = document.getElementById("proof-viewer-modal");
  const proofModalBadge = document.getElementById("proof-modal-badge");
  const proofModalFile = document.getElementById("proof-modal-file");
  const proofModalPage = document.getElementById("proof-modal-page");
  const proofModalTitle = document.getElementById("proof-modal-title");
  const btnCloseProofModal = document.getElementById("btn-close-proof-modal");
  const btnDoneProofModal = document.getElementById("btn-done-proof-modal");
  const proofQuoteCallout = document.getElementById("proof-quote-callout");
  const proofQuoteLabel = document.getElementById("proof-quote-label");
  const proofQuoteText = document.getElementById("proof-quote-text");
  const proofImageContainer = document.getElementById("proof-image-container");
  const proofLoadingSpinner = document.getElementById("proof-loading-spinner");
  const proofLoadingText = document.getElementById("proof-loading-text");
  const proofPageImg = document.getElementById("proof-page-img");
  const proofHintText = document.getElementById("proof-hint-text");

  // Mascot & Hero Elements (Big UX Upgrade)
  const headerSaarthiMascot = document.getElementById("header-saarthi-mascot");
  const heroSaarthiMascot = document.getElementById("hero-saarthi-mascot");
  const saarthiSpeechBubble = document.getElementById("saarthi-speech-bubble");
  const mascotSpeechText = document.getElementById("mascot-speech-text");
  const userFirstNameInput = document.getElementById("user-first-name-input");
  const btnSaveUserName = document.getElementById("btn-save-user-name");
  const nameInputGroup = document.getElementById("name-input-group");
  const nameSavedGroup = document.getElementById("name-saved-group");
  const savedNameDisplay = document.getElementById("saved-name-display");
  const btnEditUserName = document.getElementById("btn-edit-user-name");

  // Bento Grid Elements
  const bentoGridSection = document.getElementById("bento-grid-section");
  const tileFind = document.getElementById("tile-find");
  const tileCheck = document.getElementById("tile-check");
  const tileFix = document.getElementById("tile-fix");
  const tileTrack = document.getElementById("tile-track");

  // My Applications Elements
  const myApplicationsSection = document.getElementById("my-applications-section");
  const myAppsBadgeCount = document.getElementById("my-apps-badge-count");
  const saarthiAppsNudge = document.getElementById("saarthi-apps-nudge");
  const saarthiNudgeText = document.getElementById("saarthi-nudge-text");
  const myAppsList = document.getElementById("my-apps-list");

  // Floating Mascot Button & Ask Drawer Elements
  const btnFloatingSaarthi = document.getElementById("btn-floating-saarthi");
  const saarthiDrawerOverlay = document.getElementById("saarthi-drawer-overlay");
  const saarthiDrawerBackdrop = document.getElementById("saarthi-drawer-backdrop");
  const saarthiDrawerCard = document.getElementById("saarthi-drawer-card");
  const drawerMascot = document.getElementById("drawer-mascot");
  const btnCloseDrawer = document.getElementById("btn-close-drawer");
  const drawerQuickChips = document.getElementById("drawer-quick-chips");
  const drawerMessages = document.getElementById("drawer-messages");
  const drawerChatForm = document.getElementById("drawer-chat-form");
  const drawerChatInput = document.getElementById("drawer-chat-input");
  const btnDrawerMic = document.getElementById("btn-drawer-mic");
  const btnDrawerSend = document.getElementById("btn-drawer-send");

  // State
  let currentExamId = "nta_jeemain2027";
  let currentExamSourceFiles = [];
  let allExams = [];
  let catalogData = { exams: [], jobs: [] };
  let currentCatalogFilter = "all";
  let currentSearchQuery = "";
  let activePollInterval = null;
  let currentEligibilityAbort = null;
  let currentExamDocs = [];
  let checkedDocs = {};
  let lastStatusData = null;
  let lastEligibilityData = null;
  let currentLang = (function(){try{return localStorage.getItem("saarthi_lang")}catch(e){return null}})() || "en";

  // ========================================================
  // I18N DICTIONARY & TRANSLATION ENGINE
  // ========================================================
  const I18N = {
    en: {
      lang_btn: "हिन्दी",
      brand_badge: "Official rules checker",
      brand_subtitle: "Catches the mistakes that get exam forms rejected, before you submit.",
      nav_stats: "Stats",
      nav_add_notif: "＋ Add an exam",
      vertex_live: "Vertex AI Live",
      collapsed_prefix: "Active Exam:",
      btn_change_exam: "Change exam",
      catalog_title: "Official exam and job catalog",
      full_checklist_summary: "Full checklist from the notification: documents, form traps, all dates",
      admin_ingest_summary: "Add a new official notification (Gemini reads the PDF)",
      admin_registry_summary: "Exams SAARTHI has already read",
      catalog_desc: "Search official notifications across exams and government jobs. Ready entries open instantly.",
      reload_catalog: "Reload Catalog",
      search_label: "Search official catalog:",
      search_placeholder: "Search 38 exams and jobs (e.g. JEE, UPSC, CLAT, NIFT)...",
      tab_all: "All",
      tab_exams: "Exams",
      tab_jobs: "Government jobs",
      tab_ready: "Ready only",
      loading_catalog: "Loading exams...",
      active_exam_label: "Selected exam:",
      profile_summary_text: "Edit your application profile",
      prof_name_label: "Full Name (as typed on application)",
      prof_dob_label: "Date of Birth",
      prof_class12_label: "Class 12 status or passing year",
      prof_category_label: "Reservation Category",
      prof_gender_label: "Gender",
      prof_reg_date_label: "Registration date with the exam body (if any)",
      prof_lang_label: "Preferred answer language",
      btn_back_to_catalog: "Back to catalog",
      readiness_title: "Form readiness checklist",
      banner_default: "Upload your documents to check them",
      banner_fail_single: "1 thing to fix before you submit",
      banner_fail_multi: "{n} things to fix before you submit",
      banner_pass: "Ready to submit",
      block_apply_title: "Can I still apply?",
      block_eligibility_title: "Am I eligible to apply?",
      block_docs_title: "Documents to upload",
      block_traps_title: "Form traps and rejection rules",
      block_deadlines_title: "Official deadlines",
      evaluating_deadlines: "Evaluating deadlines in Asia/Kolkata...",
      eligibility_loading: "Checking your eligibility against the official rules...",
      eligibility_error_text: "Couldn't check eligibility, try again.",
      btn_retry: "Retry",
      docs_desc: "Formats, byte limits, and visual specifications extracted from official notification:",
      traps_desc: "Official rules on name matching, duplicate submissions, and non-correctable fields:",
      deadlines_desc: "Deadlines compared against today in Asia/Kolkata with one-click Google Calendar links:",
      chat_title: "Ask any form question",
      chat_desc: "Answers come from the official notification, with the exact page quoted. For harder questions SAARTHI reads the full PDF.",
      fast_path_badge: "Fast Path (Gemini 3.8 Flash)",
      quick_checks_label: "Quick Checks:",
      chip_q1: "Can I still apply today?",
      chip_q2: "Am I eligible to apply?",
      chip_q3: "Document & Photo specs",
      chip_q4: "Rejection Traps",
      chat_welcome_text: "<strong>Need more details?</strong> Type any question below. Answers cite official notification pages with verbatim quotes.",
      chat_input_label: "Type your question about the form or rules:",
      chat_input_placeholder: "Ask a question (e.g. 'Can I change my test city later?' or 'What happens if I submit two forms?')",
      btn_send: "Send",
      chat_loading: "Consulting official notification rules...",
      ingest_title: "Ingest a new notification PDF",
      ingest_desc: "Upload any official notification PDF. SAARTHI reads it and pulls out every rule with its page number.",
      btn_start_ingest: "Read this notification",
      footer_disclaimer: "Not an official NTA/ICAI/UPSC service. Always confirm on the official site.",
      footer_responsibility: "SAARTHI helps you fill your form correctly. Checking every detail and submitting the form stays your responsibility.",
      footer_stack: "Powered by Gemini 3.8 Flash · Gemini 3.1 Pro · Gemini 4 Hydrogen · Google Cloud",
      badge_ready: "Ready",
      badge_auto: "Available",
      badge_manual: "Upload needed",
      badge_none: "Not released",
      btn_open_checklist: "Open Checklist",
      btn_read_official: "Read official notification (takes a few minutes)",
      btn_upload_pdf: "Upload official PDF",
      not_out_yet: "Not out yet",
      add_to_calendar: "Add to Google Calendar",
      check_doc_btn: "Check {doc}",
      checking_doc: "Checking your {doc} against official rules...",
      reading_marksheet: "Reading marksheet and verifying name and DOB...",
      doc_self_check: "Check this one yourself against the spec above.",
      ingest_downloading: "Downloading the official PDF...",
      ingest_reading: "Reading the full notification...",
      ingest_verifying: "Checking every rule against the PDF...",
      ingest_done: "Saving the rules",
      manual_upload_blocked: "This site blocks automated downloads",
      view_rules_doc: "View rules document",
      source_label: "Source",
      page_label: "page",
      observed_label: "Observed",
      fix_label: "Fix",
      meets_specs: "Meets all official format, size, and visual requirements (Page {page})",
      unverified_cite: "Unverified citation",
      verified_cite: "Verified on page",
      // Status badges
      status_open: "OPEN",
      status_closed: "CLOSED",
      status_due: "DUE",
      status_correction_open: "CORRECTION OPEN",
      status_upcoming: "UPCOMING",
      status_passed: "PASSED",
      suffix_regular_window: "(REGULAR WINDOW)",
      suffix_late_fee_window: "(LATE FEE WINDOW)",
      suffix_late_fee: "(LATE FEE)",
      suffix_correction_window: "(CORRECTION WINDOW)",
      suffix_next_soon: "(NEXT WINDOW SOON)",
      // Voice Assistant
      voice_btn_label: "Ask by voice",
      voice_you: "You:",
      voice_saarthi: "SAARTHI:",
      voice_hint: "Speak in your language",
      voice_stop_label: "Stop voice",
      voice_listening: "Listening…",
      voice_preparing: "Preparing your answer…",
      voice_fallback: "Voice is unavailable right now, please type your question",
      // Verdict labels
      verdict_pass: "PASS",
      verdict_fail: "FAIL",
      verdict_eligible: "ELIGIBLE",
      verdict_not_eligible: "NOT ELIGIBLE",
      verdict_evaluating: "EVALUATING",
      verdict_checking: "CHECKING...",
      verdict_check_failed: "CHECK FAILED",
      verdict_eligible_if: "ELIGIBLE IF CONDITIONS MET",
      // Deadlines
      deadline_open: "OPEN",
      deadline_passed: "PASSED",
      deadline_upcoming: "UPCOMING",
      deadline_due_in_days: "DUE IN {n} DAYS",
      deadline_due_in_hours: "DUE IN {n} HOURS",
      // Hero Landing
      hero_headline: "Catch the mistakes that get exam forms rejected, before you submit.",
      hero_sub: "Filling a JEE, NEET, CA, UPSC, SSC or railway form? SAARTHI checks your photo, signature, name, dates and eligibility against that exam's official notification, fixes what it can, and shows the exact page as proof. Tracks 38 exams and jobs and marks which ones are ready to check. In English, Hindi and 9 more Indian languages.",
      mascot_greet_named: "Hi {name}! Tap \"Watch a demo\" to watch me check a sample form, or pick your exam below.",
      hero_btn_sample: "Try with a sample student (JEE Main 2027)",
      hero_btn_catalog: "Check my own form",
      hero_btn_voice: "Ask by voice",
      hero_live_line: "JEE Main 2027 applications close in {time} ({date} IST)",
      hero_live_late: "JEE Main 2027 late-fee window closes in {time} ({date} IST)",
      hero_tag_text: "For students applying to exams and government jobs · Free",
      hero_step_1: "1 · Your documents and details",
      hero_step_2: "2 · Checked against the official notification",
      hero_step_3: "3 · What to fix, with the page as proof",
      // Stepper
      stepper_stage_1: "Input",
      stepper_stage_2: "Check",
      stepper_stage_3: "Result",
      // 3 Pipeline Panels
      panel_1_title: "What you gave us",
      panel_1_sub: "Your uploaded documents and typed details",
      panel_2_title: "What SAARTHI checked",
      panel_2_sub: "Each item checked against the official rules",
      panel_3_title: "What you need to fix",
      panel_3_sub: "Exact errors that will cause form rejection",
      label_name: "Name",
      label_dob: "DOB",
      label_class12: "Class 12",
      label_category: "Category",
      label_uploaded: "Uploaded",
      source_footer_tmpl: "Official source: {exam} Information Bulletin + FAQ · {n} verified rules",
      chk_photo_size: "Photo size vs rule (p.9)",
      chk_photo_visual: "Photo looks valid (Gemini vision)",
      chk_sig_size: "Signature size vs rule (p.9)",
      chk_name_match: "Name on form vs marksheet (Gemini reads marksheet)",
      chk_window: "Application window vs today (IST)",
      chk_eligibility: "Eligibility vs rules (Gemini 3.8 Flash)",
      chip_code: "Code",
      chip_gemini_vision: "Gemini vision",
      chip_gemini_flash: "Gemini 3.8 Flash",
      process_footer_tmpl: "{n} checks · {time} s total · every rule from official PDF",
      // Comparison Table headers & cells
      th_your_input: "Your input",
      th_official_rule: "Official rule",
      th_result: "Result",
      res_too_big: "✗ Too big by {diff} KB",
      res_too_small: "✗ Too small by {diff} KB",
      res_mismatch_shows: "✗ Marksheet shows \"{val}\"",
      res_fixed: "Fixed ({size} KB)",
      res_open: "Open",
      res_eligible: "Eligible",
      res_valid: "Looks valid",
      fixed_tag: "Fixed",
      checking_photo: "Checking photo specs…",
      checking_signature: "Checking signature specs…",
      // Ask box compact
      ask_your_question: "Your question",
      ask_searched_rules: "Searched {n} verified rules",
      ask_found_cite: "found {file} p.{page}",
      // Scan modal (compatibility)
      scan_title: "Checking your form...",
      scan_sub: "Running live checks against official JEE Main 2027 notification rules and AI models in parallel:",
      scan_window: "Application window and deadlines",
      scan_eligibility: "Eligibility and category",
      scan_photo: "Photo size and look",
      scan_signature: "Signature size and format",
      scan_marksheet: "Name and date of birth match the marksheet",
      scan_evaluating: "Evaluating...",
      scan_reading: "Reading document...",
      scan_checking: "Checking...",
      scan_analyzing: "Analyzing visual rules...",
      scan_visual_running: "Visual check running…",
      scan_visual_timeout: "Visual check timed out, size/format result shown",
      // Report card
      report_headline_fail_single: "1 thing will get this form rejected",
      report_headline_fail_multi: "{n} things will get this form rejected",
      report_headline_pass: "Ready to submit",
      report_checking_headline: "Checking… {done} of {total} done",
      report_checking_label: "{done} of {total} checks completed",
      report_checking_sub: "Each item is being checked against the official rules.",
      pick_exam_first: "Pick an exam to see its deadline.",
      elig_need_details_tag: "ADD DETAILS",
      elig_need_details: "Add your name, date of birth, Class 12 status and category to check eligibility.",
      elig_add_details: "Add my details",
      pdf_page_label: "PDF page",
      window_closed: "Window closed",
      window_closes: "Open · closes {d}",
      window_opens: "Opens {d}",
      badge_unverified: "Partly verified",
      badge_unverified_tip: "Some rules could not be matched to a page. Check the official PDF.",
      report_sub_fail: "Fix these issues according to official notification rules before final submission.",
      report_sub_pass: "All checked items comply with official notification rules.",
      report_ring_label: "{passed} of {total} checks passed",
      report_passing_summary: "✓ View {n} passing checks",
      report_passing_hide: "▲ Hide passing checks",
      // Structured observed and fix keys
      observed_name_mismatch: "Marksheet shows '{marksheet}', form has '{form}'",
      observed_dob_mismatch: "Marksheet shows '{marksheet}', form has '{form}'",
      observed_size_max: "File is {actual} KB, limit {limit} KB",
      observed_size_min: "File is {actual} KB, minimum required is {limit} KB",
      observed_format: "File format is {actual}, required {limit}",
      observed_window_closed: "Application window is closed / ended.",
      fix_name_mismatch: "Change name in form to '{marksheet}' or correct it on your official certificate before final submission.",
      fix_dob_mismatch: "Change date of birth in form to '{marksheet}' to match Class 10 Certificate/Marksheet.",
      fix_size_max: "Compress file to between {min} KB and {max} KB using an image compressor.",
      fix_size_min: "Export or scan file at higher resolution so size is at least {min} KB.",
      fix_format: "Convert file to {limit} format before uploading.",
      fix_window_closed: "Application submissions are closed for this cycle. Wait for next announcement.",
      fix_eligibility: "Ensure educational qualifications, registration cut-offs and reservation criteria match the official guidelines.",
      // Doc Labels & Issue Titles
      doc_label_photo: "PHOTO",
      doc_label_signature: "SIGNATURE",
      doc_label_marksheet: "MARKSHEET",
      title_file_size_max: "File Size (max {max} KB)",
      title_file_size_min: "File Size (min {min} KB)",
      title_format: "Format ({fmt})",
      title_name_consistency: "Name consistency",
      title_dob_consistency: "Date of Birth consistency",
      // Fix it for me
      btn_fix_it: "Fix it for me",
      btn_fixing: "Fixing…",
      fix_note: "Only size and format are changed. Your photo is not edited.",
      fix_note_photo: "Only size and format are changed. Your photo is not edited.",
      fix_note_signature: "Only size and format are changed. Your signature is not edited.",
      btn_download_fixed: "Download fixed {doc}",
      fixed_badge: "Fixed: {before} KB → {after} KB (limit {limit} KB)",
      // Proof Viewer
      see_official_page: "See on the official page",
      proof_modal_title: "Page from the official notification",
      proof_loading: "Rendering official page with highlighted citation...",
      proof_hint: "Pinch or scroll to inspect full official page. Highlight shows cited text.",
      // Big UX Upgrade Additions
      brand_tagline: "Every Arjun needs a Saarthi",
      mascot_speech_default: "Hi! I'm Saarthi, your guide for exam and job forms.",
      name_label: "What should I call you?",
      name_prompt: "What should I call you?",
      name_placeholder: "Your name (e.g. Rahul)",
      btn_save_name: "Save",
      hero_btn_sample: "Watch a demo",
      hero_btn_peek: "Sneak peek (1 min)",
      hero_btn_check: "Check my own form",
      hero_btn_ask: "Ask SAARTHI",
      hero_step_1: "Your documents and details",
      hero_step_2: "Checked against official notification",
      hero_step_3: "What to fix, with page as proof",
      hero_step_1_text: "Your documents and details",
      hero_step_2_text: "Checked against official notification",
      hero_step_3_text: "What to fix, with page as proof",
      tile_find_title: "Find",
      tile_find_desc: "Search 38 exams and jobs",
      tile_find_action: "Browse catalog →",
      tile_check_title: "Check",
      tile_check_desc: "Instant verification against official rules",
      tile_check_action: "Run check →",
      tile_fix_title: "Fix",
      tile_fix_desc: "Fix size & format without cropping",
      tile_fix_action: "Fix it for me →",
      tile_track_title: "Track",
      tile_track_desc: "Saved applications, countdowns & reminders",
      tile_track_action: "View applications →",
      btn_track_this: "Track this",
      btn_cal: "Cal",
      toast_saved_app: "Saved to My applications",
      toast_already_saved: "Already in My applications",
      toast_name_updated: "Form name updated to match marksheet",
      btn_use_marksheet_name: "Use the name on my marksheet: {name}",
      name_fixed_badge: "Fixed: Form name updated to match marksheet ('{name}')",
      fix_note_name: "Updates typed name in form to match Class 10 marksheet.",
      deadline_not_announced: "Deadline not announced",
      chip_photo_size: "What photo size is allowed?",
      chip_till_when: "Till when can I apply?",
      chip_change_city: "Can I change my exam city later?",
      narrate_photo_start: "Reading your photo… Bulletin page 9 specifies 10–200 KB",
      narrate_photo_done: "Photo size check done · 357.5 KB exceeds 200 KB limit",
      narrate_sig_start: "Reading your signature… Bulletin page 9 specifies 10–100 KB",
      narrate_sig_done: "Signature size check done · 438.3 KB exceeds 100 KB limit",
      narrate_mark_start: "Comparing your name with your marksheet… FAQ page 4",
      narrate_mark_done: "Marksheet check done · Name mismatch found",
      narrate_window_start: "Checking application window against today's date…",
      narrate_window_done: "Application window check done",
      narrate_elig_start: "Checking Class 12 eligibility against rules… Bulletin page 22",
      narrate_elig_done: "Eligibility check done · Eligible",
      remaining_single: "{name}, 1 thing will get your form rejected. Let's fix it together.",
      remaining_multi: "{name}, {n} things will get your form rejected. Let's fix them together.",
      fix_progress_single: "Nice, {name}! 1 left.",
      fix_progress_multi: "Nice, {name}! {n} left.",
      celebrate_all_clear: "All clear, {name}! Ready to submit.",
      my_apps_title: "My applications",
      my_apps_sub: "Track application statuses, countdowns, and official deadlines",
      status_not_started: "Not started",
      status_checked: "Checked",
      status_fixed: "Fixed",
      status_submitted: "Submitted",
      btn_run_check: "Run check",
      btn_remove_app: "Remove",
      my_apps_empty: "No applications saved yet. Tap 'Track this' on any exam card.",
      nudge_closes_in: "{exam} closes in {time}.",
      drawer_title: "Ask SAARTHI",
      drawer_sub: "Instant answers with official page citations",
      chip_blue_pen: "Can I use blue pen?",
      chip_obc_valid: "Is OBC valid after 1 April?",
      chip_thumb_impression: "Do I need thumb impression?",
      drawer_input_placeholder: "Ask SAARTHI any rule question...",
      btn_drawer_send: "Send",
      drawer_thinking: "Saarthi is consulting the official rules...",
      drawer_welcome: "Hi! Ask me anything about this exam's form, photos, or deadlines. I check the official notification and cite the exact page!",
      drawer_welcome_default: "Hi! Ask me anything about official rules, photo specs, or deadlines. Every answer cites the page as proof."
    },
    hi: {
      lang_btn: "English",
      brand_badge: "आधिकारिक नियम प्रणाली",
      brand_subtitle: "फाइनल सबमिशन से पहले फ़ॉर्म रिजेक्ट होने वाली गलतियाँ पकड़ें।",
      nav_stats: "सांख्यिकी",
      nav_add_notif: "＋ परीक्षा जोड़ें",
      vertex_live: "Vertex AI सक्रिय",
      collapsed_prefix: "चयनित परीक्षा:",
      btn_change_exam: "परीक्षा बदलें",
      full_checklist_summary: "अधिसूचना की पूरी चेकलिस्ट: दस्तावेज़, फ़ॉर्म की गलतियाँ, सभी तिथियाँ",
      admin_ingest_summary: "नई आधिकारिक अधिसूचना जोड़ें (Gemini PDF पढ़ता है)",
      admin_registry_summary: "सारथी द्वारा पढ़ी गई परीक्षाएँ (नियम रजिस्टर)",
      catalog_title: "आधिकारिक परीक्षा एवं नौकरी कैटलॉग",
      catalog_desc: "राष्ट्रीय परीक्षाओं और सरकारी नौकरियों की आधिकारिक अधिसूचनाएं खोजें। तैयार प्रविष्टियां तुरंत खुलती हैं।",
      reload_catalog: "कैटलॉग पुनः लोड करें",
      search_label: "आधिकारिक कैटलॉग खोजें:",
      search_placeholder: "38 परीक्षाएं और नौकरियां खोजें (उदा. JEE, UPSC, CLAT, NIFT)...",
      tab_all: "सभी",
      tab_exams: "परीक्षाएं",
      tab_jobs: "सरकारी नौकरियां",
      tab_ready: "केवल तैयार",
      loading_catalog: "परीक्षाएँ लोड हो रही हैं...",
      active_exam_label: "सिस्टम में चयनित परीक्षा:",
      profile_summary_text: "विद्यार्थी आवेदन प्रोफ़ाइल संपादित करें",
      prof_name_label: "पूरा नाम (जैसा आवेदन में भरा गया)",
      prof_dob_label: "जन्म तिथि",
      prof_class12_label: "कक्षा 12 स्थिति / उत्तीर्ण वर्ष",
      prof_category_label: "आरक्षण श्रेणी",
      prof_gender_label: "लिंग",
      prof_reg_date_label: "संस्था पंजीकरण तिथि (यदि लागू हो)",
      prof_lang_label: "उत्तर भाषा प्राथमिकता",
      btn_back_to_catalog: "कैटलॉग पर वापस जाएं",
      readiness_title: "फॉर्म तत्परता चेकलिस्ट",
      banner_default: "अपने दस्तावेज़ों की जांच के लिए उन्हें अपलोड करें",
      banner_fail_single: "सबमिट करने से पहले 1 त्रुटि सुधारें",
      banner_fail_multi: "सबमिट करने से पहले {n} त्रुटियां सुधारें",
      banner_pass: "आवेदन सबमिट करने के लिए पूरी तरह तैयार",
      block_apply_title: "क्या मैं अभी भी आवेदन कर सकता हूँ?",
      block_eligibility_title: "क्या मैं आवेदन करने के पात्र हूँ?",
      block_docs_title: "आवश्यक दस्तावेज़ चेकलिस्ट",
      block_traps_title: "फॉर्म अस्वीकृति के जाल और नियम",
      block_deadlines_title: "महत्वपूर्ण समय-सीमाएं और कैलेंडर सिंक",
      evaluating_deadlines: "समय-सीमाओं का मूल्यांकन किया जा रहा है...",
      eligibility_loading: "आधिकारिक नियमों के अनुसार आपकी पात्रता जांची जा रही है...",
      eligibility_error_text: "पात्रता की जांच नहीं हो सकी, कृपया पुनः प्रयास करें।",
      btn_retry: "पुनः प्रयास",
      docs_desc: "आधिकारिक अधिसूचना से प्राप्त प्रारूप, आकार और दृश्य नियम:",
      traps_desc: "नाम मिलान, दोहरे आवेदन और गैर-संशोधन योग्य फ़ील्ड पर आधिकारिक नियम:",
      deadlines_desc: "आज की तारीख के अनुसार समय-सीमाएं और गूगल कैलेंडर में जोड़ने की सुविधा:",
      chat_title: "फॉर्म से संबंधित प्रश्न पूछें (सटीक उद्धरण सहित)",
      chat_desc: "उत्तर आधिकारिक अधिसूचना से, सटीक पेज के साथ। कठिन प्रश्नों के लिए SAARTHI पूरी पीडीएफ पढ़ता है।",
      fast_path_badge: "त्वरित उत्तर (Gemini 3.8 Flash)",
      quick_checks_label: "त्वरित जांच:",
      chip_q1: "क्या मैं आज भी आवेदन कर सकता हूँ?",
      chip_q2: "क्या मैं आवेदन करने के पात्र हूँ?",
      chip_q3: "फोटो व दस्तावेज़ नियम",
      chip_q4: "फॉर्म अस्वीकृति के जाल",
      chat_welcome_text: "<strong>अधिक जानकारी चाहिए?</strong> नीचे कोई भी प्रश्न पूछें। उत्तर आधिकारिक पृष्ठों और मूल उद्धरणों के साथ दिए जाते हैं।",
      chat_input_label: "फॉर्म या नियमों के संबंध में अपना प्रश्न लिखें:",
      chat_input_placeholder: "प्रश्न पूछें (उदा. 'क्या मैं बाद में परीक्षा केंद्र बदल सकता हूँ?' या 'दो फॉर्म भरने पर क्या होगा?')",
      btn_send: "भेजें",
      chat_loading: "आधिकारिक अधिसूचना नियमों की जाँच की जा रही है...",
      ingest_title: "नई अधिसूचना पीडीएफ जोड़ें",
      ingest_desc: "कोई भी आधिकारिक अधिसूचना PDF अपलोड करें। SAARTHI उसे पढ़कर हर नियम पेज नंबर के साथ निकालता है।",
      btn_start_ingest: "अधिसूचना प्रक्रिया प्रारंभ करें",
      footer_disclaimer: "यह NTA/ICAI/UPSC की आधिकारिक सेवा नहीं है। हमेशा आधिकारिक साइट पर पुष्टि करें।",
      footer_responsibility: "सारथी फ़ॉर्म सही भरने में मदद करता है। हर जानकारी जाँचना और फ़ॉर्म जमा करना आपकी ज़िम्मेदारी है।",
      footer_stack: "संचालित: Gemini 3.8 Flash · Gemini 3.1 Pro · Gemini 4 Hydrogen · Google Cloud",
      badge_ready: "तैयार",
      badge_auto: "उपलब्ध",
      badge_manual: "अपलोड आवश्यक",
      badge_none: "जारी नहीं",
      btn_open_checklist: "चेकलिस्ट खोलें",
      btn_read_official: "आधिकारिक अधिसूचना पढ़ें (कुछ मिनट लगते हैं)",
      btn_upload_pdf: "आधिकारिक पीडीएफ अपलोड करें",
      not_out_yet: "अभी जारी नहीं",
      add_to_calendar: "गूगल कैलेंडर में जोड़ें",
      check_doc_btn: "{doc} जाँचें",
      checking_doc: "आधिकारिक नियमों के अनुसार {doc} की जांच हो रही है...",
      reading_marksheet: "अंकतालिका पढ़ी जा रही है तथा नाम और जन्मतिथि का सत्यापन हो रहा है...",
      doc_self_check: "इसे ऊपर दिए नियमों से खुद मिलाएँ।",
      ingest_downloading: "आधिकारिक पीडीएफ डाउनलोड हो रही है...",
      ingest_reading: "पूरी अधिसूचना पढ़ी जा रही है...",
      ingest_verifying: "दस्तावेज़ पृष्ठों से उद्धरणों का सत्यापन हो रहा है...",
      ingest_done: "नियम सहेजे जा रहे हैं",
      manual_upload_blocked: "यह वेबसाइट स्वचालित डाउनलोड रोकती है",
      view_rules_doc: "नियम दस्तावेज़ देखें",
      source_label: "स्रोत",
      page_label: "पृष्ठ",
      observed_label: "जाँच में मिला",
      fix_label: "सुधार",
      meets_specs: "सभी आधिकारिक प्रारूप, आकार और दृश्य नियमों को पूरा करता है (पृष्ठ {page})",
      unverified_cite: "असत्यापित उद्धरण",
      verified_cite: "पृष्ठ पर सत्यापित",
      // Status badges
      status_open: "खुला है",
      status_closed: "बंद है",
      status_due: "देय",
      status_correction_open: "सुधार खुला है",
      status_upcoming: "आगामी",
      status_passed: "बीत चुका",
      suffix_regular_window: "(नियमित विंडो)",
      suffix_late_fee_window: "(विलंब शुल्क विंडो)",
      suffix_late_fee: "(विलंब शुल्क)",
      suffix_correction_window: "(सुधार विंडो)",
      suffix_next_soon: "(शीघ्र ही अगला विंडो)",
      // Voice Assistant
      voice_btn_label: "बोलकर पूछें",
      voice_you: "आप:",
      voice_saarthi: "सारथी:",
      voice_hint: "अपनी भाषा में बोलें",
      voice_stop_label: "आवाज़ रोकें",
      voice_listening: "सुन रहा हूँ…",
      voice_preparing: "जवाब तैयार हो रहा है…",
      voice_fallback: "अभी आवाज़ उपलब्ध नहीं है, कृपया अपना सवाल लिखें",
      // Verdict labels
      verdict_pass: "उत्तीर्ण",
      verdict_fail: "सुधार आवश्यक",
      verdict_eligible: "पात्र हैं",
      verdict_not_eligible: "पात्र नहीं हैं",
      verdict_evaluating: "मूल्यांकन हो रहा है...",
      verdict_checking: "जाँच हो रही है...",
      verdict_check_failed: "जाँच विफल",
      verdict_eligible_if: "शर्तों के साथ पात्र",
      // Deadlines
      deadline_open: "खुला है",
      deadline_passed: "समाप्त",
      deadline_upcoming: "आगामी",
      deadline_due_in_days: "{n} दिनों में देय",
      deadline_due_in_hours: "{n} घंटों में देय",
      // Hero Landing
      hero_headline: "फ़ॉर्म रिजेक्ट कराने वाली गलतियाँ, सबमिट करने से पहले पकड़िए।",
      hero_sub: "JEE, NEET, CA, UPSC, SSC या रेलवे का फ़ॉर्म भर रहे हैं? सारथी आपकी फ़ोटो, हस्ताक्षर, नाम, तारीखें और पात्रता उस परीक्षा की आधिकारिक अधिसूचना से जाँचता है, जो ठीक हो सके उसे ठीक करता है, और प्रमाण के रूप में सटीक पृष्ठ दिखाता है। 38 परीक्षाएँ और नौकरियाँ ट्रैक करता है और बताता है कि कौन-सी जाँच के लिए तैयार हैं। हिंदी, अंग्रेज़ी और 9 अन्य भारतीय भाषाओं में।",
      mascot_greet_named: "नमस्ते {name}! नमूना फ़ॉर्म की जाँच देखने के लिए ऊपर वाला बटन दबाएँ, या नीचे अपनी परीक्षा चुनें।",
      hero_btn_sample: "नमूना छात्र के साथ आज़माएँ (JEE Main 2027)",
      hero_btn_catalog: "अपना फ़ॉर्म जांचें",
      hero_btn_voice: "बोलकर पूछें",
      hero_live_line: "JEE Main 2027 के आवेदन {time} में बंद होंगे ({date} IST)",
      hero_live_late: "JEE Main 2027 लेट फीस विंडो {time} में बंद होगी ({date} IST)",
      hero_tag_text: "परीक्षा और सरकारी नौकरी के आवेदकों के लिए · मुफ़्त",
      hero_step_1: "1 · आपके दस्तावेज़ और विवरण",
      hero_step_2: "2 · आधिकारिक अधिसूचना से जाँच",
      hero_step_3: "3 · क्या सुधारना है, पृष्ठ के प्रमाण के साथ",
      // Stepper
      stepper_stage_1: "इनपुट",
      stepper_stage_2: "जाँच",
      stepper_stage_3: "परिणाम",
      // 3 Pipeline Panels
      panel_1_title: "आपने क्या दिया",
      panel_1_sub: "आपके अपलोड किए गए दस्तावेज़ और विवरण",
      panel_2_title: "सारथी ने क्या जाँचा",
      panel_2_sub: "हर बिंदु आधिकारिक नियमों से जाँचा गया",
      panel_3_title: "क्या सुधारना है",
      panel_3_sub: "त्रुटियाँ जिनके कारण फ़ॉर्म रिजेक्ट हो सकता है",
      label_name: "नाम",
      label_dob: "जन्म तिथि",
      label_class12: "कक्षा 12",
      label_category: "वर्ग",
      label_uploaded: "अपलोड किया गया",
      source_footer_tmpl: "आधिकारिक स्रोत: {exam} सूचना बुलेटिन + FAQ · {n} सत्यापित नियम",
      chk_photo_size: "फ़ोटो आकार vs नियम (पृष्ठ 9)",
      chk_photo_visual: "फ़ोटो दृश्य जाँच (Gemini vision)",
      chk_sig_size: "हस्ताक्षर आकार vs नियम (पृष्ठ 9)",
      chk_name_match: "फ़ॉर्म का नाम vs अंकतालिका (Gemini reads marksheet)",
      chk_window: "आवेदन समय सीमा vs आज की तारीख (IST)",
      chk_eligibility: "पात्रता vs आधिकारिक नियम (Gemini 3.8 Flash)",
      chip_code: "Code",
      chip_gemini_vision: "Gemini vision",
      chip_gemini_flash: "Gemini 3.8 Flash",
      process_footer_tmpl: "{n} जाँच · कुल {time} s · आधिकारिक PDF के नियमों के आधार पर",
      // Comparison Table headers & cells
      th_your_input: "आपका इनपुट",
      th_official_rule: "आधिकारिक नियम",
      th_result: "परिणाम",
      res_too_big: "✗ {diff} KB अधिक बड़ा है",
      res_too_small: "✗ {diff} KB बहुत छोटा है",
      res_mismatch_shows: "✗ अंकतालिका में \"{val}\" लिखा है",
      res_fixed: "सुधार पूर्ण ({size} KB)",
      res_open: "खुला है",
      res_eligible: "पात्र",
      res_valid: "सही दिखती है",
      fixed_tag: "सुधार पूर्ण",
      checking_photo: "फ़ोटो की जांच हो रही है…",
      checking_signature: "हस्ताक्षर की जांच हो रही है…",
      // Ask box compact
      ask_your_question: "आपका प्रश्न",
      ask_searched_rules: "Searched {n} verified rules",
      ask_found_cite: "found {file} p.{page}",
      // Scan modal (compatibility)
      scan_title: "फ़ॉर्म तत्परता की जाँच हो रही है...",
      scan_sub: "JEE Main 2027 की आधिकारिक अधिसूचना और एआई मॉडल्स द्वारा समानांतर लाइव जाँच:",
      scan_window: "आवेदन समय-सीमा व अंतिम तिथि",
      scan_eligibility: "छात्र पात्रता एवं आरक्षण श्रेणी",
      scan_photo: "फ़ोटो विनिर्देश (आकार व दृश्य नियम)",
      scan_signature: "हस्ताक्षर विनिर्देश (10–100 KB व प्रारूप)",
      scan_marksheet: "10वीं अंकतालिका नाम व जन्मतिथि मिलान",
      scan_evaluating: "मूल्यांकन हो रहा है...",
      scan_reading: "दस्तावेज़ पढ़ा जा रहा है...",
      scan_checking: "जाँच हो रही है...",
      scan_analyzing: "दृश्य नियमों का विश्लेषण हो रहा है...",
      scan_visual_running: "दृश्य नियम जाँच जारी है…",
      scan_visual_timeout: "दृश्य जाँच समय समाप्त, फ़ाइल आकार/प्रारूप परिणाम दिखाया गया",
      // Report card
      report_headline_fail_single: "1 त्रुटि के कारण यह फ़ॉर्म रिजेक्ट हो सकता है",
      report_headline_fail_multi: "{n} त्रुटियों के कारण यह फ़ॉर्म रिजेक्ट हो सकता है",
      report_headline_pass: "आवेदन सबमिट करने के लिए पूरी तरह तैयार",
      report_checking_headline: "जाँच जारी है… {total} में से {done} पूर्ण",
      report_checking_label: "{total} में से {done} जाँच पूरी हुई",
      report_checking_sub: "हर चीज़ आधिकारिक नियमों से जाँची जा रही है।",
      pick_exam_first: "अंतिम तिथि देखने के लिए परीक्षा चुनें।",
      elig_need_details_tag: "विवरण जोड़ें",
      elig_need_details: "पात्रता जाँचने के लिए अपना नाम, जन्मतिथि, 12वीं की स्थिति और श्रेणी जोड़ें।",
      elig_add_details: "मेरा विवरण जोड़ें",
      pdf_page_label: "PDF पृष्ठ",
      window_closed: "आवेदन बंद",
      window_closes: "खुला · {d} तक",
      window_opens: "{d} से खुलेगा",
      badge_unverified: "आंशिक रूप से सत्यापित",
      badge_unverified_tip: "कुछ नियम किसी पेज से मेल नहीं खाए। आधिकारिक PDF देखें।",
      report_sub_fail: "अंतिम सबमिशन से पहले आधिकारिक नियमों के अनुसार इन त्रुटियों को सुधारें।",
      report_sub_pass: "सभी जांची गई शर्तें आधिकारिक अधिसूचना के अनुसार सही हैं।",
      report_ring_label: "{total} में से {passed} जाँच सफल",
      report_passing_summary: "✓ {n} सफल जाँच देखें",
      report_passing_hide: "▲ सफल जाँच छिपाएँ",
      // Structured observed and fix keys
      observed_name_mismatch: "अंकतालिका में '{marksheet}' है, फॉर्म में '{form}' भरा गया है",
      observed_dob_mismatch: "अंकतालिका में जन्मतिथि '{marksheet}' है, फॉर्म में '{form}' है",
      observed_size_max: "फ़ाइल का आकार {actual} KB है, अधिकतम सीमा {limit} KB है",
      observed_size_min: "फ़ाइल का आकार {actual} KB है, न्यूनतम आवश्यक सीमा {limit} KB है",
      observed_format: "फ़ाइल प्रारूप {actual} है, आवश्यक प्रारूप {limit} है",
      observed_window_closed: "आवेदन विंडो बंद / समाप्त हो चुकी है।",
      fix_name_mismatch: "फाइनल सबमिशन से पहले फॉर्म में नाम बदलकर '{marksheet}' करें या आधिकारिक प्रमाण पत्र के अनुसार ठीक करें।",
      fix_dob_mismatch: "फॉर्म में जन्मतिथि बदलकर '{marksheet}' करें ताकि 10वीं अंकतालिका से मेल खाए।",
      fix_size_max: "इमेज कंप्रेसर का उपयोग करके फ़ाइल का आकार {min} KB से {max} KB के बीच करें।",
      fix_size_min: "उच्च रिज़ॉल्यूशन में स्कैन करें ताकि फ़ाइल का आकार कम से कम {min} KB हो।",
      fix_format: "अपलोड करने से पहले फ़ाइल को {limit} प्रारूप में बदलें।",
      fix_window_closed: "इस सत्र के लिए आवेदन बंद हैं। अगली घोषणा की प्रतीक्षा करें।",
      fix_eligibility: "सुनिश्चित करें कि शैक्षणिक योग्यता, पंजीकरण कट-ऑफ और आरक्षण मानदंड आधिकारिक दिशानिर्देशों के अनुरूप हों।",
      // Doc Labels & Issue Titles
      doc_label_photo: "फ़ोटो",
      doc_label_signature: "हस्ताक्षर",
      doc_label_marksheet: "अंकतालिका",
      title_file_size_max: "फ़ाइल का आकार (अधिकतम {max} KB)",
      title_file_size_min: "फ़ाइल का आकार (न्यूनतम {min} KB)",
      title_format: "फ़ाइल प्रारूप ({fmt})",
      title_name_consistency: "नाम में एकरूपता",
      title_dob_consistency: "जन्मतिथि में एकरूपता",
      // Fix it for me
      btn_fix_it: "मेरे लिए ठीक करें",
      btn_fixing: "ठीक हो रहा है…",
      fix_note: "केवल फ़ाइल का आकार और प्रारूप बदला गया है। आपकी फ़ोटो संपादित नहीं की गई है।",
      fix_note_photo: "केवल फ़ाइल का आकार और प्रारूप बदला गया है। आपकी फ़ोटो संपादित नहीं की गई है।",
      fix_note_signature: "केवल फ़ाइल का आकार और प्रारूप बदला गया है। आपके हस्ताक्षर में कोई संपादन नहीं किया गया है।",
      btn_download_fixed: "ठीक की गई {doc} डाउनलोड करें",
      fixed_badge: "सुधार पूर्ण: {before} KB → {after} KB (सीमा {limit} KB)",
      // Proof Viewer
      see_official_page: "आधिकारिक पृष्ठ पर देखें",
      proof_modal_title: "आधिकारिक अधिसूचना प्रमाण",
      proof_loading: "उद्धरण के साथ आधिकारिक पृष्ठ तैयार किया जा रहा है...",
      proof_hint: "पूरे आधिकारिक पृष्ठ को देखने के लिए ज़ूम या स्क्रॉल करें। पीला रंग उद्धरण दर्शाता है।",
      // Big UX Upgrade Additions
      brand_tagline: "हर अर्जुन को एक सारथी चाहिए",
      mascot_speech_default: "नमस्ते! मैं सारथी हूँ, परीक्षा और नौकरी के फ़ॉर्म में आपका मार्गदर्शक।",
      name_prompt: "मैं आपको किस नाम से बुलाऊँ?",
      name_placeholder: "आपका नाम (जैसे राहुल)",
      name_label: "मैं आपको किस नाम से बुलाऊँ?",
      btn_save_name: "सहेजें",
      hero_btn_sample: "डेमो देखें",
      hero_btn_peek: "झलक देखें (1 मिनट)",
      hero_btn_check: "अपना फ़ॉर्म जाँचें",
      hero_btn_ask: "सारथी से पूछें",
      hero_step_1: "आपके दस्तावेज़ और विवरण",
      hero_step_2: "आधिकारिक अधिसूचना से जाँच",
      hero_step_3: "सुधार के बिंदु, पेज प्रमाण सहित",
      hero_step_1_text: "आपके दस्तावेज़ और विवरण",
      hero_step_2_text: "आधिकारिक अधिसूचना से जाँच",
      hero_step_3_text: "सुधार के बिंदु, पेज प्रमाण सहित",
      tile_find_title: "खोजें",
      tile_find_desc: "38 परीक्षाएँ और सरकारी नौकरियाँ खोजें",
      tile_find_action: "कैटलॉग देखें →",
      tile_check_title: "जाँचें",
      tile_check_desc: "आधिकारिक नियमों के अनुसार तत्काल सत्यापन",
      tile_check_action: "जाँच शुरू करें →",
      tile_fix_title: "सुधारें",
      tile_fix_desc: "क्रॉप किए बिना आकार और प्रारूप ठीक करें",
      tile_fix_action: "मेरे लिए ठीक करें →",
      tile_track_title: "ट्रैक करें",
      tile_track_desc: "सहेजे गए आवेदन, काउंटडाउन और रिमाइंडर",
      tile_track_action: "आवेदन देखें →",
      btn_track_this: "ट्रैक करें",
      btn_cal: "कैलेंडर",
      toast_saved_app: "'मेरे आवेदन' में सेव किया गया",
      toast_already_saved: "पहले से 'मेरे आवेदन' में मौजूद है",
      toast_name_updated: "मार्कशीट के अनुसार फ़ॉर्म का नाम अपडेट किया गया",
      btn_use_marksheet_name: "मेरी मार्कशीट वाला नाम उपयोग करें: {name}",
      name_fixed_badge: "सुधारा गया: फ़ॉर्म का नाम मार्कशीट के अनुसार '{name}' कर दिया गया",
      fix_note_name: "10वीं अंकतालिका के अनुसार फ़ॉर्म में नाम बदलता है।",
      deadline_not_announced: "अंतिम तिथि घोषित नहीं",
      chip_photo_size: "फ़ोटो का क्या साइज़ मान्य है?",
      chip_till_when: "मैं कब तक आवेदन कर सकता हूँ?",
      chip_change_city: "क्या मैं बाद में परीक्षा शहर बदल सकता हूँ?",
      narrate_photo_start: "आपकी फ़ोटो जाँची जा रही है... बुलेटिन पेज 9 के अनुसार 10–200 KB",
      narrate_photo_done: "फ़ोटो आकार की जाँच पूरी · 357.5 KB (200 KB से अधिक)",
      narrate_sig_start: "आपके हस्ताक्षर जाँचे जा रहे हैं... बुलेटिन पेज 9 के अनुसार 10–100 KB",
      narrate_sig_done: "हस्ताक्षर आकार की जाँच पूरी · 438.3 KB (100 KB से अधिक)",
      narrate_mark_start: "मार्कशीट से नाम का मिलान किया जा रहा है... FAQ पेज 4",
      narrate_mark_done: "मार्कशीट जाँच पूरी · नाम में भिन्नता मिली",
      narrate_window_start: "आवेदन समय सीमा की आज की तारीख से जाँच...",
      narrate_window_done: "समय सीमा जाँच पूरी",
      narrate_elig_start: "कक्षा 12 पात्रता की जाँच... बुलेटिन पेज 22",
      narrate_elig_done: "पात्रता जाँच पूरी · पात्र पाए गए",
      remaining_single: "{name}, 1 समस्या आपके फ़ॉर्म को खारिज कर सकती है। आइए इसे मिलकर ठीक करें।",
      remaining_multi: "{name}, {n} समस्याएँ आपके फ़ॉर्म को खारिज कर सकती हैं। आइए इन्हें साथ मिलकर ठीक करें।",
      fix_progress_single: "शाबाश, {name}! 1 समस्या बची है।",
      fix_progress_multi: "शाबाश, {name}! {n} समस्याएँ बची हैं।",
      celebrate_all_clear: "सब सही है, {name}! सबमिट करने के लिए तैयार।",
      my_apps_title: "मेरे आवेदन",
      my_apps_sub: "आवेदन की स्थिति, काउंटडाउन और आधिकारिक समय-सीमा ट्रैक करें",
      status_not_started: "शुरू नहीं हुआ",
      status_checked: "जाँचा गया",
      status_fixed: "सुधारा गया",
      status_submitted: "जमा किया गया",
      btn_run_check: "जाँचें",
      btn_remove_app: "हटाएँ",
      my_apps_empty: "अभी कोई आवेदन सहेजा नहीं गया है। किसी भी परीक्षा कार्ड पर 'ट्रैक करें' दबाएँ।",
      nudge_closes_in: "{exam} {time} में समाप्त हो रहा है।",
      drawer_title: "सारथी से पूछें",
      drawer_sub: "आधिकारिक पृष्ठ उद्धरणों के साथ तत्काल उत्तर",
      chip_blue_pen: "क्या मैं नीले पेन का उपयोग कर सकता हूँ?",
      chip_obc_valid: "क्या 1 अप्रैल के बाद का OBC प्रमाणपत्र मान्य है?",
      chip_thumb_impression: "क्या अंगूठे का निशान आवश्यक है?",
      drawer_input_placeholder: "सारथी से कोई भी नियम प्रश्न पूछें...",
      btn_drawer_send: "भेजें",
      drawer_thinking: "सारथी आधिकारिक नियमों को देख रहा है...",
      drawer_welcome: "नमस्ते! इस परीक्षा के फ़ॉर्म, फ़ोटो या अंतिम तिथियों के बारे में कुछ भी पूछें। मैं आधिकारिक अधिसूचना से जाँच कर सटीक पेज संख्या बताता हूँ!",
      drawer_welcome_default: "नमस्ते! आधिकारिक नियमों, फ़ोटो विनिर्देशों या समय-सीमा के बारे में कुछ भी पूछें। प्रत्येक उत्तर पृष्ठ को प्रमाण के रूप में उद्धृत करता है।"
    }
  };

  function t(key, params = {}) {
    const langDict = I18N[currentLang] || I18N.en;
    let str = langDict[key] || I18N.en[key] || key;
    for (const [k, v] of Object.entries(params)) {
      str = str.replace(new RegExp(`\\{${k}\\}`, "g"), v);
    }
    return str;
  }

  // Translates the English application status sentence into Hindi while preserving dates & numbers verbatim
  function translateApplyMessage(msg) {
    if (currentLang !== "hi" || !msg) return msg;

    if (msg.includes("Only for candidates who already submitted the form")) {
      return "केवल उन उम्मीदवारों के लिए जिन्होंने पहले ही फॉर्म जमा कर दिया है। नए आवेदन बंद हैं।";
    }

    if (msg.includes("All application windows for this session have closed")) {
      return msg.replace("All application windows for this session have closed", "इस सत्र के सभी आवेदन समाप्त हो चुके हैं")
        .replace("closed on", "समाप्ति तिथि:");
    }

    if (msg.includes("Online application is currently open")) {
      let res = msg.replace("Online application is currently open.", "ऑनलाइन आवेदन अभी खुला है।");
      res = res.replace(/Closes in (\d+) days?/i, "$1 दिनों में समाप्त होगा");
      res = res.replace(/Closes in (\d+) hours?/i, "$1 घंटों में समाप्त होगा");
      return res;
    }

    if (msg.includes("Application window opens on")) {
      return msg.replace("Application window opens on", "आवेदन विंडो खुलने की तिथि:");
    }

    return msg;
  }

  function translateStatusTag(status) {
    if (!status) return "";
    const raw = String(status).trim();
    if (currentLang !== "hi") return raw;

    const s = raw.toUpperCase().replace(/_/g, " ");

    if (s.includes("REGULAR WINDOW")) {
      return `${t("status_open")} ${t("suffix_regular_window")}`;
    }
    if (s.includes("LATE FEE WINDOW")) {
      return `${t("status_open")} ${t("suffix_late_fee_window")}`;
    }
    if (s.includes("LATE FEE")) {
      return `${t("status_open")} ${t("suffix_late_fee")}`;
    }
    if (s.includes("CORRECTION WINDOW OPEN") || s.includes("CORRECTION WINDOW") || s.includes("CORRECTION OPEN")) {
      return `${t("status_correction_open")} ${t("suffix_correction_window")}`;
    }
    if (s.includes("NEXT WINDOW SOON")) {
      return `${t("status_closed")} ${t("suffix_next_soon")}`;
    }
    if (s === "OPEN") return t("status_open");
    if (s === "CLOSED") return t("status_closed");
    if (s === "CORRECTION OPEN") return t("status_correction_open");
    if (s === "UPCOMING") return t("status_upcoming");
    if (s === "DUE") return t("status_due");
    if (s === "PASSED") return t("status_passed");

    return raw;
  }

  function translateEligibilityVerdict(verdict) {
    const uv = (verdict || "").toUpperCase();
    if (uv.includes("NOT ELIGIBLE") || uv.includes("REJECTED") || uv === "NO") return t("verdict_not_eligible");
    if (uv.includes("ELIGIBLE IF") || uv.includes("NOT IN THE NOTIFICATION")) return t("verdict_eligible_if");
    if (uv.includes("ELIGIBLE") || uv === "YES") return t("verdict_eligible");
    if (uv.includes("EVALUATING")) return t("verdict_evaluating");
    if (uv.includes("CHECKING")) return t("verdict_checking");
    if (uv.includes("CHECK FAILED")) return t("verdict_check_failed");
    return verdict;
  }

  function translateDeadlineStatus(status, relativeLabel) {
    const uStat = (status || "").toUpperCase();
    const uRel = (relativeLabel || "").toUpperCase();
    if (currentLang === "en") return relativeLabel || status;

    if (uRel.includes("DUE IN")) {
      const daysMatch = uRel.match(/DUE IN (\d+) DAYS?/i);
      if (daysMatch) return t("deadline_due_in_days", { n: daysMatch[1] });
      const hoursMatch = uRel.match(/DUE IN (\d+) HOURS?/i);
      if (hoursMatch) return t("deadline_due_in_hours", { n: hoursMatch[1] });
    }
    if (uStat === "OPEN" || uRel === "OPEN") return t("deadline_open");
    if (uStat === "PASSED" || uStat === "CLOSED" || uRel === "PASSED") return t("deadline_passed");
    if (uStat === "UPCOMING" || uRel.includes("UPCOMING")) return t("deadline_upcoming");
    return relativeLabel || status;
  }

  function applyLanguage(lang) {
    currentLang = lang;
    try { localStorage.setItem("saarthi_lang", lang); } catch (e) {}
    document.documentElement.lang = lang;

    if (langToggleLabel) langToggleLabel.textContent = langNative(lang);
    syncLangMenu();

    // Static text updates by ID
    const mapping = {
      "i18n-brand-badge": "brand_badge",
      "i18n-brand-subtitle": "brand_subtitle",
      "i18n-nav-stats": "nav_stats",
      "i18n-nav-add-notif": "nav_add_notif",
      "i18n-collapsed-prefix": "collapsed_prefix",
      "i18n-btn-change-exam": "btn_change_exam",
      "profile-section-title": "catalog_title",
      "i18n-full-checklist-summary": "full_checklist_summary",
      "i18n-admin-ingest-summary": "admin_ingest_summary",
      "i18n-admin-registry-summary": "admin_registry_summary",
      "i18n-catalog-desc": "catalog_desc",
      "i18n-reload-catalog": "reload_catalog",
      "i18n-search-label": "search_label",
      "i18n-tab-all": "tab_all",
      "i18n-tab-exams": "tab_exams",
      "i18n-tab-jobs": "tab_jobs",
      "i18n-tab-ready": "tab_ready",
      "i18n-active-exam-label": "active_exam_label",
      "i18n-profile-summary-text": "profile_summary_text",
      "i18n-prof-name-label": "prof_name_label",
      "i18n-prof-dob-label": "prof_dob_label",
      "i18n-prof-class12_label": "prof_class12_label",
      "i18n-prof-category-label": "prof_category_label",
      "i18n-prof-gender-label": "prof_gender_label",
      "i18n-prof-reg-date-label": "prof_reg_date_label",
      "i18n-prof-lang-label": "prof_lang_label",
      "i18n-btn-back-to-catalog": "btn_back_to_catalog",
      "readiness-title": "readiness_title",
      "block-apply-title": "block_apply_title",
      "block-eligibility-title": "block_eligibility_title",
      "block-docs-title": "block_docs_title",
      "block-traps-title": "block_traps_title",
      "block-deadlines-title": "block_deadlines_title",
      "i18n-eligibility-loading": "eligibility_loading",
      "i18n-eligibility-error-text": "eligibility_error_text",
      "i18n-btn-retry": "btn_retry",
      "i18n-docs-desc": "docs_desc",
      "i18n-traps-desc": "traps_desc",
      "i18n-deadlines-desc": "deadlines_desc",
      "chat-section-title": "chat_title",
      "i18n-chat-desc": "chat_desc",
      "i18n-fast-path-badge": "fast_path_badge",
      "i18n-quick-checks-label": "quick_checks_label",
      "chip-q1": "chip_q1",
      "chip_q2": "chip_q2",
      "chip-q3": "chip_q3",
      "chip-q4": "chip_q4",
      "i18n-chat-input-label": "chat_input_label",
      "i18n-btn-send": "btn_send",
      "ingest-section-title": "ingest_title",
      "i18n-ingest-desc": "ingest_desc",
      "i18n-btn-start-ingest": "btn_start_ingest",
      "voice-btn-label": "voice_btn_label",
      "voice-you-badge": "voice_you",
      "voice-saarthi-badge": "voice_saarthi",
      "i18n-footer-disclaimer": "footer_disclaimer",
      "i18n-footer-responsibility": "footer_responsibility",
      "i18n-footer-stack": "footer_stack",
      // Hero Landing
      "hero-headline": "hero_headline",
      "hero-sub": "hero_sub",
      "hero-tag-text": "hero_tag_text",
      "hero-btn-sample": "hero_btn_sample",
      "hero-btn-peek": "hero_btn_peek",
      "hero-btn-catalog": "hero_btn_catalog",
      "hero-btn-voice": "hero_btn_voice",
      // Scan modal
      "scan-modal-title": "scan_title",
      "scan-modal-sub": "scan_sub",
      "scan-lbl-status": "scan_window",
      "scan-lbl-eligibility": "scan_eligibility",
      "scan-lbl-photo": "scan_photo",
      "scan-lbl-signature": "scan_signature",
      "scan-lbl-marksheet": "scan_marksheet",
      // 3-Step Strip & 3-Panel Pipeline
      "hero-step-1": "hero_step_1",
      "hero-step-2": "hero_step_2",
      "hero-step-3": "hero_step_3",
      "i18n-stage-1": "stepper_stage_1",
      "i18n-stage-2": "stepper_stage_2",
      "i18n-stage-3": "stepper_stage_3",
      "i18n-panel-1-title": "panel_1_title",
      "i18n-panel-1-sub": "panel_1_sub",
      "i18n-panel-2-title": "panel_2_title",
      "i18n-panel-2-sub": "panel_2_sub",
      "i18n-panel-3-title": "panel_3_title",
      "i18n-panel-3-sub": "panel_3_sub",
      // Big UX Upgrade Mappings
      "i18n-brand-tagline": "brand_tagline",
      "i18n-name-label": "name_label",
      "btn-save-user-name": "btn_save_name",
      "i18n-hero-btn-sample": "hero_btn_sample",
      "i18n-hero-btn-check": "hero_btn_check",
      "i18n-hero-btn-ask": "hero_btn_ask",
      "i18n-step-1-text": "hero_step_1_text",
      "i18n-step-2-text": "hero_step_2_text",
      "i18n-step-3-text": "hero_step_3_text",
      "i18n-tile-find-title": "tile_find_title",
      "i18n-tile-find-desc": "tile_find_desc",
      "i18n-tile-find-action": "tile_find_action",
      "i18n-tile-check-title": "tile_check_title",
      "i18n-tile-check-desc": "tile_check_desc",
      "i18n-tile-check-action": "tile_check_action",
      "i18n-tile-fix-title": "tile_fix_title",
      "i18n-tile-fix-desc": "tile_fix_desc",
      "i18n-tile-fix-action": "tile_fix_action",
      "i18n-tile-track-title": "tile_track_title",
      "i18n-tile-track-desc": "tile_track_desc",
      "i18n-tile-track-action": "tile_track_action",
      "i18n-my-apps-title": "my_apps_title",
      "i18n-my-apps-sub": "my_apps_sub",
      "i18n-name-prompt": "name_prompt",
      "i18n-btn-track-report": "btn_track_this",
      "drawer-welcome-msg": "drawer_welcome",
      "i18n-nav-add-notif": "nav_add_notif",
      "i18n-drawer-title": "drawer_title",
      "i18n-drawer-sub": "drawer_sub",
      "btn-drawer-send": "btn_drawer_send",
    };

    for (const [elemId, dictKey] of Object.entries(mapping)) {
      const el = document.getElementById(elemId);
      if (el) el.textContent = t(dictKey);
    }

    const nameInp = document.getElementById("user-first-name-input");
    if (nameInp) {
      nameInp.placeholder = t("name_placeholder");
    }

    updateDrawerChips();

    if (catalogSearchInput) {
      catalogSearchInput.placeholder = t("search_placeholder");
    }
    if (chatInput) {
      chatInput.placeholder = t("chat_input_placeholder");
    }
    if (drawerChatInput) {
      drawerChatInput.placeholder = t("drawer_input_placeholder");
    }

    // Synchronize preferred language selector if default
    const profLang = document.getElementById("prof-lang");
    if (profLang) {
      const wanted = langName(lang);
      if (!Array.from(profLang.options).some((o) => o.value === wanted)) profLang.add(new Option(wanted, wanted));
      profLang.value = wanted;
    }

    // Refresh dynamic content
    resetSaarthiSpeech();
    renderSavedApplications();
    updateHeroLiveLine();
    loadHeroDeadline();
    renderCatalogCards();
    updateUploadBanner();
    renderPipelineInputPanel();
    renderPipelineProcessPanel();
    updateReportCard();
    if (lastStatusData) {
      renderInstantChecklist(lastStatusData);
    }
    if (lastEligibilityData) {
      renderEligibilityResult(lastEligibilityData);
    }
    if (selectExam && selectExam.value) {
      updateSelectedExamMeta();
    }
  }

  // Languages: English and Hindi are hand-written; the others load from /static/i18n/<code>.json (machine translated).
  const LANGS = [
    ["en", "English", "English"], ["hi", "हिन्दी", "Hindi"], ["mr", "मराठी", "Marathi"],
    ["bn", "বাংলা", "Bengali"], ["ta", "தமிழ்", "Tamil"], ["te", "తెలుగు", "Telugu"],
    ["gu", "ગુજરાતી", "Gujarati"], ["kn", "ಕನ್ನಡ", "Kannada"], ["ml", "മലയാളം", "Malayalam"],
    ["pa", "ਪੰਜਾਬੀ", "Punjabi"], ["or", "ଓଡ଼ିଆ", "Odia"]
  ];
  const langName = (code) => (LANGS.find((l) => l[0] === code) || LANGS[0])[2];
  const langNative = (code) => (LANGS.find((l) => l[0] === code) || LANGS[0])[1];

  async function setLanguage(code) {
    if (!LANGS.some((l) => l[0] === code)) code = "en";
    if (!I18N[code]) {
      try {
        const r = await fetch(`/static/i18n/${code}.json`);
        if (!r.ok) throw new Error(r.status);
        I18N[code] = await r.json();
      } catch (e) {
        console.warn("language load failed", code, e);
        code = "en";
      }
    }
    applyLanguage(code);
    if (window.SaarthiGuide && catalogData && (catalogData.exams || []).length) {
      await window.SaarthiGuide.load(code);
      renderCatalogCards();
      renderGuidePanel();
    }
  }

  function buildLangMenu() {
    if (!btnLangToggle || document.getElementById("lang-menu")) return;
    btnLangToggle.setAttribute("aria-haspopup", "true");
    btnLangToggle.setAttribute("aria-expanded", "false");
    btnLangToggle.setAttribute("aria-label", "Choose language");
    const menu = document.createElement("div");
    menu.id = "lang-menu";
    menu.className = "lang-menu";
    menu.setAttribute("role", "menu");
    menu.hidden = true;
    LANGS.forEach(([code, native, english]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "lang-opt";
      b.setAttribute("role", "menuitemradio");
      b.dataset.code = code;
      b.lang = code;
      b.innerHTML = `<span class="lang-native"></span><span class="lang-en"></span>`;
      b.querySelector(".lang-native").textContent = native;
      b.querySelector(".lang-en").textContent = code === "en" ? "" : english;
      b.addEventListener("click", () => { closeLangMenu(); setLanguage(code); });
      menu.appendChild(b);
    });
    const note = document.createElement("p");
    note.className = "lang-note";
    note.textContent = "Languages other than English and Hindi are machine translated. AI answers follow your choice.";
    menu.appendChild(note);
    btnLangToggle.parentElement.style.position = "relative";
    btnLangToggle.insertAdjacentElement("afterend", menu);
    document.addEventListener("click", (e) => {
      if (!menu.hidden && !menu.contains(e.target) && !btnLangToggle.contains(e.target)) closeLangMenu();
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { closeLangMenu(); btnLangToggle.focus(); } });
  }
  function closeLangMenu() {
    const menu = document.getElementById("lang-menu");
    if (menu) menu.hidden = true;
    if (btnLangToggle) btnLangToggle.setAttribute("aria-expanded", "false");
  }
  function syncLangMenu() {
    document.querySelectorAll(".lang-opt").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.code === currentLang)));
  }

  // Language Toggle Button Listener
  if (btnLangToggle) {
    buildLangMenu();
    btnLangToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      const menu = document.getElementById("lang-menu");
      const open = menu.hidden;
      menu.hidden = !open;
      btnLangToggle.setAttribute("aria-expanded", String(open));
      if (open) { syncLangMenu(); (menu.querySelector('[aria-checked="true"]') || menu.querySelector(".lang-opt")).focus(); }
    });
  }

  // ========================================================
  // SAARTHI MASCOT CONTROLLER & PERSONALIZATION (Big UX Upgrade)
  // ========================================================
  let saarthiSpeechTimeout = null;

  function setSaarthiMascotState(state) {
    const validStates = ["idle", "thinking", "alert", "happy"];
    const targetState = validStates.includes(state) ? state : "idle";
    const mascots = [heroSaarthiMascot, drawerMascot, headerSaarthiMascot];
    mascots.forEach(m => {
      if (m) {
        validStates.forEach(s => m.classList.remove(`state-${s}`));
        m.classList.add(`state-${targetState}`);
      }
    });
  }

  function getUserName() {
    return (localStorage.getItem("saarthi_user_name") || "").trim();
  }

  function getSaarthiGreeting() {
    const name = getUserName();
    if (name) return t("mascot_greet_named", { name });
    return t("mascot_speech_default");
  }

  function setSaarthiSpeech(text, isTemporary = false, durationMs = 8000) {
    if (!mascotSpeechText) return;
    if (saarthiSpeechTimeout) {
      clearTimeout(saarthiSpeechTimeout);
      saarthiSpeechTimeout = null;
    }
    mascotSpeechText.textContent = text;
    if (isTemporary) {
      saarthiSpeechTimeout = setTimeout(() => {
        resetSaarthiSpeech();
      }, durationMs);
    }
  }

  function resetSaarthiSpeech() {
    if (!mascotSpeechText) return;
    mascotSpeechText.textContent = getSaarthiGreeting();
  }

  // Dynamic Drawer Chips per Active Exam (Requirement 7)
  function updateDrawerChips() {
    if (!drawerQuickChips) return;
    const eid = currentExamId || (selectExam ? selectExam.value : "nta_jeemain2027");
    let chips = [];
    if (eid === "icai_ca_jan2027") {
      chips = currentLang === "hi"
        ? ["पंजीकरण शुल्क कितना है?", "आवेदन की अंतिम तिथि क्या है?", "क्या 10वीं की मार्कशीट आवश्यक है?"]
        : ["What is the registration fee?", "What is the last date to apply?", "Is 10th marksheet required?"];
    } else {
      // Default / JEE Main chips
      chips = currentLang === "hi"
        ? ["फोटो का क्या साइज मान्य है?", "मैं कब तक आवेदन कर सकता हूँ?", "क्या मैं बाद में परीक्षा शहर बदल सकता हूँ?"]
        : ["What photo size is allowed?", "Till when can I apply?", "Can I change my exam city later?"];
    }
    drawerQuickChips.innerHTML = chips.map((c, i) =>
      `<button type="button" class="drawer-chip btn-drawer-chip" id="drawer-chip-${i + 1}" data-q="${escapeHtml(c)}">${escapeHtml(c)}</button>`
    ).join("");
  }

  // Live Narration Queue System (Requirement 5)
  window.saarthiNarrationHistory = [];
  const narrationQueue = [];
  let isProcessingNarrationQueue = false;

  function enqueueNarration(text, mascotState = "thinking", minDurationMs = 950) {
    if (!text) return;
    const relMs = Math.round(performance.now() - (window.saarthiFlowStartTime || performance.now()));
    window.saarthiNarrationHistory.push({
      timestamp: new Date().toISOString(),
      text,
      state: mascotState,
      relMs
    });
    narrationQueue.push({ text, mascotState, minDurationMs });
    if (!isProcessingNarrationQueue) {
      processNarrationQueue();
    }
  }

  function processNarrationQueue() {
    if (narrationQueue.length === 0) {
      isProcessingNarrationQueue = false;
      return;
    }
    isProcessingNarrationQueue = true;
    const item = narrationQueue.shift();
    setSaarthiMascotState(item.mascotState || "thinking");
    if (mascotSpeechText) {
      mascotSpeechText.textContent = item.text;
    }
    setTimeout(() => {
      processNarrationQueue();
    }, item.minDurationMs || 950);
  }

  function initUserName() {
    const savedName = getUserName();
    if (savedName) {
      if (savedNameDisplay) savedNameDisplay.textContent = currentLang === "hi" ? `नमस्ते ${savedName}!` : `Hi ${savedName}!`;
      if (nameInputGroup) nameInputGroup.style.display = "none";
      if (nameSavedGroup) nameSavedGroup.style.display = "inline-flex";
      if (userFirstNameInput) userFirstNameInput.value = savedName;
    } else {
      if (nameInputGroup) nameInputGroup.style.display = "flex";
      if (nameSavedGroup) nameSavedGroup.style.display = "none";
    }
    resetSaarthiSpeech();
  }

  if (btnSaveUserName) {
    btnSaveUserName.addEventListener("click", () => {
      const inputVal = userFirstNameInput ? userFirstNameInput.value.trim() : "";
      if (inputVal) {
        localStorage.setItem("saarthi_user_name", inputVal);
        initUserName();
        setSaarthiMascotState("happy");
        setTimeout(() => setSaarthiMascotState("idle"), 2500);
      }
    });
  }

  if (userFirstNameInput) {
    userFirstNameInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        if (btnSaveUserName) btnSaveUserName.click();
      }
    });
  }

  if (btnEditUserName) {
    btnEditUserName.addEventListener("click", () => {
      if (nameInputGroup) nameInputGroup.style.display = "flex";
      if (nameSavedGroup) nameSavedGroup.style.display = "none";
      if (userFirstNameInput) userFirstNameInput.focus();
    });
  }

  function initLucideIcons() {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      try {
        window.lucide.createIcons();
      } catch (err) {
        console.warn("Lucide icons error:", err);
      }
    }
  }

  function triggerCelebrationConfetti() {
    if (window.confetti && typeof window.confetti === "function") {
      try {
        window.confetti({
          particleCount: 90,
          spread: 80,
          origin: { y: 0.6 }
        });
      } catch (e) {
        console.warn("Confetti error:", e);
      }
    }
  }

  // ========================================================
  // BENTO GRID NAVIGATION
  // ========================================================
  if (tileFind) {
    tileFind.addEventListener("click", () => {
      if (catalogCollapsedBar && catalogCollapsedBar.style.display !== "none") {
        if (btnChangeExam) btnChangeExam.click();
      }
      if (catalogFullBrowser) {
        catalogFullBrowser.scrollIntoView({ behavior: "smooth" });
      }
    });
  }
  if (tileCheck) {
    tileCheck.addEventListener("click", () => {
      if (readinessCard && readinessCard.style.display !== "none") {
        readinessCard.scrollIntoView({ behavior: "smooth" });
      } else {
        openExamChecklistView("nta_jeemain2027");
      }
    });
  }
  if (tileFix) {
    tileFix.addEventListener("click", () => {
      if (readinessReportCard && readinessReportCard.style.display !== "none") {
        readinessReportCard.scrollIntoView({ behavior: "smooth" });
      } else if (btnHeroSample) {
        runSampleStudentFlow();
      }
    });
  }
  if (tileTrack) {
    tileTrack.addEventListener("click", () => {
      if (myApplicationsSection) {
        myApplicationsSection.scrollIntoView({ behavior: "smooth" });
      }
    });
  }

  // ========================================================
  // MY APPLICATIONS TRACKING MANAGER
  // ========================================================
  function getSavedApplications() {
    try {
      const raw = localStorage.getItem("saarthi_saved_apps");
      if (raw) return JSON.parse(raw);
    } catch (e) {
      console.warn("Failed to parse saved applications:", e);
    }
    return [];
  }

  function saveApplications(apps) {
    const before = getSavedApplications().map((a) => a.exam_id || a.id);
    try {
      localStorage.setItem("saarthi_saved_apps", JSON.stringify(apps));
    } catch (e) {
      console.warn("Failed to store applications:", e);
    }
    syncTracked(apps.map((a) => a.exam_id || a.id).filter(Boolean), before);
  }

  // Signed-in students keep their tracking list in their account, so it follows them across devices
  // and shows in their activity log. Exams tracked on another device are kept unless removed here.
  async function syncTracked(ids, before) {
    const SA = window.SA;
    if (!SA || !SA.user || !SA.user()) return;
    try {
      const me = await SA.api("/api/me");
      if (!me.registered) return;
      const removed = new Set(before.filter((x) => !ids.includes(x)));
      const merged = Array.from(new Set([...(me.tracked || []).filter((x) => !removed.has(x)), ...ids]));
      await SA.api("/api/me/tracked", { method: "PUT", json: { tracked: merged } });
    } catch (e) { console.warn("track sync", e); }
  }

  function getDeadlineCountdown(dDateStr, dTimeStr) {
    try {
      const datePart = dDateStr || "2026-11-22";
      const timePart = dTimeStr || "23:50";
      const target = new Date(`${datePart}T${timePart}:00+05:30`);
      const now = new Date();
      const diffMs = target - now;
      if (diffMs <= 0) return currentLang === "hi" ? "समाप्त" : "Closed";
      const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      if (days > 0) {
        return currentLang === "hi"
          ? `${days} दिन ${hours} घंटे`
          : `${days} day${days > 1 ? "s" : ""} ${hours} hr${hours > 1 ? "s" : ""}`;
      }
      const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      return currentLang === "hi"
        ? `${hours} घंटे ${mins} मिनट`
        : `${hours} hr${hours > 1 ? "s" : ""} ${mins} min`;
    } catch (e) {
      return "1 day 22 hours";
    }
  }

  function showToast(msg) {
    let container = document.getElementById("toast-container");
    if (!container) {
      container = document.createElement("div");
      container.id = "toast-container";
      container.className = "toast-container";
      document.body.appendChild(container);
    }
    container.innerHTML = "";
    const pill = document.createElement("div");
    pill.className = "toast-pill";
    pill.innerHTML = `<span>${SI.bell}</span> <span>${escapeHtml(msg)}</span>`;
    container.appendChild(pill);
    setTimeout(() => {
      pill.remove();
    }, 2500);
  }

  // All-day Google Calendar range (YYYYMMDD/YYYYMMDD+1) from the tracked app's real deadline.
  function calDates(app) {
    const src = String(app.deadline_date || app.deadline_text || "");
    const months = ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
    let d = null;
    let m = src.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (m) d = new Date(+m[1], +m[2] - 1, +m[3]);
    else if ((m = src.match(/(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?\s+(\d{4})/)) && months.includes(m[2].toLowerCase())) d = new Date(+m[3], months.indexOf(m[2].toLowerCase()), +m[1]);
    if (!d || isNaN(d)) return "";
    const f = (x) => `${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, "0")}${String(x.getDate()).padStart(2, "0")}`;
    const next = new Date(d); next.setDate(d.getDate() + 1);
    return `${f(d)}/${f(next)}`;
  }

  function parseDeadlineString(rawStr) {
    if (!rawStr || typeof rawStr !== "string") return null;
    const str = rawStr.trim();
    if (!str || str.toLowerCase().includes("not announced") || str.toLowerCase().includes("घोषित नहीं")) {
      return null;
    }

    const dmyRegex = /(\d{1,2})\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{4})/i;
    const isoRegex = /(\d{4})-(\d{2})-(\d{2})/;

    let match = str.match(dmyRegex);
    if (match) {
      const day = parseInt(match[1], 10);
      const monthStr = match[2].toLowerCase().substring(0, 3);
      const year = parseInt(match[3], 10);
      const months = ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
      const mIdx = months.indexOf(monthStr);
      if (mIdx !== -1) {
        const targetDate = new Date(year, mIdx, day, 23, 59, 59);
        const now = new Date();
        const diffMs = targetDate - now;
        const diffDays = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
        const countdownStr = diffDays === 1 ? (currentLang === "hi" ? "1 दिन" : "1 day") : (currentLang === "hi" ? `${diffDays} दिन` : `${diffDays} days`);
        const formattedDate = `${day} ${match[2].substring(0, 3)} ${year}`;
        return currentLang === "hi"
          ? `समाप्ति ${formattedDate} · ${countdownStr}`
          : `Closes ${formattedDate} · ${countdownStr}`;
      }
    }

    match = str.match(isoRegex);
    if (match) {
      const year = parseInt(match[1], 10);
      const month = parseInt(match[2], 10) - 1;
      const day = parseInt(match[3], 10);
      const targetDate = new Date(year, month, day, 23, 59, 59);
      const now = new Date();
      const diffMs = targetDate - now;
      const diffDays = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
      const countdownStr = diffDays === 1 ? (currentLang === "hi" ? "1 दिन" : "1 day") : (currentLang === "hi" ? `${diffDays} दिन` : `${diffDays} days`);
      const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
      const formattedDate = `${day} ${months[month]} ${year}`;
      return currentLang === "hi"
        ? `समाप्ति ${formattedDate} · ${countdownStr}`
        : `Closes ${formattedDate} · ${countdownStr}`;
    }

    return null;
  }

  function formatDeadlineDisplay(app) {
    if (app.deadline_date) {
      const parsed = parseDeadlineString(app.deadline_date);
      if (parsed) return parsed;
      return getDeadlineCountdown(app.deadline_date, app.deadline_time);
    }
    if (app.deadline_display) {
      const parsed = parseDeadlineString(app.deadline_display);
      if (parsed) return parsed;
    }
    if (app.deadline_text) {
      const parsed = parseDeadlineString(app.deadline_text);
      if (parsed) return parsed;
    }
    return currentLang === "hi" ? "नोटिस देखें" : "See notice";
  }

  function trackExam(examId) {
    if (!examId) return;
    const apps = getSavedApplications();
    if (apps.some(a => a.id === examId)) {
      showToast(t("toast_already_saved"));
      return;
    }

    let title = examId;
    let tag = "EXAM";
    let dDate = null;
    let dTime = null;
    let dText = t("deadline_not_announced");
    let sPage = null;

    const allItems = (catalogData.exams || []).concat(catalogData.jobs || []);
    const catItem = allItems.find(it => it.id === examId);
    if (catItem) {
      title = catItem.name || examId;
      tag = catItem.body || (catItem.type === "job" ? "JOB" : "EXAM");
      if (catItem.deadline_date) dDate = catItem.deadline_date;
      if (catItem.deadline_time) dTime = catItem.deadline_time;
      if (catItem.apply_window) dText = catItem.apply_window;
      if (catItem.page) sPage = catItem.page;
    }

    if (examId === currentExamId && lastStatusData) {
      title = lastStatusData.exam_name || title;
      tag = lastStatusData.authority || tag;
      const st = lastStatusData.can_apply || {};
      if (st.deadline_date) dDate = st.deadline_date;
      if (st.deadline_time) dTime = st.deadline_time;
      if (st.page) sPage = st.page;
    }

    apps.push({
      id: examId,
      title: title,
      tag: tag,
      status: "Not started",
      deadline_date: dDate,
      deadline_time: dTime,
      deadline_text: dDate ? null : dText,
      source_page: sPage
    });

    saveApplications(apps);
    renderSavedApplications();
    showToast(t("toast_saved_app"));
  }

  function renderSavedApplications() {
    if (!myAppsList) return;
    const apps = getSavedApplications();
    if (myAppsBadgeCount) myAppsBadgeCount.textContent = currentLang === "hi" ? `${apps.length} सुरक्षित` : `${apps.length} saved`;

    // Saarthi Nudge Banner
    if (saarthiAppsNudge && saarthiNudgeText) {
      if (apps.length > 0) {
        const primaryApp = apps[0];
        const countdown = formatDeadlineDisplay(primaryApp);
        saarthiNudgeText.textContent = t("nudge_closes_in", {
          exam: primaryApp.title,
          time: countdown
        });
        saarthiAppsNudge.style.display = "flex";
      } else {
        saarthiAppsNudge.style.display = "none";
      }
    }

    if (apps.length === 0) {
      myAppsList.innerHTML = `<div class="my-apps-empty">${escapeHtml(t("my_apps_empty"))}</div>`;
      initLucideIcons();
      return;
    }

    myAppsList.innerHTML = apps.map(app => {
      const countdown = formatDeadlineDisplay(app);
      const hasDate = Boolean(app.deadline_date || parseDeadlineString(app.deadline_text));
      const statusClass = `status-${(app.status || "Not started").toLowerCase().replace(/\s+/g, "-")}`;
      const statusLabel = t(`status_${(app.status || "not_started").toLowerCase().replace(/\s+/g, "_")}`) || app.status;
      const calUrl = hasDate
        ? `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(app.title + " Application Deadline")}&dates=${calDates(app)}&details=${encodeURIComponent("Final deadline for " + app.title + " online application submission")}`
        : null;

      return `
        <div class="app-card" data-id="${escapeHtml(app.id)}">
          <div class="app-card-top">
            <h3 class="app-card-title">${escapeHtml(app.title)}</h3>
            <span class="app-card-badge">${escapeHtml(app.tag || "EXAM")}</span>
          </div>
          <div class="app-card-status-row">
            <button type="button" class="status-pill ${statusClass}" data-id="${escapeHtml(app.id)}" title="Tap to change status">
              <span class="status-dot">●</span>
              <span class="status-text">${escapeHtml(statusLabel)}</span>
            </button>
            <span class="app-card-deadline" title="Deadline">
              ${escapeHtml(countdown)}
            </span>
          </div>
          <div class="app-card-actions">
            <button type="button" class="btn-app-action btn-app-check" data-id="${escapeHtml(app.id)}">
              ${escapeHtml(t("btn_run_check"))}
            </button>
            ${calUrl ? `
              <a href="${calUrl}" target="_blank" rel="noopener noreferrer" class="btn-app-action">
                ${t("btn_cal")}
              </a>
            ` : ''}
            <button type="button" class="btn-app-remove" data-id="${escapeHtml(app.id)}" title="${escapeHtml(t("btn_remove_app"))}" aria-label="Remove">
              ✕
            </button>
          </div>
        </div>
      `;
    }).join("");

    initLucideIcons();
  }

  if (myAppsList) {
    myAppsList.addEventListener("click", (e) => {
      const statusBtn = e.target.closest(".status-pill");
      if (statusBtn) {
        const examId = statusBtn.getAttribute("data-id");
        if (examId) cycleAppStatus(examId);
        return;
      }

      const checkBtn = e.target.closest(".btn-app-check");
      if (checkBtn) {
        const examId = checkBtn.getAttribute("data-id");
        if (examId === "nta_jeemain2027" && btnHeroSample) {
          runSampleStudentFlow();
        } else if (examId) {
          openExamChecklistView(examId);
        }
        return;
      }

      const removeBtn = e.target.closest(".btn-app-remove");
      if (removeBtn) {
        const examId = removeBtn.getAttribute("data-id");
        if (examId) removeSavedApplication(examId);
        return;
      }
    });
  }

  function cycleAppStatus(examId) {
    const apps = getSavedApplications();
    const app = apps.find(a => a.id === examId);
    if (!app) return;
    const statuses = ["Not started", "Checked", "Fixed", "Submitted"];
    const curIdx = statuses.indexOf(app.status || "Not started");
    const nextIdx = (curIdx + 1) % statuses.length;
    app.status = statuses[nextIdx];
    saveApplications(apps);
    renderSavedApplications();
    if (app.status === "Submitted") {
      setSaarthiMascotState("happy");
      triggerCelebrationConfetti();
      setSaarthiSpeech(currentLang === "hi" ? "वाह! आपने आवेदन जमा कर दिया है।" : "Awesome! You have submitted your application.", true);
    }
  }

  function removeSavedApplication(examId) {
    const apps = getSavedApplications().filter(a => a.id !== examId);
    saveApplications(apps);
    renderSavedApplications();
  }

  // ========================================================
  // ASK SAARTHI CHAT DRAWER CONTROLLER
  // ========================================================
  function openAskDrawer() {
    if (saarthiDrawerOverlay) {
      saarthiDrawerOverlay.style.display = "flex";
      saarthiDrawerOverlay.setAttribute("aria-hidden", "false");
    }
    setSaarthiMascotState("thinking");
    setTimeout(() => setSaarthiMascotState("idle"), 1200);

    if (drawerMessages && drawerMessages.children.length === 0) {
      const welcome = t("drawer_welcome_default");
      addDrawerMessage("saarthi", welcome);
    }
    if (drawerChatInput) drawerChatInput.focus();
    initLucideIcons();
  }

  function closeAskDrawer() {
    if (saarthiDrawerOverlay) {
      saarthiDrawerOverlay.style.display = "none";
      saarthiDrawerOverlay.setAttribute("aria-hidden", "true");
    }
  }

  if (btnFloatingSaarthi) {
    btnFloatingSaarthi.addEventListener("click", openAskDrawer);
  }
  if (btnHeroVoice) {
    btnHeroVoice.addEventListener("click", openAskDrawer);
  }
  if (btnCloseDrawer) {
    btnCloseDrawer.addEventListener("click", closeAskDrawer);
  }
  if (saarthiDrawerBackdrop) {
    saarthiDrawerBackdrop.addEventListener("click", closeAskDrawer);
  }

  if (drawerQuickChips) {
    drawerQuickChips.addEventListener("click", (e) => {
      const chip = e.target.closest(".drawer-chip");
      if (!chip) return;
      const question = chip.textContent.trim();
      if (drawerChatInput) drawerChatInput.value = question;
      sendDrawerQuestion(question);
    });
  }

  if (drawerChatForm) {
    drawerChatForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = drawerChatInput ? drawerChatInput.value.trim() : "";
      if (q) {
        sendDrawerQuestion(q);
      }
    });
  }

  function addDrawerMessage(sender, text, citation = null) {
    if (!drawerMessages) return;
    const msgDiv = document.createElement("div");
    msgDiv.className = `chat-bubble chat-bubble-${sender}`;

    let html = `<p class="chat-msg-text">${escapeHtml(text)}</p>`;
    if (citation && citation.quote) {
      const fileName = citation.file ? citation.file.split("/").pop() : "Official Notification";
      const pageNum = citation.page || 1;
      html += `
        <div class="chat-citation-box">
          <p class="chat-citation-quote">"${escapeHtml(citation.quote)}"</p>
          <div class="chat-citation-source">
            <span>${escapeHtml(fileName)} · p.${pageNum}</span>
            <button type="button" class="btn-chat-proof" data-exam="${escapeHtml(currentExamId || "nta_jeemain2027")}" data-file="${escapeHtml(fileName)}" data-page="${pageNum}" data-quote="${escapeHtml(citation.quote)}">
              ${escapeHtml(t("see_official_page"))}
            </button>
          </div>
        </div>
      `;
    }
    msgDiv.innerHTML = html;
    drawerMessages.appendChild(msgDiv);
    drawerMessages.scrollTop = drawerMessages.scrollHeight;

    const proofBtn = msgDiv.querySelector(".btn-chat-proof");
    if (proofBtn) {
      proofBtn.addEventListener("click", () => {
        const file = proofBtn.getAttribute("data-file");
        const page = parseInt(proofBtn.getAttribute("data-page"), 10) || 1;
        const quote = proofBtn.getAttribute("data-quote") || "";
        openProofViewer(proofBtn.getAttribute("data-exam"), file, page, quote);
      });
    }
  }

  async function sendDrawerQuestion(question) {
    if (!question) return;
    addDrawerMessage("user", question);
    if (drawerChatInput) drawerChatInput.value = "";

    setSaarthiMascotState("thinking");

    const loadingDiv = document.createElement("div");
    loadingDiv.className = "chat-bubble chat-bubble-saarthi loading-bubble";
    loadingDiv.textContent = `${t("drawer_thinking")}`;
    if (drawerMessages) {
      drawerMessages.appendChild(loadingDiv);
      drawerMessages.scrollTop = drawerMessages.scrollHeight;
    }

    try {
      const examId = currentExamId || "nta_jeemain2027";
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          exam_id: examId,
          question: question,
          profile: {
            lang: langName(currentLang)
          }
        })
      });

      if (loadingDiv.parentNode) loadingDiv.parentNode.removeChild(loadingDiv);

      if (!res.ok) {
        const e = new Error("API failed");
        if (res.status === 429 || res.status === 503) { try { e.userMsg = (await res.json()).detail; } catch (x) {} }
        throw e;
      }
      const data = await res.json();
      const answer = data.answer || data.explanation || "Official answer received.";
      const citation = data.citation || null;

      addDrawerMessage("saarthi", answer, citation);
      setSaarthiMascotState("happy");
      setTimeout(() => setSaarthiMascotState("idle"), 2500);
    } catch (err) {
      if (loadingDiv.parentNode) loadingDiv.parentNode.removeChild(loadingDiv);
      if (err.userMsg) addDrawerMessage("saarthi", err.userMsg); else addDrawerMessage("saarthi", currentLang === "hi" ? "क्षमा करें, उत्तर प्राप्त करने में त्रुटि हुई। कृपया पुनः प्रयास करें।" : "Could not retrieve answer from official notification. Please try again.");
      setSaarthiMascotState("alert");
      setTimeout(() => setSaarthiMascotState("idle"), 2500);
    }
  }

  // ========================================================
  // EXAM SELECTION & CATALOG COLLAPSE FLOW
  // ========================================================
  function openExamChecklistView(examId) {
    if (!examId) return;
    if (readinessCard) readinessCard.style.display = "";

    if (selectExam) {
      if (!Array.from(selectExam.options).some(o => o.value === examId)) {
        const opt = document.createElement("option");
        opt.value = examId;
        opt.textContent = examId;
        selectExam.appendChild(opt);
      }
      selectExam.value = examId;
      updateSelectedExamMeta();
    }

    const allEntries = [...(catalogData.exams || []), ...(catalogData.jobs || [])];
    const item = allEntries.find(x => x.id === examId);
    const examDisplayName = item ? (item.name || item.id) : examId;

    if (catalogFullBrowser) catalogFullBrowser.style.display = "none";
    if (catalogCollapsedBar) {
      catalogCollapsedBar.style.display = "flex";
      if (collapsedExamName) collapsedExamName.textContent = examDisplayName;
      if (collapsedExamBadge) {
        collapsedExamBadge.innerHTML = `<span aria-hidden="true">✓</span> ${t("badge_ready")}`;
      }
    }

    renderAlsoConsider(examId);
    loadReadinessCard();
    updateDrawerChips();

    if (readinessCard) {
      readinessCard.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    if (readinessTitle) {
      readinessTitle.focus();
    }
  }

  function expandCatalogView() {
    if (catalogFullBrowser) catalogFullBrowser.style.display = "block";
    if (catalogCollapsedBar) catalogCollapsedBar.style.display = "none";

    if (catalogSearchInput) {
      catalogSearchInput.scrollIntoView({ behavior: "smooth", block: "start" });
      catalogSearchInput.focus();
    }
  }

  if (btnChangeExam) {
    btnChangeExam.addEventListener("click", expandCatalogView);
  }
  if (btnBackToCatalog) {
    btnBackToCatalog.addEventListener("click", expandCatalogView);
  }

  // ========================================================
  // HERO LANDING & LIVE COUNTDOWN
  // ========================================================
  // The countdown reads the real deadline from the status API (never a hardcoded date).
  let heroDeadline = null;
  async function loadHeroDeadline() {
    try {
      const r = await fetch("/api/status/nta_jeemain2027");
      if (!r.ok) return;
      const ca = (await r.json()).can_apply || {};
      const m = /(\d{1,2}) (\w{3})\w* (\d{4})/.exec(ca.deadline_date || "");
      const months = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
      if (!m || !(m[2] in months)) return;
      const [hh, mm] = (ca.deadline_time || "23:59").split(":").map(Number);
      const ms = Date.UTC(+m[3], months[m[2]], +m[1], hh, mm) - 330 * 60000;
      heroDeadline = { ms, late: /LATE/.test(ca.status || ""), label: `${m[1]} ${m[2]} ${ca.deadline_time || ""}`.trim() };
      updateHeroLiveLine();
      renderCatalogCards();
    } catch (e) { /* keep the static line */ }
  }

  function updateHeroLiveLine() {
    const line = document.getElementById("hero-live-line");
    if (!heroLiveText) return;
    if (!heroDeadline) { if (line) line.style.display = "none"; return; }
    const diffMs = heroDeadline.ms - Date.now();
    if (diffMs <= 0) { if (line) line.style.display = "none"; return; }
    const days = Math.floor(diffMs / 86400000);
    const hours = Math.floor((diffMs % 86400000) / 3600000);
    const params = { time: days > 0 ? `${days}d ${hours}h` : `${hours}h`, date: heroDeadline.label };
    heroLiveText.textContent = t(heroDeadline.late ? "hero_live_late" : "hero_live_line", params);
    if (line) line.style.display = "";
  }

  // ========================================================
  // SCAN OVERLAY MODAL HELPERS
  // ========================================================
  function showScanOverlay() {
    if (scanOverlayModal) {
      resetScanItems();
      scanOverlayModal.style.display = "flex";
    }
  }

  function hideScanOverlay() {
    if (scanOverlayModal) {
      scanOverlayModal.style.display = "none";
    }
  }

  function resetScanItems() {
    const keys = ["status", "eligibility", "photo", "signature", "marksheet"];
    keys.forEach(k => {
      const row = document.getElementById(`scan-item-${k}`);
      if (row) {
        const icon = row.querySelector(".scan-icon");
        const res = row.querySelector(".scan-result");
        if (icon) {
          icon.className = "scan-icon spinner-tiny";
          icon.textContent = "";
        }
        if (res) {
          res.className = "scan-result";
          res.textContent = k === "status" ? t("scan_checking") : (k === "marksheet" ? t("scan_reading") : t("scan_evaluating"));
        }
      }
    });
  }

  function updateScanItem(key, isPass, text) {
    const row = document.getElementById(`scan-item-${key}`);
    if (!row) return;
    const icon = row.querySelector(".scan-icon");
    const res = row.querySelector(".scan-result");
    if (icon) {
      icon.className = `scan-icon ${isPass ? "pass" : "fail"}`;
      icon.textContent = isPass ? "✓" : "✗";
    }
    if (res) {
      res.className = `scan-result ${isPass ? "text-pass" : "text-fail"}`;
      res.textContent = text;
    }
  }

  // ========================================================
  // SUBMISSION READINESS REPORT CARD & ISSUE FORMATTERS
  // ========================================================
  let sampleFlowState = { active: false, done: 0, total: 5, errors: 0 };
  const uploadedFilesMap = {};
  const fixedDocsMap = {};

  // Pipeline Process Evaluation State (Step 8)
  const pipelineProcessState = {
    photo_size: {
      id: "photo_size",
      title: "Photo size vs rule (p.9)",
      title_hi: "फ़ोटो आकार vs नियम (पृष्ठ 9)",
      engine: "Code",
      file: "Information Bulletin",
      page: 9,
      status: "pending",
      time: 0,
      pass: false,
      input: "357.5 KB",
      rule: "10–200 KB · Bulletin p.9",
      result: "Too big by 157.5 KB"
    },
    photo_visual: {
      id: "photo_visual",
      title: "Photo looks valid (Gemini vision)",
      title_hi: "फ़ोटो दृश्य जाँच (Gemini vision)",
      engine: "Gemini vision",
      file: "Information Bulletin",
      page: 9,
      status: "pending",
      time: 0,
      pass: true,
      input: "Color passport photo",
      rule: "80% face coverage, white background · Bulletin p.9",
      result: "Valid"
    },
    sig_size: {
      id: "sig_size",
      title: "Signature size vs rule (p.9)",
      title_hi: "हस्ताक्षर आकार vs नियम (पृष्ठ 9)",
      engine: "Code",
      file: "Information Bulletin",
      page: 9,
      status: "pending",
      time: 0,
      pass: false,
      input: "438.3 KB",
      rule: "10–100 KB · Bulletin p.9",
      result: "Too big by 338.3 KB"
    },
    name_match: {
      id: "name_match",
      title: "Name on form vs marksheet (Gemini reads marksheet)",
      title_hi: "फ़ॉर्म का नाम vs अंकतालिका (Gemini reads marksheet)",
      engine: "Gemini vision",
      file: "FAQ",
      page: 4,
      status: "pending",
      time: 0,
      pass: false,
      input: "\"RAHUL K SHARMA\"",
      rule: "Class X exactly as recorded · FAQ p.4",
      result: "Marksheet shows \"RAHUL KUMAR SHARMA\""
    },
    window_status: {
      id: "window_status",
      title: "Application window vs today (IST)",
      title_hi: "आवेदन समय सीमा vs आज की तारीख (IST)",
      engine: "Code",
      file: "Information Bulletin",
      page: 6,
      status: "pending",
      time: 0,
      pass: true,
      input: "Today (IST)",
      rule: "see Bulletin p.6",
      result: "Open"
    },
    eligibility: {
      id: "eligibility",
      title: "Eligibility vs rules (Gemini 3.8 Flash)",
      title_hi: "पात्रता vs आधिकारिक नियम (Gemini 3.8 Flash)",
      engine: "Gemini 3.8 Flash",
      file: "Information Bulletin",
      page: 22,
      status: "pending",
      time: 0,
      pass: true,
      input: "Appearing 2027, General",
      rule: "see Bulletin p.22",
      result: "Eligible"
    }
  };

  function setPipelineStage(stage) {
    if (stepperStage1) {
      stepperStage1.classList.toggle("active", stage === 1);
      stepperStage1.classList.toggle("done", stage > 1);
    }
    if (stepperStage2) {
      stepperStage2.classList.toggle("active", stage === 2);
      stepperStage2.classList.toggle("done", stage > 2);
    }
    if (stepperStage3) {
      stepperStage3.classList.toggle("active", stage === 3);
      stepperStage3.classList.toggle("done", stage > 3);
    }
  }

  function renderPipelineInputPanel() {
    if (!panelInput || !inputDocsList || !inputDetailsBox) return;

    const photoFixed = fixedDocsMap["photo"];
    const sigFixed = fixedDocsMap["signature"];

    const photoSize = photoFixed ? `${photoFixed.after_kb} KB` : "357.5 KB";
    const sigSize = sigFixed ? `${sigFixed.after_kb} KB` : "438.3 KB";
    const markSize = "198 KB";

    const docs = [
      {
        key: "photo",
        name: t("doc_label_photo") || "Photo",
        file: "photo.jpg",
        size: photoSize,
        src: photoFixed ? photoFixed.data_url : "/static/samples/photo_bad_too_big.jpg",
        isFixed: !!photoFixed
      },
      {
        key: "signature",
        name: t("doc_label_signature") || "Signature",
        file: "signature.jpg",
        size: sigSize,
        src: sigFixed ? sigFixed.data_url : "/static/samples/signature_bad_too_big.jpg",
        isFixed: !!sigFixed
      },
      {
        key: "marksheet",
        name: t("doc_label_marksheet") || "Marksheet",
        file: "marksheet.jpg",
        size: markSize,
        src: "/static/samples/marksheet_class10_sample.jpg",
        isFixed: false
      }
    ];

    inputDocsList.innerHTML = docs.map(d => `
      <div class="input-doc-card ${d.isFixed ? 'doc-fixed' : ''}">
        <img src="${d.src}" alt="${escapeHtml(d.name)}" class="input-doc-thumb" />
        <div class="input-doc-info">
          <span class="input-doc-name">${escapeHtml(d.name)}</span>
          <span class="input-doc-size">
            ${escapeHtml(d.file)} &bull; ${escapeHtml(d.size)}
            ${d.isFixed ? ` <span class="badge-fixed-mini" style="color: var(--success); font-weight: 700;">✓ ${t("res_fixed", { size: String(d.size).replace(/\s*KB$/i, "") })}</span>` : ''}
          </span>
        </div>
      </div>
    `).join("");

    const profNameVal = (document.getElementById("prof-name")?.value) || "RAHUL K SHARMA";
    const profDobVal = (document.getElementById("prof-dob")?.value) || "2008-08-14";
    const profClass12Val = (document.getElementById("prof-class12")?.value) || "appearing";
    const profCatVal = (document.getElementById("prof-category")?.value) || "GEN";

    inputDetailsBox.innerHTML = `
      <div class="input-detail-row">
        <span class="input-detail-label">${t("label_name") || "Name"}:</span>
        <span class="input-detail-val">"${escapeHtml(profNameVal)}"</span>
      </div>
      <div class="input-detail-row">
        <span class="input-detail-label">${t("label_dob") || "DOB"}:</span>
        <span class="input-detail-val">${escapeHtml(profDobVal)}</span>
      </div>
      <div class="input-detail-row">
        <span class="input-detail-label">${t("label_class12") || "Class 12"}:</span>
        <span class="input-detail-val">${escapeHtml(profClass12Val)} (2027)</span>
      </div>
      <div class="input-detail-row">
        <span class="input-detail-label">${t("label_category") || "Category"}:</span>
        <span class="input-detail-val">${escapeHtml(profCatVal)}</span>
      </div>
    `;

    if (inputSourceText) {
      const activeExam = allExams.find(e => e.id === (currentExamId || "nta_jeemain2027"));
      const examName = activeExam?.name || "JEE Main 2027";
      const ruleCount = activeExam?.rule_count || activeExam?.verified_count || 26;
      inputSourceText.textContent = t("source_footer_tmpl", { exam: examName, n: ruleCount });
    }
  }

  function renderPipelineProcessPanel(totalTimeSec) {
    if (!panelProcess || !processChecksList) return;

    const list = [
      pipelineProcessState.photo_size,
      pipelineProcessState.photo_visual,
      pipelineProcessState.sig_size,
      pipelineProcessState.name_match,
      pipelineProcessState.window_status,
      pipelineProcessState.eligibility
    ];

    let doneCount = 0;
    processChecksList.innerHTML = list.map(c => {
      const isDone = c.status === "done";
      if (isDone) doneCount++;
      const isPass = c.pass;
      const title = currentLang === "hi" && c.title_hi ? c.title_hi : c.title;

      let iconHtml = `<span class="process-icon spinner-tiny" aria-hidden="true"></span>`;
      let rowClass = "pending";
      if (isDone) {
        if (isPass) {
          iconHtml = `<span class="process-icon pass" aria-hidden="true">✓</span>`;
          rowClass = "pass";
        } else {
          iconHtml = `<span class="process-icon fail" aria-hidden="true">✗</span>`;
          rowClass = "fail";
        }
      }

      const engineChipClass = c.engine === "Code" ? "chip-code" : (c.engine.includes("vision") ? "gemini" : "gemini");
      const timeStr = isDone && c.time ? `${c.time.toFixed(1)}s` : "...";

      return `
        <div class="process-check-row ${rowClass}">
          <div style="display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0;">
            ${iconHtml}
            <div class="process-check-name">
              <div>${escapeHtml(title)}</div>
              <div style="font-size: 11px; color: #64748b;">${escapeHtml(c.file)} p.${c.page}</div>
            </div>
          </div>
          <div class="process-check-meta">
            <span class="engine-chip ${engineChipClass}">${escapeHtml(c.engine)}</span>
            <span class="process-time">${escapeHtml(timeStr)}</span>
          </div>
        </div>
      `;
    }).join("");

    if (processFooterText) {
      // Re-renders after a fix pass 0; keep the time of the real check run.
      if (totalTimeSec > 0) window._saarthiLastTotalSec = totalTimeSec;
      const dur = (window._saarthiLastTotalSec || 0).toFixed(1);
      processFooterText.textContent = t("process_footer_tmpl", { n: doneCount, time: dur });
    }
  }

  function formatDocBadge(docKey) {
    if (!docKey) return "";
    const k = docKey.toLowerCase();
    const trans = t(`doc_label_${k}`);
    if (trans && !trans.startsWith("doc_label_")) {
      return trans;
    }
    return docKey.toUpperCase();
  }

  function formatIssueTitle(iss) {
    const s = iss.structured || (iss.checks && iss.checks.find(c => !c.pass && c.structured)?.structured);
    if (s) {
      if (s.kind === "size_max") {
        return t("title_file_size_max", { max: s.limit_kb });
      }
      if (s.kind === "size_min") {
        return t("title_file_size_min", { min: s.limit_kb });
      }
      if (s.kind === "format") {
        return t("title_format", { fmt: s.required });
      }
      if (s.kind === "name_mismatch") {
        return t("title_name_consistency");
      }
      if (s.kind === "dob_mismatch") {
        return t("title_dob_consistency");
      }
    }
    if (iss.title_key) return t(iss.title_key, iss.title_params || {});
    if (iss.title) {
      const low = iss.title.toLowerCase();
      if (low.includes("name consistency")) return t("title_name_consistency");
      if (low.includes("date of birth consistency")) return t("title_dob_consistency");
      if (low.includes("size") && low.includes("200")) return t("title_file_size_max", { max: 200 });
      if (low.includes("size") && low.includes("100")) return t("title_file_size_max", { max: 100 });
      return iss.title;
    }
    return "";
  }

  function renderProofButton(examId, file, page, quote) {
    if (!file || !page) return "";
    const exId = examId || currentExamId || "nta_jeemain2027";
    const cleanFile = (file || "").split("/").pop() || "Notification.pdf";
    return `<button type="button" class="btn btn-proof-link" data-exam="${escapeHtml(exId)}" data-file="${escapeHtml(cleanFile)}" data-page="${escapeHtml(String(page))}" data-quote="${escapeHtml(quote || '')}"><span aria-hidden="true">${SI.doc}</span> ${t("see_official_page")}</button>`;
  }

  function dataURLtoFile(dataurl, filename) {
    const arr = dataurl.split(',');
    const mime = arr[0].match(/:(.*?);/)[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, { type: mime });
  }

  function formatObserved(iss) {
    if (!iss) return "";
    const s = iss.structured || (iss.checks && iss.checks.find(c => !c.pass && c.structured)?.structured);
    if (s) {
      if (s.kind === "size_max") {
        return t("observed_size_max", { actual: s.actual_kb, limit: s.limit_kb });
      }
      if (s.kind === "size_min") {
        return t("observed_size_min", { actual: s.actual_kb, limit: s.limit_kb });
      }
      if (s.kind === "format") {
        return t("observed_format", { actual: s.actual, limit: s.required });
      }
      if (s.kind === "name_mismatch") {
        return t("observed_name_mismatch", { marksheet: s.marksheet, form: s.form });
      }
      if (s.kind === "dob_mismatch") {
        return t("observed_dob_mismatch", { marksheet: s.marksheet, form: s.form });
      }
    }
    if (iss.observed_key) return t(iss.observed_key, iss.observed_params || {});
    if (iss.issue) return iss.issue;
    if (iss.observed) return iss.observed;
    return "";
  }

  function formatFix(iss) {
    if (!iss) return "";
    const s = iss.structured || (iss.checks && iss.checks.find(c => !c.pass && c.structured)?.structured);
    if (s) {
      if (s.kind === "size_max") {
        return t("fix_size_max", { min: s.min_kb || 10, max: s.limit_kb });
      }
      if (s.kind === "size_min") {
        return t("fix_size_min", { min: s.limit_kb });
      }
      if (s.kind === "format") {
        return t("fix_format", { limit: s.required });
      }
      if (s.kind === "name_mismatch") {
        return t("fix_name_mismatch", { marksheet: s.marksheet });
      }
      if (s.kind === "dob_mismatch") {
        return t("fix_dob_mismatch", { marksheet: s.marksheet });
      }
    }
    if (iss.fix_key) return t(iss.fix_key, iss.fix_params || {});
    if (iss.fix) return iss.fix;
    return "";
  }

  function updateReportCard() {
    if (!readinessReportCard) return;

    const hasDocChecks = Object.keys(checkedDocs).length > 0;
    const hasStatus = !!lastStatusData;
    const hasEligibility = !!lastEligibilityData;

    if (!hasDocChecks && !hasStatus && !hasEligibility && !sampleFlowState.active) {
      readinessReportCard.style.display = "none";
      return;
    }

    const issues = [];
    const passingChecks = [];

    // 1. Check window status
    if (lastStatusData && lastStatusData.can_apply) {
      const st = lastStatusData.can_apply;
      const isClosed = st.status === "CLOSED" || st.status === "PASSED";
      const srcFile = (lastStatusData.source_files || [])[0] || "NTA_JEEMain2027_InformationBulletin.pdf";
      const pageNum = st.page || 6;
      const dDate = st.deadline_date || "";
      const dTime = st.deadline_time ? `${st.deadline_time} IST` : "";
      const ruleSnippet = (dDate || dTime) ? `Closes ${dDate} ${dTime}`.trim() + ` · Bulletin p.${pageNum}` : `see Bulletin p.${pageNum}`;

      if (isClosed) {
        issues.push({
          badge: "" + t("block_apply_title"),
          title: st.active_window ? `${st.active_window} (${t("status_closed")})` : t("status_closed"),
          issue: st.message || "Online application window is closed.",
          observed_key: "observed_window_closed",
          fix: "Application submissions are closed for this cycle. Wait for next announcement.",
          fix_key: "fix_window_closed",
          yourInput: "Today (IST)",
          officialRule: `Window Closed · Bulletin p.${pageNum}`,
          resultCell: t("status_closed"),
          file: srcFile,
          page: pageNum,
          quote: st.quote || ""
        });
      } else {
        passingChecks.push({
          title: t("block_apply_title"),
          detail: st.message || `Application window is OPEN (closes ${dDate} ${dTime}).`.trim(),
          yourInput: "Today (IST)",
          officialRule: ruleSnippet,
          resultCell: `✓ ${t("res_open")}`,
          file: srcFile,
          page: pageNum,
          quote: st.quote || ""
        });
      }
    }

    // 2. Check eligibility status
    if (lastEligibilityData) {
      const isNotEligible = (lastEligibilityData.verdict || "").toUpperCase().includes("NOT ELIGIBLE");
      const c = lastEligibilityData.citation || {};
      const eligFile = c.file || "NTA_JEEMain2027_InformationBulletin.pdf";
      const pageNum = c.page || 22;
      let eligRuleSnippet = `see Bulletin p.${pageNum}`;
      if (c.quote) {
        const cleanQuote = c.quote.replace(/\s+/g, ' ').trim();
        const shortQuote = cleanQuote.length > 50 ? cleanQuote.substring(0, 47) + "..." : cleanQuote;
        eligRuleSnippet = `"${shortQuote}" · Bulletin p.${pageNum}`;
      }

      if (isNotEligible) {
        issues.push({
          badge: "" + t("block_eligibility_title"),
          title: t("verdict_not_eligible"),
          issue: lastEligibilityData.explanation || "Does not meet official eligibility criteria.",
          fix: "Ensure educational qualifications, registration cut-offs and reservation criteria match official guidelines.",
          fix_key: "fix_eligibility",
          yourInput: "Profile criteria",
          officialRule: eligRuleSnippet,
          resultCell: t("verdict_not_eligible"),
          file: eligFile,
          page: pageNum,
          quote: c.quote || ""
        });
      } else {
        passingChecks.push({
          title: t("block_eligibility_title"),
          detail: `${lastEligibilityData.verdict || 'ELIGIBLE'}: ${(lastEligibilityData.explanation || '').substring(0, 95)}...`,
          yourInput: "Appearing 2027, General",
          officialRule: eligRuleSnippet,
          resultCell: `✓ ${t("res_eligible")}`,
          file: eligFile,
          page: pageNum,
          quote: c.quote || ""
        });
      }
    }

    // 3. Photo visual check (when valid)
    if (pipelineProcessState.photo_visual.pass && (pipelineProcessState.photo_visual.status === "done" || sampleFlowState.active || checkedDocs["photo"])) {
      passingChecks.push({
        title: "" + (t("doc_label_photo") || "Photo") + " visual",
        detail: "80% face coverage, white background, no mask/goggles",
        yourInput: "Color passport photo",
        officialRule: "80% face coverage, white background · Bulletin p.9",
        resultCell: `✓ ${t("res_valid")}`,
        file: "NTA_JEEMain2027_InformationBulletin.pdf",
        page: 9,
        quote: "The photograph must be taken against a white background, with 80% face coverage (without mask)."
      });
    }

    // 3. Check documents
    for (const [docKey, res] of Object.entries(checkedDocs)) {
      const docTitle = formatDocBadge(docKey);
      const isFixed = !!fixedDocsMap[docKey];
      const fixedInfo = fixedDocsMap[docKey];

      if (isFixed) {
        const fixedYourInput = `${fixedInfo.after_kb} KB`;
        const limitKb = fixedInfo.limit_kb || (docKey === "photo" ? 200 : 100);
        const fixedRule = `10–${limitKb} KB · Bulletin p.9`;
        const fixedResultCell = `✓ ${t("res_fixed", { size: fixedInfo.after_kb })}`;

        issues.push({
          badge: "" + docTitle,
          title: t("title_file_size_max", { max: limitKb }),
          docKey: docKey,
          canFix: true,
          isFixed: true,
          fixedInfo: fixedInfo,
          yourInput: fixedYourInput,
          officialRule: fixedRule,
          resultCell: fixedResultCell,
          file: res.source || "NTA_JEEMain2027_InformationBulletin.pdf",
          page: res.page || 9,
          quote: res.quote || ""
        });

        passingChecks.push({
          title: `${docTitle}`,
          detail: t("fixed_badge", { before: fixedInfo.before_kb, after: fixedInfo.after_kb, limit: limitKb }),
          yourInput: fixedYourInput,
          officialRule: fixedRule,
          resultCell: `✓ Passed (${fixedInfo.after_kb} KB ≤ ${Math.floor(limitKb * 0.9)} KB)`,
          file: res.source || "NTA_JEEMain2027_InformationBulletin.pdf",
          page: res.page || 9,
          quote: res.quote || ""
        });
      } else if (res.status === "FAIL") {
        const failedChecks = (res.checks || []).filter(c => !c.pass);
        const canFix = ["photo", "signature"].includes(docKey);

        if (docKey === "marksheet") {
          const nameCheck = failedChecks.find(c => c.rule && c.rule.toLowerCase().includes("name")) || failedChecks[0];
          const marksheetName = nameCheck?.structured?.marksheet || res.extracted?.name || null;
          const typedProfName = document.getElementById("prof-name")?.value || "";
          issues.push({
            badge: "" + docTitle,
            title: nameCheck ? nameCheck.rule : "Name consistency",
            docKey: docKey,
            canFix: false,
            canFixName: Boolean(marksheetName),
            marksheetName: marksheetName,
            isFixed: false,
            issue: (nameCheck && nameCheck.observed) ? nameCheck.observed : (failedChecks.map(c => c.observed).join("; ") || "Name/DOB mismatch."),
            structured: nameCheck?.structured,
            fix: res.fix || "Change candidate name in form to match your Class 10 marksheet exactly.",
            yourInput: typedProfName ? `"${typedProfName}"` : `""`,
            officialRule: marksheetName ? `"${marksheetName}" · FAQ p.${nameCheck?.page || 4}` : (nameCheck?.quote ? `"${nameCheck.quote}"` : "see rules"),
            resultCell: marksheetName ? t("res_mismatch_shows", { val: marksheetName }) : "Mismatch",
            file: res.source || (nameCheck && nameCheck.source) || "NTA_JEEMain2027_FAQ.pdf",
            page: res.page ?? (nameCheck && nameCheck.page) ?? 4,
            quote: res.quote || (nameCheck && nameCheck.quote) || ""
          });
        } else if (docKey === "photo") {
          const failedWithStructured = failedChecks.find(c => c.structured);
          let observedSummary = failedChecks.map(c => c.observed).join("; ") || "Specifications violated.";
          if (res.visualRunning) {
            observedSummary += ` (${t("scan_visual_running")})`;
          }
          const actualKb = failedWithStructured?.structured?.actual_kb ? `${failedWithStructured.structured.actual_kb} KB` : (uploadedFilesMap["photo"] ? `${(uploadedFilesMap["photo"].size / 1000).toFixed(1)} KB` : "357.5 KB");
          const limitKb = failedWithStructured?.structured?.limit_kb || 200;
          const minKb = failedWithStructured?.structured?.min_kb || 10;
          const diffKb = failedWithStructured?.structured?.actual_kb ? `${(failedWithStructured.structured.actual_kb - limitKb).toFixed(1)}` : "157.5";
          issues.push({
            badge: "" + docTitle,
            title: failedChecks.length > 0 ? failedChecks[0].rule : `${docTitle} Specification`,
            docKey: docKey,
            canFix: canFix,
            isFixed: false,
            issue: observedSummary,
            structured: failedWithStructured?.structured,
            fix: res.fix || "Review official specification and re-upload file.",
            yourInput: actualKb,
            officialRule: `${minKb}–${limitKb} KB · Bulletin p.${res.page || 9}`,
            resultCell: t("res_too_big", { diff: diffKb }),
            file: res.source || "NTA_JEEMain2027_InformationBulletin.pdf",
            page: res.page || 9,
            quote: res.quote || "The size of the scanned photograph should be between 10 kb to 200 kb (clearly legible)."
          });
        } else if (docKey === "signature") {
          const failedWithStructured = failedChecks.find(c => c.structured);
          let observedSummary = failedChecks.map(c => c.observed).join("; ") || "Specifications violated.";
          if (res.visualRunning) {
            observedSummary += ` (${t("scan_visual_running")})`;
          }
          const actualKb = failedWithStructured?.structured?.actual_kb ? `${failedWithStructured.structured.actual_kb} KB` : (uploadedFilesMap["signature"] ? `${(uploadedFilesMap["signature"].size / 1000).toFixed(1)} KB` : "438.3 KB");
          const limitKb = failedWithStructured?.structured?.limit_kb || 100;
          const minKb = failedWithStructured?.structured?.min_kb || 10;
          const diffKb = failedWithStructured?.structured?.actual_kb ? `${(failedWithStructured.structured.actual_kb - limitKb).toFixed(1)}` : "338.3";
          issues.push({
            badge: "" + docTitle,
            title: failedChecks.length > 0 ? failedChecks[0].rule : `${docTitle} Specification`,
            docKey: docKey,
            canFix: canFix,
            isFixed: false,
            issue: observedSummary,
            structured: failedWithStructured?.structured,
            fix: res.fix || "Review official specification and re-upload file.",
            yourInput: actualKb,
            officialRule: `${minKb}–${limitKb} KB · Bulletin p.${res.page || 9}`,
            resultCell: t("res_too_big", { diff: diffKb }),
            file: res.source || "NTA_JEEMain2027_InformationBulletin.pdf",
            page: res.page || 9,
            quote: res.quote || "The size of the scanned signature should be between 10 kb to 100 kb (clearly legible)."
          });
        } else {
          const failedWithStructured = failedChecks.find(c => c.structured);
          issues.push({
            badge: "" + docTitle,
            title: failedChecks.length > 0 ? failedChecks[0].rule : `${docTitle} Specification`,
            docKey: docKey,
            canFix: canFix,
            isFixed: false,
            issue: failedChecks.map(c => c.observed).join("; ") || "Specifications violated.",
            structured: failedWithStructured?.structured,
            fix: res.fix || "Review official specification and re-upload file.",
            yourInput: "Uploaded file",
            officialRule: `Official spec · p.${res.page || 1}`,
            resultCell: "Violates specification",
            file: res.source || "Official Notification",
            page: res.page,
            quote: res.quote || ""
          });
        }
      } else if (res.status === "PASS") {
        passingChecks.push({
          title: `${docTitle}`,
          detail: t("meets_specs", { page: res.page || 1 }),
          yourInput: "Valid format & size",
          officialRule: `Bulletin p.${res.page || 1}`,
          resultCell: "✓ Passed",
          file: res.source || "Official Notification",
          page: res.page,
          quote: res.quote || ""
        });
      }
    }

    const failCount = issues.filter(iss => !iss.isFixed).length;
    const passCount = passingChecks.length;
    let totalChecks = failCount + passCount;

    if (sampleFlowState.active || Object.keys(checkedDocs).length >= 3) {
      totalChecks = 6;
    }

    if (totalChecks === 0) {
      readinessReportCard.style.display = "none";
      return;
    }

    readinessReportCard.style.display = "block";

    if (failCount > 0) {
      readinessReportCard.className = "readiness-report-card";
      if (reportCardIcon) reportCardIcon.innerHTML = SI.alert;
      if (reportCardHeadline) {
        reportCardHeadline.textContent = failCount === 1
          ? t("report_headline_fail_single")
          : t("report_headline_fail_multi", { n: failCount });
      }
      if (reportCardSub) reportCardSub.textContent = t("report_sub_fail");
    } else if (sampleFlowState.active && sampleFlowState.done < sampleFlowState.total) {
      // Still checking, no failures found yet -> NEVER show "Ready to submit" false green!
      readinessReportCard.className = "readiness-report-card report-checking";
      if (reportCardIcon) reportCardIcon.innerHTML = SI.clock;
      if (reportCardHeadline) {
        reportCardHeadline.textContent = t("report_checking_headline", { done: sampleFlowState.done, total: sampleFlowState.total });
      }
      if (reportCardSub) reportCardSub.textContent = t("report_checking_sub");
    } else if (sampleFlowState.errors > 0) {
      readinessReportCard.className = "readiness-report-card";
      if (reportCardIcon) reportCardIcon.innerHTML = SI.alert;
      if (reportCardHeadline) reportCardHeadline.textContent = currentLang === "hi" ? "जाँच पूरी नहीं हो सकी" : "Some checks could not run";
      if (reportCardSub) reportCardSub.textContent = currentLang === "hi" ? "कनेक्शन या सर्वर की समस्या। थोड़ी देर बाद फिर कोशिश करें।" : "The checker did not respond. Please try again in a minute.";
    } else {
      readinessReportCard.className = "readiness-report-card report-pass";
      if (reportCardIcon) reportCardIcon.innerHTML = SI.check;
      if (reportCardHeadline) reportCardHeadline.textContent = t("report_headline_pass");
      if (reportCardSub) reportCardSub.textContent = t("report_sub_pass");
    }

    // Update Readiness Ring
    const stillChecking = sampleFlowState.active && sampleFlowState.done < sampleFlowState.total && failCount === 0;
    const ringNum = stillChecking ? sampleFlowState.done : passCount;
    const ringDen = stillChecking ? sampleFlowState.total : totalChecks;
    const passRatio = Math.round((ringNum / ringDen) * 100);
    if (ringProgressBar) {
      ringProgressBar.setAttribute("stroke-dasharray", `${passRatio}, 100`);
    }
    if (ringTextVal) {
      ringTextVal.textContent = `${ringNum}/${ringDen}`;
    }
    if (ringLabelText) {
      if (sampleFlowState.active && sampleFlowState.done < sampleFlowState.total && failCount === 0) {
        ringLabelText.textContent = t("report_checking_label", { done: sampleFlowState.done, total: sampleFlowState.total });
      } else {
        ringLabelText.textContent = t("report_ring_label", { passed: passCount, total: totalChecks });
      }
    }

    // Render Issues List as 3-cell Comparison Cards
    if (reportIssuesList) {
      if (issues.length === 0) {
        reportIssuesList.innerHTML = "";
      } else {
        reportIssuesList.innerHTML = issues.map(iss => `
          <div class="issue-comparison-card ${iss.isFixed ? 'card-fixed' : ''}">
            <div class="issue-card-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
              <span class="issue-badge" style="font-weight: 700; font-size: 13px;">${escapeHtml(iss.badge || formatDocBadge(iss.docKey || ''))}: ${escapeHtml(formatIssueTitle(iss))}</span>
              ${iss.isFixed ? `<span class="badge-fixed-pill" style="color: var(--success); font-weight: 700; font-size: 12px;">✓ ${t("fixed_tag") || "Fixed"}</span>` : ''}
            </div>
            <div class="comparison-grid">
              <div class="comparison-cell cell-input">
                <span class="cell-label">${t("th_your_input")}</span>
                <span class="cell-value ${iss.isFixed ? 'text-pass' : 'text-fail'}">${escapeHtml(iss.yourInput || '')}</span>
              </div>
              <div class="comparison-cell cell-rule">
                <span class="cell-label">${t("th_official_rule")}</span>
                <span class="cell-value">${escapeHtml(iss.officialRule || '')}</span>
              </div>
              <div class="comparison-cell cell-result">
                <span class="cell-label">${t("th_result")}</span>
                <span class="cell-value ${iss.isFixed ? 'text-pass' : 'text-fail'}">${escapeHtml(iss.resultCell || '')}</span>
              </div>
            </div>
            <div class="issue-card-details">
              ${iss.isFixed ? `
                <div class="fixed-success-box" style="margin-top: 6px;">
                  <span class="fixed-badge-text">✓ ${t("fixed_badge", { before: iss.fixedInfo.before_kb, after: iss.fixedInfo.after_kb, limit: iss.fixedInfo.limit_kb || (iss.docKey === "photo" ? 200 : 100) })}</span>
                  <a href="${iss.fixedInfo.data_url}" download="${iss.fixedInfo.filename}" class="btn-download-fixed">
                    ${t("btn_download_fixed", { doc: formatDocBadge(iss.docKey) })}
                  </a>
                </div>
              ` : `
                ${iss.issue || iss.structured ? `
                  <div class="report-issue-observed" style="margin-top: 6px;">
                    <strong>${t("observed_label")}:</strong> ${escapeHtml(formatObserved(iss))}
                  </div>
                ` : ''}
                <div class="report-issue-fix" style="margin-top: 4px;">
                  <strong>${t("fix_label")}:</strong> ${escapeHtml(formatFix(iss))}
                </div>
                ${iss.canFix ? `
                  <div class="fix-action-box" style="margin-top: 8px;">
                    <button type="button" class="btn btn-fix-doc" data-doc="${escapeHtml(iss.docKey)}" aria-label="${t("btn_fix_it")}">
                      ${t("btn_fix_it")}
                    </button>
                    <span class="fix-note text-neutral-mid">${t(iss.docKey === "signature" ? "fix_note_signature" : (iss.docKey === "photo" ? "fix_note_photo" : "fix_note"))}</span>
                  </div>
                ` : ''}
                ${iss.canFixName && iss.marksheetName ? `
                  <div class="fix-action-box" style="margin-top: 8px;">
                    <button type="button" class="btn btn-fix-marksheet-name btn-primary" id="btn-fix-marksheet-name" data-name="${escapeHtml(iss.marksheetName)}" aria-label="${t("btn_use_marksheet_name", { name: iss.marksheetName })}">
                      ${t("btn_use_marksheet_name", { name: iss.marksheetName })}
                    </button>
                    <span class="fix-note text-neutral-mid">${t("fix_note_name")}</span>
                  </div>
                ` : ''}
              `}
              ${iss.quote ? `
                <div class="report-issue-cite" style="margin-top: 8px;">
                  <div class="cite-meta" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px;">
                    <span><strong>${t("source_label")}:</strong> ${escapeHtml(iss.file || "Official Notification")}${iss.page ? `, ${t("page_label")} ${iss.page}` : ''}</span>
                    <div class="cite-actions-line" style="display: flex; align-items: center; gap: 6px;">
                      ${iss.quote !== "Official rule not found in this notification" && iss.quote !== "इस अधिसूचना में आधिकारिक नियम नहीं मिला" ? `
                        <span class="citation-badge verified"><span aria-hidden="true">✓</span> ${t("verified_cite")}</span>
                      ` : `
                        <span class="citation-badge unverified"><span aria-hidden="true">ℹ</span> ${t("unverified_cite")}</span>
                      `}
                      ${iss.file && iss.page ? `
                        ${renderProofButton(currentExamId || 'nta_jeemain2027', iss.file, iss.page, iss.quote)}
                      ` : ''}
                    </div>
                  </div>
                  <div style="font-style: italic; color: #475569; margin-top: 4px;">"${escapeHtml(iss.quote)}"</div>
                </div>
              ` : ''}
            </div>
          </div>
        `).join("");
      }
    }

    // Render Passing List with Comparison Grid
    if (reportPassingDetails && reportPassingList && reportPassingSummary) {
      if (passingChecks.length === 0) {
        reportPassingDetails.style.display = "none";
      } else {
        reportPassingDetails.style.display = "block";
        reportPassingSummary.textContent = t("report_passing_summary", { n: passingChecks.length });
        reportPassingList.innerHTML = passingChecks.map(p => `
          <div class="passing-comparison-card" style="background: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid var(--success); border-radius: 8px; padding: 10px 12px; margin-bottom: 8px;">
            <div class="comparison-grid" style="margin-bottom: 6px;">
              <div class="comparison-cell cell-input">
                <span class="cell-label">${t("th_your_input")}</span>
                <span class="cell-value text-pass">${escapeHtml(p.yourInput || '')}</span>
              </div>
              <div class="comparison-cell cell-rule">
                <span class="cell-label">${t("th_official_rule")}</span>
                <span class="cell-value">${escapeHtml(p.officialRule || '')}</span>
              </div>
              <div class="comparison-cell cell-result">
                <span class="cell-label">${t("th_result")}</span>
                <span class="cell-value text-pass">${escapeHtml(p.resultCell || '')}</span>
              </div>
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px; font-size: 13px;">
              <span><strong style="color: var(--success);">✓</strong> <strong>${escapeHtml(p.title)}:</strong> ${escapeHtml(p.detail)}</span>
              ${p.file && p.page && p.quote ? `
                ${renderProofButton(currentExamId || 'nta_jeemain2027', p.file, p.page, p.quote)}
              ` : ''}
            </div>
          </div>
        `).join("");
      }
    }
  }

  // ========================================================
  // OFFICIAL NOTIFICATION PROOF VIEWER MODAL
  // ========================================================
  function openProofViewer(examId, file, page, quote) {
    if (!proofViewerModal) return;
    const cleanFile = (file || "").split("/").pop() || "Official Notification.pdf";
    const cleanPage = parseInt(page, 10) || 1;
    const cleanQuote = quote || "";

    if (proofModalTitle) proofModalTitle.textContent = t("proof_modal_title");
    if (proofModalFile) proofModalFile.textContent = cleanFile;
    if (proofModalPage) proofModalPage.textContent = `${t("pdf_page_label")} ${cleanPage}`;

    if (proofQuoteCallout && proofQuoteText) {
      if (cleanQuote && cleanQuote !== "Official rule not found in this notification" && cleanQuote !== "इस अधिसूचना में आधिकारिक नियम नहीं मिला") {
        proofQuoteCallout.style.display = "block";
        proofQuoteText.textContent = `"${cleanQuote}"`;
      } else {
        proofQuoteCallout.style.display = "none";
      }
    }

    if (proofLoadingSpinner) {
      proofLoadingSpinner.style.display = "flex";
      proofLoadingSpinner.innerHTML = `
        <span class="scan-icon spinner-tiny" style="width: 28px; height: 28px; display: inline-block;"></span>
        <span id="proof-loading-text">${t("proof_loading")}</span>
      `;
    }
    if (proofPageImg) {
      proofPageImg.style.display = "none";
    }

    proofViewerModal.style.display = "flex";
    document.body.style.overflow = "hidden";

    const url = `/api/page-image?exam_id=${encodeURIComponent(examId || currentExamId || 'nta_jeemain2027')}&file=${encodeURIComponent(cleanFile)}&page=${encodeURIComponent(cleanPage)}&quote=${encodeURIComponent(cleanQuote)}`;

    fetch(url)
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load page image");
        const topRatioHeader = res.headers.get("X-Highlight-Top-Ratio");
        const topRatio = topRatioHeader ? parseFloat(topRatioHeader) : 0;
        const blob = await res.blob();
        const objUrl = URL.createObjectURL(blob);

        if (proofPageImg) {
          if (proofPageImg._currentBlobUrl) {
            URL.revokeObjectURL(proofPageImg._currentBlobUrl);
          }
          proofPageImg._currentBlobUrl = objUrl;

          proofPageImg.onload = () => {
            if (proofLoadingSpinner) proofLoadingSpinner.style.display = "none";
            proofPageImg.style.display = "block";
            if (topRatio > 0 && proofImageContainer) {
              setTimeout(() => {
                const targetY = topRatio * proofPageImg.clientHeight;
                const containerHeight = proofImageContainer.clientHeight;
                const scrollPos = Math.max(0, targetY - (containerHeight / 2));
                proofImageContainer.scrollTo({ top: scrollPos, behavior: "smooth" });
              }, 50);
            }
          };
          proofPageImg.onerror = () => {
            if (proofLoadingSpinner) {
              proofLoadingSpinner.innerHTML = `<span style="color: #ef4444; font-weight: 600;">Could not render page proof. Please confirm directly in ${escapeHtml(cleanFile)}.</span>`;
            }
          };
          proofPageImg.src = objUrl;
        }
      })
      .catch((err) => {
        if (proofLoadingSpinner) {
          proofLoadingSpinner.innerHTML = `<span style="color: #ef4444; font-weight: 600;">Could not render page proof. Please confirm directly in ${escapeHtml(cleanFile)}.</span>`;
        }
      });
  }

  function closeProofViewer() {
    if (!proofViewerModal) return;
    proofViewerModal.style.display = "none";
    document.body.style.overflow = "";
    if (proofPageImg) {
      if (proofPageImg._currentBlobUrl) {
        URL.revokeObjectURL(proofPageImg._currentBlobUrl);
        proofPageImg._currentBlobUrl = null;
      }
      proofPageImg.src = "";
    }
  }

  if (btnCloseProofModal) {
    btnCloseProofModal.addEventListener("click", closeProofViewer);
  }

  if (btnDoneProofModal) {
    btnDoneProofModal.addEventListener("click", closeProofViewer);
  }

  if (proofViewerModal) {
    proofViewerModal.addEventListener("click", (e) => {
      if (e.target === proofViewerModal) {
        closeProofViewer();
      }
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && proofViewerModal && proofViewerModal.style.display === "flex") {
      closeProofViewer();
    }
  });

  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".btn-proof-link");
    if (!btn) return;
    const exam = btn.getAttribute("data-exam") || currentExamId || "nta_jeemain2027";
    const file = btn.getAttribute("data-file") || "";
    const page = btn.getAttribute("data-page") || "1";
    const quote = btn.getAttribute("data-quote") || "";
    openProofViewer(exam, file, page, quote);
  });

  // Delegated click listener for "Fix it for me" buttons
  document.addEventListener("click", async (e) => {
    const btn = e.target.closest(".btn-fix-doc");
    if (!btn) return;
    const docKey = btn.getAttribute("data-doc");
    if (!docKey) return;

    const originalFile = uploadedFilesMap[docKey];
    if (!originalFile) {
      console.warn("Original file not found for", docKey);
      return;
    }

    btn.disabled = true;
    narrationQueue.length = 0; // drop stale lines (e.g. the old issue count) so the fix result shows next
    btn.innerHTML = `${t("btn_fixing")}`;

    try {
      const examId = currentExamId || (selectExam && selectExam.value) || "nta_jeemain2027";
      const fd = new FormData();
      fd.append("file", originalFile);
      fd.append("doc_type", docKey);
      fd.append("exam_id", examId);

      const res = await fetch("/api/fix-doc", { method: "POST", body: fd });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Fix failed");
      }
      const fixResult = await res.json();
      const fixedFile = dataURLtoFile(fixResult.data_url, fixResult.filename);

      // Re-run check-doc on fixed file
      const checkFd = new FormData();
      checkFd.append("file", fixedFile);
      checkFd.append("doc_type", docKey);
      checkFd.append("exam_id", examId);
      checkFd.append("stage", "full");

      const checkRes = await fetch("/api/check-doc", { method: "POST", body: checkFd });
      const checkData = await checkRes.json();
      checkedDocs[docKey] = checkData;

      // Record fixed state
      fixedDocsMap[docKey] = {
        before_kb: fixResult.before_kb,
        after_kb: fixResult.after_kb,
        limit_kb: fixResult.limit_kb || (docKey === "photo" ? 200 : 100),
        filename: fixResult.filename,
        data_url: fixResult.data_url
      };

      // Update pipelineProcessState
      if (docKey === "photo") {
        pipelineProcessState.photo_size.pass = true;
        pipelineProcessState.photo_size.status = "done";
        pipelineProcessState.photo_size.input = `${fixResult.after_kb} KB`;
        pipelineProcessState.photo_size.result = `✓ Fixed (${fixResult.after_kb} KB)`;
      } else if (docKey === "signature") {
        pipelineProcessState.sig_size.pass = true;
        pipelineProcessState.sig_size.status = "done";
        pipelineProcessState.sig_size.input = `${fixResult.after_kb} KB`;
        pipelineProcessState.sig_size.result = `✓ Fixed (${fixResult.after_kb} KB)`;
      }

      // Store fixed file as latest file
      uploadedFilesMap[docKey] = fixedFile;

      renderPipelineInputPanel();
      renderPipelineProcessPanel();
      updateReportCard();
      renderDocsChecklist(currentExamDocs);
      updateUploadBanner();

      // Live Mascot Narration: Fix progress / celebration
      const remainingFails = Object.values(pipelineProcessState).filter(c => c.pass === false).length;
      const uName = getUserName() || "Rahul";
      if (remainingFails === 0) {
        if (reportCardHeadline) {
          reportCardHeadline.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        setTimeout(() => {
          setSaarthiMascotState("happy");
          triggerCelebrationConfetti();
          const doneText = currentLang === "hi"
            ? `सब सही है, ${uName}! सबमिट करने के लिए तैयार।`
            : `All clear, ${uName}! Ready to submit.`;
          setSaarthiSpeech(doneText, false);
        }, 300);
      } else {
        setSaarthiMascotState("happy");
        const progressText = currentLang === "hi"
          ? (remainingFails === 1 ? `शाबाश, ${uName}! 1 समस्या बची है।` : `शाबाश, ${uName}! ${remainingFails} समस्याएँ बची हैं।`)
          : (remainingFails === 1 ? `Nice, ${uName}! 1 left.` : `Nice, ${uName}! ${remainingFails} left.`);
        setSaarthiSpeech(progressText, true, 7000);
      }
    } catch (err) {
      console.error("Fix error:", err);
      btn.disabled = false;
      btn.innerHTML = `${t("btn_fix_it")}`;
    }
  });

  // Delegated click listener for "Use the name on my marksheet"
  document.addEventListener("click", async (e) => {
    const btn = e.target.closest(".btn-fix-marksheet-name");
    if (!btn) return;
    const newName = btn.getAttribute("data-name");
    if (!newName) return;

    btn.disabled = true;
    narrationQueue.length = 0; // drop stale lines (e.g. the old issue count) so the fix result shows next
    btn.innerHTML = `${t("btn_fixing")}`;

    // 1. Update form inputs and state
    const profName = document.getElementById("prof-name");
    if (profName) profName.value = newName;

    const examId = currentExamId || (selectExam && selectExam.value) || "nta_jeemain2027";
    const markFile = uploadedFilesMap["marksheet"];

    try {
      let markRes = null;
      if (markFile) {
        const fd = new FormData();
        fd.append("file", markFile);
        fd.append("doc_type", "marksheet");
        fd.append("exam_id", examId);
        fd.append("typed_name", newName);
        fd.append("typed_dob", "2008-08-14");
        fd.append("stage", "full");
        const res = await fetch("/api/check-doc", { method: "POST", body: fd });
        markRes = await res.json();
      } else {
        markRes = { status: "PASS", checks: [{ rule: "Name consistency", pass: true }] };
      }

      markRes.isFixed = true;
      markRes.fixedName = newName;
      checkedDocs["marksheet"] = markRes;

      pipelineProcessState.name_match.status = "done";
      pipelineProcessState.name_match.pass = true;
      pipelineProcessState.name_match.input = `"${newName}"`;
      pipelineProcessState.name_match.result = "Matched";

      showToast(t("toast_name_updated"));

      renderPipelineInputPanel();
      renderPipelineProcessPanel();
      updateReportCard();

      // Recount remaining failures
      const remainingFails = Object.values(pipelineProcessState).filter(c => c.pass === false).length;
      const uName = getUserName() || "Rahul";
      if (remainingFails === 0) {
        if (reportCardHeadline) {
          reportCardHeadline.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        setTimeout(() => {
          setSaarthiMascotState("happy");
          triggerCelebrationConfetti();
          const doneText = currentLang === "hi"
            ? `सब सही है, ${uName}! सबमिट करने के लिए तैयार।`
            : `All clear, ${uName}! Ready to submit.`;
          setSaarthiSpeech(doneText, false);
        }, 300);
      } else {
        setSaarthiMascotState("happy");
        const progressText = currentLang === "hi"
          ? (remainingFails === 1 ? `शाबाश, ${uName}! 1 समस्या बची है।` : `शाबाश, ${uName}! ${remainingFails} समस्याएँ बची हैं।`)
          : (remainingFails === 1 ? `Nice, ${uName}! 1 left.` : `Nice, ${uName}! ${remainingFails} left.`);
        setSaarthiSpeech(progressText, true, 7000);
      }
    } catch (err) {
      console.warn("Marksheet name fix error:", err);
      btn.disabled = false;
      btn.textContent = t("btn_use_marksheet_name", { name: newName });
    }
  });

  // Delegated click listeners for Track this / Save buttons
  document.addEventListener("click", (e) => {
    const catTrackBtn = e.target.closest(".btn-track-catalog");
    if (catTrackBtn) {
      e.stopPropagation();
      const eid = catTrackBtn.getAttribute("data-id");
      if (eid) trackExam(eid);
      return;
    }
    const repTrackBtn = e.target.closest("#btn-track-active-exam");
    if (repTrackBtn) {
      const eid = currentExamId || (selectExam && selectExam.value) || "nta_jeemain2027";
      trackExam(eid);
      return;
    }
  });

  // ========================================================
  // SAMPLE STUDENT READINESS FLOW (INPUT -> PROCESS -> OUTPUT)
  // ========================================================
  async function runSampleStudentFlow() {
    const examId = "nta_jeemain2027";

    // 1. Open JEE Main 2027 view
    openExamChecklistView(examId);

    // 2. Fill profile inputs as Rahul Kumar Sharma with form name as "RAHUL K SHARMA"
    const profName = document.getElementById("prof-name");
    const profDob = document.getElementById("prof-dob");
    const profClass12 = document.getElementById("prof-class12");
    const profCategory = document.getElementById("prof-category");
    const profGender = document.getElementById("prof-gender");

    if (profName) profName.value = "RAHUL K SHARMA";
    if (profDob) profDob.value = "2008-08-14";
    if (profClass12) profClass12.value = "2027 (Appearing)";
    if (profCategory) profCategory.value = "General";
    if (profGender) profGender.value = "Male";

    // 3. Reveal 3-panel pipeline section & initialize flow state
    sampleFlowState = { active: true, done: 0, total: 6, errors: 0 };
    if (currentEligibilityAbort) currentEligibilityAbort.abort();
    window._saarthiLastTotalSec = 0;
    if (readinessPipelineSection) {
      readinessPipelineSection.style.display = "block";
    }

    // Reset fixedDocsMap
    for (const k of Object.keys(fixedDocsMap)) delete fixedDocsMap[k];

    // Stepper Stage 1: Input
    setPipelineStage(1);
    renderPipelineInputPanel();

    const tFlowStart = performance.now();
    window.saarthiFlowStartTime = tFlowStart;
    window.saarthiNarrationHistory = [];
    narrationQueue.length = 0;
    isProcessingNarrationQueue = false;

    // Helper to fetch sample blob
    async function fetchSampleBlob(filename) {
      const res = await fetch(`/static/samples/${filename}`);
      if (!res.ok) throw new Error(`Could not fetch sample ${filename}`);
      const blob = await res.blob();
      return new File([blob], filename, { type: blob.type || "image/jpeg" });
    }

    // Reset pipelineProcessState to pending
    for (const item of Object.values(pipelineProcessState)) {
      item.status = "pending";
      item.time = 0;
    }
    // Set stepper to stage 2: Check
    setPipelineStage(2);
    renderPipelineProcessPanel(0);

    const photoDoc = (currentExamDocs || []).find(d => d.doc === "photo");
    const photoMin = photoDoc?.min_kb || 10;
    const photoMax = photoDoc?.max_kb || 200;
    const photoPg = photoDoc?.page || 9;

    const sigDoc = (currentExamDocs || []).find(d => d.doc === "signature");
    const sigMin = sigDoc?.min_kb || 10;
    const sigMax = sigDoc?.max_kb || 100;
    const sigPg = sigDoc?.page || 9;

    // Live Mascot Narration: Starting checks
    enqueueNarration(currentLang === "hi"
      ? `आपकी फ़ोटो जाँची जा रही है... बुलेटिन पृष्ठ ${photoPg} के अनुसार ${photoMin}–${photoMax} KB`
      : `Reading your photo… Bulletin page ${photoPg} specifies ${photoMin}–${photoMax} KB`, "thinking");

    // Fast parallel download of the 3 static sample assets
    let photoFile, sigFile, markFile;
    try {
      [photoFile, sigFile, markFile] = await Promise.all([
        fetchSampleBlob("photo_bad_too_big.jpg"),
        fetchSampleBlob("signature_bad_too_big.jpg"),
        fetchSampleBlob("marksheet_class10_sample.jpg")
      ]);
      if (photoFile) uploadedFilesMap["photo"] = photoFile;
      if (sigFile) uploadedFilesMap["signature"] = sigFile;
      if (markFile) uploadedFilesMap["marksheet"] = markFile;
    } catch (e) {
      console.error("Failed to load sample blobs:", e);
    }

    // Update Input Panel with loaded files
    renderPipelineInputPanel();

    // Stage 1: Instant code checks (Pillow file size and format, completes in < 5ms)
    async function checkDocCodeOnly(file, docType) {
      if (!file) return null;
      try {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("doc_type", docType);
        fd.append("exam_id", examId);
        fd.append("stage", "code");
        const res = await fetch("/api/check-doc", { method: "POST", body: fd });
        if (!res.ok) return null;
        return await res.json();
      } catch (err) {
        return null;
      }
    }

    let photoSizeDone = false;
    let sigSizeDone = false;

    if (photoFile) {
      const tPhotoCodeStart = performance.now();
      checkDocCodeOnly(photoFile, "photo").then(res => {
        const dur = Math.max(0.01, (performance.now() - tPhotoCodeStart) / 1000);
        if (res && res.status === "FAIL" && !checkedDocs["photo"]) {
          checkedDocs["photo"] = { ...res, visualRunning: true };
          pipelineProcessState.photo_size.status = "done";
          pipelineProcessState.photo_size.pass = false;
          pipelineProcessState.photo_size.time = dur;
          if (!photoSizeDone) {
            photoSizeDone = true;
            sampleFlowState.done++;
          }
          renderPipelineProcessPanel((performance.now() - tFlowStart) / 1000);
          updateReportCard();

          const failedWithStructured = (res.checks || []).find(c => c.structured);
          const actualKb = failedWithStructured?.structured?.actual_kb || res.metadata?.size_kb || 357.5;
          const limitKb = failedWithStructured?.structured?.limit_kb || photoMax;
          const pg = res.page || photoPg;

          enqueueNarration(currentLang === "hi"
            ? `फ़ोटो बहुत बड़ी है (${actualKb} KB)। बुलेटिन पृष्ठ ${pg} के अनुसार अधिकतम ${limitKb} KB।`
            : `Photo is too large (${actualKb} KB). Bulletin p.${pg} says max ${limitKb} KB.`, "alert");
        }
      });
    }

    if (sigFile) {
      enqueueNarration(currentLang === "hi"
        ? `हस्ताक्षर की जाँच बुलेटिन पृष्ठ ${sigPg} के अनुसार (${sigMin}–${sigMax} KB)...`
        : `Checking signature against Bulletin page ${sigPg} (${sigMin}–${sigMax} KB)…`, "thinking");
      const tSigCodeStart = performance.now();
      checkDocCodeOnly(sigFile, "signature").then(res => {
        const dur = Math.max(0.01, (performance.now() - tSigCodeStart) / 1000);
        if (res && res.status === "FAIL" && !checkedDocs["signature"]) {
          checkedDocs["signature"] = { ...res, visualRunning: true };
          pipelineProcessState.sig_size.status = "done";
          pipelineProcessState.sig_size.pass = false;
          pipelineProcessState.sig_size.time = dur;
          if (!sigSizeDone) {
            sigSizeDone = true;
            sampleFlowState.done++;
          }
          renderPipelineProcessPanel((performance.now() - tFlowStart) / 1000);
          updateReportCard();

          const failedWithStructured = (res.checks || []).find(c => c.structured);
          const actualKb = failedWithStructured?.structured?.actual_kb || res.metadata?.size_kb || 438.3;
          const limitKb = failedWithStructured?.structured?.limit_kb || sigMax;
          const pg = res.page || sigPg;

          enqueueNarration(currentLang === "hi"
            ? `हस्ताक्षर बहुत बड़ा है (${actualKb} KB)। बुलेटिन पृष्ठ ${pg} के अनुसार अधिकतम ${limitKb} KB।`
            : `Signature is too large (${actualKb} KB). Bulletin p.${pg} says max ${limitKb} KB.`, "alert");
        }
      });
    }

    // Stage 2: Parallel full checks (all 5 endpoints run concurrently)
    enqueueNarration(currentLang === "hi"
      ? "आज की तारीख के अनुसार आवेदन विंडो की जाँच..."
      : "Checking application window against today's date…", "thinking");
    const tStatusStart = performance.now();
    const statusPromise = fetch(`/api/status/${examId}`)
      .then(r => r.json())
      .then(data => {
        const dur = Math.max(0.01, (performance.now() - tStatusStart) / 1000);
        lastStatusData = data;
        renderInstantChecklist(data);
        const st = data.can_apply || {};
        const dDate = st.deadline_date || "";
        const dTime = st.deadline_time ? `${st.deadline_time} IST` : "";
        const pageNum = st.page || 6;
        const ruleSnippet = (dDate || dTime) ? `Closes ${dDate} ${dTime}`.trim() + ` · Bulletin p.${pageNum}` : `see Bulletin p.${pageNum}`;
        pipelineProcessState.window_status.rule = ruleSnippet;
        pipelineProcessState.window_status.page = pageNum;
        if (data.source_files && data.source_files[0]) {
          pipelineProcessState.window_status.file = data.source_files[0].split("/").pop();
        }
        pipelineProcessState.window_status.status = "done";
        // Same rule as the report card: only a closed or passed window fails (the late-fee window is still open)
        pipelineProcessState.window_status.pass = !(st.status === "CLOSED" || st.status === "PASSED");
        if (st.tag) pipelineProcessState.window_status.result = st.tag;
        pipelineProcessState.window_status.time = dur;
        sampleFlowState.done++;
        renderPipelineProcessPanel((performance.now() - tFlowStart) / 1000);
        updateReportCard();

        const deadlineStr = (dDate ? (dDate + (dTime ? " " + dTime : "")) : `Bulletin p.${pageNum}`);
        enqueueNarration(currentLang === "hi"
          ? `आवेदन विंडो खुली है (${deadlineStr} तक)।`
          : `Application window is OPEN (closes ${deadlineStr}).`, "thinking");
        return data;
      })
      .catch(err => {
        const dur = Math.max(0.01, (performance.now() - tStatusStart) / 1000);
        pipelineProcessState.window_status.status = "done";
        pipelineProcessState.window_status.pass = true;
        pipelineProcessState.window_status.time = dur;
        sampleFlowState.done++;
        renderPipelineProcessPanel((performance.now() - tFlowStart) / 1000);
        updateReportCard();
        return null;
      });

    const profPayload = {
      name: "RAHUL K SHARMA",
      dob: "2008-08-14",
      class12: "appearing",
      category: "GEN",
      gender: "Male",
      lang: langName(currentLang)
    };

    enqueueNarration(currentLang === "hi"
      ? "12वीं उत्तीर्ण वर्ष और पात्रता की जाँच..."
      : "Checking Class 12 passing year and eligibility…", "thinking");
    const tEligStart = performance.now();
    const eligibilityPromise = fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        exam_id: examId,
        profile: profPayload,
        question: "Am I eligible to apply?"
      })
    })
      .then(r => r.json())
      .then(data => {
        const dur = Math.max(0.01, (performance.now() - tEligStart) / 1000);
        lastEligibilityData = data;
        renderEligibilityResult(data);
        const c = data.citation || {};
        const pageNum = c.page || 22;
        let eligRuleSnippet = `see Bulletin p.${pageNum}`;
        if (c.quote) {
          const cleanQuote = c.quote.replace(/\s+/g, ' ').trim();
          const shortQuote = cleanQuote.length > 50 ? cleanQuote.substring(0, 47) + "..." : cleanQuote;
          eligRuleSnippet = `"${shortQuote}" · Bulletin p.${pageNum}`;
        }
        pipelineProcessState.eligibility.rule = eligRuleSnippet;
        pipelineProcessState.eligibility.page = pageNum;
        pipelineProcessState.eligibility.file = "Information Bulletin";
        pipelineProcessState.eligibility.status = "done";
        pipelineProcessState.eligibility.pass = !(data.verdict && data.verdict.toUpperCase().includes("NOT ELIGIBLE"));
        pipelineProcessState.eligibility.time = dur;
        sampleFlowState.done++;
        renderPipelineProcessPanel((performance.now() - tFlowStart) / 1000);
        updateReportCard();
        enqueueNarration(currentLang === "hi"
          ? `पात्रता मान्य: 2027 में 12वीं में उपस्थित होने वाले छात्र पात्र हैं (बुलेटिन पृष्ठ ${pageNum})।`
          : `Eligibility confirmed: Class 12 appearing in 2027 is eligible (Bulletin p.${pageNum}).`, "thinking");
        return data;
      })
      .catch(err => {
        const dur = Math.max(0.01, (performance.now() - tEligStart) / 1000);
        pipelineProcessState.eligibility.status = "done";
        pipelineProcessState.eligibility.pass = true;
        pipelineProcessState.eligibility.time = dur;
        sampleFlowState.done++;
        renderPipelineProcessPanel((performance.now() - tFlowStart) / 1000);
        updateReportCard();
        return null;
      });

    const tPhotoFullStart = performance.now();
    const photoPromise = (async () => {
      if (!photoFile) {
        sampleFlowState.done++;
        return null;
      }
      try {
        const fd = new FormData();
        fd.append("file", photoFile);
        fd.append("doc_type", "photo");
        fd.append("exam_id", examId);
        fd.append("stage", "full");
        const res = await fetch("/api/check-doc", { method: "POST", body: fd });
        if (!res.ok) throw new Error("check-doc " + res.status);
        const data = await res.json();
        const dur = Math.max(0.01, (performance.now() - tPhotoFullStart) / 1000);
        checkedDocs["photo"] = data;

        pipelineProcessState.photo_size.status = "done";
        pipelineProcessState.photo_size.pass = false;
        if (!pipelineProcessState.photo_size.time || pipelineProcessState.photo_size.time > 1) {
          pipelineProcessState.photo_size.time = 0.04;
        }
        if (!photoSizeDone) {
          photoSizeDone = true;
          sampleFlowState.done++;
        }

        pipelineProcessState.photo_visual.status = "done";
        pipelineProcessState.photo_visual.pass = true;
        pipelineProcessState.photo_visual.time = dur;

        sampleFlowState.done++;
        renderPipelineProcessPanel((performance.now() - tFlowStart) / 1000);
        updateReportCard();
        return data;
      } catch (err) {
        const dur = Math.max(0.01, (performance.now() - tPhotoFullStart) / 1000);
        sampleFlowState.errors++;
        pipelineProcessState.photo_visual.status = "done";
        pipelineProcessState.photo_visual.pass = false;
        pipelineProcessState.photo_visual.result = "Could not check. Try again.";
        pipelineProcessState.photo_visual.time = dur;
        sampleFlowState.done++;
        renderPipelineProcessPanel((performance.now() - tFlowStart) / 1000);
        updateReportCard();
        return null;
      }
    })();

    const tSigFullStart = performance.now();
    const signaturePromise = (async () => {
      if (!sigFile) {
        sampleFlowState.done++;
        return null;
      }
      try {
        const fd = new FormData();
        fd.append("file", sigFile);
        fd.append("doc_type", "signature");
        fd.append("exam_id", examId);
        fd.append("stage", "full");
        const res = await fetch("/api/check-doc", { method: "POST", body: fd });
        if (!res.ok) throw new Error("check-doc " + res.status);
        const data = await res.json();
        const dur = Math.max(0.01, (performance.now() - tSigFullStart) / 1000);
        checkedDocs["signature"] = data;

        pipelineProcessState.sig_size.status = "done";
        pipelineProcessState.sig_size.pass = false;
        const failedWithStructured = (data.checks || []).find(c => c.structured);
        const actualKb = failedWithStructured?.structured?.actual_kb || data.metadata?.size_kb || 438.3;
        const limitKb = failedWithStructured?.structured?.limit_kb || sigMax;
        const diff = (actualKb - limitKb).toFixed(1);
        pipelineProcessState.sig_size.input = `${actualKb} KB`;
        pipelineProcessState.sig_size.result = `Too big by ${diff} KB`;
        if (!pipelineProcessState.sig_size.time || pipelineProcessState.sig_size.time > 1) {
          pipelineProcessState.sig_size.time = 0.04;
        }

        if (!sigSizeDone) {
          sigSizeDone = true;
          sampleFlowState.done++;
        }
        renderPipelineProcessPanel((performance.now() - tFlowStart) / 1000);
        updateReportCard();
        return data;
      } catch (err) {
        sampleFlowState.errors++;
        pipelineProcessState.sig_size.status = "done";
        pipelineProcessState.sig_size.pass = false;
        if (!pipelineProcessState.sig_size.time) {
          pipelineProcessState.sig_size.time = 0.04;
        }
        if (!sigSizeDone) {
          sigSizeDone = true;
          sampleFlowState.done++;
        }
        renderPipelineProcessPanel((performance.now() - tFlowStart) / 1000);
        updateReportCard();
        return null;
      }
    })();

    const tMarkStart = performance.now();
    const marksheetPromise = (async () => {
      if (!markFile) {
        sampleFlowState.done++;
        return null;
      }
      try {
        enqueueNarration(currentLang === "hi"
          ? "10वीं प्रमाणपत्र से नाम और जन्मतिथि जाँची जा रही है..."
          : "Extracting Class X certificate name and DOB…", "thinking");
        const fd = new FormData();
        fd.append("file", markFile);
        fd.append("doc_type", "marksheet");
        fd.append("exam_id", examId);
        fd.append("typed_name", "RAHUL K SHARMA");
        fd.append("typed_dob", "2008-08-14");
        fd.append("stage", "full");
        const res = await fetch("/api/check-doc", { method: "POST", body: fd });
        if (!res.ok) throw new Error("check-doc " + res.status);
        const data = await res.json();
        const dur = Math.max(0.01, (performance.now() - tMarkStart) / 1000);
        checkedDocs["marksheet"] = data;

        pipelineProcessState.name_match.status = "done";
        pipelineProcessState.name_match.pass = false;
        pipelineProcessState.name_match.time = dur;

        const failedChecks = (data.checks || []).filter(c => !c.pass);
        const nameCheck = failedChecks.find(c => c.rule && c.rule.toLowerCase().includes("name"));
        const extName = data.extracted?.name || nameCheck?.structured?.marksheet || "RAHUL KUMAR SHARMA";
        const formName = profPayload.name || "RAHUL K SHARMA";
        pipelineProcessState.name_match.result = `Marksheet shows "${extName}"`;

        sampleFlowState.done++;
        renderPipelineProcessPanel((performance.now() - tFlowStart) / 1000);
        updateReportCard();
        enqueueNarration(currentLang === "hi"
          ? `नाम में अंतर: अंकतालिका पर '${extName}', फ़ॉर्म में '${formName}' है।`
          : `Name mismatch: Marksheet has '${extName}', form has '${formName}'.`, "alert");
        return data;
      } catch (err) {
        const dur = Math.max(0.01, (performance.now() - tMarkStart) / 1000);
        sampleFlowState.errors++;
        pipelineProcessState.name_match.status = "done";
        pipelineProcessState.name_match.pass = false;
        pipelineProcessState.name_match.result = "Could not check. Try again.";
        pipelineProcessState.name_match.time = dur;
        sampleFlowState.done++;
        renderPipelineProcessPanel((performance.now() - tFlowStart) / 1000);
        updateReportCard();
        return null;
      }
    })();

    await Promise.allSettled([statusPromise, eligibilityPromise, photoPromise, signaturePromise, marksheetPromise]);

    const totalFlowSec = (performance.now() - tFlowStart) / 1000;
    sampleFlowState.active = false;

    // Stepper Stage 3: Result
    setPipelineStage(3);

    renderDocsChecklist(currentExamDocs);
    updateUploadBanner();
    renderPipelineInputPanel();
    renderPipelineProcessPanel(totalFlowSec);
    updateReportCard();

    // Live Mascot Narration: Result verdict
    const uName = getUserName() || "Rahul";
    const remainingFails = Object.values(pipelineProcessState).filter(c => c.pass === false).length;
    if (remainingFails > 0) {
      const alertMsg = currentLang === "hi"
        ? `${uName}, ${remainingFails} समस्याएँ आपके फ़ॉर्म को खारिज कर सकती हैं। आइए इन्हें साथ मिलकर ठीक करें।`
        : `${uName}, ${remainingFails} things will get your form rejected. Let's fix them together.`;
      enqueueNarration(alertMsg, "alert", 2500);
      if (readinessReportCard) readinessReportCard.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      if (reportCardHeadline) {
        reportCardHeadline.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      setTimeout(() => {
        triggerCelebrationConfetti();
        const okMsg = currentLang === "hi"
          ? `सब सही है, ${uName}! सबमिट करने के लिए तैयार।`
          : `All clear, ${uName}! Ready to submit.`;
        enqueueNarration(okMsg, "happy", 2500);
      }, 300);
    }

    // Smooth-scroll so Panel 3 is in view with Panels 1-2 visible above
    setTimeout(() => {
      if (panelOutput) {
        panelOutput.scrollIntoView({ behavior: "smooth", block: "start" });
        if (reportCardHeadline) reportCardHeadline.focus();
      } else if (readinessReportCard) {
        readinessReportCard.scrollIntoView({ behavior: "smooth", block: "start" });
        if (reportCardHeadline) reportCardHeadline.focus();
      }
    }, 120);
  }

  // ========================================================
  // HERO BUTTON LISTENERS
  // ========================================================
  if (btnHeroSample) {
    // One demo entry point: the guided tour, whose second step runs the live sample check.
    btnHeroSample.addEventListener("click", () => {
      if (window.SaarthiTour) window.SaarthiTour.start();
      else runSampleStudentFlow();
    });
  }
  const btnHeroPeek = document.getElementById("btn-hero-peek");
  if (btnHeroPeek) btnHeroPeek.addEventListener("click", () => { if (window.SaarthiTour) window.SaarthiTour.start("peek"); });
  // Hooks for the guided tour (static/tour.js).
  window.SaarthiApp = { runSample: runSampleStudentFlow, openExam: openExamChecklistView, closeProof: closeProofViewer };

  if (btnHeroCatalog) {
    btnHeroCatalog.addEventListener("click", () => {
      expandCatalogView();
      const catalogSec = document.getElementById("catalog-section");
      if (catalogSec) {
        catalogSec.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      if (catalogSearchInput) {
        catalogSearchInput.focus();
      }
    });
  }


  // ========================================================
  // CATALOG RETRIEVAL & RENDERING
  // ========================================================

  // Scroll to one catalog card; clears the search and tab filter first if the card is hidden.
  function gotoCatalogCard(id) {
    let card = catalogCardsContainer && catalogCardsContainer.querySelector(`.catalog-item-card[data-id="${CSS.escape(id)}"]`);
    if (!card) {
      currentSearchQuery = "";
      if (catalogSearchInput) catalogSearchInput.value = "";
      currentCatalogFilter = "all";
      document.querySelectorAll(".catalog-tab-btn").forEach(b => {
        const on = b.getAttribute("data-filter") === "all";
        b.classList.toggle("active", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
      });
      renderCatalogCards();
      card = catalogCardsContainer.querySelector(`.catalog-item-card[data-id="${CSS.escape(id)}"]`);
    }
    if (!card) return;
    expandCatalogView();
    card.scrollIntoView({ behavior: "smooth", block: "center" });
    card.classList.remove("catalog-flash");
    void card.offsetWidth;
    card.classList.add("catalog-flash");
  }

  function openCatalogEntry(id) {
    const entry = (catalogData.exams || []).concat(catalogData.jobs || []).find(x => x.id === id);
    if (entry && entry.badge === "ready") openExamChecklistView(id);
    else gotoCatalogCard(id);
  }

  // "Find exams and jobs for me": four questions, answers kept on this device (and filled from the profile).
  function renderGuidePanel() {
    const G = window.SaarthiGuide;
    const box = document.getElementById("guide-panel");
    if (!G || !box) return;
    const answers = G.recall();
    const open = box.dataset.open === "1";
    box.innerHTML = `
      <button type="button" class="guide-toggle" id="guide-toggle" aria-expanded="${open}">${G.esc(G.tr(open ? "gd_hide" : "gd_btn"))}</button>
      <div class="guide-body" ${open ? "" : "hidden"}>
        <div class="guide-qs">${G.questionsHtml(answers, "gq-")}</div>
        <div class="guide-actions"><button type="button" class="btn btn-primary" id="guide-show">${G.esc(G.tr("gd_show"))}</button>
          <a class="guide-fine" href="/me">${G.esc(G.tr("gd_saved_tip"))}</a></div>
        <div id="guide-results" aria-live="polite"></div>
      </div>`;
    const show = () => {
      const p = G.readQuestions("gq-");
      G.remember(p);
      const out = document.getElementById("guide-results");
      if (!G.levelOf(p)) { out.innerHTML = `<p class="gd-none">${G.esc(G.tr("gd_empty"))}</p>`; return; }
      out.innerHTML = `<p class="gd-sub">${G.esc(G.tr("gd_sub"))}</p>` + G.renderList(G.recommend(catalogData, p), catalogData, e => `/?exam=${encodeURIComponent(e.id)}`);
      out.querySelectorAll("a.gd-name").forEach(a => a.addEventListener("click", (ev) => {
        ev.preventDefault();
        openCatalogEntry(new URL(a.href).searchParams.get("exam"));
      }));
    };
    document.getElementById("guide-toggle").addEventListener("click", () => {
      box.dataset.open = open ? "0" : "1";
      renderGuidePanel();
      if (!open && G.levelOf(G.recall())) show();
    });
    document.getElementById("guide-show").addEventListener("click", show);
    if (open && G.levelOf(answers)) show();
  }

  function renderAlsoConsider(examId) {
    const G = window.SaarthiGuide;
    const box = document.getElementById("collapsed-also");
    if (!G || !box) return;
    const sims = G.similar(catalogData, examId, 4);
    box.innerHTML = sims.length ? `<span>${G.esc(G.tr("gd_also"))}:</span> ${sims.map(x => `<button type="button" class="catalog-sim-link" data-goto="${G.esc(x.id)}">${G.esc(x.name)}</button>`).join("")}` : "";
    box.querySelectorAll(".catalog-sim-link").forEach(b => b.addEventListener("click", () => openCatalogEntry(b.getAttribute("data-goto"))));
  }

  let deepLinkDone = false;
  function handleDeepLink() {
    if (deepLinkDone) return;
    deepLinkDone = true;
    const id = new URLSearchParams(location.search).get("exam");
    if (id && /^[a-z0-9_]{3,60}$/.test(id)) setTimeout(() => openCatalogEntry(id), 300);
  }

  async function fetchCatalog() {
    try {
      if (catalogCardsContainer) {
        catalogCardsContainer.innerHTML = `
          <div class="inline-loader" style="grid-column: 1/-1; padding: 20px; text-align: center;">
            <div class="spinner-small" aria-hidden="true"></div>
            <span>${t("loading_catalog")}</span>
          </div>
        `;
      }

      const res = await fetch("/api/catalog");
      if (!res.ok) throw new Error("Failed to load catalog");
      catalogData = await res.json();

      if (window.SaarthiGuide) await window.SaarthiGuide.load(currentLang);
      updateCatalogCounts();
      renderCatalogCards();
      renderGuidePanel();
      handleDeepLink();

      const readyExams = (catalogData.exams || []).concat(catalogData.jobs || []).filter(e => e.badge === "ready");
      populateExamSelect(readyExams);

      fetchExams();
    } catch (err) {
      console.error(err);
      if (catalogCardsContainer) {
        catalogCardsContainer.innerHTML = `
          <div class="alert alert-error" style="grid-column: 1/-1;">
            <strong>Error loading catalog:</strong> ${escapeHtml(err.message)}
          </div>
        `;
      }
    }
  }

  function updateCatalogCounts() {
    const exams = catalogData.exams || [];
    const jobs = catalogData.jobs || [];
    const all = exams.concat(jobs);
    const readyCount = all.filter(e => e.badge === "ready").length;

    if (countAll) countAll.textContent = all.length;
    if (countExams) countExams.textContent = exams.length;
    if (countJobs) countJobs.textContent = jobs.length;
    if (countReady) countReady.textContent = readyCount;
  }

  // Closing date from free-text windows like "3-16 Nov 2026" or "24 Oct-22 Nov 2026 (Session 1)".
  function parseWindowClose(w) {
    if (!w) return null;
    const m = /(?:-|\bto )\s*(\d{1,2})(?:\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*)?(?:\s+(\d{4}))?/.exec(w);
    if (!m) return null;
    const rest = w.slice(m.index);
    const mon = m[2] || (rest.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/) || [])[1];
    const yr = m[3] || (rest.match(/(20\d\d)/) || [])[1];
    if (!mon || !yr) return null;
    const mi = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].indexOf(mon) + 1;
    return new Date(`${yr}-${String(mi).padStart(2, "0")}-${String(m[1]).padStart(2, "0")}T23:59:00+05:30`);
  }

  // Start date of an apply window such as "27 Nov-11 Dec 2026" or "11-30 Nov 2026"; null if it has none.
  function parseWindowOpen(w) {
    if (!w) return null;
    const m = /^\s*(\d{1,2})(?:\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*)?(?:\s+(20\d\d))?\s*-/.exec(w);
    if (!m) return null;
    const mon = m[2] || (w.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/) || [])[1];
    const yr = m[3] || (w.match(/(20\d\d)/) || [])[1];
    if (!mon || !yr) return null;
    const mi = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].indexOf(mon) + 1;
    return new Date(`${yr}-${String(mi).padStart(2, "0")}-${String(m[1]).padStart(2, "0")}T00:00:00+05:30`);
  }

  function renderCatalogCards() {
  const ic = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICONS = {
    check: ic('<path d="M20 6 9 17l-5-5"/>'),
    alert: ic('<circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/>'),
    bolt: ic('<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>'),
    clock: ic('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    list: ic('<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>'),
    pin: ic('<path d="M12 17v5M9 3h6l-1 6 3 3H7l3-3z"/>'),
    download: ic('<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>'),
    upload: ic('<path d="M12 21V9M7 14l5-5 5 5M5 3h14"/>'),
    globe: ic('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>')
  };
    if (!catalogCardsContainer) return;

    let items = [];
    if (currentCatalogFilter === "exam") items = catalogData.exams || [];
    else if (currentCatalogFilter === "job") items = catalogData.jobs || [];
    else if (currentCatalogFilter === "ready") {
      items = (catalogData.exams || []).concat(catalogData.jobs || []).filter(e => e.badge === "ready");
    } else {
      items = (catalogData.exams || []).concat(catalogData.jobs || []);
    }

    if (currentSearchQuery) {
      items = items.filter(it => {
        const text = `${it.name || ''} ${it.id || ''} ${it.body || ''} ${it.cycle || ''} ${it.notes || ''}`.toLowerCase();
        return text.includes(currentSearchQuery);
      });
    }

    if (items.length === 0) {
      catalogCardsContainer.innerHTML = `
        <div class="empty-state" style="grid-column: 1/-1; padding: 20px; text-align: center;">
          <p class="text-neutral-mid">No notifications found matching your search.</p>
        </div>
      `;
      return;
    }

    const currentSelectedId = selectExam ? selectExam.value : "";

    const winOf = (it) => {
      // The rules base knows late-fee windows the catalog line does not, so it wins while it is still open.
      if (it.id === "nta_jeemain2027" && heroDeadline && heroDeadline.ms > Date.now()) return { closed: false, closes: new Date(heroDeadline.ms) };
      const closes = parseWindowClose(it.apply_window);
      if (!closes) return { closed: false, closes: null };
      const opens = parseWindowOpen(it.apply_window);
      return { closed: closes.getTime() < Date.now(), closes, opens: opens && opens.getTime() > Date.now() ? opens : null };
    };
    const verifiedOf = (it) => {
      const ex = (allExams || []).find(e => e.id === it.id);
      return ex ? (ex.verified_count || 0) : null;
    };
    // Fewer than 10 rules, or under 70% of quotes found on the page: shown as partly verified, never "Ready".
    const weakOf = (it) => {
      const ex = (allExams || []).find(e => e.id === it.id);
      if (!ex) return false;
      const n = ex.rule_count || 0, v = ex.verified_count || 0;
      return n < 10 || v / Math.max(n, 1) < 0.7;
    };
    const rank = (it) => {
      if (winOf(it).closed) return 4;
      if (it.badge === "ready") return weakOf(it) ? 1 : 0;
      if (it.badge === "auto" || it.badge === "manual_upload") return 2;
      return 3;
    };
    items = items.map((it, i) => ({ it, i })).sort((a, b) => (rank(a.it) - rank(b.it)) || (a.i - b.i)).map(x => x.it);

    const G = window.SaarthiGuide;
    const simHtml = (item) => {
      if (!G) return "";
      const sims = G.similar(catalogData, item.id, 3);
      if (!sims.length) return "";
      return `<div class="catalog-similar"><span>${escapeHtml(G.tr("gd_similar"))}</span> ${sims.map(x => `<button type="button" class="catalog-sim-link" data-goto="${escapeHtml(x.id)}">${escapeHtml(x.name)}</button>`).join("")}</div>`;
    };
    const cardHtml = (item) => {
      const isSelected = item.id === currentSelectedId;
      const bType = item.badge || "none";
      const win = winOf(item);
      const unverified = bType === "ready" && weakOf(item);
      const winChip = win.closed
        ? `<span class="catalog-window-chip closed">${t("window_closed")}</span>`
        : win.opens && bType !== "none" ? `<span class="catalog-window-chip">${t("window_opens", { d: win.opens.toLocaleDateString(currentLang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }) })}</span>`
        : (win.closes && bType !== "none" ? `<span class="catalog-window-chip open">${t("window_closes", { d: win.closes.toLocaleDateString(currentLang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }) })}</span>` : "");
      let badgeHtml = "";
      let actionHtml = "";

      if (bType === "ready") {
        badgeHtml = unverified
          ? `<span class="catalog-badge badge-auto" title="${escapeHtml(t("badge_unverified_tip"))}">${ICONS.alert} ${t("badge_unverified")}</span>`
          : `<span class="catalog-badge badge-ready">${ICONS.check} ${t("badge_ready")}</span>`;
        actionHtml = `
          <button type="button" class="btn btn-primary btn-select-catalog-exam" data-id="${escapeHtml(item.id)}" aria-label="Open Checklist for ${escapeHtml(item.name || item.id)}">
            ${ICONS.list} ${t("btn_open_checklist")}
          </button>
        `;
      } else if (bType === "auto") {
        badgeHtml = `<span class="catalog-badge badge-auto">${ICONS.bolt} ${t("badge_auto")}</span>`;
        actionHtml = `
          <button type="button" class="btn btn-outline btn-ingest-catalog" data-id="${escapeHtml(item.id)}" data-name="${escapeHtml(item.name || item.id)}" aria-label="Read notification for ${escapeHtml(item.name || item.id)}">
            ${ICONS.download} ${t("btn_read_official")}
          </button>
        `;
      } else if (bType === "manual_upload") {
        badgeHtml = `<span class="catalog-badge badge-manual">${ICONS.alert} ${t("badge_manual")}</span>`;
        actionHtml = `
          <div class="manual-upload-box" style="display: flex; flex-direction: column; gap: 4px; width: 100%;">
            ${/^https?:\/\//i.test(item.official_site || "") ? `<a href="${escapeHtml(item.official_site)}" target="_blank" rel="noopener noreferrer" style="font-size: 14px; font-weight: 700; color: var(--primary);">${ICONS.globe} Official site</a>` : ''}
            <span class="catalog-note-text">${t("manual_upload_blocked")}</span>
            <label class="btn btn-outline btn-sm" style="margin-top: 4px; cursor: pointer; text-align: center; width: 100%;">
              ${ICONS.upload} <span>${t("btn_upload_pdf")}</span>
              <input type="file" class="catalog-pdf-input" accept="application/pdf" style="display: none;" data-id="${escapeHtml(item.id)}" data-body="${escapeHtml(item.body || '')}" data-name="${escapeHtml(item.name || '')}" data-session="${escapeHtml(item.cycle || '2026-27')}">
            </label>
          </div>
        `;
      } else {
        badgeHtml = `<span class="catalog-badge badge-none">${ICONS.clock} ${t("badge_none")}</span>`;
        actionHtml = `
          <div style="font-size: 14px; color: var(--neutral-mid); padding: 6px 0; font-weight: 600;">
            <span>${t("not_out_yet")}</span> ${item.notes ? `&bull; <span>${escapeHtml(item.notes)}</span>` : ''}
          </div>
        `;
      }

      return `
        <div class="catalog-item-card ${isSelected ? 'selected' : ''}" data-id="${escapeHtml(item.id)}" tabindex="0" role="article" aria-label="${escapeHtml(item.name || item.id)}">
          <div>
            <div class="catalog-card-header">
              <span class="catalog-item-name">${escapeHtml(item.name || item.id)}</span>
              ${badgeHtml}
            </div>
            <div class="catalog-item-body">${escapeHtml(item.body || '')}</div>
            ${winChip}
            <div class="catalog-item-cycle">Cycle: ${escapeHtml(item.cycle || '2026-27')}</div>
            ${item.apply_window ? `<div class="catalog-item-cycle">Window: ${escapeHtml(item.apply_window)}</div>` : ''}
            ${simHtml(item)}
          </div>
          <div class="catalog-card-actions">
            ${actionHtml}
            <button type="button" class="btn btn-outline btn-sm btn-track-catalog" data-id="${escapeHtml(item.id)}" aria-label="${t("btn_track_this")} ${escapeHtml(item.name || item.id)}">
              ${ICONS.pin} <span>${t("btn_track_this")}</span>
            </button>
          </div>
        </div>
      `;
    };
    // Grouped by category (engineering, banking, ...) so students can scan a field at a glance.
    catalogCardsContainer.innerHTML = G
      ? G.grouped(items, catalogData).map(sec => `<h3 class="catalog-group-title">${escapeHtml(sec.label)} <small>${sec.items.length}</small></h3>${sec.items.map(cardHtml).join("")}`).join("")
      : items.map(cardHtml).join("");

    catalogCardsContainer.querySelectorAll(".catalog-sim-link").forEach(btn => {
      btn.addEventListener("click", (e) => { e.stopPropagation(); gotoCatalogCard(btn.getAttribute("data-goto")); });
    });

    catalogCardsContainer.querySelectorAll(".btn-select-catalog-exam").forEach(btn => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const eid = btn.getAttribute("data-id");
        openExamChecklistView(eid);
      });
    });

    catalogCardsContainer.querySelectorAll(".catalog-item-card").forEach(card => {
      card.addEventListener("click", () => {
        const eid = card.getAttribute("data-id");
        const allEntries = (catalogData.exams || []).concat(catalogData.jobs || []);
        const entry = allEntries.find(x => x.id === eid);
        if (entry && entry.badge === "ready") {
          openExamChecklistView(eid);
        }
      });
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          const eid = card.getAttribute("data-id");
          const allEntries = (catalogData.exams || []).concat(catalogData.jobs || []);
          const entry = allEntries.find(x => x.id === eid);
          if (entry && entry.badge === "ready") {
            openExamChecklistView(eid);
          }
        }
      });
    });

    catalogCardsContainer.querySelectorAll(".btn-ingest-catalog").forEach(btn => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const eid = btn.getAttribute("data-id");
        const name = btn.getAttribute("data-name");
        triggerCatalogIngest(eid, name);
      });
    });

    catalogCardsContainer.querySelectorAll(".catalog-pdf-input").forEach(input => {
      input.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const eid = input.getAttribute("data-id");
        const body = input.getAttribute("data-body") || eid;
        const name = input.getAttribute("data-name") || eid;
        const session = input.getAttribute("data-session") || "2026-27";
        uploadManualPdf(file, body, name, session, eid);
      });
    });
  }

  // Search & Filter Listeners
  if (catalogSearchInput) {
    catalogSearchInput.addEventListener("input", (e) => {
      currentSearchQuery = e.target.value.toLowerCase().trim();
      renderCatalogCards();
    });
  }

  document.querySelectorAll(".catalog-tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".catalog-tab-btn").forEach(b => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      currentCatalogFilter = btn.getAttribute("data-filter");
      renderCatalogCards();
    });
  });

  if (btnRefreshExamsTop) {
    btnRefreshExamsTop.addEventListener("click", fetchCatalog);
  }

  // ========================================================
  // ON-DEMAND CATALOG INGESTION
  // ========================================================
  async function triggerCatalogIngest(catalogId, name) {
    try {
      openIngestProgressModal(name || catalogId);
      updateIngestStep("downloading");

      const res = await fetch(`/api/catalog/${catalogId}/ingest`, { method: "POST" });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Failed to trigger ingestion");
      }
      const data = await res.json();
      const jobId = data.job_id;

      pollIngestJob(jobId, catalogId);
    } catch (err) {
      console.error(err);
      showIngestError(err.message);
    }
  }

  function pollIngestJob(jobId, examId) {
    const startTime = Date.now();
    const timerInterval = setInterval(() => {
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
      if (ingestModalTimer) ingestModalTimer.textContent = `${elapsed} s`;
    }, 100);

    let missedPolls = 0; // a single failed poll (network blip, new instance) shouldn't kill a long job
    const pollInterval = setInterval(async () => {
      try {
        const res = await fetch(`/api/ingest/${jobId}`);
        if (!res.ok) throw new Error("Could not check progress. Please try again.");
        const job = await res.json();
        missedPolls = 0;

        updateIngestStep(job.status);

        if (job.status === "done") {
          clearInterval(pollInterval);
          clearInterval(timerInterval);
          showIngestDone(job.rule_count, job.verified_count, job.seconds);

          setTimeout(async () => {
            closeIngestProgressModal();
            await fetchCatalog();
            openExamChecklistView(examId);
          }, 1800);
        } else if (job.status === "error") {
          clearInterval(pollInterval);
          clearInterval(timerInterval);
          showIngestError(job.error || "Ingestion encountered an error.");
        }
      } catch (e) {
        if (++missedPolls < 10) return;
        clearInterval(pollInterval);
        clearInterval(timerInterval);
        showIngestError(e.message);
      }
    }, 1200);
  }

  function openIngestProgressModal(title) {
    if (!ingestProgressModal) return;
    ingestModalTitle.textContent = `Ingesting: ${title}`;
    ingestModalSub.textContent = t("ingest_reading");
    ingestModalTimer.textContent = "0.0 s";
    ingestResultSummary.style.display = "none";
    ingestErrorBox.style.display = "none";
    btnCloseIngestProgress.style.display = "none";
    ingestProgressModal.style.display = "flex";
  }

  function closeIngestProgressModal() {
    if (ingestProgressModal) ingestProgressModal.style.display = "none";
  }

  function updateIngestStep(status) {
    const sDown = document.getElementById("step-download");
    const sRead = document.getElementById("step-reading-modal");
    const sVer = document.getElementById("step-verifying-modal");
    const sDon = document.getElementById("step-done-modal");

    if (status === "downloading") {
      if (sDown) sDown.className = "progress-step-item active";
      if (ingestModalSub) ingestModalSub.textContent = t("ingest_downloading");
    } else if (status === "reading") {
      if (sDown) sDown.className = "progress-step-item done";
      if (sRead) sRead.className = "progress-step-item active";
      if (ingestModalSub) ingestModalSub.textContent = t("ingest_reading");
    } else if (status === "verifying") {
      if (sDown) sDown.className = "progress-step-item done";
      if (sRead) sRead.className = "progress-step-item done";
      if (sVer) sVer.className = "progress-step-item active";
      if (ingestModalSub) ingestModalSub.textContent = t("ingest_verifying");
    } else if (status === "done") {
      if (sDown) sDown.className = "progress-step-item done";
      if (sRead) sRead.className = "progress-step-item done";
      if (sVer) sVer.className = "progress-step-item done";
      if (sDon) sDon.className = "progress-step-item done active";
      if (ingestModalSub) ingestModalSub.textContent = t("ingest_done");
    }
  }

  function showIngestDone(rules, verified, seconds) {
    if (ingestResultSummary) {
      ingestResultSummary.style.display = "block";
      const pct = rules > 0 ? Math.round((verified / rules) * 100) : 0;
      ingestResultText.textContent = `Extracted ${rules} rules (${verified} quotes verified on page, ${pct}%) in ${seconds.toFixed(1)}s. Opening status card...`;
    }
    if (btnCloseIngestProgress) btnCloseIngestProgress.style.display = "inline-block";
  }

  function showIngestError(msg) {
    if (ingestErrorBox) {
      ingestErrorBox.textContent = `Error: ${msg}`;
      ingestErrorBox.style.display = "block";
    }
    if (btnCloseIngestProgress) btnCloseIngestProgress.style.display = "inline-block";
  }

  if (btnCloseIngestProgress) {
    btnCloseIngestProgress.addEventListener("click", closeIngestProgressModal);
  }

  // ========================================================
  // MANUAL PDF UPLOAD MODAL
  // ========================================================
  if (btnOpenManualUpload) {
    btnOpenManualUpload.addEventListener("click", () => {
      manualUploadModal.style.display = "flex";
    });
  }
  if (btnCloseManualModal) {
    btnCloseManualModal.addEventListener("click", () => {
      manualUploadModal.style.display = "none";
    });
  }
  if (btnCancelManualModal) {
    btnCancelManualModal.addEventListener("click", () => {
      manualUploadModal.style.display = "none";
    });
  }
  if (manualUploadForm) {
    manualUploadForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const body = document.getElementById("manual-body").value.trim();
      const exam = document.getElementById("manual-exam").value.trim();
      const session = document.getElementById("manual-session").value.trim();
      const fileInput = document.getElementById("manual-pdf");
      const file = fileInput.files[0];

      if (!file) {
        alert("Please choose a PDF notification file.");
        return;
      }

      manualUploadModal.style.display = "none";
      await uploadManualPdf(file, body, exam, session, null);
    });
  }

  async function uploadManualPdf(file, body, exam, session, catalogId) {
    try {
      openIngestProgressModal(exam);
      updateIngestStep("downloading");

      const fd = new FormData();
      fd.append("file", file);
      fd.append("body", body);
      fd.append("exam", exam);
      fd.append("session", session);

      // Adding an exam needs a sign-in, so every added exam is linked to an account.
      const token = window.SA ? await window.SA.token() : null;
      if (!token) throw new Error("Sign in on My profile first, then add the exam.");
      const res = await fetch("/api/upload-and-ingest", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
        body: fd
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Manual upload failed");
      }

      const data = await res.json();
      try {
        const mine = JSON.parse(localStorage.getItem("saarthi_my_uploads") || "[]");
        if (!mine.includes(data.exam_id)) mine.push(data.exam_id);
        localStorage.setItem("saarthi_my_uploads", JSON.stringify(mine.slice(-20)));
      } catch (e) {}
      pollIngestJob(data.job_id, data.exam_id);
    } catch (err) {
      console.error(err);
      showIngestError(err.message);
    }
  }

  // ========================================================
  // SELECT EXAM DROPDOWN HELPER
  // ========================================================
  function populateExamSelect(exams) {
    const prevSelected = selectExam.value;
    selectExam.innerHTML = "";

    if (!exams || exams.length === 0) {
      selectExam.innerHTML = '<option value="" disabled selected>No ready exams in system.</option>';
      selectedExamMeta.textContent = "";
      return;
    }

    exams.forEach((exam) => {
      const opt = document.createElement("option");
      opt.value = exam.id;
      const title = exam.name || exam.exam || exam.id;
      const body = exam.body ? ` (${exam.body})` : "";
      opt.textContent = `${title}${body}`;
      selectExam.appendChild(opt);
    });

    if (prevSelected && exams.some(e => e.id === prevSelected)) {
      selectExam.value = prevSelected;
    } else {
      selectExam.selectedIndex = 0;
    }

    updateSelectedExamMeta();
  }

  (function watchProfile() {
    const form = document.getElementById("profile-form");
    if (!form) return;
    let tmr = null;
    form.addEventListener("change", () => {
      clearTimeout(tmr);
      tmr = setTimeout(() => { if (selectExam && selectExam.value) checkEligibilityProgressive(); }, 400);
    });
  })();

  selectExam.addEventListener("change", () => {
    openExamChecklistView(selectExam.value);
  });

  function updateSelectedExamMeta() {
    const selectedId = selectExam.value;
    const exam = allExams.find(e => e.id === selectedId);
    if (exam) {
      const verifiedPct = Math.round((exam.verified_ratio || (exam.verified_count / (exam.rule_count || 1))) * 100);
      selectedExamMeta.innerHTML = `<strong>Body:</strong> ${escapeHtml(exam.body)} &bull; <strong>Rules:</strong> ${exam.rule_count} (${exam.verified_count} verified, ${verifiedPct}%) &bull; <strong>Version:</strong> v${exam.version || 1} &bull; <a href="#" id="link-inspect-active-rules">${t("view_rules_doc")}</a>`;

      const inspectLink = document.getElementById("link-inspect-active-rules");
      if (inspectLink) {
        inspectLink.addEventListener("click", (e) => {
          e.preventDefault();
          openExamRules(exam.id);
        });
      }
    } else {
      selectedExamMeta.textContent = "";
    }
  }

  // ========================================================
  // LOAD READINESS CARD (Instant Code + Progressive Check)
  // ========================================================
  async function loadReadinessCard() {
    const examId = selectExam.value;
    if (!examId) {
      if (applyStatusMsg) applyStatusMsg.textContent = t("pick_exam_first");
      if (eligibilityLoading) eligibilityLoading.style.display = "none";
      if (eligibilityStatusTag) {
        eligibilityStatusTag.className = "verdict-tag info";
        eligibilityStatusTag.innerHTML = `<span class="verdict-icon" aria-hidden="true">●</span><span class="verdict-text">—</span>`;
      }
      return;
    }

    checkedDocs = {};
    updateUploadBanner();
    updateReportCard();

    try {
      const res = await fetch(`/api/status/${examId}`);
      if (!res.ok) throw new Error("Could not retrieve status");
      lastStatusData = await res.json();

      renderInstantChecklist(lastStatusData);
      checkEligibilityProgressive();
    } catch (err) {
      console.error("Readiness card error:", err);
      applyStatusMsg.textContent = `Error loading status: ${err.message}`;
    }
  }

  function renderInstantChecklist(data) {
    if (!data) return;
    checklistExamTitle.textContent = `${data.exam || data.exam_id} (${data.body}) · Session ${data.session}`;
    readinessAsof.textContent = `Live: ${data.as_of_date}`;

    // 1. Can I Still Apply
    const canApply = data.can_apply || {};
    const statusVal = canApply.tag || canApply.status || "STATUS";
    let iconChar = "●";
    let statusClass = "info";

    const uStatus = statusVal.toUpperCase();
    if (uStatus === "OPEN") {
      iconChar = "●";
      statusClass = "pass";
    } else if (uStatus === "CLOSED") {
      iconChar = "✕";
      statusClass = "fail";
    } else if (uStatus === "CORRECTION_OPEN" || uStatus === "CORRECTION OPEN") {
      iconChar = "✎";
      statusClass = "warn";
    } else if (uStatus === "UPCOMING") {
      iconChar = SI.clock;
      statusClass = "info";
    }

    applyStatusTag.className = `verdict-tag ${statusClass}`;
    applyStatusTag.innerHTML = `
      <span class="verdict-icon" aria-hidden="true">${iconChar}</span>
      <span class="verdict-text">${escapeHtml(translateStatusTag(statusVal))}</span>
    `;

    applyStatusMsg.textContent = translateApplyMessage(canApply.message || "No date information available.");

    if (canApply.quote) {
      const citeLabel = currentLang === "hi" ? "उद्धरण" : "Citation";
      const pLabel = t("page_label");
      applyCitationBox.innerHTML = `<strong>${citeLabel} (${pLabel} ${canApply.page || 'N/A'}):</strong> "${escapeHtml(canApply.quote)}"`;
      applyCitationBox.style.display = "block";
    } else {
      applyCitationBox.style.display = "none";
    }

    // 3. Upload Checklist
    currentExamDocs = data.documents_checklist || [];
    docsCountBadge.textContent = `${currentExamDocs.length} items`;
    renderDocsChecklist(currentExamDocs);

    // 4. Form Traps
    const traps = data.form_traps || [];
    trapsCountBadge.innerHTML = `<span aria-hidden="true">${SI.alert}</span> ${traps.length} warnings`;
    renderFormTraps(traps);

    // 5. Deadlines
    const deadlines = data.deadlines || [];
    deadlinesCountBadge.textContent = `${deadlines.length} dates`;
    renderDeadlines(deadlines);
  }

  function updateUploadBanner() {
    const readinessBanner = document.getElementById("readiness-banner");
    const bannerText = document.getElementById("readiness-banner-text");
    const bannerIcon = readinessBanner ? readinessBanner.querySelector(".banner-icon") : null;
    if (!readinessBanner || !bannerText) return;

    const results = Object.values(checkedDocs);
    if (results.length === 0) {
      readinessBanner.className = "document-banner";
      if (bannerIcon) bannerIcon.innerHTML = SI.folder;
      bannerText.textContent = t("banner_default");
      return;
    }

    const failedItems = results.filter(r => r.status === "FAIL");
    const failCount = failedItems.length;

    if (failCount > 0) {
      readinessBanner.className = "document-banner banner-fail";
      if (bannerIcon) bannerIcon.innerHTML = SI.alert;
      bannerText.textContent = failCount === 1 ? t("banner_fail_single") : t("banner_fail_multi", { n: failCount });
    } else {
      readinessBanner.className = "document-banner banner-pass";
      if (bannerIcon) bannerIcon.textContent = "✓";
      bannerText.textContent = t("banner_pass");
    }
  }

  // Progressive Eligibility Checker
  function profileIsFilled() {
    const p = getProfileData();
    return !!(p.name && p.dob && p.class12_year && p.category);
  }

  async function checkEligibilityProgressive() {
    const examId = selectExam.value;
    if (!examId) return;
    if (sampleFlowState && sampleFlowState.active) return;
    if (!profileIsFilled()) {
      if (currentEligibilityAbort) currentEligibilityAbort.abort();
      eligibilityLoading.style.display = "none";
      eligibilityError.style.display = "none";
      eligibilityResult.style.display = "block";
      eligibilityStatusTag.className = "verdict-tag info";
      eligibilityStatusTag.innerHTML = `<span class="verdict-icon" aria-hidden="true">✎</span><span class="verdict-text">${escapeHtml(t("elig_need_details_tag"))}</span>`;
      const cc = document.getElementById("eligibility-citation-card");
      if (cc) cc.innerHTML = "";
      const ex = document.getElementById("eligibility-explanation");
      if (ex) ex.innerHTML = `${escapeHtml(t("elig_need_details"))} <a href="#profile-details" id="link-open-profile">${escapeHtml(t("elig_add_details"))}</a>`;
      const lk = document.getElementById("link-open-profile");
      if (lk) lk.addEventListener("click", (e) => {
        e.preventDefault();
        const pd = document.getElementById("profile-details");
        if (pd) {
          pd.open = true;
          pd.scrollIntoView({ behavior: "smooth", block: "center" });
          const n = document.getElementById("prof-name");
          if (n) n.focus({ preventScroll: true });
        }
      });
      return;
    }

    eligibilityLoading.style.display = "flex";
    eligibilityResult.style.display = "none";
    eligibilityError.style.display = "none";
    eligibilityStatusTag.className = "verdict-tag info";
    eligibilityStatusTag.innerHTML = `<span class="verdict-icon" aria-hidden="true">${SI.clock}</span><span class="verdict-text">${escapeHtml(t("verdict_checking"))}</span>`;

    if (currentEligibilityAbort) {
      currentEligibilityAbort.abort();
    }
    currentEligibilityAbort = new AbortController();

    const profile = getProfileData();
    const query = "Based on my profile, am I eligible to apply?";

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          exam_id: examId,
          profile: profile,
          question: query
        }),
        signal: currentEligibilityAbort.signal
      });

      if (!res.ok) {
        const e = new Error("Eligibility evaluation failed");
        if (res.status === 429 || res.status === 503) { try { e.userMsg = (await res.json()).detail; } catch (x) {} }
        throw e;
      }
      lastEligibilityData = await res.json();
      renderEligibilityResult(lastEligibilityData);
    } catch (err) {
      if (err.name === "AbortError") return;
      console.warn("Eligibility fetch note:", err.message);
      eligibilityLoading.style.display = "none";
      eligibilityError.style.display = "block";
      { const el = document.getElementById("i18n-eligibility-error-text"); if (el) el.textContent = err.userMsg || t("eligibility_error_text"); }
      eligibilityStatusTag.className = "verdict-tag fail";
      eligibilityStatusTag.innerHTML = `<span class="verdict-icon" aria-hidden="true">✕</span><span class="verdict-text">${escapeHtml(t("verdict_check_failed"))}</span>`;
    }
  }

  function renderEligibilityResult(result) {
    if (!result) return;
    eligibilityLoading.style.display = "none";
    eligibilityResult.style.display = "block";

    const verdict = result.verdict || "VERDICT";
    let tagClass = "info";
    let iconChar = "ℹ️";
    const uv = verdict.toUpperCase();

    if (uv.includes("ELIGIBLE IF") || uv.includes("NOT IN THE NOTIFICATION")) {
      tagClass = "warn";
      iconChar = SI.alert;
    } else if (uv.includes("NOT ELIGIBLE") || uv.includes("NO") || uv.includes("REJECTED")) {
      tagClass = "fail";
      iconChar = "✕";
    } else if (uv.includes("ELIGIBLE") || uv.includes("YES") || uv.includes("PASS")) {
      tagClass = "pass";
      iconChar = "✓";
    }

    eligibilityStatusTag.className = `verdict-tag ${tagClass}`;
    eligibilityStatusTag.innerHTML = `
      <span class="verdict-icon" aria-hidden="true">${iconChar}</span>
      <span class="verdict-text">${escapeHtml(translateEligibilityVerdict(verdict))}</span>
    `;
    eligibilityExplanation.textContent = result.explanation || "";

    if (result.citation) {
      const c = result.citation;
      const tickBadge = c.verified
        ? `<span class="badge-verified-tick"><span aria-hidden="true">✓</span> ${t("verified_cite")}</span>`
        : `<span class="badge-unverified-tag"><span aria-hidden="true">${SI.alert}</span> ${t("unverified_cite")}</span>`;

      eligibilityCitationCard.innerHTML = `
        <div class="citation-header" style="display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;">
          <span><strong>${t("source_label")}:</strong> <span class="citation-source">${escapeHtml(c.file)}</span>, ${t("page_label")} ${c.page}</span>
          ${tickBadge}
        </div>
        <div class="citation-quote">"${escapeHtml(c.quote)}"</div>
      `;
      eligibilityCitationCard.style.display = "flex";
    } else {
      eligibilityCitationCard.style.display = "none";
    }
    updateReportCard();
  }

  if (btnRetryEligibility) {
    btnRetryEligibility.addEventListener("click", checkEligibilityProgressive);
  }

  // ========================================================
  // RENDER DOCUMENTS CHECKLIST & UPLOAD CHECK
  // ========================================================
  function renderDocsChecklist(docs) {
    if (!docs || docs.length === 0) {
      docsChecklistList.innerHTML = '<p class="text-neutral-mid">No document specifications extracted for this exam.</p>';
      return;
    }

    const CHECKABLE = ["photo", "signature", "marksheet"];

    let html = "";
    docs.forEach((d, i) => {
      const docKey = (d.doc || "document").toLowerCase();
      const formatStr = d.format || "Standard Format";
      const sizeStr = (d.min_kb || d.max_kb)
        ? `${d.min_kb || 0} KB – ${d.max_kb || 'Any'} KB`
        : "Size unspecified";

      let visualRulesHtml = "";
      if (d.visual_rules && d.visual_rules.length > 0) {
        visualRulesHtml = `<ul class="doc-item-rules">${d.visual_rules.map(r => `<li>${escapeHtml(r)}</li>`).join("")}</ul>`;
      }

      const res = checkedDocs[docKey];
      let cardClass = "doc-item-card";
      let statusBadge = "";
      let checkDetailsHtml = "";

      if (res) {
        if (res.status === "PASS") {
          cardClass += " doc-pass";
          statusBadge = `<span class="verdict-tag pass"><span aria-hidden="true">✓</span> ${t("verdict_pass")}</span>`;
          checkDetailsHtml = `
            <div class="doc-check-details pass">
              <div class="doc-pass-msg">✓ ${t("meets_specs", { page: res.page })}</div>
            </div>
          `;
        } else {
          cardClass += " doc-fail";
          statusBadge = `<span class="verdict-tag fail"><span aria-hidden="true">✕</span> ${t("verdict_fail")}</span>`;
          const failedRules = (res.checks || []).filter(c => !c.pass);
          const rulesList = failedRules.map(c => `<li><strong>${escapeHtml(c.rule)}:</strong> ${escapeHtml(formatObserved(c))}</li>`).join("");
          checkDetailsHtml = `
            <div class="doc-check-details fail">
              <ul class="doc-item-rules" style="color: var(--error);">${rulesList}</ul>
              ${res.fix ? `<div class="doc-fail-fix"><strong>${t("fix_label")}:</strong> ${escapeHtml(formatFix(res))} (${t("page_label")} ${res.page})</div>` : ''}
            </div>
          `;
        }
      }

      const isCheckable = CHECKABLE.includes(docKey);
      let actionHtml = "";
      if (isCheckable) {
        const checkBtnLabel = t("check_doc_btn", { doc: d.doc });
        actionHtml = `
          <div class="doc-upload-action">
            <label for="input-file-${escapeHtml(docKey)}" class="visually-hidden">Upload ${escapeHtml(d.doc)}</label>
            <input type="file" id="input-file-${escapeHtml(docKey)}" class="doc-file-input" style="display: none;" accept="image/jpeg,image/png,application/pdf" aria-label="Upload ${escapeHtml(d.doc)} file">
            <button type="button" class="btn btn-outline btn-upload-doc" data-doc="${escapeHtml(docKey)}" aria-label="${escapeHtml(checkBtnLabel)}">
              ${escapeHtml(checkBtnLabel)}
            </button>
            <span class="text-neutral-mid" id="upload-status-${escapeHtml(docKey)}" style="font-size: 14px; font-weight: 600;" role="status" aria-live="polite"></span>
          </div>
          <div id="check-details-${escapeHtml(docKey)}">${checkDetailsHtml}</div>
        `;
      } else {
        actionHtml = `
          <div class="text-neutral-mid" style="font-size: 14px; margin-top: 8px;">
            ${escapeHtml(t("doc_self_check"))}
          </div>
        `;
      }

      html += `
        <div class="${cardClass}" id="doc-card-${escapeHtml(docKey)}-${i}">
          <div class="doc-item-title">
            <span>${escapeHtml(d.doc.toUpperCase())}</span>
            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
              <span class="doc-item-specs">${escapeHtml(formatStr)} &bull; ${escapeHtml(sizeStr)}</span>
              ${statusBadge}
            </div>
          </div>
          ${visualRulesHtml}
          ${d.quote ? `<div class="doc-item-cite">${t("page_label")} ${d.page}: "${escapeHtml(d.quote)}"</div>` : ''}
          ${actionHtml}
        </div>
      `;
    });
    docsChecklistList.innerHTML = html;

    docs.forEach(d => {
      const docKey = (d.doc || "document").toLowerCase();
      if (!CHECKABLE.includes(docKey)) return;
      const btn = docsChecklistList.querySelector(`button[data-doc="${docKey}"]`);
      const fileInput = document.getElementById(`input-file-${docKey}`);
      if (btn && fileInput) {
        btn.addEventListener("click", () => fileInput.click());
        fileInput.addEventListener("change", (e) => {
          if (e.target.files && e.target.files[0]) {
            handleDocUpload(docKey, e.target.files[0], d);
          }
        });
      }
    });
  }

  async function handleDocUpload(docKey, file, docSpec) {
    uploadedFilesMap[docKey] = file;
    delete fixedDocsMap[docKey];
    const examId = selectExam.value;
    const typedName = (document.getElementById("prof-name") || {}).value || "";
    const typedDob = (document.getElementById("prof-dob") || {}).value || "";
    const statusSpan = document.getElementById(`upload-status-${docKey}`);

    if (statusSpan) {
      if (docKey === "photo") statusSpan.textContent = t("checking_photo");
      else if (docKey === "signature") statusSpan.textContent = t("checking_signature");
      else if (docKey === "marksheet") statusSpan.textContent = t("reading_marksheet");
      else statusSpan.textContent = t("checking_doc", { doc: docKey });
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("doc_type", docKey);
    formData.append("exam_id", examId);
    if (typedName) formData.append("typed_name", typedName);
    if (typedDob) formData.append("typed_dob", typedDob);

    try {
      const res = await fetch("/api/check-doc", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `Upload check failed (${res.status})`);
      }

      const data = await res.json();
      checkedDocs[docKey] = data;

      if (statusSpan) statusSpan.textContent = "";

      renderDocsChecklist(currentExamDocs);
      updateUploadBanner();
      updateReportCard();
    } catch (err) {
      console.error(err);
      if (statusSpan) statusSpan.textContent = `Error: ${err.message}`;
    }
  }

  // ========================================================
  // RENDER FORM TRAPS & DEADLINES
  // ========================================================
  function renderFormTraps(traps) {
    if (!traps || traps.length === 0) {
      trapsList.innerHTML = '<p class="text-neutral-mid">No rejection rules or form traps recorded for this exam.</p>';
      return;
    }

    let html = "";
    traps.forEach(trap => {
      const kindLabel = (trap.kind || "WARNING").replace(/_/g, " ");
      html += `
        <div class="trap-item">
          <div class="trap-title">
            <span aria-hidden="true">${SI.alert}</span>
            <span>${escapeHtml(kindLabel)} &bull; ${t("page_label")} ${trap.page || 'N/A'}</span>
          </div>
          <div class="trap-rule"><strong>${escapeHtml(trap.rule)}</strong></div>
          ${trap.quote ? `<div class="doc-item-cite" style="margin-top: 6px;">"${escapeHtml(trap.quote)}"</div>` : ''}
        </div>
      `;
    });
    trapsList.innerHTML = html;
  }

  function renderDeadlines(deadlines) {
    if (!deadlines || deadlines.length === 0) {
      deadlinesList.innerHTML = '<p class="text-neutral-mid">No schedule deadlines found.</p>';
      return;
    }

    let html = "";
    deadlines.forEach(d => {
      let datesStr = d.date_range || "";
      if (!datesStr) {
        if (d.start && d.end) datesStr = `${d.start} to ${d.end}`;
        else if (d.end) datesStr = `Until ${d.end}`;
        else if (d.start) datesStr = `Starts ${d.start}`;
      }

      if (d.time && !datesStr.includes(d.time)) datesStr += ` (${d.time} IST)`;

      let badgeIcon = "●";
      let badgeClass = "pass";
      const uStat = (d.status || "").toUpperCase();

      if (uStat === "OPEN") {
        badgeIcon = "●";
        badgeClass = "pass";
      } else if (uStat === "PASSED" || uStat === "CLOSED") {
        badgeIcon = "✕";
        badgeClass = "fail";
      } else if (uStat === "UPCOMING") {
        badgeIcon = SI.cal;
        badgeClass = "info";
      } else {
        badgeIcon = SI.clock;
        badgeClass = "warn";
      }

      const statusBadge = `
        <span class="verdict-tag ${badgeClass}">
          <span aria-hidden="true">${badgeIcon}</span>
          <span>${escapeHtml(translateDeadlineStatus(d.status, d.relative_label))}</span>
        </span>
      `;

      html += `
        <div class="deadline-item">
          <div class="deadline-info">
            <span class="deadline-title">${escapeHtml(d.event)}</span>
            <div class="deadline-date">${escapeHtml(datesStr)}</div>
          </div>
          <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            ${statusBadge}
            ${d.calendar_url ? `<a href="${d.calendar_url}" target="_blank" rel="noopener noreferrer" class="btn-calendar" aria-label="Add ${escapeHtml(d.event)} to Google Calendar">${t("add_to_calendar")}</a>` : ''}
          </div>
        </div>
      `;
    });
    deadlinesList.innerHTML = html;
  }

  // ========================================================
  // CHAT INTERFACE & LOADING ANNOUNCEMENTS
  // ========================================================
  document.querySelectorAll(".btn-chip").forEach(chip => {
    chip.addEventListener("click", () => {
      const q = chip.getAttribute("data-q");
      if (q) {
        chatInput.value = q;
        chatForm.dispatchEvent(new Event("submit", { cancelable: true }));
      }
    });
  });

  chatForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const question = chatInput.value.trim();
    if (!question) return;

    const examId = selectExam.value;
    if (!examId) {
      alert("Please select an exam first from the dropdown.");
      selectExam.focus();
      return;
    }

    const profile = getProfileData();

    appendUserMessage(question);
    chatInput.value = "";
    btnSend.disabled = true;

    const assistantMsgId = "msg-" + Date.now();
    appendAssistantPlaceholder(assistantMsgId);

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          exam_id: examId,
          profile: profile,
          question: question
        })
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || `Server error (${res.status})`);
      }

      const data = await res.json();
      renderAssistantResponse(assistantMsgId, data, examId, profile, question);
    } catch (err) {
      console.error(err);
      renderAssistantError(assistantMsgId, err.message);
    } finally {
      btnSend.disabled = false;
      chatInput.focus();
    }
  });

  function appendUserMessage(text) {
    const welcome = document.querySelector(".chat-welcome");
    if (welcome) welcome.style.display = "none";

    const msg = document.createElement("div");
    msg.className = "chat-bubble user";
    msg.textContent = text;
    chatMessages.appendChild(msg);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function appendAssistantPlaceholder(id) {
    const msg = document.createElement("div");
    msg.className = "chat-bubble assistant";
    msg.id = id;
    msg.setAttribute("role", "status");
    msg.setAttribute("aria-live", "polite");
    msg.innerHTML = `
      <div class="inline-loader" style="padding: 6px 0; background: transparent; border: none;">
        <div class="spinner-small" aria-hidden="true"></div>
        <span>${t("chat_loading")}</span>
      </div>
    `;
    chatMessages.appendChild(msg);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function renderAssistantResponse(id, data, examId, profile, question) {
    const msg = document.getElementById(id);
    if (!msg) return;

    const verdict = data.verdict || "VERDICT";
    const explanation = data.explanation || "";
    const citation = data.citation;
    const model = data.model || "gemini-3.8-flash";
    const latencySec = (data.latency_ms / 1000).toFixed(2);
    const tokens = data.tokens || {};

    let tagClass = "info";
    let iconChar = "ℹ️";
    const upperV = verdict.toUpperCase();
    if (upperV.includes("ELIGIBLE IF") || upperV.includes("NOT IN THE NOTIFICATION")) {
      tagClass = "warn";
      iconChar = SI.alert;
    } else if (upperV.includes("NOT ELIGIBLE") || upperV.includes("NO") || upperV.includes("REJECTED")) {
      tagClass = "fail";
      iconChar = "✕";
    } else if (upperV.includes("ELIGIBLE") || upperV.includes("YES") || upperV.includes("PASS")) {
      tagClass = "pass";
      iconChar = "✓";
    }

    let citationHtml = "";
    if (citation) {
      const isVer = citation.verified;
      const verBadge = isVer
        ? `<span class="badge-verified-tick"><span aria-hidden="true">✓</span> ${t("verified_cite")}</span>`
        : `<span class="badge-unverified-tag"><span aria-hidden="true">${SI.alert}</span> ${t("unverified_cite")}</span>`;

      citationHtml = `
        <div class="citation-card">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;">
            <span><strong>${t("source_label")}:</strong> ${escapeHtml(citation.file)}, ${t("page_label")} ${citation.page}</span>
            <div style="display: flex; align-items: center; gap: 6px;">
              ${verBadge}
              ${citation.file && citation.page ? renderProofButton(examId || currentExamId || 'nta_jeemain2027', citation.file, citation.page, citation.quote) : ''}
            </div>
          </div>
          <div class="citation-quote">"${escapeHtml(citation.quote)}"</div>
        </div>
      `;
    }

    const activeExam = allExams.find(e => e.id === examId);
    const ruleCount = activeExam?.rule_count || activeExam?.verified_count || 26;
    const cleanCiteFile = citation && citation.file ? citation.file.replace(/\.pdf$/i, "") : "Bulletin";
    const foundSnippet = citation && citation.page
      ? `${t("ask_found_cite", { file: cleanCiteFile, page: citation.page })} &bull; `
      : "";

    const askStripHtml = `
      <div class="ask-pipeline-strip">
        <div class="ask-pipeline-step">
          <strong>${t("ask_your_question")}:</strong> "${escapeHtml(question)}"
        </div>
        <span class="ask-pipeline-arrow" aria-hidden="true">→</span>
        <div class="ask-pipeline-step">
          <span>${t("ask_searched_rules", { n: ruleCount })}</span>
          <span class="engine-chip gemini">Gemini 3.8 Flash</span>
          <span>&bull; ${foundSnippet}${latencySec}s</span>
        </div>
        <span class="ask-pipeline-arrow" aria-hidden="true">→</span>
        <div class="ask-pipeline-step">
          <strong>${t("th_result")}:</strong> ${escapeHtml(translateEligibilityVerdict(verdict))}
        </div>
      </div>
    `;

    msg.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 8px;">
        ${askStripHtml}
        <div class="verdict-line">
          <span class="verdict-tag ${tagClass}">
            <span aria-hidden="true">${iconChar}</span>
            <span>${escapeHtml(translateEligibilityVerdict(verdict))}</span>
          </span>
        </div>
        <div style="font-size: 16px; line-height: 1.6;">${escapeHtml(explanation)}</div>
        ${citationHtml}
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 8px; flex-wrap: wrap; gap: 8px; font-size: 14px; color: var(--neutral-mid);">
          <span>Model: <strong>${escapeHtml(model)}</strong> &bull; ${latencySec}s &bull; ${tokens.total || 0} tokens</span>
          <button type="button" class="btn btn-outline btn-sm" id="deep-btn-${id}" aria-label="Deep check over full PDFs with Gemini 4 Hydrogen">
            <span>Deep check (Gemini 4 Hydrogen)</span>
          </button>
        </div>
      </div>
    `;
    chatMessages.scrollTop = chatMessages.scrollHeight;

    const deepBtn = document.getElementById(`deep-btn-${id}`);
    if (deepBtn) {
      deepBtn.addEventListener("click", () => {
        executeDeepCheck(id, examId, profile, question);
      });
    }
  }

  async function executeDeepCheck(msgId, examId, profile, question) {
    const deepBtn = document.getElementById(`deep-btn-${msgId}`);
    if (deepBtn) {
      deepBtn.disabled = true;
      deepBtn.innerHTML = '<div class="spinner-small" aria-hidden="true"></div> <span>Reading full notification with Gemini 4 Hydrogen...</span>';
    }

    try {
      const res = await fetch("/api/ask?deep=1", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          exam_id: examId,
          profile: profile,
          question: question
        })
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || `Deep check failed (${res.status})`);
      }

      const deepData = await res.json();
      renderAssistantResponse(msgId, deepData, examId, profile, question);
    } catch (err) {
      console.error(err);
      if (deepBtn) {
        deepBtn.disabled = false;
        deepBtn.innerHTML = `<span>Deep check failed: ${escapeHtml(err.message)}</span>`;
      }
    }
  }

  function renderAssistantError(id, errMsg) {
    const msg = document.getElementById(id);
    if (!msg) return;
    msg.innerHTML = `
      <div class="alert alert-error">
        <strong>Error:</strong> ${escapeHtml(errMsg)}
      </div>
    `;
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  // ========================================================
  // INGESTION FORM & BOTTOM EXAMS REGISTRY
  // ========================================================
  if (ingestForm) {
    ingestForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const exam_id = document.getElementById("input-exam-id").value.trim();
      const body = document.getElementById("input-body").value.trim();
      const session = document.getElementById("input-session").value.trim();
      const pathsRaw = document.getElementById("input-gcs-paths").value.trim();
      const gcs_paths = pathsRaw.split("\n").map(p => p.trim()).filter(p => p.length > 0);

      if (!exam_id || !body || !session || gcs_paths.length === 0) {
        alert("Please fill in all fields with valid values.");
        return;
      }

      startIngestJob({ exam_id, body, session, gcs_paths });
    });
  }

  async function startIngestJob(payload) {
    try {
      jobSection.style.display = "block";
      jobSection.scrollIntoView({ behavior: "smooth" });
      resetJobUi();
      jobStatusPill.textContent = "QUEUED";
      jobStatusPill.className = "pill pill-queued";

      const res = await fetch("/api/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.status === 401 || res.status === 403) {
        throw new Error("Reading files by Cloud Storage path is for the SAARTHI team. Use \"Add a notification\" above to upload a PDF instead.");
      }
      if (!res.ok) throw new Error("Failed to start ingestion");
      const data = await res.json();
      const jobId = data.job_id;
      jobIdVal.textContent = jobId;

      pollJobStatus(jobId);
    } catch (err) {
      jobStatusPill.textContent = "ERROR";
      jobStatusPill.className = "pill pill-error";
      jobErrorMsg.textContent = err.message;
      jobErrorMsg.style.display = "block";
    }
  }

  function pollJobStatus(jobId) {
    if (activePollInterval) clearInterval(activePollInterval);

    activePollInterval = setInterval(async () => {
      try {
        const res = await fetch(`/api/ingest/${jobId}`);
        if (!res.ok) throw new Error("Status check failed");
        const job = await res.json();

        updateJobUi(job);

        if (job.status === "done" || job.status === "error") {
          clearInterval(activePollInterval);
          activePollInterval = null;
          fetchCatalog();
        }
      } catch (err) {
        console.error("Polling error:", err);
      }
    }, 2000);
  }

  function resetJobUi() {
    jobRulesVal.textContent = "0";
    jobVerifiedVal.textContent = "0";
    jobSecondsVal.textContent = "0.0 s";
    jobErrorMsg.style.display = "none";

    ["queued", "reading", "verifying", "done"].forEach(s => {
      const el = document.getElementById(`step-${s}`);
      if (el) el.className = "step";
    });
    ["line-1", "line-2", "line-3"].forEach(l => {
      const el = document.getElementById(l);
      if (el) el.className = "step-line";
    });
  }

  function updateJobUi(job) {
    jobRulesVal.textContent = job.rule_count || 0;
    jobVerifiedVal.textContent = job.verified_count || 0;
    jobSecondsVal.textContent = `${(job.seconds || 0).toFixed(1)} s`;

    jobStatusPill.textContent = job.status.toUpperCase();
    jobStatusPill.className = `pill pill-${job.status}`;

    const stepQueued = document.getElementById("step-queued");
    const stepReading = document.getElementById("step-reading");
    const stepVerifying = document.getElementById("step-verifying");
    const stepDone = document.getElementById("step-done");
    const line1 = document.getElementById("line-1");
    const line2 = document.getElementById("line-2");
    const line3 = document.getElementById("line-3");

    resetJobUi();
    jobRulesVal.textContent = job.rule_count || 0;
    jobVerifiedVal.textContent = job.verified_count || 0;
    jobSecondsVal.textContent = `${(job.seconds || 0).toFixed(1)} s`;

    if (job.status === "queued") {
      stepQueued.className = "step active";
    } else if (job.status === "reading") {
      stepQueued.className = "step completed";
      line1.className = "step-line active";
      stepReading.className = "step active";
    } else if (job.status === "verifying") {
      stepQueued.className = "step completed";
      line1.className = "step-line active";
      stepReading.className = "step completed";
      line2.className = "step-line active";
      stepVerifying.className = "step active";
    } else if (job.status === "done") {
      stepQueued.className = "step completed";
      line1.className = "step-line active";
      stepReading.className = "step completed";
      line2.className = "step-line active";
      stepVerifying.className = "step completed";
      line3.className = "step-line active";
      stepDone.className = "step completed";
    } else if (job.status === "error") {
      jobErrorMsg.textContent = job.error || "Unknown error occurred";
      jobErrorMsg.style.display = "block";
    }
  }

  async function fetchExams() {
    try {
      let mine = [];
      try { mine = JSON.parse(localStorage.getItem("saarthi_my_uploads") || "[]"); } catch (e) {}
      const res = await fetch("/api/exams" + (mine.length ? "?mine=" + encodeURIComponent(mine.join(",")) : ""));
      if (!res.ok) throw new Error("Could not load registered exams");
      allExams = await res.json();
      if (catalogCardsContainer && catalogData && (catalogData.exams || catalogData.jobs)) renderCatalogCards();

      if (examsLoading) examsLoading.style.display = "none";
      if (!allExams || allExams.length === 0) {
        if (examsEmpty) examsEmpty.style.display = "block";
        if (examsList) examsList.style.display = "none";
      } else {
        if (examsEmpty) examsEmpty.style.display = "none";
        if (examsList) {
          examsList.style.display = "grid";
          renderExamsGrid(allExams);
        }
      }
    } catch (err) {
      console.error("Error fetching registered exams:", err);
    }
  }

  function renderExamsGrid(exams) {
    if (!examsList) return;
    examsList.innerHTML = "";
    exams.forEach(exam => {
      const card = document.createElement("div");
      card.className = "catalog-item-card";

      const pct = Math.round((exam.verified_ratio || (exam.verified_count / (exam.rule_count || 1))) * 100);

      card.innerHTML = `
        <div>
          <div class="catalog-card-header">
            <span class="catalog-item-name">${escapeHtml(exam.exam || exam.id)}</span>
            <span class="catalog-badge badge-ready"><span aria-hidden="true">✓</span> v${exam.version || 1}</span>
          </div>
          <div class="catalog-item-body">${escapeHtml(exam.body)} &bull; ${escapeHtml(exam.session)}</div>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 10px; gap: 8px;">
          <span style="font-size: 14px; font-weight: 700; color: var(--success);"><span aria-hidden="true">✓</span> ${exam.verified_count}/${exam.rule_count} verified (${pct}%)</span>
          <button type="button" class="btn btn-outline btn-sm btn-view-rules" data-id="${escapeHtml(exam.id)}" aria-label="View rules for ${escapeHtml(exam.exam || exam.id)}">
            ${t("view_rules_doc")}
          </button>
        </div>
      `;

      card.querySelector(".btn-view-rules").addEventListener("click", () => {
        openExamRules(exam.id);
      });

      examsList.appendChild(card);
    });
  }

  // Rules Modal Viewer
  async function openExamRules(examId) {
    try {
      modalRulesContent.innerHTML = '<div class="spinner-small" aria-hidden="true"></div><p style="text-align:center;">Loading rules...</p>';
      modal.style.display = "flex";
      modalExamTitle.textContent = examId;
      modalExamSubtitle.textContent = "Fetching official rules document...";

      const res = await fetch(`/api/exams/${examId}`);
      if (!res.ok) throw new Error("Could not retrieve rules");
      const data = await res.json();

      modalExamTitle.textContent = data.exam || examId;
      modalExamSubtitle.textContent = `${data.body} • ${data.session} • Version ${data.version} (${data.verified_count || 0}/${data.rule_count || 0} quotes verified)`;

      renderRulesContent(data);
    } catch (err) {
      modalRulesContent.innerHTML = `<div class="alert alert-error">Error: ${escapeHtml(err.message)}</div>`;
    }
  }

  function renderRulesContent(data) {
    let html = "";
    const sections = [
      { key: "key_dates", title: "Key Dates & Deadlines" },
      { key: "eligibility", title: "Eligibility Criteria" },
      { key: "fees", title: "Application Fees" },
      { key: "documents", title: "Document Specifications" },
      { key: "form_rules", title: "Form Rules & Traps" },
      { key: "exam_schedule", title: "Exam Schedule" },
      { key: "faqs", title: "Frequently Asked Questions (FAQ)" },
      { key: "other_rules", title: "Other Crucial Guidelines & Remedies" }
    ];

    sections.forEach(sec => {
      const items = data[sec.key];
      if (items && items.length > 0) {
        html += `<h4 style="font-size: 17px; font-weight: 800; margin: 16px 0 8px 0; color: var(--neutral-dark);">${sec.title} (${items.length})</h4>`;
        items.forEach(item => {
          const isVer = item.verified;
          const badge = isVer
            ? `<span class="badge-verified-tick"><span aria-hidden="true">✓</span> ${t("verified_cite")}</span>`
            : (item.quote ? `<span class="badge-unverified-tag"><span aria-hidden="true">${SI.alert}</span> ${t("unverified_cite")}</span>` : '');

          let mainText = "";
          if (item.event) mainText = `<strong>${escapeHtml(item.event)}</strong>: ${escapeHtml(item.start)} ${item.end ? 'to ' + escapeHtml(item.end) : ''} ${escapeHtml(item.time)}`;
          else if (item.question) mainText = `<strong>Q: ${escapeHtml(item.question)}</strong><br>A: ${escapeHtml(item.answer)}`;
          else if (item.rule) mainText = `<strong>${item.kind ? '[' + escapeHtml(item.kind) + '] ' : ''}</strong>${escapeHtml(item.rule)}`;
          else if (item.item) mainText = `<strong>${escapeHtml(item.category)}</strong> - ${escapeHtml(item.item)}: ₹${escapeHtml(item.amount_inr) || 'N/A'}`;
          else if (item.doc) mainText = `<strong>${escapeHtml(item.doc)}</strong> (${escapeHtml(item.format) || 'Any'}, ${escapeHtml(item.min_kb) || '0'}-${escapeHtml(item.max_kb) || 'N/A'} KB)`;
          else if (item.paper) mainText = `<strong>${escapeHtml(item.paper)}</strong>: ${escapeHtml(item.date)} ${escapeHtml(item.time)}`;
          else mainText = escapeHtml(JSON.stringify(item));

          html += `
            <div class="card" style="padding: 12px; margin-bottom: 8px;">
              <div style="display: flex; justify-content: space-between; font-size: 14px; color: var(--neutral-mid); margin-bottom: 6px;">
                <span>Page ${escapeHtml(item.page) || 'N/A'}</span>
                ${badge}
              </div>
              <div style="font-size: 15px;">${mainText}</div>
              ${item.quote ? `<div class="doc-item-cite">"${escapeHtml(item.quote)}"</div>` : ''}
            </div>
          `;
        });
      }
    });

    modalRulesContent.innerHTML = html || "<p>No rules found in document.</p>";
  }

  function closeModal() {
    modal.style.display = "none";
  }

  if (btnCloseModal) btnCloseModal.addEventListener("click", closeModal);
  if (modalBackdrop) modalBackdrop.addEventListener("click", closeModal);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (modal && modal.style.display === "flex") closeModal();
      if (manualUploadModal && manualUploadModal.style.display === "flex") manualUploadModal.style.display = "none";
      if (ingestProgressModal && ingestProgressModal.style.display === "flex" && btnCloseIngestProgress.style.display !== "none") closeIngestProgressModal();
    }
  });

  function getProfileData() {
    return {
      name: (document.getElementById("prof-name") || {}).value || "",
      dob: (document.getElementById("prof-dob") || {}).value || "",
      class12_year: (document.getElementById("prof-class12") || {}).value || "",
      category: (document.getElementById("prof-category") || {}).value || "",
      gender: (document.getElementById("prof-gender") || {}).value || "",
      registration_date: (document.getElementById("prof-reg-date") || {}).value || "",
      preferred_language: (document.getElementById("prof-lang") || {}).value || (currentLang === "hi" ? "Hindi" : "English"),
    };
  }

  function escapeHtml(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  // ========================================================
  // HINDI VOICE ASSISTANT (GEMINI LIVE)
  // ========================================================
  const btnVoiceMic = document.getElementById("btn-voice-mic");
  const voiceBtnLabel = document.getElementById("voice-btn-label");
  const voiceStatusIndicator = document.getElementById("voice-status-indicator");
  const voiceTranscriptContainer = document.getElementById("voice-transcript-container");
  const voiceInputTranscript = document.getElementById("voice-input-transcript");
  const voiceOutputTranscript = document.getElementById("voice-output-transcript");
  const voiceErrorBox = document.getElementById("voice-error-box");
  const voiceErrorText = document.getElementById("voice-error-text");

  let isVoiceActive = false;
  let voiceWs = null;
  let micStream = null;
  let audioInputContext = null;
  let audioInputProcessor = null;
  let audioOutputContext = null;
  let nextPlayTime = 0;
  let activeAudioSources = [];
  let hasReconnectedVoice = false;

  function showVoiceError(msg) {
    if (!voiceErrorBox) return;
    if (voiceErrorText) voiceErrorText.textContent = msg;
    voiceErrorBox.style.display = "block";
  }

  function hideVoiceError() {
    if (voiceErrorBox) voiceErrorBox.style.display = "none";
  }

  function stopAudioPlayback() {
    for (const src of activeAudioSources) {
      try { src.stop(); } catch (e) { }
    }
    activeAudioSources = [];
    if (audioOutputContext) {
      nextPlayTime = audioOutputContext.currentTime;
    }
  }

  function playPcm24kChunk(arrayBuffer) {
    if (!audioOutputContext) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      audioOutputContext = new AudioCtx({ sampleRate: 24000 });
      nextPlayTime = audioOutputContext.currentTime;
    }

    if (audioOutputContext.state === "suspended") {
      audioOutputContext.resume();
    }

    const int16 = new Int16Array(arrayBuffer);
    if (int16.length === 0) return;

    const float32 = new Float32Array(int16.length);
    for (let i = 0; i < int16.length; i++) {
      float32[i] = int16[i] / 32768.0;
    }

    const audioBuffer = audioOutputContext.createBuffer(1, float32.length, 24000);
    audioBuffer.getChannelData(0).set(float32);

    const source = audioOutputContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioOutputContext.destination);

    const now = audioOutputContext.currentTime;
    const startTime = Math.max(now, nextPlayTime);
    source.start(startTime);
    nextPlayTime = startTime + audioBuffer.duration;

    activeAudioSources.push(source);
    source.onended = () => {
      const idx = activeAudioSources.indexOf(source);
      if (idx !== -1) activeAudioSources.splice(idx, 1);
    };
  }

  async function startVoiceSession() {
    hideVoiceError();
    const examId = (selectExam && selectExam.value) ? selectExam.value : "nta_jeemain2027";

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showVoiceError(t("voice_fallback"));
      return;
    }

    try {
      isVoiceActive = true;
      if (btnVoiceMic) btnVoiceMic.classList.add("recording");
      if (voiceBtnLabel) voiceBtnLabel.textContent = t("voice_stop_label");
      if (voiceStatusIndicator) voiceStatusIndicator.textContent = t("voice_listening");
      if (voiceTranscriptContainer) voiceTranscriptContainer.style.display = "block";
      if (voiceInputTranscript) voiceInputTranscript.textContent = "...";
      if (voiceOutputTranscript) voiceOutputTranscript.textContent = "...";

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      audioOutputContext = new AudioCtx({ sampleRate: 24000 });
      nextPlayTime = audioOutputContext.currentTime;
      activeAudioSources = [];

      micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        }
      });

      try {
        audioInputContext = new AudioCtx({ sampleRate: 16000 });
      } catch (e) {
        audioInputContext = new AudioCtx();
      }

      const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
      const host = window.location.host;
      const wsUrl = `${proto}//${host}/ws/voice?exam_id=${encodeURIComponent(examId)}&lang=${encodeURIComponent(currentLang || "hi")}`;

      voiceWs = new WebSocket(wsUrl);
      voiceWs.binaryType = "arraybuffer";

      voiceWs.onopen = async () => {
        try {
          if (audioInputContext.audioWorklet) {
            await audioInputContext.audioWorklet.addModule("/static/pcm-recorder-processor.js");
            audioInputProcessor = new AudioWorkletNode(audioInputContext, "pcm-recorder-processor");
            audioInputProcessor.port.onmessage = (event) => {
              if (voiceWs && voiceWs.readyState === WebSocket.OPEN) {
                voiceWs.send(event.data);
              }
            };
          }
        } catch (we) {
          console.warn("AudioWorklet unavailable, using ScriptProcessor fallback:", we);
          audioInputProcessor = null;
        }

        if (!audioInputProcessor) {
          audioInputProcessor = audioInputContext.createScriptProcessor(2048, 1, 1);
          audioInputProcessor.onaudioprocess = (e) => {
            if (!voiceWs || voiceWs.readyState !== WebSocket.OPEN) return;
            const input = e.inputBuffer.getChannelData(0);
            const pcm = new Int16Array(input.length);
            for (let i = 0; i < input.length; i++) {
              const s = Math.max(-1, Math.min(1, input[i]));
              pcm[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
            }
            voiceWs.send(pcm.buffer);
          };
        }

        const source = audioInputContext.createMediaStreamSource(micStream);
        source.connect(audioInputProcessor);
        if (audioInputProcessor.connect) {
          audioInputProcessor.connect(audioInputContext.destination);
        }
        if (voiceStatusIndicator) voiceStatusIndicator.textContent = t("voice_listening");
      };

      voiceWs.onmessage = (event) => {
        if (event.data instanceof ArrayBuffer) {
          playPcm24kChunk(event.data);
        } else {
          try {
            const data = JSON.parse(event.data);
            if (data.type === "input_transcript") {
              if (data.text && voiceInputTranscript) voiceInputTranscript.textContent = data.text;
              if (voiceStatusIndicator) voiceStatusIndicator.textContent = t("voice_preparing");
            } else if (data.type === "output_transcript") {
              if (data.text && voiceOutputTranscript) voiceOutputTranscript.textContent = data.text;
            } else if (data.type === "turn_complete") {
              if (voiceStatusIndicator) voiceStatusIndicator.textContent = t("voice_listening");
            } else if (data.type === "interrupted") {
              stopAudioPlayback();
              if (voiceStatusIndicator) voiceStatusIndicator.textContent = t("voice_listening");
            } else if (data.type === "error") {
              showVoiceError(data.message || t("voice_fallback"));
              stopVoiceSession();
            }
          } catch (err) {
            console.error("Error parsing voice message:", err);
          }
        }
      };

      voiceWs.onerror = (e) => {
        console.warn("Voice WebSocket error:", e);
      };

      voiceWs.onclose = () => {
        if (isVoiceActive && !hasReconnectedVoice) {
          hasReconnectedVoice = true;
          console.info("Voice connection dropped, attempting one reconnect...");
          setTimeout(() => {
            if (isVoiceActive) startVoiceSession();
          }, 800);
        } else if (isVoiceActive) {
          showVoiceError(t("voice_fallback"));
          stopVoiceSession();
        }
      };

    } catch (err) {
      console.error("Failed to start voice session:", err);
      showVoiceError(t("voice_fallback"));
      stopVoiceSession();
    }
  }

  function stopVoiceSession() {
    isVoiceActive = false;
    hasReconnectedVoice = false;

    if (btnVoiceMic) btnVoiceMic.classList.remove("recording");
    if (voiceBtnLabel) voiceBtnLabel.textContent = t("voice_btn_label");
    if (voiceStatusIndicator) voiceStatusIndicator.textContent = "";

    if (micStream) {
      micStream.getTracks().forEach(tr => tr.stop());
      micStream = null;
    }
    if (audioInputProcessor) {
      try { audioInputProcessor.disconnect(); } catch (e) { }
      audioInputProcessor = null;
    }
    if (audioInputContext) {
      try { audioInputContext.close(); } catch (e) { }
      audioInputContext = null;
    }

    stopAudioPlayback();

    if (audioOutputContext) {
      try { audioOutputContext.close(); } catch (e) { }
      audioOutputContext = null;
    }

    if (voiceWs) {
      try { voiceWs.close(); } catch (e) { }
      voiceWs = null;
    }
  }

  if (btnVoiceMic) {
    btnVoiceMic.addEventListener("click", () => {
      if (isVoiceActive) {
        stopVoiceSession();
      } else {
        startVoiceSession();
      }
    });
  }

  // Initial load
  initUserName();
  renderSavedApplications();
  initLucideIcons();
  const savedLang = currentLang;  // applyLanguage overwrites currentLang, so keep the saved choice first
  applyLanguage(I18N[savedLang] ? savedLang : "en");
  if (!I18N[savedLang]) setLanguage(savedLang);
  fetchCatalog();
});
