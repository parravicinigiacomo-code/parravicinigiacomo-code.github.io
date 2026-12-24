/* ==========================================================================
   GIP-ARC - MOTORE LIBRERIE MODULARI FONT & ANIMAZIONI (SITO + ADMIN + PREVIEW)
   File: js/custom-assets.js
   - Gestisce catalogo ordinato e modificabile di TUTTI i font (built-in + R2)
   - Inietta dinamicamente @font-face e classi .t-<id> sul sito e nelle anteprime
   - Gestisce catalogo ordinato di TUTTE le animazioni (built-in + CSS/JS custom)
   - Esegue animazioni custom JS in sandbox try/catch con init(container, ctx) / destroy()
   ========================================================================== */

(function (global) {
  "use strict";

  const BUILTIN_FONTS = [
    { id: "italic-light",    label: "DM Sans - Corsivo leggero",     family: "DM Sans",             weight: "300", style: "italic", transform: "none",      fallback: "sans-serif", builtIn: true, enabled: true },
    { id: "bold-italic",     label: "Inter - Heavy Corsivo",         family: "Inter",               weight: "900", style: "italic", transform: "none",      fallback: "sans-serif", builtIn: true, enabled: true },
    { id: "heavy-caps",      label: "Inter - Heavy Maiuscolo",       family: "Inter",               weight: "900", style: "normal", transform: "uppercase", fallback: "sans-serif", builtIn: true, enabled: true },
    { id: "thin-upright",    label: "Bricolage - Sottile dritto",    family: "Bricolage Grotesque", weight: "300", style: "normal", transform: "none",      fallback: "sans-serif", builtIn: true, enabled: true },
    { id: "condensed-caps",  label: "Barlow - Condensato Poster",    family: "Barlow Condensed",    weight: "800", style: "normal", transform: "uppercase", fallback: "sans-serif", builtIn: true, enabled: true },
    { id: "wide-display",    label: "Syne - Wide Display",           family: "Syne",                weight: "800", style: "normal", transform: "none",      fallback: "sans-serif", builtIn: true, enabled: true },
    { id: "serif-upright",   label: "Instrument - Serif Editoriale", family: "Instrument Serif",    weight: "400", style: "normal", transform: "none",      fallback: "serif",      builtIn: true, enabled: true },
    { id: "serif-italic",    label: "Instrument - Serif Corsivo",    family: "Instrument Serif",    weight: "400", style: "italic", transform: "none",      fallback: "serif",      builtIn: true, enabled: true },
    { id: "grotesk-bold",    label: "Space Grotesk - Bold",          family: "Space Grotesk",       weight: "700", style: "normal", transform: "none",      fallback: "sans-serif", builtIn: true, enabled: true },
    { id: "mono-tech",       label: "IBM Plex Mono - Tecnico",       family: "IBM Plex Mono",       weight: "500", style: "normal", transform: "uppercase", fallback: "monospace",  builtIn: true, enabled: true },
    { id: "swiss-grotesk",   label: "Archivo - Swiss Grotesk",       family: "Archivo",             weight: "800", style: "normal", transform: "none",      fallback: "sans-serif", builtIn: true, enabled: true },
    { id: "brutal-display",  label: "Unbounded - Brutal Display",    family: "Unbounded",           weight: "800", style: "normal", transform: "uppercase", fallback: "sans-serif", builtIn: true, enabled: true },
    { id: "editorial-serif", label: "Fraunces - Serif Morbido",      family: "Fraunces",            weight: "600", style: "normal", transform: "none",      fallback: "serif",      builtIn: true, enabled: true },
    { id: "modern-serif",    label: "Playfair - Serif Classico",     family: "Playfair Display",    weight: "600", style: "italic", transform: "none",      fallback: "serif",      builtIn: true, enabled: true },
    { id: "tall-poster",     label: "Anton - Poster Alto",           family: "Anton",               weight: "400", style: "normal", transform: "uppercase", fallback: "sans-serif", builtIn: true, enabled: true },
    { id: "architect-mono",  label: "Space Mono - Architetto",       family: "Space Mono",          weight: "700", style: "italic", transform: "none",      fallback: "monospace",  builtIn: true, enabled: true }
  ];

  const ANIM_SCOPES = [
    { id: "title",  label: "Titoli / Testi" },
    { id: "band",   label: "Sfondo fascia / Hero" },
    { id: "enter",  label: "Ingresso elementi" },
    { id: "canvas", label: "Elemento decorativo / Canvas" }
  ];

  const ANIM_SPEC_TEMPLATE = `/* =========================================================
   SPECIFICHE FORMATO ANIMAZIONE CUSTOM - GIP-ARC
   =========================================================
   1) CSS (opzionale):
      Usa la classe .gcanim-<id> oppure [data-anim="<id>"]
      per definire @keyframes e transizioni.
      Esempio:
        @keyframes gcanimPulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.03); }
        }
        [data-anim="mio-effetto"] .band-title,
        [data-anim="mio-effetto"] .compact-title {
          animation: gcanimPulse 2.4s ease-in-out infinite;
        }

   2) JS ISOLATO (opzionale):
      Scrivi il corpo di una funzione che riceve (container, ctx)
      e puo restituire una funzione destroy() di pulizia.
      - container: elemento DOM della fascia o box anteprima
      - ctx: { id, scope, isPreview }
      Esempio:
        const title = container.querySelector(".band-title, .compact-title") || container;
        let raf = 0;
        const start = performance.now();
        function loop(now) {
          const t = (now - start) / 1000;
          title.style.letterSpacing = (Math.sin(t * 2.2) * 0.03).toFixed(4) + "em";
          raf = requestAnimationFrame(loop);
        }
        raf = requestAnimationFrame(loop);
        return function destroy() {
          cancelAnimationFrame(raf);
          title.style.letterSpacing = "";
        };
   ========================================================= */`;

  const ANIM_EXAMPLE_CSS = `@keyframes gcanimFloatTilt {
  0%, 100% { transform: translateY(0px) rotate(0deg); }
  50% { transform: translateY(-4px) rotate(-0.8deg); }
}
.gcanim-demo-target {
  display: inline-block;
  animation: gcanimFloatTilt 2.6s ease-in-out infinite;
}`;

  const ANIM_EXAMPLE_JS = `const target = container.querySelector(".band-title, .compact-title, [data-anim-sample]") || container;
target.classList.add("gcanim-demo-target");
return function destroy() {
  target.classList.remove("gcanim-demo-target");
};`;

  const activeCleanups = new WeakMap();

  function inferFontFormat(url) {
    const clean = String(url || "").split("?")[0].toLowerCase();
    if (clean.endsWith(".woff2")) return "woff2";
    if (clean.endsWith(".woff")) return "woff";
    if (clean.endsWith(".otf")) return "opentype";
    if (clean.endsWith(".ttf")) return "truetype";
    return "woff2";
  }

  function sanitizeFontId(raw) {
    return String(raw || "")
      .toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "") || ("font-" + Date.now().toString(36));
  }

  function getFontLibrary(siteCfg) {
    const cfg = siteCfg || global.SITE_CONFIG || {};
    if (Array.isArray(cfg.fontLibrary) && cfg.fontLibrary.length) {
      return cfg.fontLibrary.map(f => ({
        id: String(f.id || "").trim(),
        label: String(f.label || f.family || f.id || "Font").trim(),
        family: String(f.family || f.label || "DM Sans").trim(),
        weight: String(f.weight || "700").trim(),
        style: f.style === "italic" ? "italic" : "normal",
        transform: f.transform === "uppercase" ? "uppercase" : "none",
        fallback: String(f.fallback || "sans-serif").trim(),
        url: String(f.url || "").trim(),
        r2Key: String(f.r2Key || "").trim(),
        builtIn: Boolean(f.builtIn),
        enabled: f.enabled !== false
      })).filter(f => f.id);
    }
    return BUILTIN_FONTS.map(f => ({ ...f }));
  }

  function getActiveFonts(siteCfg) {
    return getFontLibrary(siteCfg).filter(f => f.enabled !== false);
  }

  function getDefaultBuiltInAnims() {
    let raw = [];
    if (global.KineticCatalog && Array.isArray(global.KineticCatalog.GROUPS)) {
      global.KineticCatalog.GROUPS.forEach(g => {
        if (g && Array.isArray(g.items)) {
          g.items.forEach(it => raw.push(it));
        }
      });
    } else if (global.KineticCatalog && Array.isArray(global.KineticCatalog.ANIMATIONS)) {
      raw = global.KineticCatalog.ANIMATIONS;
    }
    if (!raw.length) raw = [{ id: "none", label: "Nessuna (statica)" }];
    const seen = new Set();
    return raw.filter(a => {
      const id = String(a && a.id || "").trim();
      if (!id || seen.has(id)) return false;
      seen.add(id);
      return true;
    }).map(a => ({
      id: String(a.id || "").trim(),
      label: String(a.label || a.id || "").trim(),
      scope: "title",
      css: "",
      js: "",
      builtIn: true,
      enabled: true
    }));
  }

  function getAnimLibrary(siteCfg) {
    const cfg = siteCfg || global.SITE_CONFIG || {};
    if (Array.isArray(cfg.animLibrary) && cfg.animLibrary.length) {
      return cfg.animLibrary.map(a => ({
        id: String(a.id || "").trim(),
        label: String(a.label || a.id || "Animazione").trim(),
        scope: ANIM_SCOPES.some(s => s.id === a.scope) ? a.scope : "title",
        css: String(a.css || ""),
        js: String(a.js || ""),
        builtIn: Boolean(a.builtIn),
        enabled: a.enabled !== false
      })).filter(a => a.id);
    }
    return getDefaultBuiltInAnims();
  }

  function getActiveAnims(siteCfg) {
    return getAnimLibrary(siteCfg).filter(a => a.enabled !== false);
  }

  function applyFonts(siteCfg, targetDoc) {
    const doc = targetDoc || document;
    if (!doc || !doc.head) return;
    const fonts = getFontLibrary(siteCfg);
    const rules = [];

    fonts.forEach(f => {
      if (f.url) {
        const fmt = inferFontFormat(f.url);
        rules.push(`@font-face { font-family: "${f.family.replace(/"/g, "")}"; src: url("${f.url}") format("${fmt}"); font-weight: ${f.weight || "100 900"}; font-style: ${f.style || "normal"}; font-display: swap; }`);
      }
      if (!f.builtIn) {
        const fam = `"${f.family.replace(/"/g, "")}", ${f.fallback || "sans-serif"}`;
        const decl = `font-family: ${fam}; font-weight: ${f.weight || "700"}; font-style: ${f.style || "normal"}; text-transform: ${f.transform || "none"};`;
        rules.push(`.t-${f.id}, .band-compact .compact-title.t-${f.id} { ${decl} }`);
      }
    });

    let styleEl = doc.getElementById("giparc-custom-fonts-css");
    if (!styleEl) {
      styleEl = doc.createElement("style");
      styleEl.id = "giparc-custom-fonts-css";
      doc.head.appendChild(styleEl);
    }
    styleEl.textContent = rules.join("\n");
  }

  function applyAnimationsCSS(siteCfg, targetDoc) {
    const doc = targetDoc || document;
    if (!doc || !doc.head) return;
    const anims = getActiveAnims(siteCfg).filter(a => !a.builtIn && a.css && a.css.trim());
    let styleEl = doc.getElementById("giparc-custom-anims-css");
    if (!styleEl) {
      styleEl = doc.createElement("style");
      styleEl.id = "giparc-custom-anims-css";
      doc.head.appendChild(styleEl);
    }
    styleEl.textContent = anims.map(a => `/* anim:${a.id} */\n${a.css}`).join("\n\n");
  }

  function destroyCustomAnimations(rootEl) {
    const scope = rootEl || document;
    if (!scope || !scope.querySelectorAll) return;
    const prevList = activeCleanups.get(scope);
    if (Array.isArray(prevList)) {
      prevList.forEach(fn => {
        try { if (typeof fn === "function") fn(); } catch (_) {}
      });
      activeCleanups.delete(scope);
    }
  }

  function runSingleCustomAnim(container, animObj, isPreview) {
    if (!container || !animObj) return null;
    if (animObj.css && animObj.css.trim()) {
      container.classList.add(`gcanim-${animObj.id}`);
    }
    if (!animObj.js || !animObj.js.trim()) return null;
    try {
      const fn = new Function("container", "ctx", `"use strict";\n${animObj.js}`);
      const res = fn(container, {
        id: animObj.id,
        scope: animObj.scope || "title",
        isPreview: Boolean(isPreview)
      });
      if (typeof res === "function") return res;
      if (res && typeof res.destroy === "function") return () => res.destroy();
    } catch (err) {
      console.warn(`[GIP-ARC CustomAnim "${animObj.id}"] errore isolato:`, err);
    }
    return null;
  }

  function mountCustomAnimations(rootEl, siteCfg, isPreview) {
    const scope = rootEl || document;
    if (!scope || !scope.querySelectorAll) return;
    destroyCustomAnimations(scope);

    const customAnims = getActiveAnims(siteCfg).filter(a => !a.builtIn);
    if (!customAnims.length) return;
    const map = new Map(customAnims.map(a => [a.id, a]));
    const cleanups = [];

    scope.querySelectorAll("[data-anim]").forEach(el => {
      const id = el.getAttribute("data-anim");
      const animObj = map.get(id);
      if (!animObj) return;
      const cleanup = runSingleCustomAnim(el, animObj, isPreview);
      if (cleanup) cleanups.push(cleanup);
    });

    if (cleanups.length) {
      activeCleanups.set(scope, cleanups);
    }
  }

  function applyAll(siteCfg, targetDoc) {
    applyFonts(siteCfg, targetDoc);
    applyAnimationsCSS(siteCfg, targetDoc);
  }

  // Applica subito al caricamento se SITE_CONFIG e gia presente
  if (typeof document !== "undefined") {
    const boot = () => applyAll(global.SITE_CONFIG, document);
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", boot, { once: true });
    } else {
      boot();
    }
  }

  global.GiparcCustomAssets = {
    BUILTIN_FONTS,
    ANIM_SCOPES,
    ANIM_SPEC_TEMPLATE,
    ANIM_EXAMPLE_CSS,
    ANIM_EXAMPLE_JS,
    sanitizeFontId,
    getFontLibrary,
    getActiveFonts,
    getDefaultBuiltInAnims,
    getAnimLibrary,
    getActiveAnims,
    applyFonts,
    applyAnimationsCSS,
    applyAll,
    runSingleCustomAnim,
    mountCustomAnimations,
    destroyCustomAnimations
  };
})(window);
