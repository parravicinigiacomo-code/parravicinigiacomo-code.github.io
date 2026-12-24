/* ==========================================================================
   GIP-ARC - GESTORE GEKO NPC, FUMETTI & LIBRERIA SVG ANIMATI (js/admin/admin-geko.js)
   Zero emoji: gestisce frasi adattive multilingua, catalogo di 14 SVG animati
   predefiniti e caricamento/incolla di nuovi SVG personalizzati con scelta
   dell'animazione (Galleggia, Pulsa, Ruota, Oscilla, Rimbalza, Vibra).
   ========================================================================== */

(function (global) {
  "use strict";

  let containerEl = null;
  let onChangeCb = () => {};
  let previewIdx = 0;

  function getCore() { return global.AdminCore; }
  function getGeko() { return global.GiparcGeko; }

  function ensureGekoState() {
    const Core = getCore();
    const Geko = getGeko();
    const cfg = Core.state.siteConfig;
    const normalized = Geko
      ? Geko.getConfig(cfg)
      : { enabled: true, thoughtsEnabled: true, defaultMood: "auto", customVectors: [], thoughts: [] };

    const prevGeko = (cfg && cfg.geko && typeof cfg.geko === "object") ? cfg.geko : {};
    const defSiteLoader = (global.GiparcLoader && global.GiparcLoader.DEFAULT_SITE_PHRASES) || [
      "Ah, sto pensando...", "Sistemo le ultime foto...", "Un attimo che carico tutto...", "Quasi pronto..."
    ];
    const defGlobeLoader = (global.GiparcLoader && global.GiparcLoader.DEFAULT_GLOBE_PHRASES) || [
      "Sto girando il mondo...", "Posiziono i pin...", "Preparo il mappamondo..."
    ];
    const defCantiere = (global.GiparcCantiere && global.GiparcCantiere.DEFAULT_CANTIERE_PHRASES) || [
      "Stiamo lavorando per questa cosa", "Qui c'è ancora cantiere aperto...", "Sto sistemando i pezzi, torna presto"
    ];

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
      thoughts: (normalized.thoughts || []).map(t => ({
        type: t.type === "vector" ? "vector" : "text",
        value: t.value,
        ...(t.type === "vector" ? { anim: t.anim || "native" } : {})
      })),
      loaderPhrases: Array.isArray(prevGeko.loaderPhrases) && prevGeko.loaderPhrases.length
        ? prevGeko.loaderPhrases.slice()
        : defSiteLoader.slice(),
      globeLoaderPhrases: Array.isArray(prevGeko.globeLoaderPhrases) && prevGeko.globeLoaderPhrases.length
        ? prevGeko.globeLoaderPhrases.slice()
        : defGlobeLoader.slice(),
      cantierePhrases: Array.isArray(prevGeko.cantierePhrases) && prevGeko.cantierePhrases.length
        ? prevGeko.cantierePhrases.slice()
        : defCantiere.slice()
    };
    return cfg.geko;
  }

  function notify() {
    try { onChangeCb(); } catch (_) {}
  }

  function renderMiniPreview() {
    const stage = containerEl && containerEl.querySelector("#geko-admin-preview-box");
    if (!stage) return;
    const Geko = getGeko();
    const gCfg = ensureGekoState();
    const list = gCfg.thoughts || [];
    const activeThought = list.length ? list[previewIdx % list.length] : null;
    const moodDefs = (Geko && Geko.MOOD_DEFS) || {};
    const mDef = moodDefs[gCfg.defaultMood] || { label: "Auto", desc: "Emozioni dinamiche" };

    stage.innerHTML = `
      <div style="display:flex;align-items:center;gap:14px;justify-content:space-between;flex-wrap:wrap;">
        <div style="display:flex;align-items:center;gap:14px;min-width:0;">
          <div style="width:56px;height:68px;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:#fff;border:1px solid #e0e0dc;border-radius:12px;padding:5px;opacity:${gCfg.enabled ? "1" : "0.35"};">
            ${Geko ? Geko.buildGekoSVG() : ""}
          </div>
          <div style="display:flex;flex-direction:column;gap:5px;min-width:0;">
            <div style="font-size:0.74rem;font-family:'IBM Plex Mono',monospace;color:var(--muted);">
              ${gCfg.enabled ? `Attivo sotto la "C" · Umore: ${mDef.label}` : "Disattivato sul sito pubblico"}
            </div>
            ${gCfg.thoughtsEnabled && activeThought && Geko
              ? `<div style="display:inline-flex;align-items:center;gap:8px;max-width:100%;">${Geko.renderThoughtContentHTML(activeThought, null, gCfg)}</div>`
              : `<div style="font-size:0.76rem;color:var(--muted);">Fumetti e SVG volanti disattivati (solo animazione corpo)</div>`}
          </div>
        </div>
        ${list.length > 1 ? `<button type="button" class="adm-btn is-sm" id="geko-next-preview">Prossimo →</button>` : ""}
      </div>
    `;

    const nextBtn = stage.querySelector("#geko-next-preview");
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        previewIdx = (previewIdx + 1) % list.length;
        renderMiniPreview();
      });
    }
  }

  function render() {
    if (!containerEl) return;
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
      auto:      { label: "Auto", desc: "Emozioni dinamiche" },
      quieto:    { label: "Quieto", desc: "Calmo, non sposta nulla" },
      curioso:   { label: "Curioso", desc: "Segue il cursore e annusa" },
      giocoso:   { label: "Giocoso", desc: "Scatti agili e insegue" },
      scatenato: { label: "Scatenato", desc: "Scompiglia titoli e card" }
    };

    const moodOptionsHTML = Object.keys(moodDefs).map(k => {
      const m = moodDefs[k];
      return `<option value="${esc(k)}" ${gCfg.defaultMood === k ? "selected" : ""}>${esc(m.label)} - ${esc(m.desc)}</option>`;
    }).join("");

    const rowsHTML = gCfg.thoughts.length
      ? gCfg.thoughts.map((t, idx) => {
          const isVec = t.type === "vector";
          const valInput = isVec
            ? `<div style="display:grid;grid-template-columns:1fr 130px;gap:5px;min-width:0;">
                <select class="adm-select" data-geko-val="${idx}" data-select-title="Scegli SVG animato">
                  ${allVectors.map(v => `<option value="${esc(v.id)}" ${t.value === v.id ? "selected" : ""}>${esc(v.label)}${v.custom ? " ★" : ""}</option>`).join("")}
                </select>
                <select class="adm-select" data-geko-anim="${idx}" data-select-title="Animazione SVG">
                  ${animModes.map(a => `<option value="${esc(a.id)}" ${(t.anim || "native") === a.id ? "selected" : ""}>${esc(a.label)}</option>`).join("")}
                </select>
               </div>`
            : `<input type="text" class="adm-input" data-geko-val="${idx}" autocomplete="off" data-lpignore="true" value="${esc(t.value)}" placeholder="Scrivi una frase del Geko...">`;

          return `
            <div style="display:grid;grid-template-columns:108px 1fr auto auto auto;gap:6px;align-items:center;padding:7px 8px;border:1px solid #e4e4e0;border-radius:10px;background:#fff;">
              <select class="adm-select" data-geko-type="${idx}" data-select-title="Tipo pensiero">
                <option value="text" ${!isVec ? "selected" : ""}>Frase</option>
                <option value="vector" ${isVec ? "selected" : ""}>SVG animato</option>
              </select>
              ${valInput}
              <button type="button" class="adm-btn is-sm" data-geko-up="${idx}" ${idx === 0 ? "disabled" : ""} title="Sposta su">↑</button>
              <button type="button" class="adm-btn is-sm" data-geko-dn="${idx}" ${idx === gCfg.thoughts.length - 1 ? "disabled" : ""} title="Sposta giù">↓</button>
              <button type="button" class="adm-btn is-sm is-danger" data-geko-del="${idx}" title="Rimuovi">✕</button>
            </div>
          `;
        }).join("")
      : `<div style="font-size:0.78rem;color:var(--muted);padding:6px 0;">Nessuna voce presente. Aggiungi una frase o un SVG animato qui sotto.</div>`;

    const svgGalleryHTML = allVectors.map(v => `
      <div style="position:relative;border:1px solid #e0e0dc;border-radius:11px;padding:8px 6px;background:#ffffff;display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center;">
        ${v.custom ? `<button type="button" data-del-cvec="${esc(v.id)}" title="Elimina SVG personalizzato" style="position:absolute;top:4px;right:5px;border:none;background:transparent;color:#c7413d;font-weight:700;cursor:pointer;font-size:0.75rem;line-height:1;">✕</button>` : ""}
        <div style="width:36px;height:36px;display:flex;align-items:center;justify-content:center;">
          ${Geko ? Geko.renderVectorHTML(v.id, v.custom ? v.anim : "native", gCfg) : ""}
        </div>
        <span style="font-size:0.68rem;font-weight:600;line-height:1.15;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(v.label)}</span>
        <button type="button" class="adm-btn is-sm" data-quick-add-vec="${esc(v.id)}" style="height:24px;min-height:24px;padding:0 7px;font-size:0.66rem;">+ Usa</button>
      </div>
    `).join("");

    containerEl.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:14px;">
        <div style="display:flex;flex-direction:column;gap:8px;">
          <label class="switch-label" style="padding:10px 12px;background:#fafaf8;border:1px solid #e2e2dc;border-radius:10px;">
            <input type="checkbox" id="geko-enabled-chk" ${gCfg.enabled ? "checked" : ""}>
            <span>Attiva Geko NPC in Archivio (esce silenzioso da sotto la "C" · doppio clic/tap per svegliarlo)</span>
          </label>
          <label class="switch-label" style="padding:10px 12px;background:#fafaf8;border:1px solid #e2e2dc;border-radius:10px;">
            <input type="checkbox" id="geko-thoughts-chk" ${gCfg.thoughtsEnabled ? "checked" : ""}>
            <span>Mostra fumetti multilingua e fiume di SVG animati (solo quando il Geko è sveglio)</span>
          </label>
          <div class="field" style="padding:10px 12px;background:#fafaf8;border:1px solid #e2e2dc;border-radius:10px;">
            <label for="geko-default-mood">Umore iniziale al risveglio</label>
            <select class="adm-select" id="geko-default-mood">
              ${moodOptionsHTML}
            </select>
          </div>
        </div>

        <div id="geko-admin-preview-box" style="padding:12px;border:1px dashed #d5d5cf;border-radius:12px;background:#fbfbf9;"></div>

        <!-- LIBRERIA 14+ SVG ANIMATI + CARICAMENTO SVG PERSONALIZZATI -->
        <div style="border:1px solid #e2e2dc;border-radius:12px;padding:12px;background:#fafaf8;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <strong style="font-size:0.82rem;">Libreria SVG Animati (${allVectors.length})</strong>
            <span class="adm-card-sub">Clicca "+ Usa" per aggiungerli al flusso del Geko</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:7px;">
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

        <!-- LISTA FRASI & SVG ATTIVI -->
        <div style="display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span style="font-size:0.8rem;font-weight:700;">Frasi fumetto &amp; SVG nel flusso (${gCfg.thoughts.length})</span>
            <button type="button" class="adm-btn is-sm" id="geko-reset-btn">Ripristina predefiniti</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;max-height:310px;overflow-y:auto;padding-right:2px;">
            ${rowsHTML}
          </div>
        </div>

        <div style="display:grid;grid-template-columns:116px 1fr auto;gap:6px;align-items:center;padding-top:6px;border-top:1px solid #ecece8;">
          <select class="adm-select" id="geko-add-type" data-select-title="Tipo da aggiungere">
            <option value="text">Frase</option>
            <option value="vector">SVG animato</option>
          </select>
          <div id="geko-add-val-slot">
            <input type="text" class="adm-input" id="geko-add-val" autocomplete="off" data-lpignore="true" placeholder="Nuova frase per il fumetto (tradotta automaticamente)...">
          </div>
          <button type="button" class="adm-btn is-sm is-primary" id="geko-add-btn">+ Aggiungi</button>
        </div>

        <!-- ANTEPRIMA CARICAMENTO UNIFICATO, FRASI CANTIERE & TEST GEKO BISCOTTO -->
        <div style="border:1px solid #e2e2dc;border-radius:12px;padding:13px;background:#fafaf8;display:flex;flex-direction:column;gap:12px;margin-top:4px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <div>
              <strong style="font-size:0.84rem;">Schermata di Caricamento &amp; Cantiere (Anteprima Live)</strong>
              <div class="adm-card-sub">Testa il Geko in caricamento (Sito e Mappamondo 3D), il modale traduttore e personalizza le frasi</div>
            </div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <div class="seg-group" id="geko-loader-mode-switch">
                <button type="button" class="seg-btn is-active" data-loader-pv-mode="site">Sito / Post</button>
                <button type="button" class="seg-btn" data-loader-pv-mode="globe">Mappamondo 3D</button>
              </div>
              <button type="button" class="adm-btn is-sm" id="geko-loader-replay-btn">Riavvia</button>
              <button type="button" class="adm-btn is-sm" id="geko-cookie-test-btn">Test Geko Biscotto</button>
            </div>
          </div>

          <div id="geko-loader-live-preview"></div>

          <div class="field-grid-3" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;">
            <div class="field">
              <label for="geko-loader-phrases">Frasi caricamento Sito (1 per riga)</label>
              <textarea class="adm-textarea" id="geko-loader-phrases" rows="4" style="font-size:0.78rem;min-height:86px;">${esc((gCfg.loaderPhrases || []).join("\n"))}</textarea>
            </div>
            <div class="field">
              <label for="geko-globe-phrases">Frasi caricamento Mappamondo (1 per riga)</label>
              <textarea class="adm-textarea" id="geko-globe-phrases" rows="4" style="font-size:0.78rem;min-height:86px;">${esc((gCfg.globeLoaderPhrases || []).join("\n"))}</textarea>
            </div>
            <div class="field">
              <label for="geko-cantiere-phrases">Frasi Geko nel Cantiere (1 per riga)</label>
              <textarea class="adm-textarea" id="geko-cantiere-phrases" rows="4" style="font-size:0.78rem;min-height:86px;">${esc((gCfg.cantierePhrases || []).join("\n"))}</textarea>
            </div>
          </div>
        </div>
      </div>
    `;

    renderMiniPreview();

    // Anteprima live della schermata di caricamento unificata
    let loaderPvMode = "site";
    let loaderPvCtrl = null;
    const loaderPvMount = containerEl.querySelector("#geko-loader-live-preview");
    const mountLoaderPv = () => {
      if (loaderPvCtrl && loaderPvCtrl.stop) loaderPvCtrl.stop();
      if (!loaderPvMount || !global.GiparcLoader) return;
      const phrases = loaderPvMode === "globe" ? gCfg.globeLoaderPhrases : gCfg.loaderPhrases;
      loaderPvCtrl = global.GiparcLoader.renderInlinePreview(loaderPvMount, {
        mode: loaderPvMode,
        phrases: phrases,
        label: loaderPvMode === "globe" ? "Mappamondo 3D" : "Preparazione galleria..."
      });
    };
    mountLoaderPv();

    containerEl.querySelectorAll("[data-loader-pv-mode]").forEach(btn => {
      btn.addEventListener("click", () => {
        loaderPvMode = btn.dataset.loaderPvMode === "globe" ? "globe" : "site";
        containerEl.querySelectorAll("[data-loader-pv-mode]").forEach(b => b.classList.toggle("is-active", b === btn));
        mountLoaderPv();
      });
    });

    const replayBtn = containerEl.querySelector("#geko-loader-replay-btn");
    if (replayBtn) replayBtn.addEventListener("click", mountLoaderPv);

    const cookieTestBtn = containerEl.querySelector("#geko-cookie-test-btn");
    if (cookieTestBtn) {
      cookieTestBtn.addEventListener("click", () => {
        if (global.SiteTranslator && global.SiteTranslator.openConsentPreview) {
          global.SiteTranslator.openConsentPreview("en");
        }
      });
    }

    const bindPhraseTextarea = (id, key, refreshLoader) => {
      const ta = containerEl.querySelector(`#${id}`);
      if (!ta) return;
      ta.addEventListener("input", () => {
        gCfg[key] = ta.value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
        if (refreshLoader) mountLoaderPv();
        notify();
      });
    };
    bindPhraseTextarea("geko-loader-phrases", "loaderPhrases", true);
    bindPhraseTextarea("geko-globe-phrases", "globeLoaderPhrases", true);
    bindPhraseTextarea("geko-cantiere-phrases", "cantierePhrases", false);

    containerEl.querySelector("#geko-enabled-chk").addEventListener("change", (e) => {
      gCfg.enabled = e.target.checked;
      renderMiniPreview();
      notify();
    });

    containerEl.querySelector("#geko-thoughts-chk").addEventListener("change", (e) => {
      gCfg.thoughtsEnabled = e.target.checked;
      renderMiniPreview();
      notify();
    });

    containerEl.querySelector("#geko-default-mood").addEventListener("change", (e) => {
      gCfg.defaultMood = e.target.value || "auto";
      renderMiniPreview();
      notify();
    });

    // Quick-add dalla galleria SVG
    containerEl.querySelectorAll("[data-quick-add-vec]").forEach(btn => {
      btn.addEventListener("click", () => {
        const vecId = btn.dataset.quickAddVec;
        const found = allVectors.find(v => v.id === vecId);
        gCfg.thoughts.push({
          type: "vector",
          value: vecId,
          anim: found && found.custom ? (found.anim || "float") : "native"
        });
        previewIdx = gCfg.thoughts.length - 1;
        render();
        notify();
        Core.showToast(`SVG "${found ? found.label : vecId}" aggiunto al flusso del Geko`, "ok");
      });
    });

    // Elimina SVG custom
    containerEl.querySelectorAll("[data-del-cvec]").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.delCvec;
        const found = gCfg.customVectors.find(v => v.id === id);
        if (!found || !confirm(`Eliminare l'SVG personalizzato "${found.label}"?`)) return;
        gCfg.customVectors = gCfg.customVectors.filter(v => v.id !== id);
        gCfg.thoughts = gCfg.thoughts.filter(t => !(t.type === "vector" && t.value === id));
        previewIdx = 0;
        render();
        notify();
      });
    });

    // Live preview & salvataggio nuovo SVG personalizzato
    const cvecNameInp = containerEl.querySelector("#geko-cvec-name");
    const cvecAnimSel = containerEl.querySelector("#geko-cvec-anim");
    const cvecFileInp = containerEl.querySelector("#geko-cvec-file");
    const cvecCodeTxt = containerEl.querySelector("#geko-cvec-code");
    const cvecLiveBox = containerEl.querySelector("#geko-cvec-live-preview");
    const cvecSaveBtn = containerEl.querySelector("#geko-cvec-save-btn");

    const updateCustomSvgPreview = () => {
      if (!Geko || !cvecLiveBox) return;
      const clean = Geko.sanitizeCustomSvg(cvecCodeTxt.value);
      if (!clean) {
        cvecLiveBox.innerHTML = `<span style="font-size:0.68rem;color:#999;">SVG</span>`;
        return;
      }
      const anim = cvecAnimSel.value || "float";
      cvecLiveBox.innerHTML = `<span class="geko-vec-wrap geko-anim-${esc(anim)}">${clean}</span>`;
    };

    if (cvecCodeTxt) cvecCodeTxt.addEventListener("input", updateCustomSvgPreview);
    if (cvecAnimSel) cvecAnimSel.addEventListener("change", updateCustomSvgPreview);
    if (cvecFileInp) {
      cvecFileInp.addEventListener("change", async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const txt = await file.text();
        cvecCodeTxt.value = txt;
        if (!cvecNameInp.value.trim()) {
          cvecNameInp.value = Core.cleanFileTitle(file.name);
        }
        updateCustomSvgPreview();
        e.target.value = "";
      });
    }

    if (cvecSaveBtn) {
      cvecSaveBtn.addEventListener("click", () => {
        if (!Geko) return;
        const cleanSvg = Geko.sanitizeCustomSvg(cvecCodeTxt.value);
        if (!cleanSvg) {
          Core.showToast("Inserisci o carica un file SVG valido (<svg>...</svg>)", "error");
          return;
        }
        const label = (cvecNameInp.value || "").trim() || `Mio SVG ${(gCfg.customVectors.length || 0) + 1}`;
        const anim = cvecAnimSel.value || "float";
        const newId = `cvec-${Date.now().toString(36).slice(-5)}`;
        gCfg.customVectors.push({
          id: newId,
          label,
          svg: cleanSvg,
          anim,
          custom: true
        });
        gCfg.thoughts.push({
          type: "vector",
          value: newId,
          anim
        });
        previewIdx = gCfg.thoughts.length - 1;
        render();
        notify();
        Core.showToast(`SVG "${label}" salvato e aggiunto al Geko!`, "ok");
      });
    }

    // Lista pensieri
    containerEl.querySelectorAll("[data-geko-type]").forEach(sel => {
      sel.addEventListener("change", () => {
        const i = Number(sel.dataset.gekoType);
        const nextType = sel.value === "vector" ? "vector" : "text";
        gCfg.thoughts[i].type = nextType;
        if (nextType === "vector") {
          gCfg.thoughts[i].value = (allVectors[0] && allVectors[0].id) || "sun";
          gCfg.thoughts[i].anim = "native";
        } else {
          delete gCfg.thoughts[i].anim;
          if (allVectors.some(v => v.id === gCfg.thoughts[i].value)) {
            gCfg.thoughts[i].value = "Nuova frase del Geko...";
          }
        }
        render();
        notify();
      });
    });

    containerEl.querySelectorAll("[data-geko-val]").forEach(el => {
      const evt = el.tagName === "SELECT" ? "change" : "input";
      el.addEventListener(evt, () => {
        const i = Number(el.dataset.gekoVal);
        gCfg.thoughts[i].value = el.value;
        previewIdx = i;
        renderMiniPreview();
        notify();
      });
    });

    containerEl.querySelectorAll("[data-geko-anim]").forEach(sel => {
      sel.addEventListener("change", () => {
        const i = Number(sel.dataset.gekoAnim);
        gCfg.thoughts[i].anim = sel.value || "native";
        previewIdx = i;
        renderMiniPreview();
        notify();
      });
    });

    containerEl.querySelectorAll("[data-geko-up]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.gekoUp);
        if (i <= 0) return;
        [gCfg.thoughts[i - 1], gCfg.thoughts[i]] = [gCfg.thoughts[i], gCfg.thoughts[i - 1]];
        render();
        notify();
      });
    });

    containerEl.querySelectorAll("[data-geko-dn]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.gekoDn);
        if (i >= gCfg.thoughts.length - 1) return;
        [gCfg.thoughts[i], gCfg.thoughts[i + 1]] = [gCfg.thoughts[i + 1], gCfg.thoughts[i]];
        render();
        notify();
      });
    });

    containerEl.querySelectorAll("[data-geko-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        gCfg.thoughts.splice(Number(btn.dataset.gekoDel), 1);
        render();
        notify();
      });
    });

    const addTypeSel = containerEl.querySelector("#geko-add-type");
    const addValSlot = containerEl.querySelector("#geko-add-val-slot");
    const syncAddInput = () => {
      if (addTypeSel.value === "vector") {
        addValSlot.innerHTML = `
          <div style="display:grid;grid-template-columns:1fr 136px;gap:6px;">
            <select class="adm-select" id="geko-add-val" data-select-title="Scegli SVG animato">
              ${allVectors.map(v => `<option value="${esc(v.id)}">${esc(v.label)}${v.custom ? " ★" : ""}</option>`).join("")}
            </select>
            <select class="adm-select" id="geko-add-anim" data-select-title="Animazione SVG">
              ${animModes.map(a => `<option value="${esc(a.id)}">${esc(a.label)}</option>`).join("")}
            </select>
          </div>
        `;
      } else {
        addValSlot.innerHTML = `<input type="text" class="adm-input" id="geko-add-val" autocomplete="off" data-lpignore="true" placeholder="Nuova frase per il fumetto (tradotta automaticamente)...">`;
      }
      if (global.GiparcSelect) global.GiparcSelect.scan(addValSlot);
    };
    addTypeSel.addEventListener("change", syncAddInput);

    containerEl.querySelector("#geko-add-btn").addEventListener("click", () => {
      const type = addTypeSel.value === "vector" ? "vector" : "text";
      const valEl = containerEl.querySelector("#geko-add-val");
      const animEl = containerEl.querySelector("#geko-add-anim");
      const val = String((valEl && valEl.value) || "").trim();
      if (!val) return;
      if (type === "vector") {
        gCfg.thoughts.push({ type: "vector", value: val, anim: (animEl && animEl.value) || "native" });
      } else {
        gCfg.thoughts.push({ type: "text", value: val });
      }
      previewIdx = gCfg.thoughts.length - 1;
      render();
      notify();
    });

    containerEl.querySelector("#geko-reset-btn").addEventListener("click", () => {
      if (!confirm("Ripristinare le frasi e gli SVG animati predefiniti del Geko?")) return;
      gCfg.thoughts = ((Geko && Geko.DEFAULT_THOUGHTS) || []).map(t => ({ ...t }));
      previewIdx = 0;
      render();
      notify();
    });

    if (global.GiparcSelect) global.GiparcSelect.scan(containerEl);
  }

  function init(mountId, onChange) {
    containerEl = typeof mountId === "string" ? document.getElementById(mountId) : mountId;
    onChangeCb = typeof onChange === "function" ? onChange : () => {};
    if (!containerEl) return;
    render();
  }

  global.AdminGeko = {
    init,
    render
  };
})(window);
