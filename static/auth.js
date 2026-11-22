/* SAARTHI sign-in (Firebase Auth, email link + Google) and an authenticated fetch helper.
   The Firebase web config is public by design; access is enforced on the server. */
(function () {
  const config = {
    apiKey: "AIzaSyAscDYjILS7_pTimWMWPDIhuKZGQe0Mzlc",
    authDomain: "saarthi-buildathon-2026.firebaseapp.com",
    projectId: "saarthi-buildathon-2026",
    appId: "1:321232997426:web:75b42c525eeaf14efcc02b",
  };
  firebase.initializeApp(config);
  const auth = firebase.auth();
  const EMAIL_KEY = "saarthi_signin_email";
  const listeners = [];
  let ready = false;

  function store(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  async function completeEmailLink() {
    if (!auth.isSignInWithEmailLink(location.href)) return;
    let email = read(EMAIL_KEY);
    if (!email) email = window.prompt("Confirm your email to finish signing in");
    if (!email) return;
    await auth.signInWithEmailLink(email, location.href);
    store(EMAIL_KEY, null);
    history.replaceState(null, "", location.pathname + location.hash);
  }

  const SA = {
    auth,
    user: () => auth.currentUser,
    onChange(fn) { listeners.push(fn); if (ready) fn(auth.currentUser); },
    async sendLink(email, next) {
      const url = location.origin + (next || location.pathname);
      await auth.sendSignInLinkToEmail(email, { url, handleCodeInApp: true });
      store(EMAIL_KEY, email);
    },
    async google() {
      await auth.signInWithPopup(new firebase.auth.GoogleAuthProvider());
    },
    async signOut() { await auth.signOut(); },
    async token() { return auth.currentUser ? auth.currentUser.getIdToken() : null; },
    async api(path, opts = {}) {
      const headers = Object.assign({}, opts.headers || {});
      const t = await SA.token();
      if (t) headers["Authorization"] = "Bearer " + t;
      if (opts.json !== undefined) { headers["Content-Type"] = "application/json"; opts.body = JSON.stringify(opts.json); }
      const res = await fetch(path, Object.assign({}, opts, { headers }));
      if (!res.ok) {
        let msg = res.statusText;
        try { const j = await res.json(); msg = j.detail || msg; } catch (e) {}
        const err = new Error(msg); err.status = res.status; throw err;
      }
      const ct = res.headers.get("content-type") || "";
      return ct.includes("application/json") ? res.json() : res;
    },
  };
  window.SA = SA;

  completeEmailLink().catch((e) => console.warn("email link", e)).finally(() => {
    auth.onAuthStateChanged((u) => { ready = true; listeners.forEach((fn) => fn(u)); });
  });
})();
