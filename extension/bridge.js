// Runs only on SAARTHI pages. Receives the extension key when the student clicks "Connect extension".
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
