/* ==========================================================================
   GIP-ARC - GESTORE GEKO NPC MULTI-CONTESTO & LIBRERIA SVG ANIMATI
   File: js/admin/admin-geko.js
   4 contesti chiari e ordinati:
     1. Archivio (Geko zenitale interattivo + umore + fumetti)
     2. Caricamento (Sito/Post & Mappamondo 3D: Geko libero + {pct}% + SVG)
     3. Cantiere (Geko zenitale lento + SVG cantiere + frasi)
     4. Traduzione / Cookie (Modale GDPR multilingua + Geko con linguetta + biscotto)
   Layout responsive pulito a 2 righe su mobile per tutte le righe del flusso.
   ========================================================================== */

(function (global) {
  "use strict";

  let containerEl = null;
  let onChangeCb = () => {};
  let activeContext = "archivio"; // "archivio" | "loader" | "cantiere" | "cookie"
  let loaderSubMode = "site";     // "site" | "globe"
  let vecFilter = "all";          // "all" | "archivio" | "cantiere" | "cookie"
  let cookieTestLang = "en";
  let previewIdx = 0;

  let activePreviewStop = null;

  function getCore() { return global.AdminCore; }
  function getGeko() { return global.GiparcGeko; }

  function stopLivePreviews() {
    if (typeof activePreviewStop === "function") {
      try { activePreviewStop(); } catch (_) {}
    }
    activePreviewStop = null;
  }

  function cloneThoughts(arr) {
    return (arr || []).map(t => ({
      type: t.type === "vector" ? "vector" : "text",
      value: String(t.value || ""),
      ...(t.type === "vector" ? { anim: t.anim || "native" } : {})
    }));
  }

  function ensureGekoState() {
    const Core = getCore();
    const Geko = getGeko();
    const cfg = Core.state.siteConfig;
    const normalized = Geko
      ? Geko.getConfig(cfg)
      : {
          enabled: true,
          thoughtsEnabled: true,
          defaultMood: "auto",
          customVectors: [],
          thoughts: [],
          cantiereThoughts: [],
          loaderThoughts: [],
          globeLoaderThoughts: [],
          cookie: { vectorId: "cookie", anim: "native" }
        };

    cfg.geko = {
      enabled: normalized.enabled,
      thoughtsEnabled: normalized.thoughtsEnabled,
      defaultMood: normalized.defaultMood || "auto",
      customVectors: (normalized.customVectors || []).map(cv => ({
        id: cv.id,
        label: cv.label,
        svg: cv.svg,
        anim: cv.anim || "float",
        custom: true
      })),
      thoughts: cloneThoughts(normalized.thoughts),
      cantiereThoughts: cloneThoughts(normalized.cantiereThoughts),
      loaderThoughts: cloneThoughts(normalized.loaderThoughts),
      globeLoaderThoughts: cloneThoughts(normalized.globeLoaderThoughts),
      cookie: {
        vectorId: (normalized.cookie && normalized.cookie.vectorId) || "cookie",
        anim: (normalized.cookie && normalized.cookie.anim) || "native"
      }
    };
    return cfg.geko;
  }

  function getActiveListKey() {
    if (activeContext === "cantiere") return "cantiereThoughts";
    if (activeContext === "loader") return loaderSubMode === "globe" ? "globeLoaderThoughts" : "loaderThoughts";
    return "thoughts";
  }

  function getDefaultListForActiveContext() {
    const Geko = getGeko();
    if (!Geko) return [];
    if (activeContext === "cantiere") return cloneThoughts(Geko.DEFAULT_CANTIERE_THOUGHTS || []);
    if (activeContext === "loader") {
      return cloneThoughts(loaderSubMode === "globe"
        ? (Geko.DEFAULT_GLOBE_LOADER_THOUGHTS || [])
        : (Geko.DEFAULT_LOADER_THOUGHTS || []));
    }
    return cloneThoughts(Geko.DEFAULT_THOUGHTS || []);
  }

  function notify() {
    try { onChangeCb(); } catch (_) {}
  }

  function refreshCustomSelects() {
    if (global.GiparcCustomSelect && global.GiparcCustomSelect.refreshAll) {
      global.GiparcCustomSelect.refreshAll();
    }
  }

  function buildFlowRowsHTML(list, allVectors, animModes, esc) {
    if (!list.length) {
      return `<div style="font-size:0.78rem;color:var(--muted);padding:6px 0;">Nessuna voce presente in questo contesto. Aggiungi una frase o un SVG animato qui sotto.</div>`;
    }

    return list.map((t, idx) => {
      const isVec = t.type === "vector";
      const bodyHTML = isVec
        ? `<div class="geko-flow-vec-grid">
             <select class="adm-select" data-geko-val="${idx}" data-select-title="Scegli SVG animato">
               ${allVectors.map(v => `<option value="${esc(v.id)}" ${t.value === v.id ? "selected" : ""}>${esc(v.label)}${v.custom ? " ★" : ""}</option>`).join("")}
             </select>
             <select class="adm-select" data-geko-anim="${idx}" data-select-title="Animazione SVG">
               ${animModes.map(a => `<option value="${esc(a.id)}" ${(t.anim || "native") === a.id ? "selected" : ""}>${esc(a.label)}</option>`).join("")}
             </select>
           </div>`
        : `<input type="text" class="adm-input" data-geko-val="${idx}" autocomplete="off" data-lpignore="true" value="${esc(t.value)}" placeholder="${activeContext === "loader" ? "Es. Carico... quasi al {pct}%!" : "Scrivi una frase del Geko..."}">`;

      return `
        <div class="geko-flow-row">
          <div class="geko-flow-head">
            <div class="geko-flow-type">
              <select class="adm-select" data-geko-type="${idx}" data-select-title="Tipo contenuto">
                <option value="text" ${!isVec ? "selected" : ""}>Frase</option>
                <option value="vector" ${isVec ? "selected" : ""}>SVG animato</option>
              </select>
            </div>
            <div class="geko-flow-actions">
              <button type="button" class="adm-btn is-sm" data-geko-up="${idx}" ${idx === 0 ? "disabled" : ""} title="Sposta su">↑</button>
              <button type="button" class="adm-btn is-sm" data-geko-dn="${idx}" ${idx === list.length - 1 ? "disabled" : ""} title="Sposta giù">↓</button>
              <button type="button" class="adm-btn is-sm is-danger" data-geko-del="${idx}" title="Rimuovi">✕</button>
            </div>
          </div>
          <div class="geko-flow-body">
            ${bodyHTML}
          </div>
        </div>
      `;
    }).join("");
  }

  function mountContextPreview(gCfg) {
    stopLivePreviews();
    const Geko = getGeko();
    const Core = getCore();
    const esc = Core.esc;

    if (activeContext === "archivio") {
      const stage = containerEl.querySelector("#geko-archivio-preview");
      if (!stage) return;
      const list = gCfg.thoughts || [];
      const activeThought = list.length ? list[previewIdx % list.length] : null;
      const moodDefs = (Geko && Geko.MOOD_DEFS) || {};
      const mDef = moodDefs[gCfg.defaultMood] || { label: "Auto", desc: "Emozioni dinamiche" };

      stage.innerHTML = `
        <div style="display:flex;align-items:center;gap:14px;justify-content:space-between;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:14px;min-width:0;">
            <div id="geko-archivio-compact-slot" style="width:62px;height:72px;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:#fff;border:1px solid #e0e0dc;border-radius:12px;padding:4px;opacity:${gCfg.enabled ? "1" : "0.35"};"></div>
            <div style="display:flex;flex-direction:column;gap:6px;min-width:0;">
              <div style="font-size:0.73rem;font-family:'IBM Plex Mono',monospace;color:var(--muted);">
                ${gCfg.enabled ? `Sotto la "C" in Archivio · Umore: ${esc(mDef.label)}` : "Disattivato sul sito pubblico"}
              </div>
              ${gCfg.thoughtsEnabled && activeThought && Geko
                ? `<div style="display:inline-flex;align-items:center;gap:8px;max-width:100%;">${Geko.renderThoughtContentHTML(activeThought, null, gCfg)}</div>`
                : `<div style="font-size:0.76rem;color:var(--muted);">Fumetti disattivati (solo animazione corpo)</div>`}
            </div>
          </div>
          ${list.length > 1 ? `<button type="button" class="adm-btn is-sm" id="geko-next-preview">Prossimo →</button>` : ""}
        </div>
      `;

      const slot = stage.querySelector("#geko-archivio-compact-slot");
      let compactActor = null;
      if (slot && Geko && Geko.createZenithActor) {
        compactActor = Geko.createZenithActor(slot, { mode: "compact", tongueIntervalSec: 3.1, siteCfg: Core.state.siteConfig });
      }
      activePreviewStop = () => { if (compactActor) compactActor.destroy(); };

      const nextBtn = stage.querySelector("#geko-next-preview");
      if (nextBtn) {
        nextBtn.addEventListener("click", () => {
          previewIdx = (previewIdx + 1) % list.length;
          mountContextPreview(gCfg);
        });
      }
      return;
    }

    if (activeContext === "loader") {
      const mount = containerEl.querySelector("#geko-loader-live-preview");
      if (!mount || !global.GiparcLoader) return;
      const items = loaderSubMode === "globe" ? gCfg.globeLoaderThoughts : gCfg.loaderThoughts;
      const ctrl = global.GiparcLoader.renderInlinePreview(mount, {
        mode: loaderSubMode,
        items,
        siteCfg: Core.state.siteConfig,
        label: loaderSubMode === "globe" ? "Mappamondo 3D" : "Preparazione galleria..."
      });
      activePreviewStop = () => { if (ctrl && ctrl.stop) ctrl.stop(); };
      return;
    }

    if (activeContext === "cantiere") {
      const mount = containerEl.querySelector("#geko-cantiere-live-preview");
      if (!mount || !Geko || !Geko.createZenithActor) return;
      mount.innerHTML = `
        <div class="geko-cantiere-pv-arena" style="position:relative;min-height:250px;border:1px solid #e2e2dc;border-radius:14px;background:#fafaf7;overflow:hidden;display:flex;align-items:center;justify-content:center;padding:24px;">
          <div style="position:relative;z-index:2;text-align:center;pointer-events:none;opacity:0.42;">
            <div style="font-family:'IBM Plex Mono',monospace;font-size:0.7rem;letter-spacing:0.06em;text-transform:uppercase;">Area Cantiere Live</div>
            <div style="font-size:1.1rem;font-weight:700;margin-top:4px;">Passo calmo &amp; SVG cantiere</div>
          </div>
        </div>
      `;
      const arena = mount.querySelector(".geko-cantiere-pv-arena");
      const actor = Geko.createZenithActor(arena, {
        mode: "roam",
        scale: 0.48,
        speedScale: 0.36,
        items: gCfg.cantiereThoughts,
        siteCfg: Core.state.siteConfig,
        bubblePeriodMs: 2600,
        bubbleHoldMs: 2600,
        showInitialBubble: true,
        bottomReserve: 36
      });
      activePreviewStop = () => actor.destroy();
      return;
    }

    if (activeContext === "cookie") {
      const slot = containerEl.querySelector("#geko-cookie-compact-slot");
      const bubble = containerEl.querySelector("#geko-cookie-bubble-slot");
      if (bubble && Geko) {
        bubble.innerHTML = `
          <div class="geko-thought-cloud is-vector">${Geko.renderVectorHTML(gCfg.cookie.vectorId, gCfg.cookie.anim, Core.state.siteConfig)}</div>
          <div class="geko-thought-dots" aria-hidden="true">
            <span class="geko-thought-dot d1"></span>
            <span class="geko-thought-dot d2"></span>
          </div>
        `;
      }
      if (slot && Geko && Geko.createZenithActor) {
        const actor = Geko.createZenithActor(slot, {
          mode: "compact",
          headAngle: -52 * Math.PI / 180,
          tongueIntervalSec: 2.3,
          siteCfg: Core.state.siteConfig
        });
        activePreviewStop = () => actor.destroy();
      }
    }
  }

  function render() {
    if (!containerEl) return;
    stopLivePreviews();

    const Core = getCore();
    const Geko = getGeko();
    const { esc } = Core;
    const gCfg = ensureGekoState();
    const allVectors = Geko ? Geko.getAllVectors(gCfg) : [];
    const animModes = (Geko && Geko.SVG_ANIM_MODES) || [
      { id: "native", label: "Nativa del vettore" },
      { id: "float",  label: "Galleggia morbido" },
      { id: "pulse",  label: "Battito / Pulsa" },
      { id: "spin",   label: "Rotazione continua" },
      { id: "swing",  label: "Oscilla / Pendolo" },
      { id: "bounce", label: "Rimbalzo vivace" },
      { id: "wiggle", label: "Scatto / Vibrazione" }
    ];
    const customAnimModes = animModes.filter(a => a.id !== "native");

    const moodDefs = (Geko && Geko.MOOD_DEFS) || {
      auto: { label: "Auto", desc: "Emozioni dinamiche" }
    };
    const moodOptionsHTML = Object.keys(moodDefs).map(k => {
      const m = moodDefs[k];
      return `<option value="${esc(k)}" ${gCfg.defaultMood === k ? "selected" : ""}>${esc(m.label)} - ${esc(m.desc)}</option>`;
    }).join("");

    const listKey = getActiveListKey();
    const activeList = Array.isArray(gCfg[listKey]) ? gCfg[listKey] : [];

    // Filtro libreria SVG in base al tag scelto
    const filteredVectors = allVectors.filter(v => {
      if (vecFilter === "all") return true;
      if (vecFilter === "cantiere") return v.group === "cantiere";
      if (vecFilter === "cookie") return v.group === "cookie";
      return !v.group || v.custom;
    });

    const svgGalleryHTML = filteredVectors.map(v => `
      <div class="geko-vec-card">
        ${v.custom ? `<button type="button" data-del-cvec="${esc(v.id)}" title="Elimina SVG personalizzato" class="geko-vec-del">✕</button>` : ""}
        <div class="geko-vec-ico">
          ${Geko ? Geko.renderVectorHTML(v.id, v.custom ? v.anim : "native", gCfg) : ""}
        </div>
        <span class="geko-vec-name">${esc(v.label)}</span>
        <button type="button" class="adm-btn is-sm" data-quick-add-vec="${esc(v.id)}" style="height:24px;min-height:24px;padding:0 7px;font-size:0.66rem;">
          ${activeContext === "cookie" ? "Usa qui" : "+ Usa"}
        </button>
      </div>
    `).join("");

    // Contenuto specifico del contesto selezionato
    let contextBodyHTML = "";

    if (activeContext === "archivio") {
      contextBodyHTML = `
        <div class="geko-ctx-desc">
          Geko zenitale principale nella Home dell'Archivio: spunta sotto la "C" del logo, si sveglia al click e passeggia per la pagina con umore e fumetti.
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <label class="switch-label" style="font-size:0.82rem;font-weight:700;">
            <input type="checkbox" id="geko-enabled-chk" ${gCfg.enabled ? "checked" : ""}>
            <span>Attiva il Geko in Archivio</span>
          </label>
          <label class="switch-label" style="font-size:0.8rem;">
            <input type="checkbox" id="geko-thoughts-chk" ${gCfg.thoughtsEnabled ? "checked" : ""}>
            <span>Fumetti e SVG attivi</span>
          </label>
        </div>

        <div class="field" style="max-width:360px;">
          <label for="geko-default-mood">Umore predefinito al risveglio</label>
          <select class="adm-select" id="geko-default-mood" data-select-title="Umore del Geko">
            ${moodOptionsHTML}
          </select>
        </div>

        <div id="geko-archivio-preview" style="padding:12px;border:1px dashed #d5d5cf;border-radius:12px;background:#fbfbf9;"></div>
      `;
    } else if (activeContext === "loader") {
      contextBodyHTML = `
        <div class="geko-ctx-desc">
          Schermata di caricamento unificata (Sito / Post e Mappamondo 3D): il vero Geko zenitale passeggia libero sullo schermo bianco con percentuale editoriale in basso.
          Inserisci <code>{pct}</code> in qualsiasi frase per mostrare il numero percentuale reale in diretta (es. <code>Carico... quasi al {pct}%!</code>).
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <div class="seg-group" id="geko-loader-mode-switch">
            <button type="button" class="seg-btn ${loaderSubMode === "site" ? "is-active" : ""}" data-loader-pv-mode="site">Sito / Post (${gCfg.loaderThoughts.length})</button>
            <button type="button" class="seg-btn ${loaderSubMode === "globe" ? "is-active" : ""}" data-loader-pv-mode="globe">Mappamondo 3D (${gCfg.globeLoaderThoughts.length})</button>
          </div>
          <button type="button" class="adm-btn is-sm" id="geko-loader-replay-btn">Riavvia anteprima</button>
        </div>

        <div id="geko-loader-live-preview"></div>
      `;
    } else if (activeContext === "cantiere") {
      contextBodyHTML = `
        <div class="geko-ctx-desc">
          Presente sia nel Cantiere globale sia nelle singole sezioni in cantiere: il vero Geko zenitale cammina a passo calmo alternando frasi di lavori in corso e SVG dedicati al cantiere (caschetto DPI, gru, mattoni, trave IPE, imbrago, chiave).
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <span style="font-size:0.78rem;font-weight:700;">Anteprima live Cantiere</span>
          <button type="button" class="adm-btn is-sm" id="geko-cantiere-replay-btn">Riavvia passo</button>
        </div>

        <div id="geko-cantiere-live-preview"></div>
      `;
    } else if (activeContext === "cookie") {
      const langs = (global.SiteTranslator && global.SiteTranslator.languages) || [
        { code: "en", label: "English" }, { code: "fr", label: "Français" }, { code: "ja", label: "日本語" }
      ];
      const nonItLangs = langs.filter(l => l.code !== "it");
      const copyPreview = global.SiteTranslator && global.SiteTranslator.getConsentCopy
        ? global.SiteTranslator.getConsentCopy(cookieTestLang)
        : { title: "Translate this site?", kicker: "External translation · GDPR" };

      contextBodyHTML = `
        <div class="geko-ctx-desc">
          Compare solo quando un visitatore sceglie una lingua diversa dall'italiano (GDPR click-to-load). Il testo si traduce automaticamente in locale in tutte le 10 lingue del selettore (fallback EN) prima ancora di caricare Google Translate.
        </div>

        <div style="display:flex;align-items:center;gap:16px;padding:14px;border:1px solid #e2e2dc;border-radius:14px;background:#fafaf7;flex-wrap:wrap;justify-content:space-between;">
          <div style="display:flex;align-items:center;gap:14px;min-width:0;">
            <div style="position:relative;width:92px;height:82px;flex-shrink:0;display:flex;align-items:flex-end;justify-content:flex-start;">
              <div id="geko-cookie-compact-slot" style="width:64px;height:68px;"></div>
              <div id="geko-cookie-bubble-slot" style="position:absolute;top:-2px;right:-2px;display:flex;flex-direction:column;align-items:flex-start;"></div>
            </div>
            <div style="min-width:0;">
              <div style="font-family:'IBM Plex Mono',monospace;font-size:0.68rem;text-transform:uppercase;color:var(--muted);">${esc(copyPreview.kicker)}</div>
              <div style="font-size:0.92rem;font-weight:700;margin-top:2px;">${esc(copyPreview.title)}</div>
              <div style="font-size:0.74rem;color:var(--muted);margin-top:4px;">Geko zenitale animato (linguetta + respiro) + fumetto SVG</div>
            </div>
          </div>

          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <select class="adm-select" id="geko-cookie-test-lang" data-select-title="Lingua anteprima modale" style="min-width:130px;">
              ${nonItLangs.map(l => `<option value="${esc(l.code)}" ${cookieTestLang === l.code ? "selected" : ""}>${esc(l.label)} (${esc(l.short || l.code)})</option>`).join("")}
            </select>
            <button type="button" class="adm-btn is-primary is-sm" id="geko-cookie-open-modal-btn">Apri modale reale</button>
          </div>
        </div>

        <div class="field-grid-2">
          <div class="field">
            <label for="geko-cookie-vec">SVG nel fumetto del modale</label>
            <select class="adm-select" id="geko-cookie-vec" data-select-title="SVG fumetto consenso">
              ${allVectors.map(v => `<option value="${esc(v.id)}" ${gCfg.cookie.vectorId === v.id ? "selected" : ""}>${esc(v.label)}${v.custom ? " ★" : ""}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label for="geko-cookie-anim">Animazione dell'SVG</label>
            <select class="adm-select" id="geko-cookie-anim" data-select-title="Animazione SVG consenso">
              ${animModes.map(a => `<option value="${esc(a.id)}" ${gCfg.cookie.anim === a.id ? "selected" : ""}>${esc(a.label)}</option>`).join("")}
            </select>
          </div>
        </div>
      `;
    }

    const flowTitleMap = {
      archivio: "Flusso fumetti & SVG - Archivio",
      loader: loaderSubMode === "globe" ? "Flusso fumetti & SVG - Caricamento Mappamondo" : "Flusso fumetti & SVG - Caricamento Sito",
      cantiere: "Flusso fumetti & SVG - Cantiere"
    };

    const flowSectionHTML = activeContext !== "cookie" ? `
      <div style="display:flex;flex-direction:column;gap:8px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <span style="font-size:0.82rem;font-weight:700;">${esc(flowTitleMap[activeContext])} (${activeList.length})</span>
          <button type="button" class="adm-btn is-sm" id="geko-reset-ctx-btn">Ripristina predefiniti</button>
        </div>
        <div class="geko-flow-list">
          ${buildFlowRowsHTML(activeList, allVectors, animModes, esc)}
        </div>
        <div class="geko-flow-add">
          <select class="adm-select" id="geko-add-type" data-select-title="Tipo da aggiungere">
            <option value="text">Frase</option>
            <option value="vector">SVG animato</option>
          </select>
          <div id="geko-add-val-slot" style="min-width:0;">
            <input type="text" class="adm-input" id="geko-add-val" autocomplete="off" data-lpignore="true" placeholder="${activeContext === "loader" ? "Nuova frase (usa {pct} per la % live)..." : "Nuova frase per il fumetto..."}">
          </div>
          <button type="button" class="adm-btn is-sm is-primary" id="geko-add-btn">+ Aggiungi</button>
        </div>
      </div>
    ` : "";

    containerEl.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:14px;">
        <!-- SELETTORE 4 CONTESTI GEKO -->
        <div class="geko-ctx-tabs" role="tablist" aria-label="Contesti del Geko">
          <button type="button" role="tab" class="geko-ctx-tab ${activeContext === "archivio" ? "is-active" : ""}" data-geko-ctx="archivio">Archivio</button>
          <button type="button" role="tab" class="geko-ctx-tab ${activeContext === "loader" ? "is-active" : ""}" data-geko-ctx="loader">Caricamento</button>
          <button type="button" role="tab" class="geko-ctx-tab ${activeContext === "cantiere" ? "is-active" : ""}" data-geko-ctx="cantiere">Cantiere</button>
          <button type="button" role="tab" class="geko-ctx-tab ${activeContext === "cookie" ? "is-active" : ""}" data-geko-ctx="cookie">Traduzione / Cookie</button>
        </div>

        ${contextBodyHTML}

        ${flowSectionHTML}

        <!-- LIBRERIA SVG CONDIVISA TRA TUTTI I CONTESTI -->
        <div style="border:1px solid #e2e2dc;border-radius:12px;padding:12px;background:#fafaf8;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <div>
              <strong style="font-size:0.82rem;">Libreria SVG Animati (${allVectors.length})</strong>
              <div class="adm-card-sub">Clicca "${activeContext === "cookie" ? "Usa qui" : "+ Usa"}" per applicarli al contesto attivo</div>
            </div>
            <div class="seg-group" id="geko-vec-filter-switch">
              <button type="button" class="seg-btn ${vecFilter === "all" ? "is-active" : ""}" data-vec-filter="all">Tutti</button>
              <button type="button" class="seg-btn ${vecFilter === "archivio" ? "is-active" : ""}" data-vec-filter="archivio">Archivio</button>
              <button type="button" class="seg-btn ${vecFilter === "cantiere" ? "is-active" : ""}" data-vec-filter="cantiere">Cantiere</button>
              <button type="button" class="seg-btn ${vecFilter === "cookie" ? "is-active" : ""}" data-vec-filter="cookie">Cookie</button>
            </div>
          </div>

          <div class="geko-vec-grid">
            ${svgGalleryHTML}
          </div>

          <details style="border:1px solid #dcdcd6;border-radius:10px;background:#ffffff;padding:10px 12px;">
            <summary style="cursor:pointer;font-size:0.8rem;font-weight:700;user-select:none;">+ Carica o incolla un tuo SVG personalizzato</summary>
            <div style="display:flex;flex-direction:column;gap:9px;margin-top:10px;">
              <div class="field-grid-2">
                <div class="field">
                  <label for="geko-cvec-name">Nome del tuo SVG</label>
                  <input type="text" class="adm-input" id="geko-cvec-name" autocomplete="off" data-lpignore="true" placeholder="Es. Sezione aurea, Foglia...">
                </div>
                <div class="field">
                  <label for="geko-cvec-anim">Animazione da applicare</label>
                  <select class="adm-select" id="geko-cvec-anim">
                    ${customAnimModes.map(a => `<option value="${esc(a.id)}">${esc(a.label)}</option>`).join("")}
                  </select>
                </div>
              </div>

              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                <label class="adm-btn is-sm" style="cursor:pointer;">
                  Carica file .svg
                  <input type="file" id="geko-cvec-file" accept=".svg,image/svg+xml" style="display:none;">
                </label>
                <span style="font-size:0.74rem;color:var(--muted);">oppure incolla il codice <code>&lt;svg&gt;...&lt;/svg&gt;</code> qui sotto:</span>
              </div>

              <textarea class="adm-textarea is-mono" id="geko-cvec-code" rows="3" placeholder="<svg viewBox='0 0 32 32'>...</svg>" style="min-height:74px;font-size:0.74rem;"></textarea>

              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                <div style="display:flex;align-items:center;gap:10px;">
                  <div id="geko-cvec-live-preview" style="width:44px;height:44px;border:1px dashed #cfcfca;border-radius:10px;background:#fafaf8;display:flex;align-items:center;justify-content:center;font-size:0.7rem;color:#888;">SVG</div>
                  <span style="font-size:0.74rem;color:var(--muted);">Anteprima animata live</span>
                </div>
                <button type="button" class="adm-btn is-primary is-sm" id="geko-cvec-save-btn">Salva SVG nella libreria</button>
              </div>
            </div>
          </details>
        </div>
      </div>
    `;

    bindEvents(gCfg, allVectors, animModes);
    refreshCustomSelects();
    mountContextPreview(gCfg);
  }

  function bindEvents(gCfg, allVectors, animModes) {
    const Core = getCore();
    const Geko = getGeko();
    const esc = Core.esc;
    const listKey = getActiveListKey();

    // Switch tra i 4 contesti
    containerEl.querySelectorAll("[data-geko-ctx]").forEach(btn => {
      btn.addEventListener("click", () => {
        activeContext = btn.dataset.gekoCtx;
        if (activeContext === "cantiere") vecFilter = "cantiere";
        else if (activeContext === "cookie") vecFilter = "cookie";
        else vecFilter = "all";
        render();
      });
    });

    // Filtro libreria SVG
    containerEl.querySelectorAll("[data-vec-filter]").forEach(btn => {
      btn.addEventListener("click", () => {
        vecFilter = btn.dataset.vecFilter;
        render();
      });
    });

    // --- CONTROLLI SPECIFICI ARCHIVIO ---
    const enabledChk = containerEl.querySelector("#geko-enabled-chk");
    if (enabledChk) {
      enabledChk.addEventListener("change", (e) => {
        gCfg.enabled = e.target.checked;
        mountContextPreview(gCfg);
        notify();
      });
    }
    const thoughtsChk = containerEl.querySelector("#geko-thoughts-chk");
    if (thoughtsChk) {
      thoughtsChk.addEventListener("change", (e) => {
        gCfg.thoughtsEnabled = e.target.checked;
        mountContextPreview(gCfg);
        notify();
      });
    }
    const moodSel = containerEl.querySelector("#geko-default-mood");
    if (moodSel) {
      moodSel.addEventListener("change", (e) => {
        gCfg.defaultMood = e.target.value || "auto";
        mountContextPreview(gCfg);
        notify();
      });
    }

    // --- CONTROLLI SPECIFICI CARICAMENTO ---
    containerEl.querySelectorAll("[data-loader-pv-mode]").forEach(btn => {
      btn.addEventListener("click", () => {
        loaderSubMode = btn.dataset.loaderPvMode === "globe" ? "globe" : "site";
        render();
      });
    });
    const replayLoaderBtn = containerEl.querySelector("#geko-loader-replay-btn");
    if (replayLoaderBtn) replayLoaderBtn.addEventListener("click", () => mountContextPreview(gCfg));

    // --- CONTROLLI SPECIFICI CANTIERE ---
    const replayCantiereBtn = containerEl.querySelector("#geko-cantiere-replay-btn");
    if (replayCantiereBtn) replayCantiereBtn.addEventListener("click", () => mountContextPreview(gCfg));

    // --- CONTROLLI SPECIFICI COOKIE / TRADUZIONE ---
    const cookieLangSel = containerEl.querySelector("#geko-cookie-test-lang");
    if (cookieLangSel) {
      cookieLangSel.addEventListener("change", (e) => {
        cookieTestLang = e.target.value || "en";
        render();
      });
    }
    const cookieOpenBtn = containerEl.querySelector("#geko-cookie-open-modal-btn");
    if (cookieOpenBtn) {
      cookieOpenBtn.addEventListener("click", () => {
        if (global.SiteTranslator && global.SiteTranslator.openConsentPreview) {
          global.SiteTranslator.openConsentPreview(cookieTestLang, Core.state.siteConfig);
        }
      });
    }
    const cookieVecSel = containerEl.querySelector("#geko-cookie-vec");
    if (cookieVecSel) {
      cookieVecSel.addEventListener("change", (e) => {
        gCfg.cookie.vectorId = e.target.value || "cookie";
        mountContextPreview(gCfg);
        notify();
      });
    }
    const cookieAnimSel = containerEl.querySelector("#geko-cookie-anim");
    if (cookieAnimSel) {
      cookieAnimSel.addEventListener("change", (e) => {
        gCfg.cookie.anim = e.target.value || "native";
        mountContextPreview(gCfg);
        notify();
      });
    }

    // --- RIGHE FLUSSO (ARCHIVIO / CARICAMENTO / CANTIERE) ---
    if (activeContext !== "cookie") {
      const list = gCfg[listKey];

      containerEl.querySelectorAll("[data-geko-type]").forEach(sel => {
        sel.addEventListener("change", (e) => {
          const idx = Number(sel.dataset.gekoType);
          const nextType = e.target.value === "vector" ? "vector" : "text";
          const defaultVec = activeContext === "cantiere" ? "hardhat" : (activeContext === "loader" ? "gear" : "sun");
          list[idx] = nextType === "vector"
            ? { type: "vector", value: defaultVec, anim: "native" }
            : { type: "text", value: activeContext === "loader" ? "Carico... {pct}%" : "Nuova frase..." };
          notify();
          render();
        });
      });

      containerEl.querySelectorAll("[data-geko-val]").forEach(inp => {
        const evt = inp.tagName === "SELECT" ? "change" : "input";
        inp.addEventListener(evt, (e) => {
          const idx = Number(inp.dataset.gekoVal);
          if (!list[idx]) return;
          list[idx].value = e.target.value;
          if (evt === "change") mountContextPreview(gCfg);
          notify();
        });
      });

      containerEl.querySelectorAll("[data-geko-anim]").forEach(sel => {
        sel.addEventListener("change", (e) => {
          const idx = Number(sel.dataset.gekoAnim);
          if (!list[idx]) return;
          list[idx].anim = e.target.value;
          mountContextPreview(gCfg);
          notify();
        });
      });

      containerEl.querySelectorAll("[data-geko-up]").forEach(btn => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.gekoUp);
          if (idx <= 0) return;
          [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
          notify();
          render();
        });
      });

      containerEl.querySelectorAll("[data-geko-dn]").forEach(btn => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.gekoDn);
          if (idx >= list.length - 1) return;
          [list[idx], list[idx + 1]] = [list[idx + 1], list[idx]];
          notify();
          render();
        });
      });

      containerEl.querySelectorAll("[data-geko-del]").forEach(btn => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.gekoDel);
          list.splice(idx, 1);
          notify();
          render();
        });
      });

      const resetBtn = containerEl.querySelector("#geko-reset-ctx-btn");
      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          gCfg[listKey] = getDefaultListForActiveContext();
          notify();
          render();
          Core.showToast("Voci predefinite ripristinate per questo contesto.", "ok");
        });
      }

      const addTypeSel = containerEl.querySelector("#geko-add-type");
      const addValSlot = containerEl.querySelector("#geko-add-val-slot");
      if (addTypeSel && addValSlot) {
        addTypeSel.addEventListener("change", () => {
          if (addTypeSel.value === "vector") {
            addValSlot.innerHTML = `
              <div class="geko-flow-vec-grid">
                <select class="adm-select" id="geko-add-val" data-select-title="Scegli SVG animato">
                  ${allVectors.map(v => `<option value="${esc(v.id)}">${esc(v.label)}${v.custom ? " ★" : ""}</option>`).join("")}
                </select>
                <select class="adm-select" id="geko-add-anim" data-select-title="Animazione SVG">
                  ${animModes.map(a => `<option value="${esc(a.id)}">${esc(a.label)}</option>`).join("")}
                </select>
              </div>
            `;
            refreshCustomSelects();
          } else {
            addValSlot.innerHTML = `<input type="text" class="adm-input" id="geko-add-val" autocomplete="off" data-lpignore="true" placeholder="${activeContext === "loader" ? "Nuova frase (usa {pct} per la % live)..." : "Nuova frase per il fumetto..."}">`;
          }
        });
      }

      const addBtn = containerEl.querySelector("#geko-add-btn");
      if (addBtn) {
        addBtn.addEventListener("click", () => {
          const tType = addTypeSel ? addTypeSel.value : "text";
          const valEl = containerEl.querySelector("#geko-add-val");
          const animEl = containerEl.querySelector("#geko-add-anim");
          const val = (valEl && valEl.value || "").trim();
          if (!val) {
            Core.showToast("Scrivi una frase o seleziona un SVG.", "err");
            return;
          }
          if (tType === "vector") {
            list.push({ type: "vector", value: val, anim: (animEl && animEl.value) || "native" });
          } else {
            list.push({ type: "text", value: val });
          }
          notify();
          render();
        });
      }
    }

    // --- QUICK ADD SVG DA LIBRERIA ---
    containerEl.querySelectorAll("[data-quick-add-vec]").forEach(btn => {
      btn.addEventListener("click", () => {
        const vecId = btn.dataset.quickAddVec;
        if (activeContext === "cookie") {
          gCfg.cookie.vectorId = vecId;
          notify();
          render();
          Core.showToast("SVG del modale consenso aggiornato!", "ok");
          return;
        }
        gCfg[listKey].push({ type: "vector", value: vecId, anim: "native" });
        notify();
        render();
        Core.showToast("SVG aggiunto al flusso attivo!", "ok");
      });
    });

    // Elimina SVG personalizzato
    containerEl.querySelectorAll("[data-del-cvec]").forEach(btn => {
      btn.addEventListener("click", () => {
        const delId = btn.dataset.delCvec;
        gCfg.customVectors = (gCfg.customVectors || []).filter(cv => cv.id !== delId);
        ["thoughts", "cantiereThoughts", "loaderThoughts", "globeLoaderThoughts"].forEach(k => {
          if (Array.isArray(gCfg[k])) {
            gCfg[k] = gCfg[k].filter(t => !(t.type === "vector" && t.value === delId));
          }
        });
        if (gCfg.cookie && gCfg.cookie.vectorId === delId) {
          gCfg.cookie.vectorId = "cookie";
        }
        notify();
        render();
      });
    });

    // Upload / incolla nuovo SVG personalizzato
    const cvecFile = containerEl.querySelector("#geko-cvec-file");
    const cvecCode = containerEl.querySelector("#geko-cvec-code");
    const cvecName = containerEl.querySelector("#geko-cvec-name");
    const cvecAnim = containerEl.querySelector("#geko-cvec-anim");
    const cvecPrev = containerEl.querySelector("#geko-cvec-live-preview");
    const cvecSave = containerEl.querySelector("#geko-cvec-save-btn");

    const updateCustomPreview = () => {
      if (!cvecPrev || !Geko) return;
      const clean = Geko.sanitizeCustomSvg(cvecCode.value);
      if (!clean) {
        cvecPrev.innerHTML = `<span style="font-size:0.68rem;color:#999;">SVG</span>`;
        return;
      }
      const anim = (cvecAnim && cvecAnim.value) || "float";
      cvecPrev.innerHTML = `<span class="geko-vec-wrap geko-anim-${esc(anim)}">${clean}</span>`;
    };

    if (cvecCode) cvecCode.addEventListener("input", updateCustomPreview);
    if (cvecAnim) cvecAnim.addEventListener("change", updateCustomPreview);

    if (cvecFile) {
      cvecFile.addEventListener("change", async (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        try {
          const txt = await f.text();
          if (cvecCode) cvecCode.value = txt;
          if (cvecName && !cvecName.value.trim()) {
            cvecName.value = f.name.replace(/\.svg$/i, "").replace(/[-_]+/g, " ");
          }
          updateCustomPreview();
        } catch (_) {
          Core.showToast("Impossibile leggere il file SVG.", "err");
        }
      });
    }

    if (cvecSave && Geko) {
      cvecSave.addEventListener("click", () => {
        const clean = Geko.sanitizeCustomSvg(cvecCode ? cvecCode.value : "");
        if (!clean) {
          Core.showToast("Incolla o carica un codice <svg> valido.", "err");
          return;
        }
        const label = (cvecName && cvecName.value.trim()) || "SVG Custom";
        const id = "custom-" + Core.slugify(label) + "-" + Date.now().toString(36).slice(-3);
        const anim = (cvecAnim && cvecAnim.value) || "float";
        gCfg.customVectors.push({ id, label, svg: clean, anim, custom: true });
        if (activeContext === "cookie") {
          gCfg.cookie.vectorId = id;
          gCfg.cookie.anim = anim;
        } else {
          gCfg[listKey].push({ type: "vector", value: id, anim });
        }
        notify();
        render();
        Core.showToast(`SVG "${label}" salvato e applicato!`, "ok");
      });
    }
  }

  function init(mountId, onChange) {
    containerEl = document.getElementById(mountId);
    onChangeCb = typeof onChange === "function" ? onChange : () => {};
    if (!containerEl) return;
    render();
  }

  global.AdminGeko = {
    init,
    render
  };
})(window);
