/* ==========================================================================
   GIP-ARC — MOTORE PROCEDURALE GEKO NPC v2
   Spina dorsale a 24 vertebre + cinematica inversa (IK) + trotto diagonale,
   3 polpastrelli tondi per zampa (shape emoji reference), lingua rosso Kanal,
   battito ciglia, 4 mood emotivi + Auto (con riordino autonomo "bambino sgridato"),
   idle 100% silenzioso accanto alla "C" di GIP-ARC e follow cross-sezione.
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
    curioso:   { id: "curioso",   label: "Curioso",   dot: "#8fc74a", desc: "Esplora e annusa" },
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
     ANATOMIA & MOTORE PROCEDURALE (SPINA 24 NODI + IK ZAMPE + 3 DITA TONDE)
     Calibrato sulla shape di riferimento: testa ampia a goccia, collo morbido,
     pancia piena, lunga coda arricciata a J, 3 polpastrelli tondi per zampa,
     occhi laterali espressivi con palpebra e lingua biforcuta Rosso Kanal.
     ========================================================================== */
  const N = 24;
  const SEG = 5.35;
  const HEAD = 2;
  const TAIL0 = 11;
  const CRUISE = 152;

  // Semilarghezza lungo la spina [0..1] fedele alla reference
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

  // 4 zampe in trotto diagonale (group 0: FL+HR, group 1: FR+HL)
  const LEGS = [
    { idx: 5,  side: -1, fwd: 9.2,  lat: 16.5, l1: 10.4, l2: 11.4, group: 0 },
    { idx: 5,  side:  1, fwd: 9.2,  lat: 16.5, l1: 10.4, l2: 11.4, group: 1 },
    { idx: 10, side: -1, fwd: -5.2, lat: 16.2, l1: 11.2, l2: 12.8, group: 1 },
    { idx: 10, side:  1, fwd: -5.2, lat: 16.2, l1: 11.2, l2: 12.8, group: 0 }
  ];

  // 3 polpastrelli tondi a ventaglio per ogni zampa [angoloRad, lunghezza, raggioPolpastrello]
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
      this.heading = 0;
      this.omega = 0;
      this.speed = 0;
      this.pos = { x: 0, y: 0 };
      this.spine = Array.from({ length: N }, () => ({ x: 0, y: 0 }));
      this.feet = LEGS.map(() => ({
        x: 0, y: 0, fx: 0, fy: 0, tx: 0, ty: 0, t: 1, dur: 0.2, on: false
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
      this.baskCurl = 0; // 0 = locomozione libera, 1 = coda arricciata a J da basking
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
        ft.fx = cx + (ft.fx - cx) * ratio;
        ft.fy = cy + (ft.fy - cy) * ratio;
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
        const p = this._ideal(i);
        ft.x = p.x;
        ft.y = p.y;
        ft.on = false;
      });
    }

    /* Posiziona direttamente nella posa iconica a coda arricciata a J (reference emoji)
       ancorata sul punto nuca (HEAD = 2) con orientamento testa `headAngle` */
    placeCurled(x, y, headAngle = -113 * Math.PI / 180) {
      const S = this.S;
      const sp = this.spine;
      this.pos = { x, y };
      this.heading = headAngle;
      this.omega = 0;
      this.speed = 0;
      this.baskCurl = 1;

      // Costruiamo in coordinate relative al muso, poi trasliamo in modo che sp[HEAD] == (x,y)
      const backAngle = headAngle + Math.PI; // direzione muso -> coda (~67°)
      const tmp = Array.from({ length: N }, () => ({ x: 0, y: 0 }));
      for (let i = 1; i < N; i++) {
        let localTurn = 0;
        if (i <= 10) {
          localTurn = (3.5 * Math.sin(i * 0.45)) * (Math.PI / 180);
        } else {
          // Curvatura a J verso destra e verso l'alto (antioraria a schermo)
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
        [10.5, 17.5],
        [11.0, 17.2],
        [-8.5, 16.5],
        [-7.0, 15.2]
      ];
      LEGS.forEach((L, i) => {
        const ax = this._axes(L.idx);
        const p = sp[L.idx];
        this.feet[i].x = p.x + ax.tx * SPL[i][0] * S + ax.rx * L.side * SPL[i][1] * S;
        this.feet[i].y = p.y + ax.ty * SPL[i][0] * S + ax.ry * L.side * SPL[i][1] * S;
        this.feet[i].on = false;
      });
    }

    /* Rilassa morbidamente coda e zampe verso la posa a J quando è fermo al sole */
    relaxToBask(dt, x, y, headAngle = -113 * Math.PI / 180) {
      this.time += dt;
      const S = this.S;
      const sp = this.spine;
      const k = Math.min(1, dt * 5.2);
      this.pos.x = lerp(this.pos.x, x, k);
      this.pos.y = lerp(this.pos.y, y, k);
      this.heading += angDiff(this.heading, headAngle) * k;
      this.speed *= Math.max(0, 1 - dt * 10);
      this.baskCurl = lerp(this.baskCurl, 1, Math.min(1, dt * 3.5));

      const backAngle = this.heading + Math.PI;
      const tmp = Array.from({ length: N }, () => ({ x: 0, y: 0 }));
      for (let i = 1; i < N; i++) {
        let localTurn = 0;
        if (i <= 10) {
          localTurn = (3.5 * Math.sin(i * 0.45)) * (Math.PI / 180);
        } else {
          const u = (i - 10) / (N - 1 - 10);
          const idleSway = Math.sin(this.time * 1.15 - u * 1.6) * 4.2 * u;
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
        const rate = i <= 10 ? k : Math.min(1, dt * (4.6 - (i - 10) * 0.14));
        sp[i].x = lerp(sp[i].x, tmp[i].x + offX, rate);
        sp[i].y = lerp(sp[i].y, tmp[i].y + offY, rate);
      }

      const SPL = [
        [10.5, 17.5],
        [11.0, 17.2],
        [-8.5, 16.5],
        [-7.0, 15.2]
      ];
      LEGS.forEach((L, i) => {
        const ax = this._axes(L.idx);
        const p = sp[L.idx];
        const tx = p.x + ax.tx * SPL[i][0] * S + ax.rx * L.side * SPL[i][1] * S;
        const ty = p.y + ax.ty * SPL[i][0] * S + ax.ry * L.side * SPL[i][1] * S;
        this.feet[i].x = lerp(this.feet[i].x, tx, Math.min(1, dt * 6));
        this.feet[i].y = lerp(this.feet[i].y, ty, Math.min(1, dt * 6));
        this.feet[i].on = false;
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
      return { tx, ty, rx: -ty, ry: tx };
    }

    _ideal(i) {
      const L = LEGS[i];
      const S = this.S;
      const ax = this._axes(L.idx);
      const p = this.spine[L.idx];
      return {
        x: p.x + ax.tx * L.fwd * S + ax.rx * L.side * L.lat * S,
        y: p.y + ax.ty * L.fwd * S + ax.ry * L.side * L.lat * S
      };
    }

    _foot(i) {
      const ft = this.feet[i];
      if (!ft.on) return { x: ft.x, y: ft.y };
      const e = easeInOut(ft.t);
      const L = LEGS[i];
      const ax = this._axes(L.idx);
      const lift = Math.sin(Math.PI * e) * 2.8 * this.S * L.side;
      return {
        x: lerp(ft.fx, ft.tx, e) + ax.rx * lift,
        y: lerp(ft.fy, ft.ty, e) + ax.ry * lift
      };
    }

    _stepFeet(dt) {
      const S = this.S;
      const spd = this.speed / S;
      this.feet.forEach(ft => {
        if (ft.on) {
          ft.t += dt / ft.dur;
          if (ft.t >= 1) {
            ft.on = false;
            ft.t = 1;
            ft.x = ft.tx;
            ft.y = ft.ty;
          }
        }
      });

      const cand = [0, 1, 2, 3]
        .filter(i => !this.feet[i].on)
        .map(i => {
          const id = this._ideal(i);
          return { i, id, d: Math.hypot(this.feet[i].x - id.x, this.feet[i].y - id.y) };
        })
        .sort((a, b) => b.d - a.d);

      for (const c of cand) {
        if (c.d < 5.6 * S) break;
        const g = LEGS[c.i].group;
        if (this.feet.some((ft, j) => ft.on && LEGS[j].group !== g)) continue;
        const ft = this.feet[c.i];
        const dur = clamp(0.30 - spd * 0.0009, 0.10, 0.28);
        const lead = this.speed * dur * 0.52;
        ft.fx = ft.x;
        ft.fy = ft.y;
        ft.dur = dur;
        ft.t = 0;
        ft.on = true;
        ft.tx = c.id.x + Math.cos(this.heading) * lead;
        ft.ty = c.id.y + Math.sin(this.heading) * lead;
        this.swayDir = g === 0 ? 1 : -1;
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
        this.tongue = Math.sin(Math.PI * (1 - this.tongueT / 0.44));
      } else {
        this.tongue = 0;
      }
      this.kick *= Math.exp(-dt * 2.3);
    }

    step(dt, tgt) {
      const S = this.S;
      const pos = this.pos;
      this.time += dt;
      this.baskCurl *= Math.max(0, 1 - dt * 4);

      let wantV = 0;
      if (tgt) {
        const dx = tgt.x - pos.x;
        const dy = tgt.y - pos.y;
        const dist = Math.hypot(dx, dy);
        const err = angDiff(this.heading, Math.atan2(dy, dx));
        const omMax = lerp(6.8, 3.6, clamp(this.speed / (260 * S), 0, 1));
        this.omega += (clamp(err * 6.4, -omMax, omMax) - this.omega) * Math.min(1, dt * 11);
        wantV =
          CRUISE *
          S *
          (tgt.speed || 1) *
          lerp(0.12, 1, Math.pow(Math.max(0, Math.cos(err)), 1.5)) *
          clamp((dist - 5 * S) / (76 * S), 0.14, 1);
      } else {
        this.omega -= this.omega * Math.min(1, dt * 8.5);
      }

      this.heading += this.omega * dt;
      this.speed += (wantV - this.speed) * Math.min(1, dt * (wantV > this.speed ? 5.5 : 9.5));
      pos.x += Math.cos(this.heading) * this.speed * dt;
      pos.y += Math.sin(this.heading) * this.speed * dt;

      if (this.bounds) {
        const b = this.bounds;
        pos.x = clamp(pos.x, b.x0, b.x1);
        pos.y = clamp(pos.y, b.y0, b.y1);
      }

      const spf = clamp(this.speed / S / 120, 0, 1);
      const sp = this.spine;
      this.sway += (this.swayDir - this.sway) * Math.min(1, dt * 9.5);
      const hx = Math.cos(this.heading);
      const hy = Math.sin(this.heading);
      const lat = this.sway * 4.2 * S * spf;

      sp[HEAD].x = pos.x - hy * lat;
      sp[HEAD].y = pos.y + hx * lat;

      this.yaw += (this.yawT - this.yaw) * Math.min(1, dt * 7.2);
      const yaw = this.yaw - this.sway * 0.22 * spf + clamp(this.omega * 0.11, -0.34, 0.34);
      const a1 = this.heading + yaw * 0.55;
      const a2 = this.heading + yaw;
      sp[1].x = sp[2].x + Math.cos(a1) * SEG * S;
      sp[1].y = sp[2].y + Math.sin(a1) * SEG * S;
      sp[0].x = sp[1].x + Math.cos(a2) * SEG * S * 0.95;
      sp[0].y = sp[1].y + Math.sin(a2) * SEG * S * 0.95;

      for (let i = HEAD + 1; i < N; i++) {
        const q = sp[i - 1];
        const p = sp[i];
        const r = sp[i - 2];
        let a = Math.atan2(p.y - q.y, p.x - q.x);
        const a0 = Math.atan2(q.y - r.y, q.x - r.x);
        const lim = i <= 5 ? 0.22 : (i <= TAIL0 ? 0.17 : 0.33);
        a = a0 + clamp(angDiff(a0, a), -lim, lim);
        p.x = q.x + Math.cos(a) * SEG * S;
        p.y = q.y + Math.sin(a) * SEG * S;
      }

      this._stepFeet(dt);
      this._tickLife(dt);
    }

    pose() {
      const S = this.S;
      const sp = this.spine;
      const t = this.time;
      const wv = (this.noWave ? 0 : 1) * (1 - this.baskCurl * 0.88);
      const spf = clamp(this.speed / S / 120, 0, 1);
      const pts = sp.map(p => ({ x: p.x, y: p.y }));

      for (let i = TAIL0; i < N; i++) {
        const a = sp[i - 1];
        const b = sp[Math.min(i + 1, N - 1)];
        let tx = a.x - b.x;
        let ty = a.y - b.y;
        const l = Math.hypot(tx, ty) || 1;
        tx /= l;
        ty /= l;
        const u = (i - TAIL0) / (N - 1 - TAIL0);
        const off =
          S *
          (wv *
            ((1.5 + 2.6 * spf) * Math.pow(u, 1.38) * Math.sin(t * (2.6 + 2.5 * spf) - i * 0.33) -
              this.sway * spf * 5.6 * Math.pow(u, 1.2)) +
            this.kick * 8.5 * Math.pow(u, 1.28));
        pts[i].x += -ty * off;
        pts[i].y += tx * off;
      }

      const T = [];
      const R = [];
      const w = [];
      const br = this.noWave ? 1 : (1 + 0.026 * Math.sin(t * 2.1));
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
        // Respiro morbido concentrato sul torace/pancia
        const bellyFactor = i >= 4 && i <= 11 ? br : 1;
        w[i] = WIDTH[i] * S * bellyFactor;
      }

      const legs = LEGS.map((L, i) => {
        const Tt = T[L.idx];
        const Rr = R[L.idx];
        const A = {
          x: pts[L.idx].x + Rr.x * L.side * w[L.idx] * 0.42,
          y: pts[L.idx].y + Rr.y * L.side * w[L.idx] * 0.42
        };
        const F0 = this._foot(i);
        const l1 = L.l1 * S;
        const l2 = L.l2 * S;
        const dx = F0.x - A.x;
        const dy = F0.y - A.y;
        const d0 = Math.hypot(dx, dy) || 1;
        const ux = dx / d0;
        const uy = dy / d0;
        const d = Math.min(d0, (l1 + l2) * 0.998);
        const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
        const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
        let px = -uy;
        let py = ux;
        // Gomiti e ginocchia sempre piegati verso l'esterno come nella reference
        if (px * Rr.x * L.side + py * Rr.y * L.side < 0) {
          px = -px;
          py = -py;
        }
        const E = { x: A.x + ux * a + px * h, y: A.y + uy * a + py * h };
        const F = { x: A.x + ux * d, y: A.y + uy * d };
        const fa = Math.atan2(F.y - E.y, F.x - E.x);
        const ba = Math.atan2(Tt.y, Tt.x);
        return { A, E, F, dir: fa + angDiff(fa, ba) * 0.42 };
      });

      // Occhi sporgenti sui lati della testa a goccia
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
          len: this.tongue * 11.5 * S
        }
      };
    }
  }

  /* Catmull-Rom chiusa -> spline cubica continua */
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

      // Area touch/click ergonomica (>=44px anche su mobile) centrata sul corpo senza coprire il logo
      this.hitZone = mk("circle", {
        class: "geko-hit-zone",
        fill: "transparent"
      }, this.root);

      // Lingua Rosso Kanal (sotto il muso)
      this.tongue = mk("path", {
        fill: "none",
        stroke: PALETTE.tongue,
        "stroke-width": f(1.9 * S),
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        visibility: "hidden"
      }, this.root);

      // Zampe con braccio, avambraccio, palmo e 3 dita a polpastrello tondo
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

      // Corpo continuo testa-collo-dorso-coda
      this.body = mk("path", {
        fill: PALETTE.body,
        stroke: PALETTE.body,
        "stroke-width": f(0.8 * S),
        "stroke-linejoin": "round"
      }, this.root);

      // Calotte oculari sporgenti + sclera bianca + pupilla + riflesso + palpebra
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
      this.tongue.setAttribute("stroke-width", f(1.9 * S));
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
        this.hitZone.setAttribute("r", f(Math.max(26, 42 * S)));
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
          d += `M${f(x1)} ${f(y1)}l${f(Math.cos(a + s) * 3.2 * S)} ${f(Math.sin(a + s) * 3.2 * S)}`;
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
     STATO RUNTIME SINGLETON (HERO IDLE + ROAMING NPC + MOOD + HUD)
     ========================================================================== */
  const reducedMotion = Boolean(
    global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  let cfg = DEFAULT_CONFIG;
  let currentRoute = "archivio";

  // Hero stage (ancorato a #hero-logo-slot)
  let heroSlotEl = null;
  let heroStageEl = null;
  let heroSvgEl = null;
  let heroRig = null;
  let heroView = null;

  // Roam overlay fullscreen
  let roamLayerEl = null;
  let roamSvgEl = null;
  let roamRig = null;
  let roamView = null;

  // Fumetto & HUD
  let thoughtEl = null;
  let hudBarEl = null;
  let moodMenuOpen = false;

  // "hidden" | "emerging" | "basking" | "retreating" | "roaming"
  let mode = "hidden";
  let heroPhaseT = 0;
  let rafId = 0;
  let lastTs = 0;
  let thoughtHideTimer = 0;
  let followEntryTimer = 0;
  let emergeDelayTimer = 0;

  // Selettore mood: "auto" | "quieto" | "curioso" | "giocoso" | "scatenato"
  let selectedMood = "auto";
  let activeEmotion = "curioso"; // emozione corrente effettiva
  let autoMoodTimer = 18;
  const AUTO_CYCLE = ["curioso", "giocoso", "scatenato", "quieto"];
  let autoCycleIdx = 0;

  // Puntatore mouse / touch
  const pointer = {
    x: -999,
    y: -999,
    active: false,
    lastMove: 0
  };

  // Doppio tap mobile
  let lastTapTime = 0;
  let lastTapX = 0;
  let lastTapY = 0;

  // Cervello roaming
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
    homeClipX: null,
    popT: 1,
    endT: -1
  };

  // Cache elementi pagina e mappa elementi spostati (usa CSS translate/rotate!)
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
  const messedElements = new Map(); // el -> { x, y, r, tr, tl, ro, lastBrush }

  function getHeroScale() {
    return window.innerWidth <= 780 ? 0.50 : 0.72;
  }

  function getRoamScale() {
    return window.innerWidth <= 780 ? 0.96 : 1.08;
  }

  /* Verifica se siamo in una zona protetta (Portfolio, CV, Lightbox, Tavola Zoom/Pan, Book Fullscreen)
     dove il Geko fa solo compagnia curiosa senza scompigliare nulla */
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

    // Bordo destro della C (linea della "roccia" sotto cui sparisce/emerge il geco)
    const cClipX = (svgR.left - stageR.left) + svgR.width * 0.91;
    const hideX = cClipX - 78 * S;
    const hideY = (svgR.top - stageR.top) + svgR.height * 0.56;

    const baskOffset = isMobile ? 20 : 38;
    const rawBaskX = (svgR.left - stageR.left) + svgR.width + baskOffset;
    // Evita overflow orizzontale su mobile (coda a J si estende ~58*S a destra della nuca)
    const maxBaskX = (window.innerWidth - stageR.left) - (isMobile ? 34 : 58);
    const baskX = Math.min(rawBaskX, maxBaskX);
    const baskY = (svgR.top - stageR.top) + svgR.height * (isMobile ? 0.34 : 0.36);

    return {
      cClipX,
      cClipViewportX: svgR.left + svgR.width * 0.91,
      hideX,
      hideY,
      hideViewportX: svgR.left + svgR.width * 0.91 - 85 * S,
      hideViewportY: svgR.top + svgR.height * 0.56,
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
      heroStageEl.style.clipPath = `inset(-120px -260px -140px ${f(cClipX)}px)`;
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
    // REGOLA ASSOLUTA: MAI fumetti fuori dalla modalità roaming (idle 100% silenzioso)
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
    if (roamRig.speed < 48 * roamRig.S) return;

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

    // Quelli fuori visuale vengono sistemati silenziosamente
    offScreen.forEach(el => restoreSingleElement(el));

    if (!onScreen.length) return false;

    // Ordina per vicinanza al geco così cammina da un "giocattolo" all'altro in modo naturale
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
        // È uscito dallo schermo durante lo scroll: raddrizzalo e passa al prossimo
        brain.tidyQueue.shift();
        restoreSingleElement(nextEl);
        continue;
      }
      brain.action = "tidy";
      brain.targetEl = nextEl;
      brain.tx = clamp(r.left + r.width * 0.5, 42, vw - 42);
      brain.ty = clamp(r.top + r.height * 0.5, 74, vh - 36);
      brain.speed = 1.05;
      brain.t = 0;
      brain.dur = 5.5;
      roamRig.yawT = 0;
      return;
    }
    // Finito di rimettere a posto tutto!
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

    // Quando passa a Quieto (in Auto dopo Scatenato, o scelto dall'utente) e c'è disordine:
    // va lì e rimette a posto autonomamente un pezzo alla volta!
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
      // Scatenato dura un po' meno così non stanca, Quieto/Curioso un po' di più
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
      // Bordi tranquilli per mood Quieto / Safe Zone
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
      if (Math.random() < (emo === "curioso" ? 0.72 : 0.42)) roamRig.tongueT = 0.44;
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
        brain.speed = 0.66;
        brain.dur = 5.5;
        brain.t = 0;
        brain.after = () => maybeChatter(0.12);
        roamRig.yawT = 0;
        return;
      }
      enterPause(rand(2.2, 4.2));
      return;
    }

    if (emo === "curioso") {
      // Si avvicina a titoli/foto per annusarli e osservarli, senza spostarli!
      if (roll < 0.58 && !isFullscreenViewerOpen()) {
        const t = pickInspectOrChaosTarget(false);
        if (t) {
          brain.action = "go";
          brain.tx = t.x;
          brain.ty = t.y;
          brain.speed = 0.96;
          brain.dur = 4.6;
          brain.t = 0;
          brain.after = () => {
            if (roamRig) {
              roamRig.tongueT = 0.44;
              roamRig.yawT = rand(-0.65, 0.65);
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
      brain.speed = 0.95;
      brain.dur = 4.5;
      brain.t = 0;
      brain.after = () => maybeChatter(0.22);
      return;
    }

    if (emo === "giocoso") {
      if (hasRecentPtr && roll < 0.48) {
        brain.action = "chase";
        brain.speed = 1.68;
        brain.t = 0;
        brain.dur = rand(2.0, 3.4);
        roamRig.yawT = 0;
        return;
      }
      if (roll < 0.86) {
        const s = randomScreenSpot(false);
        brain.action = "go";
        brain.tx = s.x;
        brain.ty = s.y;
        brain.speed = 1.72;
        brain.t = 0;
        brain.dur = 3.6;
        brain.after = () => {
          if (roamRig) roamRig.kick = pick([-1, 1]);
          maybeChatter(0.38);
        };
        return;
      }
      enterPause(rand(0.7, 1.5));
      return;
    }

    // emo === "scatenato" (fuori dalle zone protette)
    if (!isSafeZone() && roll < 0.62 && messedElements.size < 12) {
      const t = pickInspectOrChaosTarget(true);
      if (t) {
        brain.action = "pounce";
        brain.targetEl = t.el;
        brain.tx = t.x;
        brain.ty = t.y;
        brain.speed = 1.55;
        brain.t = 0;
        brain.dur = 4.0;
        roamRig.yawT = 0;
        return;
      }
    }
    if (hasRecentPtr && roll < 0.80) {
      brain.action = "chase";
      brain.speed = 1.85;
      brain.t = 0;
      brain.dur = rand(1.8, 3.0);
      return;
    }
    const s = randomScreenSpot(false);
    brain.action = "go";
    brain.tx = s.x;
    brain.ty = s.y;
    brain.speed = 1.85;
    brain.t = 0;
    brain.dur = 3.5;
    brain.after = () => maybeChatter(0.5);
  }

  /* ================= EMERGE / RETREAT HERO (IDLE SILENZIOSO) ================= */
  function ensureHeroStage(slotEl) {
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

    // Doppio clic desktop -> sveglia Easter Egg
    heroSvgEl.addEventListener("dblclick", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (mode === "basking" || mode === "emerging") {
        startRoaming();
      }
    });

    // Doppio tap mobile -> sveglia Easter Egg (singolo tap NON fa nulla in idle!)
    heroSvgEl.addEventListener("touchend", (e) => {
      if (mode !== "basking" && mode !== "emerging") return;
      const touch = e.changedTouches && e.changedTouches[0];
      if (!touch) return;
      const now = performance.now();
      const dtTap = now - lastTapTime;
      const dist = Math.hypot(touch.clientX - lastTapX, touch.clientY - lastTapY);
      if (dtTap > 0 && dtTap < 340 && dist < 32) {
        e.preventDefault();
        e.stopPropagation();
        lastTapTime = 0;
        startRoaming();
      } else {
        lastTapTime = now;
        lastTapX = touch.clientX;
        lastTapY = touch.clientY;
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

  /* ================= ROAMING OVERLAY: WAKE, POKE, HOME ================= */
  function ensureRoamLayer() {
    if (roamLayerEl && document.body.contains(roamLayerEl)) return roamLayerEl;
    roamLayerEl = document.createElement("div");
    roamLayerEl.className = "geko-roam-layer";
    roamLayerEl.setAttribute("aria-hidden", "true");
    roamSvgEl = mk("svg", { class: "geko-live-svg geko-roam-svg" }, roamLayerEl);
    const S = getRoamScale();
    roamRig = new Rig(S);
    roamView = new View(roamSvgEl, S);
    document.body.appendChild(roamLayerEl);
    return roamLayerEl;
  }

  function isHitOnRoamGeko(clientX, clientY) {
    if (mode !== "roaming" || !roamRig) return false;
    const r = 20 * roamRig.S;
    return roamRig.spine.some(pt => Math.hypot(pt.x - clientX, pt.y - clientY) < r);
  }

  function pokeRoamGeko() {
    if (mode !== "roaming" || !roamRig || brain.action === "home") return;
    roamRig.kick = pick([-1, 1]);
    roamRig.tongueT = 0.44;
    sayText(pick(BUILTIN_LINES.reactions), 2300);
    spawnFlyingEmote();
  }

  function startRoaming() {
    if (mode === "roaming") return;
    clearTimeout(emergeDelayTimer);

    const S = getRoamScale();
    ensureRoamLayer();
    roamRig.setScale(S);

    // Parte esattamente dalla posizione corrente del Geko accanto alla C (senza tagli!)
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
    brain.endT = -1;
    brain.homeClipX = null;
    roamLayerEl.style.clipPath = "none";

    mode = "roaming";
    scanTargets();
    showHudBar();
    sayText(pick(BUILTIN_LINES.greetings), 2600);
    spawnFlyingEmote();
    decideNextRoamAction();
    ensureLoop();
  }

  /* Richiamo morbido: rimette tutto a posto a cascata mentre il Geko CORRE
     verso la "C" di GIP-ARC e ci si infila sotto (coda per ultima!),
     oppure esce dal bordo schermo se il logo Hero non è visibile */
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
    brain.dur = 4.2;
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

    // Altrimenti corre fuori dal bordo più vicino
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
        // Dopo essersi infilato sotto la C, risbuca silenzioso a prendere il sole al suo posto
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
    brain.speed = 1.65;
    brain.t = 0;
    brain.dur = 2.6;
    scanTargets();
    updateHudState();
    ensureLoop();
  }

  /* ================= LOOP PRINCIPALE 60FPS ================= */
  function tick(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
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

      // Sguardo sottile verso il cursore se vicino, restando 100% silenzioso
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
        const dist = Math.hypot(a.baskX - heroRig.pos.x, a.baskY - heroRig.pos.y);
        // Cammina fuori da sotto la C fino al punto sole
        if (dist > 7 * heroRig.S && heroPhaseT < 1.35) {
          applyHeroClip(true, a.cClipX);
          heroRig.step(dt, { x: a.baskX, y: a.baskY, speed: 0.92 });
        } else {
          // Tutta la coda è uscita dalla C: rilassa nella posa a J
          const tailOut = heroRig.spine[N - 1].x > a.cClipX + 2;
          if (tailOut) applyHeroClip(false);
          heroRig.relaxToBask(dt, a.baskX, a.baskY, -113 * Math.PI / 180);
          if (heroPhaseT > 1.85) {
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
        heroRig.step(dt, { x: a.hideX - 38 * heroRig.S, y: a.hideY, speed: 1.55 });
        heroView.draw(heroRig.pose());

        // Appena anche la punta della coda è passata dietro la C, spegne il loop
        const allUnderC = heroRig.spine.every(pt => pt.x < a.cClipX - 2);
        if (allUnderC || heroPhaseT > 1.15) {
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
          stepTarget = { x: ht.approachX, y: ht.approachY, speed: 1.65 };
          if (d < 26 * S || brain.t > 2.6) {
            ht.phase = "tuck";
            brain.t = 0;
            // Attiva la maschera sul bordo della C così sparisce testa -> corpo -> coda sotto la C!
            if (roamLayerEl) {
              roamLayerEl.style.clipPath = `inset(0px 0px 0px ${f(ht.clipX)}px)`;
            }
          }
        } else if (ht.toHeroC && ht.phase === "tuck") {
          stepTarget = { x: ht.underX - 45 * S, y: ht.underY, speed: 1.45 };
          const allUnder = roamRig.spine.every(pt => pt.x < ht.clipX - 2);
          if (allUnder || brain.t > 1.3) {
            finishRoamingImmediate();
            return;
          }
        } else {
          // Uscita dal bordo schermo
          stepTarget = { x: ht.underX, y: ht.underY, speed: 1.7 };
          const allOut = roamRig.spine.every(pt => pt.x < -12 || pt.x > vw + 12 || pt.y < -12 || pt.y > vh + 12);
          if (allOut || brain.t > 2.5) {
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
            // Arrivato sul "giocattolo": piccolo colpetto col muso e lo raddrizza!
            brain.tidyQueue.shift();
            restoreSingleElement(el);
            roamRig.tongueT = 0.44;
            roamRig.yawT = rand(-0.4, 0.4);
            if (Math.random() < 0.38) sayText(pick(BUILTIN_LINES.tidyStep), 1900);
            brain.action = "pause";
            brain.t = 0;
            brain.dur = 0.45;
            brain.after = () => stepNextTidyTarget();
          } else {
            stepTarget = { x: brain.tx, y: brain.ty, speed: 1.12 };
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
      } else if (brain.action === "chase") {
        roamRig.bounds = { x0: margin, y0: 66, x1: vw - margin, y1: vh - margin };
        const tx = clamp(pointer.x, margin, vw - margin);
        const ty = clamp(pointer.y, 70, vh - margin);
        const d = Math.hypot(tx - roamRig.pos.x, ty - roamRig.pos.y);
        if (d < 32 * S || brain.t >= brain.dur) {
          roamRig.tongueT = 0.44;
          maybeChatter(0.32);
          enterPause(rand(0.6, 1.3));
        } else {
          stepTarget = { x: tx, y: ty, speed: brain.speed };
        }
      } else if (brain.action === "go") {
        roamRig.bounds = { x0: margin, y0: 66, x1: vw - margin, y1: vh - margin };
        const d = Math.hypot(brain.tx - roamRig.pos.x, brain.ty - roamRig.pos.y);
        if (d < 16 * S || brain.t >= brain.dur) {
          const cb = brain.after;
          enterPause(getEffectiveEmotion() === "quieto" ? rand(2.0, 3.8) : rand(0.65, 1.4));
          if (cb) cb();
        } else {
          stepTarget = { x: brain.tx, y: brain.ty, speed: brain.speed };
        }
      } else {
        // pause
        roamRig.bounds = { x0: margin, y0: 66, x1: vw - margin, y1: vh - margin };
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

      // Leggero stretch morbido da taglia Hero a taglia Roaming nei primi 0.42s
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

  /* ================= LISTENER GLOBALI (MOUSE, TOUCH, SCROLL ANTICIPATO, ESC) ================= */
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

    // Chiudi menu mood cliccando fuori; gestisci tap/click sul Geko sveglio
    window.addEventListener("click", (e) => {
      if (moodMenuOpen && hudBarEl && !hudBarEl.contains(e.target)) {
        moodMenuOpen = false;
        updateHudState();
      }
      if (mode === "roaming" && e.detail < 2 && isHitOnRoamGeko(e.clientX, e.clientY)) {
        pokeRoamGeko();
      }
    });

    window.addEventListener("dblclick", (e) => {
      if (mode === "roaming" && isHitOnRoamGeko(e.clientX, e.clientY)) {
        e.preventDefault();
        sendHome(true);
      }
    });

    // Mobile: tap su pagina in mood Giocoso attira il Geko; doppio tap sul Geko lo rimanda a casa
    window.addEventListener("touchend", (e) => {
      if (mode !== "roaming") return;
      const touch = e.changedTouches && e.changedTouches[0];
      if (!touch) return;
      if (hudBarEl && hudBarEl.contains(e.target)) return;

      pointer.x = touch.clientX;
      pointer.y = touch.clientY;
      pointer.active = true;
      pointer.lastMove = performance.now();

      if (isHitOnRoamGeko(touch.clientX, touch.clientY)) {
        const now = performance.now();
        const dtTap = now - lastTapTime;
        const dist = Math.hypot(touch.clientX - lastTapX, touch.clientY - lastTapY);
        if (dtTap > 0 && dtTap < 340 && dist < 36) {
          e.preventDefault();
          lastTapTime = 0;
          sendHome(true);
        } else {
          lastTapTime = now;
          lastTapX = touch.clientX;
          lastTapY = touch.clientY;
          pokeRoamGeko();
        }
      } else if (getEffectiveEmotion() === "giocoso" && brain.action !== "home" && brain.action !== "tidy") {
        // Se tocchi lo schermo in mood Giocoso, corre curioso verso il punto toccato!
        if (!isFullscreenViewerOpen()) {
          brain.action = "go";
          brain.tx = clamp(touch.clientX, 40, window.innerWidth - 40);
          brain.ty = clamp(touch.clientY, 76, window.innerHeight - 40);
          brain.speed = 1.75;
          brain.t = 0;
          brain.dur = 3.0;
        }
      }
    }, { passive: false });

    // Anticipa il rientro sotto la C appena inizia lo scroll (prima ancora che GIP-ARC scivoli nella topbar!)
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
      // Non rubare Esc a Lightbox o Visualizzatore Tavole/Book a schermo intero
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
      // Il DOM di #app è stato rigenerato: pulisci riferimenti vecchi
      messedElements.clear();
      brain.tidyQueue = [];
      heroSlotEl = slotEl || null;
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

    // Easter Egg NON attivo: compare silenzioso solo in Archivio sotto la C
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
