/* ==========================================================================
   GIP-ARC — ADMIN UI: 5 TAB, CANTIERE, NOTIFICHE, TASSONOMIA, PORTFOLIO & CV
   File: js/admin/admin-ui.js
   ========================================================================== */

(function () {
  "use strict";

  const Core = window.AdminCore;
  const Preview = window.AdminPreview;
  const Editor = window.AdminEditor;
  const Taxonomy = window.AdminTaxonomy;
  const AdminGeko = window.AdminGeko;
  const AdminMedia = window.AdminMedia;
  const Notify = window.AdminNotify;
  const { state, $, esc, showToast } = Core;

  const MODE_TO_CAT = {
    progetto: "progetti",
    viaggio: "viaggi",
    making: "making",
    coding: "coding"
  };

  const CAT_TO_MODE = {
    progetti: "progetto",
    viaggi: "viaggio",
    making: "making",
    coding: "coding"
  };

  const FALLBACK_CANTIERE_SECTIONS = [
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

  /* ================= 1. POPOLAMENTO CONTROLLI & TASSONOMIA ================= */
  function populateCategorySelect(selectedKey) {
    const sel = $("p-categoria");
    if (!sel) return;
    const cats = Core.getCategoriesConfig();
    sel.innerHTML = cats.map(c => `<option value="${esc(c.key)}">${esc(c.label)}</option>`).join("");
    const validKey = Core.normalizeCatKey(selectedKey) || "progetti";
    sel.value = validKey;
  }

  function populateSubtypesSelect(catKey, desiredValue = "") {
    const sel = $("p-sottotipo");
    if (!sel) return;
    const subs = Core.getSubtypesForCat(catKey);
    const cleanDesired = String(desiredValue || "").trim();

    const options = [`<option value="">— Nessuno —</option>`];
    subs.forEach(st => {
      options.push(`<option value="${esc(st)}">${esc(st)}</option>`);
    });
    if (cleanDesired && !subs.includes(cleanDesired)) {
      options.push(`<option value="${esc(cleanDesired)}">${esc(cleanDesired)}</option>`);
    }

    sel.innerHTML = options.join("");
    if (cleanDesired) {
      sel.value = cleanDesired;
    } else if (subs.length) {
      sel.value = subs[0];
    } else {
      sel.value = "";
    }
  }

  function syncEditorTaxonomyFromConfig() {
    const curCat = Core.normalizeCatKey($("p-categoria")?.value) || "progetti";
    const curSub = ($("p-sottotipo")?.value || "").trim();
    populateCategorySelect(curCat);
    populateSubtypesSelect(curCat, curSub);
    renderPostsList();
    Preview.renderPostPreview(true);
    Preview.renderSitePreview();
  }

  function buildSelectsAndSwatches() {
    if (window.GIPARC_BRAND) {
      window.GIPARC_BRAND.mount("admin-brand-logo");
    }

    populateCategorySelect("progetti");
    populateSubtypesSelect("progetti");

    const fontOptions = Core.FONT_STYLES.map(f => `<option value="${f.id}">${f.label}</option>`).join("");
    $("p-font").innerHTML = fontOptions;
    $("s-feat-font").innerHTML = `<option value="">Default (Inter Heavy)</option>${fontOptions}`;

    $("p-stato").innerHTML = Core.STATO_OPTIONS.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join("");

    const groups = window.KineticCatalog
      ? window.KineticCatalog.GROUPS
      : [{ group: "Base", items: [{ id: "none", label: "Nessuna" }] }];
    $("p-anim").innerHTML = groups.map(g => `
      <optgroup label="${esc(g.group)}">
        ${g.items.map(it => `<option value="${it.id}">${esc(it.label)}</option>`).join("")}
      </optgroup>
    `).join("");

    const modes = window.KineticCatalog
      ? window.KineticCatalog.MODES
      : [{ id: "auto", label: "Automatico" }];
    $("p-anim-mode").innerHTML = modes.map(m => `<option value="${m.id}">${esc(m.label)}</option>`).join("");

    $("p-color-grid").innerHTML = Core.KANAL_COLORS.map(c => `
      <button type="button" class="swatch-btn" data-color="${c.id}" title="${c.label}" style="background:${c.hex};"></button>
    `).join("");
    $("p-color-grid").querySelectorAll(".swatch-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        state.color = btn.dataset.color;
        syncColorSwatches("p-color-grid", "p-color-label", state.color);
        Preview.renderPostPreview(true);
      });
    });

    $("s-feat-color-grid").innerHTML = Core.KANAL_COLORS.map(c => `
      <button type="button" class="swatch-btn" data-color="${c.id}" title="${c.label}" style="background:${c.hex};"></button>
    `).join("");
    $("s-feat-color-grid").querySelectorAll(".swatch-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        state.siteFeatColor = btn.dataset.color;
        syncColorSwatches("s-feat-color-grid", "s-feat-color-label", state.siteFeatColor);
        Preview.renderSitePreview();
      });
    });
  }

  function syncColorSwatches(gridId, labelId, activeId) {
    $(labelId).textContent = activeId;
    $(gridId).querySelectorAll(".swatch-btn").forEach(btn => {
      btn.classList.toggle("is-active", btn.dataset.color === activeId);
    });
  }

  function setLayoutChoice(layoutId, autoPreview = true) {
    state.layout = layoutId || "hero";
    $("p-layout").value = state.layout;
    $("layout-picker").querySelectorAll(".layout-opt").forEach(btn => {
      btn.classList.toggle("is-active", btn.dataset.layout === state.layout);
    });
    if (autoPreview) {
      Preview.setPostPreviewMode("band", false);
      Preview.renderPostPreview(true);
    }
  }

  function setSitePreviewMode(nextMode, rerender = true) {
    if (state.spvMode !== nextMode) {
      state.spvMode = nextMode;
      const sw = $("spv-mode-switch");
      if (sw) {
        sw.querySelectorAll("[data-spv-mode]").forEach(b => {
          b.classList.toggle("is-active", b.dataset.spvMode === nextMode);
        });
      }
    }
    if (rerender) Preview.renderSitePreview();
  }

  let postsOrderSnapshot = null;

  function setDirty(scope, isDirty) {
    const map = {
      editor: "editor-dirty-pill",
      site: "site-dirty-pill",
      cv: "cv-dirty-pill"
    };
    const pill = $(map[scope]);
    if (pill) pill.classList.toggle("is-hidden", !isDirty);
  }

  function switchSiteSubtab(subId) {
    const bar = $("site-subtabs");
    if (!bar) return;
    bar.querySelectorAll("[data-site-subtab]").forEach(btn => {
      btn.classList.toggle("is-active", btn.dataset.siteSubtab === subId);
    });
    document.querySelectorAll(".site-subpane").forEach(pane => {
      pane.classList.toggle("is-active", pane.id === `site-subpane-${subId}`);
    });
    if (subId === "cantiere") {
      setSitePreviewMode("cantiere", true);
    } else if (subId === "identity" || subId === "home" || subId === "geko") {
      setSitePreviewMode("home", true);
    }
  }

  function setMobilePane(viewId, pane) {
    const section = $(viewId);
    if (!section) return;
    const ws = section.querySelector(".workstation");
    if (ws) ws.setAttribute("data-mobile-pane", pane);
    const bar = section.querySelector(".mobile-ws-bar");
    if (bar) {
      bar.querySelectorAll("[data-ws-pane]").forEach(b => {
        b.classList.toggle("is-active", b.dataset.wsPane === pane);
      });
    }
    if (pane === "preview") {
      if (viewId === "view-editor") Preview.renderPostPreview(true);
      if (viewId === "view-site") Preview.renderSitePreview();
      if (viewId === "view-cv") Preview.renderCvPreview();
    }
  }

  function switchEditorSubtab(subId) {
    state.editorSubtab = subId;
    $("editor-subtabs").querySelectorAll(".subtab-btn").forEach(btn => {
      btn.classList.toggle("is-active", btn.dataset.subtab === subId);
    });
    document.querySelectorAll(".editor-subpane").forEach(pane => {
      pane.classList.toggle("is-active", pane.id === `subpane-${subId}`);
    });
    if (subId === "style") {
      Preview.setPostPreviewMode("band", true);
    }
  }

  function syncEditingContextUI(titleText) {
    const isEdit = Boolean(state.isEditingExisting);
    $("edit-context-banner").classList.toggle("is-hidden", !isEdit);
    $("mode-grid").classList.toggle("is-hidden", isEdit);
    if (isEdit) {
      $("ecb-title").textContent = titleText || $("p-titolo").value.trim() || $("p-id").value;
      $("editing-indicator").textContent = "Modifica in corso";
      $("btn-clear-post").textContent = "Annulla";
    } else {
      $("editing-indicator").textContent = "Nuovo post";
      $("btn-clear-post").textContent = "Pulisci";
    }
  }

  /* ================= 2. FOTO, QUALITÀ, EXIF GPS & DRAG-DROP ================= */
  async function compressImageFile(file) {
    const presetKey = $("p-img-quality").value || "standard";
    const { maxDim, q } = Core.QUALITY_PRESETS[presetKey] || Core.QUALITY_PRESETS.standard;
    const isPng = file.type === "image/png";

    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = dataUrl;
    });

    let { width, height } = img;
    if (width > maxDim || height > maxDim) {
      const ratio = Math.min(maxDim / width, maxDim / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, width, height);

    const outMime = isPng ? "image/png" : "image/jpeg";
    const outDataUrl = canvas.toDataURL(outMime, isPng ? undefined : q);
    const base64 = outDataUrl.split(",")[1];
    const ext = isPng ? "png" : "jpg";
    const baseName = Core.safeFileName(file.name.replace(/\.[^.]+$/, "")) || "foto";
    const uniq = Math.random().toString(36).slice(2, 6);

    return {
      previewUrl: outDataUrl,
      base64,
      filename: `${baseName}-${uniq}.${ext}`
    };
  }

  async function handleImageFiles(fileList) {
    const files = Array.from(fileList || []).filter(f =>
      f.type.startsWith("image/") || f.type.startsWith("video/") || (AdminMedia && AdminMedia.isVideo(f.name))
    );
    if (!files.length) return;
    showToast(`Preparazione di ${files.length} elementi per la Galleria...`);

    let added = 0;
    for (const file of files) {
      const isVid = file.type.startsWith("video/") || (AdminMedia && AdminMedia.isVideo(file.name));
      if (isVid) {
        if (AdminMedia && !AdminMedia.checkFileWeight(file, `Video galleria "${file.name}"`)) continue;
        const { dataUrl, base64 } = await AdminMedia.fileToBase64(file);
        const safe = Core.safeFileName(file.name);
        state.gallery.push({
          url: dataUrl,
          tipo: "video",
          caption: "",
          lat: null,
          lng: null,
          needsUpload: true,
          base64,
          filename: `${Math.random().toString(36).slice(2, 6)}-${safe}`
        });
        added++;
        continue;
      }

      let gps = null;
      try {
        if (window.exifr && window.exifr.gps) {
          const g = await window.exifr.gps(file);
          if (g && Number.isFinite(g.latitude) && Number.isFinite(g.longitude)) {
            gps = { lat: g.latitude, lng: g.longitude };
          }
        }
      } catch (_) {}

      const processed = await compressImageFile(file);
      state.gallery.push({
        url: processed.previewUrl,
        tipo: "image",
        caption: "",
        lat: gps ? gps.lat : null,
        lng: gps ? gps.lng : null,
        needsUpload: true,
        base64: processed.base64,
        filename: processed.filename
      });
      added++;

      if (gps && !$("p-lat").value.trim()) {
        $("p-lat").value = gps.lat.toFixed(5);
        $("p-lng").value = gps.lng.toFixed(5);
      }
    }

    renderGalleryUI();
    if (AdminMedia) AdminMedia.renderCoverUI();
    Preview.renderPostPreview(true);
    if (added) showToast(`${added} elementi pronti in Galleria`, "ok");
  }

  function updateMediaSubtabBadge() {
    if (AdminMedia) {
      AdminMedia.updateMediaCounts();
      return;
    }
    const total = state.gallery.length + state.downloads.length;
    const badge = $("subtab-media-count");
    if (badge) badge.textContent = String(total);
  }

  function renderGalleryUI() {
    $("gallery-count-pill").textContent = String(state.gallery.length);
    updateMediaSubtabBadge();
    const list = $("gallery-list");
    if (!state.gallery.length) {
      list.innerHTML = `<div style="grid-column:1/-1;font-size:0.78rem;color:var(--muted);text-align:center;padding:8px 0;">Nessuna foto o video in Galleria.</div>`;
      return;
    }

    const activeCoverUrl = state.cover && state.cover.url ? state.cover.url : "";

    list.innerHTML = state.gallery.map((g, idx) => {
      const isVid = AdminMedia ? AdminMedia.isVideo(g.url, g.tipo) : false;
      const isSameAsCover = Boolean(activeCoverUrl && g.url === activeCoverUrl);
      return `
        <div class="adm-photo-card ${isSameAsCover ? "is-cover" : ""}" draggable="true" data-gidx="${idx}">
          <div class="adm-photo-thumb">
            ${isVid
              ? `<video src="${esc(g.url)}" muted playsinline preload="metadata"></video><span class="photo-badge-cover">▶ VIDEO</span>`
              : `<img src="${esc(g.url)}" alt="">`}
            ${isSameAsCover ? `<span class="photo-badge-gps" style="left:6px;right:auto;bottom:6px;top:auto;">★ Cover</span>` : ""}
            ${Number.isFinite(g.lat) ? `<span class="photo-badge-gps">GPS</span>` : ""}
          </div>
          <div class="adm-photo-body">
            <input type="text" class="adm-input" autocomplete="off" style="padding:5px 8px;font-size:0.76rem;" data-cap-idx="${idx}" value="${esc(g.caption)}" placeholder="Didascalia...">
            <div class="adm-photo-actions">
              <button type="button" class="adm-btn is-sm" data-set-cover="${idx}" title="Copia come Copertina indipendente">${isSameAsCover ? "★ Cover" : "Usa Cover"}</button>
              <button type="button" class="adm-btn is-sm is-danger" data-del-img="${idx}">✕</button>
            </div>
          </div>
        </div>
      `;
    }).join("");

    list.querySelectorAll("[data-cap-idx]").forEach(inp => {
      inp.addEventListener("input", (e) => {
        state.gallery[Number(inp.dataset.capIdx)].caption = e.target.value;
        Preview.renderPostPreview();
      });
    });

    list.querySelectorAll("[data-set-cover]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.setCover);
        const g = state.gallery[i];
        if (!g) return;
        const isVid = AdminMedia ? AdminMedia.isVideo(g.url, g.tipo) : false;
        state.cover = {
          url: g.url,
          tipo: isVid ? "video" : "image",
          needsUpload: false,
          fromGalleryIndex: i
        };
        renderGalleryUI();
        if (AdminMedia) AdminMedia.renderCoverUI();
        Preview.renderPostPreview(true);
      });
    });

    list.querySelectorAll("[data-del-img]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.delImg);
        state.gallery.splice(i, 1);
        renderGalleryUI();
        if (AdminMedia) AdminMedia.renderCoverUI();
        Preview.renderPostPreview(true);
      });
    });

    list.querySelectorAll(".adm-photo-card").forEach(card => {
      card.addEventListener("dragstart", () => {
        state.dragIndex = Number(card.dataset.gidx);
        card.classList.add("is-dragging");
      });
      card.addEventListener("dragend", () => {
        card.classList.remove("is-dragging");
        state.dragIndex = -1;
      });
      card.addEventListener("dragover", (e) => e.preventDefault());
      card.addEventListener("drop", (e) => {
        e.preventDefault();
        const targetIdx = Number(card.dataset.gidx);
        if (state.dragIndex < 0 || state.dragIndex === targetIdx) return;
        const [moved] = state.gallery.splice(state.dragIndex, 1);
        state.gallery.splice(targetIdx, 0, moved);
        renderGalleryUI();
        Preview.renderPostPreview(true);
      });
    });
  }

  /* ================= 3. DOWNLOAD & MATERIALI (CON FORMATO) ================= */
  function renderDownloadsUI() {
    updateMediaSubtabBadge();
    const list = $("dl-list");
    if (!state.downloads.length) {
      list.innerHTML = `<div style="font-size:0.78rem;color:var(--muted);">Nessun file allegato.</div>`;
      return;
    }

    list.innerHTML = state.downloads.map((d, idx) => `
      <div class="dl-item-row">
        <div style="display:flex;flex-direction:column;gap:6px;min-width:0;">
          <input type="text" class="adm-input" autocomplete="off" style="padding:6px 8px;font-size:0.8rem;" data-dl-title="${idx}" value="${esc(d.titolo)}" placeholder="Titolo file">
          <div style="display:grid;grid-template-columns:1fr 78px 78px;gap:6px;">
            <input type="text" class="adm-input" autocomplete="off" style="padding:5px 8px;font-size:0.74rem;" data-dl-url="${idx}" value="${esc(d.url)}" ${d.needsUpload ? "readonly" : ""} placeholder="URL download">
            <input type="text" class="adm-input" autocomplete="off" style="padding:5px 8px;font-size:0.74rem;" data-dl-fmt="${idx}" value="${esc(d.formato || "")}" placeholder="PDF/DXF">
            <input type="text" class="adm-input" autocomplete="off" style="padding:5px 8px;font-size:0.74rem;" data-dl-peso="${idx}" value="${esc(d.peso)}" placeholder="Peso">
          </div>
        </div>
        <button type="button" class="adm-btn is-sm is-danger" data-dl-del="${idx}">✕</button>
      </div>
    `).join("");

    list.querySelectorAll("[data-dl-title]").forEach(inp => {
      inp.addEventListener("input", () => {
        state.downloads[Number(inp.dataset.dlTitle)].titolo = inp.value;
        Preview.setPostPreviewMode("detail", false);
        Preview.renderPostPreview();
      });
    });
    list.querySelectorAll("[data-dl-url]").forEach(inp => {
      inp.addEventListener("input", () => {
        state.downloads[Number(inp.dataset.dlUrl)].url = inp.value;
      });
    });
    list.querySelectorAll("[data-dl-fmt]").forEach(inp => {
      inp.addEventListener("input", () => {
        state.downloads[Number(inp.dataset.dlFmt)].formato = inp.value.toUpperCase();
        Preview.setPostPreviewMode("detail", false);
        Preview.renderPostPreview();
      });
    });
    list.querySelectorAll("[data-dl-peso]").forEach(inp => {
      inp.addEventListener("input", () => {
        state.downloads[Number(inp.dataset.dlPeso)].peso = inp.value;
        Preview.setPostPreviewMode("detail", false);
        Preview.renderPostPreview();
      });
    });
    list.querySelectorAll("[data-dl-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.downloads.splice(Number(btn.dataset.dlDel), 1);
        renderDownloadsUI();
        Preview.renderPostPreview(true);
      });
    });
  }

  async function handleDownloadFiles(fileList) {
    const files = Array.from(fileList || []);
    for (const file of files) {
      const base64 = await new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result).split(",")[1]);
        r.onerror = reject;
        r.readAsDataURL(file);
      });
      const safeName = Core.safeFileName(file.name);
      state.downloads.push({
        titolo: Core.cleanFileTitle(file.name),
        formato: Core.extractExt(file.name),
        url: `(verrà caricato su GitHub: ${safeName})`,
        peso: Core.formatBytes(file.size),
        data: $("p-data").value.trim() || Core.todayMMYYYY().mmYYYY,
        needsUpload: true,
        base64,
        filename: safeName
      });
    }
    renderDownloadsUI();
    Preview.setPostPreviewMode("detail", false);
    Preview.renderPostPreview(true);
  }

  /* ================= 4. MODALITÀ, FORM & PUBBLICAZIONE ================= */
  function setMode(mode, applyDefaultCat = false) {
    const safeMode = MODE_TO_CAT[mode] ? mode : "progetto";
    state.mode = safeMode;
    $("mode-grid").querySelectorAll(".mode-btn").forEach(b => {
      b.classList.toggle("is-active", b.dataset.mode === safeMode);
    });
    if (applyDefaultCat) {
      const catKey = MODE_TO_CAT[safeMode];
      $("p-categoria").value = catKey;
      populateSubtypesSelect(catKey);
      $("p-globe-enabled").checked = catKey === "viaggi";
    }
    Preview.updateConditionalPanels();
    Preview.renderPostPreview(true);
  }

  function resetPostForm(skipConfirm = false) {
    const msg = state.isEditingExisting
      ? "Vuoi uscire dalla modifica di questo post e iniziare un nuovo post?"
      : "Vuoi pulire tutti i campi del nuovo post?";
    if (!skipConfirm && !confirm(msg)) return;
    const { mmYYYY, year } = Core.todayMMYYYY();

    state.isEditingExisting = false;
    $("p-id").value = "";
    $("p-bozza").checked = false;
    if ($("p-in-portfolio")) $("p-in-portfolio").checked = false;
    $("p-titolo").value = "";
    $("p-no-translate").checked = false;
    $("p-sottotitolo").value = "";
    $("p-data").value = mmYYYY;
    $("p-anno").value = year;
    $("p-stato").value = "Completato";
    $("p-tema").value = "";

    [
      "p-luogo", "p-strumenti", "p-committente", "p-collaboratori",
      "p-attrezzatura", "p-durata", "p-materiali", "p-macchine",
      "p-stack", "p-piattaforma", "p-repo-url"
    ].forEach(id => {
      if ($(id)) $(id).value = "";
    });

    $("p-contrasto").value = "light";
    $("p-font").value = "italic-light";
    $("p-anim").value = "none";
    $("p-anim-mode").value = "auto";
    $("p-anim-detail").checked = false;
    $("p-altezza").value = "440";
    $("p-scala").value = "1";
    $("p-dim-cover").value = "220";
    $("p-ratio").value = "auto";
    $("p-gallery-fit").value = "cover";
    $("p-cover-caption").value = "";
    $("p-abstract").value = "";
    Editor.setHtml("");
    $("p-demo-url").value = "";
    $("p-codice").value = "";
    $("p-globe-enabled").checked = false;
    $("p-lat").value = "";
    $("p-lng").value = "";

    state.color = "grigio";
    state.cover = null;
    state.gallery = [];
    state.videos = [];
    state.tavole = [];
    state.books = [];
    state.downloads = [];

    setLayoutChoice("hero", false);
    syncColorSwatches("p-color-grid", "p-color-label", state.color);
    syncEditingContextUI();
    renderGalleryUI();
    renderDownloadsUI();
    if (AdminMedia) {
      AdminMedia.renderAll();
      AdminMedia.syncFoldPanels();
    }
    switchEditorSubtab("content");
    setMode("progetto", true);
    setDirty("editor", false);
  }

  function loadPostIntoEditor(item) {
    state.isEditingExisting = true;
    const tax = Core.resolveTaxonomy(item);
    const portfolioIds = Array.isArray(state.siteConfig.portfolioIds) ? state.siteConfig.portfolioIds : [];

    $("p-id").value = item.id || "";
    $("p-bozza").checked = Boolean(item.bozza);
    if ($("p-in-portfolio")) {
      $("p-in-portfolio").checked = Boolean(item.inPortfolio || portfolioIds.includes(item.id));
    }
    $("p-titolo").value = item.titolo || "";
    $("p-no-translate").checked = Boolean(item.nonTradurreTitolo);
    $("p-sottotitolo").value = item.sottotitolo || "";
    $("p-data").value = item.data || Core.todayMMYYYY().mmYYYY;
    $("p-anno").value = item.anno || Core.extractYearFromDate(item.data) || Core.todayMMYYYY().year;
    $("p-stato").value = Core.normalizeStato(item.stato);

    populateCategorySelect(tax.catKey);
    populateSubtypesSelect(tax.catKey, tax.sottotipo);
    $("p-tema").value = item.tema || "";

    $("p-luogo").value = item.luogo || "";
    $("p-strumenti").value = item.strumenti || "";
    $("p-committente").value = item.committente || "";
    $("p-collaboratori").value = item.collaboratori || "";
    $("p-attrezzatura").value = item.attrezzatura || (tax.catKey === "viaggi" ? (item.strumenti || "") : "");
    $("p-durata").value = item.durata || "";
    $("p-materiali").value = item.materiali || "";
    $("p-macchine").value = item.macchine || "";
    $("p-stack").value = item.stack || (tax.catKey === "coding" ? (item.strumenti || "") : "");
    $("p-piattaforma").value = item.piattaforma || "";
    $("p-repo-url").value = item.repoUrl || "";

    setLayoutChoice(item.layout || "hero", false);
    $("p-contrasto").value = item.contrastoFoto || "light";
    $("p-font").value = item.stileTitolo || "italic-light";
    $("p-anim").value = item.animazione || "none";
    $("p-anim-mode").value = item.ritmoAnimazione || "auto";
    $("p-anim-detail").checked = Boolean(item.animaInDettaglio);

    $("p-altezza").value = String(item.altezzaFascia || 440);
    $("p-scala").value = String(item.scalaTitolo || 1);
    $("p-dim-cover").value = String(item.dimCopertina || 220);
    $("p-ratio").value = item.formatoCopertina || "auto";
    $("p-gallery-fit").value = item.stileGalleria || "cover";
    $("p-cover-caption").value = item.didascaliaCopertina || "";
    $("p-abstract").value = item.abstract || "";
    Editor.setHtml(item.testoHtml || (item.testo || []).map(p => `<p>${esc(p)}</p>`).join(""));
    $("p-demo-url").value = item.demoUrl || "";
    $("p-codice").value = item.codice || "";

    state.color = item.colore || "grigio";
    syncColorSwatches("p-color-grid", "p-color-label", state.color);

    // Copertina indipendente dalla Galleria
    const coverUrl = item.copertina || "";
    state.cover = coverUrl
      ? {
          url: coverUrl,
          tipo: item.copertinaTipo === "video" || (AdminMedia && AdminMedia.isVideo(coverUrl)) ? "video" : "image",
          needsUpload: false
        }
      : null;

    const existingGal = Array.isArray(item.galleria) ? item.galleria : [];
    state.gallery = existingGal.map((g) => ({
      url: g.url,
      tipo: g.tipo === "video" || (AdminMedia && AdminMedia.isVideo(g.url)) ? "video" : "image",
      caption: g.caption || "",
      lat: Number.isFinite(g.lat) ? g.lat : null,
      lng: Number.isFinite(g.lng) ? g.lng : null,
      needsUpload: false
    }));

    state.videos = (Array.isArray(item.videos) ? item.videos : []).map(v => ({
      url: v.url || v.src || "",
      titolo: v.titolo || "",
      didascalia: v.didascalia || "",
      needsUpload: false
    }));

    state.tavole = (Array.isArray(item.tavole) ? item.tavole : []).map(t => ({
      url: t.url || t.src || "",
      titolo: t.titolo || "",
      formato: t.formato || "",
      didascalia: t.didascalia || "",
      needsUpload: false
    }));

    state.books = (Array.isArray(item.books) ? item.books : []).map(b => ({
      url: b.url || b.src || "",
      titolo: b.titolo || "",
      needsUpload: false
    }));

    state.downloads = (item.downloads || []).map(d => ({
      titolo: d.titolo || "File",
      formato: d.formato || Core.inferDownloadFormat(d),
      url: d.url || "#",
      peso: d.peso || "File",
      data: d.data || item.data || "",
      needsUpload: false
    }));

    const existingPin = state.viaggiPins.find(p => (p.linkArchivio || "").includes(item.id));
    $("p-lat").value = existingPin ? String(existingPin.lat) : "";
    $("p-lng").value = existingPin ? String(existingPin.lng) : "";
    $("p-globe-enabled").checked = Boolean(existingPin || tax.catKey === "viaggi");

    const detectedMode = CAT_TO_MODE[tax.catKey] || "progetto";

    syncEditingContextUI(item.titolo);
    renderGalleryUI();
    renderDownloadsUI();
    if (AdminMedia) {
      AdminMedia.renderAll();
      AdminMedia.syncFoldPanels();
    }
    switchEditorSubtab("content");
    setMode(detectedMode, false);
    setDirty("editor", false);
    switchTab("editor");
  }

  function syncPortfolioIdsForPost(postId, inPortfolio) {
    if (!Array.isArray(state.siteConfig.portfolioIds)) {
      state.siteConfig.portfolioIds = state.archivio
        .filter(x => x.inPortfolio)
        .map(x => x.id);
    }
    const list = state.siteConfig.portfolioIds;
    const exists = list.includes(postId);
    if (inPortfolio && !exists) {
      list.push(postId);
    } else if (!inPortfolio && exists) {
      state.siteConfig.portfolioIds = list.filter(id => id !== postId);
    }
  }

  async function publishPost() {
    const title = $("p-titolo").value.trim();
    if (!title) {
      showToast("Inserisci almeno il titolo del post", "error");
      switchEditorSubtab("content");
      $("p-titolo").focus();
      return;
    }

    const btn = $("btn-publish-post");
    btn.disabled = true;
    btn.textContent = "Pubblicazione...";

    try {
      const postId = $("p-id").value.trim() || Core.slugify(title);
      $("p-id").value = postId;

      for (let i = 0; i < state.gallery.length; i++) {
        const g = state.gallery[i];
        if (!g.needsUpload || !g.base64) continue;
        const folder = g.tipo === "video" ? "media/posts" : "img/posts";
        const path = `${folder}/${postId}/${g.filename}`;
        showToast(`Upload media galleria ${i + 1}/${state.gallery.length}...`);
        await Core.ghPutFile(path, g.base64, `Media ${g.filename} per ${title}`);
        g.url = path;
        g.needsUpload = false;
        delete g.base64;
      }

      if (AdminMedia) {
        await AdminMedia.uploadPendingMedia(postId, title, showToast);
      }

      for (let i = 0; i < state.downloads.length; i++) {
        const d = state.downloads[i];
        if (!d.needsUpload || !d.base64) continue;
        const path = `files/posts/${postId}/${d.filename}`;
        showToast(`Upload file ${d.filename}...`);
        await Core.ghPutFile(path, d.base64, `File ${d.filename} per ${title}`);
        d.url = path;
        d.needsUpload = false;
        delete d.base64;
      }

      const postObj = Core.collectPostFromForm();
      postObj.id = postId;
      postObj.titolo = title;

      const idx = state.archivio.findIndex(x => x.id === postId);
      if (idx >= 0) state.archivio[idx] = postObj;
      else state.archivio.unshift(postObj);

      syncPortfolioIdsForPost(postId, postObj.inPortfolio);

      showToast("Salvataggio data/archivio.js...");
      const archivioContent = Core.serializeArchivioJS();
      await Core.ghPutFile(
        Core.DATA_PATHS.archivio,
        Core.utf8ToBase64(archivioContent),
        `Pubblica/aggiorna ${title}${postObj.bozza ? " (bozza)" : ""}`
      );

      // Gestione pin Mappamondo in data/viaggi.js
      const linkArchivio = `#item/${postId}`;
      const hadExistingPins = state.viaggiPins.some(p => (p.linkArchivio || "").includes(postId));

      if ($("p-globe-enabled").checked && !postObj.bozza) {
        const fallbackLat = parseFloat($("p-lat").value.replace(",", "."));
        const fallbackLng = parseFloat($("p-lng").value.replace(",", "."));

        state.viaggiPins = state.viaggiPins.filter(p => !(p.linkArchivio || "").includes(postId));

        const newPins = [];
        state.gallery.forEach((g) => {
          if (g.tipo === "video") return;
          const lat = Number.isFinite(g.lat) ? g.lat : fallbackLat;
          const lng = Number.isFinite(g.lng) ? g.lng : fallbackLng;
          if (Number.isFinite(lat) && Number.isFinite(lng)) {
            newPins.push({
              viaggio: postObj.titolo,
              citta: postObj.luogo || postObj.titolo,
              caption: g.caption || postObj.sottotitolo || "",
              data: postObj.data,
              lat: Number(lat.toFixed(5)),
              lng: Number(lng.toFixed(5)),
              colore: postObj.colore,
              img: g.url,
              linkArchivio
            });
          }
        });

        if (!newPins.length && Number.isFinite(fallbackLat) && Number.isFinite(fallbackLng)) {
          newPins.push({
            viaggio: postObj.titolo,
            citta: postObj.luogo || postObj.titolo,
            caption: postObj.abstract || postObj.sottotitolo || "",
            data: postObj.data,
            lat: Number(fallbackLat.toFixed(5)),
            lng: Number(fallbackLng.toFixed(5)),
            colore: postObj.colore,
            img: postObj.copertinaTipo === "video" ? "" : (postObj.copertina || ""),
            linkArchivio
          });
        }

        if (newPins.length) {
          state.viaggiPins.unshift(...newPins);
          showToast("Aggiornamento pin in data/viaggi.js...");
          await Core.ghPutFile(
            Core.DATA_PATHS.viaggi,
            Core.utf8ToBase64(Core.serializeViaggiJS()),
            `Aggiorna pin globo per ${title}`
          );
        }
      } else if (hadExistingPins && (!$("p-globe-enabled").checked || postObj.bozza)) {
        state.viaggiPins = state.viaggiPins.filter(p => !(p.linkArchivio || "").includes(postId));
        await Core.ghPutFile(
          Core.DATA_PATHS.viaggi,
          Core.utf8ToBase64(Core.serializeViaggiJS()),
          `Rimuovi pin globo per ${title}`
        );
      }

      state.isEditingExisting = true;
      setDirty("editor", false);
      syncEditingContextUI(title);
      renderPostsList();
      renderPinsList();
      populateFeaturedSelect();
      renderPortfolioManagerUI();
      if (Taxonomy) Taxonomy.syncTagDatalist();
      renderGalleryUI();
      renderDownloadsUI();
      if (AdminMedia) AdminMedia.renderAll();
      showToast(postObj.bozza ? "Bozza salvata!" : "Post pubblicato! Verifica live avviata...", "ok");

      if (Notify) {
        Notify.watchDeploy({
          filePath: Core.DATA_PATHS.archivio,
          expectedContent: archivioContent,
          label: postObj.bozza ? `${title} (bozza)` : title,
          hashRoute: postObj.bozza ? "#archivio" : `#item/${postId}`
        });
      }
    } catch (err) {
      console.error(err);
      showToast(err.message || "Errore durante la pubblicazione", "error");
    } finally {
      btn.disabled = false;
      btn.textContent = "Pubblica";
    }
  }

  /* ================= 5. TAB 2: I MIEI POST ================= */
  function renderPostsList() {
    const countStr = String(state.archivio.length);
    $("count-posts").textContent = countStr;
    if ($("m-count-posts")) $("m-count-posts").textContent = countStr;

    const q = ($("posts-search").value || "").trim().toLowerCase();
    const status = $("posts-filter-status").value;
    const pfIds = Array.isArray(state.siteConfig.portfolioIds) ? state.siteConfig.portfolioIds : [];

    const list = state.archivio.filter(item => {
      if (status === "published" && item.bozza) return false;
      if (status === "draft" && !item.bozza) return false;
      if (q) {
        const tax = Core.resolveTaxonomy(item);
        const hay = `${item.titolo} ${tax.categoria} ${tax.sottotipo} ${item.tema} ${item.stato} ${item.data} ${item.luogo}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const container = $("posts-list");
    if (!list.length) {
      container.innerHTML = `<div class="adm-card" style="text-align:center;color:var(--muted);">Nessun post trovato.</div>`;
      return;
    }

    container.innerHTML = list.map(item => {
      const colObj = Core.KANAL_COLORS.find(c => c.id === item.colore) || Core.KANAL_COLORS[11];
      const realIdx = state.archivio.indexOf(item);
      const tax = Core.resolveTaxonomy(item);
      const statoNorm = Core.normalizeStato(item.stato);
      const inPf = Boolean(item.inPortfolio || pfIds.includes(item.id));
      const metaParts = [item.data, tax.categoria, tax.sottotipo, item.tema].filter(Boolean);
      if (statoNorm !== "Completato") metaParts.push(statoNorm);

      return `
        <div class="post-row">
          <span class="post-row-dot" style="background:${colObj.hex};" title="${colObj.label}"></span>
          ${item.copertina ? `<img class="post-row-thumb" src="${item.copertina}" alt="">` : `<div class="post-row-thumb"></div>`}
          <div style="min-width:0;">
            <div class="post-row-title">
              <span>${esc(item.titolo)}</span>
              ${item.bozza ? `<span class="draft-tag">Bozza</span>` : `<span class="post-badge-pub">Pubblicato</span>`}
              ${inPf ? `<span class="post-badge-pf">Portfolio</span>` : ""}
            </div>
            <div class="post-row-meta">
              ${metaParts.map(esc).join(" · ")}
            </div>
          </div>
          <div class="post-row-actions">
            <button type="button" class="adm-btn is-sm" data-move-up="${realIdx}" ${realIdx === 0 ? "disabled" : ""} title="Sposta su">↑</button>
            <button type="button" class="adm-btn is-sm" data-move-dn="${realIdx}" ${realIdx === state.archivio.length - 1 ? "disabled" : ""} title="Sposta giù">↓</button>
            <button type="button" class="adm-btn is-sm" data-edit-post="${item.id}">Modifica</button>
            <button type="button" class="adm-btn is-sm is-danger" data-del-post="${item.id}">Elimina</button>
          </div>
        </div>
      `;
    }).join("");

    container.querySelectorAll("[data-edit-post]").forEach(btn => {
      btn.addEventListener("click", () => {
        const it = state.archivio.find(x => x.id === btn.dataset.editPost);
        if (it) loadPostIntoEditor(it);
      });
    });

    container.querySelectorAll("[data-move-up], [data-move-dn]").forEach(btn => {
      btn.addEventListener("click", () => {
        const isUp = btn.hasAttribute("data-move-up");
        const i = Number(isUp ? btn.dataset.moveUp : btn.dataset.moveDn);
        const target = isUp ? i - 1 : i + 1;
        if (target < 0 || target >= state.archivio.length) return;
        if (!postsOrderSnapshot) {
          postsOrderSnapshot = state.archivio.slice();
        }
        const [moved] = state.archivio.splice(i, 1);
        state.archivio.splice(target, 0, moved);
        const orderBar = $("posts-order-bar");
        if (orderBar) orderBar.classList.remove("is-hidden");
        renderPostsList();
      });
    });

    container.querySelectorAll("[data-del-post]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.delPost;
        const it = state.archivio.find(x => x.id === id);
        if (!it || !confirm(`Eliminare definitivamente "${it.titolo}"?`)) return;
        state.archivio = state.archivio.filter(x => x.id !== id);
        if (Array.isArray(state.siteConfig.portfolioIds)) {
          state.siteConfig.portfolioIds = state.siteConfig.portfolioIds.filter(pid => pid !== id);
        }
        const hadPins = state.viaggiPins.some(p => (p.linkArchivio || "").includes(id));
        if (hadPins) state.viaggiPins = state.viaggiPins.filter(p => !(p.linkArchivio || "").includes(id));

        try {
          const archivioContent = Core.serializeArchivioJS();
          await Core.ghPutFile(Core.DATA_PATHS.archivio, Core.utf8ToBase64(archivioContent), `Elimina post ${it.titolo}`);
          if (hadPins) {
            await Core.ghPutFile(Core.DATA_PATHS.viaggi, Core.utf8ToBase64(Core.serializeViaggiJS()), `Rimuovi pin per ${it.titolo}`);
          }
          postsOrderSnapshot = null;
          if ($("posts-order-bar")) $("posts-order-bar").classList.add("is-hidden");
          renderPostsList();
          renderPinsList();
          populateFeaturedSelect();
          renderPortfolioManagerUI();
          showToast("Post eliminato", "ok");
          if (Notify) {
            Notify.watchDeploy({
              filePath: Core.DATA_PATHS.archivio,
              expectedContent: archivioContent,
              label: `Eliminato: ${it.titolo}`,
              hashRoute: "#archivio"
            });
          }
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    });
  }

  /* ================= 6. TAB 3: SITO, CANTIERE, PORTFOLIO & TASSONOMIA ================= */
  function syncCantiereMasterUI() {
    const isOn = Boolean($("s-cantiere-global")?.checked);
    const box = $("cantiere-master-box");
    const status = $("cantiere-master-status");
    const btn = $("btn-toggle-cantiere-global");

    if (box) box.classList.toggle("is-active", isOn);
    if (status) {
      status.textContent = isOn
        ? "Cantiere globale ATTIVO (sito chiuso ai visitatori)"
        : "Sito pubblico online";
    }
    if (btn) {
      btn.classList.toggle("is-reopen", isOn);
      btn.textContent = isOn ? "Riapri sito pubblico" : "Metti sito in Cantiere";
    }
  }

  function renderCantiereSectionsUI() {
    const wrap = $("cantiere-sections-list");
    if (!wrap) return;
    const cCfg = Core.getCantiereConfig();
    const defs = (window.GiparcCantiere && window.GiparcCantiere.DEFAULT_SECTIONS) || FALLBACK_CANTIERE_SECTIONS;

    wrap.innerHTML = defs.map(sec => {
      const val = (cCfg.sections && cCfg.sections[sec.key]) || "active";
      const dotCls = val === "cantiere" ? "is-cantiere" : (val === "hidden" ? "is-hidden" : "");
      return `
        <div class="cantiere-sec-row">
          <div class="cantiere-sec-info">
            <span class="cantiere-sec-dot ${dotCls}" data-cantiere-dot="${esc(sec.key)}"></span>
            <span>${esc(sec.label)}</span>
          </div>
          <select class="adm-select cantiere-sec-select" data-cantiere-sec="${esc(sec.key)}">
            <option value="active" ${val === "active" ? "selected" : ""}>Attiva</option>
            <option value="cantiere" ${val === "cantiere" ? "selected" : ""}>Cantiere</option>
            <option value="hidden" ${val === "hidden" ? "selected" : ""}>Nascosta</option>
          </select>
        </div>
      `;
    }).join("");

    wrap.querySelectorAll("[data-cantiere-sec]").forEach(sel => {
      sel.addEventListener("change", () => {
        const key = sel.dataset.cantiereSec;
        const val = sel.value;
        state.siteConfig.cantiere = Core.getCantiereConfig();
        state.siteConfig.cantiere.sections[key] = val;

        const dot = wrap.querySelector(`[data-cantiere-dot="${key}"]`);
        if (dot) {
          dot.classList.toggle("is-cantiere", val === "cantiere");
          dot.classList.toggle("is-hidden", val === "hidden");
        }
        Preview.renderSitePreview();
        Preview.renderCvPreview();
      });
    });
  }

  function populateFeaturedSelect() {
    const sel = $("s-feat-id");
    if (!sel) return;
    const cur = sel.value || state.siteConfig.featuredId || "";
    sel.innerHTML = `<option value="">Nessuno (Nascondi blocco)</option>` +
      state.archivio
        .filter(x => !x.bozza)
        .map(x => `<option value="${esc(x.id)}">${esc(x.titolo)} (${esc(x.data)})</option>`)
        .join("");
    sel.value = cur;
  }

  function ensurePortfolioIds() {
    if (!Array.isArray(state.siteConfig.portfolioIds)) {
      state.siteConfig.portfolioIds = state.archivio
        .filter(x => x.inPortfolio && !x.bozza)
        .map(x => x.id);
    }
    const validIds = new Set(state.archivio.filter(x => !x.bozza).map(x => x.id));
    state.siteConfig.portfolioIds = state.siteConfig.portfolioIds.filter(id => validIds.has(id));
  }

  function renderPortfolioManagerUI() {
    const wrap = $("portfolio-manager-list");
    if (!wrap) return;
    ensurePortfolioIds();

    const selectedIds = state.siteConfig.portfolioIds;
    const publicItems = state.archivio.filter(x => !x.bozza);
    const available = publicItems.filter(x => !selectedIds.includes(x.id));

    const rowsHTML = selectedIds.length
      ? selectedIds.map((id, idx) => {
          const it = publicItems.find(x => x.id === id);
          if (!it) return "";
          const tax = Core.resolveTaxonomy(it);
          return `
            <div style="display:grid;grid-template-columns:1fr auto auto auto;gap:6px;align-items:center;padding:8px 10px;border:1px solid #e0e0dc;border-radius:10px;background:#fafaf8;">
              <div style="min-width:0;">
                <div style="font-size:0.82rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(it.titolo)}</div>
                <div class="adm-card-sub">${esc(it.data)} · ${esc(tax.categoria)}${tax.sottotipo ? " · " + esc(tax.sottotipo) : ""}</div>
              </div>
              <button type="button" class="adm-btn is-sm" data-pf-up="${idx}" ${idx === 0 ? "disabled" : ""} title="Sposta su">↑</button>
              <button type="button" class="adm-btn is-sm" data-pf-dn="${idx}" ${idx === selectedIds.length - 1 ? "disabled" : ""} title="Sposta giù">↓</button>
              <button type="button" class="adm-btn is-sm is-danger" data-pf-del="${idx}" title="Rimuovi dal Portfolio">✕</button>
            </div>
          `;
        }).join("")
      : `<div style="font-size:0.78rem;color:var(--muted);padding:6px 0;">Nessun progetto selezionato nel Portfolio.</div>`;

    const addBarHTML = available.length ? `
      <div style="display:flex;gap:6px;margin-top:4px;">
        <select class="adm-select" id="pf-add-select" style="font-size:0.8rem;padding:6px 9px;">
          ${available.map(it => `<option value="${esc(it.id)}">${esc(it.titolo)} (${esc(it.data)})</option>`).join("")}
        </select>
        <button type="button" class="adm-btn is-sm" id="pf-add-btn">+ Aggiungi</button>
      </div>
    ` : "";

    wrap.innerHTML = `${rowsHTML}${addBarHTML}`;

    wrap.querySelectorAll("[data-pf-up]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.pfUp);
        if (i <= 0) return;
        [selectedIds[i - 1], selectedIds[i]] = [selectedIds[i], selectedIds[i - 1]];
        renderPortfolioManagerUI();
        Preview.renderSitePreview();
      });
    });

    wrap.querySelectorAll("[data-pf-dn]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.pfDn);
        if (i >= selectedIds.length - 1) return;
        [selectedIds[i], selectedIds[i + 1]] = [selectedIds[i + 1], selectedIds[i]];
        renderPortfolioManagerUI();
        Preview.renderSitePreview();
      });
    });

    wrap.querySelectorAll("[data-pf-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.pfDel);
        const [removedId] = selectedIds.splice(i, 1);
        const post = state.archivio.find(x => x.id === removedId);
        if (post) post.inPortfolio = false;
        renderPortfolioManagerUI();
        renderPostsList();
        Preview.renderSitePreview();
      });
    });

    const addBtn = $("pf-add-btn");
    const addSel = $("pf-add-select");
    if (addBtn && addSel) {
      addBtn.addEventListener("click", () => {
        const id = addSel.value;
        if (!id || selectedIds.includes(id)) return;
        selectedIds.push(id);
        const post = state.archivio.find(x => x.id === id);
        if (post) post.inPortfolio = true;
        renderPortfolioManagerUI();
        renderPostsList();
        Preview.renderSitePreview();
      });
    }
  }

  function loadSiteForm() {
    const cfg = state.siteConfig || {};
    const cv = state.cvData || {};
    const nav = { ...Core.DEFAULT_NAV_LABELS, ...(cfg.navLabels || {}) };
    const cCfg = Core.getCantiereConfig();

    // Sezione 0: Cantiere
    if ($("s-cantiere-global")) $("s-cantiere-global").checked = cCfg.global === true;
    if ($("s-cantiere-title")) $("s-cantiere-title").value = cCfg.title || "";
    if ($("s-cantiere-eta")) $("s-cantiere-eta").value = cCfg.eta || "";
    if ($("s-cantiere-message")) $("s-cantiere-message").value = cCfg.message || "";
    syncCantiereMasterUI();
    renderCantiereSectionsUI();

    $("s-nome").value = cfg.nome || "Giacomo Parravicini";
    $("s-citta").value = cfg.citta || "";
    $("s-email").value = /esempio\.com|example\.com/i.test(cfg.email || "") ? "" : (cfg.email || "");
    $("s-hero-eyebrow").value = cfg.heroEyebrow || "";
    $("s-footer-left").value = cfg.footerLeft || "";
    $("s-footer-right").value = cfg.footerRight || "";
    $("s-intro").value = cfg.intro_it || cfg.intro || "";

    $("s-nav-archivio").value = nav.archivio;
    $("s-nav-progetti").value = nav.progetti;
    $("s-nav-viaggi").value = nav.viaggi;
    if ($("s-nav-making")) $("s-nav-making").value = nav.making;
    if ($("s-nav-coding")) $("s-nav-coding").value = nav.coding;
    $("s-nav-wip").value = nav.wip;
    if ($("s-nav-portfolio")) $("s-nav-portfolio").value = nav.portfolio;
    $("s-nav-cv").value = nav.cv;

    populateFeaturedSelect();
    $("s-feat-id").value = cfg.featuredId || "";
    $("s-feat-label").value = cfg.featuredLabel || "In evidenza";
    $("s-feat-layout").value = cfg.featuredLayout || "split-left";
    $("s-feat-font").value = cfg.featuredTitleStyle || "";
    $("s-feat-ratio").value = cfg.featuredCoverRatio || "";
    $("s-feat-height").value = String(cfg.featuredHeight || 390);
    $("val-feat-height").textContent = `${$("s-feat-height").value}px`;
    $("s-feat-abstract").checked = cfg.featuredShowAbstract !== false;

    state.siteFeatColor = cfg.featuredColor || "celeste";
    syncColorSwatches("s-feat-color-grid", "s-feat-color-label", state.siteFeatColor);

    if ($("s-portfolio-attivo")) $("s-portfolio-attivo").checked = cfg.portfolioAttivo === true;
    renderPortfolioManagerUI();

    if (Taxonomy) {
      Taxonomy.init("taxonomy-manager-mount", syncEditorTaxonomyFromConfig);
    }

    if (AdminGeko) {
      AdminGeko.init("geko-manager-mount", () => Preview.renderSitePreview());
    }

    // Tab 4: CV separato
    $("s-cv-attivo").checked = cfg.cvAttivo === true;
    $("cv-intro").value = cv.intro_it || cv.intro || "";
    $("cv-pdf-url").value = (cv.pdfUrl && cv.pdfUrl !== "#") ? cv.pdfUrl : "";
    $("cv-pdf-data").value = cv.pdfData || "12.2026";
    $("cv-pdf-peso").value = cv.pdfPeso || "PDF";

    if (!Array.isArray(state.cvData.sezioni)) state.cvData.sezioni = [];
    renderCvSectionsUI();
    Preview.renderSitePreview();
    Preview.renderCvPreview();
    setDirty("site", false);
    setDirty("cv", false);
  }

  /* ================= 7. TAB 4: CV SEPARATO ================= */
  function renderCvSectionsUI() {
    const wrap = $("cv-sections-list");
    const secs = state.cvData.sezioni || [];
    wrap.innerHTML = secs.map((sec, sIdx) => `
      <div style="border:1px solid #e0e0dc;border-radius:12px;padding:10px;background:#fafaf8;display:flex;flex-direction:column;gap:8px;">
        <div style="display:flex;gap:8px;align-items:center;">
          <input type="text" class="adm-input" autocomplete="off" data-cv-sec-title="${sIdx}" value="${esc(sec.titolo_it || sec.titolo || "")}" placeholder="Titolo sezione (es. Formazione)">
          <button type="button" class="adm-btn is-sm is-danger" data-cv-sec-del="${sIdx}" title="Elimina sezione">✕</button>
        </div>
        ${(sec.righe || []).map((r, rIdx) => `
          <div style="display:grid;grid-template-columns:110px 1fr auto;gap:6px;">
            <input type="text" class="adm-input" autocomplete="off" style="padding:6px 8px;font-size:0.78rem;" data-cv-r-l="${sIdx}:${rIdx}" value="${esc(r.sinistra || "")}" placeholder="2023—2026">
            <input type="text" class="adm-input" autocomplete="off" style="padding:6px 8px;font-size:0.78rem;" data-cv-r-r="${sIdx}:${rIdx}" value="${esc(r.destra_it || r.destra || "")}" placeholder="Descrizione...">
            <button type="button" class="adm-btn is-sm is-danger" data-cv-r-del="${sIdx}:${rIdx}" title="Elimina riga">✕</button>
          </div>
        `).join("")}
        <button type="button" class="adm-btn is-sm" data-cv-r-add="${sIdx}" style="align-self:flex-start;">+ Riga</button>
      </div>
    `).join("");

    wrap.querySelectorAll("[data-cv-sec-title]").forEach(inp => {
      inp.addEventListener("input", () => {
        state.cvData.sezioni[Number(inp.dataset.cvSecTitle)].titolo_it = inp.value;
        setDirty("cv", true);
        Preview.renderCvPreview();
      });
    });
    wrap.querySelectorAll("[data-cv-sec-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.cvSecDel);
        const secTitle = state.cvData.sezioni[idx]?.titolo_it || "questa sezione";
        if (!confirm(`Eliminare la sezione "${secTitle}" dal CV?`)) return;
        state.cvData.sezioni.splice(idx, 1);
        setDirty("cv", true);
        renderCvSectionsUI();
        Preview.renderCvPreview();
      });
    });
    wrap.querySelectorAll("[data-cv-r-l]").forEach(inp => {
      inp.addEventListener("input", () => {
        const [s, r] = inp.dataset.cvRL.split(":").map(Number);
        state.cvData.sezioni[s].righe[r].sinistra = inp.value;
        setDirty("cv", true);
        Preview.renderCvPreview();
      });
    });
    wrap.querySelectorAll("[data-cv-r-r]").forEach(inp => {
      inp.addEventListener("input", () => {
        const [s, r] = inp.dataset.cvRR.split(":").map(Number);
        state.cvData.sezioni[s].righe[r].destra_it = inp.value;
        setDirty("cv", true);
        Preview.renderCvPreview();
      });
    });
    wrap.querySelectorAll("[data-cv-r-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        const [s, r] = btn.dataset.cvRDel.split(":").map(Number);
        state.cvData.sezioni[s].righe.splice(r, 1);
        setDirty("cv", true);
        renderCvSectionsUI();
        Preview.renderCvPreview();
      });
    });
    wrap.querySelectorAll("[data-cv-r-add]").forEach(btn => {
      btn.addEventListener("click", () => {
        const s = Number(btn.dataset.cvRAdd);
        state.cvData.sezioni[s].righe = state.cvData.sezioni[s].righe || [];
        state.cvData.sezioni[s].righe.push({ sinistra: "", destra_it: "" });
        setDirty("cv", true);
        renderCvSectionsUI();
        Preview.renderCvPreview();
      });
    });
  }

  async function saveDatabaseFromTab(btnId, idleLabel, commitMsg, okMsg, hashRoute = "#archivio", dirtyScope = "") {
    const btn = $(btnId);
    if (!btn) return;
    btn.disabled = true;
    btn.textContent = "Pubblicazione...";
    try {
      state.siteConfig = Core.collectSiteConfigFromForm();
      state.cvData.intro_it = $("cv-intro").value.trim();
      state.cvData.pdfUrl = $("cv-pdf-url").value.trim();
      state.cvData.pdfData = $("cv-pdf-data").value.trim();
      state.cvData.pdfPeso = $("cv-pdf-peso").value.trim();

      const archivioContent = Core.serializeArchivioJS();
      await Core.ghPutFile(
        Core.DATA_PATHS.archivio,
        Core.utf8ToBase64(archivioContent),
        commitMsg
      );
      if (dirtyScope) setDirty(dirtyScope, false);
      showToast(okMsg, "ok");

      if (Notify) {
        Notify.watchDeploy({
          filePath: Core.DATA_PATHS.archivio,
          expectedContent: archivioContent,
          label: commitMsg,
          hashRoute
        });
      }
    } catch (err) {
      showToast(err.message || "Errore salvataggio", "error");
    } finally {
      btn.disabled = false;
      btn.textContent = idleLabel;
    }
  }

  /* ================= 8. TAB 5: PIN MAPPAMONDO ================= */
  function renderPinsList() {
    const countStr = String(state.viaggiPins.length);
    $("count-pins").textContent = countStr;
    if ($("m-count-pins")) $("m-count-pins").textContent = countStr;

    const wrap = $("pins-list");
    if (!state.viaggiPins.length) {
      wrap.innerHTML = `<div class="adm-card" style="grid-column:1/-1;text-align:center;color:var(--muted);">Nessun luogo salvato sul Mappamondo 3D.</div>`;
      return;
    }

    wrap.innerHTML = state.viaggiPins.map((p, idx) => `
      <div class="pin-card">
        ${p.img
          ? `<img src="${esc(p.img)}" alt="">`
          : `<div class="pin-card-placeholder"><span>◎</span><span>Senza copertina</span></div>`}
        <div class="pin-card-body">
          <div style="display:flex;justify-content:space-between;align-items:center;font-family:'IBM Plex Mono',monospace;font-size:0.7rem;color:var(--muted);">
            <span>${esc(p.data || "")}</span>
            <span>${Number(p.lat).toFixed(2)}°, ${Number(p.lng).toFixed(2)}°</span>
          </div>
          <strong style="font-size:0.95rem;">${esc(p.viaggio || p.citta)}</strong>
          <div style="font-size:0.78rem;color:#444;">${esc(p.caption || p.citta || "")}</div>
          <button type="button" class="adm-btn is-sm is-danger" style="margin-top:6px;" data-del-pin="${idx}">Rimuovi luogo</button>
        </div>
      </div>
    `).join("");

    wrap.querySelectorAll("[data-del-pin]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const i = Number(btn.dataset.delPin);
        if (!confirm("Rimuovere questo luogo dal Mappamondo 3D?")) return;
        state.viaggiPins.splice(i, 1);
        try {
          const viaggiContent = Core.serializeViaggiJS();
          await Core.ghPutFile(Core.DATA_PATHS.viaggi, Core.utf8ToBase64(viaggiContent), "Rimuovi pin dal mappamondo");
          renderPinsList();
          showToast("Luogo rimosso dal Mappamondo 3D", "ok");
          if (Notify) {
            Notify.watchDeploy({
              filePath: Core.DATA_PATHS.viaggi,
              expectedContent: viaggiContent,
              label: "Aggiornamento Pin Mappamondo"
            });
          }
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    });
  }

  /* ================= 9. NAVIGAZIONE TAB & BINDING EVENTI ================= */
  function switchTab(tabId) {
    document.querySelectorAll(".admin-tab").forEach(b => b.classList.toggle("is-active", b.dataset.tab === tabId));
    document.querySelectorAll("#mobile-bottom-nav .mbn-btn").forEach(b => b.classList.toggle("is-active", b.dataset.tab === tabId));
    document.querySelectorAll(".admin-view").forEach(v => v.classList.toggle("is-active", v.id === `view-${tabId}`));
    if (tabId === "editor") Preview.renderPostPreview(true);
    if (tabId === "posts") renderPostsList();
    if (tabId === "site") {
      populateFeaturedSelect();
      renderPortfolioManagerUI();
      Preview.renderSitePreview();
    }
    if (tabId === "cv") Preview.renderCvPreview();
    if (tabId === "pins") renderPinsList();
  }

  function bindAllEvents() {
    document.querySelectorAll(".admin-tab").forEach(btn => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    document.querySelectorAll("#mobile-bottom-nav .mbn-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        switchTab(btn.dataset.tab);
        window.scrollTo({ top: 0, behavior: "instant" });
      });
    });

    document.querySelectorAll(".mobile-ws-bar").forEach(bar => {
      const targetViewId = bar.dataset.wsTarget;
      bar.querySelectorAll("[data-ws-pane]").forEach(btn => {
        btn.addEventListener("click", () => setMobilePane(targetViewId, btn.dataset.wsPane));
      });
    });

    const siteSubtabs = $("site-subtabs");
    if (siteSubtabs) {
      siteSubtabs.querySelectorAll("[data-site-subtab]").forEach(btn => {
        btn.addEventListener("click", () => switchSiteSubtab(btn.dataset.siteSubtab));
      });
    }

    // Tracking generico modifiche non pubblicate
    const editorLeft = document.querySelector("#view-editor .ws-left");
    if (editorLeft) {
      editorLeft.addEventListener("input", () => setDirty("editor", true));
      editorLeft.addEventListener("change", () => setDirty("editor", true));
    }
    const siteLeft = document.querySelector("#view-site .ws-left");
    if (siteLeft) {
      siteLeft.addEventListener("input", () => setDirty("site", true));
      siteLeft.addEventListener("change", () => setDirty("site", true));
    }
    const cvLeft = document.querySelector("#view-cv .ws-left");
    if (cvLeft) {
      cvLeft.addEventListener("input", () => setDirty("cv", true));
      cvLeft.addEventListener("change", () => setDirty("cv", true));
    }

    // Barra riordino batch in I miei post
    const btnCancelOrder = $("btn-cancel-order");
    if (btnCancelOrder) {
      btnCancelOrder.addEventListener("click", () => {
        if (postsOrderSnapshot) {
          state.archivio = postsOrderSnapshot.slice();
          postsOrderSnapshot = null;
        }
        if ($("posts-order-bar")) $("posts-order-bar").classList.add("is-hidden");
        renderPostsList();
        showToast("Ordine ripristinato");
      });
    }
    const btnSaveOrder = $("btn-save-order");
    if (btnSaveOrder) {
      btnSaveOrder.addEventListener("click", async () => {
        btnSaveOrder.disabled = true;
        btnSaveOrder.textContent = "Pubblicazione...";
        try {
          const archivioContent = Core.serializeArchivioJS();
          await Core.ghPutFile(Core.DATA_PATHS.archivio, Core.utf8ToBase64(archivioContent), "Riordina elementi archivio");
          postsOrderSnapshot = null;
          if ($("posts-order-bar")) $("posts-order-bar").classList.add("is-hidden");
          showToast("Nuovo ordine pubblicato!", "ok");
          if (Notify) {
            Notify.watchDeploy({
              filePath: Core.DATA_PATHS.archivio,
              expectedContent: archivioContent,
              label: "Nuovo ordine archivio",
              hashRoute: "#archivio"
            });
          }
        } catch (err) {
          showToast(err.message || "Errore salvataggio ordine", "error");
        } finally {
          btnSaveOrder.disabled = false;
          btnSaveOrder.textContent = "Pubblica ordine";
        }
      });
    }

    $("editor-subtabs").querySelectorAll(".subtab-btn").forEach(btn => {
      btn.addEventListener("click", () => switchEditorSubtab(btn.dataset.subtab));
    });

    $("mode-grid").querySelectorAll(".mode-btn").forEach(btn => {
      btn.addEventListener("click", () => setMode(btn.dataset.mode, true));
    });

    $("layout-picker").querySelectorAll(".layout-opt").forEach(btn => {
      btn.addEventListener("click", () => setLayoutChoice(btn.dataset.layout, true));
    });

    $("p-data").addEventListener("input", (e) => {
      const yr = Core.extractYearFromDate(e.target.value);
      if (yr) $("p-anno").value = yr;
      Preview.renderPostPreview();
    });

    $("p-categoria").addEventListener("change", (e) => {
      const catKey = Core.normalizeCatKey(e.target.value) || "progetti";
      populateSubtypesSelect(catKey);
      state.mode = CAT_TO_MODE[catKey] || "progetto";
      $("mode-grid").querySelectorAll(".mode-btn").forEach(b => {
        b.classList.toggle("is-active", b.dataset.mode === state.mode);
      });
      if (!state.isEditingExisting) {
        $("p-globe-enabled").checked = catKey === "viaggi";
      }
      Preview.updateConditionalPanels();
      Preview.renderPostPreview(true);
    });

    $("p-sottotipo").addEventListener("change", () => Preview.renderPostPreview(true));
    $("p-globe-enabled").addEventListener("change", () => Preview.updateConditionalPanels());

    ["p-altezza", "p-scala", "p-dim-cover"].forEach(id => {
      $(id).addEventListener("input", () => Preview.patchPostSliderVars());
    });

    ["p-abstract", "p-gallery-fit", "p-demo-url", "p-codice"].forEach(id => {
      const el = $(id);
      if (!el) return;
      el.addEventListener("input", () => {
        Preview.setPostPreviewMode("detail", false);
        Preview.renderPostPreview();
      });
      el.addEventListener("change", () => {
        Preview.setPostPreviewMode("detail", false);
        Preview.renderPostPreview(true);
      });
    });

    const postLiveIds = [
      "p-titolo", "p-no-translate", "p-sottotitolo", "p-anno", "p-stato", "p-tema",
      "p-luogo", "p-strumenti", "p-committente", "p-collaboratori",
      "p-attrezzatura", "p-durata", "p-materiali", "p-macchine",
      "p-stack", "p-piattaforma", "p-repo-url",
      "p-contrasto", "p-font", "p-anim", "p-anim-mode", "p-anim-detail",
      "p-ratio", "p-cover-caption"
    ];
    postLiveIds.forEach(id => {
      const el = $(id);
      if (!el) return;
      el.addEventListener("input", () => {
        if (id === "p-titolo" && state.isEditingExisting) {
          $("ecb-title").textContent = el.value.trim() || $("p-id").value;
        }
        Preview.renderPostPreview();
      });
      el.addEventListener("change", () => Preview.renderPostPreview(true));
    });

    // Switch anteprima Post
    $("pv-mode-switch").querySelectorAll("[data-pv-mode]").forEach(btn => {
      btn.addEventListener("click", () => Preview.setPostPreviewMode(btn.dataset.pvMode, true));
    });
    $("pv-device-switch").querySelectorAll("[data-pv-device]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.pvDevice = btn.dataset.pvDevice;
        $("pv-device-switch").querySelectorAll(".seg-btn").forEach(b => b.classList.toggle("is-active", b === btn));
        Preview.renderPostPreview(true);
      });
    });
    $("btn-replay-anim").addEventListener("click", () => Preview.renderPostPreview(true));

    // Switch anteprima Sito, Portfolio & Cantiere
    $("spv-mode-switch").querySelectorAll("[data-spv-mode]").forEach(btn => {
      btn.addEventListener("click", () => setSitePreviewMode(btn.dataset.spvMode, true));
    });
    $("spv-device-switch").querySelectorAll("[data-spv-device]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.spvDevice = btn.dataset.spvDevice;
        $("spv-device-switch").querySelectorAll(".seg-btn").forEach(b => b.classList.toggle("is-active", b === btn));
        Preview.renderSitePreview();
      });
    });

    // Pulsante Rosso Cantiere Globale & testi Cantiere
    const btnGlobalCantiere = $("btn-toggle-cantiere-global");
    if (btnGlobalCantiere) {
      btnGlobalCantiere.addEventListener("click", () => {
        const chk = $("s-cantiere-global");
        if (!chk) return;
        chk.checked = !chk.checked;
        syncCantiereMasterUI();
        setDirty("site", true);
        setSitePreviewMode("cantiere", true);
        showToast(
          chk.checked
            ? "Cantiere globale pronto: clicca 'Pubblica Sito' per attivarlo online"
            : "Cantiere globale spento: clicca 'Pubblica Sito' per riaprire il sito",
          chk.checked ? "error" : "ok"
        );
      });
    }

    ["s-cantiere-title", "s-cantiere-eta", "s-cantiere-message"].forEach(id => {
      const el = $(id);
      if (!el) return;
      el.addEventListener("input", () => setSitePreviewMode("cantiere", true));
    });

    // Switch anteprima CV separato
    $("cpv-device-switch").querySelectorAll("[data-cpv-device]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.cpvDevice = btn.dataset.cpvDevice;
        $("cpv-device-switch").querySelectorAll(".seg-btn").forEach(b => b.classList.toggle("is-active", b === btn));
        Preview.renderCvPreview();
      });
    });

    $("s-feat-height").addEventListener("input", () => Preview.patchSiteSliderVars());

    [
      "s-nome", "s-citta", "s-email", "s-hero-eyebrow", "s-footer-left", "s-footer-right", "s-intro",
      "s-nav-archivio", "s-nav-progetti", "s-nav-viaggi", "s-nav-making", "s-nav-coding", "s-nav-wip", "s-nav-portfolio", "s-nav-cv",
      "s-feat-id", "s-feat-label", "s-feat-layout", "s-feat-font", "s-feat-ratio", "s-feat-abstract",
      "s-portfolio-attivo"
    ].forEach(id => {
      const el = $(id);
      if (!el) return;
      el.addEventListener("input", () => Preview.renderSitePreview());
      el.addEventListener("change", () => Preview.renderSitePreview());
    });

    ["s-cv-attivo", "cv-intro", "cv-pdf-url", "cv-pdf-data", "cv-pdf-peso"].forEach(id => {
      const el = $(id);
      if (!el) return;
      el.addEventListener("input", () => Preview.renderCvPreview());
      el.addEventListener("change", () => Preview.renderCvPreview());
    });

    $("btn-add-cv-sec").addEventListener("click", () => {
      state.cvData.sezioni.push({ titolo_it: "Nuova sezione", righe: [{ sinistra: "2026", destra_it: "" }] });
      setDirty("cv", true);
      renderCvSectionsUI();
      Preview.renderCvPreview();
    });

    $("btn-save-site").addEventListener("click", () => {
      saveDatabaseFromTab(
        "btn-save-site",
        "Pubblica Sito",
        "Aggiorna impostazioni Sito, Cantiere, Portfolio e Tassonomia",
        "Impostazioni Sito pubblicate! Verifica live avviata...",
        "#archivio",
        "site"
      );
    });

    $("btn-save-cv").addEventListener("click", () => {
      saveDatabaseFromTab(
        "btn-save-cv",
        "Pubblica CV",
        "Aggiorna sezione CV / Info",
        "Impostazioni CV pubblicate! Verifica live avviata...",
        "#cv",
        "cv"
      );
    });

    // Media & Galleria
    const dz = $("img-dropzone");
    dz.addEventListener("click", () => $("img-file-input").click());
    dz.addEventListener("dragover", (e) => { e.preventDefault(); dz.classList.add("is-dragover"); });
    dz.addEventListener("dragleave", () => dz.classList.remove("is-dragover"));
    dz.addEventListener("drop", (e) => {
      e.preventDefault();
      dz.classList.remove("is-dragover");
      handleImageFiles(e.dataTransfer.files);
    });
    $("img-file-input").addEventListener("change", (e) => {
      handleImageFiles(e.target.files);
      e.target.value = "";
    });
    $("btn-add-img-url").addEventListener("click", () => {
      const url = $("img-url-input").value.trim();
      if (!url) return;
      const isVid = AdminMedia ? AdminMedia.isVideo(url) : false;
      state.gallery.push({ url, tipo: isVid ? "video" : "image", caption: "", lat: null, lng: null, needsUpload: false });
      $("img-url-input").value = "";
      renderGalleryUI();
      if (AdminMedia) AdminMedia.renderCoverUI();
      Preview.renderPostPreview(true);
    });
    $("btn-expand-gallery").addEventListener("click", () => {
      const wrap = $("gallery-collapse-wrap");
      wrap.classList.remove("is-collapsed");
      const exp = wrap.classList.toggle("is-expanded");
      $("btn-expand-gallery").textContent = exp ? "Altezza fissa" : "Espandi";
      $("btn-toggle-gallery").textContent = "Riduci";
    });
    $("btn-toggle-gallery").addEventListener("click", () => {
      const wrap = $("gallery-collapse-wrap");
      const col = wrap.classList.toggle("is-collapsed");
      $("btn-toggle-gallery").textContent = col ? "Mostra" : "Riduci";
    });

    // Geocoding
    $("btn-geocode").addEventListener("click", async () => {
      const place = $("p-luogo").value.trim() || $("p-titolo").value.trim();
      if (!place) { showToast("Scrivi prima un luogo", "error"); return; }
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(place)}`);
        const data = await res.json();
        if (!data.length) throw new Error("Luogo non trovato");
        $("p-lat").value = Number(data[0].lat).toFixed(5);
        $("p-lng").value = Number(data[0].lon).toFixed(5);
        showToast(`Coordinate trovate per ${place}`, "ok");
      } catch (err) {
        showToast(err.message || "Errore geocoding", "error");
      }
    });

    // Download
    $("dl-file-input").addEventListener("change", (e) => {
      handleDownloadFiles(e.target.files);
      e.target.value = "";
    });
    $("btn-add-dl-manual").addEventListener("click", () => {
      state.downloads.push({
        titolo: "Nuovo file",
        formato: "PDF",
        url: "https://",
        peso: "File",
        data: $("p-data").value.trim() || Core.todayMMYYYY().mmYYYY,
        needsUpload: false
      });
      renderDownloadsUI();
      Preview.setPostPreviewMode("detail", false);
      Preview.renderPostPreview(true);
    });

    // Azioni post
    $("btn-clear-post").addEventListener("click", () => resetPostForm(false));
    $("btn-cancel-edit").addEventListener("click", () => resetPostForm(false));
    $("btn-publish-post").addEventListener("click", publishPost);
    $("btn-new-from-list").addEventListener("click", () => {
      resetPostForm(true);
      switchTab("editor");
    });
    $("posts-search").addEventListener("input", renderPostsList);
    $("posts-filter-status").addEventListener("change", renderPostsList);

    // Modal GitHub
    const openGhModal = () => {
      const cfg = Core.loadGhConfig();
      $("gh-token").value = cfg.token;
      $("gh-owner").value = cfg.owner;
      $("gh-repo").value = cfg.repo;
      $("gh-branch").value = cfg.branch;
      $("gh-modal").classList.add("is-open");
    };
    $("btn-gh-config").addEventListener("click", openGhModal);
    $("btn-close-gh").addEventListener("click", () => $("gh-modal").classList.remove("is-open"));
    $("gh-modal").addEventListener("click", (e) => {
      if (e.target === $("gh-modal")) $("gh-modal").classList.remove("is-open");
    });
    $("btn-save-gh").addEventListener("click", () => {
      const clean = Core.saveGhConfig({
        token: $("gh-token").value,
        owner: $("gh-owner").value,
        repo: $("gh-repo").value,
        branch: $("gh-branch").value
      });
      $("gh-owner").value = clean.owner;
      $("gh-repo").value = clean.repo;
      $("gh-branch").value = clean.branch;
      $("gh-modal").classList.remove("is-open");
      showToast("Configurazione GitHub salvata", "ok");
    });
    $("btn-test-gh").addEventListener("click", async () => {
      const clean = Core.saveGhConfig({
        token: $("gh-token").value,
        owner: $("gh-owner").value,
        repo: $("gh-repo").value,
        branch: $("gh-branch").value
      });
      $("gh-owner").value = clean.owner;
      $("gh-repo").value = clean.repo;
      $("gh-branch").value = clean.branch;
      try {
        const repo = await Core.ghRequest("");
        showToast(`Connesso a ${repo.full_name}`, "ok");
      } catch (err) {
        showToast(err.message, "error");
      }
    });

    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(() => {
        if ($("view-editor").classList.contains("is-active")) {
          Preview.updateViewportScale($("preview-stage"), $("preview-shell"), $("preview-viewport"), state.pvDevice, $("pv-zoom-badge"));
        }
        if ($("view-site").classList.contains("is-active")) {
          Preview.updateViewportScale($("site-preview-stage"), $("site-preview-shell"), $("site-preview-viewport"), state.spvDevice, $("spv-zoom-badge"));
        }
        if ($("view-cv").classList.contains("is-active")) {
          Preview.updateViewportScale($("cv-preview-stage"), $("cv-preview-shell"), $("cv-preview-viewport"), state.cpvDevice, $("cpv-zoom-badge"));
        }
      });
      ro.observe($("preview-stage"));
      ro.observe($("site-preview-stage"));
      ro.observe($("cv-preview-stage"));
    }
  }

  /* ================= 10. AVVIO ================= */
  buildSelectsAndSwatches();
  Editor.init(() => {
    Preview.setPostPreviewMode("detail", false);
    Preview.renderPostPreview();
  });
  if (AdminMedia) {
    AdminMedia.init({
      compressImageFile,
      onChange: (immediate) => {
        renderGalleryUI();
        Preview.renderPostPreview(immediate);
      }
    });
  }
  if (Notify) Notify.init("btn-notify-toggle");
  bindAllEvents();
  Core.updateGhIndicator();
  resetPostForm(true);
  loadSiteForm();
  renderPostsList();
  renderPinsList();
})();
