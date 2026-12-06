/* ==========================================================================
   PULSECLIENT — VIVID ENGINE
   Adds the scroll progress rail, cascades reveal delays and drives the
   cursor-follow lights in the hero. Motion-safe and dependency-free.
   ========================================================================== */
(function () {
  "use strict";

  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const lowPower = root.classList.contains("px-perf");

  /* -------------------------------------------------- scroll progress rail */
  let bar = document.querySelector(".px-progress");
  if (!bar) {
    bar = document.createElement("div");
    bar.className = "px-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);
  }

  let scrollFrame = 0;
  const paintProgress = () => {
    scrollFrame = 0;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const y = window.scrollY || window.pageYOffset || 0;
    const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
    bar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
  };
  const queueProgress = () => {
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(paintProgress);
  };

  window.addEventListener("scroll", queueProgress, { passive: true });
  window.addEventListener("resize", queueProgress, { passive: true });
  paintProgress();

  /* ------------------------------------------- cascade the reveal delays */
  const cascade = document.querySelectorAll(".px-card, .px-step, .px-faq .faq-item");
  cascade.forEach((el, i) => {
    if (el.style.getPropertyValue("--d")) return;
    el.style.setProperty("--d", Math.min(i * 65, 390) + "ms");
  });

  if (reduceMotion || lowPower || !finePointer) return;

  /* --------------------------------------------- cursor light in the hero */
  const hero = document.querySelector(".px-hero");
  const heroVisual = document.querySelector(".px-hero-visual");

  let raf = 0;
  let nextX = 0;
  let nextY = 0;
  let target = null;

  const apply = () => {
    raf = 0;
    if (!target) return;
    if (target === hero) {
      target.style.setProperty("--vv-hx", nextX.toFixed(1) + "%");
      target.style.setProperty("--vv-hy", nextY.toFixed(1) + "%");
    } else {
      target.style.setProperty("--vv-vx", nextX.toFixed(1) + "%");
      target.style.setProperty("--vv-vy", nextY.toFixed(1) + "%");
    }
  };

  const landingPage = document.getElementById("landing-page");

  const track = (el) => {
    if (!el) return;
    let lastClientX = 0;
    let lastClientY = 0;
    el.addEventListener(
      "pointermove",
      (e) => {
        if (root.classList.contains("px-perf")) return;
        if (landingPage && landingPage.classList.contains("hidden")) return;
        lastClientX = e.clientX;
        lastClientY = e.clientY;
        target = el;
        if (raf) return;
        raf = requestAnimationFrame(() => {
          if (!target) { raf = 0; return; }
          const r = target.getBoundingClientRect();
          if (!r.width || !r.height) { raf = 0; return; }
          nextX = ((lastClientX - r.left) / r.width) * 100;
          nextY = ((lastClientY - r.top) / r.height) * 100;
          apply();
        });
      },
      { passive: true }
    );
  };

  track(hero);
  track(heroVisual);
})();
