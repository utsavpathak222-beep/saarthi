// Runs the fill when SAARTHI's own sample portal asks (the tour's demo button), so a jury can watch it
// without hunting for the toolbar icon. bridge.js only forwards this from the exact SAARTHI origin.
importScripts("autofill.js");

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (!msg || msg.type !== "fill" || !sender.tab) return;
  if (!SAARTHI_BASE.test(new URL(sender.tab.url).origin)) return;
  const tabId = sender.tab.id;
  const progress = (stage, detail) => chrome.tabs.sendMessage(tabId, { type: "progress", stage, detail }).catch(() => {});
  // Use the exam the student picked in the popup for this site, so the demo button fills the same way.
  chrome.storage.local.get("examByHost", ({ examByHost }) => {
    const examId = (examByHost || {})[new URL(sender.tab.url).host] || "";
    saarthiFill(tabId, true, progress, examId)
      .then((result) => reply({ ok: true, result: Object.assign({ examId }, result) }))
      .catch((e) => reply({ ok: false, error: e.message }));
  });
  return true; // reply comes later
});
