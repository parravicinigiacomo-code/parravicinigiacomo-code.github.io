/* ==========================================================================
   GIP-ARC - MOTORE PROCEDURALE GEKO NPC v2.1
   Spina dorsale a 24 vertebre + cinematica inversa (IK) + trotto diagonale
   con piedi ancorati al suolo (stance/swing), vincolo anatomico anti-trascinamento,
   fase coda integrata (zero flicker), 3 polpastrelli tondi per zampa, lingua
   Rosso Kanal, 4 mood emotivi + Auto (con riordino autonomo), click-blocking
   selettivo sul corpo e sincronia hover/tap con il logo GIP-ARC.
   File: js/geko.js
   ========================================================================== */

(function (global) {
  "use strict";

  const NS = "http://www.w3.org/2000/svg";
  const TAU = Math.PI * 2;

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const f = (v) => Math.round(v * 100) / 100;
  const angDiff = (a, b) => {
    let d = (b - a) % TAU;
    if (d > Math.PI) d -= TAU;
    if (d < -Math.PI) d += TAU;
    return d;
  };
  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const outCubic = (t) => 1 - Math.pow(1 - t, 3);

  function mk(tag, attrs, parent) {
    const doc = (parent && parent.ownerDocument) || document;
    const el = doc.createElementNS(NS, tag);
    for (const k in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, k)) {
        el.setAttribute(k, attrs[k]);
      }
    }
    if (parent) parent.appendChild(el);
    return el;
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ================= ORDINE SEZIONI NAVBAR (DINAMICO + FALLBACK) ================= */
  const FALLBACK_ROUTE_ORDER = {
    archivio: 0,
    progetti: 1,
    viaggi: 2,
    making: 3,
    coding: 4,
    wip: 5,
    portfolio: 6,
    cv: 7
  };

  function getRouteIndex(routeKey) {
    if (!routeKey) return null;
    if (typeof document !== "undefined") {
      const links = Array.from(document.querySelectorAll("#main-nav [data-nav], .topbar-right [data-nav]"));
      const idx = links.findIndex(a => a.dataset.nav === routeKey);
      if (idx >= 0) return idx;
    }
    return Object.prototype.hasOwnProperty.call(FALLBACK_ROUTE_ORDER, routeKey)
      ? FALLBACK_ROUTE_ORDER[routeKey]
      : null;
  }

  /* ================= 6 MODALITÀ DI ANIMAZIONE SVG (ANCHE PER SVG PERSONALIZZATI) ================= */
  const SVG_ANIM_MODES = [
    { id: "native", label: "Nativa del vettore" },
    { id: "float",  label: "Galleggia morbido" },
    { id: "pulse",  label: "Battito / Pulsa" },
    { id: "spin",   label: "Rotazione continua" },
    { id: "swing",  label: "Oscilla / Pendolo" },
    { id: "bounce", label: "Rimbalzo vivace" },
    { id: "wiggle", label: "Scatto / Vibrazione" }
  ];

  const VALID_SVG_ANIMS = SVG_ANIM_MODES.map(a => a.id);

  /* ================= CATALOGO 14 SVG ANIMATI PREDEFINITI (ZERO EMOJI) ================= */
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
      id: "compass",
      label: "Compasso tecnico",
      svg: `<svg class="geko-vec-svg geko-vec-compass" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <g class="compass-legs">
          <line x1="16" y1="4" x2="16" y2="7"/>
          <circle cx="16" cy="8.5" r="2.5" fill="#e6e72a"/>
          <line x1="14.5" y1="10.5" x2="8.5" y2="27"/>
          <line x1="17.5" y1="10.5" x2="23.5" y2="27"/>
          <path d="M10.5 19.5a9 9 0 0 0 11 0"/>
        </g>
      </svg>`
    },
    {
      id: "pencil",
      label: "Matita schizzo",
      svg: `<svg class="geko-vec-svg geko-vec-pencil" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <g class="pencil-body">
          <polygon points="21,5 27,11 12,26 5,27 6,20" fill="#ff8e3c"/>
          <line x1="18" y1="8" x2="24" y2="14"/>
          <polygon points="6,20 12,26 5,27" fill="#ffffff"/>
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
      id: "cube",
      label: "Assonometria 3D CAD",
      svg: `<svg class="geko-vec-svg geko-vec-cube" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round">
        <g class="cube-wire">
          <polygon points="16,4 26,9.5 26,21.5 16,27 6,21.5 6,9.5" fill="#81d4e6" fill-opacity="0.45"/>
          <polyline points="6,9.5 16,15 26,9.5"/>
          <line x1="16" y1="15" x2="16" y2="27"/>
        </g>
      </svg>`
    },
    {
      id: "blueprint",
      label: "Pianta architettonica",
      svg: `<svg class="geko-vec-svg geko-vec-blueprint" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round">
        <rect x="4" y="5" width="24" height="22" rx="2" fill="#81d4e6" fill-opacity="0.35"/>
        <line x1="4" y1="15" x2="18" y2="15"/>
        <line x1="18" y1="5" x2="18" y2="21"/>
        <path d="M18 21a5 5 0 0 0 5-5h-5"/>
        <line class="bp-scan" x1="6" y1="11" x2="26" y2="11" stroke="#c7413d" stroke-width="2"/>
      </svg>`
    },
    {
      id: "gear",
      label: "Ingranaggio Making",
      svg: `<svg class="geko-vec-svg geko-vec-gear" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
        <g class="gear-body">
          <circle cx="16" cy="16" r="7.5" fill="#c8f59b"/>
          <circle cx="16" cy="16" r="3" fill="#ffffff"/>
          <line x1="16" y1="4" x2="16" y2="7.5"/><line x1="16" y1="24.5" x2="16" y2="28"/>
          <line x1="4" y1="16" x2="7.5" y2="16"/><line x1="24.5" y1="16" x2="28" y2="16"/>
          <line x1="7.5" y1="7.5" x2="10" y2="10"/><line x1="22" y1="22" x2="24.5" y2="24.5"/>
          <line x1="24.5" y1="7.5" x2="22" y2="10"/><line x1="10" y1="22" x2="7.5" y2="24.5"/>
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
      id: "spark",
      label: "Scintilla creativa",
      svg: `<svg class="geko-vec-svg geko-vec-spark" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round">
        <path class="spark-star" d="M16 3 L19 13 L29 16 L19 19 L16 29 L13 19 L3 16 L13 13 Z" fill="#e6e72a"/>
      </svg>`
    },
    {
      id: "heart",
      label: "Cuore Kanal",
      svg: `<svg class="geko-vec-svg geko-vec-heart" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
        <path class="heart-body" d="M16 26.5 C16 26.5 5 19.5 5 11.8 A5.6 5.6 0 0 1 16 9.5 A5.6 5.6 0 0 1 27 11.8 C27 19.5 16 26.5 16 26.5 Z" fill="#c7413d"/>
      </svg>`
    },
    {
      id: "question",
      label: "Punto di domanda",
      svg: `<svg class="geko-vec-svg geko-vec-question" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <g class="q-body">
          <circle cx="16" cy="16" r="12" fill="#b9b4dc"/>
          <path d="M12.6 12.2a3.5 3.5 0 1 1 5.2 3c-1.1.7-1.8 1.4-1.8 2.8"/>
          <circle cx="16" cy="22.5" r="0.9" fill="currentColor"/>
        </g>
      </svg>`
    },
    {
      id: "bolt",
      label: "Fulmine energia",
      svg: `<svg class="geko-vec-svg geko-vec-bolt" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
        <polygon class="bolt-body" points="18,3 7,18 15,18 13,29 25,14 17,14" fill="#e6e72a"/>
      </svg>`
    },
    {
      id: "eye",
      label: "Occhio curioso",
      svg: `<svg class="geko-vec-svg geko-vec-eye" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M3 16s5-8 13-8 13 8 13 8-5 8-13 8-13-8-13-8z" fill="#ffffff"/>
        <g class="eye-pupil">
          <circle cx="16" cy="16" r="4.2" fill="#0f0f0f"/>
          <circle cx="14.6" cy="14.6" r="1.2" fill="#ffffff" stroke="none"/>
        </g>
      </svg>`
    },
    {
      id: "cookie",
      label: "Biscotto GDPR",
      group: "cookie",
      svg: `<svg class="geko-vec-svg geko-vec-cookie" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <g class="cookie-body">
          <path d="M16 4 A12 12 0 1 0 28 16 A4.2 4.2 0 0 1 22.8 11.4 A4.2 4.2 0 0 1 18.6 6.2 A4.2 4.2 0 0 1 16 4 Z" fill="#f2d194"/>
          <circle cx="12" cy="13" r="1.4" fill="#0f0f0f" stroke="none"/>
          <circle cx="18.5" cy="17.5" r="1.5" fill="#0f0f0f" stroke="none"/>
          <circle cx="11.5" cy="20.5" r="1.3" fill="#0f0f0f" stroke="none"/>
          <circle cx="16.2" cy="23.5" r="1.15" fill="#0f0f0f" stroke="none"/>
          <circle cx="22.8" cy="21" r="1.2" fill="#0f0f0f" stroke="none"/>
        </g>
      </svg>`
    },
    {
      id: "hardhat",
      label: "Caschetto DPI",
      group: "cantiere",
      svg: `<svg class="geko-vec-svg geko-vec-hardhat" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <g class="hardhat-body">
          <path d="M6 21 C6 13, 10.5 8, 16 8 C21.5 8, 26 13, 26 21 Z" fill="#e6e72a"/>
          <path d="M14 8 L14 15 M18 8 L18 15" stroke-width="1.8"/>
          <path d="M3.5 21.5 L28.5 21.5 C28.5 23.5 27 24.5 25 24.5 L7 24.5 C5 24.5 3.5 23.5 3.5 21.5 Z" fill="#ffffff"/>
        </g>
      </svg>`
    },
    {
      id: "crane",
      label: "Gru da cantiere",
      group: "cantiere",
      svg: `<svg class="geko-vec-svg geko-vec-crane" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
        <path d="M7 28 L13 28 M10 28 L10 6 L27 10 M10 10 L4 10 M10 6 L19 10" />
        <path d="M8.2 22 L11.8 18 M8.2 16 L11.8 12" stroke-width="1.4"/>
        <g class="crane-hook">
          <line x1="24" y1="9.5" x2="24" y2="19"/>
          <path d="M24 19 C24 21.5 26.8 21.5 26.8 23.3 C26.8 25 24.5 25.6 23 24.8" />
          <rect x="21.5" y="16.5" width="5" height="2.6" rx="0.8" fill="#e6e72a"/>
        </g>
      </svg>`
    },
    {
      id: "bricks",
      label: "Mattoni cantiere",
      group: "cantiere",
      svg: `<svg class="geko-vec-svg geko-vec-bricks" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
        <rect x="4" y="20" width="12" height="6" rx="1" fill="#c7413d"/>
        <rect x="16" y="20" width="12" height="6" rx="1" fill="#e34612"/>
        <rect x="10" y="14" width="12" height="6" rx="1" fill="#c7413d"/>
        <g class="brick-top">
          <rect x="14" y="7" width="11" height="5.8" rx="1" fill="#f29f38"/>
        </g>
      </svg>`
    },
    {
      id: "ibeam",
      label: "Trave in acciaio",
      group: "cantiere",
      svg: `<svg class="geko-vec-svg geko-vec-ibeam" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <g class="ibeam-body">
          <path d="M7 6 H25 V10 H18.5 V22 H25 V26 H7 V22 H13.5 V10 H7 Z" fill="#81d4e6"/>
          <line x1="16" y1="11.5" x2="16" y2="20.5" stroke-width="1.3" stroke-dasharray="2 2"/>
        </g>
      </svg>`
    },
    {
      id: "harness",
      label: "Imbrago / Moschettone",
      group: "cantiere",
      svg: `<svg class="geko-vec-svg geko-vec-harness" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <g class="harness-body">
          <path d="M12 6 C8 6 7 10 8 15 L10 22 C11 26 14 27 17 27 C21 27 24 24 24 19 L23 11 C22.5 7.5 19.5 6 16 6 Z" fill="#f29f38" fill-opacity="0.24"/>
          <path d="M12 6 C8 6 7 10 8 15 L10 22 C11 26 14 27 17 27 C21 27 24 24 24 19 L23 11 C22.5 7.5 19.5 6 16 6 Z"/>
          <line x1="22.8" y1="12.5" x2="23.5" y2="18.5" stroke="#c7413d" stroke-width="2.6"/>
          <circle cx="16" cy="22.5" r="2.2" fill="#e6e72a"/>
        </g>
      </svg>`
    },
    {
      id: "wrench",
      label: "Attrezzo / Chiave",
      group: "cantiere",
      svg: `<svg class="geko-vec-svg geko-vec-wrench" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <g class="wrench-body">
          <path d="M23.5 6.5 A6 6 0 0 0 15.2 13.8 L7.5 21.5 A2.6 2.6 0 1 0 11.2 25.2 L18.9 17.5 A6 6 0 0 0 26.2 9.2 L22.7 12.7 L19.8 9.8 Z" fill="#ececec"/>
          <circle cx="9.4" cy="23.3" r="0.9" fill="#0f0f0f" stroke="none"/>
        </g>
      </svg>`
    }
  ];

  const DEFAULT_THOUGHTS = [
    { type: "text",   value: "Questa pagina aveva bisogno di movimento." },
    { type: "vector", value: "sun",       anim: "native" },
    { type: "text",   value: "Ops, era dritto questo titolo?" },
    { type: "vector", value: "compass",   anim: "native" },
    { type: "vector", value: "ruler",     anim: "native" },
    { type: "text",   value: "Scala 1:100 o 1:50?" },
    { type: "vector", value: "spark",     anim: "native" },
    { type: "vector", value: "bulb",      anim: "native" },
    { type: "text",   value: "Qui sopra si sta caldino!" },
    { type: "vector", value: "cube",      anim: "native" },
    { type: "vector", value: "blueprint", anim: "native" },
    { type: "vector", value: "coffee",    anim: "native" },
    { type: "text",   value: "Sto solo ispezionando le tavole..." }
  ];

  const DEFAULT_CANTIERE_THOUGHTS = [
    { type: "vector", value: "hardhat", anim: "native" },
    { type: "text",   value: "Stiamo lavorando per questa cosa" },
    { type: "vector", value: "crane",   anim: "native" },
    { type: "text",   value: "Qui c'è ancora cantiere aperto..." },
    { type: "vector", value: "bricks",  anim: "native" },
    { type: "text",   value: "Sto sistemando i pezzi, torna presto" },
    { type: "vector", value: "ibeam",   anim: "native" },
    { type: "vector", value: "harness", anim: "native" },
    { type: "text",   value: "Un bullone alla volta..." },
    { type: "vector", value: "wrench",  anim: "native" }
  ];

  const DEFAULT_LOADER_THOUGHTS = [
    { type: "text",   value: "Carico... quasi al {pct}%!" },
    { type: "vector", value: "gear",      anim: "native" },
    { type: "text",   value: "Sistemo le ultime foto ({pct}%)..." },
    { type: "vector", value: "blueprint", anim: "native" },
    { type: "text",   value: "Ah, sto pensando..." },
    { type: "vector", value: "spark",     anim: "native" },
    { type: "text",   value: "Un attimo, siamo al {pct}%..." }
  ];

  const DEFAULT_GLOBE_LOADER_THOUGHTS = [
    { type: "text",   value: "Sto girando il mondo... {pct}%" },
    { type: "vector", value: "compass", anim: "native" },
    { type: "text",   value: "Posiziono i pin ({pct}%)..." },
    { type: "vector", value: "eye",     anim: "native" },
    { type: "text",   value: "Preparo il mappamondo..." }
  ];

  const DEFAULT_COOKIE_CFG = {
    vectorId: "cookie",
    anim: "native"
  };

  const MOOD_DEFS = {
    auto:      { id: "auto",      label: "Auto",      dot: "#e6e72a", desc: "Emozioni dinamiche" },
    quieto:    { id: "quieto",    label: "Quieto",    dot: "#81d4e6", desc: "Calmo, non sposta nulla" },
    curioso:   { id: "curioso",   label: "Curioso",   dot: "#8fc74a", desc: "Segue il cursore e annusa" },
    giocoso:   { id: "giocoso",   label: "Giocoso",   dot: "#f29f38", desc: "Insegue e scatta" },
    scatenato: { id: "scatenato", label: "Scatenato", dot: "#c7413d", desc: "Scompiglia la pagina" }
  };

  const VALID_MOODS = ["auto", "quieto", "curioso", "giocoso", "scatenato"];

  const BUILTIN_LINES = {
    greetings: [
      "Ehi, mi hai svegliato!",
      "Finalmente! Sotto la C faceva ombra…",
      "Pronto a fare un giro!"
    ],
    reactions: [
      "Ahi, la coda no!",
      "Solletico!",
      "Mi hai preso!",
      "Ehi! Sto ispezionando!"
    ],
    tidyStart: [
      "Ok ok… rimetto a posto i giocattoli.",
      "Scusa il disordine, sistemo io!",
      "Raddrizzo tutto, promesso…"
    ],
    tidyStep: [
      "Ecco, questo andava qui.",
      "Dritto al millimetro.",
      "Come nuovo!"
    ],
    goodbyes: [
      "Ok ok, torno sotto la C!",
      "Rimetto tutto in ordine e vado a scaldarmi."
    ]
  };

  const DEFAULT_CONFIG = {
    enabled: true,
    thoughtsEnabled: true,
    defaultMood: "auto",
    customVectors: [],
    thoughts: DEFAULT_THOUGHTS
  };

  /* Sanitizza un SVG custom caricato o incollato in Admin */
  function sanitizeCustomSvg(rawSvg) {
    const str = String(rawSvg || "").trim();
    if (!str || !/<svg[\s>]/i.test(str)) return "";
    if (typeof DOMParser === "undefined") return "";
    try {
      const doc = new DOMParser().parseFromString(str, "image/svg+xml");
      if (doc.querySelector("parsererror")) return "";
      const svgEl = doc.documentElement;
      if (!svgEl || svgEl.tagName.toLowerCase() !== "svg") return "";

      svgEl.querySelectorAll("script, foreignObject, iframe, object, embed").forEach(n => n.remove());
      [svgEl, ...svgEl.querySelectorAll("*")].forEach(el => {
        Array.from(el.attributes).forEach(attr => {
          const name = attr.name.toLowerCase();
          const val = String(attr.value || "").trim().toLowerCase();
          if (name.startsWith("on") || val.startsWith("javascript:")) {
            el.removeAttribute(attr.name);
          }
        });
      });

      if (!svgEl.getAttribute("viewBox")) {
        const w = parseFloat(svgEl.getAttribute("width")) || 32;
        const h = parseFloat(svgEl.getAttribute("height")) || 32;
        svgEl.setAttribute("viewBox", `0 0 ${w} ${h}`);
      }
      svgEl.removeAttribute("width");
      svgEl.removeAttribute("height");
      svgEl.setAttribute("class", "geko-vec-svg");
      return new XMLSerializer().serializeToString(svgEl);
    } catch (_) {
      return "";
    }
  }

  function mapLegacyEmojiToVector(val) {
    const s = String(val || "");
    if (s.includes("📐") || s.includes("📏")) return "ruler";
    if (s.includes("💥") || s.includes("⚡")) return "bolt";
    if (s.includes("✨") || s.includes("⭐")) return "spark";
    if (s.includes("🦎")) return "compass";
    if (s.includes("❤") || s.includes("💚")) return "heart";
    if (s.includes("☕")) return "coffee";
    if (s.includes("💡")) return "bulb";
    return "spark";
  }

  function normalizeThoughtList(rawList, fallbackList) {
    if (!Array.isArray(rawList) || !rawList.length) {
      return fallbackList.map(t => ({ ...t }));
    }
    const clean = rawList.map(t => {
      if (typeof t === "string") {
        const txt = t.trim();
        return txt ? { type: "text", value: txt } : null;
      }
      if (!t || !String(t.value || "").trim()) return null;
      if (t.type === "emoji") {
        return {
          type: "vector",
          value: mapLegacyEmojiToVector(t.value),
          anim: "native"
        };
      }
      if (t.type === "vector") {
        return {
          type: "vector",
          value: String(t.value || "sun").trim(),
          anim: VALID_SVG_ANIMS.includes(t.anim) ? t.anim : "native"
        };
      }
      return {
        type: "text",
        value: String(t.value || "").trim()
      };
    }).filter(Boolean);
    return clean.length ? clean : fallbackList.map(t => ({ ...t }));
  }

  function getConfig(siteCfg) {
    const base = siteCfg || global.SITE_CONFIG || {};
    const raw = (base && typeof base.geko === "object" && base.geko) || {};

    const customVectors = Array.isArray(raw.customVectors)
      ? raw.customVectors
          .map(cv => {
            if (!cv || !cv.id) return null;
            const cleanSvg = sanitizeCustomSvg(cv.svg);
            if (!cleanSvg) return null;
            return {
              id: String(cv.id).trim(),
              label: String(cv.label || "SVG Personalizzato").trim(),
              svg: cleanSvg,
              anim: VALID_SVG_ANIMS.includes(cv.anim) && cv.anim !== "native" ? cv.anim : "float",
              custom: true
            };
          })
          .filter(Boolean)
      : [];

    const thoughts = normalizeThoughtList(raw.thoughts, DEFAULT_THOUGHTS);

    // Retrocompatibilita con vecchi array di sole stringhe (cantierePhrases / loaderPhrases / globeLoaderPhrases)
    const cantiereSource = Array.isArray(raw.cantiereThoughts) && raw.cantiereThoughts.length
      ? raw.cantiereThoughts
      : (Array.isArray(raw.cantierePhrases) && raw.cantierePhrases.length
        ? [
            ...raw.cantierePhrases.map(s => ({ type: "text", value: s })),
            ...DEFAULT_CANTIERE_THOUGHTS.filter(x => x.type === "vector")
          ]
        : DEFAULT_CANTIERE_THOUGHTS);

    const loaderSource = Array.isArray(raw.loaderThoughts) && raw.loaderThoughts.length
      ? raw.loaderThoughts
      : (Array.isArray(raw.loaderPhrases) && raw.loaderPhrases.length
        ? [
            ...raw.loaderPhrases.map(s => ({ type: "text", value: s })),
            ...DEFAULT_LOADER_THOUGHTS.filter(x => x.type === "vector")
          ]
        : DEFAULT_LOADER_THOUGHTS);

    const globeLoaderSource = Array.isArray(raw.globeLoaderThoughts) && raw.globeLoaderThoughts.length
      ? raw.globeLoaderThoughts
      : (Array.isArray(raw.globeLoaderPhrases) && raw.globeLoaderPhrases.length
        ? [
            ...raw.globeLoaderPhrases.map(s => ({ type: "text", value: s })),
            ...DEFAULT_GLOBE_LOADER_THOUGHTS.filter(x => x.type === "vector")
          ]
        : DEFAULT_GLOBE_LOADER_THOUGHTS);

    const rawCookie = (raw.cookie && typeof raw.cookie === "object") ? raw.cookie : {};
    const cookie = {
      vectorId: String(rawCookie.vectorId || DEFAULT_COOKIE_CFG.vectorId).trim() || "cookie",
      anim: VALID_SVG_ANIMS.includes(rawCookie.anim) ? rawCookie.anim : "native"
    };

    const defMood = VALID_MOODS.includes(raw.defaultMood) ? raw.defaultMood : "auto";
    const vectorOrder = Array.isArray(raw.vectorOrder)
      ? raw.vectorOrder.map(x => String(x || "").trim()).filter(Boolean)
      : [];
    const vectorOverrides = (raw.vectorOverrides && typeof raw.vectorOverrides === "object")
      ? Object.keys(raw.vectorOverrides).reduce((acc, k) => {
          const v = raw.vectorOverrides[k];
          if (!v || typeof v !== "object") return acc;
          acc[k] = {
            ...(v.label ? { label: String(v.label).trim() } : {}),
            ...(v.anim && VALID_SVG_ANIMS.includes(v.anim) ? { anim: v.anim } : {}),
            ...(v.disabled ? { disabled: true } : {}),
            ...(v.deleted ? { deleted: true } : {})
          };
          return acc;
        }, {})
      : {};

    return {
      enabled: raw.enabled !== false,
      thoughtsEnabled: raw.thoughtsEnabled !== false,
      defaultMood: defMood,
      customVectors,
      vectorOrder,
      vectorOverrides,
      thoughts,
      cantiereThoughts: normalizeThoughtList(cantiereSource, DEFAULT_CANTIERE_THOUGHTS),
      loaderThoughts: normalizeThoughtList(loaderSource, DEFAULT_LOADER_THOUGHTS),
      globeLoaderThoughts: normalizeThoughtList(globeLoaderSource, DEFAULT_GLOBE_LOADER_THOUGHTS),
      cookie
    };
  }

  function getAllVectors(siteCfg, includeDisabled = false) {
    const c = siteCfg && (Array.isArray(siteCfg.customVectors) || siteCfg.vectorOverrides || siteCfg.vectorOrder)
      ? siteCfg
      : getConfig(siteCfg);
    const overrides = (c && c.vectorOverrides) || {};
    const order = Array.isArray(c && c.vectorOrder) ? c.vectorOrder : [];
    const base = [
      ...VECTOR_CATALOG.map(v => ({
        ...v,
        builtIn: true,
        anim: "native"
      })),
      ...(c.customVectors || []).map(cv => ({ ...cv, builtIn: false }))
    ];
    const mapped = base.map(v => {
      const ov = overrides[v.id] || {};
      return {
        ...v,
        label: ov.label || v.label,
        anim: ov.anim || v.anim || (v.custom ? "float" : "native"),
        disabled: Boolean(ov.disabled),
        deleted: Boolean(ov.deleted)
      };
    }).filter(v => !v.deleted && (includeDisabled || !v.disabled));

    if (order.length) {
      const rank = new Map(order.map((id, i) => [id, i]));
      mapped.sort((a, b) => {
        const ra = rank.has(a.id) ? rank.get(a.id) : 9999;
        const rb = rank.has(b.id) ? rank.get(b.id) : 9999;
        if (ra !== rb) return ra - rb;
        return 0;
      });
    }
    return mapped;
  }

  function renderVectorHTML(vecId, overrideAnim, siteCfg) {
    const all = getAllVectors(siteCfg || cfg, true);
    const found = all.find(v => v.id === vecId) || all[0] || VECTOR_CATALOG[0];
    let anim = VALID_SVG_ANIMS.includes(overrideAnim) ? overrideAnim : "";
    if (!anim || anim === "native") {
      anim = found.anim || (found.custom ? "float" : "native");
    }
    const cls = anim && anim !== "native" ? `geko-vec-wrap geko-anim-${anim}` : "geko-vec-wrap";
    return `<span class="${cls}">${found.svg}</span>`;
  }

  function renderThoughtContentHTML(thought, translatedText, siteCfg) {
    if (!thought) return "";
    if (thought.type === "vector") {
      return `<div class="geko-thought-cloud is-vector">${renderVectorHTML(thought.value, thought.anim, siteCfg)}</div>`;
    }
    const textToShow = typeof translatedText === "string" && translatedText.trim()
      ? translatedText
      : thought.value;
    return `<div class="geko-thought-cloud">${esc(textToShow)}</div>`;
  }

  /* ==========================================================================
     ANATOMIA & MOTORE PROCEDURALE v2.1 (LOCOMOZIONE REALE & CODA SMOOTH)
     ========================================================================== */
  const N = 24;
  const SEG = 5.35;
  const HEAD = 2;
  const TAIL0 = 11;
  const CRUISE = 176; // velocità generale aumentata (+37%), stacco netto tra i 4 mood

  const WK = [
    [0.00, 3.3],
    [0.035, 6.8],
    [0.085, 10.1],
    [0.125, 9.7],
    [0.175, 6.1],
    [0.22, 7.7],
    [0.30, 10.3],
    [0.36, 10.7],
    [0.42, 9.0],
    [0.48, 7.0],
    [0.58, 5.3],
    [0.70, 3.8],
    [0.82, 2.45],
    [0.92, 1.35],
    [1.00, 0.55]
  ];

  const WIDTH = Array.from({ length: N }, (_, i) => {
    const t = i / (N - 1);
    for (let k = 1; k < WK.length; k++) {
      if (t <= WK[k][0]) {
        const a = WK[k - 1];
        const b = WK[k];
        return lerp(a[1], b[1], (t - a[0]) / (b[0] - a[0]));
      }
    }
    return WK[WK.length - 1][1];
  });

  // Vincolo distanza esatto da OnlyShoky UtilsService.constrainDistance
  function constrainDistance(point, anchor, dist) {
    const dx = point.x - anchor.x;
    const dy = point.y - anchor.y;
    const d = Math.hypot(dx, dy);
    if (d < 0.0001) return { x: anchor.x + dist, y: anchor.y };
    return {
      x: anchor.x + (dx / d) * dist,
      y: anchor.y + (dy / d) * dist
    };
  }

  // Catena zampa persistente 1:1 da OnlyShoky ArmModel.fabrikResolve (3 giunti: 0=foot, 1=elbow, 2=shoulder)
  class ArmModel {
    constructor(l1, l2) {
      this.l1 = l1; // shoulder -> elbow
      this.l2 = l2; // elbow -> foot
      this.joints = [
        { x: 0, y: 0 }, // 0: foot
        { x: 0, y: 0 }, // 1: elbow / knee
        { x: 0, y: 0 }  // 2: shoulder / hip
      ];
    }

    reset(shoulder, elbow, foot) {
      this.joints[2].x = shoulder.x; this.joints[2].y = shoulder.y;
      this.joints[1].x = elbow.x;    this.joints[1].y = elbow.y;
      this.joints[0].x = foot.x;     this.joints[0].y = foot.y;
    }

    scaleAround(cx, cy, ratio) {
      this.joints.forEach(j => {
        j.x = cx + (j.x - cx) * ratio;
        j.y = cy + (j.y - cy) * ratio;
      });
    }

    fabrikResolve(targetFoot, anchorShoulder, S, poleBias) {
      const l1 = this.l1 * S;
      const l2 = this.l2 * S;
      const j = this.joints;

      // Leggero pole-bias continuo sul gomito PRIMA del pass FABRIK:
      // mantiene la piega anatomica naturale (mai schiacciata dritta) preservando 100% la continuità del frame precedente!
      if (poleBias) {
        j[1].x += poleBias.x;
        j[1].y += poleBias.y;
      }

      // Forward pass (foot -> elbow -> shoulder)
      j[0].x = targetFoot.x;
      j[0].y = targetFoot.y;
      j[1] = constrainDistance(j[1], j[0], l2);
      j[2] = constrainDistance(j[2], j[1], l1);

      // Backward pass (shoulder -> elbow -> foot)
      j[2].x = anchorShoulder.x;
      j[2].y = anchorShoulder.y;
      j[1] = constrainDistance(j[1], j[2], l1);
      j[0] = constrainDistance(j[0], j[1], l2);
    }
  }

  // Parametri esatti OnlyShoky riscalati alla nostra anatomia (ratio ~1 : 6.6)
  // anteriori: angle = ±PI/4 (45° avanti-esterno), posteriori: angle = ±PI/3 (60° avanti-esterno)
  const LEGS = [
    { idx: 5,  side: -1, angOff: Math.PI / 4, reach: 13.0, l1: 11.4, l2: 11.6, group: 0 },
    { idx: 5,  side:  1, angOff: Math.PI / 4, reach: 13.0, l1: 11.4, l2: 11.6, group: 1 },
    { idx: 10, side: -1, angOff: Math.PI / 3, reach: 13.2, l1: 12.0, l2: 12.2, group: 1 },
    { idx: 10, side:  1, angOff: Math.PI / 3, reach: 13.2, l1: 12.0, l2: 12.2, group: 0 }
  ];

  // 3 polpastrelli tondi a ventaglio [angoloRad, lunghezza, raggioPolpastrello]
  const TOES = [
    [-0.70, 6.5, 2.30],
    [ 0.00, 7.6, 2.50],
    [ 0.70, 6.5, 2.30]
  ];

  const PALETTE = {
    body: "#0f0f0f",
    eyeWhite: "#ffffff",
    eyePupil: "#0f0f0f",
    tongue: "#c7413d" // Rosso Kanal
  };

  class Rig {
    constructor(S) {
      this.S = S;
      this.time = 0;
      this.tailPhase = 0;
      this.gaitPhase = 0;
      this.heading = 0;
      this.omega = 0;
      this.speed = 0;
      this.pos = { x: 0, y: 0 };
      this.spine = Array.from({ length: N }, () => ({ x: 0, y: 0 }));
      this.arms = LEGS.map(L => new ArmModel(L.l1, L.l2));
      this.desiredArms = LEGS.map(() => ({ x: 0, y: 0 }));
      this.sway = 0;
      this.swayDir = 1;
      this.yaw = 0;
      this.yawT = 0;
      this.kick = 0;
      this.blinkT = 0;
      this.nextBlink = rand(2.2, 4.8);
      this.tongueT = 0;
      this.tongue = 0;
      this.gazeAngle = null;
      this.noWave = false;
      this.baskCurl = 0;
      this.bounds = null;
    }

    setScale(nextS) {
      if (Math.abs(nextS - this.S) < 0.001) return;
      const ratio = nextS / (this.S || 1);
      this.S = nextS;
      const cx = this.spine[HEAD].x;
      const cy = this.spine[HEAD].y;
      for (let i = 0; i < N; i++) {
        this.spine[i].x = cx + (this.spine[i].x - cx) * ratio;
        this.spine[i].y = cy + (this.spine[i].y - cy) * ratio;
      }
      this.arms.forEach((arm, i) => {
        arm.scaleAround(cx, cy, ratio);
        this.desiredArms[i].x = cx + (this.desiredArms[i].x - cx) * ratio;
        this.desiredArms[i].y = cy + (this.desiredArms[i].y - cy) * ratio;
      });
    }

    _axes(idx) {
      const a = this.spine[Math.max(0, idx - 1)];
      const b = this.spine[Math.min(N - 1, idx + 1)];
      let tx = a.x - b.x;
      let ty = a.y - b.y;
      const l = Math.hypot(tx, ty) || 1;
      tx /= l;
      ty /= l;
      return { tx, ty, rx: -ty, ry: tx, ang: Math.atan2(ty, tx) };
    }

    // Esatto getPos(bodyIndex, angleOffset, lengthOffset) di OnlyShoky
    _getBodyPos(idx, angleOffset, lengthOffset) {
      const S = this.S;
      const ax = this._axes(idx);
      const p = this.spine[idx];
      const a = ax.ang + angleOffset;
      const r = (WIDTH[idx] + lengthOffset) * S;
      return {
        x: p.x + Math.cos(a) * r,
        y: p.y + Math.sin(a) * r
      };
    }

    _resetArmsToIdeal() {
      const S = this.S;
      LEGS.forEach((L, i) => {
        const ax = this._axes(L.idx);
        const shoulder = this._getBodyPos(L.idx, (Math.PI / 2) * L.side, -2.2);
        const foot = this._getBodyPos(L.idx, L.angOff * L.side, L.reach);
        const isFront = L.idx === 5;
        const elbow = {
          x: (shoulder.x + foot.x) * 0.5 + ax.rx * L.side * 4.5 * S + ax.tx * (isFront ? -4.5 : 4.5) * S,
          y: (shoulder.y + foot.y) * 0.5 + ax.ry * L.side * 4.5 * S + ax.ty * (isFront ? -4.5 : 4.5) * S
        };
        this.arms[i].reset(shoulder, elbow, foot);
        this.desiredArms[i].x = foot.x;
        this.desiredArms[i].y = foot.y;
      });
    }

    place(x, y, h) {
      const S = this.S;
      const sp = this.spine;
      const dx = Math.cos(h);
      const dy = Math.sin(h);
      this.pos = { x, y };
      this.heading = h;
      this.omega = 0;
      this.speed = 0;
      this.baskCurl = 0;
      sp[HEAD].x = x;
      sp[HEAD].y = y;
      sp[1].x = x + dx * SEG * S;
      sp[1].y = y + dy * SEG * S;
      sp[0].x = sp[1].x + dx * SEG * S * 0.95;
      sp[0].y = sp[1].y + dy * SEG * S * 0.95;
      for (let i = HEAD + 1; i < N; i++) {
        sp[i].x = sp[i - 1].x - dx * SEG * S;
        sp[i].y = sp[i - 1].y - dy * SEG * S;
      }
      this._resetArmsToIdeal();
    }

    placeCurled(x, y, headAngle = -113 * Math.PI / 180) {
      const S = this.S;
      const sp = this.spine;
      this.pos = { x, y };
      this.heading = headAngle;
      this.omega = 0;
      this.speed = 0;
      this.baskCurl = 1;

      const backAngle = headAngle + Math.PI;
      const tmp = Array.from({ length: N }, () => ({ x: 0, y: 0 }));
      for (let i = 1; i < N; i++) {
        let localTurn = 0;
        if (i <= 10) {
          localTurn = (3.0 * Math.sin(i * 0.45)) * (Math.PI / 180);
        } else {
          const u = (i - 10) / (N - 1 - 10);
          // Curvatura positiva (+): segue naturalmente la scia della curva antioraria attorno alla "C"
          localTurn = (12 + 126 * Math.pow(u, 0.94)) * (Math.PI / 180);
        }
        const a = backAngle + localTurn;
        const len = SEG * S * (i === 1 ? 0.95 : 1);
        tmp[i].x = tmp[i - 1].x + Math.cos(a) * len;
        tmp[i].y = tmp[i - 1].y + Math.sin(a) * len;
      }
      const offX = x - tmp[HEAD].x;
      const offY = y - tmp[HEAD].y;
      for (let i = 0; i < N; i++) {
        sp[i].x = tmp[i].x + offX;
        sp[i].y = tmp[i].y + offY;
      }

      const SPL = [
        [11.2, 18.4],
        [11.6, 18.2],
        [-7.8, 17.8],
        [-6.6, 16.8]
      ];
      LEGS.forEach((L, i) => {
        const ax = this._axes(L.idx);
        const p = sp[L.idx];
        const shoulder = this._getBodyPos(L.idx, (Math.PI / 2) * L.side, -2.2);
        const foot = {
          x: p.x + ax.tx * SPL[i][0] * S + ax.rx * L.side * SPL[i][1] * S,
          y: p.y + ax.ty * SPL[i][0] * S + ax.ry * L.side * SPL[i][1] * S
        };
        const isFront = L.idx === 5;
        const elbow = {
          x: (shoulder.x + foot.x) * 0.5 + ax.rx * L.side * 4.5 * S + ax.tx * (isFront ? -5 : 5) * S,
          y: (shoulder.y + foot.y) * 0.5 + ax.ry * L.side * 4.5 * S + ax.ty * (isFront ? -5 : 5) * S
        };
        this.arms[i].reset(shoulder, elbow, foot);
        this.arms[i].fabrikResolve(foot, shoulder, S, null);
        this.desiredArms[i].x = foot.x;
        this.desiredArms[i].y = foot.y;
      });
    }

    relaxToBask(dt, x, y, headAngle = -113 * Math.PI / 180) {
      this.time += dt;
      this.tailPhase += dt * 1.1;
      const S = this.S;
      const sp = this.spine;
      const k = Math.min(1, dt * 4.6);
      this.pos.x = lerp(this.pos.x, x, k);
      this.pos.y = lerp(this.pos.y, y, k);
      this.heading += angDiff(this.heading, headAngle) * k;
      this.speed *= Math.max(0, 1 - dt * 9);
      this.baskCurl = lerp(this.baskCurl, 1, Math.min(1, dt * 3.0));

      const backAngle = this.heading + Math.PI;
      const tmp = Array.from({ length: N }, () => ({ x: 0, y: 0 }));
      for (let i = 1; i < N; i++) {
        let localTurn = 0;
        if (i <= 10) {
          localTurn = (3.0 * Math.sin(i * 0.45)) * (Math.PI / 180);
        } else {
          const u = (i - 10) / (N - 1 - 10);
          const idleSway = Math.sin(this.tailPhase - u * 1.4) * 3.8 * u;
          // Curvatura coerente con la rotazione antioraria (coda che accompagna la curva senza piegare a destra)
          localTurn = (12 + 126 * Math.pow(u, 0.94) + idleSway) * (Math.PI / 180);
        }
        const a = backAngle + localTurn;
        const len = SEG * S * (i === 1 ? 0.95 : 1);
        tmp[i].x = tmp[i - 1].x + Math.cos(a) * len;
        tmp[i].y = tmp[i - 1].y + Math.sin(a) * len;
      }
      const offX = this.pos.x - tmp[HEAD].x;
      const offY = this.pos.y - tmp[HEAD].y;
      for (let i = 0; i < N; i++) {
        const rate = i <= 10 ? k : Math.min(1, dt * (3.8 - (i - 10) * 0.11));
        sp[i].x = lerp(sp[i].x, tmp[i].x + offX, rate);
        sp[i].y = lerp(sp[i].y, tmp[i].y + offY, rate);
      }

      const SPL = [
        [11.2, 18.4],
        [11.6, 18.2],
        [-7.8, 17.8],
        [-6.6, 16.8]
      ];
      const footRate = 1 - Math.exp(-dt * 8.5);
      LEGS.forEach((L, i) => {
        const ax = this._axes(L.idx);
        const p = sp[L.idx];
        const shoulder = this._getBodyPos(L.idx, (Math.PI / 2) * L.side, -2.2);
        const targetFoot = {
          x: p.x + ax.tx * SPL[i][0] * S + ax.rx * L.side * SPL[i][1] * S,
          y: p.y + ax.ty * SPL[i][0] * S + ax.ry * L.side * SPL[i][1] * S
        };
        const curFoot = this.arms[i].joints[0];
        const nextFoot = {
          x: lerp(curFoot.x, targetFoot.x, footRate),
          y: lerp(curFoot.y, targetFoot.y, footRate)
        };
        const isFront = L.idx === 5;
        const pole = {
          x: (ax.rx * L.side * 1.4 + ax.tx * (isFront ? -1.4 : 1.4)) * S,
          y: (ax.ry * L.side * 1.4 + ax.ty * (isFront ? -1.4 : 1.4)) * S
        };
        this.arms[i].fabrikResolve(nextFoot, shoulder, S, pole);
        this.desiredArms[i].x = this.arms[i].joints[0].x;
        this.desiredArms[i].y = this.arms[i].joints[0].y;
      });

      this._tickLife(dt);
    }

    /* Risoluzione 1:1 da OnlyShoky updateLizard():
       - desiredPos proiettato avanti-esterno (PI/4 anteriori, PI/3 posteriori)
       - se dist(desiredPos, desiredArms[i]) > soglia -> desiredArms[i] = desiredPos
       - fabrikResolve(lerp(foot, desiredArms[i], 0.4), shoulderAnchor) */
    _updateArmsFABRIK(dt) {
      const S = this.S;
      const stepDist = 27.5 * S; // equivalente a 200 in OnlyShoky (200 * 0.14)
      // 0.4 per frame a 60fps -> frame-rate independent: 1 - (1 - 0.4)^(dt * 60)
      const alpha = 1 - Math.pow(0.6, dt * 60);

      for (let i = 0; i < 4; i++) {
        const L = LEGS[i];
        const ax = this._axes(L.idx);
        const isFront = L.idx === 5;
        const desiredPos = this._getBodyPos(L.idx, L.angOff * L.side, L.reach);
        const curDesired = this.desiredArms[i];

        if (Math.hypot(desiredPos.x - curDesired.x, desiredPos.y - curDesired.y) > stepDist) {
          curDesired.x = desiredPos.x;
          curDesired.y = desiredPos.y;
          this.swayDir = L.group === 0 ? 1 : -1;
        }

        const headJoint = this.arms[i].joints[0];
        const targetFoot = {
          x: lerp(headJoint.x, curDesired.x, alpha),
          y: lerp(headJoint.y, curDesired.y, alpha)
        };
        const shoulderAnchor = this._getBodyPos(L.idx, (Math.PI / 2) * L.side, -2.2);

        // Leggero bias continuo esterno sul gomito (anteriore: fuori-indietro, posteriore: fuori-avanti)
        const pole = {
          x: (ax.rx * L.side * 1.6 + ax.tx * (isFront ? -1.4 : 1.5)) * S,
          y: (ax.ry * L.side * 1.6 + ax.ty * (isFront ? -1.4 : 1.5)) * S
        };

        this.arms[i].fabrikResolve(targetFoot, shoulderAnchor, S, pole);
      }
    }

    _tickLife(dt) {
      this.nextBlink -= dt;
      if (this.nextBlink <= 0 && this.blinkT <= 0) {
        this.blinkT = 0.16;
        this.nextBlink = rand(2.3, 5.4);
      }
      if (this.blinkT > 0) this.blinkT = Math.max(0, this.blinkT - dt);

      if (this.tongueT > 0) {
        this.tongueT = Math.max(0, this.tongueT - dt);
        this.tongue = Math.sin(Math.PI * (1 - this.tongueT / 0.46));
      } else {
        this.tongue = 0;
      }
      this.kick *= Math.exp(-dt * 2.8);
    }

    step(dt, tgt) {
      const S = this.S;
      const pos = this.pos;
      this.time += dt;
      this.baskCurl *= Math.max(0, 1 - dt * 4.2);

      let wantV = 0;
      if (tgt) {
        const dx = tgt.x - pos.x;
        const dy = tgt.y - pos.y;
        const dist = Math.hypot(dx, dy);
        const err = angDiff(this.heading, Math.atan2(dy, dx));
        const omMax = lerp(5.2, 3.1, clamp(this.speed / (260 * S), 0, 1));
        this.omega += (clamp(err * 5.8, -omMax, omMax) - this.omega) * Math.min(1, dt * 9.0);
        const alignFactor = lerp(0.20, 1, Math.pow(Math.max(0, Math.cos(err)), 1.9));
        wantV = CRUISE * S * (tgt.speed || 1) * alignFactor * clamp((dist - 5 * S) / (68 * S), 0.16, 1);
      } else {
        this.omega -= this.omega * Math.min(1, dt * 8.5);
      }

      this.heading += this.omega * dt;
      this.speed += (wantV - this.speed) * Math.min(1, dt * (wantV > this.speed ? 6.0 : 9.0));

      const spf = clamp(this.speed / S / 170, 0, 1.35);
      const ds = this.speed * dt;
      this.gaitPhase += ds / (19 * S) * TAU;
      this.tailPhase += ds / (16.0 * S) + dt * 1.15;

      pos.x += Math.cos(this.heading) * this.speed * dt;
      pos.y += Math.sin(this.heading) * this.speed * dt;

      if (this.bounds) {
        const b = this.bounds;
        pos.x = clamp(pos.x, b.x0, b.x1);
        pos.y = clamp(pos.y, b.y0, b.y1);
      }

      const sp = this.spine;
      this.sway += (this.swayDir - this.sway) * Math.min(1, dt * 8.0);
      const swayAmt = Math.min(1, spf);
      const hx = Math.cos(this.heading);
      const hy = Math.sin(this.heading);
      const lat = Math.sin(this.tailPhase) * 2.4 * S * swayAmt;

      sp[HEAD].x = pos.x - hy * lat;
      sp[HEAD].y = pos.y + hx * lat;

      this.yaw += (this.yawT - this.yaw) * Math.min(1, dt * 7.0);
      const yaw = this.yaw - Math.sin(this.tailPhase) * 0.11 * swayAmt + clamp(this.omega * 0.10, -0.28, 0.28);
      const a1 = this.heading + yaw * 0.52;
      const a2 = this.heading + yaw;
      sp[1].x = sp[2].x + Math.cos(a1) * SEG * S;
      sp[1].y = sp[2].y + Math.sin(a1) * SEG * S;
      sp[0].x = sp[1].x + Math.cos(a2) * SEG * S * 0.95;
      sp[0].y = sp[1].y + Math.sin(a2) * SEG * S * 0.95;

      // Catena vertebrale stile ChainService (OnlyShoky)
      for (let i = HEAD + 1; i < N; i++) {
        const q = sp[i - 1];
        const p = sp[i];
        const r = sp[i - 2];
        let a = Math.atan2(p.y - q.y, p.x - q.x);
        const a0 = Math.atan2(q.y - r.y, q.x - r.x);
        const lim = i <= 5 ? 0.21 : (i <= TAIL0 ? 0.18 : 0.27);
        const targetA = a0 + clamp(angDiff(a0, a), -lim, lim);
        const smooth = i > TAIL0 ? Math.min(1, dt * 24) : 1;
        const finalA = a + angDiff(a, targetA) * smooth;
        p.x = q.x + Math.cos(finalA) * SEG * S;
        p.y = q.y + Math.sin(finalA) * SEG * S;
      }

      // Aggiorna le 4 zampe col vero FABRIK di OnlyShoky!
      this._updateArmsFABRIK(dt);
      this._tickLife(dt);
    }

    pose() {
      const S = this.S;
      const sp = this.spine;
      const t = this.time;
      const wv = (this.noWave ? 0 : 1) * (1 - this.baskCurl * 0.88);
      const moveAmt = clamp(this.speed / S / 150, 0, 1.25);
      const pts = sp.map(p => ({ x: p.x, y: p.y }));

      // Sculettamento naturale a S su bacino e coda (anche andando dritto)
      for (let i = 7; i < N; i++) {
        const a = sp[i - 1];
        const b = sp[Math.min(i + 1, N - 1)];
        let tx = a.x - b.x;
        let ty = a.y - b.y;
        const l = Math.hypot(tx, ty) || 1;
        tx /= l;
        ty /= l;

        let off = 0;
        if (i < TAIL0) {
          const bU = (i - 6) / (TAIL0 - 6);
          off = S * wv * (1.8 * moveAmt * bU * Math.sin(this.tailPhase - bU * 0.7));
        } else {
          const u = (i - TAIL0) / (N - 1 - TAIL0);
          const wave = (2.1 + 5.8 * moveAmt) * Math.pow(u, 1.08) * Math.sin(this.tailPhase - 0.7 - u * 2.85);
          const kickOff = this.kick * 6.8 * Math.pow(u, 1.25);
          off = S * (wv * wave + kickOff);
        }
        pts[i].x += -ty * off;
        pts[i].y += tx * off;
      }

      const T = [];
      const R = [];
      const w = [];
      const br = this.noWave ? 1 : (1 + 0.024 * Math.sin(t * 2.1));
      for (let i = 0; i < N; i++) {
        const a = pts[Math.max(i - 1, 0)];
        const b = pts[Math.min(i + 1, N - 1)];
        let tx = a.x - b.x;
        let ty = a.y - b.y;
        const l = Math.hypot(tx, ty) || 1;
        tx /= l;
        ty /= l;
        T[i] = { x: tx, y: ty };
        R[i] = { x: -ty, y: tx };
        const bellyFactor = i >= 4 && i <= 11 ? br : 1;
        w[i] = WIDTH[i] * S * bellyFactor;
      }

      // Lettura DIRETTA dei giunti FABRIK (zero clamp sul piede, zero triangoli ricalcolati da zero!)
      const legs = LEGS.map((L, i) => {
        const arm = this.arms[i];
        const Tt = T[L.idx];
        const isFront = L.idx === 5;
        const A = { x: arm.joints[2].x, y: arm.joints[2].y }; // shoulder
        const E = { x: arm.joints[1].x, y: arm.joints[1].y }; // elbow / knee
        const F = { x: arm.joints[0].x, y: arm.joints[0].y }; // foot
        const fa = Math.atan2(F.y - E.y, F.x - E.x);
        const ba = Math.atan2(Tt.y, Tt.x) + L.side * (isFront ? 0.22 : 0.45);
        return { A, E, F, dir: fa + angDiff(fa, ba) * 0.42 };
      });

      // Occhi laterali espressivi
      const k = 0.48;
      const we = lerp(w[1], w[2], k) * 0.80;
      const ex = lerp(pts[1].x, pts[2].x, k);
      const ey = lerp(pts[1].y, pts[2].y, k);
      const rx = lerp(R[1].x, R[2].x, k);
      const ry = lerp(R[1].y, R[2].y, k);
      const headAng = Math.atan2(T[1].y, T[1].x);
      const lookAng = this.gazeAngle != null ? this.gazeAngle : headAng;
      const gx = Math.cos(lookAng) * 0.65 * S;
      const gy = Math.sin(lookAng) * 0.65 * S;

      const eyes = [
        { x: ex - rx * we, y: ey - ry * we, gx, gy },
        { x: ex + rx * we, y: ey + ry * we, gx, gy }
      ];

      const blink = this.blinkT > 0 ? Math.sin(Math.PI * (1 - this.blinkT / 0.16)) : 0;

      return {
        pts,
        T,
        R,
        w,
        legs,
        eyes,
        eyeSocketR: 4.1 * S,
        eyeWhiteR: 2.65 * S,
        eyePupilR: 1.52 * S,
        blink,
        tongue: {
          x: pts[0].x + T[0].x * w[0] * 0.78,
          y: pts[0].y + T[0].y * w[0] * 0.78,
          dx: T[0].x,
          dy: T[0].y,
          len: this.tongue * 12.2 * S
        }
      };
    }
  }

  function closedSpline(o) {
    const n = o.length;
    let d = `M${f(o[0].x)} ${f(o[0].y)}`;
    for (let i = 0; i < n; i++) {
      const p0 = o[(i - 1 + n) % n];
      const p1 = o[i];
      const p2 = o[(i + 1) % n];
      const p3 = o[(i + 2) % n];
      d += `C${f(p1.x + (p2.x - p0.x) / 6)} ${f(p1.y + (p2.y - p0.y) / 6)} ${f(p2.x - (p3.x - p1.x) / 6)} ${f(p2.y - (p3.y - p1.y) / 6)} ${f(p2.x)} ${f(p2.y)}`;
    }
    return d + "Z";
  }

  function outlinePath(p, S) {
    const { pts, T, R, w } = p;
    const i0 = 0;
    const i1 = pts.length - 1;
    const o = [];
    const cap = (i) => w[i] * 1.08 + 0.4 * S;
    o.push({ x: pts[i0].x + T[i0].x * cap(i0), y: pts[i0].y + T[i0].y * cap(i0) });
    for (let i = i0; i <= i1; i++) {
      o.push({ x: pts[i].x - R[i].x * w[i], y: pts[i].y - R[i].y * w[i] });
    }
    o.push({ x: pts[i1].x - T[i1].x * cap(i1), y: pts[i1].y - T[i1].y * cap(i1) });
    for (let i = i1; i >= i0; i--) {
      o.push({ x: pts[i].x + R[i].x * w[i], y: pts[i].y + R[i].y * w[i] });
    }
    return closedSpline(o);
  }

  class View {
    constructor(svg, S = 1) {
      this.svg = svg;
      this.S = S;
      this.root = mk("g", { class: "geko-v2-root" }, svg);

      // Area di tocco ergonomica compatta centrata sul corpo (non invade la pagina circostante)
      this.hitZone = mk("circle", {
        class: "geko-hit-zone",
        fill: "transparent"
      }, this.root);

      this.tongue = mk("path", {
        fill: "none",
        stroke: PALETTE.tongue,
        "stroke-width": f(2.0 * S),
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        visibility: "hidden"
      }, this.root);

      this.legs = LEGS.map(() => ({
        upper: mk("path", {
          fill: "none",
          stroke: PALETTE.body,
          "stroke-width": f(6.9 * S),
          "stroke-linecap": "round",
          "stroke-linejoin": "round"
        }, this.root),
        lower: mk("path", {
          fill: "none",
          stroke: PALETTE.body,
          "stroke-width": f(5.6 * S),
          "stroke-linecap": "round",
          "stroke-linejoin": "round"
        }, this.root),
        palm: mk("circle", { fill: PALETTE.body }, this.root),
        stalks: mk("path", {
          fill: "none",
          stroke: PALETTE.body,
          "stroke-width": f(3.15 * S),
          "stroke-linecap": "round"
        }, this.root),
        pads: TOES.map(() => mk("circle", { fill: PALETTE.body }, this.root))
      }));

      this.body = mk("path", {
        fill: PALETTE.body,
        stroke: PALETTE.body,
        "stroke-width": f(0.8 * S),
        "stroke-linejoin": "round"
      }, this.root);

      this.eyes = [0, 1].map(() => ({
        socket: mk("circle", { fill: PALETTE.body }, this.root),
        white: mk("circle", { fill: PALETTE.eyeWhite }, this.root),
        pupil: mk("circle", { fill: PALETTE.eyePupil }, this.root),
        shine: mk("circle", { fill: PALETTE.eyeWhite }, this.root),
        lid: mk("circle", { fill: PALETTE.body, opacity: "0" }, this.root)
      }));
    }

    syncScale(S) {
      if (Math.abs(S - this.S) < 0.001) return;
      this.S = S;
      this.tongue.setAttribute("stroke-width", f(2.0 * S));
      this.body.setAttribute("stroke-width", f(0.8 * S));
      this.legs.forEach(v => {
        v.upper.setAttribute("stroke-width", f(6.9 * S));
        v.lower.setAttribute("stroke-width", f(5.6 * S));
        v.stalks.setAttribute("stroke-width", f(3.15 * S));
      });
    }

    draw(p) {
      const S = this.S;
      this.syncScale(S);

      const mid = p.pts[6] || p.pts[0];
      if (this.hitZone && mid) {
        this.hitZone.setAttribute("cx", f(mid.x));
        this.hitZone.setAttribute("cy", f(mid.y));
        this.hitZone.setAttribute("r", f(Math.max(24, 34 * S)));
      }

      p.legs.forEach((L, i) => {
        const v = this.legs[i];
        v.upper.setAttribute("d", `M${f(L.A.x)} ${f(L.A.y)}L${f(L.E.x)} ${f(L.E.y)}`);
        v.lower.setAttribute("d", `M${f(L.E.x)} ${f(L.E.y)}L${f(L.F.x)} ${f(L.F.y)}`);
        v.palm.setAttribute("cx", f(L.F.x));
        v.palm.setAttribute("cy", f(L.F.y));
        v.palm.setAttribute("r", f(3.15 * S));

        let stalksD = "";
        TOES.forEach(([angOff, len, padR], ti) => {
          const an = L.dir + angOff;
          const tx = L.F.x + Math.cos(an) * len * S;
          const ty = L.F.y + Math.sin(an) * len * S;
          stalksD += `M${f(L.F.x)} ${f(L.F.y)}L${f(tx)} ${f(ty)}`;
          const pad = v.pads[ti];
          pad.setAttribute("cx", f(tx));
          pad.setAttribute("cy", f(ty));
          pad.setAttribute("r", f(padR * S));
        });
        v.stalks.setAttribute("d", stalksD);
      });

      this.body.setAttribute("d", outlinePath(p, S));

      p.eyes.forEach((q, i) => {
        const v = this.eyes[i];
        v.socket.setAttribute("cx", f(q.x));
        v.socket.setAttribute("cy", f(q.y));
        v.socket.setAttribute("r", f(p.eyeSocketR));

        v.white.setAttribute("cx", f(q.x));
        v.white.setAttribute("cy", f(q.y));
        v.white.setAttribute("r", f(p.eyeWhiteR));

        const px = q.x + q.gx;
        const py = q.y + q.gy;
        v.pupil.setAttribute("cx", f(px));
        v.pupil.setAttribute("cy", f(py));
        v.pupil.setAttribute("r", f(p.eyePupilR));

        v.shine.setAttribute("cx", f(px - p.eyePupilR * 0.34));
        v.shine.setAttribute("cy", f(py - p.eyePupilR * 0.36));
        v.shine.setAttribute("r", f(p.eyePupilR * 0.34));

        v.lid.setAttribute("cx", f(q.x));
        v.lid.setAttribute("cy", f(q.y));
        v.lid.setAttribute("r", f(p.eyeWhiteR * 1.08));
        v.lid.setAttribute("opacity", f(p.blink));
      });

      const tg = p.tongue;
      if (tg.len > 0.45) {
        const x1 = tg.x + tg.dx * tg.len;
        const y1 = tg.y + tg.dy * tg.len;
        const a = Math.atan2(tg.dy, tg.dx);
        let d = `M${f(tg.x)} ${f(tg.y)}L${f(x1)} ${f(y1)}`;
        for (const s of [-0.55, 0.55]) {
          d += `M${f(x1)} ${f(y1)}l${f(Math.cos(a + s) * 3.3 * S)} ${f(Math.sin(a + s) * 3.3 * S)}`;
        }
        this.tongue.setAttribute("d", d);
        this.tongue.setAttribute("visibility", "visible");
      } else {
        this.tongue.setAttribute("visibility", "hidden");
      }
    }
  }

  function poseBounds(p, S = 1) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    const add = (x, y, r) => {
      x0 = Math.min(x0, x - r);
      y0 = Math.min(y0, y - r);
      x1 = Math.max(x1, x + r);
      y1 = Math.max(y1, y + r);
    };
    p.pts.forEach((q, i) => add(q.x, q.y, p.w[i] + 2 * S));
    p.legs.forEach(L => {
      add(L.A.x, L.A.y, 4 * S);
      add(L.E.x, L.E.y, 4 * S);
      add(L.F.x, L.F.y, 11 * S);
    });
    const pad = 6 * S;
    return { x: x0 - pad, y: y0 - pad, w: x1 - x0 + 2 * pad, h: y1 - y0 + 2 * pad };
  }

  let cachedStaticSVG = "";
  function buildGekoSVG() {
    if (cachedStaticSVG && typeof document !== "undefined") return cachedStaticSVG;
    if (typeof document === "undefined") return "";
    const rig = new Rig(1);
    rig.noWave = true;
    rig.placeCurled(0, 0, -113 * Math.PI / 180);
    const pose = rig.pose();
    const b = poseBounds(pose, 1);
    const svg = mk("svg", {
      class: "geko-svg",
      viewBox: `${f(b.x)} ${f(b.y)} ${f(b.w)} ${f(b.h)}`,
      "aria-hidden": "true"
    });
    new View(svg, 1).draw(pose);
    cachedStaticSVG = svg.outerHTML;
    return cachedStaticSVG;
  }

  /* ==========================================================================
     STATO RUNTIME SINGLETON (HERO IDLE + ROAMING NPC + MOOD + HUD + LOGO SYNC)
     ========================================================================== */
  const reducedMotion = Boolean(
    global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  let cfg = DEFAULT_CONFIG;
  let currentRoute = "archivio";

  let heroSlotEl = null;
  let heroStageEl = null;
  let heroSvgEl = null;
  let heroRig = null;
  let heroView = null;

  let roamLayerEl = null;
  let roamSvgEl = null;
  let roamRig = null;
  let roamView = null;

  let thoughtEl = null;
  let hudBarEl = null;
  let moodMenuOpen = false;

  let mode = "hidden"; // "hidden" | "emerging" | "basking" | "retreating" | "roaming"
  let heroPhaseT = 0;
  let rafId = 0;
  let lastTs = 0;
  let thoughtHideTimer = 0;
  let followEntryTimer = 0;
  let emergeDelayTimer = 0;
  let logoPulseTimer = 0;
  let lastIdleTongueTime = 0;

  let selectedMood = "auto";
  let activeEmotion = "curioso";
  let autoMoodTimer = 18;
  const AUTO_CYCLE = ["curioso", "giocoso", "scatenato", "quieto"];
  let autoCycleIdx = 0;

  const pointer = {
    x: -999,
    y: -999,
    active: false,
    lastMove: 0
  };

  let lastTapTime = 0;
  let lastTapX = 0;
  let lastTapY = 0;

  const brain = {
    action: "pause", // "pause" | "go" | "chase" | "pounce" | "tidy" | "entering" | "home"
    t: 0,
    dur: 0.6,
    lookT: 0,
    tx: 0,
    ty: 0,
    speed: 1,
    targetEl: null,
    after: null,
    tidyQueue: [],
    homeTarget: null,
    popT: 1
  };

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
    "#app .btn-black"
  ].join(", ");

  let targetCache = [];
  let scanTimer = 99;
  const messedElements = new Map();

  // Scala Hero sempre proporzionale all'altezza reale renderizzata della lettera "C" di GIP-ARC (coerente Desktop & Mobile)
  function getHeroLetterCRect() {
    if (!heroSlotEl) return null;
    const svg = heroSlotEl.querySelector(".giparc-logo");
    if (!svg) return null;
    const svgR = svg.getBoundingClientRect();
    if (svgR.width < 40 || svgR.height < 12) return null;
    const letters = svg.querySelectorAll(".giparc-letter");
    const cEl = letters && letters.length >= 7 ? letters[6] : null;
    if (cEl) {
      const cr = cEl.getBoundingClientRect();
      if (cr.width > 6 && cr.height > 10) return { svgR, cR: cr };
    }
    // Fallback geometrico esatto dal viewBox 442x104 ("C" occupa x: 366..440)
    const cLeft = svgR.left + svgR.width * (366 / 442);
    const cWidth = svgR.width * (74 / 442);
    return {
      svgR,
      cR: {
        left: cLeft,
        right: cLeft + cWidth,
        top: svgR.top,
        bottom: svgR.bottom,
        width: cWidth,
        height: svgR.height
      }
    };
  }

  function getHeroScale() {
    const geom = getHeroLetterCRect();
    if (geom && geom.cR.height > 10) {
      // Rapporto esatto (126.7px su desktop 560px -> S=0.90; 56.5px su mobile 250px -> S=0.40)
      return clamp(geom.cR.height / 140, 0.34, 0.96);
    }
    return window.innerWidth <= 780 ? 0.42 : 0.90;
  }

  function getRoamScale() {
    return window.innerWidth <= 780 ? 0.74 : 0.94;
  }

  /* ================= SINCRONIA SCRITTA GIP-ARC <-> GEKO ================= */
  function syncBrandAwakeClass(isAwake) {
    document.body.classList.toggle("geko-is-awake", Boolean(isAwake));
    document.querySelectorAll(".giparc-trigger").forEach(el => {
      el.classList.toggle("is-geko-awake", Boolean(isAwake));
    });
  }

  function setHeroLogoLinked(active) {
    const heroLink = document.getElementById("hero-logo-inline");
    if (heroLink) {
      heroLink.classList.toggle("is-geko-linked", Boolean(active));
    }
  }

  function pulseHeroLogoMobile(durationMs = 680) {
    setHeroLogoLinked(true);
    clearTimeout(logoPulseTimer);
    logoPulseTimer = setTimeout(() => {
      setHeroLogoLinked(false);
    }, durationMs);
  }

  function flickIdleTongue() {
    if (!heroRig || (mode !== "basking" && mode !== "emerging")) return;
    const now = performance.now();
    if (now - lastIdleTongueTime < 520) return;
    lastIdleTongueTime = now;
    heroRig.tongueT = 0.46;
    if (reducedMotion && heroView) {
      heroRig.tongue = 0.9;
      heroView.draw(heroRig.pose());
      setTimeout(() => {
        if (heroRig && heroView && mode === "basking") {
          heroRig.tongue = 0;
          heroView.draw(heroRig.pose());
        }
      }, 360);
    }
  }

  function bindHeroLogoLink(slotEl) {
    const heroLink = slotEl && slotEl.querySelector("#hero-logo-inline");
    if (!heroLink || heroLink.dataset.gekoBound === "1") return;
    heroLink.dataset.gekoBound = "1";

    // Desktop: passaggio sulla scritta GIP-ARC -> il geco tira fuori la linguetta!
    heroLink.addEventListener("mouseenter", () => {
      if (mode === "basking" || mode === "emerging") {
        flickIdleTongue();
      }
    });

    // Mobile: tap sulla scritta GIP-ARC -> anima la scritta + linguetta del geco
    heroLink.addEventListener("touchend", () => {
      pulseHeroLogoMobile(680);
      if (mode === "basking" || mode === "emerging") {
        flickIdleTongue();
      }
    }, { passive: true });
  }

  function isSafeZone() {
    if (currentRoute === "portfolio" || currentRoute === "cv") return true;
    const lb = document.getElementById("lightbox");
    if (lb && lb.classList.contains("open")) return true;
    if (document.querySelector(".tavola-viewer.is-open")) return true;
    if (document.querySelector(".book-viewer.is-fullscreen")) return true;
    if (document.querySelector(".pbook-modal.is-open")) return true;
    return false;
  }

  function isFullscreenViewerOpen() {
    const lb = document.getElementById("lightbox");
    if (lb && lb.classList.contains("open")) return true;
    if (document.querySelector(".tavola-viewer.is-open")) return true;
    if (document.querySelector(".book-viewer.is-fullscreen")) return true;
    if (document.querySelector(".pbook-modal.is-open")) return true;
    return false;
  }

  function getEffectiveEmotion() {
    if (isSafeZone()) {
      return selectedMood === "quieto" ? "quieto" : "curioso";
    }
    return selectedMood === "auto" ? activeEmotion : selectedMood;
  }

  /* ================= ANCORE HERO ("C" DI GIP-ARC COME PIETRA SUL FOGLIO) ================= */
  function getHeroAnchors() {
    if (!heroSlotEl || !heroStageEl) return null;
    const geom = getHeroLetterCRect();
    if (!geom) return null;
    const stageR = heroStageEl.getBoundingClientRect();
    const { svgR, cR } = geom;

    const S = getHeroScale();

    // Taglio SOLO sul bordo sinistro esterno del tratto nero della "C" (così non spunta dietro la "R",
    // ma attraversa liberamente lo spazio bianco interno della "C" passando fisicamente SOTTO i tratti neri!)
    const cClipX = (cR.left - stageR.left) + cR.width * 0.08;
    const cRightX = (cR.right - stageR.left);
    const cCenterY = (cR.top - stageR.top) + cR.height * 0.56;

    const hideX = cClipX - 58 * S;
    const hideY = cCenterY;

    // Punto di uscita sull'apertura destra della "C" e punto di riposo (proporzionale alla "C" su Desktop e Mobile)
    const apertureX = cRightX - cR.width * 0.06;
    const apertureY = (cR.top - stageR.top) + cR.height * 0.54;

    const rawBaskX = cRightX + 52 * S;
    const maxBaskX = (window.innerWidth - stageR.left) - 42 * S;
    const baskX = Math.min(rawBaskX, maxBaskX);
    const baskY = (cR.top - stageR.top) + cR.height * 0.31;

    return {
      cClipX,
      cClipViewportX: cR.left + cR.width * 0.08,
      cRightX,
      cRightViewportX: cR.right,
      apertureX,
      apertureY,
      hideX,
      hideY,
      hideViewportX: cR.left + cR.width * 0.08 - 64 * S,
      hideViewportY: cR.top + cR.height * 0.56,
      baskX,
      baskY,
      baskViewportX: stageR.left + baskX,
      baskViewportY: stageR.top + baskY,
      svgRect: svgR,
      cRect: cR
    };
  }

  function applyHeroClip(active, cClipX) {
    if (!heroStageEl) return;
    if (active && typeof cClipX === "number") {
      heroStageEl.style.clipPath = `inset(-140px -300px -160px ${f(cClipX)}px)`;
      heroStageEl.classList.remove("is-exposed");
    } else {
      heroStageEl.style.clipPath = "none";
      heroStageEl.classList.add("is-exposed");
    }
  }

  /* ================= TRADUZIONE LIVE FRASI, FUMETTO AUTO-ADATTIVO & FIUME DI SVG ================= */
  let i18nPoolEl = null;

  function collectAllTranslatablePhrases() {
    const set = new Set();
    Object.keys(BUILTIN_LINES).forEach(k => {
      (BUILTIN_LINES[k] || []).forEach(line => {
        if (line && line.trim()) set.add(line.trim());
      });
    });
    (cfg.thoughts || []).forEach(t => {
      if (t && t.type === "text" && t.value && t.value.trim()) {
        set.add(t.value.trim());
      }
    });
    return Array.from(set);
  }

  function syncI18nPool() {
    if (typeof document === "undefined" || !document.body) return;
    if (!i18nPoolEl || !document.body.contains(i18nPoolEl)) {
      i18nPoolEl = document.createElement("div");
      i18nPoolEl.id = "geko-i18n-pool";
      i18nPoolEl.className = "geko-i18n-pool";
      document.body.appendChild(i18nPoolEl);
    }
    const phrases = collectAllTranslatablePhrases();
    const existingMap = new Map();
    i18nPoolEl.querySelectorAll("[data-geko-src]").forEach(sp => {
      existingMap.set(sp.getAttribute("data-geko-src"), sp);
    });

    phrases.forEach(ph => {
      if (!existingMap.has(ph)) {
        const sp = document.createElement("div");
        sp.setAttribute("data-geko-src", ph);
        sp.textContent = ph;
        i18nPoolEl.appendChild(sp);
      }
    });
  }

  function getTranslatedPhrase(rawText) {
    const clean = String(rawText || "").trim();
    if (!clean || !i18nPoolEl) return clean;
    const nodes = i18nPoolEl.querySelectorAll("[data-geko-src]");
    for (let i = 0; i < nodes.length; i++) {
      if (nodes[i].getAttribute("data-geko-src") === clean) {
        const translated = (nodes[i].innerText || nodes[i].textContent || "").trim();
        return translated || clean;
      }
    }
    return clean;
  }

  function ensureThoughtEl() {
    if (thoughtEl && document.body.contains(thoughtEl)) return thoughtEl;
    thoughtEl = document.createElement("div");
    thoughtEl.className = "geko-thought";
    document.body.appendChild(thoughtEl);
    return thoughtEl;
  }

  function hideThought() {
    clearTimeout(thoughtHideTimer);
    if (thoughtEl) thoughtEl.classList.remove("is-visible");
  }

  function updateThoughtPosition() {
    if (!thoughtEl || !roamRig || mode !== "roaming" || !thoughtEl.classList.contains("is-visible")) return;
    const head = roamRig.spine[1] || roamRig.spine[0];
    let topY = head.y;
    for (let i = 0; i <= 12; i++) {
      if (roamRig.spine[i].y < topY) topY = roamRig.spine[i].y;
    }
    const vw = window.innerWidth;
    const bubbleW = thoughtEl.offsetWidth || 120;
    const bubbleH = thoughtEl.offsetHeight || 42;
    const halfW = Math.min(Math.floor(vw / 2) - 6, Math.ceil(bubbleW / 2) + 12);
    const cx = clamp(head.x, halfW, Math.max(halfW, vw - halfW));
    const cy = Math.max(bubbleH + 22, topY - 18 * roamRig.S);
    thoughtEl.style.left = `${f(cx)}px`;
    thoughtEl.style.top = `${f(cy)}px`;
  }

  function sayItem(thoughtObj, durationMs) {
    if (mode !== "roaming" || !cfg.thoughtsEnabled || !roamRig) return;
    if (!thoughtObj) return;

    syncI18nPool();
    const el = ensureThoughtEl();
    const translated = thoughtObj.type === "text" ? getTranslatedPhrase(thoughtObj.value) : "";
    el.innerHTML = `
      ${renderThoughtContentHTML(thoughtObj, translated, cfg)}
      <div class="geko-thought-dots notranslate" aria-hidden="true">
        <span class="geko-thought-dot d1"></span>
        <span class="geko-thought-dot d2"></span>
      </div>
    `;
    el.classList.add("is-visible");
    updateThoughtPosition();

    const shownLen = thoughtObj.type === "text" ? (translated || thoughtObj.value).length : 10;
    const ms = durationMs || clamp(1800 + shownLen * 54, 2200, 5200);
    clearTimeout(thoughtHideTimer);
    thoughtHideTimer = setTimeout(() => {
      if (thoughtEl) thoughtEl.classList.remove("is-visible");
    }, ms);
  }

  function sayText(text, durationMs) {
    if (!text) return;
    sayItem({ type: "text", value: text }, durationMs);
  }

  function getCustomTexts() {
    return cfg.thoughts.filter(t => t.type === "text").map(t => t.value);
  }

  function getVectorPool() {
    const configured = cfg.thoughts.filter(t => t.type === "vector");
    if (configured.length) return configured;
    return getAllVectors(cfg).map(v => ({
      type: "vector",
      value: v.id,
      anim: v.custom ? (v.anim || "float") : "native"
    }));
  }

  function spawnFlyingEmote(item, offsetJitter = 0) {
    if (mode !== "roaming" || !cfg.thoughtsEnabled || !roamLayerEl || !roamRig) return;
    const pool = getVectorPool();
    const chosen = (item && item.type === "vector") ? item : (pool.length ? pick(pool) : { type: "vector", value: "spark", anim: "native" });
    if (!chosen) return;

    const el = document.createElement("div");
    el.className = "geko-flying-emote notranslate";
    el.innerHTML = renderVectorHTML(chosen.value, chosen.anim, cfg);

    const h = roamRig.spine[0];
    const x = clamp(h.x - 15 + offsetJitter, 16, window.innerWidth - 44);
    const y = Math.max(36, h.y - 16);
    const dx = rand(-46, 46);
    const lift = rand(88, 128);
    el.style.transform = `translate(${f(x)}px, ${f(y)}px)`;
    roamLayerEl.appendChild(el);

    if (el.animate) {
      const anim = el.animate([
        { transform: `translate(${f(x)}px, ${f(y)}px) scale(0.35) rotate(0deg)`, opacity: 0 },
        { opacity: 1, offset: 0.2 },
        { transform: `translate(${f(x + dx)}px, ${f(y - lift)}px) scale(1.18) rotate(${f(rand(-24, 24))}deg)`, opacity: 0 }
      ], { duration: 1550, easing: "cubic-bezier(.2,.7,.3,1)" });
      anim.onfinish = () => el.remove();
    } else {
      setTimeout(() => el.remove(), 1550);
    }
  }

  /* Emette un piccolo "fiume" scaglionato di SVG animati lungo la scia del Geko */
  function spawnSvgStream(count = 3) {
    if (mode !== "roaming" || !cfg.thoughtsEnabled) return;
    const n = clamp(count, 1, 5);
    for (let i = 0; i < n; i++) {
      setTimeout(() => {
        if (mode === "roaming") {
          spawnFlyingEmote(null, rand(-18, 18));
        }
      }, i * 155);
    }
  }

  function maybeChatter(prob) {
    if (mode !== "roaming" || !cfg.thoughtsEnabled) return;
    if (Math.random() < prob) {
      const texts = getCustomTexts();
      if (texts.length && Math.random() < 0.78) {
        sayText(pick(texts));
      } else {
        sayItem(pick(cfg.thoughts));
      }
    }
    if (Math.random() < prob * 0.82) {
      const burst = getEffectiveEmotion() === "scatenato" || getEffectiveEmotion() === "giocoso" ? 2 : 1;
      spawnSvgStream(burst);
    }
  }

  /* ================= FISICA DISORDINE & RIORDINO (CSS translate / rotate) ================= */
  function scanTargets() {
    scanTimer = 0;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const out = [];
    document.querySelectorAll(CHAOS_SELECTOR).forEach(el => {
      if (el.closest(".geko-roam-layer") || el.closest(".geko-hud-bar") || el.closest("[data-gecko-ignore]")) return;
      if (heroSlotEl && (heroSlotEl.contains(el) || el.contains(heroSlotEl))) return;
      const r = el.getBoundingClientRect();
      if (r.width < 24 || r.height < 12 || r.height > vh * 0.72) return;
      if (r.bottom < 68 || r.top > vh - 36 || r.right < 16 || r.left > vw - 16) return;
      if (window.getComputedStyle(el).display === "inline") return;
      out.push({ el, r });
    });
    targetCache = out;
  }

  function pickInspectOrChaosTarget(preferUnmessed = true) {
    if (!targetCache.length) scanTargets();
    if (!targetCache.length) return null;
    const fresh = targetCache.filter(c => !messedElements.has(c.el));
    const list = preferUnmessed && fresh.length ? fresh : targetCache;
    const c = pick(list);
    const r = c.el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    return {
      el: c.el,
      x: clamp(r.left + r.width * rand(0.24, 0.76), 44, vw - 44),
      y: clamp(r.top + r.height * rand(0.3, 0.7), 78, vh - 44)
    };
  }

  function shoveElement(el, dx, dy, rot, ms = 620) {
    if (!el || !document.body.contains(el) || isSafeZone()) return;
    let rec = messedElements.get(el);
    if (!rec) {
      rec = {
        x: 0,
        y: 0,
        r: 0,
        tr: el.style.transition || "",
        tl: el.style.translate || "",
        ro: el.style.rotate || "",
        lastBrush: -99
      };
      messedElements.set(el, rec);
    }
    rec.x = clamp(rec.x + dx, -105, 105);
    rec.y = clamp(rec.y + dy, -40, 40);
    rec.r = clamp(rec.r + rot, -8.5, 8.5);
    const ease = "cubic-bezier(.34,1.56,.64,1)";
    el.style.transition = `translate ${ms}ms ${ease}, rotate ${ms}ms ${ease}`;
    el.style.translate = `${f(rec.x)}px ${f(rec.y)}px`;
    el.style.rotate = `${f(rec.r)}deg`;
    updateHudState();
  }

  function restoreSingleElement(el) {
    const rec = messedElements.get(el);
    if (!rec) return;
    messedElements.delete(el);
    if (document.body.contains(el)) {
      const ease = "cubic-bezier(.22,1,.36,1)";
      el.style.transition = `translate 560ms ${ease}, rotate 560ms ${ease}`;
      el.style.translate = rec.tl || "";
      el.style.rotate = rec.ro || "";
      setTimeout(() => {
        if (!messedElements.has(el) && document.body.contains(el)) {
          el.style.transition = rec.tr || "";
          if (!rec.tl) el.style.removeProperty("translate");
          if (!rec.ro) el.style.removeProperty("rotate");
          if (!rec.tr) el.style.removeProperty("transition");
        }
      }, 620);
    }
    updateHudState();
  }

  function restoreAllMessedElements() {
    const entries = Array.from(messedElements.entries()).filter(([el]) => document.body.contains(el));
    entries.sort((a, b) => a[0].getBoundingClientRect().top - b[0].getBoundingClientRect().top);
    messedElements.clear();

    entries.forEach(([el, rec], i) => {
      setTimeout(() => {
        if (!document.body.contains(el)) return;
        const ease = "cubic-bezier(.22,1,.36,1)";
        el.style.transition = `translate 600ms ${ease}, rotate 600ms ${ease}`;
        el.style.translate = rec.tl || "";
        el.style.rotate = rec.ro || "";
        setTimeout(() => {
          if (!messedElements.has(el) && document.body.contains(el)) {
            el.style.transition = rec.tr || "";
            if (!rec.tl) el.style.removeProperty("translate");
            if (!rec.ro) el.style.removeProperty("rotate");
            if (!rec.tr) el.style.removeProperty("transition");
          }
        }, 680);
      }, i * 65);
    });
    updateHudState();
  }

  function spawnImpactRing(x, y) {
    const ring = document.createElement("div");
    ring.className = "geko-impact-ring";
    ring.style.left = `${f(x)}px`;
    ring.style.top = `${f(y)}px`;
    document.body.appendChild(ring);
    setTimeout(() => ring.remove(), 440);
  }

  function brushElementsUnderSnout(ageSec) {
    if (!roamRig || isSafeZone()) return;
    const emo = getEffectiveEmotion();
    if (emo !== "scatenato" && emo !== "giocoso") return;
    if (roamRig.speed < 44 * roamRig.S) return;

    const snout = roamRig.spine[0];
    const mult = emo === "scatenato" ? 1 : 0.45;
    for (const { el, r } of targetCache) {
      if (snout.x < r.left - 4 || snout.x > r.right + 4 || snout.y < r.top - 4 || snout.y > r.bottom + 4) continue;
      const rec = messedElements.get(el);
      if (rec && ageSec - rec.lastBrush < 1.15) continue;
      if (!rec && messedElements.size >= 16) continue;
      shoveElement(
        el,
        Math.cos(roamRig.heading) * rand(6, 16) * mult,
        (Math.sin(roamRig.heading) * rand(3, 8) + rand(-4, 4)) * mult,
        rand(-1.2, 1.2) * mult,
        420
      );
      const updated = messedElements.get(el);
      if (updated) updated.lastBrush = ageSec;
      break;
    }
  }

  /* ================= RIORDINO AUTONOMO ("BAMBINO SGRIDATO") ================= */
  function startAutonomousTidying() {
    if (mode !== "roaming" || !messedElements.size) return false;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const onScreen = [];
    const offScreen = [];

    messedElements.forEach((_, el) => {
      if (!document.body.contains(el)) {
        messedElements.delete(el);
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.bottom > 60 && r.top < vh - 20 && r.right > 10 && r.left < vw - 10) {
        onScreen.push(el);
      } else {
        offScreen.push(el);
      }
    });

    offScreen.forEach(el => restoreSingleElement(el));
    if (!onScreen.length) return false;

    brain.tidyQueue = onScreen;
    sayText(pick(BUILTIN_LINES.tidyStart), 2900);
    stepNextTidyTarget();
    return true;
  }

  function stepNextTidyTarget() {
    if (!roamRig) return;
    while (brain.tidyQueue.length) {
      const nextEl = brain.tidyQueue[0];
      if (!nextEl || !document.body.contains(nextEl) || !messedElements.has(nextEl)) {
        brain.tidyQueue.shift();
        continue;
      }
      const r = nextEl.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (r.bottom < 40 || r.top > vh - 10) {
        brain.tidyQueue.shift();
        restoreSingleElement(nextEl);
        continue;
      }
      brain.action = "tidy";
      brain.targetEl = nextEl;
      brain.tx = clamp(r.left + r.width * 0.5, 42, vw - 42);
      brain.ty = clamp(r.top + r.height * 0.5, 74, vh - 36);
      brain.speed = 0.92;
      brain.t = 0;
      brain.dur = 5.8;
      roamRig.yawT = 0;
      return;
    }
    brain.action = "pause";
    brain.t = 0;
    brain.dur = rand(1.6, 2.8);
    brain.targetEl = null;
  }

  /* ================= GESTIONE MOOD & HUD ================= */
  function setMood(nextMood, fromAuto = false) {
    const prevEffective = getEffectiveEmotion();
    if (!fromAuto) {
      if (!VALID_MOODS.includes(nextMood)) return;
      selectedMood = nextMood;
      moodMenuOpen = false;
      if (nextMood === "auto") {
        autoMoodTimer = rand(15, 24);
      } else {
        activeEmotion = nextMood;
      }
    } else {
      activeEmotion = nextMood;
    }

    const nowEffective = getEffectiveEmotion();
    updateHudState();

    if (mode !== "roaming" || brain.action === "home" || brain.action === "entering") return;

    if (nowEffective === "quieto" && messedElements.size > 0 && (prevEffective === "scatenato" || !fromAuto)) {
      if (startAutonomousTidying()) return;
    }

    if (brain.action !== "tidy") {
      decideNextRoamAction();
    }
  }

  function tickAutoMood(dt) {
    if (selectedMood !== "auto" || mode !== "roaming") return;
    if (brain.action === "tidy" || brain.action === "home") return;
    autoMoodTimer -= dt;
    if (autoMoodTimer <= 0) {
      autoCycleIdx = (autoCycleIdx + 1) % AUTO_CYCLE.length;
      const nextEmo = AUTO_CYCLE[autoCycleIdx];
      autoMoodTimer = nextEmo === "scatenato" ? rand(13, 20) : rand(17, 28);
      setMood(nextEmo, true);
    }
  }

  let hudRevealTimer = 0;
  let hudPulseTimer = 0;
  let hudHintShowTimer = 0;
  let hudHintHideTimer = 0;
  let moodSheetBackdropEl = null;
  let moodMenuEl = null;
  let moodSheetLocked = false;
  const DOCK_HINT_SESSION_KEY = "giparc_geko_dock_hint_seen";

  function dismissDockHint() {
    clearTimeout(hudHintShowTimer);
    clearTimeout(hudHintHideTimer);
    const hintEl = hudBarEl && hudBarEl.querySelector("#geko-dock-hint");
    if (hintEl) hintEl.classList.remove("is-visible");
  }

  function positionDesktopMoodMenu() {
    if (!moodMenuEl || !hudBarEl) return;
    if (window.innerWidth <= 780) {
      moodMenuEl.style.left = "";
      moodMenuEl.style.bottom = "";
      return;
    }
    const btn = hudBarEl.querySelector("#geko-mood-btn");
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    const menuW = Math.min(244, window.innerWidth - 24);
    const left = clamp(r.left, 12, Math.max(12, window.innerWidth - menuW - 12));
    const bottom = Math.max(70, window.innerHeight - r.top + 12);
    moodMenuEl.style.left = `${Math.round(left)}px`;
    moodMenuEl.style.bottom = `${Math.round(bottom)}px`;
  }

  function closeMoodMenu(fromPop = false) {
    if (!moodMenuOpen) return;
    moodMenuOpen = false;
    if (moodSheetBackdropEl) moodSheetBackdropEl.classList.remove("is-open");
    if (moodMenuEl) {
      moodMenuEl.classList.remove("is-open");
      moodMenuEl.style.transform = "";
    }
    if (moodSheetLocked && window.GiparcSheet) {
      window.GiparcSheet.unlockBody();
      moodSheetLocked = false;
    }
    if (window.GiparcSheet) {
      window.GiparcSheet.popOverlay("geko-mood-menu", fromPop);
    }
    updateHudState();
  }

  function removeHudBar() {
    clearTimeout(hudRevealTimer);
    clearTimeout(hudPulseTimer);
    clearTimeout(hudHintShowTimer);
    clearTimeout(hudHintHideTimer);
    closeMoodMenu(false);
    if (moodMenuEl) {
      moodMenuEl.remove();
      moodMenuEl = null;
    }
    if (moodSheetBackdropEl) {
      moodSheetBackdropEl.remove();
      moodSheetBackdropEl = null;
    }
    if (hudBarEl) {
      hudBarEl.remove();
      hudBarEl = null;
    }
  }

  function updateHudState() {
    if (!hudBarEl) return;
    const safe = isSafeZone();
    const eff = getEffectiveEmotion();
    const def = MOOD_DEFS[selectedMood] || MOOD_DEFS.auto;
    const effDef = MOOD_DEFS[eff] || MOOD_DEFS.curioso;

    const dotEl = hudBarEl.querySelector("#geko-mood-dot");
    const labelEl = hudBarEl.querySelector("#geko-mood-label");
    const countBadge = hudBarEl.querySelector("#geko-mess-badge");
    const isMobile = window.innerWidth <= 780;

    if (dotEl) dotEl.style.background = safe ? MOOD_DEFS.curioso.dot : effDef.dot;
    if (labelEl) {
      if (safe) {
        labelEl.textContent = selectedMood === "quieto" ? "Quieto" : "Compagnia";
      } else if (selectedMood === "auto") {
        labelEl.textContent = isMobile ? effDef.label : `Auto · ${effDef.label}`;
      } else {
        labelEl.textContent = def.label;
      }
    }
    if (moodMenuEl) {
      if (moodMenuOpen && !isMobile) positionDesktopMoodMenu();
      moodMenuEl.classList.toggle("is-open", moodMenuOpen);
      moodMenuEl.querySelectorAll("[data-geko-mood]").forEach(btn => {
        const m = btn.getAttribute("data-geko-mood");
        btn.classList.toggle("is-active", m === selectedMood);
      });
    }
    if (moodSheetBackdropEl) {
      moodSheetBackdropEl.classList.toggle("is-open", moodMenuOpen && isMobile);
    }
    if (countBadge) {
      const n = messedElements.size;
      countBadge.textContent = n > 0 ? String(n) : "";
      countBadge.style.display = n > 0 ? "inline-flex" : "none";
    }
  }

  function showHudBar() {
    removeHudBar();

    moodSheetBackdropEl = document.createElement("div");
    moodSheetBackdropEl.className = "geko-mood-sheet-backdrop";
    moodSheetBackdropEl.setAttribute("data-gecko-ignore", "1");
    moodSheetBackdropEl.addEventListener("click", () => closeMoodMenu(false));
    document.body.appendChild(moodSheetBackdropEl);

    const optionsHTML = VALID_MOODS.map(k => {
      const m = MOOD_DEFS[k];
      return `
        <button type="button" class="geko-mood-opt ${k === selectedMood ? "is-active" : ""}" data-geko-mood="${k}">
          <span class="geko-mood-opt-dot" style="background:${m.dot}"></span>
          <span class="geko-mood-opt-text">
            <strong>${esc(m.label)}</strong>
            <small>${esc(m.desc)}</small>
          </span>
        </button>
      `;
    }).join("");

    // Portal diretto su document.body (z-index 1136 > backdrop 1134) così su mobile non resta mai intrappolato dentro il transform del dock!
    moodMenuEl = document.createElement("div");
    moodMenuEl.className = "geko-mood-menu";
    moodMenuEl.id = "geko-mood-menu";
    moodMenuEl.setAttribute("role", "menu");
    moodMenuEl.setAttribute("data-gecko-ignore", "1");
    moodMenuEl.innerHTML = `
      <div class="geko-mood-sheet-head">
        <div class="geko-mood-sheet-handle" aria-hidden="true"></div>
        <div class="geko-mood-sheet-title">
          <span>Umore del Geko</span>
          <button type="button" class="score-close-btn" id="geko-mood-close-btn" aria-label="Chiudi">×</button>
        </div>
      </div>
      ${optionsHTML}
    `;
    document.body.appendChild(moodMenuEl);

    hudBarEl = document.createElement("div");
    hudBarEl.className = "geko-hud-bar";
    hudBarEl.setAttribute("data-gecko-ignore", "1");

    const isTouchUi = (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) || window.innerWidth <= 780;
    const hintText = isTouchUi
      ? "Cambia mood qui sotto · doppio tap sul Geko per farlo tornare"
      : "Cambia mood qui sotto · doppio click sul Geko per farlo tornare";

    let shouldShowHint = false;
    try {
      shouldShowHint = !sessionStorage.getItem(DOCK_HINT_SESSION_KEY);
    } catch (_) {
      shouldShowHint = false;
    }

    hudBarEl.innerHTML = `
      ${shouldShowHint ? `<div class="geko-dock-hint" id="geko-dock-hint" role="status">${esc(hintText)}</div>` : ""}
      <div class="geko-dock-shell" role="toolbar" aria-label="Controlli Geko">
        <div class="geko-mood-wrap">
          <button type="button" class="geko-dock-btn" id="geko-mood-btn" title="Cambia umore del Geko" aria-haspopup="menu">
            <span class="geko-hud-dot" id="geko-mood-dot" aria-hidden="true"></span>
            <span class="geko-dock-prefix">Mood:</span>
            <span id="geko-mood-label">Auto</span>
            <span class="geko-mood-caret notranslate" aria-hidden="true">▾</span>
          </button>
        </div>
        <span class="geko-dock-sep" aria-hidden="true"></span>
        <button type="button" class="geko-dock-btn is-restore" id="geko-restore-btn" title="Rimetti a posto e richiama il Geko">
          <span class="notranslate" aria-hidden="true">↺</span>
          <span>Rimetti a posto</span>
          <span class="geko-mess-badge notranslate" id="geko-mess-badge" style="display:none;"></span>
        </button>
      </div>
    `;

    if (moodMenuEl && window.GiparcSheet && typeof window.GiparcSheet.attachDrag === "function") {
      window.GiparcSheet.attachDrag(moodMenuEl, {
        headerSelector: ".geko-mood-sheet-head",
        onClose: () => closeMoodMenu(false),
        enabled: () => window.innerWidth <= 780 && moodMenuOpen
      });
    }

    moodMenuEl.querySelector("#geko-mood-close-btn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      closeMoodMenu(false);
    });

    hudBarEl.querySelector("#geko-mood-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      dismissDockHint();
      if (moodMenuOpen) {
        closeMoodMenu(false);
      } else {
        moodMenuOpen = true;
        if (window.innerWidth <= 780 && window.GiparcSheet) {
          if (!moodSheetLocked) {
            window.GiparcSheet.lockBody();
            moodSheetLocked = true;
          }
          window.GiparcSheet.pushOverlay("geko-mood-menu", (fromPop) => closeMoodMenu(fromPop));
        } else {
          positionDesktopMoodMenu();
        }
        updateHudState();
      }
    });

    moodMenuEl.querySelectorAll("[data-geko-mood]").forEach(btn => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        dismissDockHint();
        setMood(btn.getAttribute("data-geko-mood"), false);
        closeMoodMenu(false);
      });
    });

    hudBarEl.querySelector("#geko-restore-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      dismissDockHint();
      closeMoodMenu(false);
      sendHome(true);
    });

    document.body.appendChild(hudBarEl);
    updateHudState();

    // Coreografia di ingresso in 2 tempi: il Geko parte subito, il dock sale dopo 500ms con un singolo accento periferico
    hudRevealTimer = setTimeout(() => {
      if (!hudBarEl) return;
      hudBarEl.classList.add("is-entered");
      hudPulseTimer = setTimeout(() => {
        if (hudBarEl) hudBarEl.classList.add("is-pulse");
      }, 220);

      if (shouldShowHint) {
        try { sessionStorage.setItem(DOCK_HINT_SESSION_KEY, "1"); } catch (_) {}
        hudHintShowTimer = setTimeout(() => {
          const h = hudBarEl && hudBarEl.querySelector("#geko-dock-hint");
          if (h) h.classList.add("is-visible");
          hudHintHideTimer = setTimeout(dismissDockHint, 4200);
        }, 180);
      }
    }, reducedMotion ? 20 : 500);
  }

  /* ================= DECISIONI CERVELLO PER I 4 MOOD ================= */
  let roamAgeSec = 0;

  function randomScreenSpot(preferMargins = false) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const padX = clamp(vw * 0.08, 36, 90);
    const padY = 82;
    if (preferMargins) {
      const side = Math.random();
      if (side < 0.45) {
        return { x: rand(34, Math.min(140, vw * 0.25)), y: rand(padY, vh - 70) };
      }
      if (side < 0.9) {
        return { x: rand(Math.max(vw - 140, vw * 0.75), vw - 34), y: rand(padY, vh - 70) };
      }
      return { x: rand(padX, vw - padX), y: rand(padY, Math.min(170, vh * 0.28)) };
    }
    const cur = roamRig ? roamRig.pos : { x: vw / 2, y: vh / 2 };
    let x = vw / 2, y = vh / 2, tries = 0;
    do {
      x = rand(padX, vw - padX);
      y = rand(padY, vh - 68);
    } while (Math.hypot(x - cur.x, y - cur.y) < Math.min(vw, vh) * 0.26 && ++tries < 6);
    return { x, y };
  }

  function enterPause(dur) {
    brain.action = "pause";
    brain.t = 0;
    brain.dur = dur;
    brain.lookT = 0;
    brain.targetEl = null;
    brain.after = null;
    if (roamRig) {
      const emo = getEffectiveEmotion();
      if (Math.random() < (emo === "curioso" ? 0.72 : 0.42)) roamRig.tongueT = 0.46;
      if (emo === "giocoso" || emo === "scatenato") {
        if (Math.random() < 0.42) roamRig.kick = pick([-1, 1]);
      }
    }
  }

  function decideNextRoamAction() {
    if (!roamRig) return;
    const emo = getEffectiveEmotion();
    const now = performance.now();
    const hasRecentPtr = pointer.active && (now - pointer.lastMove) < 4800;
    const roll = Math.random();

    if (emo === "quieto") {
      if (messedElements.size > 0 && !isSafeZone()) {
        if (startAutonomousTidying()) return;
      }
      if (roll < 0.52) {
        const s = randomScreenSpot(true);
        brain.action = "go";
        brain.tx = s.x;
        brain.ty = s.y;
        brain.speed = 0.50; // passo lento e rilassato
        brain.dur = 6.2;
        brain.t = 0;
        brain.after = () => maybeChatter(0.12);
        roamRig.yawT = 0;
        return;
      }
      enterPause(rand(2.4, 4.4));
      return;
    }

    if (emo === "curioso") {
      const hasPtr = pointer.active && (now - pointer.lastMove) < 7500;
      if (hasPtr && !isFullscreenViewerOpen()) {
        brain.action = "followCursor";
        brain.speed = 0.94;
        brain.t = 0;
        brain.dur = 6.5;
        roamRig.yawT = 0;
        return;
      }
      if (roll < 0.58 && !isFullscreenViewerOpen()) {
        const t = pickInspectOrChaosTarget(false);
        if (t) {
          brain.action = "go";
          brain.tx = t.x;
          brain.ty = t.y;
          brain.speed = 0.88; // camminata esplorativa chiara e cadenzata
          brain.dur = 5.0;
          brain.t = 0;
          brain.after = () => {
            if (roamRig) {
              roamRig.tongueT = 0.46;
              roamRig.yawT = rand(-0.62, 0.62);
            }
            maybeChatter(0.28);
          };
          return;
        }
      }
      const s = randomScreenSpot(isSafeZone());
      brain.action = "go";
      brain.tx = s.x;
      brain.ty = s.y;
      brain.speed = 0.88;
      brain.dur = 5.0;
      brain.t = 0;
      brain.after = () => maybeChatter(0.22);
      return;
    }

    if (emo === "giocoso") {
      if (hasRecentPtr && roll < 0.48) {
        brain.action = "chase";
        brain.speed = 1.35; // scatto vivace ma con falcata leggibile
        brain.t = 0;
        brain.dur = rand(2.2, 3.6);
        roamRig.yawT = 0;
        return;
      }
      if (roll < 0.86) {
        const s = randomScreenSpot(false);
        brain.action = "go";
        brain.tx = s.x;
        brain.ty = s.y;
        brain.speed = 1.38;
        brain.t = 0;
        brain.dur = 4.0;
        brain.after = () => {
          if (roamRig) roamRig.kick = pick([-1, 1]);
          maybeChatter(0.38);
        };
        return;
      }
      enterPause(rand(0.7, 1.5));
      return;
    }

    // emo === "scatenato"
    if (!isSafeZone() && roll < 0.62 && messedElements.size < 12) {
      const t = pickInspectOrChaosTarget(true);
      if (t) {
        brain.action = "pounce";
        brain.targetEl = t.el;
        brain.tx = t.x;
        brain.ty = t.y;
        brain.speed = 1.62; // chiaramente più veloce di Giocoso, ma ancora fluido!
        brain.t = 0;
        brain.dur = 4.2;
        roamRig.yawT = 0;
        return;
      }
    }
    if (hasRecentPtr && roll < 0.80) {
      brain.action = "chase";
      brain.speed = 1.65;
      brain.t = 0;
      brain.dur = rand(2.0, 3.2);
      return;
    }
    const s = randomScreenSpot(false);
    brain.action = "go";
    brain.tx = s.x;
    brain.ty = s.y;
    brain.speed = 1.65;
    brain.t = 0;
    brain.dur = 3.8;
    brain.after = () => maybeChatter(0.5);
  }

  /* ================= EMERGE / RETREAT HERO (IDLE SILENZIOSO + SYNC LOGO) ================= */
  function ensureHeroStage(slotEl) {
    bindHeroLogoLink(slotEl);
    if (heroStageEl && heroSlotEl === slotEl && document.body.contains(heroStageEl)) {
      return;
    }
    if (heroStageEl) heroStageEl.remove();
    heroSlotEl = slotEl;
    heroStageEl = document.createElement("div");
    heroStageEl.className = "geko-hero-stage";
    heroStageEl.setAttribute("aria-label", "Geko GIP-ARC");

    heroSvgEl = mk("svg", {
      class: "geko-live-svg geko-hero-svg",
      "aria-hidden": "true"
    }, heroStageEl);

    const S = getHeroScale();
    heroRig = new Rig(S);
    heroView = new View(heroSvgEl, S);

    const rootG = heroView.root;

    // Desktop hover sul Geko -> linguetta discreta + scritta GIP-ARC si anima insieme!
    rootG.addEventListener("mouseenter", () => {
      if (mode === "basking" || mode === "emerging") {
        setHeroLogoLinked(true);
        flickIdleTongue();
      }
    });
    rootG.addEventListener("mouseleave", () => {
      setHeroLogoLinked(false);
    });

    // Singolo click sul Geko in Hero -> blocca eventuale click sotto e fa linguetta (zero fumetti!)
    rootG.addEventListener("click", (e) => {
      if (mode !== "basking" && mode !== "emerging") return;
      e.preventDefault();
      e.stopPropagation();
      flickIdleTongue();
    });

    // Doppio clic desktop -> sveglia Easter Egg
    rootG.addEventListener("dblclick", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (mode === "basking" || mode === "emerging") {
        startRoaming();
      }
    });

    // Mobile: 1 tap -> linguetta + anima scritta GIP-ARC; 2 tap -> sveglia Easter Egg
    rootG.addEventListener("touchend", (e) => {
      if (mode !== "basking" && mode !== "emerging") return;
      const touch = e.changedTouches && e.changedTouches[0];
      if (!touch) return;
      e.preventDefault();
      e.stopPropagation();
      const now = performance.now();
      const dtTap = now - lastTapTime;
      const dist = Math.hypot(touch.clientX - lastTapX, touch.clientY - lastTapY);
      if (dtTap > 0 && dtTap < 340 && dist < 34) {
        lastTapTime = 0;
        startRoaming();
      } else {
        lastTapTime = now;
        lastTapX = touch.clientX;
        lastTapY = touch.clientY;
        flickIdleTongue();
        pulseHeroLogoMobile(680);
      }
    }, { passive: false });

    heroSlotEl.appendChild(heroStageEl);
  }

  function startEmerge() {
    if (!heroRig || !heroView || mode === "roaming") return;
    const a = getHeroAnchors();
    if (!a) return;

    hideThought();
    const S = getHeroScale();
    heroRig.setScale(S);
    heroSvgEl.style.opacity = "1";
    heroStageEl.classList.remove("is-tucked");

    if (reducedMotion) {
      mode = "basking";
      applyHeroClip(false);
      heroRig.placeCurled(a.baskX, a.baskY, -113 * Math.PI / 180);
      heroView.draw(heroRig.pose());
      return;
    }

    mode = "emerging";
    heroPhaseT = 0;
    applyHeroClip(true, a.cClipX);
    heroRig.place(a.hideX, a.hideY, 0.08);
    heroView.draw(heroRig.pose());
    ensureLoop();
  }

  function startRetreat() {
    if (!heroRig || !heroView || mode === "roaming" || mode === "hidden" || mode === "retreating") return;
    hideThought();
    setHeroLogoLinked(false);
    const a = getHeroAnchors();
    if (!a || reducedMotion) {
      mode = "hidden";
      if (heroSvgEl) heroSvgEl.style.opacity = "0";
      if (heroStageEl) heroStageEl.classList.add("is-tucked");
      return;
    }

    mode = "retreating";
    heroPhaseT = 0;
    applyHeroClip(true, a.cClipX);
    ensureLoop();
  }

  /* ================= ROAMING OVERLAY: CLICK-BLOCKING SELETTIVO, WAKE, POKE, HOME ================= */
  function ensureRoamLayer() {
    if (roamLayerEl && document.body.contains(roamLayerEl)) return roamLayerEl;
    roamLayerEl = document.createElement("div");
    roamLayerEl.className = "geko-roam-layer";
    roamLayerEl.setAttribute("aria-hidden", "true");
    roamSvgEl = mk("svg", { class: "geko-live-svg geko-roam-svg" }, roamLayerEl);
    const S = getRoamScale();
    roamRig = new Rig(S);
    roamView = new View(roamSvgEl, S);

    // Eventi legati DIRETTAMENTE alla sagoma del Geko sveglio:
    // intercettano click/tap SOLO quando clicchi sul Geko e impediscono di aprire link/card sottostanti!
    const rootG = roamView.root;

    rootG.addEventListener("pointerdown", (e) => {
      if (mode !== "roaming") return;
      e.stopPropagation();
    });

    rootG.addEventListener("mousedown", (e) => {
      if (mode !== "roaming") return;
      e.preventDefault();
      e.stopPropagation();
    });

    rootG.addEventListener("click", (e) => {
      if (mode !== "roaming") return;
      e.preventDefault();
      e.stopPropagation();
      if (e.detail < 2) {
        pokeRoamGeko();
      }
    });

    rootG.addEventListener("dblclick", (e) => {
      if (mode !== "roaming") return;
      e.preventDefault();
      e.stopPropagation();
      sendHome(true);
    });

    rootG.addEventListener("touchend", (e) => {
      if (mode !== "roaming") return;
      const touch = e.changedTouches && e.changedTouches[0];
      if (!touch) return;
      e.preventDefault();
      e.stopPropagation();
      const now = performance.now();
      const dtTap = now - lastTapTime;
      const dist = Math.hypot(touch.clientX - lastTapX, touch.clientY - lastTapY);
      if (dtTap > 0 && dtTap < 340 && dist < 38) {
        lastTapTime = 0;
        sendHome(true);
      } else {
        lastTapTime = now;
        lastTapX = touch.clientX;
        lastTapY = touch.clientY;
        pokeRoamGeko();
      }
    }, { passive: false });

    document.body.appendChild(roamLayerEl);
    return roamLayerEl;
  }

  function pokeRoamGeko() {
    if (mode !== "roaming" || !roamRig || brain.action === "home") return;
    roamRig.kick = pick([-1, 1]);
    roamRig.tongueT = 0.46;
    sayText(pick(BUILTIN_LINES.reactions), 2300);
    spawnSvgStream(3);
  }

  function startRoaming() {
    if (mode === "roaming") return;
    clearTimeout(emergeDelayTimer);
    setHeroLogoLinked(false);

    const S = getRoamScale();
    ensureRoamLayer();
    roamRig.setScale(S);

    let startX = window.innerWidth * 0.5;
    let startY = window.innerHeight * 0.32;
    let startHeading = -113 * Math.PI / 180;

    const a = getHeroAnchors();
    if (a && heroRig && heroStageEl) {
      const stageR = heroStageEl.getBoundingClientRect();
      startX = stageR.left + heroRig.spine[HEAD].x;
      startY = stageR.top + heroRig.spine[HEAD].y;
      startHeading = heroRig.heading;
    }

    if (heroSvgEl) heroSvgEl.style.opacity = "0";
    if (heroStageEl) heroStageEl.classList.add("is-tucked");

    selectedMood = VALID_MOODS.includes(cfg.defaultMood) ? cfg.defaultMood : "auto";
    autoCycleIdx = 0;
    activeEmotion = selectedMood === "auto" ? AUTO_CYCLE[0] : selectedMood;
    autoMoodTimer = rand(15, 24);
    roamAgeSec = 0;

    roamRig.placeCurled(startX, startY, startHeading);
    brain.popT = 0;
    roamLayerEl.style.clipPath = "none";

    mode = "roaming";
    syncBrandAwakeClass(true); // La scritta GIP-ARC rimane animata finché il Geko è in giro!
    scanTargets();
    showHudBar();
    sayText(pick(BUILTIN_LINES.greetings), 2600);
    spawnSvgStream(3);
    decideNextRoamAction();
    ensureLoop();
  }

  function sendHome(restoreLayout = true) {
    if (mode !== "roaming" || !roamRig) return;
    dismissDockHint();
    closeMoodMenu(false);
    if (brain.action === "home") {
      finishRoamingImmediate();
      return;
    }

    if (restoreLayout && messedElements.size > 0) {
      restoreAllMessedElements();
    } else if (!restoreLayout) {
      messedElements.clear();
    }

    sayText(pick(BUILTIN_LINES.goodbyes), 2100);
    brain.action = "home";
    brain.tidyQueue = [];
    brain.targetEl = null;
    brain.t = 0;
    brain.dur = 4.6;
    roamRig.yawT = 0;

    const liveSlot = document.getElementById("hero-logo-slot");
    const isMobileVp = window.innerWidth <= 780;
    const heroVisible =
      !isMobileVp &&
      currentRoute === "archivio" &&
      liveSlot &&
      !liveSlot.classList.contains("is-hidden") &&
      window.scrollY <= 64;

    if (heroVisible) {
      ensureHeroStage(liveSlot);
      if (heroSvgEl) heroSvgEl.style.opacity = "0";
      const a = getHeroAnchors();
      if (a) {
        const stageR = heroStageEl.getBoundingClientRect();
        brain.homeTarget = {
          approachX: a.baskViewportX,
          approachY: a.baskViewportY,
          apertureX: stageR.left + a.apertureX,
          apertureY: stageR.top + a.apertureY,
          underX: a.hideViewportX,
          underY: a.hideViewportY,
          clipX: a.cClipViewportX,
          phase: "approach",
          toHeroC: true
        };
        return;
      }
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 175 * roamRig.S;
    const goLeft = roamRig.pos.x < vw * 0.5;
    brain.homeTarget = {
      underX: goLeft ? -margin : vw + margin,
      underY: clamp(roamRig.pos.y, 80, vh - 80),
      phase: "exit",
      toHeroC: false
    };
  }

  function finishRoamingImmediate() {
    const returnedToHeroC = Boolean(brain.homeTarget && brain.homeTarget.toHeroC);
    mode = "hidden";
    syncBrandAwakeClass(false);
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    clearTimeout(followEntryTimer);
    hideThought();
    removeHudBar();

    if (roamLayerEl) {
      roamLayerEl.remove();
      roamLayerEl = null;
      roamSvgEl = null;
      roamRig = null;
      roamView = null;
    }

    const liveSlot = document.getElementById("hero-logo-slot");
    if (currentRoute === "archivio" && liveSlot) {
      ensureHeroStage(liveSlot);
      if (window.scrollY <= 48 && !liveSlot.classList.contains("is-hidden")) {
        clearTimeout(emergeDelayTimer);
        emergeDelayTimer = setTimeout(() => {
          if (mode !== "roaming" && currentRoute === "archivio" && window.scrollY <= 48) {
            startEmerge();
          }
        }, returnedToHeroC ? 360 : 120);
      } else {
        if (heroSvgEl) heroSvgEl.style.opacity = "0";
        if (heroStageEl) heroStageEl.classList.add("is-tucked");
      }
    }
  }

  function stopRoaming(restoreLayout = true) {
    if (mode !== "roaming") return;
    if (restoreLayout) {
      restoreAllMessedElements();
    } else {
      messedElements.clear();
    }
    finishRoamingImmediate();
  }

  /* ================= INGRESSO CROSS-SEZIONE (SINISTRA / DESTRA / BASSO) ================= */
  function enterFromEdge(side) {
    if (mode !== "roaming" || !roamRig) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const S = roamRig.S;
    const entryY = clamp(roamRig.pos.y || vh * 0.34, 110, vh - 110);

    if (roamLayerEl) {
      roamLayerEl.style.opacity = "1";
      roamLayerEl.style.clipPath = "none";
    }

    if (side === "left") {
      roamRig.place(-95 * S, entryY, 0);
      brain.tx = Math.min(vw * 0.32, 260);
      brain.ty = clamp(entryY + rand(-55, 55), 95, vh - 85);
    } else if (side === "right") {
      roamRig.place(vw + 95 * S, entryY, Math.PI);
      brain.tx = Math.max(vw * 0.68, vw - 260);
      brain.ty = clamp(entryY + rand(-55, 55), 95, vh - 85);
    } else {
      const entryX = clamp(roamRig.pos.x || vw * 0.5, 90, vw - 90);
      roamRig.place(entryX, vh + 95 * S, -Math.PI / 2);
      brain.tx = clamp(entryX + rand(-90, 90), 80, vw - 80);
      brain.ty = clamp(vh * 0.62, 150, vh - 110);
    }

    brain.action = "entering";
    brain.speed = 1.45;
    brain.t = 0;
    brain.dur = 2.8;
    scanTargets();
    updateHudState();
    ensureLoop();
  }

  /* ================= LOOP PRINCIPALE 60FPS ================= */
  function tick(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.04, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;

    /* ---- 1. MODALITÀ HERO (IDLE SILENZIOSO ACCANTO ALLA "C") ---- */
    if (mode === "emerging" || mode === "basking" || mode === "retreating") {
      if (!heroRig || !heroView || !heroStageEl) {
        rafId = 0;
        return;
      }
      const a = getHeroAnchors();
      if (!a) {
        rafId = 0;
        return;
      }
      heroRig.setScale(getHeroScale());

      if (pointer.active && (performance.now() - pointer.lastMove) < 4000) {
        const stageR = heroStageEl.getBoundingClientRect();
        const hx = stageR.left + heroRig.spine[1].x;
        const hy = stageR.top + heroRig.spine[1].y;
        heroRig.gazeAngle = Math.atan2(pointer.y - hy, pointer.x - hx);
      } else {
        heroRig.gazeAngle = null;
      }

      if (mode === "emerging") {
        heroPhaseT += dt;
        const S = heroRig.S;
        const emergeDur = 1.38;
        const uRaw = clamp(heroPhaseT / emergeDur, 0, 1);

        // Traiettoria Bézier cubica morbida dall'interno della "C" fino al punto di riposo
        const p0x = a.hideX, p0y = a.hideY;
        const p1x = a.apertureX + 26 * S, p1y = a.apertureY + 5 * S;
        const p2x = a.baskX + 20 * S, p2y = a.baskY + 18 * S;
        const p3x = a.baskX, p3y = a.baskY;

        const evalArc = (t) => {
          const mt = 1 - t;
          const mt2 = mt * mt;
          const t2 = t * t;
          return {
            x: mt2 * mt * p0x + 3 * mt2 * t * p1x + 3 * mt * t2 * p2x + t2 * t * p3x,
            y: mt2 * mt * p0y + 3 * mt2 * t * p1y + 3 * mt * t2 * p2y + t2 * t * p3y
          };
        };

        const allClearOfC = heroRig.spine.every(pt => pt.x > a.cRightX + 2);
        applyHeroClip(!allClearOfC, a.cClipX);

        const distFinal = Math.hypot(a.baskX - heroRig.pos.x, a.baskY - heroRig.pos.y);
        if (uRaw < 0.96 && distFinal > 6 * S) {
          const lookT = Math.min(1, easeInOut(uRaw) + 0.10);
          const targetPt = evalArc(lookT);
          // Velocità fluida e naturale: decelera dolcemente avvicinandosi al punto di riposo
          const spd = 0.72 + 0.24 * Math.sin(uRaw * Math.PI);
          heroRig.step(dt, { x: targetPt.x, y: targetPt.y, speed: spd });
        } else {
          heroRig.relaxToBask(dt, a.baskX, a.baskY, -113 * Math.PI / 180);
          if (heroPhaseT > emergeDur + 0.65) {
            mode = "basking";
            applyHeroClip(false);
          }
        }
        heroView.draw(heroRig.pose());
      } else if (mode === "basking") {
        applyHeroClip(false);
        heroRig.relaxToBask(dt, a.baskX, a.baskY, -113 * Math.PI / 180);
        heroView.draw(heroRig.pose());
      } else if (mode === "retreating") {
        heroPhaseT += dt;
        const S = heroRig.S;
        applyHeroClip(true, a.cClipX);
        // Curva fluida unica verso l'interno della "C" senza sterzate brusche
        const u = clamp(heroPhaseT / 1.05, 0, 1);
        const targetX = lerp(a.apertureX, a.hideX - 54 * S, easeInOut(u));
        const targetY = lerp(a.apertureY, a.hideY, easeInOut(u));
        heroRig.step(dt, { x: targetX, y: targetY, speed: 1.18 });
        heroView.draw(heroRig.pose());

        const allUnderC = heroRig.spine.every(pt => pt.x < a.cClipX - 2);
        if (allUnderC || heroPhaseT > 1.45) {
          mode = "hidden";
          heroSvgEl.style.opacity = "0";
          heroStageEl.classList.add("is-tucked");
          rafId = 0;
          return;
        }
      }

      rafId = requestAnimationFrame(tick);
      return;
    }

    /* ---- 2. MODALITÀ ROAMING (EASTER EGG SVEGLIO) ---- */
    if (mode === "roaming") {
      if (!roamRig || !roamView) {
        rafId = 0;
        return;
      }

      roamAgeSec += dt;
      roamRig.setScale(getRoamScale());
      brain.popT = Math.min(1, brain.popT + dt / 0.52);
      scanTimer += dt;
      if (scanTimer > 0.55) scanTargets();

      tickAutoMood(dt);
      updateHudState();

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const S = roamRig.S;
      const margin = 28 * S;

      if (pointer.active && (performance.now() - pointer.lastMove) < 5000) {
        roamRig.gazeAngle = Math.atan2(pointer.y - roamRig.spine[1].y, pointer.x - roamRig.spine[1].x);
      } else {
        roamRig.gazeAngle = null;
      }

      let stepTarget = null;
      brain.t += dt;

      if (brain.action === "home") {
        roamRig.bounds = null;
        const ht = brain.homeTarget;
        if (!ht) {
          finishRoamingImmediate();
          return;
        }
        if (ht.toHeroC && ht.phase === "approach") {
          const apX = typeof ht.apertureX === "number" ? ht.apertureX : ht.approachX;
          const apY = typeof ht.apertureY === "number" ? ht.apertureY : ht.approachY;
          const d = Math.hypot(apX - roamRig.pos.x, apY - roamRig.pos.y);
          stepTarget = { x: apX, y: apY, speed: 1.24 };
          // Attiva il clip sulla "C" appena il muso si avvicina all'apertura, mantenendo lo STESSO scheletro FABRIK continuo (zero scatti/zoom!)
          if (d < 44 * S || brain.t > 2.6) {
            ht.phase = "tuck";
            brain.t = 0;
            if (roamLayerEl) {
              roamLayerEl.style.clipPath = `inset(0px 0px 0px ${f(ht.clipX)}px)`;
            }
          }
        } else if (ht.toHeroC && ht.phase === "tuck") {
          stepTarget = { x: ht.underX - 58 * S, y: ht.underY, speed: 1.20 };
          const allUnder = roamRig.spine.every(pt => pt.x < ht.clipX - 2);
          if (allUnder || brain.t > 1.65) {
            finishRoamingImmediate();
            return;
          }
        } else {
          stepTarget = { x: ht.underX, y: ht.underY, speed: 1.32 };
          const allOut = roamRig.spine.every(pt => pt.x < -12 || pt.x > vw + 12 || pt.y < -12 || pt.y > vh + 12);
          if (allOut || brain.t > 2.7) {
            finishRoamingImmediate();
            return;
          }
        }
      } else if (brain.action === "entering") {
        roamRig.bounds = null;
        const d = Math.hypot(brain.tx - roamRig.pos.x, brain.ty - roamRig.pos.y);
        stepTarget = { x: brain.tx, y: brain.ty, speed: brain.speed };
        if (d < 22 * S || brain.t >= brain.dur) {
          maybeChatter(0.45);
          decideNextRoamAction();
        }
      } else if (brain.action === "tidy") {
        roamRig.bounds = { x0: margin, y0: 66, x1: vw - margin, y1: vh - margin };
        const el = brain.targetEl;
        if (!el || !document.body.contains(el) || !messedElements.has(el)) {
          stepNextTidyTarget();
        } else {
          const r = el.getBoundingClientRect();
          brain.tx = clamp(r.left + r.width * 0.5, 42, vw - 42);
          brain.ty = clamp(r.top + r.height * 0.5, 72, vh - 36);
          const d = Math.hypot(brain.tx - roamRig.pos.x, brain.ty - roamRig.pos.y);
          if (d < 26 * S || brain.t >= brain.dur) {
            brain.tidyQueue.shift();
            restoreSingleElement(el);
            roamRig.tongueT = 0.46;
            roamRig.yawT = rand(-0.4, 0.4);
            if (Math.random() < 0.38) sayText(pick(BUILTIN_LINES.tidyStep), 1900);
            brain.action = "pause";
            brain.t = 0;
            brain.dur = 0.45;
            brain.after = () => stepNextTidyTarget();
          } else {
            stepTarget = { x: brain.tx, y: brain.ty, speed: 0.96 };
          }
        }
      } else if (brain.action === "pounce") {
        roamRig.bounds = { x0: margin, y0: 66, x1: vw - margin, y1: vh - margin };
        if (isSafeZone()) {
          decideNextRoamAction();
        } else {
          const d = Math.hypot(brain.tx - roamRig.pos.x, brain.ty - roamRig.pos.y);
          stepTarget = { x: brain.tx, y: brain.ty, speed: brain.speed };
          if (d < 22 * S || brain.t >= brain.dur) {
            if (brain.targetEl && document.body.contains(brain.targetEl)) {
              const h = roamRig.heading;
              shoveElement(
                brain.targetEl,
                Math.cos(h) * rand(36, 82),
                Math.sin(h) * rand(12, 32) + rand(-12, 12),
                rand(-5.2, 5.2),
                640
              );
              spawnImpactRing(roamRig.spine[0].x, roamRig.spine[0].y);
              roamRig.kick = pick([-1, 1]);
              maybeChatter(0.68);
            }
            enterPause(rand(0.75, 1.45));
          }
        }
      } else if (brain.action === "followCursor") {
        roamRig.bounds = { x0: margin, y0: 66, x1: vw - margin, y1: vh - margin };
        const ptrFresh = pointer.active && (performance.now() - pointer.lastMove) < 7500;
        if (!ptrFresh || getEffectiveEmotion() !== "curioso" || isFullscreenViewerOpen()) {
          decideNextRoamAction();
        } else {
          const tx = clamp(pointer.x, margin, vw - margin);
          const ty = clamp(pointer.y, 70, vh - margin);
          const snout = roamRig.spine[0];
          const dSnout = Math.hypot(tx - snout.x, ty - snout.y);
          if (dSnout > 62 * S) {
            stepTarget = { x: tx, y: ty, speed: 0.94 };
          } else {
            // Si ferma a ~55-62px dal cursore guardandolo e annusandolo con la linguetta!
            const lookErr = angDiff(roamRig.heading, Math.atan2(ty - roamRig.pos.y, tx - roamRig.pos.x));
            roamRig.yawT = clamp(lookErr, -0.75, 0.75);
            if (roamRig.tongueT <= 0 && Math.random() < dt * 0.95) {
              roamRig.tongueT = 0.46;
            }
          }
        }
      } else if (brain.action === "chase") {
        roamRig.bounds = { x0: margin, y0: 66, x1: vw - margin, y1: vh - margin };
        const tx = clamp(pointer.x, margin, vw - margin);
        const ty = clamp(pointer.y, 70, vh - margin);
        const d = Math.hypot(tx - roamRig.pos.x, ty - roamRig.pos.y);
        if (d < 32 * S || brain.t >= brain.dur) {
          roamRig.tongueT = 0.46;
          maybeChatter(0.32);
          enterPause(rand(0.6, 1.3));
        } else {
          stepTarget = { x: tx, y: ty, speed: brain.speed };
        }
      } else if (brain.action === "go") {
        roamRig.bounds = { x0: margin, y0: 66, x1: vw - margin, y1: vh - margin };
        if (getEffectiveEmotion() === "curioso" && pointer.active && (performance.now() - pointer.lastMove) < 800 && !isFullscreenViewerOpen()) {
          brain.action = "followCursor";
          brain.t = 0;
        }
        const d = Math.hypot(brain.tx - roamRig.pos.x, brain.ty - roamRig.pos.y);
        if (d < 16 * S || brain.t >= brain.dur) {
          const cb = brain.after;
          enterPause(getEffectiveEmotion() === "quieto" ? rand(2.0, 3.8) : rand(0.65, 1.4));
          if (cb) cb();
        } else {
          stepTarget = { x: brain.tx, y: brain.ty, speed: brain.speed };
        }
      } else {
        roamRig.bounds = { x0: margin, y0: 66, x1: vw - margin, y1: vh - margin };
        if (getEffectiveEmotion() === "curioso" && pointer.active && (performance.now() - pointer.lastMove) < 800 && !isFullscreenViewerOpen()) {
          brain.action = "followCursor";
          brain.t = 0;
        }
        brain.lookT -= dt;
        if (brain.lookT <= 0) {
          brain.lookT = rand(0.55, 1.35);
          if (pointer.active && Math.random() < 0.58) {
            const lookErr = angDiff(roamRig.heading, Math.atan2(pointer.y - roamRig.pos.y, pointer.x - roamRig.pos.x));
            roamRig.yawT = clamp(lookErr, -0.85, 0.85);
          } else {
            roamRig.yawT = rand(-0.7, 0.7);
          }
        }
        if (brain.t >= brain.dur) {
          const cb = brain.after;
          brain.after = null;
          if (cb) cb();
          else decideNextRoamAction();
        }
      }

      roamRig.step(dt, stepTarget);
      if (brain.action !== "home" && brain.action !== "entering" && brain.action !== "tidy") {
        brushElementsUnderSnout(roamAgeSec);
      }

      const pose = roamRig.pose();
      roamView.draw(pose);

      const ratioHero = getHeroScale() / getRoamScale();
      const kScale = lerp(ratioHero, 1, outCubic(brain.popT));
      if (kScale < 0.999) {
        const h = pose.pts[HEAD];
        roamView.root.setAttribute(
          "transform",
          `translate(${f(h.x)} ${f(h.y)}) scale(${f(kScale)}) translate(${f(-h.x)} ${f(-h.y)})`
        );
      } else {
        roamView.root.removeAttribute("transform");
      }

      updateThoughtPosition();
      rafId = requestAnimationFrame(tick);
      return;
    }

    rafId = 0;
  }

  function ensureLoop() {
    if (!rafId) {
      lastTs = 0;
      rafId = requestAnimationFrame(tick);
    }
  }

  /* ================= LISTENER GLOBALI (MOUSE, TOUCH, SCROLL, ESC) ================= */
  let globalListenersBound = false;
  function bindGlobalListeners() {
    if (globalListenersBound) return;
    globalListenersBound = true;

    window.addEventListener("pointermove", (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      pointer.lastMove = performance.now();
    }, { passive: true });

    window.addEventListener("click", (e) => {
      if (moodMenuOpen && hudBarEl && !hudBarEl.contains(e.target) && (!moodMenuEl || !moodMenuEl.contains(e.target))) {
        closeMoodMenu(false);
      }
    });

    window.addEventListener("resize", () => {
      if (moodMenuOpen) positionDesktopMoodMenu();
    }, { passive: true });

    // Mobile: tap fuori dal geco in mood Giocoso attira il geco verso il punto toccato
    window.addEventListener("touchend", (e) => {
      if (mode !== "roaming" || moodMenuOpen) return;
      const touch = e.changedTouches && e.changedTouches[0];
      if (!touch) return;
      if (hudBarEl && hudBarEl.contains(e.target)) return;
      if (moodMenuEl && moodMenuEl.contains(e.target)) return;
      if (roamLayerEl && roamLayerEl.contains(e.target)) return;

      pointer.x = touch.clientX;
      pointer.y = touch.clientY;
      pointer.active = true;
      pointer.lastMove = performance.now();

      if (getEffectiveEmotion() === "giocoso" && brain.action !== "home" && brain.action !== "tidy") {
        if (!isFullscreenViewerOpen()) {
          brain.action = "go";
          brain.tx = clamp(touch.clientX, 40, window.innerWidth - 40);
          brain.ty = clamp(touch.clientY, 76, window.innerHeight - 40);
          brain.speed = 1.40;
          brain.t = 0;
          brain.dur = 3.2;
        }
      }
    }, { passive: true });

    window.addEventListener("scroll", () => {
      if (!cfg.enabled || mode === "roaming" || currentRoute !== "archivio") return;
      if (window.scrollY > 22 && (mode === "basking" || mode === "emerging")) {
        startRetreat();
      } else if (window.scrollY <= 16 && mode === "hidden" && heroSlotEl && !heroSlotEl.classList.contains("is-hidden")) {
        startEmerge();
      }
    }, { passive: true });

    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (moodMenuOpen) {
        closeMoodMenu(false);
        return;
      }
      if (isFullscreenViewerOpen()) return;
      if (mode === "roaming") {
        sendHome(true);
      }
    });
  }

  /* ================= API PUBBLICA & LIFECYCLE SEZIONI ================= */
  function destroy() {
    clearTimeout(followEntryTimer);
    clearTimeout(emergeDelayTimer);
    clearTimeout(thoughtHideTimer);
    clearTimeout(logoPulseTimer);
    syncBrandAwakeClass(false);
    setHeroLogoLinked(false);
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
      heroSvgEl = null;
      heroRig = null;
      heroView = null;
    }
    if (roamLayerEl) {
      roamLayerEl.remove();
      roamLayerEl = null;
      roamSvgEl = null;
      roamRig = null;
      roamView = null;
    }
    heroSlotEl = null;
    mode = "hidden";
  }

  function mountHero(slotEl, siteCfg) {
    onRouteChange("archivio", slotEl, siteCfg);
  }

  function onRouteChange(nextRoute, slotEl, siteCfg) {
    cfg = getConfig(siteCfg);
    const prevRoute = currentRoute;
    currentRoute = nextRoute || "archivio";

    if (!cfg.enabled) {
      destroy();
      return;
    }

    syncI18nPool();
    bindGlobalListeners();

    if (mode === "roaming" && roamRig) {
      messedElements.clear();
      brain.tidyQueue = [];
      heroSlotEl = slotEl || null;
      if (slotEl) bindHeroLogoLink(slotEl);
      syncBrandAwakeClass(true); // Mantiene animata la scritta GIP-ARC anche dopo il re-render!
      updateHudState();

      if (prevRoute !== currentRoute) {
        hideThought();
        clearTimeout(followEntryTimer);

        const prevIdx = getRouteIndex(prevRoute);
        const nextIdx = getRouteIndex(currentRoute);
        let entrySide = "left";
        if (currentRoute === "detail") {
          entrySide = "bottom";
        } else if (prevIdx !== null && nextIdx !== null) {
          entrySide = nextIdx >= prevIdx ? "left" : "right";
        } else {
          entrySide = roamRig.pos.x < window.innerWidth / 2 ? "right" : "left";
        }

        if (roamLayerEl) roamLayerEl.style.opacity = "0";
        followEntryTimer = setTimeout(() => {
          if (mode === "roaming") {
            enterFromEdge(entrySide);
          }
        }, 320);
      }
      return;
    }

    if (currentRoute === "archivio" && slotEl) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      ensureHeroStage(slotEl);
      clearTimeout(emergeDelayTimer);
      if (window.scrollY <= 48 && !slotEl.classList.contains("is-hidden")) {
        if (heroSvgEl) heroSvgEl.style.opacity = "0";
        emergeDelayTimer = setTimeout(() => {
          if (heroSlotEl && document.body.contains(heroSlotEl) && window.scrollY <= 48 && mode !== "roaming") {
            startEmerge();
          }
        }, 280);
      } else {
        mode = "hidden";
        if (heroSvgEl) heroSvgEl.style.opacity = "0";
        if (heroStageEl) heroStageEl.classList.add("is-tucked");
      }
    } else {
      destroy();
    }
  }

  function onScrollDock(willDock) {
    if (!cfg.enabled || mode === "roaming") return;
    if (willDock) {
      startRetreat();
    } else if (mode === "hidden" || mode === "retreating") {
      clearTimeout(emergeDelayTimer);
      emergeDelayTimer = setTimeout(() => {
        if (mode !== "roaming" && currentRoute === "archivio" && window.scrollY <= 48) {
          startEmerge();
        }
      }, 240);
    }
  }

  /* ==========================================================================
     ATTORE ZENITALE RIUSABILE (STESSO IDENTICO RIG + VIEW DELL'ARCHIVIO)
     Usato su: Modale Traduzione/Cookie, Schermata Cantiere, Caricamento Sito/Globo,
     e tutte le anteprime live nel pannello Admin.
     ========================================================================== */
  function createZenithActor(containerEl, opts = {}) {
    if (!containerEl) {
      return { destroy() {}, setItems() {}, setPercent() {}, triggerThought() {}, flickTongue() {} };
    }

    const doc = containerEl.ownerDocument || document;
    const mode = opts.mode === "compact" ? "compact" : "roam";
    const siteCfg = opts.siteCfg || global.SITE_CONFIG || {};
    let items = Array.isArray(opts.items) ? opts.items.slice() : [];
    let livePct = typeof opts.percent === "number" ? opts.percent : 0;
    const getPct = () => (typeof opts.getPercent === "function" ? Math.round(opts.getPercent()) : Math.round(livePct));
    let destroyed = false;
    let rafId = 0;

    if (mode === "compact") {
      const rig = new Rig(1);
      const headAngle = typeof opts.headAngle === "number" ? opts.headAngle : (-68 * Math.PI / 180);
      rig.noWave = false;
      rig.placeCurled(0, 0, headAngle);
      const basePose = rig.pose();
      const b = poseBounds(basePose, 1);
      // Un po' di margine davanti al muso per la linguetta animata
      const pad = 16;
      const svg = mk("svg", {
        class: "geko-svg geko-compact-actor-svg",
        viewBox: `${f(b.x - pad)} ${f(b.y - pad)} ${f(b.w + pad * 2)} ${f(b.h + pad * 2)}`,
        "aria-hidden": "true"
      });
      containerEl.innerHTML = "";
      containerEl.appendChild(svg);
      const view = new View(svg, 1);
      view.draw(basePose);

      let lastTs = performance.now();
      let nextTongue = 0.75;
      const tonguePeriod = Math.max(1.4, Number(opts.tongueIntervalSec) || 2.6);

      const stepCompact = (now) => {
        if (destroyed || !doc.body || !doc.body.contains(svg)) return;
        const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
        lastTs = now;
        rig.time += dt;
        rig._tickLife(dt);
        // Sguardo leggero verso l'alto/destra (dove sta la nuvoletta del biscotto)
        rig.gazeAngle = headAngle + Math.sin(rig.time * 1.1) * 0.35;
        if (!reducedMotion) {
          nextTongue -= dt;
          if (nextTongue <= 0 && rig.tongueT <= 0) {
            rig.tongueT = 0.46;
            nextTongue = tonguePeriod + Math.random() * 0.9;
          }
        }
        view.draw(rig.pose());
        rafId = requestAnimationFrame(stepCompact);
      };
      rafId = requestAnimationFrame(stepCompact);

      return {
        destroy() {
          destroyed = true;
          cancelAnimationFrame(rafId);
          if (svg.parentNode === containerEl) containerEl.removeChild(svg);
        },
        setItems() {},
        setPercent() {},
        triggerThought() {},
        flickTongue() { rig.tongueT = 0.46; }
      };
    }

    // Modalita "roam": Geko zenitale libero con locomozione naturale FABRIK + nuvoletta fumetto
    const layer = doc.createElement("div");
    layer.className = "geko-actor-layer";
    layer.setAttribute("aria-hidden", "true");

    const svg = mk("svg", {
      class: "geko-actor-svg",
      width: "100%",
      height: "100%"
    }, layer);

    const thoughtEl = doc.createElement("div");
    thoughtEl.className = "geko-actor-thought";
    layer.appendChild(thoughtEl);

    containerEl.appendChild(layer);

    const getSize = () => {
      const rect = containerEl.getBoundingClientRect();
      const w = Math.max(260, rect.width || containerEl.clientWidth || 360);
      const h = Math.max(200, rect.height || containerEl.clientHeight || 280);
      return { w, h };
    };

    const sz0 = getSize();
    const isSmall = sz0.w < 540;
    const S = Number(opts.scale) || (isSmall ? 0.48 : 0.58);
    const speedScale = Math.max(0.22, Number(opts.speedScale) || 0.55);
    const keepBubbleVisible = Boolean(opts.keepBubbleVisible);
    const bubblePeriod = Math.max(1100, Number(opts.bubblePeriodMs) || 3000);
    const bubbleHold = Math.max(1200, Number(opts.bubbleHoldMs) || 2600);

    const rig = new Rig(S);
    const view = new View(svg, S);

    const updateBounds = () => {
      const s = getSize();
      const padX = Math.max(34, 46 * S);
      const padTop = Math.max(58, 72 * S);
      const padBottom = Math.max(opts.bottomReserve || 46, 52 * S);
      rig.bounds = {
        x0: padX,
        x1: Math.max(padX + 40, s.w - padX),
        y0: padTop,
        y1: Math.max(padTop + 40, s.h - padBottom)
      };
      return s;
    };

    const sInit = updateBounds();
    const startX = lerp(rig.bounds.x0, rig.bounds.x1, 0.24 + Math.random() * 0.52);
    const startY = lerp(rig.bounds.y0, rig.bounds.y1, 0.35 + Math.random() * 0.35);
    rig.place(startX, startY, (Math.random() - 0.5) * Math.PI);
    view.draw(rig.pose());

    let target = null;
    let pauseTimer = 0.25;
    let nextTongue = rand(2.2, 5.2);
    let itemIdx = Math.floor(Math.random() * Math.max(1, items.length));
    let activeThought = null;
    let thoughtVisible = false;
    let thoughtTimer = 0;
    let nextThoughtIn = opts.showInitialBubble !== false ? 0.22 : 1.1;

    const pickTarget = () => {
      updateBounds();
      const b = rig.bounds;
      for (let tries = 0; tries < 6; tries++) {
        const tx = rand(b.x0 + 10, b.x1 - 10);
        const ty = rand(b.y0 + 10, b.y1 - 10);
        if (Math.hypot(tx - rig.pos.x, ty - rig.pos.y) > Math.min(140, (b.x1 - b.x0) * 0.42)) {
          return { x: tx, y: ty, speed: speedScale * rand(0.86, 1.12) };
        }
      }
      return { x: rand(b.x0, b.x1), y: rand(b.y0, b.y1), speed: speedScale };
    };

    const resolveThoughtHTML = (entry) => {
      if (!entry) return "";
      if (entry.type === "vector") {
        return `<div class="geko-thought-cloud is-vector">${renderVectorHTML(entry.value, entry.anim, siteCfg)}</div>`;
      }
      const txt = String(entry.value || "").replace(/\{pct\}/gi, String(getPct()));
      return `<div class="geko-thought-cloud">${esc(txt)}</div>`;
    };

    const renderBubbleDOM = (entry) => {
      if (!entry) return;
      activeThought = entry;
      thoughtEl.innerHTML = `
        ${resolveThoughtHTML(entry)}
        <div class="geko-thought-dots notranslate" aria-hidden="true">
          <span class="geko-thought-dot d1"></span>
          <span class="geko-thought-dot d2"></span>
        </div>
      `;
      thoughtEl.classList.add("is-visible");
      thoughtVisible = true;
    };

    const refreshLivePctInBubble = () => {
      if (!thoughtVisible || !activeThought || activeThought.type !== "text") return;
      if (!/\{pct\}/i.test(String(activeThought.value || ""))) return;
      const cloud = thoughtEl.querySelector(".geko-thought-cloud");
      if (cloud) {
        cloud.textContent = String(activeThought.value).replace(/\{pct\}/gi, String(getPct()));
      }
    };

    const triggerNextThought = () => {
      if (!items.length) return;
      const entry = items[itemIdx % items.length];
      itemIdx++;
      renderBubbleDOM(entry);
      thoughtTimer = bubbleHold / 1000;
    };

    const positionThought = () => {
      const sz = getSize();
      const head = rig.spine[0] || rig.pos;
      const xClamped = clamp(head.x, 96, Math.max(96, sz.w - 96));
      const yClamped = clamp(head.y - 16 * S, 64, Math.max(64, sz.h - 32));
      thoughtEl.style.left = `${f(xClamped)}px`;
      thoughtEl.style.top = `${f(yClamped)}px`;
    };

    let lastTs = performance.now();
    const tickActor = (now) => {
      if (destroyed || !doc.body || !doc.body.contains(layer)) {
        cancelAnimationFrame(rafId);
        return;
      }
      const dt = Math.min(0.05, Math.max(0.005, (now - lastTs) / 1000));
      lastTs = now;

      if (reducedMotion) {
        rig.time += dt;
        rig._tickLife(dt);
      } else if (pauseTimer > 0) {
        pauseTimer -= dt;
        rig.step(dt, null);
        rig.yawT = Math.sin(rig.time * 1.4) * 0.22;
        if (pauseTimer <= 0) {
          target = pickTarget();
          rig.yawT = 0;
        }
      } else {
        if (!target) target = pickTarget();
        rig.step(dt, target);
        if (Math.hypot(target.x - rig.pos.x, target.y - rig.pos.y) < 18 * S) {
          target = null;
          pauseTimer = rand(1.1, 2.4);
          if (!thoughtVisible && items.length) {
            triggerNextThought();
            nextThoughtIn = bubblePeriod / 1000;
          }
        }
      }

      nextTongue -= dt;
      if (nextTongue <= 0 && rig.tongueT <= 0) {
        rig.tongueT = 0.46;
        nextTongue = rand(3.2, 6.8);
      }

      if (items.length) {
        if (thoughtVisible) {
          thoughtTimer -= dt;
          if (thoughtTimer <= 0) {
            if (keepBubbleVisible) {
              triggerNextThought();
            } else {
              thoughtEl.classList.remove("is-visible");
              thoughtVisible = false;
              nextThoughtIn = bubblePeriod / 1000;
            }
          }
        } else {
          nextThoughtIn -= dt;
          if (nextThoughtIn <= 0) {
            triggerNextThought();
          }
        }
      }

      view.draw(rig.pose());
      positionThought();
      rafId = requestAnimationFrame(tickActor);
    };
    rafId = requestAnimationFrame(tickActor);

    return {
      destroy() {
        destroyed = true;
        cancelAnimationFrame(rafId);
        if (layer.parentNode === containerEl) containerEl.removeChild(layer);
      },
      setItems(nextItems) {
        if (Array.isArray(nextItems)) {
          items = nextItems.slice();
          itemIdx = 0;
          if (items.length && keepBubbleVisible) triggerNextThought();
        }
      },
      setPercent(p) {
        livePct = Number(p) || 0;
        refreshLivePctInBubble();
      },
      triggerThought: triggerNextThought,
      flickTongue() { rig.tongueT = 0.46; }
    };
  }

  global.GiparcGeko = {
    VECTOR_CATALOG,
    SVG_ANIM_MODES,
    DEFAULT_THOUGHTS,
    DEFAULT_CANTIERE_THOUGHTS,
    DEFAULT_LOADER_THOUGHTS,
    DEFAULT_GLOBE_LOADER_THOUGHTS,
    DEFAULT_COOKIE_CFG,
    DEFAULT_CONFIG,
    MOOD_DEFS,
    VALID_MOODS,
    sanitizeCustomSvg,
    getConfig,
    getAllVectors,
    buildGekoSVG,
    renderVectorHTML,
    renderThoughtContentHTML,
    createZenithActor,
    syncI18nPool,
    setMood,
    getMood: () => ({ selected: selectedMood, effective: getEffectiveEmotion(), safeZone: isSafeZone() }),
    mountHero,
    onRouteChange,
    onScrollDock,
    startRoaming,
    stopRoaming,
    sendHome,
    restoreAllMessedElements,
    destroy
  };
})(window);
