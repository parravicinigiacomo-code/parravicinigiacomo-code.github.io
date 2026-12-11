/* ==========================================================================
   GIPARC — MOTORE ANIMAZIONI CINETICHE (VANILLA JS, ZERO DIPENDENZE)
   Condiviso tra index.html e admin.html.
   Supporta: CSS loops, Split (lettere/parole/righe), Scramble, 6 Glitch,
   Weight Wave, ritmi (auto/pulse/loop/scroll/hover) e pausa fuori schermo.
   ========================================================================== */

(function (global) {
  "use strict";

  const CSS_ANIMS = new Set([
    "none",
    "tilt-loop",
    "kinetic-bg",
    "marquee-title",
    "breathe",
    "float",
    "swiss-step",
    "blur-pulse",
    "blur-drift",
    "stretch",
    "outline-pulse"
  ]);

  /* Catalogo ufficiale letto anche da admin.js per generare i menu */
  const CATALOG = [
    {
      group: "Base & Continue (CSS)",
      items: [
        { id: "none",          label: "Nessuna (Statico)" },
        { id: "tilt-loop",     label: "Tilt cinetico (Stile Kanal)" },
        { id: "blur-pulse",    label: "Fuoco / Sfocatura ciclica (Blur)" },
        { id: "blur-drift",    label: "Sfocatura & Espansione ottica" },
        { id: "kinetic-bg",    label: "Testata gigante sullo sfondo" },
        { id: "marquee-title", label: "Titolo scorrevole (Marquee)" },
        { id: "breathe",       label: "Respiro tipografico (Tracking)" },
        { id: "float",         label: "Onda morbida (Float)" },
        { id: "swiss-step",    label: "Scatto svizzero (Step)" },
        { id: "stretch",       label: "Elastico orizzontale (Stretch)" },
        { id: "outline-pulse", label: "Pieno ↔ Contorno (Outline)" }
      ]
    },
    {
      group: "Lettere (Split Chars)",
      items: [
        { id: "chars-weight-wave", label: "Onda di spessore (Weight Wave)" },
        { id: "chars-rise",        label: "Salita da maschera (Rise)" },
        { id: "chars-spring",      label: "Rimbalzo elastico (Spring)" },
        { id: "chars-flip",        label: "Ribaltamento 3D (Flip)" },
        { id: "chars-slide",       label: "Incastro alto/basso (Zip)" },
        { id: "chars-cascade",     label: "Cascata a ventaglio (Cascade)" },
        { id: "chars-scatter",     label: "Convergenza sparsa (Scatter)" },
        { id: "chars-implode",     label: "Implosione radiale (Implode)" }
      ]
    },
    {
      group: "Parole & Righe (Maschere)",
      items: [
        { id: "lines-highlight", label: "Barra evidenziatrice (Highlight)" },
        { id: "lines-wipe",      label: "Taglio lineare (Wipe)" },
        { id: "lines-mask",      label: "Tendina verticale (Mask)" },
        { id: "lines-slide",     label: "Righe laterali alternate" },
        { id: "lines-ellipse",   label: "Apertura ad arco (Ellipse)" },
        { id: "lines-iris",      label: "Diaframma circolare (Iris)" },
        { id: "words-slide",     label: "Parole da destra / sinistra" }
      ]
    },
    {
      group: "Segnale, Codice & Glitch",
      items: [
        { id: "scramble",        label: "Decodifica rumore (Scramble)" },
        { id: "glitch-slice",    label: "Glitch — Bande orizzontali (Slice)" },
        { id: "glitch-blocks",   label: "Glitch — Blocchi (Blocks)" },
        { id: "glitch-skew",     label: "Glitch — Inclinazione (Skew)" },
        { id: "glitch-ghost",    label: "Glitch — Eco fantasma (Ghost)" },
        { id: "glitch-weight",   label: "Glitch — Spessore lettere (Weight)" },
        { id: "glitch-scanline", label: "Glitch — Scanline verticale" }
      ]
    }
  ];

  const MODES = [
    { id: "auto",   label: "Automatico (Consigliato)" },
    { id: "pulse",  label: "A impulsi (Fermo 3s → Effetto)" },
    { id: "loop",   label: "Ciclo continuo (Entra ↔ Esce)" },
    { id: "scroll", label: "Solo entrata allo scroll" },
    { id: "hover",  label: "Al passaggio del mouse" }
  ];

  function prefersReducedMotion() {
    if (typeof window === "undefined") return true;
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  /* ================= SPLIT HELPERS CON RIPRISTINO PULITO ================= */

  function splitChars(el, masked) {
    const raw = el.dataset.kaRaw || el.textContent || "";
    el.dataset.kaRaw = raw;
    el.setAttribute("aria-label", raw);
    el.classList.add("ka-host");
    el.innerHTML = "";

    const chars = [];
    const tokens = raw.split(/(\s+)/);

    tokens.forEach((tok) => {
      if (!tok) return;
      if (/^\s+$/.test(tok)) {
        el.appendChild(document.createTextNode(tok));
        return;
      }
      const wordWrap = document.createElement("span");
      wordWrap.className = "ka-word";
      wordWrap.setAttribute("aria-hidden", "true");

      for (const ch of Array.from(tok)) {
        const chSpan = document.createElement("span");
        chSpan.className = "ka-char";
        chSpan.textContent = ch;

        if (masked) {
          const mask = document.createElement("span");
          mask.className = "ka-char-mask";
          mask.appendChild(chSpan);
          wordWrap.appendChild(mask);
        } else {
          wordWrap.appendChild(chSpan);
        }
        chars.push(chSpan);
      }
      el.appendChild(wordWrap);
    });

    const restore = () => {
      el.classList.remove("ka-host");
      el.textContent = raw;
    };

    return { chars, restore, raw };
  }

  function splitWords(el) {
    const raw = el.dataset.kaRaw || el.textContent || "";
    el.dataset.kaRaw = raw;
    el.setAttribute("aria-label", raw);
    el.innerHTML = "";

    const words = [];
    const tokens = raw.split(/(\s+)/);

    tokens.forEach((tok) => {
      if (!tok) return;
      if (/^\s+$/.test(tok)) {
        el.appendChild(document.createTextNode(tok));
        return;
      }
      const w = document.createElement("span");
      w.className = "ka-word";
      w.setAttribute("aria-hidden", "true");
      w.textContent = tok;
      el.appendChild(w);
      words.push(w);
    });

    const restore = () => {
      el.textContent = raw;
    };

    return { words, restore, raw };
  }

  function splitLineMask(el) {
    const raw = el.dataset.kaRaw || el.textContent || "";
    el.dataset.kaRaw = raw;
    el.setAttribute("aria-label", raw);
    el.innerHTML = "";

    const mask = document.createElement("span");
    mask.className = "ka-line-mask";
    mask.setAttribute("aria-hidden", "true");

    const line = document.createElement("span");
    line.className = "ka-line";
    line.textContent = raw;

    mask.appendChild(line);
    el.appendChild(mask);

    const restore = () => {
      el.textContent = raw;
    };

    return { mask, line, restore, raw };
  }

  function pinCharWidths(chars, atWeight) {
    chars.forEach((ch) => {
      const prev = ch.style.fontWeight;
      ch.style.fontWeight = String(atWeight);
      const w = ch.getBoundingClientRect().width;
      ch.style.fontWeight = prev;
      if (w > 0) {
        ch.style.width = `${w.toFixed(2)}px`;
        ch.style.textAlign = "center";
      }
    });
  }

  /* ================= SCRAMBLE (DETERMINISTICO PER TIPO CARATTERE) ================= */

  const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const LOWER = "abcdefghijklmnopqrstuvwxyz";
  const DIGITS = "0123456789";
  const SCRAMBLE_RATE = 20;

  function noiseIndex(position, tick, size) {
    const x = Math.sin(position * 12.9898 + tick * 78.233) * 43758.5453;
    return Math.floor((x - Math.floor(x)) * size);
  }

  function noiseFor(char, position, tick) {
    if (/\s/.test(char)) return char;
    if (/[0-9]/.test(char)) return DIGITS[noiseIndex(position, tick, 10)];
    if (char.toLowerCase() !== char.toUpperCase()) {
      const pool = char === char.toUpperCase() ? UPPER : LOWER;
      return pool[noiseIndex(position, tick, 26)];
    }
    return " ";
  }

  function scrambleFrame(text, shown, timeSec) {
    const tick = Math.floor(timeSec * SCRAMBLE_RATE);
    return Array.from(text, (ch, i) => (i < shown ? ch : noiseFor(ch, i, tick))).join("");
  }

  function runScramble(el, exiting) {
    const raw = el.dataset.kaRaw || el.textContent || "";
    el.dataset.kaRaw = raw;
    el.classList.add("ka-scramble-active");
    const charsLen = Array.from(raw).length;
    const duration = exiting ? 480 : 920;
    const hold = 0.15;
    let rafId = 0;
    let cancelled = false;
    const start = performance.now();

    const done = new Promise((resolve) => {
      function step(now) {
        if (cancelled) return resolve();
        const p = Math.min(1, (now - start) / duration);
        if (exiting) {
          const shown = charsLen - Math.floor(p * charsLen);
          el.textContent = scrambleFrame(raw, shown, (p * duration) / 1000);
          if (p > 0.75) el.style.opacity = String(Math.max(0, 1 - (p - 0.75) / 0.25));
        } else {
          el.style.opacity = "1";
          const shown = Math.floor(Math.max(0, (p - hold) / (1 - hold)) * charsLen);
          el.textContent = scrambleFrame(raw, shown, (p * duration) / 1000);
        }

        if (p < 1) {
          rafId = requestAnimationFrame(step);
        } else {
          if (!exiting) {
            el.textContent = raw;
            el.style.opacity = "";
          }
          el.classList.remove("ka-scramble-active");
          resolve();
        }
      }
      rafId = requestAnimationFrame(step);
    });

    return {
      done,
      cancel() {
        cancelled = true;
        cancelAnimationFrame(rafId);
        el.textContent = raw;
        el.style.opacity = "";
        el.classList.remove("ka-scramble-active");
      }
    };
  }

  /* ================= GLITCH (6 VARIANTI MONOCROMATICHE A 12 STEP/S) ================= */

  const GLITCH_RATE = 12;

  function cellGrid(rows, cols) {
    const cells = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        cells.push([
          (r / rows) * 100,
          100 - ((c + 1) / cols) * 100,
          100 - ((r + 1) / rows) * 100,
          (c / cols) * 100
        ]);
      }
    }
    return cells;
  }

  const GLITCH_CELLS = {
    slice: cellGrid(6, 1),
    blocks: cellGrid(3, 4),
    scanline: cellGrid(10, 1),
    ghost: [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]
  };

  function runGlitch(el, type, exiting) {
    const raw = el.dataset.kaRaw || el.textContent || "";
    el.dataset.kaRaw = raw;
    const durationSec = exiting ? 0.36 : 0.62;
    const steps = Math.max(3, Math.round(durationSec * GLITCH_RATE));
    const fontSize = parseFloat(getComputedStyle(el).fontSize) || 48;
    const shift = fontSize * 0.12;
    const stepMs = 1000 / GLITCH_RATE;

    let timerId = 0;
    let cancelled = false;
    let cleanupFn = () => {};

    const done = new Promise((resolve) => {
      if (type === "weight") {
        const rest = Number(getComputedStyle(el).fontWeight) || 700;
        const { chars, restore } = splitChars(el, false);
        pinCharWidths(chars, Math.max(rest, 800));
        cleanupFn = () => {
          restore();
          el.style.opacity = "";
        };

        let i = 0;
        function tickWeight() {
          if (cancelled) return resolve();
          if (i >= steps) {
            if (!exiting) {
              restore();
            } else {
              el.style.opacity = "0";
            }
            return resolve();
          }
          const amount = exiting ? (i + 1) / steps : 1 - i / steps;
          chars.forEach((ch) => {
            const w = (Math.floor(rand(2, 10)) * 100);
            const dy = rand(-shift, shift) * amount * 0.25;
            ch.style.fontWeight = String(w);
            ch.style.transform = `translate3d(0, ${dy.toFixed(1)}px, 0)`;
          });
          i++;
          timerId = setTimeout(tickWeight, stepMs);
        }
        tickWeight();
        return;
      }

      if (type === "skew") {
        const prevTransform = el.style.transform;
        cleanupFn = () => {
          el.style.transform = prevTransform;
          el.style.opacity = "";
        };

        let i = 0;
        function tickSkew() {
          if (cancelled) return resolve();
          if (i >= steps) {
            el.style.transform = prevTransform;
            if (exiting) el.style.opacity = "0";
            return resolve();
          }
          const amount = exiting ? (i + 1) / steps : 1 - i / steps;
          const dx = rand(-shift, shift) * amount;
          const sk = rand(-22, 22) * amount;
          el.style.transform = `translate3d(${dx.toFixed(1)}px, 0, 0) skewX(${sk.toFixed(1)}deg)`;
          i++;
          timerId = setTimeout(tickSkew, stepMs);
        }
        tickSkew();
        return;
      }

      /* Tipi a layer: slice, blocks, ghost, scanline */
      const cells = GLITCH_CELLS[type] || GLITCH_CELLS.slice;
      el.classList.add("ka-glitch-host");
      el.innerHTML = "";

      const source = document.createElement("span");
      source.className = "ka-glitch-source";
      source.textContent = raw;
      el.appendChild(source);

      const layers = cells.map(([top, right, bottom, left]) => {
        const layer = document.createElement("span");
        layer.className = "ka-glitch-layer";
        layer.setAttribute("aria-hidden", "true");
        layer.textContent = raw;
        layer.style.clipPath = `inset(calc(${top}% - 0.5px) calc(${right}% - 0.5px) calc(${bottom}% - 0.5px) calc(${left}% - 0.5px))`;
        el.appendChild(layer);
        return layer;
      });

      const restoreLayers = () => {
        el.classList.remove("ka-glitch-host");
        el.textContent = raw;
        el.style.opacity = "";
      };
      cleanupFn = restoreLayers;

      if (type === "ghost") {
        layers[0].style.opacity = exiting ? "1" : "0";
        for (let g = 1; g < layers.length; g++) layers[g].style.opacity = "0.42";
      } else if (type === "scanline" && !exiting) {
        layers.forEach((l) => { l.style.opacity = "0"; });
      }

      let i = 0;
      function tickLayers() {
        if (cancelled) return resolve();
        if (i >= steps) {
          if (!exiting) {
            restoreLayers();
          } else {
            restoreLayers();
            el.style.opacity = "0";
          }
          return resolve();
        }

        const amount = exiting ? (i + 1) / steps : 1 - i / steps;

        if (type === "ghost") {
          layers[0].style.opacity = "1";
          for (let g = 1; g < layers.length; g++) {
            const dir = g === 1 ? -1 : 1;
            const dx = dir * Math.abs(rand(-shift, shift) * amount) * 1.45;
            const dy = rand(-shift, shift) * amount * 0.2;
            layers[g].style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
          }
        } else if (type === "scanline") {
          const each = steps / layers.length;
          layers.forEach((layer, k) => {
            const turn = Math.floor(k * each);
            if (!exiting) {
              if (i === turn) {
                layer.style.opacity = "1";
                layer.style.transform = `translate3d(${rand(-shift, shift).toFixed(1)}px, 0, 0)`;
              } else if (i > turn) {
                layer.style.opacity = "1";
                layer.style.transform = "translate3d(0,0,0)";
              }
            } else {
              if (i === turn) {
                layer.style.transform = `translate3d(${rand(-shift, shift).toFixed(1)}px, 0, 0)`;
              } else if (i > turn) {
                layer.style.opacity = "0";
              }
            }
          });
        } else {
          const vertical = type === "blocks" ? 0.4 : 0;
          layers.forEach((layer) => {
            if (Math.random() < 0.36) {
              const dx = rand(-shift, shift) * amount;
              const dy = rand(-shift, shift) * amount * vertical;
              layer.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
            } else {
              layer.style.transform = "translate3d(0,0,0)";
            }
          });
        }

        i++;
        timerId = setTimeout(tickLayers, stepMs);
      }

      tickLayers();
    });

    return {
      done,
      cancel() {
        cancelled = true;
        clearTimeout(timerId);
        cleanupFn();
      }
    };
  }

  /* ================= RUNNER WAAPI PER SPLIT LETTERE / PAROLE / RIGHE ================= */

  function finishAnimations(anims, restore, keepHidden, el) {
    let cancelled = false;
    const done = Promise.all(
      anims.map((a) => a.finished.catch(() => {}))
    ).then(() => {
      if (cancelled) return;
      restore();
      el.style.opacity = keepHidden ? "0" : "";
    });

    return {
      done,
      cancel() {
        cancelled = true;
        anims.forEach((a) => { try { a.cancel(); } catch (_) {} });
        restore();
        el.style.opacity = "";
      }
    };
  }

  function runSplitEffect(el, animId, exiting) {
    el.style.opacity = "1";

    /* --- 1. CHARS RISE --- */
    if (animId === "chars-rise") {
      const { chars, restore } = splitChars(el, true);
      const anims = chars.map((ch, i) =>
        ch.animate(
          exiting
            ? [{ transform: "translateY(0%)" }, { transform: "translateY(-115%)" }]
            : [{ transform: "translateY(115%)" }, { transform: "translateY(0%)" }],
          {
            duration: exiting ? 240 : 520,
            delay: i * 26,
            easing: exiting ? "cubic-bezier(0.55, 0.06, 0.68, 0.19)" : "cubic-bezier(0.22, 1, 0.36, 1)",
            fill: "both"
          }
        )
      );
      return finishAnimations(anims, restore, exiting, el);
    }

    /* --- 2. CHARS SPRING --- */
    if (animId === "chars-spring") {
      const { chars, restore } = splitChars(el, false);
      const framesIn = [
        { transform: "translateY(110%)", opacity: 0, offset: 0 },
        { transform: "translateY(-14%)", opacity: 1, offset: 0.38 },
        { transform: "translateY(7%)",   opacity: 1, offset: 0.58 },
        { transform: "translateY(-3%)",  opacity: 1, offset: 0.76 },
        { transform: "translateY(1%)",   opacity: 1, offset: 0.89 },
        { transform: "translateY(0%)",   opacity: 1, offset: 1 }
      ];
      const framesOut = [
        { transform: "translateY(0%)", opacity: 1 },
        { transform: "translateY(-90%)", opacity: 0 }
      ];
      const anims = chars.map((ch, i) =>
        ch.animate(exiting ? framesOut : framesIn, {
          duration: exiting ? 240 : 980,
          delay: i * 28,
          easing: exiting ? "ease-in" : "linear",
          fill: "both"
        })
      );
      return finishAnimations(anims, restore, exiting, el);
    }

    /* --- 3. CHARS CASCADE --- */
    if (animId === "chars-cascade") {
      const { chars, restore } = splitChars(el, false);
      const order = chars.map((_, idx) => idx).sort(() => Math.random() - 0.5);
      const anims = chars.map((ch, i) => {
        const rot = rand(-15, 15).toFixed(1);
        const slot = order.indexOf(i);
        return ch.animate(
          exiting
            ? [
                { opacity: 1, transform: "translateY(0px) rotate(0deg)" },
                { opacity: 0, transform: `translateY(20px) rotate(${rot}deg)` }
              ]
            : [
                { opacity: 0, transform: `translateY(-22px) rotate(${rot}deg)` },
                { opacity: 1, transform: "translateY(0px) rotate(0deg)" }
              ],
          {
            duration: exiting ? 230 : 480,
            delay: slot * 20,
            easing: exiting ? "ease-in" : "cubic-bezier(0.34, 1.56, 0.64, 1)",
            fill: "both"
          }
        );
      });
      return finishAnimations(anims, restore, exiting, el);
    }

    /* --- 4. CHARS FLIP 3D --- */
    if (animId === "chars-flip") {
      const { chars, restore } = splitChars(el, false);
      const anims = chars.map((ch, i) => {
        ch.style.transformOrigin = exiting ? "50% 100%" : "50% 0%";
        return ch.animate(
          exiting
            ? [
                { opacity: 1, transform: "perspective(600px) rotateX(0deg)" },
                { opacity: 0, transform: "perspective(600px) rotateX(90deg)" }
              ]
            : [
                { opacity: 0, transform: "perspective(600px) rotateX(-90deg)" },
                { opacity: 1, transform: "perspective(600px) rotateX(0deg)" }
              ],
          {
            duration: exiting ? 240 : 520,
            delay: i * 28,
            easing: exiting ? "ease-in" : "cubic-bezier(0.34, 1.4, 0.64, 1)",
            fill: "both"
          }
        );
      });
      return finishAnimations(anims, restore, exiting, el);
    }

    /* --- 5. CHARS SLIDE (ZIP ALTO/BASSO) --- */
    if (animId === "chars-slide") {
      const { chars, restore } = splitChars(el, false);
      const anims = chars.map((ch, i) => {
        const dir = i % 2 === 0 ? -105 : 105;
        return ch.animate(
          exiting
            ? [
                { opacity: 1, transform: "translateY(0%)" },
                { opacity: 0, transform: `translateY(${-dir}%)` }
              ]
            : [
                { opacity: 0, transform: `translateY(${dir}%)` },
                { opacity: 1, transform: "translateY(0%)" }
              ],
          {
            duration: exiting ? 230 : 380,
            delay: i * 26,
            easing: exiting ? "ease-in" : "cubic-bezier(0.22, 1, 0.36, 1)",
            fill: "both"
          }
        );
      });
      return finishAnimations(anims, restore, exiting, el);
    }

    /* --- 6. CHARS SCATTER --- */
    if (animId === "chars-scatter") {
      const { chars, restore } = splitChars(el, false);
      const mid = (chars.length - 1) / 2;
      const anims = chars.map((ch, i) => {
        const dx = rand(-110, 110).toFixed(1);
        const dy = rand(-55, 55).toFixed(1);
        const rot = rand(-42, 42).toFixed(1);
        const dist = Math.abs(i - mid);
        const delay = exiting ? (mid - dist) * 14 : dist * 14;
        return ch.animate(
          exiting
            ? [
                { opacity: 1, transform: "translate3d(0,0,0) rotate(0deg) scale(1)" },
                { opacity: 0, transform: `translate3d(${dx}px,${dy}px,0) rotate(${rot}deg) scale(0.6)` }
              ]
            : [
                { opacity: 0, transform: `translate3d(${dx}px,${dy}px,0) rotate(${rot}deg) scale(0.6)` },
                { opacity: 1, transform: "translate3d(0,0,0) rotate(0deg) scale(1)" }
              ],
          {
            duration: exiting ? 300 : 620,
            delay: Math.max(0, delay),
            easing: exiting ? "ease-in" : "cubic-bezier(0.22, 1, 0.36, 1)",
            fill: "both"
          }
        );
      });
      return finishAnimations(anims, restore, exiting, el);
    }

    /* --- 7. CHARS IMPLODE / EXPLODE --- */
    if (animId === "chars-implode") {
      const { chars, restore } = splitChars(el, false);
      const box = el.getBoundingClientRect();
      const cx = box.left + box.width / 2;
      const cy = box.top + box.height / 2;
      const reach = Math.max(box.width * 0.48, 180);
      const mid = (chars.length - 1) / 2;

      const anims = chars.map((ch, i) => {
        const r = ch.getBoundingClientRect();
        let dx = r.left + r.width / 2 - cx;
        let dy = r.top + r.height / 2 - cy;
        const len = Math.hypot(dx, dy);
        if (len < 1) {
          const ang = rand(0, Math.PI * 2);
          dx = Math.cos(ang);
          dy = Math.sin(ang);
        } else {
          dx /= len;
          dy /= len;
        }
        const dist = (reach + len) * rand(0.7, 1.25);
        const ox = (dx * dist).toFixed(1);
        const oy = (dy * dist * 0.65 + rand(-reach, reach) * 0.14).toFixed(1);
        const rot = rand(-110, 110).toFixed(1);
        const sc = rand(1.5, 2.3).toFixed(2);
        const edgeDist = Math.abs(i - mid);
        const delay = exiting ? edgeDist * 10 : (mid - edgeDist) * 10;

        return ch.animate(
          exiting
            ? [
                { opacity: 1, transform: "translate3d(0,0,0) rotate(0deg) scale(1)" },
                { opacity: 0, transform: `translate3d(${ox}px,${oy}px,0) rotate(${rot}deg) scale(${sc})` }
              ]
            : [
                { opacity: 0, transform: `translate3d(${ox}px,${oy}px,0) rotate(${rot}deg) scale(${sc})` },
                { opacity: 1, transform: "translate3d(0,0,0) rotate(0deg) scale(1)" }
              ],
          {
            duration: exiting ? 420 : 820,
            delay: Math.max(0, delay),
            easing: exiting ? "cubic-bezier(0.55, 0.06, 0.68, 0.19)" : "cubic-bezier(0.16, 1, 0.3, 1)",
            fill: "both"
          }
        );
      });
      return finishAnimations(anims, restore, exiting, el);
    }

    /* --- 8. CHARS WEIGHT WAVE (VARIABLE FONT WAVE) --- */
    if (animId === "chars-weight-wave") {
      const restWeight = Number(getComputedStyle(el).fontWeight) || 700;
      const farWeight = restWeight >= 600 ? 200 : 900;
      const { chars, restore } = splitChars(el, false);
      pinCharWidths(chars, Math.max(restWeight, farWeight));

      const anims = chars.map((ch, i) =>
        ch.animate(
          [
            { fontWeight: restWeight, transform: "scaleY(1)" },
            { fontWeight: farWeight,  transform: "scaleY(0.94)" },
            { fontWeight: restWeight, transform: "scaleY(1)" }
          ],
          {
            duration: 680,
            delay: i * 32,
            easing: "cubic-bezier(0.45, 0.05, 0.55, 0.95)",
            fill: "both"
          }
        )
      );
      return finishAnimations(anims, restore, false, el);
    }

    /* --- 9. WORDS SLIDE --- */
    if (animId === "words-slide") {
      const { words, restore } = splitWords(el);
      const anims = words.map((w, i) => {
        const dx = i % 2 === 0 ? -42 : 42;
        return w.animate(
          exiting
            ? [
                { opacity: 1, transform: "translateX(0px)" },
                { opacity: 0, transform: `translateX(${-dx}px)` }
              ]
            : [
                { opacity: 0, transform: `translateX(${dx}px)` },
                { opacity: 1, transform: "translateX(0px)" }
              ],
          {
            duration: exiting ? 240 : 420,
            delay: i * 55,
            easing: exiting ? "ease-in" : "cubic-bezier(0.22, 1, 0.36, 1)",
            fill: "both"
          }
        );
      });
      return finishAnimations(anims, restore, exiting, el);
    }

    /* --- 10. LINES MASK --- */
    if (animId === "lines-mask") {
      const { line, restore } = splitLineMask(el);
      const a = line.animate(
        exiting
          ? [{ transform: "translateY(0%)" }, { transform: "translateY(-112%)" }]
          : [{ transform: "translateY(112%)" }, { transform: "translateY(0%)" }],
        {
          duration: exiting ? 260 : 520,
          easing: exiting ? "cubic-bezier(0.55, 0.06, 0.68, 0.19)" : "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "both"
        }
      );
      return finishAnimations([a], restore, exiting, el);
    }

    /* --- 11. LINES SLIDE --- */
    if (animId === "lines-slide") {
      const { line, restore } = splitLineMask(el);
      const a = line.animate(
        exiting
          ? [{ transform: "translateX(0%)" }, { transform: "translateX(108%)" }]
          : [{ transform: "translateX(-108%)" }, { transform: "translateX(0%)" }],
        {
          duration: exiting ? 280 : 520,
          easing: exiting ? "ease-in" : "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "both"
        }
      );
      return finishAnimations([a], restore, exiting, el);
    }

    /* --- 12. LINES WIPE --- */
    if (animId === "lines-wipe") {
      const { mask, line, restore } = splitLineMask(el);
      const a1 = mask.animate(
        exiting
          ? [{ clipPath: "inset(0% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 100%)" }]
          : [{ clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)" }],
        {
          duration: exiting ? 300 : 540,
          easing: "cubic-bezier(0.45, 0.05, 0.55, 0.95)",
          fill: "both"
        }
      );
      const a2 = line.animate(
        exiting
          ? [{ transform: "translateX(0%)" }, { transform: "translateX(5%)" }]
          : [{ transform: "translateX(-6%)" }, { transform: "translateX(0%)" }],
        {
          duration: exiting ? 300 : 540,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "both"
        }
      );
      return finishAnimations([a1, a2], restore, exiting, el);
    }

    /* --- 13. LINES ELLIPSE (ARCO DAL BASSO) --- */
    if (animId === "lines-ellipse") {
      const { mask, line, restore } = splitLineMask(el);
      const rect = mask.getBoundingClientRect();
      const w = Math.max(100, rect.width);
      const h = Math.max(40, rect.height);
      const cx = (w / 2).toFixed(1);
      const rx = (w * 0.85).toFixed(1);
      const ry = (h * 1.9).toFixed(1);
      const edgeY = exiting ? "0%" : "100%";

      const a1 = mask.animate(
        exiting
          ? [
              { clipPath: `ellipse(${rx}px ${ry}px at ${cx}px ${edgeY})` },
              { clipPath: `ellipse(0px 0px at ${cx}px ${edgeY})` }
            ]
          : [
              { clipPath: `ellipse(0px 0px at ${cx}px ${edgeY})` },
              { clipPath: `ellipse(${rx}px ${ry}px at ${cx}px ${edgeY})` }
            ],
        {
          duration: exiting ? 380 : 860,
          easing: "cubic-bezier(0.45, 0.05, 0.55, 0.95)",
          fill: "both"
        }
      );
      const a2 = line.animate(
        exiting
          ? [{ transform: "translateY(0%)" }, { transform: "translateY(-16%)" }]
          : [{ transform: "translateY(16%)" }, { transform: "translateY(0%)" }],
        {
          duration: exiting ? 380 : 860,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "both"
        }
      );
      return finishAnimations([a1, a2], restore, exiting, el);
    }

    /* --- 14. LINES IRIS (DIAFRAMMA CIRCOLARE) --- */
    if (animId === "lines-iris") {
      const { mask, restore } = splitLineMask(el);
      const rect = mask.getBoundingClientRect();
      const w = Math.max(100, rect.width);
      const h = Math.max(40, rect.height);
      const r = (Math.hypot(w / 2, h / 2) * 1.08).toFixed(1);
      const a = mask.animate(
        exiting
          ? [{ clipPath: `circle(${r}px at 50% 50%)` }, { clipPath: "circle(0px at 50% 50%)" }]
          : [{ clipPath: "circle(0px at 50% 50%)" }, { clipPath: `circle(${r}px at 50% 50%)` }],
        {
          duration: exiting ? 340 : 620,
          easing: "cubic-bezier(0.45, 0.05, 0.55, 0.95)",
          fill: "both"
        }
      );
      return finishAnimations([a], restore, exiting, el);
    }

    /* --- 15. LINES HIGHLIGHT (BARRA SPAZZA TESTO) --- */
    if (animId === "lines-highlight") {
      const { line, restore } = splitLineMask(el);
      const textWrap = document.createElement("span");
      textWrap.textContent = line.textContent;
      line.textContent = "";
      line.appendChild(textWrap);

      const bar = document.createElement("span");
      bar.className = "ka-hl-bar";
      line.appendChild(bar);

      const aBar = bar.animate(
        [
          { transform: "scaleX(0)", transformOrigin: "0% 50%", offset: 0 },
          { transform: "scaleX(1)", transformOrigin: "0% 50%", offset: 0.45 },
          { transform: "scaleX(1)", transformOrigin: "100% 50%", offset: 0.50 },
          { transform: "scaleX(0)", transformOrigin: "100% 50%", offset: 1 }
        ],
        { duration: 760, easing: "cubic-bezier(0.65, 0, 0.35, 1)", fill: "both" }
      );
      const aText = textWrap.animate(
        exiting
          ? [
              { opacity: 1, offset: 0 },
              { opacity: 1, offset: 0.47 },
              { opacity: 0, offset: 0.48 },
              { opacity: 0, offset: 1 }
            ]
          : [
              { opacity: 0, offset: 0 },
              { opacity: 0, offset: 0.47 },
              { opacity: 1, offset: 0.48 },
              { opacity: 1, offset: 1 }
            ],
        { duration: 760, fill: "both" }
      );
      return finishAnimations([aBar, aText], restore, exiting, el);
    }

    /* --- 16. SCRAMBLE --- */
    if (animId === "scramble") {
      return runScramble(el, exiting);
    }

    /* --- 17. GLITCH (6 VARIANTI) --- */
    if (animId.startsWith("glitch-")) {
      const glitchType = animId.replace("glitch-", "");
      return runGlitch(el, glitchType, exiting);
    }

    return { done: Promise.resolve(), cancel() {} };
  }

  /* ================= CONTROLLER PER ELEMENTO + WATCH ================= */

  const activeInstances = new Map();

  function attachController(hostEl) {
    const animId = hostEl.dataset.anim || "none";
    const rawMode = hostEl.dataset.animMode || "auto";
    if (!animId || animId === "none") return null;

    const target = hostEl.matches(".band-title, .compact-title")
      ? hostEl
      : hostEl.querySelector(".band-title, .compact-title");
    if (!target) return null;

    const isCss = CSS_ANIMS.has(animId);
    let visible = false;
    let destroyed = false;
    let currentRun = null;
    let loopTimer = 0;
    let hasPlayedScroll = false;

    const mode = rawMode === "auto"
      ? (isCss ? "loop" : "pulse")
      : rawMode;

    function stopCurrent() {
      clearTimeout(loopTimer);
      if (currentRun) {
        currentRun.cancel();
        currentRun = null;
      }
    }

    /* Per animazioni CSS pure: gestisce pausa fuori schermo e modalità hover */
    if (isCss) {
      if (mode === "hover") {
        hostEl.classList.add("ka-paused");
      }

      const onEnter = () => {
        if (mode === "hover") hostEl.classList.remove("ka-paused");
      };
      const onLeave = () => {
        if (mode === "hover") hostEl.classList.add("ka-paused");
      };

      if (mode === "hover") {
        hostEl.addEventListener("mouseenter", onEnter);
        hostEl.addEventListener("mouseleave", onLeave);
      }

      const obs = new IntersectionObserver(
        ([entry]) => {
          visible = Boolean(entry && entry.isIntersecting);
          if (mode !== "hover") {
            hostEl.classList.toggle("ka-paused", !visible);
          }
        },
        { threshold: 0.05 }
      );
      obs.observe(hostEl);

      return () => {
        obs.disconnect();
        hostEl.classList.remove("ka-paused");
        if (mode === "hover") {
          hostEl.removeEventListener("mouseenter", onEnter);
          hostEl.removeEventListener("mouseleave", onLeave);
        }
      };
    }

    /* Per animazioni JS (Split, Scramble, Glitch, Weight Wave) */
    if (prefersReducedMotion()) return null;

    async function runPulseCycle() {
      if (destroyed || !visible) return;
      stopCurrent();
      currentRun = runSplitEffect(target, animId, false);
      await currentRun.done;
      currentRun = null;
      if (destroyed || !visible) return;
      loopTimer = setTimeout(runPulseCycle, 3200);
    }

    async function runFullLoopCycle() {
      if (destroyed || !visible) return;
      stopCurrent();
      currentRun = runSplitEffect(target, animId, false);
      await currentRun.done;
      currentRun = null;
      if (destroyed || !visible) return;

      /* Effetti già ciclici di per sé (weight-wave) non hanno fase di uscita nascosta */
      if (animId === "chars-weight-wave") {
        loopTimer = setTimeout(runFullLoopCycle, 1600);
        return;
      }

      loopTimer = setTimeout(async () => {
        if (destroyed || !visible) return;
        currentRun = runSplitEffect(target, animId, true);
        await currentRun.done;
        currentRun = null;
        if (destroyed || !visible) return;
        loopTimer = setTimeout(runFullLoopCycle, 340);
      }, 2400);
    }

    function runOnce() {
      if (destroyed) return;
      stopCurrent();
      currentRun = runSplitEffect(target, animId, false);
    }

    const onMouseEnter = () => {
      if (mode === "hover") runOnce();
    };

    if (mode === "hover") {
      hostEl.addEventListener("mouseenter", onMouseEnter);
    }

    const obs = new IntersectionObserver(
      ([entry]) => {
        const nowVisible = Boolean(entry && entry.isIntersecting);
        if (nowVisible === visible) return;
        visible = nowVisible;

        if (!visible) {
          stopCurrent();
          if (mode === "scroll") hasPlayedScroll = false;
          return;
        }

        if (mode === "pulse") {
          runPulseCycle();
        } else if (mode === "loop") {
          runFullLoopCycle();
        } else if (mode === "scroll" && !hasPlayedScroll) {
          hasPlayedScroll = true;
          runOnce();
        }
      },
      { threshold: 0.12 }
    );
    obs.observe(hostEl);

    return () => {
      destroyed = true;
      obs.disconnect();
      stopCurrent();
      if (mode === "hover") {
        hostEl.removeEventListener("mouseenter", onMouseEnter);
      }
    };
  }

  /* ================= API PUBBLICA ================= */

  function destroy(root) {
    const scope = root || document;
    const list = activeInstances.get(scope);
    if (list) {
      list.forEach((teardown) => { try { teardown(); } catch (_) {} });
      activeInstances.delete(scope);
    }
  }

  function init(root) {
    const scope = root || document;
    destroy(scope);
    const teardowns = [];
    const nodes = scope.querySelectorAll("[data-anim]");
    nodes.forEach((node) => {
      const td = attachController(node);
      if (td) teardowns.push(td);
    });
    activeInstances.set(scope, teardowns);
  }

  function bump(el) {
    if (!el || prefersReducedMotion()) return;
    el.classList.remove("ka-bump");
    void el.offsetWidth;
    el.classList.add("ka-bump");
  }

  global.KineticCatalog = {
    GROUPS: CATALOG,
    MODES: MODES,
    isCssAnim: (id) => CSS_ANIMS.has(id || "none")
  };

  global.KineticEngine = {
    init,
    destroy,
    bump
  };
})(window);
