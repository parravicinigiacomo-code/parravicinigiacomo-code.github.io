/* ==========================================================================
   GIP-ARC — MOTORE GEKO NPC (SHAPE DEFINITA, SILENT IDLE, CAOS & CROSS-PAGE)
   File: js/geko.js
   ========================================================================== */

(function (global) {
  "use strict";

  const ROUTE_ORDER = {
    archivio: 0,
    progetti: 1,
    viaggi: 2,
    making: 3,
    coding: 4,
    wip: 5,
    portfolio: 6,
    cv: 7
  };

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
    { type: "text",   value: "Ops, era dritto questo?" },
    { type: "emoji",  value: "🦎" },
    { type: "vector", value: "ruler" },
    { type: "text",   value: "Scala 1:100 o 1:50?" },
    { type: "emoji",  value: "💥" },
    { type: "vector", value: "bulb" },
    { type: "text",   value: "Sposto tutto io!" },
    { type: "vector", value: "cube" },
    { type: "emoji",  value: "📐" },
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

  /* Sagoma SVG ultra-definita fedele alla shape di riferimento (emoji WhatsApp):
     testa a goccia leggermente appuntita, 4 zampe con gomiti/ginocchia piegati e
     4 ditina a ventaglio, corpo sinuoso e grande coda affusolata a ricciolo verso l'alto */
  function buildGekoSVG() {
    return `
      <svg class="geko-svg" viewBox="0 0 124 152" aria-hidden="true">
        <!-- Zampa anteriore sinistra (gomito piegato verso l'alto + 4 ditina) -->
        <g class="geko-leg geko-leg-fl" style="transform-origin: 42px 51px;">
          <path class="geko-fill" d="M 43 47 C 35 50, 29 53, 25 51 C 22 49, 20 44, 17.5 39 L 13 42 C 16 49, 20 56, 26.5 57.5 C 32.5 59, 38.5 55.5, 44 53 Z"/>
          <path class="geko-fill" d="M 15.5 41 L 7.5 41.8 A 2.2 2.2 0 1 1 7.8 37.5 L 15 38 Z"/>
          <path class="geko-fill" d="M 15 39 L 9.5 32.5 A 2.2 2.2 0 1 1 13.1 29.8 L 17.5 36.8 Z"/>
          <path class="geko-fill" d="M 16.5 38 L 16.8 29.5 A 2.2 2.2 0 1 1 21.1 29.9 L 19.6 38 Z"/>
          <path class="geko-fill" d="M 18.2 39 L 23.2 32.8 A 2.1 2.1 0 1 1 26.4 35.6 L 20.5 41 Z"/>
          <circle class="geko-fill" cx="16.4" cy="39.6" r="4.2"/>
        </g>

        <!-- Zampa anteriore destra (gomito piegato verso l'alto + 4 ditina) -->
        <g class="geko-leg geko-leg-fr" style="transform-origin: 55px 48px;">
          <path class="geko-fill" d="M 54 45 C 62 46, 68 46.5, 71.5 43.5 C 74 41.2, 75.2 36.5, 76.5 31.5 L 81.8 33.2 C 80.2 40.5, 78 47.5, 72.2 50.8 C 66.8 53.8, 60.5 52, 54 51 Z"/>
          <path class="geko-fill" d="M 77.5 33.2 L 71.5 27.5 A 2.1 2.1 0 1 1 74.6 24.4 L 79.8 30.8 Z"/>
          <path class="geko-fill" d="M 79 31.8 L 78.8 23.5 A 2.2 2.2 0 1 1 83.2 23.6 L 82 31.8 Z"/>
          <path class="geko-fill" d="M 80.5 32.6 L 85.8 26.2 A 2.2 2.2 0 1 1 89.2 29.1 L 83 34.8 Z"/>
          <path class="geko-fill" d="M 81.2 34.4 L 89 32.8 A 2.1 2.1 0 1 1 89.8 37.1 L 81.8 37.4 Z"/>
          <circle class="geko-fill" cx="79.5" cy="33.4" r="4.2"/>
        </g>

        <!-- Zampa posteriore sinistra (ginocchio piegato verso il basso + 4 ditina) -->
        <g class="geko-leg geko-leg-bl" style="transform-origin: 43px 83px;">
          <path class="geko-fill" d="M 44 79 C 35.5 79.5, 29 81, 25.5 85.5 C 22.8 89, 23 95.5, 24.2 102 L 30 101.2 C 29.2 95.5, 29.2 90.8, 31.2 88.8 C 33.8 86.2, 39 86, 45 86 Z"/>
          <path class="geko-fill" d="M 26 100.5 L 18.2 101.8 A 2.1 2.1 0 1 0 19.1 106 L 26.8 103.8 Z"/>
          <path class="geko-fill" d="M 26.2 102 L 21.5 109.2 A 2.2 2.2 0 1 0 25.2 111.5 L 29 103.8 Z"/>
          <path class="geko-fill" d="M 27.6 102.5 L 28.4 111 A 2.2 2.2 0 1 0 32.8 110.4 L 30.6 102 Z"/>
          <path class="geko-fill" d="M 29.2 101.6 L 34.8 107.6 A 2.1 2.1 0 1 0 37.9 104.6 L 31.4 99.6 Z"/>
          <circle class="geko-fill" cx="27.4" cy="101.6" r="4.3"/>
        </g>

        <!-- Zampa posteriore destra (ginocchio piegato verso destra-basso + 4 ditina) -->
        <g class="geko-leg geko-leg-br" style="transform-origin: 60px 80px;">
          <path class="geko-fill" d="M 59 77 C 66.5 74.5, 73 73, 77 76.5 C 80.5 79.5, 82.5 85.5, 84.5 91.5 L 79 93.4 C 77.2 88, 75.5 83.2, 73.2 81.8 C 70.5 80.2, 65.2 82.2, 60 84 Z"/>
          <path class="geko-fill" d="M 80.8 92.2 L 77.5 100.2 A 2.1 2.1 0 1 0 81.5 101.8 L 83.8 93.4 Z"/>
          <path class="geko-fill" d="M 82 92.6 L 84.8 101 A 2.2 2.2 0 1 0 88.9 99.5 L 85 91.6 Z"/>
          <path class="geko-fill" d="M 83.2 91.8 L 90.4 96.8 A 2.2 2.2 0 1 0 92.9 93.2 L 85.2 89.2 Z"/>
          <path class="geko-fill" d="M 83.4 90 L 91.6 89.6 A 2.1 2.1 0 1 0 91.2 85.4 L 83.2 87 Z"/>
          <circle class="geko-fill" cx="82.2" cy="91.8" r="4.3"/>
        </g>

        <!-- Grande coda affusolata a curva J verso destra e verso l'alto (firma della shape) -->
        <g class="geko-tail" style="transform-origin: 53px 86px;">
          <path class="geko-fill" d="M 43 85 C 47.5 113, 62 138.5, 87.5 140.5 C 110.5 142.3, 121.5 121.5, 114.5 96.5 C 110.5 82.5, 105.5 72.5, 103.5 60.5 C 103.2 58.6, 100.8 58.8, 100.4 60.8 C 98.4 72.5, 101.2 84.5, 103.8 97.5 C 107.2 114.8, 99.5 127.6, 86.2 126.6 C 71.5 125.4, 62.5 106.5, 61 83.5 Z"/>
        </g>

        <!-- Corpo sinuoso continuo collo -> dorso -> fianchi -->
        <g class="geko-torso-group">
          <path class="geko-fill" d="M 42 38 C 40 46, 38.2 56, 39.2 68.5 C 40 77.5, 42.2 84.5, 44.5 89 L 60.8 87 C 62.2 80.5, 62.5 71.5, 60.2 60.5 C 58.2 51, 55.2 43.5, 53 37.5 Z"/>
        </g>

        <!-- Testa a goccia con muso affusolato e occhi laterali espressivi -->
        <g class="geko-head" style="transform-origin: 47.5px 38px;">
          <path class="geko-fill" d="M 45.2 7.5 C 46.8 6.2, 48.8 6.4, 50.2 7.8 C 56.5 13.8, 62.2 21.8, 61.5 29.8 C 60.8 36.8, 54.8 41.2, 47.5 41.2 C 40.2 41.2, 34.4 36.6, 33.8 29.6 C 33.1 21.6, 38.8 13.6, 45.2 7.5 Z"/>
          <!-- Sporgenza laterale morbida degli occhi -->
          <circle class="geko-fill" cx="35.8" cy="22.8" r="4.6"/>
          <circle class="geko-fill" cx="59.2" cy="22.8" r="4.6"/>
          <circle class="geko-eye-white" cx="36.2" cy="22.4" r="2.7"/>
          <circle class="geko-eye-white" cx="58.8" cy="22.4" r="2.7"/>
          <circle class="geko-eye-pupil" cx="36.5" cy="21.9" r="1.45"/>
          <circle class="geko-eye-pupil" cx="58.5" cy="21.9" r="1.45"/>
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
  let hudBarEl = null;

  let mode = "hidden"; // "hidden" | "emerging" | "basking" | "retreating" | "roaming"
  let currentRoute = "archivio";
  let rafId = 0;
  let lastTs = 0;
  let animT = 0;
  let walkPhase = 0;
  let thoughtTimer = 0;
  let thoughtHideTimer = 0;
  let followEntryTimer = 0;
  let lastThoughtIdx = -1;

  // Elementi scompigliati durante la modalità Caos (per rimetterli tutti a posto)
  const messedElements = new Map(); // el -> { origTransform, dx, dy, rot }
  let lastBumpTime = 0;

  // Coordinate locali dentro heroStageEl
  let heroX = 0;
  let heroY = 0;
  let heroAngle = 90;

  // Fisica NPC Roaming & Caos (viewport coordinates)
  const roam = {
    x: 200,
    y: 200,
    angle: 35,
    speed: 0,
    targetX: 400,
    targetY: 300,
    targetEl: null,
    state: "wander", // "wander" | "pause" | "chase" | "pounce" | "entering"
    stateTimer: 0,
    pounceTimer: 0,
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
    p.fl.style.transform = `rotate(${(s * 17).toFixed(1)}deg)`;
    p.br.style.transform = `rotate(${(s * 15).toFixed(1)}deg)`;
    p.fr.style.transform = `rotate(${(-s * 17).toFixed(1)}deg)`;
    p.bl.style.transform = `rotate(${(-s * 15).toFixed(1)}deg)`;
    p.tail.style.transform = `rotate(${(-c * 11).toFixed(1)}deg)`;
    p.head.style.transform = `rotate(${(c * 6).toFixed(1)}deg)`;
  }

  function applyIdleTail(t) {
    const p = getParts();
    if (!p.tail) return;
    const sway = Math.sin(t * 1.25) * 3.2 + Math.sin(t * 0.45) * 2.0;
    const headLook = Math.sin(t * 0.65) * 3.0;
    p.fl.style.transform = "";
    p.fr.style.transform = "";
    p.bl.style.transform = "";
    p.br.style.transform = "";
    p.tail.style.transform = `rotate(${sway.toFixed(1)}deg)`;
    p.head.style.transform = `rotate(${headLook.toFixed(1)}deg)`;
  }

  /* ================= FUMETTI (ATTIVI SOLO IN EASTER EGG / ROAMING) ================= */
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

  function showRandomThought(durationMs = 3000) {
    // Regola ferrea: i fumetti NON compaiono MAI quando il Geko è fermo in idle sul logo!
    if (mode !== "roaming") return;
    if (!cfg.thoughtsEnabled || !cfg.thoughts.length || !actorEl) return;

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

  function scheduleNextThought(minMs = 3800, maxMs = 7400) {
    clearTimeout(thoughtTimer);
    if (mode !== "roaming" || !cfg.thoughtsEnabled || !cfg.thoughts.length) return;
    const delay = minMs + Math.random() * (maxMs - minMs);
    thoughtTimer = setTimeout(() => {
      if (mode === "roaming") {
        showRandomThought(3100);
        scheduleNextThought(4200, 8200);
      }
    }, delay);
  }

  /* ================= MOTORE CAOS: SPOSTA SCRITTE, SALTA SOPRA, RIMETTI A POSTO ================= */
  const CHAOS_SELECTOR = [
    "#app .band-title",
    "#app .compact-title",
    "#app .band-subtitle",
    "#app .featured-title",
    "#app .featured-abstract",
    "#app .featured-pill",
    "#app .intro-text",
    "#app .archive-eyebrow",
    "#app .ticket",
    "#app .marquee-pill",
    "#app .tag-box",
    "#app .filter-select",
    "#app .detail-abstract",
    "#app .section-heading",
    "#app .dash-row",
    "#app .dl-card",
    "#app .gallery-item",
    "#app .wip-title",
    "#app .wip-text",
    "#app .btn-black",
    "#main-nav a"
  ].join(", ");

  function spawnImpactRing(x, y) {
    const ring = document.createElement("div");
    ring.className = "geko-impact-ring";
    ring.style.left = `${x.toFixed(1)}px`;
    ring.style.top = `${y.toFixed(1)}px`;
    document.body.appendChild(ring);
    setTimeout(() => ring.remove(), 460);
  }

  function getVisibleChaosTargets() {
    const els = Array.from(document.querySelectorAll(CHAOS_SELECTOR));
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    return els.filter(el => {
      if (el.closest(".geko-roam-layer") || el.closest(".geko-hud-bar")) return false;
      const r = el.getBoundingClientRect();
      return (
        r.width > 24 &&
        r.height > 12 &&
        r.bottom > 70 &&
        r.top < vh - 40 &&
        r.right > 20 &&
        r.left < vw - 20
      );
    });
  }

  function disturbElement(el, pushAngleRad, intensity = 1) {
    if (!el || !document.body.contains(el)) return;
    let rec = messedElements.get(el);
    if (!rec) {
      rec = {
        origTransform: el.style.transform || "",
        dx: 0,
        dy: 0,
        rot: 0
      };
      messedElements.set(el, rec);
      el.classList.remove("geko-restoring");
      el.classList.add("geko-messed");
    }

    const push = (14 + Math.random() * 26) * intensity;
    const kickX = Math.cos(pushAngleRad) * push + (Math.random() - 0.5) * 14 * intensity;
    const kickY = Math.sin(pushAngleRad) * push + (Math.random() - 0.5) * 14 * intensity;
    const kickRot = (Math.random() - 0.5) * 18 * intensity;

    rec.dx = Math.max(-90, Math.min(90, rec.dx + kickX));
    rec.dy = Math.max(-55, Math.min(55, rec.dy + kickY));
    rec.rot = Math.max(-24, Math.min(24, rec.rot + kickRot));

    const base = rec.origTransform ? `${rec.origTransform} ` : "";
    el.style.transform = `${base}translate3d(${rec.dx.toFixed(1)}px, ${rec.dy.toFixed(1)}px, 0) rotate(${rec.rot.toFixed(1)}deg)`;
  }

  /* Mentre il geco corre, sposta leggermente le scritte/pill su cui passa sopra */
  function bumpElementsUnderGeko() {
    const now = performance.now();
    if (now - lastBumpTime < 190) return;

    const hit = document.elementsFromPoint(roam.x, roam.y);
    for (const node of hit) {
      if (!node || node.closest(".geko-roam-layer") || node.closest(".geko-hud-bar")) continue;
      const target = node.matches && node.matches(CHAOS_SELECTOR)
        ? node
        : (node.closest ? node.closest(CHAOS_SELECTOR) : null);
      if (target) {
        lastBumpTime = now;
        const rad = (roam.angle - 90) * (Math.PI / 180);
        disturbElement(target, rad + (Math.random() - 0.5) * 0.9, 0.85);
        break;
      }
    }
  }

  /* Rimette tutto a posto con animazione elastica pulita (come un mini-refresh) */
  function restoreAllMessedElements() {
    messedElements.forEach((rec, el) => {
      if (!document.body.contains(el)) return;
      el.classList.remove("geko-messed");
      el.classList.add("geko-restoring");
      el.style.transform = rec.origTransform;
      setTimeout(() => {
        el.classList.remove("geko-restoring");
        if (!rec.origTransform) el.style.removeProperty("transform");
      }, 720);
    });
    messedElements.clear();
  }

  /* ================= ANCORE HERO (LETTERA "C" DI GIP-ARC) ================= */
  function getHeroAnchors() {
    if (!heroSlotEl || !heroStageEl) return null;
    const svg = heroSlotEl.querySelector(".giparc-logo");
    if (!svg) return null;
    const stageR = heroStageEl.getBoundingClientRect();
    const svgR = svg.getBoundingClientRect();
    if (svgR.width < 40) return null;

    const isMobile = window.innerWidth <= 780;
    const hideX = (svgR.left - stageR.left) + svgR.width * 0.88;
    const hideY = (svgR.top - stageR.top) + svgR.height * 0.56;

    const baskOffset = isMobile ? 28 : 52;
    const rawBaskX = (svgR.left - stageR.left) + svgR.width + baskOffset;
    const maxBaskX = (window.innerWidth - stageR.left) - (isMobile ? 32 : 52);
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

  /* ================= EMERGE / RETREAT (SOLO IDLE SILENZIOSO) ================= */
  function startEmerge() {
    if (!actorEl || mode === "roaming") return;
    const a = getHeroAnchors();
    if (!a) return;

    hideThought();
    clearTimeout(thoughtTimer);

    if (reducedMotion) {
      mode = "basking";
      heroX = a.baskX;
      heroY = a.baskY;
      heroAngle = 22;
      actorEl.classList.remove("is-tucked", "is-roaming");
      actorEl.classList.add("is-basking");
      if (heroStageEl) heroStageEl.classList.add("is-exposed");
      renderActorTransform(heroX, heroY, heroAngle, 1, 1);
      return;
    }

    mode = "emerging";
    animT = 0;
    actorEl.classList.remove("is-basking", "is-tucked", "is-roaming");
    if (heroStageEl) heroStageEl.classList.remove("is-exposed");
    ensureLoop();
  }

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

  /* ================= HUD "RIMETTI TUTTO A POSTO" ================= */
  function removeHudBar() {
    if (hudBarEl) {
      hudBarEl.remove();
      hudBarEl = null;
    }
  }

  function showHudBar() {
    removeHudBar();
    hudBarEl = document.createElement("div");
    hudBarEl.className = "geko-hud-bar notranslate";
    hudBarEl.innerHTML = `
      <button type="button" class="geko-recall-pill" id="geko-restore-btn">
        <span class="geko-hud-dot" aria-hidden="true"></span>
        <span>Rimetti tutto a posto</span>
      </button>
    `;
    hudBarEl.querySelector("#geko-restore-btn").addEventListener("click", () => {
      stopRoaming(true);
    });
    document.body.appendChild(hudBarEl);
  }

  /* ================= SCELTA PROSSIMO BERSAGLIO CAOS ================= */
  function pickNextChaosAction() {
    const now = performance.now();
    const hasRecentMouse = roam.mouseActive && (now - roam.mouseLastMove) < 5500;
    const targets = getVisibleChaosTargets();
    const roll = Math.random();

    // 1. Si lancia sopra una scritta/card visibile per fare un po' di casino (55%)
    if (targets.length && roll < 0.58) {
      const chosen = targets[Math.floor(Math.random() * targets.length)];
      const r = chosen.getBoundingClientRect();
      roam.targetEl = chosen;
      roam.targetX = Math.max(40, Math.min(window.innerWidth - 40, r.left + r.width * (0.25 + Math.random() * 0.5)));
      roam.targetY = Math.max(82, Math.min(window.innerHeight - 40, r.top + r.height * 0.5));
      roam.state = "pounce";
      roam.stateTimer = 3.2;
      return;
    }

    // 2. Punta il cursore e ci corre verso (25%)
    if (hasRecentMouse && roll < 0.83) {
      roam.targetEl = null;
      roam.state = "chase";
      roam.stateTimer = 2.4 + Math.random() * 1.8;
      return;
    }

    // 3. Esplorazione libera lungo la parete della pagina
    const pad = 54;
    roam.targetEl = null;
    roam.targetX = pad + Math.random() * Math.max(80, window.innerWidth - pad * 2);
    roam.targetY = Math.max(84, pad + Math.random() * Math.max(80, window.innerHeight - pad * 2));
    roam.state = "wander";
    roam.stateTimer = 2.6 + Math.random() * 2.2;
  }

  /* ================= ATTIVAZIONE / SPEGNIMENTO EASTER EGG ================= */
  function ensureRoamLayer() {
    if (!roamLayerEl || !document.body.contains(roamLayerEl)) {
      roamLayerEl = document.createElement("div");
      roamLayerEl.className = "geko-roam-layer";
      document.body.appendChild(roamLayerEl);
    }
    return roamLayerEl;
  }

  function startRoaming() {
    if (!actorEl || mode === "roaming") return;
    const r = actorEl.getBoundingClientRect();
    const startX = r.left + r.width / 2;
    const startY = r.top + r.height / 2;

    ensureRoamLayer().appendChild(actorEl);
    actorEl.classList.remove("is-basking", "is-tucked", "is-pouncing");
    actorEl.classList.add("is-roaming");

    mode = "roaming";
    roam.x = startX;
    roam.y = startY;
    roam.angle = heroAngle || 22;
    roam.speed = 135;
    pickNextChaosAction();

    showHudBar();
    showRandomThought(2600);
    scheduleNextThought(4000, 7600);
    ensureLoop();
  }

  function stopRoaming(restoreLayout = true) {
    if (mode !== "roaming") return;
    mode = "hidden";
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    clearTimeout(followEntryTimer);
    clearTimeout(thoughtTimer);
    hideThought();
    removeHudBar();

    if (restoreLayout) {
      restoreAllMessedElements();
    } else {
      messedElements.clear();
    }

    if (actorEl) {
      actorEl.classList.remove("is-roaming", "is-pouncing");
    }

    if (roamLayerEl) {
      roamLayerEl.remove();
      roamLayerEl = null;
    }

    // Se siamo in Archivio col logo hero visibile, torna pulito accanto alla C (silenzioso)
    const liveSlot = document.getElementById("hero-logo-slot");
    if (currentRoute === "archivio" && liveSlot) {
      mountHeroInternal(liveSlot, window.scrollY <= 64);
    } else {
      if (actorEl) actorEl.remove();
      actorEl = null;
    }
  }

  /* ================= INSEGUIMENTO CROSS-SEZIONE (NPC CHE TI RAGGIUNGE) ================= */
  function enterFromEdge(side) {
    if (mode !== "roaming" || !actorEl) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const entryY = Math.max(110, Math.min(vh - 110, roam.y || vh * 0.34));

    if (side === "left") {
      roam.x = -38;
      roam.y = entryY;
      roam.angle = 90;
      roam.targetX = Math.min(vw * 0.32, 260);
      roam.targetY = entryY + (Math.random() - 0.5) * 90;
    } else if (side === "right") {
      roam.x = vw + 38;
      roam.y = entryY;
      roam.angle = -90;
      roam.targetX = Math.max(vw * 0.68, vw - 260);
      roam.targetY = entryY + (Math.random() - 0.5) * 90;
    } else {
      // Ingresso dal basso (es. entrando dentro un progetto)
      roam.x = Math.max(90, Math.min(vw - 90, roam.x || vw * 0.5));
      roam.y = vh + 42;
      roam.angle = 0;
      roam.targetX = roam.x + (Math.random() - 0.5) * 120;
      roam.targetY = Math.max(160, vh * 0.58);
    }

    roam.targetEl = null;
    roam.speed = 230;
    roam.state = "entering";
    roam.stateTimer = 1.4;
    renderActorTransform(roam.x, roam.y, roam.angle, 1, 1);
    ensureLoop();
  }

  function normalizeAngleDelta(deg) {
    return ((deg + 180) % 360 + 360) % 360 - 180;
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
      const dur = 1.15;
      animT = Math.min(1, animT + dt / dur);
      const p = easeOutCubic(animT);

      heroX = a.hideX + (a.baskX - a.hideX) * p;
      heroY = a.hideY + Math.sin(p * Math.PI) * -9;
      const turnP = Math.max(0, (animT - 0.55) / 0.45);
      // Si ferma con l'inclinazione naturale della foto di riferimento (~22°)
      heroAngle = 90 + (22 - 90) * easeInOutCubic(turnP);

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
        // NESSUN fumetto automatico in idle! Resta un vero Easter Egg silenzioso.
      }
    } else if (mode === "basking") {
      animT += dt;
      const a = getHeroAnchors();
      if (a) {
        heroX = a.baskX;
        heroY = a.baskY;
        renderActorTransform(heroX, heroY, 22, 1, 1);
      }
      applyIdleTail(animT);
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

      if (animT < 0.34) {
        const tp = easeInOutCubic(animT / 0.34);
        heroAngle = 22 + (-94 - 22) * tp;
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
      const hasRecentMouse = roam.mouseActive && (now - roam.mouseLastMove) < 5500;

      if (roam.pounceTimer > 0) {
        roam.pounceTimer -= dt;
        if (roam.pounceTimer <= 0 && actorEl) {
          actorEl.classList.remove("is-pouncing");
        }
      }

      if (roam.state === "pause") {
        roam.speed = Math.max(0, roam.speed - dt * 320);
        animT += dt;
        applyIdleTail(animT);
        if (roam.stateTimer <= 0) {
          pickNextChaosAction();
        }
      } else {
        const tx = roam.state === "chase" && hasRecentMouse ? roam.mouseX : roam.targetX;
        const ty = roam.state === "chase" && hasRecentMouse ? roam.mouseY : roam.targetY;
        const dx = tx - roam.x;
        const dy = ty - roam.y;
        const dist = Math.hypot(dx, dy);

        const stopRadius = roam.state === "chase" ? 52 : (roam.state === "pounce" ? 28 : 30);

        // Quando si avvicina al bersaglio in modalità pounce, spicca un piccolo balzo!
        if (roam.state === "pounce" && dist < 92 && dist > 26 && roam.pounceTimer <= 0) {
          actorEl.classList.add("is-pouncing");
          roam.pounceTimer = 0.28;
        }

        if (dist < stopRadius || roam.stateTimer <= 0) {
          if (roam.state === "pounce" && roam.targetEl && document.body.contains(roam.targetEl)) {
            // Atterra sulla scritta/card e fa un piccolo disastro elastico!
            const rad = (roam.angle - 90) * (Math.PI / 180);
            disturbElement(roam.targetEl, rad, 1.35);
            spawnImpactRing(roam.x, roam.y);
            if (Math.random() < 0.72) showRandomThought(2700);
          } else if (roam.state === "entering") {
            showRandomThought(2400);
            pickNextChaosAction();
            renderActorTransform(roam.x, roam.y, roam.angle, 1, 1);
            positionThoughtNearActor();
            rafId = requestAnimationFrame(tick);
            return;
          } else if (Math.random() < 0.5) {
            showRandomThought(2800);
          }

          roam.targetEl = null;
          roam.state = "pause";
          roam.stateTimer = 0.85 + Math.random() * 1.4;
          animT = 0;
        } else {
          const desiredAngle = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
          const diff = normalizeAngleDelta(desiredAngle - roam.angle);
          const turnRate = roam.state === "chase" || roam.state === "pounce" ? 340 : 220;
          roam.angle += Math.max(-turnRate * dt, Math.min(turnRate * dt, diff));

          const targetSpeed = roam.state === "entering"
            ? 290
            : (roam.state === "pounce" ? 255 : (roam.state === "chase" ? 235 : 155));
          roam.speed += (targetSpeed - roam.speed) * Math.min(1, dt * 7);

          const rad = (roam.angle - 90) * (Math.PI / 180);
          const nextX = roam.x + Math.cos(rad) * roam.speed * dt;
          const nextY = roam.y + Math.sin(rad) * roam.speed * dt;

          if (roam.state === "entering") {
            roam.x = nextX;
            roam.y = Math.max(76, Math.min(window.innerHeight - 36, nextY));
          } else {
            roam.x = Math.max(36, Math.min(window.innerWidth - 36, nextX));
            roam.y = Math.max(76, Math.min(window.innerHeight - 36, nextY));
            bumpElementsUnderGeko();
          }

          walkPhase += dt * (roam.speed * 0.14);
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

  /* ================= TRACKING CURSORE & ESC ================= */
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
        stopRoaming(true);
      }
    });
  }

  /* ================= CREAZIONE ATTORE & MONTAGGIO HERO ================= */
  function createActorEl() {
    const el = document.createElement("div");
    el.className = "geko-actor is-tucked";
    el.innerHTML = `<div class="geko-actor-inner">${buildGekoSVG()}</div>`;

    // Doppio clic → triggera Easter Egg caos (o se già attivo, rimette tutto a posto)
    el.addEventListener("dblclick", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (mode === "roaming") stopRoaming(true);
      else startRoaming();
    });

    // Singolo clic → fa qualcosa SOLO se l'Easter Egg è già attivo (mai in idle!)
    el.addEventListener("click", (e) => {
      if (mode !== "roaming") return;
      e.stopPropagation();
      showRandomThought(2800);
      pickNextChaosAction();
    });

    return el;
  }

  function mountHeroInternal(slotEl, shouldEmergeNow) {
    if (heroStageEl) {
      heroStageEl.remove();
      heroStageEl = null;
    }
    heroSlotEl = slotEl;
    heroStageEl = document.createElement("div");
    heroStageEl.className = "geko-hero-stage";
    heroStageEl.setAttribute("aria-label", "Geko GIP-ARC");

    if (!actorEl) actorEl = createActorEl();
    actorEl.className = "geko-actor is-tucked";
    heroStageEl.appendChild(actorEl);
    heroSlotEl.appendChild(heroStageEl);

    if (shouldEmergeNow) {
      setTimeout(() => {
        if (heroSlotEl && document.body.contains(heroSlotEl) && window.scrollY <= 64 && mode !== "roaming") {
          startEmerge();
        }
      }, 340);
    } else {
      mode = "hidden";
      renderActorTransform(0, 0, -92, 0.72, 0);
    }
  }

  /* ================= API PUBBLICA & HANDOFF CROSS-SEZIONE ================= */
  function destroy() {
    clearTimeout(followEntryTimer);
    clearTimeout(thoughtTimer);
    clearTimeout(thoughtHideTimer);
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    hideThought();
    removeHudBar();
    messedElements.clear();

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
    onRouteChange("archivio", slotEl, siteCfg);
  }

  /* Chiamata da site.js a ogni cambio vista/sezione:
     - Se NON in Easter Egg: monta Geko silenzioso solo su Archivio, altrimenti pulisce.
     - Se IN Easter Egg (roaming): il Geko resta vivo e TI SEGUE nella nuova sezione
       entrando dal lato sinistro o destro in base alla direzione nella navbar! */
  function onRouteChange(nextRoute, slotEl, siteCfg) {
    cfg = getConfig(siteCfg);
    const prevRoute = currentRoute;
    currentRoute = nextRoute || "archivio";

    if (!cfg.enabled) {
      destroy();
      return;
    }

    bindGlobalListeners();

    if (mode === "roaming" && actorEl) {
      // Il vecchio DOM è stato sostituito: azzera la mappa di elementi scompigliati della vista precedente
      messedElements.clear();
      heroSlotEl = slotEl || null;

      if (prevRoute !== currentRoute) {
        hideThought();
        clearTimeout(followEntryTimer);

        // Determina direzione spaziale: es. archivio(0) -> progetti(1) = sposti a destra -> geco arriva da SINISTRA!
        const prevIdx = Object.prototype.hasOwnProperty.call(ROUTE_ORDER, prevRoute) ? ROUTE_ORDER[prevRoute] : null;
        const nextIdx = Object.prototype.hasOwnProperty.call(ROUTE_ORDER, currentRoute) ? ROUTE_ORDER[currentRoute] : null;
        let entrySide = "left";
        if (currentRoute === "detail") {
          entrySide = "bottom";
        } else if (prevIdx !== null && nextIdx !== null) {
          entrySide = nextIdx >= prevIdx ? "left" : "right";
        } else {
          entrySide = roam.x < window.innerWidth / 2 ? "right" : "left";
        }

        // Nasconde brevemente il geco fuori schermo (come se fosse rimasto nella pagina prima), poi ti raggiunge!
        renderActorTransform(-200, -200, roam.angle, 1, 0);
        followEntryTimer = setTimeout(() => {
          if (mode === "roaming") {
            enterFromEdge(entrySide);
          }
        }, 380);
      }
      return;
    }

    // Modalità normale (Easter Egg NON attivo): compare SOLO in Archivio sotto la C
    if (currentRoute === "archivio" && slotEl) {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      mountHeroInternal(slotEl, window.scrollY <= 64);
    } else {
      destroy();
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
    onRouteChange,
    onScrollDock,
    startRoaming,
    stopRoaming,
    restoreAllMessedElements,
    destroy
  };
})(window);
