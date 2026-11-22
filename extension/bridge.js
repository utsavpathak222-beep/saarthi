// Runs only on SAARTHI pages. Receives the extension key when the student clicks "Connect extension".
// The manifest has to match *.a.run.app (tag URLs), so the exact SAARTHI origin is checked here:
// no other Cloud Run site can hand the extension a key or redirect where it sends form fields.
const SAARTHI_ORIGIN = /^(https:\/\/([a-z0-9-]+---)?saarthi-tzmkvprbra-el\.a\.run\.app|http:\/\/localhost:8090)$/;
if (SAARTHI_ORIGIN.test(location.origin)) {
document.documentElement.dataset.saarthiExt = "1";
window.addEventListener("message", (e) => {
  if (e.source !== window || !e.data || e.data.source !== "saarthi-page") return;
  if (e.data.type === "connect" && typeof e.data.key === "string" && e.data.key.startsWith("sdk_")) {
    chrome.storage.local.set({ key: e.data.key, base: location.origin, email: e.data.email || "" }, () => {
      window.postMessage({ source: "saarthi-ext", type: "connected" }, location.origin);
    });
  }
  if (e.data.type === "disconnect") {
    chrome.storage.local.remove(["key", "base", "email"], () => {
      window.postMessage({ source: "saarthi-ext", type: "disconnected" }, location.origin);
    });
  }
});
}
