/* ==========================================================================
   GIP-ARC - SCHERMATA DI CARICAMENTO UNIFICATA CON GEKO ZENITALE LIBERO
   File: js/loader.js
   - Sfondo editoriale minimalista bianco con il vero Geko zenitale dell'Archivio
     che cammina liberamente sullo schermo con la sua locomozione FABRIK.
   - Fumetti dinamici che alternano frasi simpatiche, SVG contestuali e messaggi
     agganciati in tempo reale alla percentuale reale ({pct}%).
   - Indicatore percentuale editoriale curato fisso in basso (zero barre noiose).
   - Usata in modo 100% identico su Sito pubblico, Mappamondo 3D e Anteprima Admin.
   ========================================================================== */

(function (global) {
  "use strict";

  const DEFAULT_SITE_ITEMS = [
    { type: "text",   value: "Carico... quasi al {pct}%!" },
    { type: "vector", value: "gear",      anim: "native" },
    { type: "text",   value: "Sistemo le ultime foto ({pct}%)..." },
    { type: "vector", value: "blueprint", anim: "native" },
    { type: "text",   value: "Ah, sto pensando..." },
    { type: "vector", value: "spark",     anim: "native" },
    { type: "text",   value: "Un attimo, siamo al {pct}%..." }
  ];

  const DEFAULT_GLOBE_ITEMS = [
    { type: "text",   value: "Sto girando il mondo... {pct}%" },
    { type: "vector", value: "compass", anim: "native" },
    { type: "text",   value: "Posiziono i pin ({pct}%)..." },
    { type: "vector", value: "eye",     anim: "native" },
    { type: "text",   value: "Preparo il mappamondo..." }
  ];

  let overlayEl = null;
  let activeActor = null;
  let currentPct = 14;
  let hideTimer = 0;

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getItems(mode, customItems, siteCfg) {
    if (Array.isArray(customItems) && customItems.length) {
      return customItems.map(it => (typeof it === "string" ? { type: "text", value: it } : it)).filter(it => it && it.value);
    }
    const baseCfg = siteCfg || global.SITE_CONFIG || {};
    if (global.GiparcGeko && global.GiparcGeko.getConfig) {
      const gCfg = global.GiparcGeko.getConfig(baseCfg);
      const fromGeko = mode === "globe" ? gCfg.globeLoaderThoughts : gCfg.loaderThoughts;
      if (Array.isArray(fromGeko) && fromGeko.length) return fromGeko;
    }
    return mode === "globe" ? DEFAULT_GLOBE_ITEMS.slice() : DEFAULT_SITE_ITEMS.slice();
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
        flex-direction: column;
        justify-content: flex-end;
        align-items: center;
        padding: 24px 20px max(26px, env(safe-area-inset-bottom, 26px));
        background: rgba(255, 255, 255, 0.96);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.24s ease;
        font-family: "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif;
        overflow: hidden;
      }
      .gload-overlay.is-active {
        opacity: 1;
        pointer-events: auto;
      }
      .gload-overlay.is-inline {
        position: relative;
        inset: auto;
        z-index: 1;
        width: 100%;
        min-height: 290px;
        border-radius: 14px;
        border: 1px solid #e2e2dc;
        background: #ffffff;
        opacity: 1;
        pointer-events: auto;
        padding: 18px 18px 20px;
      }
      .gload-roam-arena {
        position: absolute;
        inset: 0;
        pointer-events: none;
        overflow: hidden;
      }
      .gload-footer {
        position: relative;
        z-index: 10;
        width: min(360px, 100%);
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 12px 16px 13px;
        background: rgba(255, 255, 255, 0.88);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        border: 1px solid rgba(15, 15, 15, 0.1);
        border-radius: 16px;
        box-shadow: 0 10px 28px rgba(15, 15, 15, 0.06);
      }
      .gload-footer-top {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 14px;
      }
      .gload-label-wrap {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }
      .gload-live-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #0f0f0f;
        flex-shrink: 0;
        animation: gloadDotBeat 1.2s ease-in-out infinite;
      }
      @keyframes gloadDotBeat {
        0%, 100% { opacity: 0.35; transform: scale(0.85); }
        50% { opacity: 1; transform: scale(1.12); }
      }
      .gload-label {
        font-size: 0.82rem;
        font-weight: 500;
        color: #4b4b46;
        letter-spacing: -0.01em;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .gload-pct-readout {
        display: inline-flex;
        align-items: baseline;
        gap: 1px;
        font-family: "IBM Plex Mono", monospace;
        font-variant-numeric: tabular-nums;
        color: #0f0f0f;
        line-height: 1;
        flex-shrink: 0;
      }
      .gload-pct-num {
        font-size: 1.55rem;
        font-weight: 600;
        letter-spacing: -0.04em;
      }
      .gload-pct-sym {
        font-size: 0.78rem;
        font-weight: 500;
        opacity: 0.6;
      }
      .gload-hairline {
        position: relative;
        width: 100%;
        height: 2px;
        background: rgba(15, 15, 15, 0.09);
        border-radius: 999px;
        overflow: hidden;
      }
      .gload-hairline-fill {
        height: 100%;
        width: 14%;
        background: #0f0f0f;
        border-radius: 999px;
        transition: width 0.22s cubic-bezier(0.22, 1, 0.36, 1);
      }
    `;
    document.head.appendChild(st);
  }

  function buildInnerHTML(label, pct) {
    const safePct = Math.max(0, Math.min(100, Math.round(pct || 14)));
    return `
      <div class="gload-roam-arena" data-gload-arena></div>
      <div class="gload-footer">
        <div class="gload-footer-top">
          <div class="gload-label-wrap">
            <span class="gload-live-dot" aria-hidden="true"></span>
            <span class="gload-label" data-gload-label>${esc(label || "Caricamento...")}</span>
          </div>
          <div class="gload-pct-readout notranslate" aria-live="polite">
            <span class="gload-pct-num" data-gload-pct>${safePct}</span><span class="gload-pct-sym">%</span>
          </div>
        </div>
        <div class="gload-hairline" aria-hidden="true">
          <div class="gload-hairline-fill" data-gload-fill style="width:${Math.max(4, safePct)}%;"></div>
        </div>
      </div>
    `;
  }

  function applyProgressDOM(rootEl, pct, label) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    const numEl = rootEl.querySelector("[data-gload-pct]");
    const fillEl = rootEl.querySelector("[data-gload-fill]");
    const lblEl = rootEl.querySelector("[data-gload-label]");
    if (numEl) numEl.textContent = String(clamped);
    if (fillEl) fillEl.style.width = `${Math.max(4, clamped)}%`;
    if (label && lblEl) lblEl.textContent = label;
    return clamped;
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

  function stopOverlayActor() {
    if (activeActor) {
      activeActor.destroy();
      activeActor = null;
    }
  }

  function show(opts = {}) {
    clearTimeout(hideTimer);
    const el = ensureOverlay();
    const mode = opts.mode === "globe" ? "globe" : "site";
    const items = getItems(mode, opts.items || opts.phrases, opts.siteCfg);
    currentPct = typeof opts.progress === "number" ? Math.round(opts.progress) : 14;
    const label = opts.label || (mode === "globe" ? "Mappamondo 3D" : "Preparazione contenuti...");

    stopOverlayActor();
    el.innerHTML = buildInnerHTML(label, currentPct);
    el.setAttribute("aria-busy", "true");
    el.classList.add("is-active");

    const arena = el.querySelector("[data-gload-arena]");
    if (arena && global.GiparcGeko && global.GiparcGeko.createZenithActor) {
      activeActor = global.GiparcGeko.createZenithActor(arena, {
        mode: "roam",
        speedScale: 0.78,
        items,
        siteCfg: opts.siteCfg || global.SITE_CONFIG,
        getPercent: () => currentPct,
        keepBubbleVisible: true,
        bubblePeriodMs: 1600,
        bubbleHoldMs: 1750,
        showInitialBubble: true,
        bottomReserve: 108
      });
    }
    return el;
  }

  function setProgress(pct, label) {
    if (!overlayEl) return;
    currentPct = applyProgressDOM(overlayEl, pct, label);
    if (activeActor) activeActor.setPercent(currentPct);
  }

  function hide(delayMs = 120) {
    clearTimeout(hideTimer);
    if (!overlayEl) return;
    currentPct = applyProgressDOM(overlayEl, 100);
    if (activeActor) activeActor.setPercent(100);
    const target = overlayEl;
    hideTimer = setTimeout(() => {
      target.classList.remove("is-active");
      target.setAttribute("aria-busy", "false");
      stopOverlayActor();
    }, delayMs);
  }

  /* Anteprima interattiva inline per il pannello Admin (identica al sito live) */
  function renderInlinePreview(containerEl, opts = {}) {
    if (!containerEl) return { stop: () => {} };
    injectStyles();
    const mode = opts.mode === "globe" ? "globe" : "site";
    const items = getItems(mode, opts.items || opts.phrases, opts.siteCfg);
    const label = opts.label || (mode === "globe" ? "Mappamondo 3D" : "Preparazione galleria...");
    let pct = 12;

    containerEl.innerHTML = `<div class="gload-overlay is-inline">${buildInnerHTML(label, pct)}</div>`;
    const root = containerEl.querySelector(".gload-overlay");
    const arena = root && root.querySelector("[data-gload-arena]");

    let pvActor = null;
    if (arena && global.GiparcGeko && global.GiparcGeko.createZenithActor) {
      pvActor = global.GiparcGeko.createZenithActor(arena, {
        mode: "roam",
        scale: 0.46,
        speedScale: 0.68,
        items,
        siteCfg: opts.siteCfg || global.SITE_CONFIG,
        getPercent: () => pct,
        keepBubbleVisible: true,
        bubblePeriodMs: 1850,
        bubbleHoldMs: 2000,
        showInitialBubble: true,
        bottomReserve: 84
      });
    }

    const progressTimer = setInterval(() => {
      pct = pct >= 98 ? 8 : pct + 4;
      applyProgressDOM(root, pct, label);
      if (pvActor) pvActor.setPercent(pct);
    }, 280);

    return {
      stop: () => {
        clearInterval(progressTimer);
        if (pvActor) {
          pvActor.destroy();
          pvActor = null;
        }
      },
      setItems: (nextItems) => {
        if (pvActor) pvActor.setItems(nextItems);
      }
    };
  }

  global.GiparcLoader = {
    DEFAULT_SITE_PHRASES: DEFAULT_SITE_ITEMS.filter(x => x.type === "text").map(x => x.value),
    DEFAULT_GLOBE_PHRASES: DEFAULT_GLOBE_ITEMS.filter(x => x.type === "text").map(x => x.value),
    DEFAULT_SITE_ITEMS,
    DEFAULT_GLOBE_ITEMS,
    getItems,
    show,
    setProgress,
    hide,
    renderInlinePreview
  };
})(window);
