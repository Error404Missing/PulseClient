/* ==========================================================================
   PulseClient — New Year & Winter Luxury Edition (JS Scene & Particle Engine)
   Modular, GPU-friendly, pointer-safe, and respects prefers-reduced-motion.
   ========================================================================== */

(function () {
  "use strict";

  const root = document.documentElement;
  root.classList.add("xms");

  const reduceMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: fine)").matches;

  const NS = "http://www.w3.org/2000/svg";

  function el(tag, className, attrs) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        node.setAttribute(k, v);
      }
    }
    return node;
  }

  function svgEl(tag, attrs) {
    const node = document.createElementNS(NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        node.setAttribute(k, String(v));
      }
    }
    return node;
  }

  /* ------------------------------------------------------------------------
     1. MULTI-LAYERED WINTER SCENE (Stars, Aurora, Moon, Pine Forest, Sleigh)
     ------------------------------------------------------------------------ */
  function buildStarfieldSVG() {
    const svg = svgEl("svg", {
      viewBox: "0 0 1440 420",
      preserveAspectRatio: "xMidYMin slice",
      "aria-hidden": "true"
    });

    // Deterministic seeded PRNG so sky layout stays consistent across reloads
    let seed = 202612;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < 64; i++) {
      const cx = (rand() * 1420 + 10).toFixed(1);
      const cy = (rand() * 340 + 14).toFixed(1);
      const isSpark = i % 7 === 0;
      const dur = (2.8 + rand() * 3.6).toFixed(2) + "s";
      const delay = (-rand() * 4).toFixed(2) + "s";

      if (isSpark) {
        const s = 3.6 + rand() * 3.2;
        const star = svgEl("path", {
          d: `M${cx} ${(+cy - s).toFixed(1)} Q${cx} ${cy} ${(
            +cx + s
          ).toFixed(1)} ${cy} Q${cx} ${cy} ${cx} ${(
            +cy + s
          ).toFixed(1)} Q${cx} ${cy} ${(+cx - s).toFixed(
            1
          )} ${cy} Q${cx} ${cy} ${cx} ${(+cy - s).toFixed(1)} Z`,
          fill: i % 14 === 0 ? "#fde68a" : "#e0f7ff",
          class: "xms-star-dot"
        });
        star.style.setProperty("--dur", dur);
        star.style.setProperty("--delay", delay);
        svg.appendChild(star);
      } else {
        const r = (0.7 + rand() * 1.45).toFixed(2);
        const dot = svgEl("circle", {
          cx,
          cy,
          r,
          fill: rand() > 0.72 ? "#fef0c7" : "#dbeafe",
          opacity: (0.35 + rand() * 0.55).toFixed(2),
          class: "xms-star-dot"
        });
        dot.style.setProperty("--dur", dur);
        dot.style.setProperty("--delay", delay);
        svg.appendChild(dot);
      }
    }
    return svg;
  }

  function buildMoonSVG() {
    const svg = svgEl("svg", { viewBox: "0 0 120 120", "aria-hidden": "true" });
    const defs = svgEl("defs");

    const grad = svgEl("radialGradient", { id: "xmsMoonGrad", cx: "36%", cy: "32%", r: "68%" });
    grad.appendChild(svgEl("stop", { offset: "0%", "stop-color": "#fffdf5" }));
    grad.appendChild(svgEl("stop", { offset: "55%", "stop-color": "#fef3c7" }));
    grad.appendChild(svgEl("stop", { offset: "86%", "stop-color": "#cbd5e1" }));
    grad.appendChild(svgEl("stop", { offset: "100%", "stop-color": "#94a3b8" }));
    defs.appendChild(grad);
    svg.appendChild(defs);

    svg.appendChild(svgEl("circle", { cx: 60, cy: 60, r: 44, fill: "url(#xmsMoonGrad)" }));

    // Subtle soft lunar maria craters
    const craters = [
      [44, 42, 7.5, 0.12],
      [74, 52, 10, 0.09],
      [56, 76, 6, 0.1],
      [38, 66, 4.5, 0.08],
      [68, 34, 4, 0.08]
    ];
    for (const [cx, cy, r, op] of craters) {
      svg.appendChild(
        svgEl("circle", { cx, cy, r, fill: `rgba(71, 85, 105, ${op})` })
      );
    }

    // Crisp rim crescent sheen
    svg.appendChild(
      svgEl("circle", {
        cx: 60,
        cy: 60,
        r: 43.2,
        fill: "none",
        stroke: "rgba(255,255,255,0.45)",
        "stroke-width": 1.2
      })
    );
    return svg;
  }

  function addPineTree(parent, cx, baseY, width, height, fill, snowFill) {
    const hw = width / 2;
    const t1Top = baseY - height;
    const t1Bot = baseY - height * 0.56;
    const t2Top = baseY - height * 0.72;
    const t2Bot = baseY - height * 0.28;
    const t3Top = baseY - height * 0.44;

    const d = [
      `M ${cx} ${t1Top}`,
      `L ${cx + hw * 0.58} ${t1Bot}`,
      `L ${cx + hw * 0.26} ${t1Bot}`,
      `L ${cx + hw * 0.8} ${t2Bot}`,
      `L ${cx + hw * 0.44} ${t2Bot}`,
      `L ${cx + hw} ${baseY}`,
      `L ${cx - hw} ${baseY}`,
      `L ${cx - hw * 0.44} ${t2Bot}`,
      `L ${cx - hw * 0.8} ${t2Bot}`,
      `L ${cx - hw * 0.26} ${t1Bot}`,
      `L ${cx - hw * 0.58} ${t1Bot}`,
      "Z"
    ].join(" ");

    parent.appendChild(svgEl("path", { d, fill }));

    if (snowFill) {
      const cap = [
        `M ${cx} ${t1Top}`,
        `L ${cx + hw * 0.42} ${(t1Top + height * 0.16).toFixed(1)}`,
        `Q ${cx} ${(t1Top + height * 0.11).toFixed(1)} ${cx - hw * 0.42} ${(t1Top + height * 0.16).toFixed(1)}`,
        "Z",
        `M ${cx} ${t2Top}`,
        `L ${cx + hw * 0.62} ${(t2Top + height * 0.17).toFixed(1)}`,
        `Q ${cx} ${(t2Top + height * 0.12).toFixed(1)} ${cx - hw * 0.62} ${(t2Top + height * 0.17).toFixed(1)}`,
        "Z",
        `M ${cx} ${t3Top}`,
        `L ${cx + hw * 0.82} ${(t3Top + height * 0.16).toFixed(1)}`,
        `Q ${cx} ${(t3Top + height * 0.11).toFixed(1)} ${cx - hw * 0.82} ${(t3Top + height * 0.16).toFixed(1)}`,
        "Z"
      ].join(" ");
      parent.appendChild(svgEl("path", { d: cap, fill: snowFill }));
    }
  }

  function buildPineRidgeSVG() {
    const svg = svgEl("svg", {
      viewBox: "0 0 1440 220",
      preserveAspectRatio: "none",
      "aria-hidden": "true"
    });

    // Layer 1: Distant winter mountain ridge
    svg.appendChild(
      svgEl("path", {
        d: "M0 220 L0 128 Q160 88 320 122 T680 112 T1080 124 T1440 98 L1440 220 Z",
        fill: "#071022"
      })
    );

    // Layer 2: Mid evergreen silhouettes
    const midLayer = svgEl("g");
    for (let x = 20; x <= 1430; x += 48) {
      const h = 44 + ((x * 17) % 36);
      const w = 32 + ((x * 13) % 14);
      addPineTree(midLayer, x, 196, w, h, "#09172d", "rgba(186, 238, 255, 0.14)");
    }
    svg.appendChild(midLayer);

    // Layer 3: Near deep-slate pines with subtle snow boughs
    const nearLayer = svgEl("g");
    for (let x = 8; x <= 1440; x += 58) {
      const h = 58 + ((x * 29) % 52);
      const w = 38 + ((x * 11) % 18);
      addPineTree(nearLayer, x, 218, w, h, "#040b18", "rgba(224, 247, 255, 0.2)");
    }
    svg.appendChild(nearLayer);

    // Tiny distant cozy cabin warm lantern lights in the woods
    const cabinLights = [232, 238, 864, 1218, 1224];
    for (const lx of cabinLights) {
      svg.appendChild(
        svgEl("circle", {
          cx: lx,
          cy: 204,
          r: 2.1,
          fill: "#fbbf24",
          opacity: "0.75"
        })
      );
    }

    // Foreground ground bank blend
    svg.appendChild(
      svgEl("path", {
        d: "M0 220 L0 202 Q360 192 720 202 T1440 196 L1440 220 Z",
        fill: "rgba(4, 7, 18, 0.94)"
      })
    );

    return svg;
  }

  function buildSleighSVG() {
    const svg = svgEl("svg", { viewBox: "0 0 220 56", "aria-hidden": "true" });
    // Delicate golden stardust wake dots behind runners
    const trail = [
      [10, 40, 1.4, 0.4],
      [22, 36, 1.8, 0.55],
      [34, 42, 1.2, 0.5],
      [46, 37, 2.0, 0.7]
    ];
    for (const [cx, cy, r, op] of trail) {
      svg.appendChild(
        svgEl("circle", { cx, cy, r, fill: "#fde68a", opacity: op })
      );
    }

    // Sleigh silhouette
    svg.appendChild(
      svgEl("path", {
        d: "M54 44 C64 46, 94 46, 102 42 M58 44 L64 34 L94 34 L100 41 M62 34 C58 26, 66 20, 74 26 C80 30, 88 26, 96 22 L99 34",
        fill: "currentColor",
        stroke: "currentColor",
        "stroke-width": 1.6,
        "stroke-linecap": "round",
        "stroke-linejoin": "round"
      })
    );
    // Santa silhouette inside sleigh
    svg.appendChild(svgEl("circle", { cx: 80, cy: 23, r: 4.5, fill: "currentColor" }));
    svg.appendChild(svgEl("path", { d: "M76 20 L82 14 L86 20 Z", fill: "#fb7185" }));

    // Reins
    svg.appendChild(
      svgEl("path", {
        d: "M96 28 Q132 30 190 22",
        fill: "none",
        stroke: "rgba(253, 230, 138, 0.55)",
        "stroke-width": 1
      })
    );

    // Two leaping reindeer silhouettes
    const deerOffsets = [134, 174];
    for (let idx = 0; idx < deerOffsets.length; idx++) {
      const dx = deerOffsets[idx];
      const g = svgEl("g", { transform: `translate(${dx}, ${idx === 1 ? 14 : 17})` });
      g.appendChild(
        svgEl("path", {
          d: "M4 16 C8 12, 18 12, 22 14 L26 6 L29 8 L25 16 L30 22 L27 23 L22 18 L12 19 L6 25 L4 23 L8 18 L2 18 Z",
          fill: "currentColor"
        })
      );
      // Antlers
      g.appendChild(
        svgEl("path", {
          d: "M27 7 L25 2 M27 5 L30 2 M26 7 L23 4",
          stroke: "currentColor",
          "stroke-width": 1.1,
          "stroke-linecap": "round"
        })
      );
      // Red nose on lead reindeer
      if (idx === 1) {
        g.appendChild(svgEl("circle", { cx: 30, cy: 8.5, r: 1.5, fill: "#fb7185" }));
      }
      svg.appendChild(g);
    }

    return svg;
  }

  function buildScene() {
    if (document.querySelector(".xms-scene")) return;
    const scene = el("div", "xms-scene", { "aria-hidden": "true" });

    const stars = el("div", "xms-stars");
    stars.appendChild(buildStarfieldSVG());

    const aurora = el("div", "xms-aurora");
    const ribbon = el("div", "xms-aurora-ribbon");

    const moon = el("div", "xms-moon");
    moon.appendChild(buildMoonSVG());

    const ridge = el("div", "xms-ridge");
    ridge.appendChild(buildPineRidgeSVG());

    scene.append(stars, aurora, ribbon, ridge);
    document.body.prepend(scene);
    document.body.appendChild(moon);

    if (!reduceMotion && !root.classList.contains("px-perf")) {
      const sleigh = el("div", "xms-sleigh", { "aria-hidden": "true" });
      sleigh.appendChild(buildSleighSVG());
      document.body.appendChild(sleigh);
    }

    if (!document.querySelector(".xms-frost")) {
      document.body.appendChild(el("div", "xms-frost", { "aria-hidden": "true" }));
    }

    if (!document.querySelector(".xms-snowbank")) {
      const bank = el("div", "xms-snowbank", { "aria-hidden": "true" });
      const svg = svgEl("svg", { viewBox: "0 0 1440 44", preserveAspectRatio: "none" });
      const defs = svgEl("defs");
      const bGrad = svgEl("linearGradient", { id: "xmsBankGrad", x1: "0%", y1: "0%", x2: "0%", y2: "100%" });
      bGrad.appendChild(svgEl("stop", { offset: "0%", "stop-color": "rgba(224, 247, 255, 0.24)" }));
      bGrad.appendChild(svgEl("stop", { offset: "45%", "stop-color": "rgba(186, 230, 253, 0.1)" }));
      bGrad.appendChild(svgEl("stop", { offset: "100%", "stop-color": "rgba(4, 7, 18, 0.92)" }));
      defs.appendChild(bGrad);
      svg.appendChild(defs);
      svg.appendChild(
        svgEl("path", {
          d: "M0 44 L0 26 Q180 6 380 22 T780 18 T1180 24 T1440 12 L1440 44 Z",
          fill: "url(#xmsBankGrad)"
        })
      );
      svg.appendChild(
        svgEl("path", {
          d: "M0 26 Q180 6 380 22 T780 18 T1180 24 T1440 12",
          fill: "none",
          stroke: "rgba(255, 255, 255, 0.26)",
          "stroke-width": 1.2
        })
      );
      bank.appendChild(svg);
      document.body.appendChild(bank);
    }
  }

  /* ------------------------------------------------------------------------
     2. SCALLOPED CURVED WIRE & GLOWING BULB GARLAND
     ------------------------------------------------------------------------ */
  function buildGarland() {
    if (document.querySelector(".xms-garland")) return;
    const host = el("div", "xms-garland", { "aria-hidden": "true" });
    const W = 1440;
    const swags = 9;
    const span = W / swags;
    const sag = 22;

    const svg = svgEl("svg", {
      viewBox: `0 0 ${W} 46`,
      preserveAspectRatio: "none"
    });

    let wireD = "M 0 4";
    for (let i = 0; i < swags; i++) {
      const x0 = i * span;
      const cx = x0 + span / 2;
      const x1 = x0 + span;
      wireD += ` Q ${cx.toFixed(1)} ${sag} ${x1.toFixed(1)} 4`;
    }
    svg.appendChild(svgEl("path", { d: wireD, class: "xms-g-wire" }));

    const palette = ["c-gold", "c-red", "c-ice", "c-mint"];
    let bulbIdx = 0;

    // Evaluate quadratic Bezier exact point so bulbs sit cleanly right on wire
    for (let i = 0; i < swags; i++) {
      const x0 = i * span;
      const cx = x0 + span / 2;
      const x1 = x0 + span;
      for (const t of [0.24, 0.5, 0.76]) {
        const omt = 1 - t;
        const bx = omt * omt * x0 + 2 * omt * t * cx + t * t * x1;
        const by = omt * omt * 4 + 2 * omt * t * sag + t * t * 4;

        const g = svgEl("g", {
          transform: `translate(${bx.toFixed(1)}, ${by.toFixed(1)})`,
          class: `xms-g-bulb ${palette[bulbIdx % palette.length]}`
        });
        g.style.setProperty("--dur", (2.6 + (bulbIdx % 5) * 0.45).toFixed(2) + "s");
        g.style.setProperty("--delay", (-bulbIdx * 0.37).toFixed(2) + "s");

        g.appendChild(
          svgEl("rect", { x: -2, y: 0, width: 4, height: 3.5, rx: 1, fill: "#475569" })
        );
        g.appendChild(
          svgEl("path", {
            d: "M0 3.2 C3.8 4.2, 4.4 9.5, 0 13.5 C-4.4 9.5, -3.8 4.2, 0 3.2 Z",
            fill: "currentColor"
          })
        );
        g.appendChild(
          svgEl("ellipse", {
            cx: -1.1,
            cy: 7.4,
            rx: 0.9,
            ry: 2,
            fill: "rgba(255,255,255,0.65)"
          })
        );
        svg.appendChild(g);
        bulbIdx++;
      }
    }

    host.appendChild(svg);
    document.body.appendChild(host);
  }

  /* ------------------------------------------------------------------------
     3. SANTA HAT FOR BRAND MARKS
     ------------------------------------------------------------------------ */
  function attachSantaHats() {
    const logos = document.querySelectorAll(".navbar .logo, .lg-brand");
    logos.forEach((logo) => {
      if (logo.querySelector(".xms-santa-hat")) return;
      const hat = svgEl("svg", {
        viewBox: "0 0 32 26",
        class: "xms-santa-hat",
        "aria-hidden": "true"
      });
      hat.appendChild(
        svgEl("path", {
          d: "M5 19 C7 7, 17 2, 27 8 C23 9, 21 13, 21 19 Z",
          fill: "#e11d48"
        })
      );
      hat.appendChild(
        svgEl("path", {
          d: "M5 19 C7 10, 14 5, 22 6",
          fill: "none",
          stroke: "rgba(254, 240, 199, 0.35)",
          "stroke-width": 1.2
        })
      );
      hat.appendChild(
        svgEl("rect", { x: 3, y: 17.5, width: 20, height: 5.5, rx: 2.75, fill: "#f8fbff" })
      );
      hat.appendChild(svgEl("circle", { cx: 27.5, cy: 8.5, r: 3.3, fill: "#f8fbff" }));
      logo.appendChild(hat);
    });
  }

  /* ------------------------------------------------------------------------
     4. HERO HOLIDAY DOCK, COUNTDOWN, HANGING ORNAMENTS, CARDS & GIFTS
     ------------------------------------------------------------------------ */
  function buildHeroHolidayDock() {
    const copy = document.querySelector(".px-hero-copy");
    if (!copy || copy.querySelector(".xms-holiday-dock")) return;

    const dock = el("div", "xms-holiday-dock");
    const now = new Date();
    const isJanCelebration = now.getMonth() === 0 && now.getDate() <= 7;
    const displayYear = isJanCelebration ? now.getFullYear() : now.getFullYear() + 1;
    const target = new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0).getTime();

    const pill = el("span", "xms-greet-pill");
    const star = svgEl("svg", { viewBox: "0 0 24 24", class: "xms-greet-star", "aria-hidden": "true" });
    star.appendChild(
      svgEl("path", {
        d: "M12 2 L14.6 9.4 L22 12 L14.6 14.6 L12 22 L9.4 14.6 L2 12 L9.4 9.4 Z",
        fill: "currentColor"
      })
    );
    const pillText = document.createElement("span");
    pillText.textContent = isJanCelebration
      ? `HAPPY NEW YEAR ${displayYear}`
      : `NEW YEAR ${displayYear} EDITION`;
    pill.append(star, pillText);
    dock.appendChild(pill);

    if (!isJanCelebration) {
      const count = el("div", "xms-count", { "aria-label": `Countdown to ${displayYear}` });
      const lbl = el("span", "xms-count-lbl");
      lbl.textContent = "IN";
      count.appendChild(lbl);

      const units = [
        { key: "d", suffix: "d" },
        { key: "h", suffix: "h" },
        { key: "m", suffix: "m" },
        { key: "s", suffix: "s" }
      ];
      const refs = {};
      for (const u of units) {
        const cell = el("span", "xms-count-cell");
        const val = document.createElement("b");
        val.textContent = "00";
        const suf = document.createElement("em");
        suf.textContent = u.suffix;
        cell.append(val, suf);
        count.appendChild(cell);
        refs[u.key] = val;
      }
      dock.appendChild(count);

      const pad = (n) => String(Math.max(0, n)).padStart(2, "0");
      let timerId = 0;

      const tick = () => {
        const diff = target - Date.now();
        if (diff <= 0) {
          pillText.textContent = `HAPPY NEW YEAR ${displayYear}`;
          count.remove();
          if (timerId) clearInterval(timerId);
          return;
        }
        const totalSec = Math.floor(diff / 1000);
        const days = Math.floor(totalSec / 86400);
        const hrs = Math.floor((totalSec % 86400) / 3600);
        const mins = Math.floor((totalSec % 3600) / 60);
        const secs = totalSec % 60;
        refs.d.textContent = String(days).padStart(2, "0");
        refs.h.textContent = pad(hrs);
        refs.m.textContent = pad(mins);
        refs.s.textContent = pad(secs);
      };

      tick();
      timerId = window.setInterval(() => {
        if (!document.hidden) tick();
      }, 1000);
    }

    const eyebrow = copy.querySelector(".px-eyebrow");
    if (eyebrow) {
      copy.insertBefore(dock, eyebrow);
    } else {
      copy.prepend(dock);
    }
  }

  function createBaubleSVG(colors, stringLen, motif) {
    const svg = svgEl("svg", {
      viewBox: `0 0 44 ${44 + stringLen}`,
      "aria-hidden": "true"
    });
    const gradId = `xmsB_${colors.id}`;
    const defs = svgEl("defs");
    const rad = svgEl("radialGradient", { id: gradId, cx: "34%", cy: "30%", r: "70%" });
    rad.appendChild(svgEl("stop", { offset: "0%", "stop-color": "#ffffff", "stop-opacity": "0.9" }));
    rad.appendChild(svgEl("stop", { offset: "24%", "stop-color": colors.light }));
    rad.appendChild(svgEl("stop", { offset: "72%", "stop-color": colors.mid }));
    rad.appendChild(svgEl("stop", { offset: "100%", "stop-color": colors.dark }));
    defs.appendChild(rad);
    svg.appendChild(defs);

    const cy = 26 + stringLen;
    // Silk cord + gold cap
    svg.appendChild(
      svgEl("line", {
        x1: 22,
        y1: 0,
        x2: 22,
        y2: cy - 16,
        stroke: "rgba(247, 208, 122, 0.72)",
        "stroke-width": 1.3
      })
    );
    svg.appendChild(
      svgEl("rect", {
        x: 17.5,
        y: cy - 19,
        width: 9,
        height: 4.5,
        rx: 1.5,
        fill: "#f7d07a"
      })
    );
    // Glass bauble sphere
    svg.appendChild(svgEl("circle", { cx: 22, cy, r: 15.5, fill: `url(#${gradId})` }));
    // Subtle decorative motif
    if (motif === "band") {
      svg.appendChild(
        svgEl("path", {
          d: `M7 ${cy} Q14.5 ${cy - 5} 22 ${cy} T37 ${cy}`,
          fill: "none",
          stroke: "rgba(254, 240, 199, 0.75)",
          "stroke-width": 1.4
        })
      );
    } else if (motif === "star") {
      svg.appendChild(
        svgEl("path", {
          d: `M22 ${cy - 5.5} L23.5 ${cy - 1.5} L27.5 ${cy} L23.5 ${cy + 1.5} L22 ${cy + 5.5} L20.5 ${cy + 1.5} L16.5 ${cy} L20.5 ${cy - 1.5} Z`,
          fill: "rgba(255, 255, 255, 0.86)"
        })
      );
    }
    // Gloss crescent
    svg.appendChild(
      svgEl("ellipse", {
        cx: 16.5,
        cy: cy - 5.5,
        rx: 3.2,
        ry: 5.5,
        transform: `rotate(-24 16.5 ${cy - 5.5})`,
        fill: "rgba(255,255,255,0.34)"
      })
    );
    return svg;
  }

  function buildOrnaments() {
    const visual = document.querySelector(".px-hero-visual");
    if (!visual || visual.querySelector(".xms-ornaments")) return;
    const rack = el("div", "xms-ornaments", { "aria-hidden": "true" });

    const specs = [
      {
        cls: "xms-orn",
        colors: { id: "red", light: "#fda4af", mid: "#e11d48", dark: "#881337" },
        len: 28,
        motif: "star",
        dur: "4.6s",
        delay: "-0.4s"
      },
      {
        cls: "xms-orn sm",
        colors: { id: "gold", light: "#fef9c3", mid: "#f59e0b", dark: "#92400e" },
        len: 44,
        motif: "band",
        dur: "3.9s",
        delay: "-1.7s"
      },
      {
        cls: "xms-orn sm",
        colors: { id: "ice", light: "#f0f9ff", mid: "#38bdf8", dark: "#075985" },
        len: 20,
        motif: "star",
        dur: "5.1s",
        delay: "-2.8s"
      }
    ];

    for (const s of specs) {
      const item = el("div", s.cls);
      item.style.setProperty("--dur", s.dur);
      item.style.setProperty("--delay", s.delay);
      item.appendChild(createBaubleSVG(s.colors, s.len, s.motif));
      rack.appendChild(item);
    }
    visual.appendChild(rack);
  }

  function decorateCards() {
    const cards = document.querySelectorAll(".px-bento .px-card");
    cards.forEach((card) => {
      if (card.querySelector(".xms-flake")) return;
      const svg = svgEl("svg", {
        viewBox: "0 0 24 24",
        class: "xms-flake",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": 1.5,
        "stroke-linecap": "round",
        "aria-hidden": "true"
      });
      svg.appendChild(
        svgEl("path", {
          d: "M12 2v20M3.34 7l17.32 10M20.66 7L3.34 17M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5M4.5 10l3.2-.6-.6-3.2M19.5 14l-3.2.6.6 3.2"
        })
      );
      card.appendChild(svg);
    });
  }

  function createGiftSVG(primary, secondary, ribbonColor) {
    const svg = svgEl("svg", { viewBox: "0 0 56 60", "aria-hidden": "true" });
    // Box body
    svg.appendChild(svgEl("rect", { x: 8, y: 22, width: 40, height: 32, rx: 5, fill: primary }));
    // Right depth shading
    svg.appendChild(svgEl("rect", { x: 28, y: 22, width: 20, height: 32, rx: 5, fill: secondary, opacity: 0.45 }));
    // Lid
    svg.appendChild(svgEl("rect", { x: 5, y: 15, width: 46, height: 10, rx: 3.5, fill: primary }));
    svg.appendChild(svgEl("rect", { x: 5, y: 15, width: 46, height: 10, rx: 3.5, fill: "none", stroke: "rgba(255,255,255,0.22)", "stroke-width": 1 }));
    // Vertical & horizontal satin ribbon
    svg.appendChild(svgEl("rect", { x: 24.5, y: 15, width: 7, height: 39, fill: ribbonColor }));
    svg.appendChild(svgEl("rect", { x: 8, y: 34, width: 40, height: 6, fill: ribbonColor, opacity: 0.9 }));
    // Satin bow loops
    svg.appendChild(
      svgEl("path", {
        d: "M28 15 C20 6, 12 10, 17 15 C20 17, 25 16, 28 15 Z M28 15 C36 6, 44 10, 39 15 C36 17, 31 16, 28 15 Z",
        fill: ribbonColor
      })
    );
    svg.appendChild(svgEl("circle", { cx: 28, cy: 15, r: 3.2, fill: "#fffbeb" }));
    return svg;
  }

  function decorateFreePanel(sparkleEngine) {
    const panel = document.querySelector(".px-free-panel");
    if (!panel) return;

    if (!panel.querySelector(".xms-ribbon")) {
      const rib = el("div", "xms-ribbon", { "aria-hidden": "true" });
      rib.textContent = "HOLIDAY GIFT";
      panel.appendChild(rib);
    }

    if (!panel.querySelector(".xms-gifts")) {
      const gifts = el("div", "xms-gifts");

      const leftGift = el("button", "xms-gift-btn left", {
        type: "button",
        "aria-label": "Sparkle holiday gift"
      });
      leftGift.appendChild(createGiftSVG("#be123c", "#881337", "#f7d07a"));

      const rightGift = el("button", "xms-gift-btn right", {
        type: "button",
        "aria-label": "Sparkle holiday gift"
      });
      rightGift.appendChild(createGiftSVG("#0369a1", "#0c4a6e", "#fde68a"));

      const popGift = (btn) => {
        btn.classList.remove("is-popping");
        void btn.offsetWidth;
        btn.classList.add("is-popping");
        if (sparkleEngine) {
          const rect = btn.getBoundingClientRect();
          sparkleEngine.burst(rect.left + rect.width / 2, rect.top + 8, 22);
        }
      };

      leftGift.addEventListener("click", () => popGift(leftGift));
      rightGift.addEventListener("click", () => popGift(rightGift));

      gifts.append(leftGift, rightGift);
      panel.appendChild(gifts);
    }
  }

  function decorateAuthGate() {
    const authTop = document.querySelector(".px-auth-art-top");
    if (!authTop || authTop.querySelector(".xms-auth-season")) return;
    const now = new Date();
    const yr = now.getMonth() === 0 && now.getDate() <= 7 ? now.getFullYear() : now.getFullYear() + 1;
    const badge = el("span", "xms-auth-season");
    badge.textContent = `NEW YEAR ${yr}`;
    authTop.appendChild(badge);
  }

  /* ------------------------------------------------------------------------
     5. HIGH-FPS CANVAS: PARALLAX SNOW, CRYSTALS, WIND BREEZE, SPARKLES & METEORS
     ------------------------------------------------------------------------ */
  function initSnowCanvas() {
    if (reduceMotion) return null;

    let canvas = document.getElementById("xms-snow");
    if (!canvas) {
      canvas = el("canvas", "", { id: "xms-snow", "aria-hidden": "true" });
      canvas.style.width = "100vw";
      canvas.style.height = "100vh";
      document.body.appendChild(canvas);
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Pre-render soft radial glow sprite (fast drawImage instead of per-frame gradients)
    const softSprite = document.createElement("canvas");
    softSprite.width = 24;
    softSprite.height = 24;
    const sCtx = softSprite.getContext("2d");
    const sg = sCtx.createRadialGradient(12, 12, 1, 12, 12, 12);
    sg.addColorStop(0, "rgba(255, 255, 255, 1)");
    sg.addColorStop(0.45, "rgba(224, 247, 255, 0.55)");
    sg.addColorStop(1, "rgba(224, 247, 255, 0)");
    sCtx.fillStyle = sg;
    sCtx.fillRect(0, 0, 24, 24);

    // Pre-render 6-point crystalline snowflake sprite
    const crystalSprite = document.createElement("canvas");
    crystalSprite.width = 28;
    crystalSprite.height = 28;
    const cCtx = crystalSprite.getContext("2d");
    cCtx.translate(14, 14);
    cCtx.strokeStyle = "rgba(240, 250, 255, 0.95)";
    cCtx.lineWidth = 1.25;
    cCtx.lineCap = "round";
    for (let arm = 0; arm < 6; arm++) {
      cCtx.save();
      cCtx.rotate((arm * Math.PI) / 3);
      cCtx.beginPath();
      cCtx.moveTo(0, 0);
      cCtx.lineTo(0, -10.5);
      cCtx.moveTo(-2.8, -6.2);
      cCtx.lineTo(0, -4.4);
      cCtx.lineTo(2.8, -6.2);
      cCtx.stroke();
      cCtx.restore();
    }

    let width = 0;
    let height = 0;
    let dpr = 1;
    let flakes = [];
    const sparkles = [];
    const meteors = [];
    let windTarget = 0;
    let windCurrent = 0;
    let pointerX = -9999;
    let pointerY = -9999;
    let rafId = 0;
    let nextMeteorAt = performance.now() + 2600;

    function createFlake(randomY) {
      const layerRand = Math.random();
      const layer = layerRand < 0.45 ? 0 : layerRand < 0.85 ? 1 : 2; // 0=far bokeh, 1=mid, 2=crystal
      const radius =
        layer === 0 ? 1.6 + Math.random() * 2.2 : layer === 1 ? 2.4 + Math.random() * 2.8 : 4.5 + Math.random() * 3.8;
      return {
        x: Math.random() * (width || 1280),
        y: randomY ? Math.random() * (height || 720) : -20,
        r: radius,
        vy: layer === 0 ? 0.38 + Math.random() * 0.45 : layer === 1 ? 0.72 + Math.random() * 0.7 : 0.95 + Math.random() * 0.75,
        vx: (Math.random() - 0.5) * 0.25,
        phase: Math.random() * Math.PI * 2,
        freq: 0.012 + Math.random() * 0.018,
        alpha: layer === 0 ? 0.18 + Math.random() * 0.2 : layer === 1 ? 0.34 + Math.random() * 0.26 : 0.32 + Math.random() * 0.28,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.025,
        layer
      };
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isMobile = width < 760;
      const isPerf = root.classList.contains("px-perf");
      const targetCount = isPerf ? 28 : isMobile ? 38 : 78;
      if (flakes.length === 0) {
        for (let i = 0; i < targetCount; i++) flakes.push(createFlake(true));
      } else if (flakes.length > targetCount) {
        flakes.length = targetCount;
      } else {
        while (flakes.length < targetCount) flakes.push(createFlake(true));
      }
    }

    function burst(x, y, count) {
      if (sparkles.length > 90) return;
      const colors = ["#fde68a", "#f7d07a", "#9ce8ff", "#fb7185", "#ffffff"];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        const speed = 1.4 + Math.random() * 3.4;
        sparkles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.2,
          life: 1,
          decay: 0.018 + Math.random() * 0.018,
          size: 1.8 + Math.random() * 2.4,
          color: colors[i % colors.length]
        });
      }
    }

    if (finePointer) {
      window.addEventListener(
        "pointermove",
        (e) => {
          pointerX = e.clientX;
          pointerY = e.clientY;
          windTarget = ((e.clientX / Math.max(1, width)) - 0.5) * 0.85;
        },
        { passive: true }
      );
    }

    let lastTime = performance.now();

    function frame(now) {
      rafId = 0;
      if (document.hidden || document.body.classList.contains("xms-dash")) {
        return;
      }

      const dt = Math.min(32, now - lastTime) / 16.667;
      lastTime = now;
      windCurrent += (windTarget - windCurrent) * 0.04;

      ctx.clearRect(0, 0, width, height);

      // Update & draw flakes
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.phase += f.freq * dt;
        const sway = Math.sin(f.phase) * (f.layer === 0 ? 0.28 : 0.48);

        // Gentle cursor breeze dispersion near pointer
        let breeze = 0;
        if (finePointer) {
          const dx = f.x - pointerX;
          const dy = f.y - pointerY;
          const distSq = dx * dx + dy * dy;
          if (distSq < 9200 && distSq > 4) {
            const force = (1 - distSq / 9200) * 1.4;
            breeze = (dx / Math.sqrt(distSq)) * force;
          }
        }

        f.x += (f.vx + sway + windCurrent * (0.4 + f.layer * 0.35) + breeze) * dt;
        f.y += f.vy * dt;
        f.rot += f.rotSpeed * dt;

        if (f.y > height + 24) {
          f.y = -20;
          f.x = Math.random() * width;
        }
        if (f.x > width + 24) f.x = -20;
        if (f.x < -24) f.x = width + 20;

        ctx.globalAlpha = f.alpha;
        if (f.layer === 2 && !root.classList.contains("px-perf")) {
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.rot);
          const sz = f.r * 2.4;
          ctx.drawImage(crystalSprite, -sz / 2, -sz / 2, sz, sz);
          ctx.restore();
        } else {
          const sz = f.r * 2.6;
          ctx.drawImage(softSprite, f.x - sz / 2, f.y - sz / 2, sz, sz);
        }
      }

      // Shooting stars in upper sky
      if (now >= nextMeteorAt && meteors.length < 2 && !root.classList.contains("px-perf")) {
        nextMeteorAt = now + 5200 + Math.random() * 5500;
        const startX = width * (0.2 + Math.random() * 0.65);
        meteors.push({
          x: startX,
          y: height * (0.04 + Math.random() * 0.16),
          vx: -(6.5 + Math.random() * 4.5),
          vy: 2.2 + Math.random() * 1.8,
          len: 86 + Math.random() * 46,
          life: 1
        });
      }

      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.life -= 0.024 * dt;
        if (m.life <= 0) {
          meteors.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, m.life * 0.85);
        const grad = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 8, m.y - m.vy * 8);
        grad.addColorStop(0, "#fffbeb");
        grad.addColorStop(0.35, "rgba(247, 208, 122, 0.7)");
        grad.addColorStop(1, "rgba(156, 232, 255, 0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.8;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.x - m.vx * 8, m.y - m.vy * 8);
        ctx.stroke();
        ctx.restore();
      }

      // Interactive sparkle particles (from buttons / gifts)
      for (let i = sparkles.length - 1; i >= 0; i--) {
        const p = sparkles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 0.045 * dt;
        p.life -= p.decay * dt;
        if (p.life <= 0) {
          sparkles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.36, -p.size * 0.36);
        ctx.lineTo(p.size, 0);
        ctx.lineTo(p.size * 0.36, p.size * 0.36);
        ctx.lineTo(0, p.size);
        ctx.lineTo(-p.size * 0.36, p.size * 0.36);
        ctx.lineTo(-p.size, 0);
        ctx.lineTo(-p.size * 0.36, -p.size * 0.36);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(frame);
    }

    function start() {
      if (!rafId && !document.hidden && !document.body.classList.contains("xms-dash")) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(frame);
      }
    }

    resize();
    start();

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) start();
    });

    // Subtle sparkle bursts when hovering or clicking holiday CTAs
    document.addEventListener("click", (e) => {
      const btn = e.target && e.target.closest(".px-btn:not(.px-btn-ghost), #auth-gate-login-btn");
      if (!btn) return;
      burst(e.clientX || width / 2, e.clientY || height / 2, 16);
    });

    return { burst, start };
  }

  /* ------------------------------------------------------------------------
     6. DASHBOARD OBSERVER (calms snow & animations when using User Dashboard)
     ------------------------------------------------------------------------ */
  function observeDashboard(snowCtrl) {
    const dash = document.getElementById("dashboard-page");
    if (!dash) return;

    const sync = () => {
      const active = !dash.classList.contains("hidden");
      document.body.classList.toggle("xms-dash", active);
      if (!active && snowCtrl) snowCtrl.start();
    };
    sync();

    if ("MutationObserver" in window) {
      new MutationObserver(sync).observe(dash, {
        attributes: true,
        attributeFilter: ["class"]
      });
    }
  }

  /* ------------------------------------------------------------------------
     7. BOOTSTRAP
     ------------------------------------------------------------------------ */
  function boot() {
    buildScene();
    buildGarland();
    attachSantaHats();
    buildHeroHolidayDock();
    buildOrnaments();
    decorateCards();
    decorateAuthGate();
    const snowCtrl = initSnowCanvas();
    decorateFreePanel(snowCtrl);
    observeDashboard(snowCtrl);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
