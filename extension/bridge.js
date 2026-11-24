// Runs only on SAARTHI pages. Receives the extension key when the student clicks "Connect extension",
// and relays the sample portal's "Fill this page" demo button to the extension.
// The manifest has to match *.a.run.app (tag URLs), so the exact SAARTHI origin is checked here:
// no other Cloud Run site can hand the extension a key or redirect where it sends form fields.
const SAARTHI_ORIGIN = /^(https:\/\/([a-z0-9-]+---)?(saarthi-tzmkvprbra-el\.a\.run\.app|saarthi-321232997426\.asia-south1\.run\.app)|http:\/\/localhost:8090)$/;
if (SAARTHI_ORIGIN.test(location.origin)) {
document.documentElement.dataset.saarthiExt = "1";
document.documentElement.dataset.saarthiExtFill = "1"; // this version can fill from the page's demo button
const toPage = (msg) => window.postMessage(Object.assign({ source: "saarthi-ext" }, msg), location.origin);
window.addEventListener("message", (e) => {
  if (e.source !== window || !e.data || e.data.source !== "saarthi-page") return;
  if (e.data.type === "connect" && typeof e.data.key === "string" && e.data.key.startsWith("sdk_")) {
    chrome.storage.local.set({ key: e.data.key, base: location.origin, email: e.data.email || "" }, () => toPage({ type: "connected" }));
  }
  if (e.data.type === "disconnect") {
    chrome.storage.local.remove(["key", "base", "email", "examByHost"], () => toPage({ type: "disconnected" }));
  }
  if (e.data.type === "status") {
    chrome.storage.local.get(["key", "email"], (c) => toPage({ type: "status", connected: !!c.key, email: c.email || "" }));
  }
  // Only the sample portal may trigger a fill: on real portals the student clicks the toolbar icon.
  if (e.data.type === "fill" && location.pathname === "/demo-portal") {
    chrome.runtime.sendMessage({ type: "fill" }, (r) => {
      if (chrome.runtime.lastError) r = { ok: false, error: chrome.runtime.lastError.message };
      toPage(Object.assign({ type: "filled" }, r));
    });
  }
});
chrome.runtime.onMessage.addListener((msg) => {
  if (msg && msg.type === "progress") toPage({ type: "progress", stage: msg.stage, detail: msg.detail || {} });
});
}
