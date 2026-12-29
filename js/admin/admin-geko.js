/* ==========================================================================
   GIP-ARC - GESTORE GEKO NPC: CONTESTI SEPARATI & LIBRERIA SVG VISUALE
   File: js/admin/admin-geko.js
   Struttura a 2 livelli chiari:
     - 4 Contesti: Archivio, Caricamento (Sito/Post & Mappamondo), Cantiere, Cookie
     - Tab dedicata e separata: Libreria SVG (controllo totale, riordino, anteprima live)
   Dentro ogni Contesto:
     1) Blocco "SVG attivi nel contesto" (griglia miniature animate + selettore visivo toggle)
     2) Blocco "Frasi del contesto" (lista snella di sole frasi, nessuna tendina mista)
   ========================================================================== */

(function (global) {
  "use strict";

  let containerEl = null;
  let onChangeCb = () => {};
  let activeView = "archivio"; // "archivio" | "loader" | "cantiere" | "cookie" | "library"
  let loaderSubMode = "site";  // "site" | "globe"
  let libFilter = "all";       // "all" | "archivio" | "cantiere" | "cookie" | "custom"
  let libPreviewVecId = "";
  let cookieTestLang = "en";
  let previewIdx = 0;

  let activePreviewStop = null;
  let pickerBackdropEl = null;
  let pickerModalEl = null;

  function getCore() { return global.AdminCore; }
  function getGeko() { return global.GiparcGeko; }

  function stopLivePreviews() {
    if (typeof activePreviewStop === "function") {
      try { activePreviewStop(); } catch (_) {}
    }
    activePreviewStop = null;
  }

  let pickerLockedBody = false;

  function closeSvgPicker(fromPopstate = false) {
    const wasOpen = Boolean(pickerModalEl && pickerModalEl.classList.contains("is-open"));
    if (pickerBackdropEl) {
      pickerBackdropEl.classList.remove("is-open");
      pickerBackdropEl.style.opacity = "";
      pickerBackdropEl.style.transition = "";
    }
    if (pickerModalEl) {
      pickerModalEl.classList.remove("is-open");
      pickerModalEl.style.transform = "";
      pickerModalEl.style.transition = "";
    }
    if (pickerLockedBody) {
      if (global.GiparcSheet) global.GiparcSheet.unlockBody();
      else document.body.style.overflow = "";
      pickerLockedBody = false;
    } else {
      document.body.style.overflow = "";
    }
    if (wasOpen && global.GiparcSheet) {
      global.GiparcSheet.popOverlay("geko-svg-picker", fromPopstate);
    }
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
          vectorOrder: [],
          vectorOverrides: {},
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
      vectorOrder: Array.isArray(normalized.vectorOrder) ? [...normalized.vectorOrder] : [],
      vectorOverrides: JSON.parse(JSON.stringify(normalized.vectorOverrides || {})),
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
    if (activeView === "cantiere") return "cantiereThoughts";
    if (activeView === "loader") return loaderSubMode === "globe" ? "globeLoaderThoughts" : "loaderThoughts";
    return "thoughts";
  }

  function getDefaultListForActiveContext() {
    const Geko = getGeko();
    if (!Geko) return [];
    if (activeView === "cantiere") return cloneThoughts(Geko.DEFAULT_CANTIERE_THOUGHTS || []);
    if (activeView === "loader") {
      return cloneThoughts(loaderSubMode === "globe"
        ? (Geko.DEFAULT_GLOBE_LOADER_THOUGHTS || [])
        : (Geko.DEFAULT_LOADER_THOUGHTS || []));
    }
    return cloneThoughts(Geko.DEFAULT_THOUGHTS || []);
  }

  function splitContextItems(list) {
    const vecs = [];
    const seen = new Set();
    const phrases = [];
    (list || []).forEach(it => {
      if (!it) return;
      if (it.type === "vector") {
        const id = String(it.value || "").trim();
        if (id && !seen.has(id)) {
          seen.add(id);
          vecs.push({ id, anim: it.anim || "native" });
        }
      } else {
        const txt = String(it.value || "").trim();
        if (txt) phrases.push(txt);
      }
    });
    return { vecs, phrases };
  }

  function mergeContextItems(vecs, phrases) {
    const out = [];
    const vList = (vecs || []).map(v => ({
      type: "vector",
      value: typeof v === "string" ? v : v.id,
      anim: (typeof v === "object" && v.anim) ? v.anim : "native"
    }));
    const pList = (phrases || []).map(p => ({ type: "text", value: String(p || "") })).filter(x => x.value.trim());
    const maxLen = Math.max(vList.length, pList.length);
    for (let i = 0; i < maxLen; i++) {
      if (i < vList.length) out.push(vList[i]);
      if (i < pList.length) out.push(pList[i]);
    }
    return out;
  }

  function findContextsUsingVector(gCfg, vecId) {
    const used = [];
    const check = (list, label) => {
      if ((list || []).some(t => t && t.type === "vector" && t.value === vecId)) used.push(label);
    };
    check(gCfg.thoughts, "Archivio");
    check(gCfg.loaderThoughts, "Caricamento Sito");
    check(gCfg.globeLoaderThoughts, "Caricamento Mappamondo");
    check(gCfg.cantiereThoughts, "Cantiere");
    if (gCfg.cookie && gCfg.cookie.vectorId === vecId) used.push("Cookie");
    return used;
  }

  function removeVectorFromAllContexts(gCfg, vecId) {
    ["thoughts", "loaderThoughts", "globeLoaderThoughts", "cantiereThoughts"].forEach(k => {
      if (Array.isArray(gCfg[k])) {
        gCfg[k] = gCfg[k].filter(t => !(t && t.type === "vector" && t.value === vecId));
      }
    });
    if (gCfg.cookie && gCfg.cookie.vectorId === vecId) {
      const remaining = getGeko() ? getGeko().getAllVectors(gCfg, false) : [];
      gCfg.cookie.vectorId = (remaining[0] && remaining[0].id) || "cookie";
    }
  }

  function notify() {
    try { onChangeCb(); } catch (_) {}
  }

  function refreshCustomSelects() {
    if (global.GiparcCustomSelect && global.GiparcCustomSelect.refreshAll) {
      global.GiparcCustomSelect.refreshAll();
    }
  }

  /* ================= SELETTORE VISIVO SVG (BOTTOM SHEET MOBILE / MODALE DESKTOP) ================= */
  function ensurePickerDOM() {
    if (pickerModalEl && document.body.contains(pickerModalEl)) return;
    pickerBackdropEl = document.createElement("div");
    pickerBackdropEl.className = "geko-picker-backdrop";
    pickerModalEl = document.createElement("div");
    pickerModalEl.className = "geko-picker-modal";
    pickerModalEl.setAttribute("role", "dialog");
    pickerModalEl.setAttribute("aria-modal", "true");
    pickerModalEl.setAttribute("aria-label", "Selettore visivo SVG");
    document.body.appendChild(pickerBackdropEl);
    document.body.appendChild(pickerModalEl);

    pickerBackdropEl.addEventListener("click", () => closeSvgPicker(false));
    if (global.GiparcSheet) {
      global.GiparcSheet.attachDrag({
        panel: pickerModalEl,
        backdrop: pickerBackdropEl,
        scrollEl: () => pickerModalEl.querySelector(".geko-picker-grid"),
        headerSelector: ".geko-picker-head, .geko-picker-handle",
        isMobileFn: () => Boolean(global.innerWidth <= 760 && pickerModalEl.classList.contains("is-open")),
        onClose: () => {
          closeSvgPicker(false);
          render();
        }
      });
    }
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && pickerModalEl && pickerModalEl.classList.contains("is-open")) {
        e.preventDefault();
        closeSvgPicker(false);
      }
    });
  }

  function openSvgPicker(opts) {
    ensurePickerDOM();
    const Core = getCore();
    const Geko = getGeko();
    const esc = Core.esc;
    const gCfg = ensureGekoState();
    const singleMode = Boolean(opts && opts.singleMode);
    const listKey = opts && opts.listKey;
    const title = (opts && opts.title) || "Scegli SVG attivi";

    const renderPickerBody = () => {
      const enabledVectors = Geko ? Geko.getAllVectors(gCfg, false) : [];
      const activeIds = singleMode
        ? new Set([gCfg.cookie.vectorId])
        : new Set(splitContextItems(gCfg[listKey]).vecs.map(v => v.id));

      pickerModalEl.innerHTML = `
        <div class="geko-picker-handle" id="geko-picker-handle" aria-hidden="true"></div>
        <div class="geko-picker-head">
          <div>
            <div class="geko-picker-title">${esc(title)}</div>
            <div class="geko-picker-sub">${singleMode
              ? "Tocca un SVG per selezionarlo nel modale consenso"
              : `${activeIds.size} attivi · Un tap attiva, un secondo tap disattiva`}</div>
          </div>
          <button type="button" class="adm-btn is-sm is-primary" id="geko-picker-done">Fine</button>
        </div>
        <div class="geko-picker-grid">
          ${enabledVectors.map(v => {
            const isOn = activeIds.has(v.id);
            return `
              <button type="button" class="geko-picker-tile ${isOn ? "is-on" : "is-off"}" data-pick-vec="${esc(v.id)}" aria-pressed="${isOn}">
                <span class="geko-picker-check" aria-hidden="true">${isOn ? "✓" : ""}</span>
                <span class="geko-vec-ico">${Geko ? Geko.renderVectorHTML(v.id, v.anim || "native", gCfg) : ""}</span>
                <span class="geko-picker-name">${esc(v.label)}</span>
              </button>
            `;
          }).join("")}
        </div>
      `;

      pickerModalEl.querySelector("#geko-picker-done").addEventListener("click", () => {
        closeSvgPicker(false);
        render();
      });

      pickerModalEl.querySelectorAll("[data-pick-vec]").forEach(btn => {
        btn.addEventListener("click", () => {
          const vecId = btn.dataset.pickVec;
          if (singleMode) {
            gCfg.cookie.vectorId = vecId;
            notify();
            closeSvgPicker(false);
            render();
            return;
          }
          const { vecs, phrases } = splitContextItems(gCfg[listKey]);
          const idx = vecs.findIndex(x => x.id === vecId);
          if (idx >= 0) {
            vecs.splice(idx, 1);
          } else {
            vecs.push({ id: vecId, anim: "native" });
          }
          gCfg[listKey] = mergeContextItems(vecs, phrases);
          notify();
          renderPickerBody();
          renderActiveSvgStripOnly(gCfg, listKey);
        });
      });
    };

    renderPickerBody();
    if (global.GiparcSheet) {
      if (!pickerLockedBody) {
        global.GiparcSheet.lockBody();
        pickerLockedBody = true;
      }
      global.GiparcSheet.pushOverlay("geko-svg-picker", (fromPop) => {
        closeSvgPicker(fromPop);
        render();
      });
    } else {
      document.body.style.overflow = "hidden";
    }
    requestAnimationFrame(() => {
      pickerBackdropEl.classList.add("is-open");
      pickerModalEl.classList.add("is-open");
    });
  }

  function renderActiveSvgStripOnly(gCfg, listKey) {
    if (!containerEl) return;
    const strip = containerEl.querySelector("#geko-active-svgs-strip");
    const countEl = containerEl.querySelector("#geko-active-svgs-count");
    if (!strip) return;
    const Core = getCore();
    const Geko = getGeko();
    const esc = Core.esc;
    const allVecs = Geko ? Geko.getAllVectors(gCfg, true) : [];
    const vecMap = new Map(allVecs.map(v => [v.id, v]));
    const { vecs } = splitContextItems(gCfg[listKey]);
    if (countEl) countEl.textContent = String(vecs.length);
    if (!vecs.length) {
      strip.innerHTML = `<div class="geko-empty-strip">Nessun SVG attivo in questo contesto. Premi "Scegli / Gestisci SVG" per attivarli.</div>`;
      return;
    }
    strip.innerHTML = vecs.map(v => {
      const meta = vecMap.get(v.id);
      const label = (meta && meta.label) || v.id;
      return `
        <div class="geko-active-svg-chip">
          <button type="button" class="geko-active-svg-rm" data-rm-ctx-vec="${esc(v.id)}" title="Disattiva da questo contesto">×</button>
          <div class="geko-vec-ico">${Geko ? Geko.renderVectorHTML(v.id, v.anim || "native", gCfg) : ""}</div>
          <span class="geko-vec-name">${esc(label)}</span>
        </div>
      `;
    }).join("");

    strip.querySelectorAll("[data-rm-ctx-vec]").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.rmCtxVec;
        const cur = splitContextItems(gCfg[listKey]);
        const nextVecs = cur.vecs.filter(x => x.id !== id);
        gCfg[listKey] = mergeContextItems(nextVecs, cur.phrases);
        notify();
        render();
      });
    });
  }

  /* ================= ANTEPRIME LIVE ================= */
  function mountLivePreview(gCfg) {
    stopLivePreviews();
    const Geko = getGeko();
    const Core = getCore();
    const esc = Core.esc;

    if (activeView === "archivio") {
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
          mountLivePreview(gCfg);
        });
      }
      return;
    }

    if (activeView === "loader") {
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

    if (activeView === "cantiere") {
      const mount = containerEl.querySelector("#geko-cantiere-live-preview");
      if (!mount || !Geko || !Geko.createZenithActor) return;
      mount.innerHTML = `
        <div class="geko-cantiere-pv-arena" style="position:relative;min-height:230px;border:1px solid #e2e2dc;border-radius:14px;background:#fafaf7;overflow:hidden;display:flex;align-items:center;justify-content:center;padding:24px;">
          <div style="position:relative;z-index:2;text-align:center;pointer-events:none;opacity:0.42;">
            <div style="font-family:'IBM Plex Mono',monospace;font-size:0.7rem;letter-spacing:0.06em;text-transform:uppercase;">Area Cantiere Live</div>
            <div style="font-size:1.05rem;font-weight:700;margin-top:4px;">Passo calmo &amp; SVG cantiere</div>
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

    if (activeView === "cookie") {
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
      return;
    }

    if (activeView === "library") {
      const slot = containerEl.querySelector("#geko-lib-live-actor");
      const bubble = containerEl.querySelector("#geko-lib-live-bubble");
      const allVecs = Geko ? Geko.getAllVectors(gCfg, true) : [];
      const curVec = allVecs.find(v => v.id === libPreviewVecId) || allVecs[0];
      if (bubble && Geko && curVec) {
        bubble.innerHTML = `
          <div class="geko-thought-cloud is-vector">${Geko.renderVectorHTML(curVec.id, curVec.anim || "native", gCfg)}</div>
          <div class="geko-thought-dots" aria-hidden="true">
            <span class="geko-thought-dot d1"></span>
            <span class="geko-thought-dot d2"></span>
          </div>
        `;
      }
      if (slot && Geko && Geko.createZenithActor) {
        const actor = Geko.createZenithActor(slot, {
          mode: "compact",
          headAngle: -50 * Math.PI / 180,
          tongueIntervalSec: 2.8,
          siteCfg: Core.state.siteConfig
        });
        activePreviewStop = () => actor.destroy();
      }
    }
  }

  /* ================= RENDER VISTA LIBRERIA SVG ================= */
  function buildLibraryViewHTML(gCfg, animModes, esc) {
    const Geko = getGeko();
    const allVectors = Geko ? Geko.getAllVectors(gCfg, true) : [];
    const customAnimModes = animModes.filter(a => a.id !== "native");
    const hasDeletedBuiltIns = Object.values(gCfg.vectorOverrides || {}).some(ov => ov && ov.deleted);

    if (!libPreviewVecId || !allVectors.some(v => v.id === libPreviewVecId)) {
      libPreviewVecId = (allVectors[0] && allVectors[0].id) || "sun";
    }
    const previewVec = allVectors.find(v => v.id === libPreviewVecId) || allVectors[0];

    const filtered = allVectors.filter(v => {
      if (libFilter === "all") return true;
      if (libFilter === "custom") return Boolean(v.custom);
      if (libFilter === "cantiere") return v.group === "cantiere";
      if (libFilter === "cookie") return v.group === "cookie";
      return !v.group && !v.custom;
    });

    return `
      <div class="geko-ctx-desc">
        Laboratorio centrale di tutti gli SVG del Geko (predefiniti e personalizzati). Puoi rinominarli, cambiare la loro animazione predefinita, riordinarli (lo stesso ordine compare nei selettori dei contesti), disattivarli o aggiungerne di nuovi.
      </div>

      <!-- ANTEPRIMA LIVE GEKO + FUMETTO -->
      <div class="geko-lib-preview-box">
        <div style="display:flex;align-items:center;gap:16px;min-width:0;">
          <div style="position:relative;width:96px;height:82px;flex-shrink:0;display:flex;align-items:flex-end;justify-content:flex-start;">
            <div id="geko-lib-live-actor" style="width:64px;height:68px;"></div>
            <div id="geko-lib-live-bubble" style="position:absolute;top:-2px;right:-2px;display:flex;flex-direction:column;align-items:flex-start;"></div>
          </div>
          <div style="min-width:0;">
            <div style="font-family:'IBM Plex Mono',monospace;font-size:0.68rem;text-transform:uppercase;color:var(--muted);">Anteprima live fumetto</div>
            <div style="font-size:0.94rem;font-weight:700;margin-top:2px;" id="geko-lib-pv-name">${esc((previewVec && previewVec.label) || "SVG")}</div>
            <div style="font-size:0.74rem;color:var(--muted);margin-top:2px;">Tocca qualsiasi icona nella griglia sotto per vederla subito nel fumetto del Geko.</div>
          </div>
        </div>
        ${hasDeletedBuiltIns ? `<button type="button" class="adm-btn is-sm" id="geko-lib-restore-btn">Ripristina predefiniti rimossi</button>` : ""}
      </div>

      <!-- FILTRI LIBRERIA -->
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
        <div class="seg-group" id="geko-lib-filter-switch">
          <button type="button" class="seg-btn ${libFilter === "all" ? "is-active" : ""}" data-lib-filter="all">Tutti (${allVectors.length})</button>
          <button type="button" class="seg-btn ${libFilter === "archivio" ? "is-active" : ""}" data-lib-filter="archivio">Archivio</button>
          <button type="button" class="seg-btn ${libFilter === "cantiere" ? "is-active" : ""}" data-lib-filter="cantiere">Cantiere</button>
          <button type="button" class="seg-btn ${libFilter === "cookie" ? "is-active" : ""}" data-lib-filter="cookie">Cookie</button>
          <button type="button" class="seg-btn ${libFilter === "custom" ? "is-active" : ""}" data-lib-filter="custom">Custom</button>
        </div>
      </div>

      <!-- ELENCO GESTIONALE TUTTI GLI SVG (RIORDINO, RINOMINA, ANIMAZIONE, ATTIVA/ELIMINA) -->
      <div class="geko-lib-list">
        ${filtered.map(v => {
          const globalIdx = allVectors.findIndex(x => x.id === v.id);
          const isPv = v.id === libPreviewVecId;
          const usedIn = findContextsUsingVector(gCfg, v.id);
          return `
            <div class="geko-lib-row ${v.disabled ? "is-disabled" : ""} ${isPv ? "is-selected" : ""}">
              <button type="button" class="geko-lib-thumb" data-lib-preview="${esc(v.id)}" title="Mostra nell'anteprima live">
                ${Geko ? Geko.renderVectorHTML(v.id, v.anim || "native", gCfg) : ""}
              </button>
              <div class="geko-lib-fields">
                <div class="geko-lib-top-inputs">
                  <input type="text" class="adm-input" data-lib-rename="${esc(v.id)}" value="${esc(v.label)}" autocomplete="off" data-lpignore="true" placeholder="Nome SVG">
                  <select class="adm-select" data-lib-anim="${esc(v.id)}" data-select-title="Animazione predefinita">
                    ${animModes.map(a => `<option value="${esc(a.id)}" ${(v.anim || "native") === a.id ? "selected" : ""}>${esc(a.label)}</option>`).join("")}
                  </select>
                </div>
                <div class="geko-lib-meta">
                  <span>${v.custom ? "Personalizzato" : "Predefinito"}</span>
                  ${usedIn.length ? `<span>· In uso: ${esc(usedIn.join(", "))}</span>` : `<span>· Non assegnato</span>`}
                </div>
              </div>
              <div class="geko-lib-actions">
                <button type="button" class="adm-btn is-sm" data-lib-up="${esc(v.id)}" ${globalIdx <= 0 ? "disabled" : ""} title="Sposta su">↑</button>
                <button type="button" class="adm-btn is-sm" data-lib-dn="${esc(v.id)}" ${globalIdx >= allVectors.length - 1 ? "disabled" : ""} title="Sposta giù">↓</button>
                <button type="button" class="adm-btn is-sm ${v.disabled ? "" : "is-active"}" data-lib-toggle="${esc(v.id)}" title="${v.disabled ? "Riattiva nella libreria" : "Disattiva temporaneamente"}">${v.disabled ? "Off" : "On"}</button>
                <button type="button" class="adm-btn is-sm is-danger" data-lib-del="${esc(v.id)}" title="Elimina SVG">✕</button>
              </div>
            </div>
          `;
        }).join("")}
      </div>

      <!-- AGGIUNGI NUOVO SVG PERSONALIZZATO -->
      <details class="geko-lib-add-box">
        <summary>+ Carica o incolla un nuovo SVG personalizzato</summary>
        <div style="display:flex;flex-direction:column;gap:10px;margin-top:12px;">
          <div class="field-grid-2">
            <div class="field">
              <label for="geko-cvec-name">Nome dell'SVG</label>
              <input type="text" class="adm-input" id="geko-cvec-name" autocomplete="off" data-lpignore="true" placeholder="Es. Sezione aurea, Arco, Foglia...">
            </div>
            <div class="field">
              <label for="geko-cvec-anim">Animazione predefinita</label>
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
              <div id="geko-cvec-live-preview" style="width:46px;height:46px;border:1px dashed #cfcfca;border-radius:10px;background:#fafaf8;display:flex;align-items:center;justify-content:center;font-size:0.7rem;color:#888;">SVG</div>
              <span style="font-size:0.74rem;color:var(--muted);">Anteprima animata in tempo reale</span>
            </div>
            <button type="button" class="adm-btn is-sm is-primary" id="geko-cvec-save-btn">+ Salva in libreria</button>
          </div>
        </div>
      </details>
    `;
  }

  /* ================= RENDER CONTESTI (SEPARAZIONE SVG ATTIVI vs FRASI) ================= */
  function buildContextContentBlocksHTML(gCfg, listKey, esc) {
    const Geko = getGeko();
    const allVecs = Geko ? Geko.getAllVectors(gCfg, true) : [];
    const vecMap = new Map(allVecs.map(v => [v.id, v]));
    const { vecs, phrases } = splitContextItems(gCfg[listKey]);

    const ctxNameMap = {
      archivio: "Archivio",
      loader: loaderSubMode === "globe" ? "Caricamento Mappamondo 3D" : "Caricamento Sito / Post",
      cantiere: "Cantiere"
    };
    const ctxLabel = ctxNameMap[activeView] || "Contesto";

    return `
      <!-- BLOCCO 1: SVG ATTIVI NEL CONTESTO -->
      <div class="geko-subblock">
        <div class="geko-subblock-head">
          <div>
            <strong class="geko-subblock-title">SVG attivi nel contesto (<span id="geko-active-svgs-count">${vecs.length}</span>)</strong>
            <div class="adm-card-sub">Sul sito pubblico il Geko alterna questi SVG alle frasi sotto</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="adm-btn is-sm is-primary" id="geko-open-svg-picker">Scegli / Gestisci SVG</button>
          </div>
        </div>
        <div class="geko-active-svgs-strip" id="geko-active-svgs-strip">
          ${vecs.length ? vecs.map(v => {
            const meta = vecMap.get(v.id);
            const label = (meta && meta.label) || v.id;
            return `
              <div class="geko-active-svg-chip">
                <button type="button" class="geko-active-svg-rm" data-rm-ctx-vec="${esc(v.id)}" title="Disattiva da questo contesto">×</button>
                <div class="geko-vec-ico">${Geko ? Geko.renderVectorHTML(v.id, v.anim || "native", gCfg) : ""}</div>
                <span class="geko-vec-name">${esc(label)}</span>
              </div>
            `;
          }).join("") : `<div class="geko-empty-strip">Nessun SVG attivo in ${esc(ctxLabel)}. Premi "Scegli / Gestisci SVG" per attivarli.</div>`}
        </div>
      </div>

      <!-- BLOCCO 2: FRASI DEL CONTESTO -->
      <div class="geko-subblock">
        <div class="geko-subblock-head">
          <div>
            <strong class="geko-subblock-title">Frasi del contesto (${phrases.length})</strong>
            <div class="adm-card-sub">${activeView === "loader" ? 'Usa {pct} per inserire la percentuale live (es. "Quasi al {pct}%!")' : `Fumetti testuali mostrati in ${ctxLabel}`}</div>
          </div>
          <button type="button" class="adm-btn is-sm" id="geko-reset-ctx-btn">Ripristina predefiniti</button>
        </div>

        <div class="geko-phrases-list">
          ${phrases.length ? phrases.map((txt, idx) => `
            <div class="geko-phrase-row">
              <input type="text" class="adm-input" data-phrase-idx="${idx}" value="${esc(txt)}" autocomplete="off" data-lpignore="true" placeholder="Scrivi una frase del Geko...">
              <div class="geko-phrase-actions">
                <button type="button" class="adm-btn is-sm" data-phrase-up="${idx}" ${idx === 0 ? "disabled" : ""} title="Sposta su">↑</button>
                <button type="button" class="adm-btn is-sm" data-phrase-dn="${idx}" ${idx === phrases.length - 1 ? "disabled" : ""} title="Sposta giù">↓</button>
                <button type="button" class="adm-btn is-sm is-danger" data-phrase-del="${idx}" title="Elimina frase">✕</button>
              </div>
            </div>
          `).join("") : `<div class="geko-empty-strip">Nessuna frase attiva in questo contesto.</div>`}
        </div>

        <div class="geko-phrase-add">
          <input type="text" class="adm-input" id="geko-add-phrase-input" autocomplete="off" data-lpignore="true" placeholder="${activeView === "loader" ? "Nuova frase (usa {pct} per la % live)..." : "Aggiungi una nuova frase..."}">
          <button type="button" class="adm-btn is-sm is-primary" id="geko-add-phrase-btn">+ Aggiungi</button>
        </div>
      </div>
    `;
  }

  /* ================= RENDER PRINCIPALE ================= */
  function render() {
    if (!containerEl) return;
    stopLivePreviews();

    const Core = getCore();
    const Geko = getGeko();
    const { esc } = Core;
    const gCfg = ensureGekoState();
    const allVectorsCount = Geko ? Geko.getAllVectors(gCfg, true).length : 0;
    const animModes = (Geko && Geko.SVG_ANIM_MODES) || [
      { id: "native", label: "Nativa del vettore" },
      { id: "float",  label: "Galleggia morbido" },
      { id: "pulse",  label: "Battito / Pulsa" },
      { id: "spin",   label: "Rotazione continua" },
      { id: "swing",  label: "Oscilla / Pendolo" },
      { id: "bounce", label: "Rimbalzo vivace" },
      { id: "wiggle", label: "Scatto / Vibrazione" }
    ];

    const moodDefs = (Geko && Geko.MOOD_DEFS) || { auto: { label: "Auto", desc: "Emozioni dinamiche" } };
    const moodOptionsHTML = Object.keys(moodDefs).map(k => {
      const m = moodDefs[k];
      return `<option value="${esc(k)}" ${gCfg.defaultMood === k ? "selected" : ""}>${esc(m.label)} - ${esc(m.desc)}</option>`;
    }).join("");

    const listKey = getActiveListKey();
    let mainBodyHTML = "";

    if (activeView === "library") {
      mainBodyHTML = buildLibraryViewHTML(gCfg, animModes, esc);
    } else if (activeView === "archivio") {
      mainBodyHTML = `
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

        ${buildContextContentBlocksHTML(gCfg, listKey, esc)}
      `;
    } else if (activeView === "loader") {
      mainBodyHTML = `
        <div class="geko-ctx-desc">
          Schermata di caricamento unificata (Sito / Post e Mappamondo 3D): il Geko zenitale passeggia libero sullo schermo bianco con percentuale editoriale in basso.
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <div class="seg-group" id="geko-loader-mode-switch">
            <button type="button" class="seg-btn ${loaderSubMode === "site" ? "is-active" : ""}" data-loader-pv-mode="site">Sito / Post</button>
            <button type="button" class="seg-btn ${loaderSubMode === "globe" ? "is-active" : ""}" data-loader-pv-mode="globe">Mappamondo 3D</button>
          </div>
          <button type="button" class="adm-btn is-sm" id="geko-loader-replay-btn">Riavvia anteprima</button>
        </div>

        <div id="geko-loader-live-preview"></div>

        ${buildContextContentBlocksHTML(gCfg, listKey, esc)}
      `;
    } else if (activeView === "cantiere") {
      mainBodyHTML = `
        <div class="geko-ctx-desc">
          Presente nel Cantiere globale e nelle singole sezioni in cantiere: il Geko zenitale cammina a passo calmo alternando gli SVG e le frasi configurate qui sotto.
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <span style="font-size:0.78rem;font-weight:700;">Anteprima live Cantiere</span>
          <button type="button" class="adm-btn is-sm" id="geko-cantiere-replay-btn">Riavvia passo</button>
        </div>

        <div id="geko-cantiere-live-preview"></div>

        ${buildContextContentBlocksHTML(gCfg, listKey, esc)}
      `;
    } else if (activeView === "cookie") {
      const langs = (global.SiteTranslator && global.SiteTranslator.languages) || [
        { code: "en", label: "English" }, { code: "fr", label: "Français" }, { code: "ja", label: "日本語" }
      ];
      const nonItLangs = langs.filter(l => l.code !== "it");
      const copyPreview = global.SiteTranslator && global.SiteTranslator.getConsentCopy
        ? global.SiteTranslator.getConsentCopy(cookieTestLang)
        : { title: "Translate this site?", kicker: "External translation · GDPR" };
      const allVecs = Geko ? Geko.getAllVectors(gCfg, true) : [];
      const curCookieVec = allVecs.find(v => v.id === gCfg.cookie.vectorId) || allVecs[0];

      mainBodyHTML = `
        <div class="geko-ctx-desc">
          Compare solo quando un visitatore sceglie una lingua diversa dall'italiano (GDPR click-to-load). Testi tradotti in locale in 10 lingue prima di caricare Google Translate.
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
              <div style="font-size:0.74rem;color:var(--muted);margin-top:4px;">SVG attivo: <strong>${esc((curCookieVec && curCookieVec.label) || gCfg.cookie.vectorId)}</strong></div>
            </div>
          </div>

          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <select class="adm-select" id="geko-cookie-test-lang" data-select-title="Lingua anteprima modale" style="min-width:130px;">
              ${nonItLangs.map(l => `<option value="${esc(l.code)}" ${cookieTestLang === l.code ? "selected" : ""}>${esc(l.label)} (${esc(l.short || l.code)})</option>`).join("")}
            </select>
            <button type="button" class="adm-btn is-primary is-sm" id="geko-cookie-open-modal-btn">Apri modale reale</button>
          </div>
        </div>

        <div class="geko-subblock">
          <div class="geko-subblock-head">
            <div>
              <strong class="geko-subblock-title">SVG del modale consenso</strong>
              <div class="adm-card-sub">Scegli visivamente l'icona animata nel fumetto del Geko</div>
            </div>
            <button type="button" class="adm-btn is-sm is-primary" id="geko-cookie-pick-svg-btn">Scegli SVG</button>
          </div>
          <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
            <div class="geko-active-svg-chip" style="padding:10px 14px;">
              <div class="geko-vec-ico">${Geko ? Geko.renderVectorHTML(gCfg.cookie.vectorId, gCfg.cookie.anim, gCfg) : ""}</div>
              <span class="geko-vec-name">${esc((curCookieVec && curCookieVec.label) || gCfg.cookie.vectorId)}</span>
            </div>
            <div class="field" style="flex:1 1 200px;min-width:180px;">
              <label for="geko-cookie-anim">Animazione dell'SVG</label>
              <select class="adm-select" id="geko-cookie-anim" data-select-title="Animazione SVG consenso">
                ${animModes.map(a => `<option value="${esc(a.id)}" ${gCfg.cookie.anim === a.id ? "selected" : ""}>${esc(a.label)}</option>`).join("")}
              </select>
            </div>
          </div>
        </div>
      `;
    }

    containerEl.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:14px;">
        <!-- NAVIGAZIONE 2 LIVELLI: CONTESTI vs LIBRERIA SVG SEPARATA -->
        <div class="geko-nav-split">
          <div class="geko-nav-group">
            <span class="geko-nav-kicker">Contesti</span>
            <div class="geko-ctx-tabs" role="tablist" aria-label="Contesti del Geko">
              <button type="button" role="tab" class="geko-ctx-tab ${activeView === "archivio" ? "is-active" : ""}" data-geko-view="archivio">Archivio</button>
              <button type="button" role="tab" class="geko-ctx-tab ${activeView === "loader" ? "is-active" : ""}" data-geko-view="loader">Caricamento</button>
              <button type="button" role="tab" class="geko-ctx-tab ${activeView === "cantiere" ? "is-active" : ""}" data-geko-view="cantiere">Cantiere</button>
              <button type="button" role="tab" class="geko-ctx-tab ${activeView === "cookie" ? "is-active" : ""}" data-geko-view="cookie">Cookie</button>
            </div>
          </div>
          <div class="geko-nav-lib-wrap">
            <span class="geko-nav-kicker">Asset</span>
            <button type="button" class="geko-lib-tab-btn ${activeView === "library" ? "is-active" : ""}" data-geko-view="library">
              <span>Libreria SVG</span>
              <span class="geko-lib-count notranslate">${allVectorsCount}</span>
            </button>
          </div>
        </div>

        ${mainBodyHTML}
      </div>
    `;

    bindEvents(gCfg, listKey);
    refreshCustomSelects();
    mountLivePreview(gCfg);
  }

  function bindEvents(gCfg, listKey) {
    const Core = getCore();
    const Geko = getGeko();

    // Switch Contesti / Libreria SVG
    containerEl.querySelectorAll("[data-geko-view]").forEach(btn => {
      btn.addEventListener("click", () => {
        const next = btn.dataset.gekoView;
        if (!next || next === activeView) return;
        const prev = activeView;
        if (next === "library" && global.AdminHistory) {
          const retCtx = prev === "library" ? "archivio" : prev;
          global.AdminHistory.pushSubView("geko-library", () => {
            activeView = retCtx;
            previewIdx = 0;
            render();
          });
        } else if (prev === "library" && global.AdminHistory) {
          global.AdminHistory.popSubView("geko-library");
        }
        activeView = next;
        previewIdx = 0;
        render();
      });
    });

    // ---- CONTESTO ARCHIVIO ----
    const enChk = containerEl.querySelector("#geko-enabled-chk");
    if (enChk) enChk.addEventListener("change", () => { gCfg.enabled = enChk.checked; notify(); mountLivePreview(gCfg); });

    const thChk = containerEl.querySelector("#geko-thoughts-chk");
    if (thChk) thChk.addEventListener("change", () => { gCfg.thoughtsEnabled = thChk.checked; notify(); mountLivePreview(gCfg); });

    const moodSel = containerEl.querySelector("#geko-default-mood");
    if (moodSel) moodSel.addEventListener("change", () => { gCfg.defaultMood = moodSel.value || "auto"; notify(); mountLivePreview(gCfg); });

    // ---- CONTESTO CARICAMENTO ----
    containerEl.querySelectorAll("[data-loader-pv-mode]").forEach(btn => {
      btn.addEventListener("click", () => {
        const next = btn.dataset.loaderPvMode === "globe" ? "globe" : "site";
        if (next === loaderSubMode) return;
        loaderSubMode = next;
        render();
      });
    });
    const loaderReplay = containerEl.querySelector("#geko-loader-replay-btn");
    if (loaderReplay) loaderReplay.addEventListener("click", () => mountLivePreview(gCfg));

    // ---- CONTESTO CANTIERE ----
    const cantReplay = containerEl.querySelector("#geko-cantiere-replay-btn");
    if (cantReplay) cantReplay.addEventListener("click", () => mountLivePreview(gCfg));

    // ---- CONTESTO COOKIE ----
    const cookieLangSel = containerEl.querySelector("#geko-cookie-test-lang");
    if (cookieLangSel) {
      cookieLangSel.addEventListener("change", () => {
        cookieTestLang = cookieLangSel.value || "en";
        render();
      });
    }
    const cookieOpenBtn = containerEl.querySelector("#geko-cookie-open-modal-btn");
    if (cookieOpenBtn) {
      cookieOpenBtn.addEventListener("click", () => {
        if (global.SiteTranslator && global.SiteTranslator.previewConsentModal) {
          global.SiteTranslator.previewConsentModal(cookieTestLang);
        } else {
          Core.showToast("Modulo traduttore non disponibile", "error");
        }
      });
    }
    const cookiePickBtn = containerEl.querySelector("#geko-cookie-pick-svg-btn");
    if (cookiePickBtn) {
      cookiePickBtn.addEventListener("click", () => {
        openSvgPicker({ singleMode: true, title: "Scegli SVG per il modale Cookie" });
      });
    }
    const cookieAnimSel = containerEl.querySelector("#geko-cookie-anim");
    if (cookieAnimSel) {
      cookieAnimSel.addEventListener("change", () => {
        gCfg.cookie.anim = cookieAnimSel.value || "native";
        notify();
        render();
      });
    }

    // ---- BLOCCHI COMUNI CONTESTI: SVG ATTIVI + FRASI ----
    const openPickerBtn = containerEl.querySelector("#geko-open-svg-picker");
    if (openPickerBtn) {
      openPickerBtn.addEventListener("click", () => {
        const ctxNames = {
          archivio: "SVG attivi in Archivio",
          loader: loaderSubMode === "globe" ? "SVG attivi in Caricamento Mappamondo" : "SVG attivi in Caricamento Sito",
          cantiere: "SVG attivi in Cantiere"
        };
        openSvgPicker({ singleMode: false, listKey, title: ctxNames[activeView] || "Scegli SVG attivi" });
      });
    }

    containerEl.querySelectorAll("[data-rm-ctx-vec]").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.rmCtxVec;
        const cur = splitContextItems(gCfg[listKey]);
        gCfg[listKey] = mergeContextItems(cur.vecs.filter(x => x.id !== id), cur.phrases);
        notify();
        render();
      });
    });

    const resetCtxBtn = containerEl.querySelector("#geko-reset-ctx-btn");
    if (resetCtxBtn) {
      resetCtxBtn.addEventListener("click", () => {
        gCfg[listKey] = getDefaultListForActiveContext();
        notify();
        render();
        Core.showToast("Predefiniti del contesto ripristinati", "success");
      });
    }

    containerEl.querySelectorAll("[data-phrase-idx]").forEach(inp => {
      inp.addEventListener("input", () => {
        const idx = Number(inp.dataset.phraseIdx);
        const cur = splitContextItems(gCfg[listKey]);
        if (idx >= 0 && idx < cur.phrases.length) {
          cur.phrases[idx] = inp.value;
          gCfg[listKey] = mergeContextItems(cur.vecs, cur.phrases);
          notify();
        }
      });
    });

    containerEl.querySelectorAll("[data-phrase-up]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.phraseUp);
        const cur = splitContextItems(gCfg[listKey]);
        if (i <= 0 || i >= cur.phrases.length) return;
        [cur.phrases[i - 1], cur.phrases[i]] = [cur.phrases[i], cur.phrases[i - 1]];
        gCfg[listKey] = mergeContextItems(cur.vecs, cur.phrases);
        notify();
        render();
      });
    });

    containerEl.querySelectorAll("[data-phrase-dn]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.phraseDn);
        const cur = splitContextItems(gCfg[listKey]);
        if (i < 0 || i >= cur.phrases.length - 1) return;
        [cur.phrases[i], cur.phrases[i + 1]] = [cur.phrases[i + 1], cur.phrases[i]];
        gCfg[listKey] = mergeContextItems(cur.vecs, cur.phrases);
        notify();
        render();
      });
    });

    containerEl.querySelectorAll("[data-phrase-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.phraseDel);
        const cur = splitContextItems(gCfg[listKey]);
        cur.phrases.splice(i, 1);
        gCfg[listKey] = mergeContextItems(cur.vecs, cur.phrases);
        notify();
        render();
      });
    });

    const addPhraseBtn = containerEl.querySelector("#geko-add-phrase-btn");
    const addPhraseInp = containerEl.querySelector("#geko-add-phrase-input");
    const doAddPhrase = () => {
      const txt = String((addPhraseInp && addPhraseInp.value) || "").trim();
      if (!txt) {
        Core.showToast("Scrivi prima una frase", "error");
        return;
      }
      const cur = splitContextItems(gCfg[listKey]);
      cur.phrases.push(txt);
      gCfg[listKey] = mergeContextItems(cur.vecs, cur.phrases);
      notify();
      render();
    };
    if (addPhraseBtn) addPhraseBtn.addEventListener("click", doAddPhrase);
    if (addPhraseInp) {
      addPhraseInp.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); doAddPhrase(); }
      });
    }

    // ---- VISTA LIBRERIA SVG ----
    containerEl.querySelectorAll("[data-lib-filter]").forEach(btn => {
      btn.addEventListener("click", () => {
        libFilter = btn.dataset.libFilter || "all";
        render();
      });
    });

    const restoreLibBtn = containerEl.querySelector("#geko-lib-restore-btn");
    if (restoreLibBtn) {
      restoreLibBtn.addEventListener("click", () => {
        Object.keys(gCfg.vectorOverrides || {}).forEach(k => {
          if (gCfg.vectorOverrides[k]) delete gCfg.vectorOverrides[k].deleted;
        });
        notify();
        render();
        Core.showToast("SVG predefiniti ripristinati", "success");
      });
    }

    containerEl.querySelectorAll("[data-lib-preview]").forEach(btn => {
      btn.addEventListener("click", () => {
        libPreviewVecId = btn.dataset.libPreview || "";
        const allVecs = Geko ? Geko.getAllVectors(gCfg, true) : [];
        const v = allVecs.find(x => x.id === libPreviewVecId);
        const nameEl = containerEl.querySelector("#geko-lib-pv-name");
        if (nameEl && v) nameEl.textContent = v.label;
        containerEl.querySelectorAll(".geko-lib-row").forEach(r => r.classList.remove("is-selected"));
        const row = btn.closest(".geko-lib-row");
        if (row) row.classList.add("is-selected");
        mountLivePreview(gCfg);
      });
    });

    containerEl.querySelectorAll("[data-lib-rename]").forEach(inp => {
      inp.addEventListener("input", () => {
        const id = inp.dataset.libRename;
        const val = inp.value.trim();
        const cv = (gCfg.customVectors || []).find(x => x.id === id);
        if (cv) {
          cv.label = val || cv.label;
        } else {
          if (!gCfg.vectorOverrides) gCfg.vectorOverrides = {};
          gCfg.vectorOverrides[id] = Object.assign({}, gCfg.vectorOverrides[id], { label: val });
        }
        if (libPreviewVecId === id) {
          const nameEl = containerEl.querySelector("#geko-lib-pv-name");
          if (nameEl) nameEl.textContent = val || id;
        }
        notify();
      });
    });

    containerEl.querySelectorAll("[data-lib-anim]").forEach(sel => {
      sel.addEventListener("change", () => {
        const id = sel.dataset.libAnim;
        const anim = sel.value || "native";
        const cv = (gCfg.customVectors || []).find(x => x.id === id);
        if (cv) {
          cv.anim = anim;
        } else {
          if (!gCfg.vectorOverrides) gCfg.vectorOverrides = {};
          gCfg.vectorOverrides[id] = Object.assign({}, gCfg.vectorOverrides[id], { anim });
        }
        libPreviewVecId = id;
        notify();
        render();
      });
    });

    const moveLibVec = (id, delta) => {
      const allVecs = Geko ? Geko.getAllVectors(gCfg, true) : [];
      const order = allVecs.map(v => v.id);
      const idx = order.indexOf(id);
      const target = idx + delta;
      if (idx < 0 || target < 0 || target >= order.length) return;
      [order[idx], order[target]] = [order[target], order[idx]];
      gCfg.vectorOrder = order;
      notify();
      render();
    };

    containerEl.querySelectorAll("[data-lib-up]").forEach(btn => {
      btn.addEventListener("click", () => moveLibVec(btn.dataset.libUp, -1));
    });
    containerEl.querySelectorAll("[data-lib-dn]").forEach(btn => {
      btn.addEventListener("click", () => moveLibVec(btn.dataset.libDn, 1));
    });

    containerEl.querySelectorAll("[data-lib-toggle]").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.libToggle;
        if (!gCfg.vectorOverrides) gCfg.vectorOverrides = {};
        const cur = gCfg.vectorOverrides[id] || {};
        cur.disabled = !cur.disabled;
        gCfg.vectorOverrides[id] = cur;
        notify();
        render();
      });
    });

    containerEl.querySelectorAll("[data-lib-del]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.libDel;
        const usedIn = findContextsUsingVector(gCfg, id);
        const allVecs = Geko ? Geko.getAllVectors(gCfg, true) : [];
        const target = allVecs.find(x => x.id === id);
        const name = (target && target.label) || id;
        const warn = usedIn.length
          ? `L'SVG "${name}" è attualmente attivo in: ${usedIn.join(", ")}.\n\nVuoi eliminarlo comunque e rimuoverlo da questi contesti?`
          : `Eliminare l'SVG "${name}" dalla libreria?`;
        const ok = await Core.confirmDialog(warn, { title: "Elimina SVG", confirmLabel: "Elimina", danger: true });
        if (!ok) return;

        const isCustom = (gCfg.customVectors || []).some(x => x.id === id);
        if (isCustom) {
          gCfg.customVectors = gCfg.customVectors.filter(x => x.id !== id);
        } else {
          if (!gCfg.vectorOverrides) gCfg.vectorOverrides = {};
          gCfg.vectorOverrides[id] = Object.assign({}, gCfg.vectorOverrides[id], { deleted: true });
        }
        gCfg.vectorOrder = (gCfg.vectorOrder || []).filter(x => x !== id);
        removeVectorFromAllContexts(gCfg, id);
        notify();
        render();
        Core.showToast(`SVG "${name}" eliminato`, "success");
      });
    });

    // Studio nuovo SVG custom
    const cvecCode = containerEl.querySelector("#geko-cvec-code");
    const cvecAnim = containerEl.querySelector("#geko-cvec-anim");
    const cvecName = containerEl.querySelector("#geko-cvec-name");
    const cvecFile = containerEl.querySelector("#geko-cvec-file");
    const cvecPreview = containerEl.querySelector("#geko-cvec-live-preview");
    const cvecSave = containerEl.querySelector("#geko-cvec-save-btn");

    const updateCustomPreview = () => {
      if (!cvecPreview || !Geko || !cvecCode) return;
      const clean = Geko.sanitizeCustomSvg(cvecCode.value);
      if (!clean) {
        cvecPreview.innerHTML = `<span style="font-size:0.68rem;color:#999;">SVG</span>`;
        return;
      }
      const anim = (cvecAnim && cvecAnim.value) || "float";
      cvecPreview.innerHTML = `<span class="geko-vec-wrap geko-anim-${anim}">${clean}</span>`;
      // Aggiorna anche la nuvoletta live del Geko in cima alla libreria!
      const liveBubble = containerEl.querySelector("#geko-lib-live-bubble");
      if (liveBubble) {
        liveBubble.innerHTML = `
          <div class="geko-thought-cloud is-vector"><span class="geko-vec-wrap geko-anim-${anim}">${clean}</span></div>
          <div class="geko-thought-dots" aria-hidden="true">
            <span class="geko-thought-dot d1"></span>
            <span class="geko-thought-dot d2"></span>
          </div>
        `;
      }
    };

    if (cvecCode) cvecCode.addEventListener("input", updateCustomPreview);
    if (cvecAnim) cvecAnim.addEventListener("change", updateCustomPreview);
    if (cvecFile) {
      cvecFile.addEventListener("change", async () => {
        const file = cvecFile.files && cvecFile.files[0];
        if (!file) return;
        try {
          const text = await file.text();
          if (cvecCode) cvecCode.value = text.trim();
          if (cvecName && !cvecName.value.trim()) {
            cvecName.value = file.name.replace(/\.svg$/i, "").replace(/[-_]+/g, " ").trim();
          }
          updateCustomPreview();
        } catch (_) {
          Core.showToast("Impossibile leggere il file SVG", "error");
        }
        cvecFile.value = "";
      });
    }

    if (cvecSave) {
      cvecSave.addEventListener("click", () => {
        if (!Geko) return;
        const clean = Geko.sanitizeCustomSvg(cvecCode ? cvecCode.value : "");
        if (!clean) {
          Core.showToast("Inserisci un codice <svg> valido prima di salvare", "error");
          return;
        }
        const label = ((cvecName && cvecName.value) || "").trim() || `SVG Custom ${(gCfg.customVectors || []).length + 1}`;
        const anim = (cvecAnim && cvecAnim.value) || "float";
        const id = `cvec-${Date.now().toString(36)}`;
        if (!Array.isArray(gCfg.customVectors)) gCfg.customVectors = [];
        gCfg.customVectors.push({ id, label, svg: clean, anim, custom: true });
        if (Array.isArray(gCfg.vectorOrder) && gCfg.vectorOrder.length) {
          gCfg.vectorOrder.unshift(id);
        }
        libPreviewVecId = id;
        notify();
        render();
        Core.showToast(`SVG "${label}" salvato in libreria`, "success");
      });
    }
  }

  function init(containerId, onChange) {
    containerEl = typeof containerId === "string" ? document.getElementById(containerId) : containerId;
    if (typeof onChange === "function") onChangeCb = onChange;
    render();
  }

  global.AdminGeko = {
    init,
    render,
    stopLivePreviews,
    closeSvgPicker
  };
})(window);
