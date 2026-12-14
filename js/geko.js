/* ==========================================================================
   GIP-ARC — MOTORE PROCEDURALE GEKO NPC v2.1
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
    const el = document.createElementNS(NS, tag);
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

  /* ================= ORDINE SEZIONI NAVBAR (PER FOLLOW CROSS-SEZIONE) ================= */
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

  /* ================= CATALOGO VETTORI & PENSIERI DEFAULT (COMPATIBILE ADMIN) ================= */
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
    { type: "text",   value: "Questa pagina aveva bisogno di movimento." },
    { type: "vector", value: "sun" },
    { type: "text",   value: "Ops, era dritto questo titolo?" },
    { type: "emoji",  value: "🦎" },
    { type: "vector", value: "ruler" },
    { type: "text",   value: "Scala 1:100 o 1:50?" },
    { type: "emoji",  value: "✨" },
    { type: "vector", value: "bulb" },
    { type: "text",   value: "Qui sopra si sta caldino!" },
    { type: "vector", value: "cube" },
    { type: "emoji",  value: "📐" },
    { type: "vector", value: "coffee" },
    { type: "text",   value: "Sto solo ispezionando le tavole…" }
  ];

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
    thoughts: DEFAULT_THOUGHTS
  };

  function getConfig(siteCfg) {
    const base = siteCfg || global.SITE_CONFIG || {};
    const raw = (base && typeof base.geko === "object" && base.geko) || {};
    const list = Array.isArray(raw.thoughts) && raw.thoughts.length
      ? raw.thoughts.filter(t => t && String(t.value || "").trim())
      : DEFAULT_THOUGHTS;
    const defMood = VALID_MOODS.includes(raw.defaultMood) ? raw.defaultMood : "auto";

    return {
      enabled: raw.enabled !== false,
      thoughtsEnabled: raw.thoughtsEnabled !== false,
      defaultMood: defMood,
      thoughts: list.map(t => ({
        type: ["text", "emoji", "vector"].includes(t.type) ? t.type : "text",
        value: String(t.value || "").trim()
      }))
    };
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

  /* ==========================================================================
     ANATOMIA & MOTORE PROCEDURALE v2.1 (LOCOMOZIONE REALE & CODA SMOOTH)
     ========================================================================== */
  const N = 24;
  const SEG = 5.35;
  const HEAD = 2;
  const TAIL0 = 11;
  const CRUISE = 128; // base calibrata: stacco netto Quieto (0.50x) -> Curioso (0.88x) -> Giocoso (1.35x) -> Scatenato (1.65x)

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

  // 4 zampe (anteriori idx=5, posteriori idx=10) con bersaglio proiettato in avanti-esterno (OnlyShoky)
  const LEGS = [
    { idx: 5,  side: -1, angOff: 0.27 * Math.PI, reach: 20.5, l1: 11.4, l2: 12.2, group: 0, minFwd: -6.5,  maxFwd: 19.5 },
    { idx: 5,  side:  1, angOff: 0.27 * Math.PI, reach: 20.5, l1: 11.4, l2: 12.2, group: 1, minFwd: -6.5,  maxFwd: 19.5 },
    { idx: 10, side: -1, angOff: 0.54 * Math.PI, reach: 21.0, l1: 12.2, l2: 13.4, group: 1, minFwd: -16.5, maxFwd: 11.5 },
    { idx: 10, side:  1, angOff: 0.54 * Math.PI, reach: 21.0, l1: 12.2, l2: 13.4, group: 0, minFwd: -16.5, maxFwd: 11.5 }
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
      this.tailPhase = 0;   // fase integrata continua legata allo spostamento (sculettamento S-wave)
      this.gaitPhase = 0;
      this.heading = 0;
      this.omega = 0;
      this.speed = 0;
      this.pos = { x: 0, y: 0 };
      this.spine = Array.from({ length: N }, () => ({ x: 0, y: 0 }));
      // Ogni zampa mantiene: posizione resa (x,y), bersaglio piantato a terra (tx,ty), e flag passo
      this.feet = LEGS.map(() => ({
        x: 0, y: 0, tx: 0, ty: 0, lift: 0
      }));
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
      this.feet.forEach(ft => {
        ft.x = cx + (ft.x - cx) * ratio;
        ft.y = cy + (ft.y - cy) * ratio;
        ft.tx = cx + (ft.tx - cx) * ratio;
        ft.ty = cy + (ft.ty - cy) * ratio;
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
      this.feet.forEach((ft, i) => {
        const p = this._ideal(i, 0);
        ft.x = p.x;
        ft.y = p.y;
        ft.tx = p.x;
        ft.ty = p.y;
        ft.lift = 0;
      });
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
          localTurn = (3.5 * Math.sin(i * 0.45)) * (Math.PI / 180);
        } else {
          const u = (i - 10) / (N - 1 - 10);
          localTurn = -(14 + 156 * Math.pow(u, 0.92)) * (Math.PI / 180);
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
        const fx = p.x + ax.tx * SPL[i][0] * S + ax.rx * L.side * SPL[i][1] * S;
        const fy = p.y + ax.ty * SPL[i][0] * S + ax.ry * L.side * SPL[i][1] * S;
        this.feet[i].x = fx;
        this.feet[i].y = fy;
        this.feet[i].tx = fx;
        this.feet[i].ty = fy;
        this.feet[i].lift = 0;
      });
    }

    relaxToBask(dt, x, y, headAngle = -113 * Math.PI / 180) {
      this.time += dt;
      this.tailPhase += dt * 1.1;
      const S = this.S;
      const sp = this.spine;
      const k = Math.min(1, dt * 5.0);
      this.pos.x = lerp(this.pos.x, x, k);
      this.pos.y = lerp(this.pos.y, y, k);
      this.heading += angDiff(this.heading, headAngle) * k;
      this.speed *= Math.max(0, 1 - dt * 10);
      this.baskCurl = lerp(this.baskCurl, 1, Math.min(1, dt * 3.2));

      const backAngle = this.heading + Math.PI;
      const tmp = Array.from({ length: N }, () => ({ x: 0, y: 0 }));
      for (let i = 1; i < N; i++) {
        let localTurn = 0;
        if (i <= 10) {
          localTurn = (3.5 * Math.sin(i * 0.45)) * (Math.PI / 180);
        } else {
          const u = (i - 10) / (N - 1 - 10);
          const idleSway = Math.sin(this.tailPhase - u * 1.4) * 3.8 * u;
          localTurn = -(14 + 156 * Math.pow(u, 0.92) + idleSway) * (Math.PI / 180);
        }
        const a = backAngle + localTurn;
        const len = SEG * S * (i === 1 ? 0.95 : 1);
        tmp[i].x = tmp[i - 1].x + Math.cos(a) * len;
        tmp[i].y = tmp[i - 1].y + Math.sin(a) * len;
      }
      const offX = this.pos.x - tmp[HEAD].x;
      const offY = this.pos.y - tmp[HEAD].y;
      for (let i = 0; i < N; i++) {
        const rate = i <= 10 ? k : Math.min(1, dt * (4.4 - (i - 10) * 0.13));
        sp[i].x = lerp(sp[i].x, tmp[i].x + offX, rate);
        sp[i].y = lerp(sp[i].y, tmp[i].y + offY, rate);
      }

      const SPL = [
        [11.2, 18.4],
        [11.6, 18.2],
        [-7.8, 17.8],
        [-6.6, 16.8]
      ];
      const footRate = Math.min(1, dt * 6.8);
      LEGS.forEach((L, i) => {
        const ax = this._axes(L.idx);
        const p = sp[L.idx];
        const sideX = ax.rx * L.side;
        const sideY = ax.ry * L.side;
        const dx = this.feet[i].x - p.x;
        const dy = this.feet[i].y - p.y;
        const curFwd = clamp((dx * ax.tx + dy * ax.ty) / S, L.minFwd, L.maxFwd);
        const curLat = Math.max(14.5, (dx * sideX + dy * sideY) / S);
        const nextFwd = lerp(curFwd, SPL[i][0], footRate);
        const nextLat = lerp(curLat, SPL[i][1], footRate);
        const fx = p.x + ax.tx * nextFwd * S + sideX * nextLat * S;
        const fy = p.y + ax.ty * nextFwd * S + sideY * nextLat * S;
        this.feet[i].x = fx;
        this.feet[i].y = fy;
        this.feet[i].tx = fx;
        this.feet[i].ty = fy;
        this.feet[i].lift = 0;
      });

      this._tickLife(dt);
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

    /* Bersaglio ideale del piede stile OnlyShoky: proiettato in avanti-esterno rispetto alla spina */
    _ideal(i, leadDist = 0) {
      const L = LEGS[i];
      const S = this.S;
      const ax = this._axes(L.idx);
      const p = this.spine[L.idx];
      const a = ax.ang + L.angOff * L.side;
      const dist = (WIDTH[L.idx] * 0.65 + L.reach) * S;
      return {
        x: p.x + Math.cos(a) * dist + ax.tx * leadDist,
        y: p.y + Math.sin(a) * dist + ax.ty * leadDist
      };
    }

    _footLocal(i, useTarget = false) {
      const L = LEGS[i];
      const S = this.S;
      const ax = this._axes(L.idx);
      const p = this.spine[L.idx];
      const ft = this.feet[i];
      const px = useTarget ? ft.tx : ft.x;
      const py = useTarget ? ft.ty : ft.y;
      const dx = px - p.x;
      const dy = py - p.y;
      const localFwd = (dx * ax.tx + dy * ax.ty) / S;
      const localLat = (dx * (ax.rx * L.side) + dy * (ax.ry * L.side)) / S;
      return { localFwd, localLat };
    }

    /* Passo FABRIK / OnlyShoky:
       - Il piede resta ancorato al suolo (tx, ty) mentre il corpo avanza spinto dalle zampe.
       - Appena la distanza dal bersaglio proiettato in avanti supera la soglia (o la zampa
         sta rimanendo indietro / entrando sotto il fianco), il bersaglio scatta subito in avanti
         e il piede converge con lerp esponenziale morbido (zero ritardi, zero trascinamento!). */
    _stepFeet(dt) {
      const S = this.S;
      const spd = this.speed / S;
      const stepThreshold = clamp(16.5 + spd * 0.02, 16.5, 22.0) * S;
      const lead = clamp(this.speed * 0.095, 0, 11.0 * S);
      // Convergenza rapida e indipendente dal frame rate (equivalente al lerp 0.35..0.42 a 60fps di OnlyShoky)
      const followRate = 1 - Math.exp(-dt * (20 + Math.min(12, spd * 0.05)));

      for (let i = 0; i < 4; i++) {
        const L = LEGS[i];
        const ft = this.feet[i];
        const desired = this._ideal(i, lead);
        const distFromTarget = Math.hypot(desired.x - ft.tx, desired.y - ft.ty);
        const loc = this._footLocal(i, true);
        const outOfBounds =
          loc.localLat < 12.5 ||
          loc.localFwd < L.minFwd * 0.85 ||
          loc.localFwd > L.maxFwd * 1.05;

        // Alternanza diagonale gentile: se non è urgente, lascia completare il movimento all'altra coppia
        const otherMoving = this.feet.some((of, j) => LEGS[j].group !== L.group && of.lift > 0.32);

        if (outOfBounds || (distFromTarget > stepThreshold && !otherMoving) || distFromTarget > stepThreshold * 1.38) {
          ft.tx = desired.x;
          ft.ty = desired.y;
          this.swayDir = L.group === 0 ? 1 : -1;
        }

        // Convergenza fluida del piede verso il punto d'appoggio (tx, ty)
        const remBefore = Math.hypot(ft.tx - ft.x, ft.ty - ft.y);
        ft.x = lerp(ft.x, ft.tx, followRate);
        ft.y = lerp(ft.y, ft.ty, followRate);
        ft.lift = clamp(remBefore / (14 * S), 0, 1);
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
        const omMax = lerp(4.6, 2.7, clamp(this.speed / (220 * S), 0, 1));
        this.omega += (clamp(err * 5.4, -omMax, omMax) - this.omega) * Math.min(1, dt * 8.5);
        const alignFactor = lerp(0.18, 1, Math.pow(Math.max(0, Math.cos(err)), 2.0));
        wantV = CRUISE * S * (tgt.speed || 1) * alignFactor * clamp((dist - 5 * S) / (68 * S), 0.14, 1);
      } else {
        this.omega -= this.omega * Math.min(1, dt * 8.5);
      }

      this.heading += this.omega * dt;
      this.speed += (wantV - this.speed) * Math.min(1, dt * (wantV > this.speed ? 5.5 : 8.5));

      // Fase sculettamento e passo sincronizzati direttamente alla distanza percorsa!
      const spf = clamp(this.speed / S / 135, 0, 1.35);
      const ds = this.speed * dt;
      this.gaitPhase += ds / (19 * S) * TAU;
      this.tailPhase += ds / (15.5 * S) + dt * 1.15;

      const stepSurge = 1 + 0.07 * Math.cos(this.gaitPhase * 2) * Math.min(1, spf);
      pos.x += Math.cos(this.heading) * this.speed * stepSurge * dt;
      pos.y += Math.sin(this.heading) * this.speed * stepSurge * dt;

      if (this.bounds) {
        const b = this.bounds;
        pos.x = clamp(pos.x, b.x0, b.x1);
        pos.y = clamp(pos.y, b.y0, b.y1);
      }

      // Ondulazione laterale rettiliana a S (spalle e bacino in controfase mentre avanza)
      const sp = this.spine;
      this.sway += (this.swayDir - this.sway) * Math.min(1, dt * 8.0);
      const swayAmt = Math.min(1, spf);
      const hx = Math.cos(this.heading);
      const hy = Math.sin(this.heading);
      const lat = Math.sin(this.tailPhase) * 2.6 * S * swayAmt;

      sp[HEAD].x = pos.x - hy * lat;
      sp[HEAD].y = pos.y + hx * lat;

      this.yaw += (this.yawT - this.yaw) * Math.min(1, dt * 6.8);
      const yaw = this.yaw - Math.sin(this.tailPhase) * 0.12 * swayAmt + clamp(this.omega * 0.11, -0.28, 0.28);
      const a1 = this.heading + yaw * 0.52;
      const a2 = this.heading + yaw;
      sp[1].x = sp[2].x + Math.cos(a1) * SEG * S;
      sp[1].y = sp[2].y + Math.sin(a1) * SEG * S;
      sp[0].x = sp[1].x + Math.cos(a2) * SEG * S * 0.95;
      sp[0].y = sp[1].y + Math.sin(a2) * SEG * S * 0.95;

      // Catena cinematica stile ChainService (OnlyShoky): ogni vertebra segue la precedente
      for (let i = HEAD + 1; i < N; i++) {
        const q = sp[i - 1];
        const p = sp[i];
        const r = sp[i - 2];
        let a = Math.atan2(p.y - q.y, p.x - q.x);
        const a0 = Math.atan2(q.y - r.y, q.x - r.x);
        const lim = i <= 5 ? 0.20 : (i <= TAIL0 ? 0.17 : 0.26);
        const targetA = a0 + clamp(angDiff(a0, a), -lim, lim);
        const smooth = i > TAIL0 ? Math.min(1, dt * 24) : 1;
        const finalA = a + angDiff(a, targetA) * smooth;
        p.x = q.x + Math.cos(finalA) * SEG * S;
        p.y = q.y + Math.sin(finalA) * SEG * S;
      }

      this._stepFeet(dt);
      this._tickLife(dt);
    }

    pose() {
      const S = this.S;
      const sp = this.spine;
      const t = this.time;
      const wv = (this.noWave ? 0 : 1) * (1 - this.baskCurl * 0.88);
      const moveAmt = clamp(this.speed / S / 120, 0, 1.25);
      const pts = sp.map(p => ({ x: p.x, y: p.y }));

      // Sculettamento naturale a S su bacino (i=7..10) e coda (i=11..23):
      // anche quando cammina dritto la coda ondeggia sinuosa, mai rigida come un fuso!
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
          off = S * wv * (1.85 * moveAmt * bU * Math.sin(this.tailPhase - bU * 0.7));
        } else {
          const u = (i - TAIL0) / (N - 1 - TAIL0);
          const wave = (2.1 + 5.9 * moveAmt) * Math.pow(u, 1.08) * Math.sin(this.tailPhase - 0.7 - u * 2.85);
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

      // IK zampe con spalla sul bordo esterno (0.76*w) + vincolo esplicito sul gomito
      // così né i piedi né i gomiti anteriori possono MAI finire sotto il corpo!
      const legs = LEGS.map((L, i) => {
        const Tt = T[L.idx];
        const Rr = R[L.idx];
        const origin = pts[L.idx];
        const sideX = Rr.x * L.side;
        const sideY = Rr.y * L.side;
        const isFront = L.idx === 5;

        // Spalla / anca sul bordo reale del fianco (mai dentro la pancia)
        const A = {
          x: origin.x + sideX * w[L.idx] * 0.76,
          y: origin.y + sideY * w[L.idx] * 0.76
        };

        const ft = this.feet[i];
        // Leggero arco verso l'esterno durante lo swing del piede
        const swingOut = ft.lift * 2.8 * S;
        const rdx = (ft.x + sideX * swingOut) - origin.x;
        const rdy = (ft.y + sideY * swingOut) - origin.y;
        const locFwd = clamp(rdx * Tt.x + rdy * Tt.y, L.minFwd * S, L.maxFwd * S);
        const minLat = Math.max(w[L.idx] + 6.5 * S, 13.8 * S);
        const maxLat = (L.l1 + L.l2) * 0.92 * S;
        const locLat = clamp(rdx * sideX + rdy * sideY, minLat, maxLat);

        const F0 = {
          x: origin.x + Tt.x * locFwd + sideX * locLat,
          y: origin.y + Tt.y * locFwd + sideY * locLat
        };

        const l1 = L.l1 * S;
        const l2 = L.l2 * S;
        const dx = F0.x - A.x;
        const dy = F0.y - A.y;
        const d0 = Math.hypot(dx, dy) || 1;
        const ux = dx / d0;
        const uy = dy / d0;
        const d = clamp(d0, (l1 + l2) * 0.42, (l1 + l2) * 0.95);
        const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
        const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));

        // Piega anatomica senza singolarità: gomiti anteriori indietro, ginocchia posteriori avanti
        let px = -uy;
        let py = ux;
        const dotT = px * Tt.x + py * Tt.y;
        if (isFront ? dotT > 0 : dotT < 0) {
          px = -px;
          py = -py;
        }

        let ex = A.x + ux * a + px * h;
        let ey = A.y + uy * a + py * h;

        // VINCOLO RIGIDO GOMITO ESTERNO: il gomito non può mai rientrare sotto il profilo del corpo!
        const eLat = (ex - origin.x) * sideX + (ey - origin.y) * sideY;
        const minElbowLat = w[L.idx] + 4.4 * S;
        if (eLat < minElbowLat) {
          const push = minElbowLat - eLat;
          ex += sideX * push;
          ey += sideY * push;
        }

        const E = { x: ex, y: ey };
        const F = { x: A.x + ux * d, y: A.y + uy * d };
        const fa = Math.atan2(F.y - E.y, F.x - E.x);
        const ba = Math.atan2(Tt.y, Tt.x) + L.side * (isFront ? 0.24 : 0.48);
        return { A, E, F, dir: fa + angDiff(fa, ba) * 0.45 };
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

  // Scala Hero desktop +25% (0.72 -> 0.90), mobile invariato (0.50)
  function getHeroScale() {
    return window.innerWidth <= 780 ? 0.50 : 0.90;
  }

  function getRoamScale() {
    return window.innerWidth <= 780 ? 0.96 : 1.08;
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
    return false;
  }

  function isFullscreenViewerOpen() {
    const lb = document.getElementById("lightbox");
    if (lb && lb.classList.contains("open")) return true;
    if (document.querySelector(".tavola-viewer.is-open")) return true;
    if (document.querySelector(".book-viewer.is-fullscreen")) return true;
    return false;
  }

  function getEffectiveEmotion() {
    if (isSafeZone()) {
      return selectedMood === "quieto" ? "quieto" : "curioso";
    }
    return selectedMood === "auto" ? activeEmotion : selectedMood;
  }

  /* ================= ANCORE HERO ("C" DI GIP-ARC COME ROCCIA) ================= */
  function getHeroAnchors() {
    if (!heroSlotEl || !heroStageEl) return null;
    const svg = heroSlotEl.querySelector(".giparc-logo");
    if (!svg) return null;
    const stageR = heroStageEl.getBoundingClientRect();
    const svgR = svg.getBoundingClientRect();
    if (svgR.width < 40) return null;

    const isMobile = window.innerWidth <= 780;
    const S = getHeroScale();

    const cClipX = (svgR.left - stageR.left) + svgR.width * 0.91;
    const hideX = cClipX - 78 * S;
    const hideY = (svgR.top - stageR.top) + svgR.height * 0.54;

    const baskOffset = isMobile ? 20 : 46;
    const rawBaskX = (svgR.left - stageR.left) + svgR.width + baskOffset;
    const maxBaskX = (window.innerWidth - stageR.left) - (isMobile ? 34 : 68);
    const baskX = Math.min(rawBaskX, maxBaskX);
    const baskY = (svgR.top - stageR.top) + svgR.height * (isMobile ? 0.34 : 0.31);

    return {
      cClipX,
      cClipViewportX: svgR.left + svgR.width * 0.91,
      hideX,
      hideY,
      hideViewportX: svgR.left + svgR.width * 0.91 - 85 * S,
      hideViewportY: svgR.top + svgR.height * 0.54,
      baskX,
      baskY,
      baskViewportX: stageR.left + baskX,
      baskViewportY: stageR.top + baskY,
      svgRect: svgR
    };
  }

  function applyHeroClip(active, cClipX) {
    if (!heroStageEl) return;
    if (active && typeof cClipX === "number") {
      heroStageEl.style.clipPath = `inset(-120px -280px -140px ${f(cClipX)}px)`;
      heroStageEl.classList.remove("is-exposed");
    } else {
      heroStageEl.style.clipPath = "none";
      heroStageEl.classList.add("is-exposed");
    }
  }

  /* ================= FUMETTI & EMOTE VOLANTI (SOLO QUANDO SVEGLIO!) ================= */
  function ensureThoughtEl() {
    if (thoughtEl && document.body.contains(thoughtEl)) return thoughtEl;
    thoughtEl = document.createElement("div");
    thoughtEl.className = "geko-thought notranslate";
    thoughtEl.setAttribute("aria-hidden", "true");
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
    const cx = clamp(head.x, 105, window.innerWidth - 105);
    const cy = Math.max(68, topY - 20 * roamRig.S);
    thoughtEl.style.left = `${f(cx)}px`;
    thoughtEl.style.top = `${f(cy)}px`;
  }

  function sayItem(thoughtObj, durationMs) {
    if (mode !== "roaming" || !cfg.thoughtsEnabled || !roamRig) return;
    if (!thoughtObj) return;

    const el = ensureThoughtEl();
    el.innerHTML = `
      ${renderThoughtContentHTML(thoughtObj)}
      <div class="geko-thought-dots" aria-hidden="true">
        <span class="geko-thought-dot d1"></span>
        <span class="geko-thought-dot d2"></span>
      </div>
    `;
    el.classList.add("is-visible");
    updateThoughtPosition();

    const len = thoughtObj.type === "text" ? thoughtObj.value.length : 10;
    const ms = durationMs || clamp(1700 + len * 52, 2100, 4800);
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

  function getCustomEmotes() {
    return cfg.thoughts.filter(t => t.type === "emoji" || t.type === "vector");
  }

  function spawnFlyingEmote(item) {
    if (mode !== "roaming" || !cfg.thoughtsEnabled || !roamLayerEl || !roamRig) return;
    const pool = getCustomEmotes();
    const chosen = item || (pool.length ? pick(pool) : { type: "emoji", value: "✨" });
    if (!chosen) return;

    const el = document.createElement("div");
    el.className = "geko-flying-emote";
    if (chosen.type === "vector") {
      const vec = VECTOR_CATALOG.find(v => v.id === chosen.value) || VECTOR_CATALOG[0];
      el.innerHTML = vec.svg;
    } else {
      el.textContent = chosen.value;
    }

    const h = roamRig.spine[0];
    const x = clamp(h.x - 14, 16, window.innerWidth - 40);
    const y = Math.max(36, h.y - 16);
    const dx = rand(-34, 34);
    el.style.transform = `translate(${f(x)}px, ${f(y)}px)`;
    roamLayerEl.appendChild(el);

    if (el.animate) {
      const anim = el.animate([
        { transform: `translate(${f(x)}px, ${f(y)}px) scale(0.35) rotate(0deg)`, opacity: 0 },
        { opacity: 1, offset: 0.22 },
        { transform: `translate(${f(x + dx)}px, ${f(y - 96)}px) scale(1.15) rotate(${f(rand(-22, 22))}deg)`, opacity: 0 }
      ], { duration: 1450, easing: "cubic-bezier(.2,.7,.3,1)" });
      anim.onfinish = () => el.remove();
    } else {
      setTimeout(() => el.remove(), 1450);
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
    if (Math.random() < prob * 0.75) {
      spawnFlyingEmote();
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

  function removeHudBar() {
    moodMenuOpen = false;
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
    const menuEl = hudBarEl.querySelector("#geko-mood-menu");
    const countBadge = hudBarEl.querySelector("#geko-mess-badge");

    if (dotEl) dotEl.style.background = safe ? MOOD_DEFS.curioso.dot : effDef.dot;
    if (labelEl) {
      if (safe) {
        labelEl.textContent = selectedMood === "quieto" ? "Quieto" : "Compagnia";
      } else if (selectedMood === "auto") {
        labelEl.textContent = `Auto · ${effDef.label}`;
      } else {
        labelEl.textContent = def.label;
      }
    }
    if (menuEl) {
      menuEl.classList.toggle("is-open", moodMenuOpen);
      menuEl.querySelectorAll("[data-geko-mood]").forEach(btn => {
        const m = btn.getAttribute("data-geko-mood");
        btn.classList.toggle("is-active", m === selectedMood);
      });
    }
    if (countBadge) {
      const n = messedElements.size;
      countBadge.textContent = n > 0 ? String(n) : "";
      countBadge.style.display = n > 0 ? "inline-flex" : "none";
    }
  }

  function showHudBar() {
    removeHudBar();
    hudBarEl = document.createElement("div");
    hudBarEl.className = "geko-hud-bar notranslate";
    hudBarEl.setAttribute("data-gecko-ignore", "1");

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

    hudBarEl.innerHTML = `
      <div class="geko-mood-wrap">
        <div class="geko-mood-menu" id="geko-mood-menu" role="menu">
          ${optionsHTML}
        </div>
        <button type="button" class="geko-mood-pill" id="geko-mood-btn" title="Cambia umore del Geko">
          <span class="geko-hud-dot" id="geko-mood-dot" aria-hidden="true"></span>
          <span id="geko-mood-label">Auto</span>
          <span class="geko-mood-caret" aria-hidden="true">▾</span>
        </button>
      </div>
      <button type="button" class="geko-recall-pill" id="geko-restore-btn" title="Rimetti tutto a posto e richiama il Geko">
        <span aria-hidden="true">↺</span>
        <span class="geko-recall-text-full">Rimetti tutto a posto</span>
        <span class="geko-recall-text-short">Rimetti a posto</span>
        <span class="geko-mess-badge" id="geko-mess-badge" style="display:none;"></span>
      </button>
    `;

    hudBarEl.querySelector("#geko-mood-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      moodMenuOpen = !moodMenuOpen;
      updateHudState();
    });

    hudBarEl.querySelectorAll("[data-geko-mood]").forEach(btn => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        setMood(btn.getAttribute("data-geko-mood"), false);
      });
    });

    hudBarEl.querySelector("#geko-restore-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      sendHome(true);
    });

    document.body.appendChild(hudBarEl);
    updateHudState();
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
    spawnFlyingEmote();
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
    spawnFlyingEmote();
    decideNextRoamAction();
    ensureLoop();
  }

  function sendHome(restoreLayout = true) {
    if (mode !== "roaming" || !roamRig) return;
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
    const heroVisible =
      currentRoute === "archivio" &&
      liveSlot &&
      !liveSlot.classList.contains("is-hidden") &&
      window.scrollY <= 64;

    if (heroVisible) {
      ensureHeroStage(liveSlot);
      if (heroSvgEl) heroSvgEl.style.opacity = "0";
      const a = getHeroAnchors();
      if (a) {
        brain.homeTarget = {
          approachX: a.baskViewportX,
          approachY: a.baskViewportY,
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
        // Prima fase: esce da sotto la C curvando morbidamente verso l'alto-destra,
        // poi gira verso il punto basking già orientato verso l'alto (zero rotazione secca sul posto!)
        const midX = a.baskX + 12 * S;
        const midY = a.baskY + 14 * S;
        const distFinal = Math.hypot(a.baskX - heroRig.pos.x, a.baskY - heroRig.pos.y);

        if (heroPhaseT < 0.72) {
          applyHeroClip(true, a.cClipX);
          heroRig.step(dt, { x: midX, y: midY, speed: 0.92 });
        } else if (distFinal > 8 * S && heroPhaseT < 1.65) {
          const tailOut = heroRig.spine[N - 1].x > a.cClipX + 2;
          applyHeroClip(!tailOut, a.cClipX);
          heroRig.step(dt, { x: a.baskX, y: a.baskY, speed: 0.78 });
        } else {
          const tailOut = heroRig.spine[N - 1].x > a.cClipX + 2;
          if (tailOut) applyHeroClip(false);
          heroRig.relaxToBask(dt, a.baskX, a.baskY, -113 * Math.PI / 180);
          if (heroPhaseT > 2.25) {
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
        applyHeroClip(true, a.cClipX);
        heroRig.step(dt, { x: a.hideX - 38 * heroRig.S, y: a.hideY, speed: 1.42 });
        heroView.draw(heroRig.pose());

        const allUnderC = heroRig.spine.every(pt => pt.x < a.cClipX - 2);
        if (allUnderC || heroPhaseT > 1.25) {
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
      brain.popT = Math.min(1, brain.popT + dt / 0.42);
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
          const d = Math.hypot(ht.approachX - roamRig.pos.x, ht.approachY - roamRig.pos.y);
          stepTarget = { x: ht.approachX, y: ht.approachY, speed: 1.42 };
          if (d < 26 * S || brain.t > 2.8) {
            ht.phase = "tuck";
            brain.t = 0;
            if (roamLayerEl) {
              roamLayerEl.style.clipPath = `inset(0px 0px 0px ${f(ht.clipX)}px)`;
            }
          }
        } else if (ht.toHeroC && ht.phase === "tuck") {
          stepTarget = { x: ht.underX - 45 * S, y: ht.underY, speed: 1.32 };
          const allUnder = roamRig.spine.every(pt => pt.x < ht.clipX - 2);
          if (allUnder || brain.t > 1.45) {
            finishRoamingImmediate();
            return;
          }
        } else {
          stepTarget = { x: ht.underX, y: ht.underY, speed: 1.48 };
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
      if (moodMenuOpen && hudBarEl && !hudBarEl.contains(e.target)) {
        moodMenuOpen = false;
        updateHudState();
      }
    });

    // Mobile: tap fuori dal geco in mood Giocoso attira il geco verso il punto toccato
    window.addEventListener("touchend", (e) => {
      if (mode !== "roaming") return;
      const touch = e.changedTouches && e.changedTouches[0];
      if (!touch) return;
      if (hudBarEl && hudBarEl.contains(e.target)) return;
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
        moodMenuOpen = false;
        updateHudState();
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

        const prevIdx = Object.prototype.hasOwnProperty.call(ROUTE_ORDER, prevRoute) ? ROUTE_ORDER[prevRoute] : null;
        const nextIdx = Object.prototype.hasOwnProperty.call(ROUTE_ORDER, currentRoute) ? ROUTE_ORDER[currentRoute] : null;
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

  global.GiparcGeko = {
    VECTOR_CATALOG,
    DEFAULT_THOUGHTS,
    DEFAULT_CONFIG,
    MOOD_DEFS,
    VALID_MOODS,
    getConfig,
    buildGekoSVG,
    renderThoughtContentHTML,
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
