/* ==========================================================================
   GIP-ARC - MOTORE MODALITÀ CANTIERE (GLOBALE & SINGOLE SEZIONI)
   File: js/cantiere.js
   ========================================================================== */

(function (global) {
  "use strict";

  const DEFAULT_SECTIONS = [
    { key: "archivio",   label: "Archivio (Home)" },
    { key: "progetti",   label: "Progetti" },
    { key: "viaggi",     label: "Viaggi" },
    { key: "making",     label: "Making" },
    { key: "coding",     label: "Coding" },
    { key: "wip",        label: "WIP" },
    { key: "portfolio",  label: "Portfolio" },
    { key: "cv",         label: "CV / Info" },
    { key: "mappamondo", label: "Mappamondo 3D" }
  ];

  const DEFAULT_CANTIERE = {
    global: false,
    title: "Sito in cantiere.",
    message: "Sto aggiornando l'archivio, riorganizzando i progetti e preparando nuovi contenuti. Torna a trovarmi tra poco.",
    eta: "",
    sections: {}
  };

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getValidEmail(cfg) {
    const em = String((cfg && cfg.email) || "").trim();
    if (!em || /esempio\.com|example\.com/i.test(em)) return "";
    return em;
  }

  const FALLBACK_CATS = [
    { key: "progetti", label: "Progetti" },
    { key: "viaggi",   label: "Viaggi" },
    { key: "making",   label: "Making" },
    { key: "coding",   label: "Coding" }
  ];

  const RESERVED_KEYS = new Set(["archivio", "wip", "portfolio", "cv", "mappamondo", "item"]);

  function slugKey(raw) {
    return String(raw || "")
      .trim()
      .toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  function getDynamicCategories(siteCfg) {
    const baseCfg = siteCfg || global.SITE_CONFIG || {};
    if (Array.isArray(baseCfg.categories) && baseCfg.categories.length) {
      const seen = new Set();
      const out = [];
      baseCfg.categories.forEach(c => {
        if (!c) return;
        const key = slugKey(c.key || c.label);
        const label = String(c.label || c.key || "").trim();
        if (!key || !label || RESERVED_KEYS.has(key) || seen.has(key)) return;
        seen.add(key);
        out.push({ key, label });
      });
      if (out.length) return out;
    }
    return FALLBACK_CATS.map(c => ({ ...c }));
  }

  function getDynamicSections(siteCfg) {
    const baseCfg = siteCfg || global.SITE_CONFIG || {};
    const navLabels = baseCfg.navLabels || {};
    const cats = getDynamicCategories(baseCfg);
    return [
      { key: "archivio",   label: `${navLabels.archivio || "Archivio"} (Home)` },
      ...cats.map(c => ({ key: c.key, label: navLabels[c.key] || c.label })),
      { key: "wip",        label: navLabels.wip || "WIP" },
      { key: "portfolio",  label: navLabels.portfolio || "Portfolio" },
      { key: "cv",         label: navLabels.cv || "CV / Info" },
      { key: "mappamondo", label: "Mappamondo 3D" }
    ];
  }

  function hasPreviewBypass() {
    try {
      const params = new URLSearchParams(global.location.search || "");
      return params.get("preview") === "1";
    } catch (_) {
      return false;
    }
  }

  function getConfig(siteCfg) {
    const baseCfg = siteCfg || global.SITE_CONFIG || {};
    const raw = (baseCfg && typeof baseCfg.cantiere === "object" && baseCfg.cantiere) || {};
    const sections = {};
    const dynSections = getDynamicSections(baseCfg);

    // Preserva anche eventuali chiavi salvate in precedenza
    if (raw.sections && typeof raw.sections === "object") {
      Object.keys(raw.sections).forEach(k => {
        const val = raw.sections[k];
        if (["active", "cantiere", "hidden"].includes(val)) sections[k] = val;
      });
    }

    dynSections.forEach(s => {
      const val = raw.sections && raw.sections[s.key];
      sections[s.key] = ["active", "cantiere", "hidden"].includes(val) ? val : "active";
    });

    return {
      global: raw.global === true,
      title: String(raw.title || "").trim() || DEFAULT_CANTIERE.title,
      message: String(raw.message || "").trim() || DEFAULT_CANTIERE.message,
      eta: String(raw.eta || "").trim(),
      sections
    };
  }

  function isGlobalActive(siteCfg) {
    if (hasPreviewBypass()) return false;
    return getConfig(siteCfg).global === true;
  }

  function getSectionStatus(sectionKey, siteCfg) {
    if (hasPreviewBypass()) return "active";
    const cfg = getConfig(siteCfg);
    return cfg.sections[sectionKey] || "active";
  }

  function isSectionBlocked(sectionKey, siteCfg) {
    const st = getSectionStatus(sectionKey, siteCfg);
    return st === "cantiere" || st === "hidden";
  }

  function getSectionLabel(sectionKey, siteCfg) {
    const baseCfg = siteCfg || global.SITE_CONFIG || {};
    const navLabels = baseCfg.navLabels || {};
    if (typeof navLabels[sectionKey] === "string" && navLabels[sectionKey].trim()) {
      return navLabels[sectionKey].trim();
    }
    const found = getDynamicSections(baseCfg).find(s => s.key === sectionKey);
    return found ? found.label : sectionKey;
  }

  /* Ricostruisce dinamicamente le voci della barra in alto (Archivio + Categorie + WIP in #main-nav, Portfolio + CV a destra) */
  function rebuildPublicNavbar(siteCfg, rootEl, pagePrefix = "") {
    const root = rootEl || document;
    const baseCfg = siteCfg || global.SITE_CONFIG || {};
    const navLabels = baseCfg.navLabels || {};
    const cats = getDynamicCategories(baseCfg);
    const navEl = root.querySelector ? root.querySelector("#main-nav") : null;

    if (navEl) {
      const items = [
        { key: "archivio", label: (navLabels.archivio || "").trim() || "Archivio" },
        ...cats.map(c => ({
          key: c.key,
          label: (navLabels[c.key] || "").trim() || c.label
        })),
        { key: "wip", label: (navLabels.wip || "").trim() || "WIP" }
      ];

      navEl.innerHTML = items.map(it =>
        `<a href="${esc(pagePrefix)}#${esc(it.key)}" data-nav="${esc(it.key)}">${esc(it.label)}</a>`
      ).join("");
    }

    if (root.querySelectorAll) {
      root.querySelectorAll('[data-nav="portfolio"]').forEach(pfBtn => {
        pfBtn.textContent = (navLabels.portfolio || "").trim() || "Portfolio";
      });
      root.querySelectorAll('[data-nav="cv"]').forEach(cvBtn => {
        cvBtn.textContent = (navLabels.cv || "").trim() || "CV / Info";
      });
    }

    applyNavbarStates(baseCfg, root);
  }

  /* Aggiorna visibilità e badge cantiere sulla navbar pubblica */
  function applyNavbarStates(siteCfg, rootEl) {
    const root = rootEl || document;
    const cfg = getConfig(siteCfg);
    const bypass = hasPreviewBypass();

    root.querySelectorAll("[data-nav]").forEach(el => {
      const key = el.dataset.nav;
      if (!key) return;
      const status = bypass ? "active" : (cfg.sections[key] || "active");
      el.style.display = status === "hidden" ? "none" : "";
      el.classList.toggle("is-section-cantiere", status === "cantiere");
    });
  }

  /* HTML della schermata Cantiere per singola sezione/categoria */
  function buildSectionHTML(sectionKey, customLabel, siteCfg, options = {}) {
    const baseCfg = siteCfg || global.SITE_CONFIG || {};
    const cCfg = getConfig(baseCfg);
    const status = getSectionStatus(sectionKey, baseCfg);
    const label = customLabel || getSectionLabel(sectionKey, baseCfg);
    const email = getValidEmail(baseCfg);
    const backHref = options.backHref || "#archivio";
    const backLabel = options.backLabel || "← Torna all'Archivio";
    const showBack = sectionKey !== "archivio" && getSectionStatus("archivio", baseCfg) === "active";

    const pillText = status === "hidden" ? "Sezione temporaneamente nascosta" : "Sezione in cantiere";
    const heading = status === "hidden"
      ? `${label} non disponibile.`
      : `${label} in allestimento.`;
    const bodyText = status === "hidden"
      ? `Questa area del sito è stata temporaneamente congelata durante i lavori di aggiornamento.`
      : `Sto riorganizzando e aggiornando i contenuti di ${label}. Tornerà online a breve.`;

    return `
      <section class="cantiere-section-stage" aria-label="Sezione in cantiere">
        <div class="cantiere-card">
          <div class="cantiere-tape" aria-hidden="true"></div>
          <div class="cantiere-card-body">
            <div class="cantiere-head-row">
              <span class="cantiere-pill">
                <span class="cantiere-dot" aria-hidden="true"></span>
                ${esc(pillText)}
              </span>
              <span class="cantiere-section-tag notranslate">/${esc(sectionKey)}</span>
            </div>

            <h1 class="cantiere-title">${esc(heading)}</h1>
            <p class="cantiere-text">${esc(bodyText)}</p>

            <div class="cantiere-meter" aria-hidden="true">
              <div class="cantiere-meter-bar"></div>
            </div>

            ${cCfg.eta ? `
              <div class="cantiere-meta-row">
                <span>Riapertura stimata: <strong>${esc(cCfg.eta)}</strong></span>
              </div>
            ` : ""}

            <div class="cantiere-actions">
              ${showBack ? `<a href="${esc(backHref)}" class="btn-black">${esc(backLabel)}</a>` : ""}
              ${email ? `<a href="mailto:${esc(email)}" class="btn-black cantiere-btn-ghost">Scrivi una mail ↗</a>` : ""}
            </div>
          </div>
        </div>
      </section>
    `;
  }

  const DEFAULT_CANTIERE_PHRASES = [
    "Stiamo lavorando per questa cosa",
    "Qui c'è ancora cantiere aperto...",
    "Sto sistemando i pezzi, torna presto",
    "Un bullone alla volta...",
    "Lavori in corso, ci vuole un attimo"
  ];

  function getCantierePhrases(siteCfg) {
    const baseCfg = siteCfg || global.SITE_CONFIG || {};
    const raw = baseCfg.geko && Array.isArray(baseCfg.geko.cantierePhrases) ? baseCfg.geko.cantierePhrases : [];
    const clean = raw.map(s => String(s || "").trim()).filter(Boolean);
    return clean.length ? clean : DEFAULT_CANTIERE_PHRASES.slice();
  }

  function injectCantiereGekoCSS(targetDoc) {
    const doc = targetDoc || document;
    if (doc.getElementById("giparc-cantiere-geko-css")) return;
    const st = doc.createElement("style");
    st.id = "giparc-cantiere-geko-css";
    st.textContent = `
      .cantiere-section-stage,
      .cantiere-global-overlay {
        position: relative;
        overflow: hidden;
      }
      .cantiere-geko-layer {
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 4;
        overflow: hidden;
      }
      .cantiere-geko-actor {
        position: absolute;
        top: 0;
        left: 0;
        will-change: transform;
        pointer-events: none;
      }
      .cantiere-geko-sprite {
        width: 58px;
        height: 36px;
        transform-origin: center center;
        transition: transform 0.35s ease;
      }
      .cantiere-geko-sprite svg {
        width: 100%;
        height: 100%;
        display: block;
        overflow: visible;
      }
      .cantiere-geko-actor.is-walking .cg-tail {
        transform-origin: 14px 18px;
        animation: cgTailSlow 1.1s ease-in-out infinite;
      }
      .cantiere-geko-actor.is-walking .cg-leg-a {
        transform-origin: 24px 18px;
        animation: cgLegA 0.95s ease-in-out infinite;
      }
      .cantiere-geko-actor.is-walking .cg-leg-b {
        transform-origin: 36px 18px;
        animation: cgLegB 0.95s ease-in-out infinite;
      }
      .cantiere-geko-actor:not(.is-walking) .cg-body {
        transform-origin: 32px 18px;
        animation: cgBreathe 3.2s ease-in-out infinite;
      }
      @keyframes cgTailSlow {
        0%, 100% { transform: rotate(-6deg); }
        50% { transform: rotate(6deg); }
      }
      @keyframes cgLegA {
        0%, 100% { transform: rotate(-10deg); }
        50% { transform: rotate(10deg); }
      }
      @keyframes cgLegB {
        0%, 100% { transform: rotate(10deg); }
        50% { transform: rotate(-10deg); }
      }
      @keyframes cgBreathe {
        0%, 100% { transform: translateY(0); }
        50% { transform: translateY(-1.2px); }
      }
      .cantiere-geko-bubble {
        position: absolute;
        bottom: calc(100% + 10px);
        left: 50%;
        transform: translateX(-50%) translateY(4px);
        min-width: 150px;
        max-width: 240px;
        padding: 7px 12px;
        background: #ffffff;
        color: #111111;
        border: 1px solid rgba(15, 15, 15, 0.16);
        border-radius: 14px;
        box-shadow: 0 8px 22px rgba(0, 0, 0, 0.08);
        font-family: "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif;
        font-size: 0.78rem;
        font-weight: 500;
        line-height: 1.35;
        text-align: center;
        white-space: normal;
        opacity: 0;
        transition: opacity 0.28s ease, transform 0.28s ease;
      }
      .cantiere-geko-bubble::after {
        content: "";
        position: absolute;
        left: 50%;
        bottom: -5px;
        width: 8px;
        height: 8px;
        background: #ffffff;
        border-right: 1px solid rgba(15, 15, 15, 0.16);
        border-bottom: 1px solid rgba(15, 15, 15, 0.16);
        transform: translateX(-50%) rotate(45deg);
      }
      .cantiere-geko-bubble.is-visible {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
    `;
    document.head.appendChild(st);
  }

  function buildCantiereGekoSVG() {
    return `
      <svg viewBox="0 0 64 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <g class="cg-tail">
          <path d="M16 19 C9 21, 5 17, 3 13" stroke="#141414" stroke-width="3.6" stroke-linecap="round"/>
        </g>
        <g class="cg-leg-a">
          <path d="M23 20 L19 29 M19 29 L16 30 M19 29 L21 31" stroke="#141414" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M25 16 L22 9 M22 9 L19 8" stroke="#141414" stroke-width="2.2" stroke-linecap="round"/>
        </g>
        <g class="cg-leg-b">
          <path d="M39 20 L43 29 M43 29 L41 31 M43 29 L46 29" stroke="#141414" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M40 16 L44 10 M44 10 L47 9" stroke="#141414" stroke-width="2.2" stroke-linecap="round"/>
        </g>
        <g class="cg-body">
          <path d="M15 19 C22 14, 34 14, 44 16 C51 15, 57 17, 57 20 C57 23, 51 24, 44 23 C34 24, 22 23, 15 19 Z" fill="#141414"/>
          <!-- Caschetto giallo cantiere minimal -->
          <path d="M46 15.5 C46.5 11.2, 53.8 11.2, 54.6 15.6 Z" fill="#f2c438" stroke="#141414" stroke-width="1.3" stroke-linejoin="round"/>
          <line x1="44.8" y1="15.7" x2="56.2" y2="15.7" stroke="#141414" stroke-width="1.5" stroke-linecap="round"/>
          <circle cx="51.2" cy="18.5" r="2.1" fill="#ffffff"/>
          <circle cx="51.9" cy="18.4" r="1.1" fill="#0f0f0f"/>
        </g>
      </svg>
    `;
  }

  function mountCantiereGeko(stageEl, siteCfg) {
    if (!stageEl || stageEl.dataset.cantiereGekoMounted === "1") return;
    stageEl.dataset.cantiereGekoMounted = "1";
    const doc = stageEl.ownerDocument || document;
    injectCantiereGekoCSS(doc);

    const layer = doc.createElement("div");
    layer.className = "cantiere-geko-layer";
    layer.setAttribute("aria-hidden", "true");
    layer.innerHTML = `
      <div class="cantiere-geko-actor is-walking">
        <div class="cantiere-geko-bubble"></div>
        <div class="cantiere-geko-sprite">${buildCantiereGekoSVG()}</div>
      </div>
    `;
    stageEl.appendChild(layer);

    const actor = layer.querySelector(".cantiere-geko-actor");
    const sprite = layer.querySelector(".cantiere-geko-sprite");
    const bubble = layer.querySelector(".cantiere-geko-bubble");
    const phrases = getCantierePhrases(siteCfg);
    let phraseIdx = Math.floor(Math.random() * phrases.length);

    function getBounds() {
      const rect = stageEl.getBoundingClientRect();
      const w = Math.max(260, rect.width || stageEl.clientWidth || 360);
      const h = Math.max(220, rect.height || stageEl.clientHeight || 320);
      return { w, h };
    }

    const b0 = getBounds();
    let x = Math.max(40, Math.min(b0.w - 90, b0.w * 0.18));
    let y = Math.max(84, Math.min(b0.h - 56, b0.h * 0.78));
    let targetX = Math.max(40, Math.min(b0.w - 90, b0.w * 0.78));
    let targetY = y;
    let facing = 1;
    let state = "walk"; // "walk" | "pause"
    let pauseUntil = 0;
    let lastTs = performance.now();
    let rafId = 0;

    function pickNextWaypoint() {
      const b = getBounds();
      const marginX = 56;
      const minY = Math.min(b.h - 54, Math.max(92, b.h * 0.16));
      const maxY = Math.max(minY + 20, b.h - 48);
      targetX = marginX + Math.random() * Math.max(40, b.w - marginX * 2 - 58);
      targetY = minY + Math.random() * (maxY - minY);
    }

    function showBubble() {
      const text = phrases[phraseIdx % phrases.length];
      phraseIdx++;
      bubble.textContent = text;
      bubble.classList.add("is-visible");
    }

    function hideBubble() {
      bubble.classList.remove("is-visible");
    }

    setTimeout(() => {
      if (doc.body && doc.body.contains(layer)) showBubble();
    }, 650);

    function step(now) {
      if (!doc.body || !doc.body.contains(stageEl) || !doc.body.contains(layer)) {
        cancelAnimationFrame(rafId);
        return;
      }
      const dt = Math.min(0.05, Math.max(0.008, (now - lastTs) / 1000));
      lastTs = now;

      if (state === "pause") {
        if (now >= pauseUntil) {
          hideBubble();
          pickNextWaypoint();
          state = "walk";
          actor.classList.add("is-walking");
        }
      } else {
        const dx = targetX - x;
        const dy = targetY - y;
        const dist = Math.hypot(dx, dy);
        if (dist < 10) {
          state = "pause";
          actor.classList.remove("is-walking");
          showBubble();
          pauseUntil = now + 3400 + Math.random() * 1800;
        } else {
          // Camminata calma e rilassata (~28 px/sec)
          const speed = 28;
          x += (dx / dist) * speed * dt;
          y += (dy / dist) * speed * dt;
          if (Math.abs(dx) > 4) facing = dx >= 0 ? 1 : -1;
          const tilt = Math.max(-14, Math.min(14, (dy / Math.max(20, Math.abs(dx))) * 18));
          sprite.style.transform = `scaleX(${facing}) rotate(${tilt.toFixed(1)}deg)`;
        }
      }

      actor.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      rafId = requestAnimationFrame(step);
    }

    rafId = requestAnimationFrame(step);
  }

  function mountAll(rootEl, siteCfg) {
    const scope = rootEl || document;
    scope.querySelectorAll(".cantiere-section-stage, .cantiere-global-overlay").forEach(el => {
      mountCantiereGeko(el, siteCfg);
    });
  }

  /* Overlay Cantiere Globale a tutto schermo */
  function renderGlobalOverlay(siteCfg) {
    const baseCfg = siteCfg || global.SITE_CONFIG || {};
    const cCfg = getConfig(baseCfg);
    const brandSvg = (global.GIPARC_BRAND && global.GIPARC_BRAND.svg) || "<strong>GIP-ARC</strong>";
    const owner = String(baseCfg.nome || "Giacomo Parravicini").trim();
    const email = getValidEmail(baseCfg);

    const existing = document.getElementById("giparc-cantiere-global");
    if (existing) existing.remove();

    const overlay = document.createElement("div");
    overlay.id = "giparc-cantiere-global";
    overlay.className = "cantiere-global-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", cCfg.title);

    overlay.innerHTML = `
      <div class="cantiere-tape" aria-hidden="true"></div>

      <div class="cantiere-global-inner">
        <div class="cantiere-brand-bar">
          <div class="cantiere-brand-slot notranslate">${brandSvg}</div>
          <span class="cantiere-section-tag notranslate">${esc(owner)}</span>
        </div>

        <span class="cantiere-pill">
          <span class="cantiere-dot" aria-hidden="true"></span>
          Lavori in corso
        </span>

        <h1 class="cantiere-title">${esc(cCfg.title)}</h1>
        <p class="cantiere-text">${esc(cCfg.message)}</p>

        <div class="cantiere-meter" aria-hidden="true">
          <div class="cantiere-meter-bar"></div>
        </div>

        <div class="cantiere-meta-row">
          <span>Stato: <strong>Cantiere attivo</strong></span>
          ${cCfg.eta ? `<span>Ritorno stimato: <strong>${esc(cCfg.eta)}</strong></span>` : ""}
        </div>

        ${email ? `
          <div class="cantiere-actions">
            <a href="mailto:${esc(email)}" class="btn-black">Contattami via mail ↗</a>
          </div>
        ` : ""}
      </div>

      <div class="cantiere-tape is-bottom" aria-hidden="true"></div>
    `;

    document.body.classList.add("is-site-cantiere");
    document.body.appendChild(overlay);
    mountCantiereGeko(overlay, baseCfg);
    return true;
  }

  /* Controllo rapido all'avvio pagina: restituisce true se il sito è bloccato globalmente */
  function checkPageGlobal(siteCfg) {
    if (!isGlobalActive(siteCfg)) return false;
    renderGlobalOverlay(siteCfg);
    return true;
  }

  // Auto-aggancio del Geko ogni volta che una sezione in cantiere appare nel DOM
  if (typeof MutationObserver === "function" && typeof document !== "undefined") {
    const startObserver = () => {
      if (!document.body) return;
      mountAll(document, global.SITE_CONFIG);
      const obs = new MutationObserver(() => {
        if (document.querySelector(".cantiere-section-stage:not([data-cantiere-geko-mounted='1'])")) {
          mountAll(document, global.SITE_CONFIG);
        }
      });
      obs.observe(document.body, { childList: true, subtree: true });
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", startObserver, { once: true });
    } else {
      startObserver();
    }
  }

  global.GiparcCantiere = {
    DEFAULT_SECTIONS,
    DEFAULT_CANTIERE,
    DEFAULT_CANTIERE_PHRASES,
    getCantierePhrases,
    getDynamicCategories,
    getDynamicSections,
    rebuildPublicNavbar,
    getConfig,
    isGlobalActive,
    getSectionStatus,
    isSectionBlocked,
    getSectionLabel,
    applyNavbarStates,
    buildSectionHTML,
    renderGlobalOverlay,
    mountCantiereGeko,
    mountAll,
    checkPageGlobal
  };
})(window);
