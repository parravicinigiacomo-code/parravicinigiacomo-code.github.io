/* ==========================================================================
   GIP-ARC — MOTORE GEKO (ANIMAZIONE SOTTO LA "C", BASKING, EASTER EGG & FUMETTI)
   File: js/geko.js
   ========================================================================== */

(function (global) {
  "use strict";

  const VECTOR_CATALOG = [
    {
      id: "sun",
      label: "Sole caldo",
      svg: `<svg class="geko-vec-svg geko-vec-sun" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <circle cx="16" cy="16" r="5.5" fill="#e6e72a" stroke="#0f0f0f"/>
        <g class="sun-rays">
          <line x1="16" y1="3" x2="16" y2="7"/><line x1="16" y1="25" x2="16" y2="29"/>
          <line x1="3" y1="16" x2="7" y2="16"/><line x1="25" y1="16" x2="29" y2="16"/>
          <line x1="6.8" y1="6.8" x2="9.6" y2="9.6"/><line x1="22.4" y1="22.4" x2="25.2" y2="25.2"/>
          <line x1="25.2" y1="6.8" x2="22.4" y2="9.6"/><line x1="9.6" y1="22.4" x2="6.8" y2="25.2"/>
        </g>
      </svg>`
    },
    {
      id: "ruler",
      label: "Squadretta architettura",
      svg: `<svg class="geko-vec-svg geko-vec-ruler" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
        <g class="ruler-body">
          <polygon points="5,26 5,6 26,26" fill="#ececec"/>
          <polygon points="10,21 10,14 17,21" fill="#ffffff"/>
          <line x1="5" y1="12" x2="7.5" y2="12"/><line x1="5" y1="17" x2="7.5" y2="17"/><line x1="5" y1="22" x2="7.5" y2="22"/>
        </g>
      </svg>`
    },
    {
      id: "bulb",
      label: "Idea lampadina",
      svg: `<svg class="geko-vec-svg geko-vec-bulb" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 22h8M13 26h6M16 7a7 7 0 0 0-4 12.7c.7.6 1 1.4 1 2.3h6c0-.9.3-1.7 1-2.3A7 7 0 0 0 16 7z" fill="#e6e72a"/>
        <g class="bulb-rays">
          <line x1="16" y1="2" x2="16" y2="4"/><line x1="5.5" y1="7.5" x2="7.5" y2="9"/>
          <line x1="26.5" y1="7.5" x2="24.5" y2="9"/>
        </g>
      </svg>`
    },
    {
      id: "coffee",
      label: "Caffè cantiere",
      svg: `<svg class="geko-vec-svg geko-vec-coffee" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M7 14h13v8a5 5 0 0 1-5 5h-3a5 5 0 0 1-5-5v-8z" fill="#ffffff"/>
        <path d="M20 16h3a2.5 2.5 0 0 1 0 5h-3"/>
        <path class="steam-line" d="M11 10c0-1.5 1.5-1.5 1.5-3"/>
        <path class="steam-line s2" d="M16 10c0-1.5 1.5-1.5 1.5-3"/>
      </svg>`
    },
    {
      id: "cube",
      label: "Cubo 3D CAD",
      svg: `<svg class="geko-vec-svg geko-vec-cube" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round">
        <g class="cube-wire">
          <polygon points="16,4 26,9.5 26,21.5 16,27 6,21.5 6,9.5" fill="#81d4e6" fill-opacity="0.35"/>
          <polyline points="6,9.5 16,15 26,9.5"/>
          <line x1="16" y1="15" x2="16" y2="27"/>
        </g>
      </svg>`
    },
    {
      id: "spark",
      label: "Scintilla",
      svg: `<svg class="geko-vec-svg geko-vec-spark" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round">
        <path class="spark-star" d="M16 3 L19 13 L29 16 L19 19 L16 29 L13 19 L3 16 L13 13 Z" fill="#e6e72a"/>
      </svg>`
    }
  ];

  const DEFAULT_THOUGHTS = [
    { type: "vector", value: "sun" },
    { type: "text",   value: "Che bel sole qui sulla C..." },
    { type: "emoji",  value: "☀️" },
    { type: "vector", value: "ruler" },
    { type: "text",   value: "Scala 1:100 o 1:50?" },
    { type: "emoji",  value: "📐" },
    { type: "vector", value: "bulb" },
    { type: "text",   value: "Doppio clic se vuoi correre!" },
    { type: "vector", value: "cube" },
    { type: "emoji",  value: "🦎" },
    { type: "vector", value: "coffee" },
    { type: "text",   value: "Render al 99%..." }
  ];

  const DEFAULT_CONFIG = {
    enabled: true,
    thoughtsEnabled: true,
    thoughts: DEFAULT_THOUGHTS
  };

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getConfig(siteCfg) {
    const base = siteCfg || global.SITE_CONFIG || {};
    const raw = (base && typeof base.geko === "object" && base.geko) || {};
    const list = Array.isArray(raw.thoughts) && raw.thoughts.length
      ? raw.thoughts.filter(t => t && String(t.value || "").trim())
      : DEFAULT_THOUGHTS;

    return {
      enabled: raw.enabled !== false,
      thoughtsEnabled: raw.thoughtsEnabled !== false,
      thoughts: list.map(t => ({
        type: ["text", "emoji", "vector"].includes(t.type) ? t.type : "text",
        value: String(t.value || "").trim()
      }))
    };
  }

  /* Sagoma SVG stilizzata in vista dall'alto stile emoji WhatsApp, curve morbide,
     nero su bianco con arti e coda articolati per camminata fluida 60fps */
  function buildGekoSVG() {
    return `
      <svg class="geko-svg" viewBox="0 0 100 142" aria-hidden="true">
        <!-- Zampa anteriore sinistra -->
        <g class="geko-leg geko-leg-fl" style="transform-origin: 41px 47px;">
          <path class="geko-fill" d="M 41 47 C 31 44, 24 38, 19 32 C 15 28, 10 29, 11 33 C 12 36, 15 37, 17 37 C 13 38, 10 41, 13 44 C 15 46, 19 44, 21 42 C 25 46, 32 51, 41 53 Z"/>
          <circle class="geko-fill" cx="12.5" cy="29.5" r="2.6"/>
          <circle class="geko-fill" cx="9.2" cy="34.5" r="2.5"/>
          <circle class="geko-fill" cx="11.5" cy="40.5" r="2.5"/>
        </g>

        <!-- Zampa anteriore destra -->
        <g class="geko-leg geko-leg-fr" style="transform-origin: 59px 47px;">
          <path class="geko-fill" d="M 59 47 C 69 44, 76 38, 81 32 C 85 28, 90 29, 89 33 C 88 36, 85 37, 83 37 C 87 38, 90 41, 87 44 C 85 46, 81 44, 79 42 C 75 46, 68 51, 59 53 Z"/>
          <circle class="geko-fill" cx="87.5" cy="29.5" r="2.6"/>
          <circle class="geko-fill" cx="90.8" cy="34.5" r="2.5"/>
          <circle class="geko-fill" cx="88.5" cy="40.5" r="2.5"/>
        </g>

        <!-- Zampa posteriore sinistra -->
        <g class="geko-leg geko-leg-bl" style="transform-origin: 42px 76px;">
          <path class="geko-fill" d="M 42 76 C 32 77, 25 83, 19 90 C 15 94, 11 92, 13 88 C 14 86, 17 85, 19 84 C 14 84, 11 80, 14 78 C 17 76, 21 78, 23 79 C 28 74, 34 71, 42 70 Z"/>
          <circle class="geko-fill" cx="12.5" cy="91.5" r="2.6"/>
          <circle class="geko-fill" cx="9.8" cy="86.5" r="2.5"/>
          <circle class="geko-fill" cx="12.2" cy="80.5" r="2.5"/>
        </g>

        <!-- Zampa posteriore destra -->
        <g class="geko-leg geko-leg-br" style="transform-origin: 58px 76px;">
          <path class="geko-fill" d="M 58 76 C 68 77, 75 83, 81 90 C 85 94, 89 92, 87 88 C 86 86, 83 85, 81 84 C 86 84, 89 80, 86 78 C 83 76, 79 78, 77 79 C 72 74, 66 71, 58 70 Z"/>
          <circle class="geko-fill" cx="87.5" cy="91.5" r="2.6"/>
          <circle class="geko-fill" cx="90.2" cy="86.5" r="2.5"/>
          <circle class="geko-fill" cx="87.8" cy="80.5" r="2.5"/>
        </g>

        <!-- Coda morbida a curva S (articolata) -->
        <g class="geko-tail" style="transform-origin: 50px 84px;">
          <path class="geko-fill" d="M 43 81 C 42 96, 46 108, 54 117 C 61 125, 65 133, 58 138 C 54 140.5, 48 139, 49.5 135 C 51 131.5, 55 131, 53 125 C 50 118, 41 111, 38 97 C 37 90, 39 84, 43 81 Z"/>
          <path class="geko-fill" d="M 57 81 C 58 93, 55 103, 51 112 C 47 104, 43 93, 43 81 Z"/>
        </g>

        <!-- Corpo centrale morbido -->
        <g class="geko-torso-group">
          <path class="geko-fill" d="M 50 34 C 60 34, 63 48, 62 63 C 61 76, 57 87, 50 87 C 43 87, 39 76, 38 63 C 37 48, 40 34, 50 34 Z"/>
        </g>

        <!-- Testa arrotondata stile emoji WhatsApp con occhi espressivi -->
        <g class="geko-head" style="transform-origin: 50px 36px;">
          <path class="geko-fill" d="M 50 7 C 60 7, 65 17, 63 27 C 61.5 34, 56 39, 50 39 C 44 39, 38.5 34, 37 27 C 35 17, 40 7, 50 7 Z"/>
          <circle class="geko-eye" cx="42.2" cy="18.5" r="3.4"/>
          <circle class="geko-eye" cx="57.8" cy="18.5" r="3.4"/>
          <circle class="geko-pupil" cx="42.5" cy="17.8" r="1.6"/>
          <circle class="geko-pupil" cx="57.5" cy="17.8" r="1.6"/>
        </g>
      </svg>
    `;
  }

  function renderThoughtContentHTML(thought) {
    if (!thought) return "";
    if (thought.type === "vector") {
      const found = VECTOR_CATALOG.find(v => v.id === thought.value) || VECTOR_CATALOG[0];
      return `<div class="geko-thought-cloud is-vector">${found.svg}</div>`;
    }
    if (thought.type === "emoji") {
      return `<div class="geko-thought-cloud is-emoji">${esc(thought.value)}</div>`;
    }
    return `<div class="geko-thought-cloud">${esc(thought.value)}</div>`;
  }

  /* ================= STATO RUNTIME SINGLETON ================= */
  const reducedMotion = Boolean(
    global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  let cfg = DEFAULT_CONFIG;
  let heroSlotEl = null;
  let heroStageEl = null;
  let roamLayerEl = null;
  let actorEl = null;
  let thoughtEl = null;
  let recallPillEl = null;

  let mode = "idle"; // "hidden" | "emerging" | "basking" | "retreating" | "roaming"
  let rafId = 0;
  let lastTs = 0;
  let animT = 0;
  let walkPhase = 0;
  let thoughtTimer = 0;
  let thoughtHideTimer = 0;
  let lastThoughtIdx = -1;

  // Coordinate locali dentro heroStageEl (emerge/bask/retreat)
  let heroX = 0;
  let heroY = 0;
  let heroAngle = 90; // gradi: 0 = su, 90 = destra

  // Stato fisica roaming (viewport coordinates)
  const roam = {
    x: 200,
    y: 200,
    angle: 45,       // gradi (0 = su, 90 = destra)
    speed: 0,
    targetX: 400,
    targetY: 300,
    state: "wander", // "wander" | "pause" | "chase"
    stateTimer: 0,
    mouseX: -999,
    mouseY: -999,
    mouseActive: false,
    mouseLastMove: 0
  };

  function getParts() {
    if (!actorEl) return {};
    return {
      fl: actorEl.querySelector(".geko-leg-fl"),
      fr: actorEl.querySelector(".geko-leg-fr"),
      bl: actorEl.querySelector(".geko-leg-bl"),
      br: actorEl.querySelector(".geko-leg-br"),
      tail: actorEl.querySelector(".geko-tail"),
      head: actorEl.querySelector(".geko-head")
    };
  }

  function applyGaitPose(phase, amplitude) {
    const p = getParts();
    if (!p.fl) return;
    const s = Math.sin(phase) * amplitude;
    const c = Math.cos(phase) * amplitude;
    // Andatura diagonale naturale del geco (FL+BR insieme, FR+BL opposte)
    p.fl.style.transform = `rotate(${(s * 18).toFixed(1)}deg)`;
    p.br.style.transform = `rotate(${(s * 16).toFixed(1)}deg)`;
    p.fr.style.transform = `rotate(${(-s * 18).toFixed(1)}deg)`;
    p.bl.style.transform = `rotate(${(-s * 16).toFixed(1)}deg)`;
    p.tail.style.transform = `rotate(${(-c * 14).toFixed(1)}deg)`;
    p.head.style.transform = `rotate(${(c * 6).toFixed(1)}deg)`;
  }

  function applyIdleTail(t) {
    const p = getParts();
    if (!p.tail) return;
    const sway = Math.sin(t * 1.4) * 4.5 + Math.sin(t * 0.55) * 3;
    const headLook = Math.sin(t * 0.7) * 4;
    p.fl.style.transform = "";
    p.fr.style.transform = "";
    p.bl.style.transform = "";
    p.br.style.transform = "";
    p.tail.style.transform = `rotate(${sway.toFixed(1)}deg)`;
    p.head.style.transform = `rotate(${headLook.toFixed(1)}deg)`;
  }

  function ensureThoughtEl() {
    if (thoughtEl && document.body.contains(thoughtEl)) return thoughtEl;
    thoughtEl = document.createElement("div");
    thoughtEl.className = "geko-thought";
    thoughtEl.setAttribute("aria-hidden", "true");
    document.body.appendChild(thoughtEl);
    return thoughtEl;
  }

  function hideThought() {
    clearTimeout(thoughtHideTimer);
    if (thoughtEl) thoughtEl.classList.remove("is-visible");
  }

  function positionThoughtNearActor() {
    if (!thoughtEl || !actorEl || !thoughtEl.classList.contains("is-visible")) return;
    const r = actorEl.getBoundingClientRect();
    if (r.width === 0) return;
    const cx = Math.max(96, Math.min(window.innerWidth - 96, r.left + r.width / 2));
    const cy = Math.max(76, r.top + 8);
    thoughtEl.style.left = `${cx.toFixed(1)}px`;
    thoughtEl.style.top = `${cy.toFixed(1)}px`;
  }

  function showRandomThought(durationMs = 3400) {
    if (!cfg.thoughtsEnabled || !cfg.thoughts.length || !actorEl) return;
    if (mode !== "basking" && mode !== "roaming") return;

    const el = ensureThoughtEl();
    let idx = Math.floor(Math.random() * cfg.thoughts.length);
    if (cfg.thoughts.length > 1 && idx === lastThoughtIdx) {
      idx = (idx + 1) % cfg.thoughts.length;
    }
    lastThoughtIdx = idx;
    const item = cfg.thoughts[idx];

    el.innerHTML = `
      ${renderThoughtContentHTML(item)}
      <div class="geko-thought-dots" aria-hidden="true">
        <span class="geko-thought-dot d1"></span>
        <span class="geko-thought-dot d2"></span>
      </div>
    `;
    el.classList.add("is-visible");
    positionThoughtNearActor();

    clearTimeout(thoughtHideTimer);
    thoughtHideTimer = setTimeout(() => {
      if (thoughtEl) thoughtEl.classList.remove("is-visible");
    }, durationMs);
  }

  function scheduleNextThought(minMs = 5200, maxMs = 9800) {
    clearTimeout(thoughtTimer);
    if (!cfg.thoughtsEnabled || !cfg.thoughts.length) return;
    const delay = minMs + Math.random() * (maxMs - minMs);
    thoughtTimer = setTimeout(() => {
      if (mode === "basking" || mode === "roaming") {
        showRandomThought(3600);
        scheduleNextThought(mode === "roaming" ? 4200 : 7500, mode === "roaming" ? 7800 : 13500);
      }
    }, delay);
  }

  /* Calcola i punti chiave rispetto al logo SVG GIP-ARC (lettera C finale) */
  function getHeroAnchors() {
    if (!heroSlotEl || !heroStageEl) return null;
    const svg = heroSlotEl.querySelector(".giparc-logo");
    if (!svg) return null;
    const stageR = heroStageEl.getBoundingClientRect();
    const svgR = svg.getBoundingClientRect();
    if (svgR.width < 40) return null;

    const isMobile = window.innerWidth <= 780;
    // Punto nascosto sotto la spina della lettera C (circa 88% larghezza del wordmark)
    const hideX = (svgR.left - stageR.left) + svgR.width * 0.88;
    const hideY = (svgR.top - stageR.top) + svgR.height * 0.56;

    // Punto in cui prende il sole accanto alla C (sempre dentro la viewport anche a 390px)
    const baskOffset = isMobile ? 28 : 50;
    const rawBaskX = (svgR.left - stageR.left) + svgR.width + baskOffset;
    const maxBaskX = (window.innerWidth - stageR.left) - (isMobile ? 32 : 48);
    const baskX = Math.min(rawBaskX, maxBaskX);
    const baskY = (svgR.top - stageR.top) + svgR.height * 0.56;

    return { hideX, hideY, baskX, baskY };
  }

  function renderActorTransform(x, y, angleDeg, scale = 1, opacity = 1) {
    if (!actorEl) return;
    actorEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${angleDeg.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
    actorEl.style.opacity = String(opacity);
  }

  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  /* ================= TRANSIZIONE EMERGE (ESCE DA SOTTO LA C) ================= */
  function startEmerge() {
    if (!actorEl || mode === "roaming") return;
    const a = getHeroAnchors();
    if (!a) return;

    if (reducedMotion) {
      mode = "basking";
      heroX = a.baskX;
      heroY = a.baskY;
      heroAngle = 42;
      actorEl.classList.remove("is-tucked");
      actorEl.classList.add("is-basking");
      if (heroStageEl) heroStageEl.classList.add("is-exposed");
      renderActorTransform(heroX, heroY, heroAngle, 1, 1);
      scheduleNextThought(2500, 4000);
      return;
    }

    mode = "emerging";
    animT = 0;
    actorEl.classList.remove("is-basking", "is-tucked");
    if (heroStageEl) heroStageEl.classList.remove("is-exposed");
    hideThought();
    ensureLoop();
  }

  /* ================= TRANSIZIONE RETREAT (SI GIRA E TORNA SOTTO LA C) ================= */
  function startRetreat() {
    if (!actorEl || mode === "roaming" || mode === "hidden" || mode === "retreating") return;
    hideThought();
    clearTimeout(thoughtTimer);

    if (reducedMotion) {
      mode = "hidden";
      actorEl.classList.add("is-tucked");
      actorEl.classList.remove("is-basking");
      if (heroStageEl) heroStageEl.classList.remove("is-exposed");
      renderActorTransform(heroX, heroY, -90, 0.72, 0);
      return;
    }

    mode = "retreating";
    animT = 0;
    actorEl.classList.remove("is-basking");
    if (heroStageEl) heroStageEl.classList.remove("is-exposed");
    ensureLoop();
  }

  /* ================= MODALITÀ EASTER EGG ROAMING (DOPPIO CLIC) ================= */
  function pickNewWanderTarget() {
    const pad = 54;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    roam.targetX = pad + Math.random() * Math.max(80, vw - pad * 2);
    roam.targetY = Math.max(84, pad + Math.random() * Math.max(80, vh - pad * 2));
  }

  function removeRecallPill() {
    if (recallPillEl) {
      recallPillEl.remove();
      recallPillEl = null;
    }
  }

  function showRecallPill() {
    removeRecallPill();
    recallPillEl = document.createElement("button");
    recallPillEl.type = "button";
    recallPillEl.className = "geko-recall-pill notranslate";
    recallPillEl.innerHTML = `<span>🦎</span><span>Richiama Geko</span>`;
    recallPillEl.addEventListener("click", () => stopRoaming());
    document.body.appendChild(recallPillEl);
  }

  function startRoaming() {
    if (!actorEl || mode === "roaming") return;
    const r = actorEl.getBoundingClientRect();
    const startX = r.left + r.width / 2;
    const startY = r.top + r.height / 2;

    if (!roamLayerEl || !document.body.contains(roamLayerEl)) {
      roamLayerEl = document.createElement("div");
      roamLayerEl.className = "geko-roam-layer";
      document.body.appendChild(roamLayerEl);
    }

    roamLayerEl.appendChild(actorEl);
    actorEl.classList.remove("is-basking", "is-tucked");

    mode = "roaming";
    roam.x = startX;
    roam.y = startY;
    roam.angle = heroAngle || 45;
    roam.speed = 110;
    roam.state = "wander";
    roam.stateTimer = 2.6 + Math.random() * 2.2;
    pickNewWanderTarget();

    showRecallPill();
    showRandomThought(2600);
    scheduleNextThought(4500, 8200);
    ensureLoop();
  }

  function stopRoaming() {
    if (mode !== "roaming") return;
    hideThought();
    clearTimeout(thoughtTimer);
    removeRecallPill();

    if (heroStageEl && document.body.contains(heroStageEl)) {
      heroStageEl.appendChild(actorEl);
      const a = getHeroAnchors();
      if (a && window.scrollY <= 64) {
        mode = "emerging";
        animT = 0;
        actorEl.classList.remove("is-tucked");
        ensureLoop();
      } else {
        mode = "hidden";
        actorEl.classList.add("is-tucked");
        renderActorTransform(0, 0, -90, 0.7, 0);
      }
    } else {
      if (actorEl) actorEl.remove();
      actorEl = null;
      mode = "hidden";
    }

    if (roamLayerEl) {
      roamLayerEl.remove();
      roamLayerEl = null;
    }
  }

  function normalizeAngleDelta(deg) {
    let d = ((deg + 180) % 360 + 360) % 360 - 180;
    return d;
  }

  /* ================= LOOP ANIMAZIONE 60FPS ================= */
  function tick(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;

    if (!actorEl) {
      rafId = 0;
      return;
    }

    if (mode === "emerging") {
      const a = getHeroAnchors();
      if (!a) { rafId = 0; return; }
      const dur = 1.18;
      animT = Math.min(1, animT + dt / dur);
      const p = easeOutCubic(animT);

      // Esce da sotto la C andando verso destra con un arco leggero, poi si orienta obliquamente a prendere il sole
      heroX = a.hideX + (a.baskX - a.hideX) * p;
      heroY = a.hideY + Math.sin(p * Math.PI) * -9;
      // Da 92° (orientato verso destra uscendo) ruota dolcemente a 38° (basking di fianco alla C)
      const turnP = Math.max(0, (animT - 0.55) / 0.45);
      heroAngle = 92 + (38 - 92) * easeInOutCubic(turnP);

      const scale = 0.76 + 0.24 * easeOutCubic(Math.min(1, animT * 1.6));
      const opacity = Math.min(1, animT * 3.2);

      walkPhase += dt * 15 * (1 - turnP * 0.65);
      applyGaitPose(walkPhase, 1 - turnP * 0.85);
      renderActorTransform(heroX, heroY, heroAngle, scale, opacity);

      if (animT > 0.42 && heroStageEl) {
        heroStageEl.classList.add("is-exposed");
      }

      if (animT >= 1) {
        mode = "basking";
        animT = 0;
        actorEl.classList.add("is-basking");
        if (heroStageEl) heroStageEl.classList.add("is-exposed");
        scheduleNextThought(2200, 4200);
      }
    } else if (mode === "basking") {
      animT += dt;
      const a = getHeroAnchors();
      if (a) {
        heroX = a.baskX;
        heroY = a.baskY;
        renderActorTransform(heroX, heroY, 38, 1, 1);
      }
      applyIdleTail(animT);
      positionThoughtNearActor();
    } else if (mode === "retreating") {
      const a = getHeroAnchors();
      if (!a) {
        mode = "hidden";
        renderActorTransform(0, 0, -90, 0.7, 0);
        rafId = 0;
        return;
      }
      const dur = 0.62;
      animT = Math.min(1, animT + dt / dur);

      // Prima fa un mezzo giro rapido verso sinistra (-92°), poi scivola sotto la lettera C
      if (animT < 0.34) {
        const tp = easeInOutCubic(animT / 0.34);
        heroAngle = 38 + (-95 - 38) * tp;
        walkPhase += dt * 18;
        applyGaitPose(walkPhase, 0.8);
        renderActorTransform(heroX, heroY, heroAngle, 1, 1);
      } else {
        const sp = easeInOutCubic((animT - 0.34) / 0.66);
        heroX = a.baskX + (a.hideX - a.baskX) * sp;
        heroY = a.baskY + Math.sin(sp * Math.PI) * 7;
        heroAngle = -92;
        const scale = 1 - 0.28 * sp;
        const opacity = sp > 0.62 ? Math.max(0, 1 - (sp - 0.62) / 0.38) : 1;
        walkPhase += dt * 22;
        applyGaitPose(walkPhase, 1);
        renderActorTransform(heroX, heroY, heroAngle, scale, opacity);
      }

      if (animT >= 1) {
        mode = "hidden";
        actorEl.classList.add("is-tucked");
        renderActorTransform(a.hideX, a.hideY, -92, 0.72, 0);
        rafId = 0;
        return;
      }
    } else if (mode === "roaming") {
      roam.stateTimer -= dt;
      const now = performance.now();
      const hasRecentMouse = roam.mouseActive && (now - roam.mouseLastMove) < 6000;

      if (roam.state === "pause") {
        roam.speed = Math.max(0, roam.speed - dt * 280);
        animT += dt;
        applyIdleTail(animT);
        if (roam.stateTimer <= 0) {
          // Decide se puntare il cursore in modo giocoso oppure esplorare la parete
          if (hasRecentMouse && Math.random() < 0.48) {
            roam.state = "chase";
            roam.stateTimer = 2.6 + Math.random() * 2.2;
          } else {
            roam.state = "wander";
            roam.stateTimer = 3.0 + Math.random() * 3.0;
            pickNewWanderTarget();
          }
        }
      } else {
        const tx = roam.state === "chase" && hasRecentMouse ? roam.mouseX : roam.targetX;
        const ty = roam.state === "chase" && hasRecentMouse ? roam.mouseY : roam.targetY;
        const dx = tx - roam.x;
        const dy = ty - roam.y;
        const dist = Math.hypot(dx, dy);

        const stopRadius = roam.state === "chase" ? 56 : 26;
        if (dist < stopRadius || roam.stateTimer <= 0) {
          roam.state = "pause";
          roam.stateTimer = 1.4 + Math.random() * 2.1;
          animT = 0;
          if (Math.random() < 0.65) showRandomThought(2900);
        } else {
          // Angolo target (0 = su, 90 = destra)
          const desiredAngle = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
          const diff = normalizeAngleDelta(desiredAngle - roam.angle);
          const maxTurn = (roam.state === "chase" ? 290 : 190) * dt;
          roam.angle += Math.max(-maxTurn, Math.min(maxTurn, diff));

          const targetSpeed = roam.state === "chase" ? 215 : 135;
          roam.speed += (targetSpeed - roam.speed) * Math.min(1, dt * 6);

          const rad = (roam.angle - 90) * (Math.PI / 180);
          roam.x = Math.max(36, Math.min(window.innerWidth - 36, roam.x + Math.cos(rad) * roam.speed * dt));
          roam.y = Math.max(76, Math.min(window.innerHeight - 36, roam.y + Math.sin(rad) * roam.speed * dt));

          walkPhase += dt * (roam.speed * 0.13);
          applyGaitPose(walkPhase, 1);
        }
      }

      renderActorTransform(roam.x, roam.y, roam.angle, 1, 1);
      positionThoughtNearActor();
    } else {
      rafId = 0;
      return;
    }

    rafId = requestAnimationFrame(tick);
  }

  function ensureLoop() {
    if (!rafId) {
      lastTs = 0;
      rafId = requestAnimationFrame(tick);
    }
  }

  /* ================= TRACKING CURSORE GLOBALE ================= */
  let globalListenersBound = false;
  function bindGlobalListeners() {
    if (globalListenersBound) return;
    globalListenersBound = true;

    window.addEventListener("mousemove", (e) => {
      roam.mouseX = e.clientX;
      roam.mouseY = e.clientY;
      roam.mouseActive = true;
      roam.mouseLastMove = performance.now();
    }, { passive: true });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && mode === "roaming") {
        stopRoaming();
      }
    });
  }

  /* ================= API PUBBLICA ================= */
  function destroy() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    clearTimeout(thoughtTimer);
    clearTimeout(thoughtHideTimer);
    hideThought();
    removeRecallPill();

    if (heroStageEl) {
      heroStageEl.remove();
      heroStageEl = null;
    }
    if (roamLayerEl) {
      roamLayerEl.remove();
      roamLayerEl = null;
    }
    if (actorEl) {
      actorEl.remove();
      actorEl = null;
    }
    heroSlotEl = null;
    mode = "hidden";
  }

  function mountHero(slotEl, siteCfg) {
    destroy();
    cfg = getConfig(siteCfg);
    if (!cfg.enabled || !slotEl) return;

    bindGlobalListeners();
    heroSlotEl = slotEl;

    heroStageEl = document.createElement("div");
    heroStageEl.className = "geko-hero-stage";
    heroStageEl.setAttribute("aria-label", "Geko GIP-ARC");

    actorEl = document.createElement("div");
    actorEl.className = "geko-actor is-tucked";
    actorEl.title = "Doppio clic sul Geko!";
    actorEl.innerHTML = `
      <div class="geko-actor-inner">
        ${buildGekoSVG()}
      </div>
    `;

    // Doppio clic → attiva/disattiva Easter Egg roaming
    actorEl.addEventListener("dblclick", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (mode === "roaming") stopRoaming();
      else startRoaming();
    });

    // Singolo clic mentre prende il sole → mostra un pensiero subito
    actorEl.addEventListener("click", (e) => {
      e.stopPropagation();
      if (mode === "basking" || mode === "roaming") {
        showRandomThought(3400);
      }
    });

    heroStageEl.appendChild(actorEl);
    heroSlotEl.appendChild(heroStageEl);

    // Parte solo se il logo hero non è già scrollato via
    if (window.scrollY <= 64) {
      setTimeout(() => {
        if (heroSlotEl && document.body.contains(heroSlotEl) && window.scrollY <= 64 && mode !== "roaming") {
          startEmerge();
        }
      }, 360);
    } else {
      mode = "hidden";
      renderActorTransform(0, 0, -92, 0.72, 0);
    }
  }

  function onScrollDock(willDock) {
    if (!cfg.enabled || !actorEl || mode === "roaming") return;
    if (willDock) {
      startRetreat();
    } else if (mode === "hidden" || mode === "retreating") {
      startEmerge();
    }
  }

  global.GiparcGeko = {
    VECTOR_CATALOG,
    DEFAULT_THOUGHTS,
    DEFAULT_CONFIG,
    getConfig,
    buildGekoSVG,
    renderThoughtContentHTML,
    mountHero,
    onScrollDock,
    startRoaming,
    stopRoaming,
    destroy
  };
})(window);
