/* ==========================================================================
   GIP-ARC - SCHERMATA DI CARICAMENTO UNIFICATA CON GEKO REATTIVO
   File: js/loader.js
   Usata in modo identico su:
   - Sito pubblico (apertura post, gallerie, viaggi)
   - Mappamondo 3D (mappamondo.html)
   - Anteprima live nel pannello Admin (admin.html)
   ========================================================================== */

(function (global) {
  "use strict";

  const DEFAULT_SITE_PHRASES = [
    "Ah, sto pensando...",
    "Sistemo le ultime foto...",
    "Un attimo che carico tutto...",
    "Allineo le tavole...",
    "Quasi pronto..."
  ];

  const DEFAULT_GLOBE_PHRASES = [
    "Sto girando il mondo...",
    "Posiziono i pin...",
    "Preparo il mappamondo...",
    "Calibro le coordinate..."
  ];

  let overlayEl = null;
  let phraseTimer = 0;
  let currentMode = "site";
  let currentPhraseIdx = 0;
  let currentPct = 0;

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getPhrases(mode, customList) {
    if (Array.isArray(customList) && customList.length) {
      return customList.map(s => String(s || "").trim()).filter(Boolean);
    }
    const cfg = (global.SITE_CONFIG && global.SITE_CONFIG.geko) || {};
    const fromCfg = mode === "globe" ? cfg.globeLoaderPhrases : cfg.loaderPhrases;
    if (Array.isArray(fromCfg) && fromCfg.length) {
      const clean = fromCfg.map(s => String(s || "").trim()).filter(Boolean);
      if (clean.length) return clean;
    }
    return mode === "globe" ? DEFAULT_GLOBE_PHRASES.slice() : DEFAULT_SITE_PHRASES.slice();
  }

  function injectStyles() {
    if (document.getElementById("giparc-unified-loader-css")) return;
    const st = document.createElement("style");
    st.id = "giparc-unified-loader-css";
    st.textContent = `
      .gload-overlay {
        position: fixed;
        inset: 0;
        z-index: 2350;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
        background: rgba(255, 255, 255, 0.94);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.24s ease;
        font-family: "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif;
      }
      .gload-overlay.is-active {
        opacity: 1;
        pointer-events: auto;
      }
      .gload-overlay.is-inline {
        position: relative;
        inset: auto;
        z-index: 1;
        min-height: 250px;
        border-radius: 14px;
        border: 1px solid #e4e4de;
        background: #fafaf7;
        opacity: 1;
        pointer-events: auto;
        padding: 28px 20px;
      }
      .gload-stage {
        width: min(360px, 100%);
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 14px;
        text-align: center;
      }
      .gload-bubble {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: 34px;
        padding: 7px 14px;
        background: #ffffff;
        color: #0f0f0f;
        border: 1px solid rgba(15, 15, 15, 0.14);
        border-radius: 999px;
        box-shadow: 0 6px 18px rgba(0, 0, 0, 0.06);
        font-size: 0.84rem;
        font-weight: 500;
        letter-spacing: -0.01em;
        transition: opacity 0.2s ease, transform 0.2s ease;
      }
      .gload-bubble::after {
        content: "";
        position: absolute;
        left: 50%;
        bottom: -5px;
        width: 9px;
        height: 9px;
        background: #ffffff;
        border-right: 1px solid rgba(15, 15, 15, 0.14);
        border-bottom: 1px solid rgba(15, 15, 15, 0.14);
        transform: translateX(-50%) rotate(45deg);
      }
      .gload-bubble.is-swap {
        opacity: 0;
        transform: translateY(3px);
      }
      .gload-track-zone {
        position: relative;
        width: 100%;
        padding-top: 38px;
      }
      .gload-runner {
        position: absolute;
        top: 0;
        left: 12%;
        transform: translateX(-50%);
        transition: left 0.28s cubic-bezier(0.22, 1, 0.36, 1);
        pointer-events: none;
      }
      .gload-geko-svg {
        width: 58px;
        height: 36px;
        overflow: visible;
        display: block;
      }
      .gload-geko-body {
        transform-origin: 29px 18px;
        animation: gloadWiggle 0.52s ease-in-out infinite;
      }
      .gload-geko-tail {
        transform-origin: 14px 18px;
        animation: gloadTail 0.52s ease-in-out infinite;
      }
      .gload-leg-a {
        transform-origin: 24px 18px;
        animation: gloadLegA 0.44s ease-in-out infinite;
      }
      .gload-leg-b {
        transform-origin: 36px 18px;
        animation: gloadLegB 0.44s ease-in-out infinite;
      }
      @keyframes gloadWiggle {
        0%, 100% { transform: translateY(0px) rotate(-1.5deg); }
        50% { transform: translateY(-1.8px) rotate(1.5deg); }
      }
      @keyframes gloadTail {
        0%, 100% { transform: rotate(-9deg); }
        50% { transform: rotate(9deg); }
      }
      @keyframes gloadLegA {
        0%, 100% { transform: rotate(-14deg); }
        50% { transform: rotate(14deg); }
      }
      @keyframes gloadLegB {
        0%, 100% { transform: rotate(14deg); }
        50% { transform: rotate(-14deg); }
      }
      .gload-bar {
        width: 100%;
        height: 4px;
        border-radius: 999px;
        background: rgba(15, 15, 15, 0.1);
        overflow: hidden;
      }
      .gload-fill {
        height: 100%;
        width: 14%;
        border-radius: 999px;
        background: #0f0f0f;
        transition: width 0.24s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .gload-meta {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        font-family: "IBM Plex Mono", monospace;
        font-size: 0.72rem;
        color: #666660;
      }
      .gload-label {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .gload-pct {
        font-variant-numeric: tabular-nums;
        color: #0f0f0f;
        font-weight: 600;
        flex-shrink: 0;
      }
    `;
    document.head.appendChild(st);
  }

  function buildWalkingGekoSVG() {
    return `
      <svg class="gload-geko-svg" viewBox="0 0 64 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <g class="gload-geko-tail">
          <path d="M16 19 C9 21, 5 17, 3 13" stroke="#121212" stroke-width="3.6" stroke-linecap="round"/>
        </g>
        <g class="gload-leg-a">
          <path d="M23 20 L19 29 M19 29 L16 30 M19 29 L21 31" stroke="#121212" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M25 16 L22 9 M22 9 L19 8" stroke="#121212" stroke-width="2.2" stroke-linecap="round"/>
        </g>
        <g class="gload-leg-b">
          <path d="M39 20 L43 29 M43 29 L41 31 M43 29 L46 29" stroke="#121212" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M40 16 L44 10 M44 10 L47 9" stroke="#121212" stroke-width="2.2" stroke-linecap="round"/>
        </g>
        <g class="gload-geko-body">
          <path d="M15 19 C22 14, 34 14, 44 16 C51 15, 57 17, 57 20 C57 23, 51 24, 44 23 C34 24, 22 23, 15 19 Z" fill="#121212"/>
          <circle cx="51" cy="18.2" r="2.2" fill="#ffffff"/>
          <circle cx="51.7" cy="18.1" r="1.15" fill="#0f0f0f"/>
          <path d="M53.5 21.3 Q55.2 21.8 56.2 20.8" stroke="#ffffff" stroke-width="1.1" stroke-linecap="round"/>
        </g>
      </svg>
    `;
  }

  function buildInnerHTML(initialPhrase, label, pct) {
    const safePct = Math.max(6, Math.min(100, Math.round(pct || 14)));
    return `
      <div class="gload-stage">
        <div class="gload-bubble" data-gload-bubble>${esc(initialPhrase)}</div>
        <div class="gload-track-zone">
          <div class="gload-runner" data-gload-runner style="left:${safePct}%;">
            ${buildWalkingGekoSVG()}
          </div>
          <div class="gload-bar">
            <div class="gload-fill" data-gload-fill style="width:${safePct}%;"></div>
          </div>
        </div>
        <div class="gload-meta">
          <span class="gload-label" data-gload-label>${esc(label || "Caricamento...")}</span>
          <span class="gload-pct notranslate" data-gload-pct>${safePct}%</span>
        </div>
      </div>
    `;
  }

  function ensureOverlay() {
    if (overlayEl && document.body.contains(overlayEl)) return overlayEl;
    injectStyles();
    overlayEl = document.createElement("div");
    overlayEl.className = "gload-overlay";
    overlayEl.id = "giparc-unified-loader";
    overlayEl.setAttribute("aria-live", "polite");
    overlayEl.setAttribute("aria-busy", "true");
    document.body.appendChild(overlayEl);
    return overlayEl;
  }

  function startPhraseCycle(rootEl, phrases) {
    clearInterval(phraseTimer);
    if (!phrases || phrases.length < 2) return;
    phraseTimer = setInterval(() => {
      const bubble = rootEl && rootEl.querySelector("[data-gload-bubble]");
      if (!bubble) return;
      currentPhraseIdx = (currentPhraseIdx + 1) % phrases.length;
      bubble.classList.add("is-swap");
      setTimeout(() => {
        if (!bubble) return;
        bubble.textContent = phrases[currentPhraseIdx];
        bubble.classList.remove("is-swap");
      }, 180);
    }, 1350);
  }

  function applyProgress(rootEl, pct, label) {
    const clamped = Math.max(6, Math.min(100, Math.round(pct)));
    currentPct = clamped;
    const fill = rootEl.querySelector("[data-gload-fill]");
    const runner = rootEl.querySelector("[data-gload-runner]");
    const pctEl = rootEl.querySelector("[data-gload-pct]");
    const lblEl = rootEl.querySelector("[data-gload-label]");
    if (fill) fill.style.width = `${clamped}%`;
    if (runner) runner.style.left = `${clamped}%`;
    if (pctEl) pctEl.textContent = `${clamped}%`;
    if (label && lblEl) lblEl.textContent = label;
  }

  function show(opts = {}) {
    const el = ensureOverlay();
    currentMode = opts.mode === "globe" ? "globe" : "site";
    const phrases = getPhrases(currentMode, opts.phrases);
    currentPhraseIdx = Math.floor(Math.random() * phrases.length);
    const startPct = typeof opts.progress === "number" ? opts.progress : 16;
    const label = opts.label || (currentMode === "globe" ? "Mappamondo 3D" : "Caricamento...");

    el.innerHTML = buildInnerHTML(phrases[currentPhraseIdx], label, startPct);
    el.setAttribute("aria-busy", "true");
    requestAnimationFrame(() => el.classList.add("is-active"));
    startPhraseCycle(el, phrases);
    return el;
  }

  function setProgress(pct, label) {
    if (!overlayEl) return;
    applyProgress(overlayEl, pct, label);
  }

  function hide(delayMs = 110) {
    clearInterval(phraseTimer);
    if (!overlayEl) return;
    applyProgress(overlayEl, 100);
    const target = overlayEl;
    setTimeout(() => {
      target.classList.remove("is-active");
      target.setAttribute("aria-busy", "false");
    }, delayMs);
  }

  /* Anteprima interattiva inline per il pannello Admin */
  function renderInlinePreview(containerEl, opts = {}) {
    if (!containerEl) return { stop: () => {} };
    injectStyles();
    const mode = opts.mode === "globe" ? "globe" : "site";
    const phrases = getPhrases(mode, opts.phrases);
    const label = opts.label || (mode === "globe" ? "Mappamondo 3D" : "Preparazione galleria...");
    let idx = 0;
    let pct = 12;

    containerEl.innerHTML = `<div class="gload-overlay is-inline">${buildInnerHTML(phrases[0] || "Caricamento...", label, pct)}</div>`;
    const root = containerEl.querySelector(".gload-overlay");

    const progressTimer = setInterval(() => {
      pct = pct >= 96 ? 12 : pct + 7;
      applyProgress(root, pct, label);
    }, 340);

    const textTimer = setInterval(() => {
      const bubble = root && root.querySelector("[data-gload-bubble]");
      if (!bubble || phrases.length < 2) return;
      idx = (idx + 1) % phrases.length;
      bubble.classList.add("is-swap");
      setTimeout(() => {
        if (bubble) {
          bubble.textContent = phrases[idx];
          bubble.classList.remove("is-swap");
        }
      }, 170);
    }, 1700);

    return {
      stop: () => {
        clearInterval(progressTimer);
        clearInterval(textTimer);
      }
    };
  }

  global.GiparcLoader = {
    DEFAULT_SITE_PHRASES,
    DEFAULT_GLOBE_PHRASES,
    getPhrases,
    show,
    setProgress,
    hide,
    renderInlinePreview,
    buildWalkingGekoSVG
  };
})(window);
