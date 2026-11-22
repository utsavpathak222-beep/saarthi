// Saarthi buddy: eyes follow the pointer, and a tap makes it hop and wave. Purely decorative.
(function () {
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return;
  const tracks = () => document.querySelectorAll(".buddy-svg .m-track");
  let raf = 0, px = 0, py = 0;
  function update() {
    raf = 0;
    tracks().forEach(t => {
      const svg = t.ownerSVGElement;
      const r = svg.getBoundingClientRect();
      if (!r.width) return;
      const dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height * 0.45);
      const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 260);
      t.setAttribute("transform", `translate(${(dx / d * 2.6 * k).toFixed(2)} ${(dy / d * 2 * k).toFixed(2)})`);
    });
  }
  window.addEventListener("pointermove", e => {
    px = e.clientX; py = e.clientY;
    if (!raf) raf = requestAnimationFrame(update);
  }, { passive: true });

  function poke(el) {
    el.classList.remove("poke");
    void el.offsetWidth; // restart the animation
    el.classList.add("poke");
    setTimeout(() => el.classList.remove("poke"), 1300);
  }
  document.addEventListener("click", e => {
    const m = e.target.closest && e.target.closest("#hero-saarthi-mascot");
    if (m) poke(m);
  });
  // a friendly hello wave shortly after the page opens
  window.addEventListener("load", () => {
    const m = document.getElementById("hero-saarthi-mascot");
    if (m) setTimeout(() => poke(m), 900);
  });
})();
