/* ==========================================================================
   GIP-ARC - GESTORE LIBRERIE FONT & ANIMAZIONI (js/admin/admin-libraries.js)
   Stile gestione Tag: caricamento R2, rinomina, riordino tendine, disattiva/elimina,
   anteprima live isolata e specifiche formato copiabili.
   ========================================================================== */

(function (global) {
  "use strict";

  let mountEl = null;
  let onChangeCb = () => {};
  let editingAnimId = null;
  let livePreviewCleanup = null;

  function Core() { return global.AdminCore; }
  function Assets() { return global.GiparcCustomAssets; }
  function esc(s) { return Core().esc(s); }

  function ensureLibrariesState() {
    const cfg = Core().state.siteConfig;
    const A = Assets();
    if (!Array.isArray(cfg.fontLibrary) || !cfg.fontLibrary.length) {
      cfg.fontLibrary = A ? A.getFontLibrary(cfg) : [];
    }
    if (!Array.isArray(cfg.animLibrary) || !cfg.animLibrary.length) {
      cfg.animLibrary = A ? A.getAnimLibrary(cfg) : [];
    }
    return cfg;
  }

  function countFontUsage(fontId) {
    const list = Core().state.archivio || [];
    return list.filter(it => it && it.stileTitolo === fontId).length;
  }

  function countAnimUsage(animId) {
    const list = Core().state.archivio || [];
    return list.filter(it => it && it.animazione === animId).length;
  }

  function notifyChange() {
    const cfg = ensureLibrariesState();
    if (Assets()) Assets().applyAll(cfg, document);
    try { onChangeCb(); } catch (_) {}
  }

  function moveItem(arr, idx, dir) {
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return false;
    const tmp = arr[idx];
    arr[idx] = arr[target];
    arr[target] = tmp;
    return true;
  }

  function stopAnimPreview() {
    if (typeof livePreviewCleanup === "function") {
      try { livePreviewCleanup(); } catch (_) {}
    }
    livePreviewCleanup = null;
  }

  function render() {
    if (!mountEl) return;
    stopAnimPreview();

    const cfg = ensureLibrariesState();
    const A = Assets();
    if (A) A.applyAll(cfg, document);

    const fonts = cfg.fontLibrary;
    const anims = cfg.animLibrary;
    const scopes = (A && A.ANIM_SCOPES) || [
      { id: "title", label: "Titoli / Testi" },
      { id: "band", label: "Sfondo fascia / Hero" },
      { id: "enter", label: "Ingresso elementi" },
      { id: "canvas", label: "Elemento decorativo / Canvas" }
    ];

    const scopeLabel = (id) => (scopes.find(s => s.id === id) || scopes[0]).label;

    const editingAnim = editingAnimId ? anims.find(a => a.id === editingAnimId) : null;

    const fontsRowsHTML = fonts.map((f, idx) => {
      const used = countFontUsage(f.id);
      const famStyle = `font-family:'${esc(f.family)}',${esc(f.fallback || "sans-serif")};font-weight:${esc(f.weight || "700")};font-style:${esc(f.style || "normal")};text-transform:${esc(f.transform || "none")};`;
      const isOff = f.enabled === false;
      return `
        <div class="lib-row ${isOff ? "is-disabled" : ""}" style="display:flex;align-items:center;gap:8px;padding:9px 10px;border:1px solid #e4e4de;border-radius:10px;background:${isOff ? "#f5f5f2" : "#ffffff"};opacity:${isOff ? "0.62" : "1"};">
          <div style="display:flex;flex-direction:column;gap:2px;flex-shrink:0;">
            <button type="button" class="adm-btn is-sm" data-font-move="${idx}:-1" ${idx === 0 ? "disabled" : ""} style="padding:1px 6px;font-size:0.7rem;" title="Sposta su">↑</button>
            <button type="button" class="adm-btn is-sm" data-font-move="${idx}:1" ${idx === fonts.length - 1 ? "disabled" : ""} style="padding:1px 6px;font-size:0.7rem;" title="Sposta giù">↓</button>
          </div>
          <div style="flex:1;min-width:0;">
            <div style="font-size:1.08rem;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;${famStyle}">GIP-ARC · ${esc(f.label)}</div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:3px;font-family:'IBM Plex Mono',monospace;font-size:0.68rem;color:#6b6b65;">
              <span>${f.builtIn ? "Built-in" : "R2 Self-Hosted"}</span>
              <span>·</span>
              <span>${esc(f.family)} (${esc(f.weight)})</span>
              ${used > 0 ? `<span>· <strong>${used} ${used === 1 ? "post" : "post"}</strong></span>` : ""}
              ${isOff ? `<span>· Nascosto</span>` : ""}
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;flex-wrap:wrap;">
            <button type="button" class="adm-btn is-sm" data-font-rename="${idx}" title="Rinomina etichetta">Rinomina</button>
            <button type="button" class="adm-btn is-sm" data-font-toggle="${idx}">${isOff ? "Attiva" : "Nascondi"}</button>
            <button type="button" class="adm-btn is-sm is-danger" data-font-del="${idx}" title="Elimina font">×</button>
          </div>
        </div>
      `;
    }).join("");

    const animsRowsHTML = anims.map((a, idx) => {
      const used = countAnimUsage(a.id);
      const isOff = a.enabled === false;
      const isNone = a.id === "none";
      return `
        <div class="lib-row ${isOff ? "is-disabled" : ""}" style="display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid #e4e4de;border-radius:10px;background:${isOff ? "#f5f5f2" : "#ffffff"};opacity:${isOff ? "0.62" : "1"};">
          <div style="display:flex;flex-direction:column;gap:2px;flex-shrink:0;">
            <button type="button" class="adm-btn is-sm" data-anim-move="${idx}:-1" ${idx === 0 ? "disabled" : ""} style="padding:1px 6px;font-size:0.7rem;" title="Sposta su">↑</button>
            <button type="button" class="adm-btn is-sm" data-anim-move="${idx}:1" ${idx === anims.length - 1 ? "disabled" : ""} style="padding:1px 6px;font-size:0.7rem;" title="Sposta giù">↓</button>
          </div>
          <div style="flex:1;min-width:0;">
            <div style="font-size:0.86rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(a.label)}</div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:2px;font-family:'IBM Plex Mono',monospace;font-size:0.68rem;color:#6b6b65;">
              <span>${a.builtIn ? "Built-in" : "Custom CSS/JS"}</span>
              <span>·</span>
              <span>${esc(scopeLabel(a.scope))}</span>
              <span>· ${esc(a.id)}</span>
              ${used > 0 ? `<span>· <strong>${used} post</strong></span>` : ""}
              ${isOff ? `<span>· Nascosta</span>` : ""}
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;flex-wrap:wrap;">
            ${!a.builtIn ? `<button type="button" class="adm-btn is-sm" data-anim-edit="${idx}">Modifica</button>` : ""}
            <button type="button" class="adm-btn is-sm" data-anim-rename="${idx}">Rinomina</button>
            ${!isNone ? `<button type="button" class="adm-btn is-sm" data-anim-toggle="${idx}">${isOff ? "Attiva" : "Nascondi"}</button>` : ""}
            ${!isNone ? `<button type="button" class="adm-btn is-sm is-danger" data-anim-del="${idx}" title="Elimina animazione">×</button>` : ""}
          </div>
        </div>
      `;
    }).join("");

    mountEl.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:18px;">
        <!-- ================= 1. LIBRERIA FONT ================= -->
        <div class="adm-card">
          <div class="adm-card-head">
            <div>
              <div class="adm-card-title">Libreria Font (${fonts.length})</div>
              <div class="adm-card-sub">L'ordine qui sotto decide esattamente l'ordine nelle tendine dell'Admin. I font caricati vanno su Cloudflare R2 (100% self-hosted / GDPR).</div>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:6px;max-height:360px;overflow-y:auto;padding-right:2px;">
            ${fontsRowsHTML}
          </div>

          <details class="adm-subfold" open>
            <summary class="adm-subfold-summary">
              <span>+ Carica nuovo Font (Self-Hosted su Cloudflare R2)</span>
              <span class="adm-subfold-chev" aria-hidden="true"></span>
            </summary>
            <div style="display:flex;flex-direction:column;gap:10px;margin-top:11px;">
              <div class="field-grid-2">
                <div class="field">
                  <label for="lib-font-name">Nome del Font</label>
                  <input type="text" class="adm-input" id="lib-font-name" autocomplete="off" data-lpignore="true" placeholder="Es. Neue Haas Grotesk Bold">
                </div>
                <div class="field">
                  <label for="lib-font-file-trigger">File Font (.woff2 consigliato, anche .woff / .ttf / .otf)</label>
                  <input type="file" class="is-hidden" id="lib-font-file" accept=".woff2,.woff,.ttf,.otf,font/woff2,font/woff,font/ttf,font/otf">
                  <button type="button" class="adm-file-trigger" id="lib-font-file-trigger">
                    <span class="adm-file-trigger-cta">Scegli file</span>
                    <span class="adm-file-trigger-name" id="lib-font-file-name">Nessun file selezionato</span>
                  </button>
                </div>
              </div>

              <div class="field-grid-3" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;">
                <div class="field">
                  <label for="lib-font-weight">Peso</label>
                  <select class="adm-select" id="lib-font-weight">
                    <option value="300">300 (Light)</option>
                    <option value="400">400 (Regular)</option>
                    <option value="600">600 (SemiBold)</option>
                    <option value="700" selected>700 (Bold)</option>
                    <option value="800">800 (ExtraBold)</option>
                    <option value="900">900 (Black)</option>
                  </select>
                </div>
                <div class="field">
                  <label for="lib-font-style">Stile</label>
                  <select class="adm-select" id="lib-font-style">
                    <option value="normal" selected>Dritto (Normal)</option>
                    <option value="italic">Corsivo (Italic)</option>
                  </select>
                </div>
                <div class="field">
                  <label for="lib-font-fallback">Fallback</label>
                  <select class="adm-select" id="lib-font-fallback">
                    <option value="sans-serif" selected>sans-serif</option>
                    <option value="serif">serif</option>
                    <option value="monospace">monospace</option>
                    <option value="display">display</option>
                  </select>
                </div>
              </div>

              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                <label class="switch-label" style="font-size:0.78rem;">
                  <input type="checkbox" id="lib-font-upper">
                  <span>Maiuscolo automatico (UPPERCASE)</span>
                </label>
                <button type="button" class="adm-btn is-primary is-sm" id="lib-font-upload-btn">Carica su R2 e Aggiungi</button>
              </div>
            </div>
          </details>
        </div>

        <!-- ================= 2. LIBRERIA ANIMAZIONI ================= -->
        <div class="adm-card">
          <div class="adm-card-head">
            <div>
              <div class="adm-card-title">Libreria Animazioni (${anims.length})</div>
              <div class="adm-card-sub">Riordina, rinomina, nascondi o crea animazioni CSS + JS isolate con anteprima live.</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="adm-btn is-sm" id="lib-anim-copy-spec-btn">Copia specifiche formato</button>
              <button type="button" class="adm-btn is-sm" id="lib-anim-load-tpl-btn">Carica esempio</button>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:6px;max-height:320px;overflow-y:auto;padding-right:2px;">
            ${animsRowsHTML}
          </div>

          <div style="border:1px solid #dcdcd6;border-radius:12px;background:#fafaf8;padding:12px;display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <strong style="font-size:0.84rem;">${editingAnim ? `Modifica animazione: ${esc(editingAnim.label)}` : "+ Crea / Importa nuova animazione custom"}</strong>
              ${editingAnim ? `<button type="button" class="adm-btn is-sm" id="lib-anim-cancel-edit">Nuova</button>` : ""}
            </div>

            <div class="field-grid-2">
              <div class="field">
                <label for="lib-anim-name">Nome animazione</label>
                <input type="text" class="adm-input" id="lib-anim-name" autocomplete="off" data-lpignore="true" value="${esc(editingAnim ? editingAnim.label : "")}" placeholder="Es. Tilt Elastico Titolo">
              </div>
              <div class="field">
                <label for="lib-anim-scope">Dove si applica</label>
                <select class="adm-select" id="lib-anim-scope">
                  ${scopes.map(s => `<option value="${esc(s.id)}" ${(editingAnim && editingAnim.scope === s.id) ? "selected" : ""}>${esc(s.label)}</option>`).join("")}
                </select>
              </div>
            </div>

            <div class="field">
              <label for="lib-anim-css">Codice CSS (@keyframes e classi, opzionale)</label>
              <textarea class="adm-textarea is-mono" id="lib-anim-css" rows="4" style="font-size:0.75rem;min-height:84px;" placeholder="@keyframes ...">${esc(editingAnim ? editingAnim.css : "")}</textarea>
            </div>

            <div class="field">
              <label for="lib-anim-js">Modulo JS isolato (riceve container, ctx; puo restituire destroy(), opzionale)</label>
              <textarea class="adm-textarea is-mono" id="lib-anim-js" rows="4" style="font-size:0.75rem;min-height:84px;" placeholder="const el = container.querySelector('[data-anim-sample]'); ...">${esc(editingAnim ? editingAnim.js : "")}</textarea>
            </div>

            <!-- BOX ANTEPRIMA LIVE ISOLATA -->
            <div style="display:flex;flex-direction:column;gap:6px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <span style="font-size:0.75rem;font-weight:700;color:#444440;">Anteprima live isolata (protetta con try/catch)</span>
                <button type="button" class="adm-btn is-sm" id="lib-anim-test-btn">Testa anteprima</button>
              </div>
              <div id="lib-anim-preview-stage" style="min-height:92px;border:1px dashed #cfcfc8;border-radius:12px;background:#ffffff;display:flex;align-items:center;justify-content:center;padding:18px;position:relative;overflow:hidden;">
                <div class="band-title" data-anim-sample style="font-family:'Inter',sans-serif;font-weight:900;font-size:1.55rem;letter-spacing:-0.02em;">GIP-ARC TEST</div>
              </div>
              <div id="lib-anim-preview-err" style="font-family:'IBM Plex Mono',monospace;font-size:0.72rem;color:#b42318;display:none;"></div>
            </div>

            <div style="display:flex;justify-content:flex-end;gap:8px;">
              <button type="button" class="adm-btn is-primary is-sm" id="lib-anim-save-btn">${editingAnim ? "Aggiorna animazione" : "Salva nella libreria"}</button>
            </div>
          </div>
        </div>
      </div>
    `;

    bindEvents();
  }

  function bindEvents() {
    const cfg = ensureLibrariesState();
    const A = Assets();

    // --- FONT ACTIONS ---
    mountEl.querySelectorAll("[data-font-move]").forEach(btn => {
      btn.addEventListener("click", () => {
        const [iStr, dStr] = btn.dataset.fontMove.split(":");
        if (moveItem(cfg.fontLibrary, Number(iStr), Number(dStr))) {
          notifyChange();
          render();
        }
      });
    });

    mountEl.querySelectorAll("[data-font-rename]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const idx = Number(btn.dataset.fontRename);
        const f = cfg.fontLibrary[idx];
        if (!f) return;
        const next = await Core().promptDialog("Nuovo nome visualizzato per il font:", f.label, { title: "Rinomina font" });
        if (next && next.trim()) {
          f.label = next.trim();
          notifyChange();
          render();
        }
      });
    });

    mountEl.querySelectorAll("[data-font-toggle]").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.fontToggle);
        const f = cfg.fontLibrary[idx];
        if (!f) return;
        f.enabled = f.enabled === false;
        notifyChange();
        render();
      });
    });

    mountEl.querySelectorAll("[data-font-del]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const idx = Number(btn.dataset.fontDel);
        const f = cfg.fontLibrary[idx];
        if (!f) return;
        const used = countFontUsage(f.id);
        const warn = used > 0
          ? `ATTENZIONE: il font "${f.label}" è attualmente usato in ${used} post!\nSe lo elimini, quei post useranno il font di fallback.\n\nConfermi l'eliminazione?`
          : `Eliminare il font "${f.label}" dalla libreria?`;
        const ok = await Core().confirmDialog(warn, { title: "Elimina font", confirmLabel: "Elimina", danger: true });
        if (!ok) return;

        if (!f.builtIn && f.r2Key && Core().r2DeleteKeys) {
          try {
            await Core().r2DeleteKeys([f.r2Key], { type: "delete", label: `Font eliminato: ${f.label}` });
          } catch (err) {
            console.warn("Eliminazione file font R2 fallita:", err);
          }
        }
        cfg.fontLibrary.splice(idx, 1);
        notifyChange();
        render();
        Core().showToast(`Font "${f.label}" eliminato. Ricorda di salvare Sito & Aspetto.`, "ok");
      });
    });

    const fileTrigger = mountEl.querySelector("#lib-font-file-trigger");
    const fileInputEl = mountEl.querySelector("#lib-font-file");
    const fileNameEl = mountEl.querySelector("#lib-font-file-name");
    const updateFontFileUI = (f) => {
      if (!fileTrigger || !fileNameEl) return;
      if (f) {
        fileTrigger.classList.add("has-file");
        const sz = Core() && Core().formatBytes ? ` (${Core().formatBytes(f.size)})` : "";
        fileNameEl.textContent = `${f.name}${sz}`;
      } else {
        fileTrigger.classList.remove("has-file");
        fileNameEl.textContent = "Nessun file selezionato";
      }
    };
    if (fileTrigger && fileInputEl) {
      fileTrigger.addEventListener("click", () => fileInputEl.click());
      fileInputEl.addEventListener("change", () => {
        updateFontFileUI(fileInputEl.files && fileInputEl.files[0]);
      });
      fileTrigger.addEventListener("dragover", (e) => {
        e.preventDefault();
        fileTrigger.classList.add("is-dragover");
      });
      fileTrigger.addEventListener("dragleave", () => fileTrigger.classList.remove("is-dragover"));
      fileTrigger.addEventListener("drop", (e) => {
        e.preventDefault();
        fileTrigger.classList.remove("is-dragover");
        const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (!f) return;
        try {
          const dt = new DataTransfer();
          dt.items.add(f);
          fileInputEl.files = dt.files;
        } catch (_) {}
        updateFontFileUI(f);
      });
    }

    const uploadBtn = mountEl.querySelector("#lib-font-upload-btn");
    if (uploadBtn) {
      uploadBtn.addEventListener("click", async () => {
        const nameInput = mountEl.querySelector("#lib-font-name");
        const fileInput = mountEl.querySelector("#lib-font-file");
        const weightSel = mountEl.querySelector("#lib-font-weight");
        const styleSel = mountEl.querySelector("#lib-font-style");
        const fbSel = mountEl.querySelector("#lib-font-fallback");
        const upperChk = mountEl.querySelector("#lib-font-upper");

        const file = fileInput && fileInput.files && fileInput.files[0];
        if (!file) {
          Core().showToast("Seleziona prima un file font (.woff2, .woff, .ttf o .otf).", "err");
          return;
        }
        const ext = (file.name.split(".").pop() || "woff2").toLowerCase();
        if (!["woff2", "woff", "ttf", "otf"].includes(ext)) {
          Core().showToast("Formato non supportato. Usa .woff2, .woff, .ttf o .otf.", "err");
          return;
        }
        const label = (nameInput.value || "").trim() || file.name.replace(/\.[^.]+$/, "");
        const baseId = A ? A.sanitizeFontId(label) : `font-${Date.now().toString(36)}`;
        let id = baseId;
        let k = 2;
        while (cfg.fontLibrary.some(f => f.id === id)) {
          id = `${baseId}-${k++}`;
        }

        const mimeMap = { woff2: "font/woff2", woff: "font/woff", ttf: "font/ttf", otf: "font/otf" };
        const r2Key = `media/fonts/${id}-${Date.now().toString(36)}.${ext}`;

        uploadBtn.disabled = true;
        uploadBtn.textContent = "Caricamento su R2...";
        try {
          const uploadedUrl = await Core().r2UploadBlob(r2Key, file, mimeMap[ext] || "application/octet-stream");
          cfg.fontLibrary.unshift({
            id,
            label,
            family: label.replace(/["']/g, ""),
            weight: weightSel ? weightSel.value : "700",
            style: styleSel ? styleSel.value : "normal",
            transform: upperChk && upperChk.checked ? "uppercase" : "none",
            fallback: fbSel ? fbSel.value : "sans-serif",
            url: uploadedUrl,
            r2Key,
            builtIn: false,
            enabled: true
          });
          notifyChange();
          render();
          Core().showToast(`Font "${label}" caricato su R2! Clicca "Salva Sito" per renderlo live.`, "ok");
        } catch (err) {
          Core().showToast(`Errore upload font: ${err.message || err}`, "err");
        } finally {
          uploadBtn.disabled = false;
          uploadBtn.textContent = "Carica su R2 e Aggiungi";
        }
      });
    }

    // --- ANIMATIONS ACTIONS ---
    mountEl.querySelectorAll("[data-anim-move]").forEach(btn => {
      btn.addEventListener("click", () => {
        const [iStr, dStr] = btn.dataset.animMove.split(":");
        if (moveItem(cfg.animLibrary, Number(iStr), Number(dStr))) {
          notifyChange();
          render();
        }
      });
    });

    mountEl.querySelectorAll("[data-anim-edit]").forEach(btn => {
      btn.addEventListener("click", () => {
        const a = cfg.animLibrary[Number(btn.dataset.animEdit)];
        if (!a) return;
        editingAnimId = a.id;
        render();
      });
    });

    mountEl.querySelectorAll("[data-anim-rename]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const idx = Number(btn.dataset.animRename);
        const a = cfg.animLibrary[idx];
        if (!a) return;
        const next = await Core().promptDialog("Nuovo nome per l'animazione:", a.label, { title: "Rinomina animazione" });
        if (next && next.trim()) {
          a.label = next.trim();
          notifyChange();
          render();
        }
      });
    });

    mountEl.querySelectorAll("[data-anim-toggle]").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.animToggle);
        const a = cfg.animLibrary[idx];
        if (!a) return;
        a.enabled = a.enabled === false;
        notifyChange();
        render();
      });
    });

    mountEl.querySelectorAll("[data-anim-del]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const idx = Number(btn.dataset.animDel);
        const a = cfg.animLibrary[idx];
        if (!a) return;
        const used = countAnimUsage(a.id);
        const warn = used > 0
          ? `ATTENZIONE: l'animazione "${a.label}" è usata in ${used} post.\nConfermi l'eliminazione?`
          : `Eliminare l'animazione "${a.label}" dalla libreria?`;
        const ok = await Core().confirmDialog(warn, { title: "Elimina animazione", confirmLabel: "Elimina", danger: true });
        if (!ok) return;
        if (editingAnimId === a.id) editingAnimId = null;
        cfg.animLibrary.splice(idx, 1);
        notifyChange();
        render();
      });
    });

    const cancelEditBtn = mountEl.querySelector("#lib-anim-cancel-edit");
    if (cancelEditBtn) {
      cancelEditBtn.addEventListener("click", () => {
        editingAnimId = null;
        render();
      });
    }

    const copySpecBtn = mountEl.querySelector("#lib-anim-copy-spec-btn");
    if (copySpecBtn && A) {
      copySpecBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(A.ANIM_SPEC_TEMPLATE);
          Core().showToast("Specifiche formato CSS/JS copiate negli appunti!", "ok");
        } catch (_) {
          await Core().promptDialog("Copia manualmente le specifiche formato:", A.ANIM_SPEC_TEMPLATE, {
            title: "Specifiche formato animazioni",
            confirmLabel: "Chiudi",
            multiline: true,
            readOnly: true
          });
        }
      });
    }

    const loadTplBtn = mountEl.querySelector("#lib-anim-load-tpl-btn");
    if (loadTplBtn && A) {
      loadTplBtn.addEventListener("click", () => {
        const n = mountEl.querySelector("#lib-anim-name");
        const c = mountEl.querySelector("#lib-anim-css");
        const j = mountEl.querySelector("#lib-anim-js");
        if (n && !n.value.trim()) n.value = "Fluttuazione Leggera Custom";
        if (c) c.value = A.ANIM_EXAMPLE_CSS;
        if (j) j.value = A.ANIM_EXAMPLE_JS;
        runLivePreviewTest();
      });
    }

    const runLivePreviewTest = () => {
      stopAnimPreview();
      const stage = mountEl.querySelector("#lib-anim-preview-stage");
      const errBox = mountEl.querySelector("#lib-anim-preview-err");
      const cssVal = (mountEl.querySelector("#lib-anim-css")?.value || "").trim();
      const jsVal = (mountEl.querySelector("#lib-anim-js")?.value || "").trim();
      const scopeVal = mountEl.querySelector("#lib-anim-scope")?.value || "title";
      if (!stage) return;
      if (errBox) { errBox.style.display = "none"; errBox.textContent = ""; }

      stage.innerHTML = `<div class="band-title" data-anim-sample style="font-family:'Inter',sans-serif;font-weight:900;font-size:1.55rem;letter-spacing:-0.02em;">GIP-ARC TEST</div>`;

      let pvStyle = document.getElementById("giparc-admin-anim-pv-css");
      if (!pvStyle) {
        pvStyle = document.createElement("style");
        pvStyle.id = "giparc-admin-anim-pv-css";
        document.head.appendChild(pvStyle);
      }
      pvStyle.textContent = cssVal;

      if (jsVal) {
        try {
          const fn = new Function("container", "ctx", `"use strict";\n${jsVal}`);
          const res = fn(stage, { id: editingAnimId || "preview-anim", scope: scopeVal, isPreview: true });
          if (typeof res === "function") livePreviewCleanup = res;
          else if (res && typeof res.destroy === "function") livePreviewCleanup = () => res.destroy();
        } catch (err) {
          if (errBox) {
            errBox.textContent = `Errore JS isolato: ${err.message || err}`;
            errBox.style.display = "block";
          }
        }
      }
    };

    const testBtn = mountEl.querySelector("#lib-anim-test-btn");
    if (testBtn) testBtn.addEventListener("click", runLivePreviewTest);

    const saveAnimBtn = mountEl.querySelector("#lib-anim-save-btn");
    if (saveAnimBtn) {
      saveAnimBtn.addEventListener("click", () => {
        const label = (mountEl.querySelector("#lib-anim-name")?.value || "").trim();
        const scope = mountEl.querySelector("#lib-anim-scope")?.value || "title";
        const css = (mountEl.querySelector("#lib-anim-css")?.value || "").trim();
        const js = (mountEl.querySelector("#lib-anim-js")?.value || "").trim();

        if (!label) {
          Core().showToast("Inserisci un nome per l'animazione.", "err");
          return;
        }
        if (!css && !js) {
          Core().showToast("Inserisci almeno un blocco CSS o JS.", "err");
          return;
        }

        if (editingAnimId) {
          const existing = cfg.animLibrary.find(a => a.id === editingAnimId);
          if (existing) {
            existing.label = label;
            existing.scope = scope;
            existing.css = css;
            existing.js = js;
          }
          editingAnimId = null;
          Core().showToast(`Animazione "${label}" aggiornata.`, "ok");
        } else {
          const baseId = A ? A.sanitizeFontId(label) : `anim-${Date.now().toString(36)}`;
          let id = `custom-${baseId}`;
          let k = 2;
          while (cfg.animLibrary.some(a => a.id === id)) {
            id = `custom-${baseId}-${k++}`;
          }
          // Inserisci subito dopo "none" così e in cima alle scelte
          const insertIdx = cfg.animLibrary[0] && cfg.animLibrary[0].id === "none" ? 1 : 0;
          cfg.animLibrary.splice(insertIdx, 0, {
            id,
            label,
            scope,
            css,
            js,
            builtIn: false,
            enabled: true
          });
          Core().showToast(`Animazione "${label}" aggiunta alla libreria!`, "ok");
        }

        notifyChange();
        render();
      });
    }
  }

  function init(containerId, onChange) {
    mountEl = document.getElementById(containerId);
    onChangeCb = typeof onChange === "function" ? onChange : () => {};
    render();
  }

  global.AdminLibraries = {
    init,
    render
  };
})(window);
