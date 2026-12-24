/* ==========================================================================
   GIP-ARC - ADMIN UI: 5 TAB, CANTIERE, NOTIFICHE, TASSONOMIA, PORTFOLIO & CV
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
  const AdminPortfolio = window.AdminPortfolio;
  const Notify = window.AdminNotify;
  const { state, $, esc, showToast } = Core;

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

  /* ================= 1. POPOLAMENTO CONTROLLI & TASSONOMIA DINAMICA ================= */
  function renderModeGrid() {
    const grid = $("mode-grid");
    if (!grid) return;
    const cats = Core.getCategoriesConfig();
    const activeCat = Core.normalizeCatKey(state.mode) || (cats[0] && cats[0].key) || "progetti";
    grid.innerHTML = cats.map((c, idx) => `
      <button type="button" class="mode-btn ${c.key === activeCat ? "is-active" : ""}" data-mode="${esc(c.key)}">
        ${idx + 1}. ${esc(c.label)}
      </button>
    `).join("");
    grid.querySelectorAll(".mode-btn").forEach(btn => {
      btn.addEventListener("click", () => setMode(btn.dataset.mode, true));
    });
  }

  function populateCategorySelect(selectedKey) {
    const sel = $("p-categoria");
    if (!sel) return;
    const cats = Core.getCategoriesConfig();
    const fallbackKey = (cats[0] && cats[0].key) || "progetti";
    sel.innerHTML = cats.map(c => `<option value="${esc(c.key)}">${esc(c.label)}</option>`).join("");
    const normalized = Core.normalizeCatKey(selectedKey);
    const validKey = cats.some(c => c.key === normalized) ? normalized : fallbackKey;
    sel.value = validKey;
  }

  function populateSubtypesSelect(catKey, desiredValue = "") {
    const sel = $("p-sottotipo");
    if (!sel) return;
    const subs = Core.getSubtypesForCat(catKey);
    const cleanDesired = String(desiredValue || "").trim();

    const options = [`<option value="">Nessuna animazione</option>`];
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
    const cats = Core.getCategoriesConfig();
    const fallbackKey = (cats[0] && cats[0].key) || "progetti";
    const rawCat = Core.normalizeCatKey($("p-categoria")?.value);
    const curCat = cats.some(c => c.key === rawCat) ? rawCat : fallbackKey;
    const curSub = ($("p-sottotipo")?.value || "").trim();
    renderModeGrid();
    populateCategorySelect(curCat);
    populateSubtypesSelect(curCat, curSub);
    renderCantiereSectionsUI();
    renderPostsList();
    setDirty("site", true);
    Preview.renderPostPreview(true);
    Preview.renderSitePreview();
    if (Preview.renderPortfolioPreview) Preview.renderPortfolioPreview();
  }

  function refreshFontAndAnimSelects() {
    const Assets = window.GiparcCustomAssets;
    const activeFonts = Assets
      ? Assets.getActiveFonts(state.siteConfig)
      : Core.FONT_STYLES;
    const prevFont = $("p-font") ? $("p-font").value : "";
    const prevFeatFont = $("s-feat-font") ? $("s-feat-font").value : "";
    const fontOptions = activeFonts.map(f => `<option value="${esc(f.id)}">${esc(f.label)}</option>`).join("");
    if ($("p-font")) {
      $("p-font").innerHTML = fontOptions;
      if (prevFont && activeFonts.some(f => f.id === prevFont)) $("p-font").value = prevFont;
    }
    if ($("s-feat-font")) {
      $("s-feat-font").innerHTML = `<option value="">Default (Inter Heavy)</option>${fontOptions}`;
      if (prevFeatFont && activeFonts.some(f => f.id === prevFeatFont)) $("s-feat-font").value = prevFeatFont;
    }

    const activeAnims = Assets
      ? Assets.getActiveAnims(state.siteConfig)
      : (window.KineticCatalog ? window.KineticCatalog.ANIMATIONS : [{ id: "none", label: "Nessuna" }]);
    const prevAnim = $("p-anim") ? $("p-anim").value : "";
    if ($("p-anim")) {
      $("p-anim").innerHTML = activeAnims.map(a => `<option value="${esc(a.id)}">${esc(a.label)}</option>`).join("");
      if (prevAnim && activeAnims.some(a => a.id === prevAnim)) $("p-anim").value = prevAnim;
    }

    if (window.GiparcCustomSelect && window.GiparcCustomSelect.refreshAll) {
      window.GiparcCustomSelect.refreshAll();
    }
  }

  function buildSelectsAndSwatches() {
    if (window.GIPARC_BRAND) {
      window.GIPARC_BRAND.mount("admin-brand-logo");
    }

    const firstCat = (Core.getCategoriesConfig()[0] && Core.getCategoriesConfig()[0].key) || "progetti";
    renderModeGrid();
    populateCategorySelect(firstCat);
    populateSubtypesSelect(firstCat);

    refreshFontAndAnimSelects();

    $("p-stato").innerHTML = Core.STATO_OPTIONS.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join("");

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
        syncSmartTextColorUI(state.color, $("p-text-color")?.value || "");
        setDirty("editor", true);
        Preview.renderPostPreview(true);
      });
    });

    bindSmartTextColorEvents();
    syncSmartTextColorUI(state.color, "");

    $("s-feat-color-grid").innerHTML = Core.KANAL_COLORS.map(c => `
      <button type="button" class="swatch-btn" data-color="${c.id}" title="${c.label}" style="background:${c.hex};"></button>
    `).join("");
    $("s-feat-color-grid").querySelectorAll(".swatch-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        state.siteFeatColor = btn.dataset.color;
        syncColorSwatches("s-feat-color-grid", "s-feat-color-label", state.siteFeatColor);
        setDirty("site", true);
        Preview.renderSitePreview();
      });
    });
  }

  function bindSmartTextColorEvents() {
    const quickRow = $("p-text-quick-row");
    const picker = $("p-text-color-picker");
    if (quickRow && !quickRow.dataset.bound) {
      quickRow.dataset.bound = "1";
      quickRow.querySelectorAll("[data-text-preset]").forEach(btn => {
        btn.addEventListener("click", () => {
          const val = btn.getAttribute("data-text-preset") || "";
          syncSmartTextColorUI(state.color, val);
          setDirty("editor", true);
          Preview.renderPostPreview(true);
        });
      });
    }
    if (picker && !picker.dataset.bound) {
      picker.dataset.bound = "1";
      picker.addEventListener("input", () => {
        syncSmartTextColorUI(state.color, picker.value);
        setDirty("editor", true);
        Preview.renderPostPreview(true);
      });
    }
  }

  function syncSmartTextColorUI(bandColorId, rawHex) {
    const hidden = $("p-text-color");
    const picker = $("p-text-color-picker");
    const badge = $("p-text-contrast-badge");
    const smartWrap = $("p-text-smart-swatches");
    const quickRow = $("p-text-quick-row");
    const cleanHex = /^#[0-9a-fA-F]{6}$/.test(String(rawHex || "").trim())
      ? String(rawHex).trim().toLowerCase()
      : "";

    if (hidden) hidden.value = cleanHex;
    if (picker && cleanHex) picker.value = cleanHex;

    if (quickRow) {
      quickRow.querySelectorAll("[data-text-preset]").forEach(btn => {
        const p = (btn.getAttribute("data-text-preset") || "").toLowerCase();
        btn.classList.toggle("is-active", p === cleanHex);
      });
    }

    const bgHex = Core.getBandHex ? Core.getBandHex(bandColorId) : "#ececec";

    if (badge && Core.getContrastRatio) {
      if (!cleanHex) {
        badge.textContent = "Auto (Kanal)";
        badge.style.background = "";
        badge.style.color = "";
      } else {
        const ratio = Core.getContrastRatio(bgHex, cleanHex);
        const rStr = ratio.toFixed(1);
        if (ratio >= 7) {
          badge.textContent = `${rStr}:1 · AAA · Ottimo`;
          badge.style.background = "#e6f5ea";
          badge.style.color = "#13652e";
        } else if (ratio >= 4.5) {
          badge.textContent = `${rStr}:1 · AA · Leggibile`;
          badge.style.background = "#edf6e8";
          badge.style.color = "#285e1e";
        } else if (ratio >= 3) {
          badge.textContent = `${rStr}:1 · AA Large`;
          badge.style.background = "#fef4dc";
          badge.style.color = "#8c5b00";
        } else {
          badge.textContent = `${rStr}:1 · Contrasto basso`;
          badge.style.background = "#fdeaea";
          badge.style.color = "#a32121";
        }
      }
    }

    if (smartWrap && Core.generateSmartTextPalette) {
      const palette = Core.generateSmartTextPalette(bandColorId);
      smartWrap.innerHTML = palette.map(p => {
        const active = cleanHex === p.hex.toLowerCase();
        return `
          <button type="button" class="adm-btn is-sm ${active ? "is-active" : ""}" data-smart-hex="${p.hex}" title="${esc(p.label)} (${p.ratio.toFixed(1)}:1)" style="display:inline-flex;align-items:center;gap:6px;padding:4px 9px;">
            <span style="width:14px;height:14px;border-radius:50%;background:${p.hex};border:1px solid rgba(0,0,0,0.22);display:inline-block;flex-shrink:0;"></span>
            <span>${esc(p.label)}</span>
          </button>
        `;
      }).join("");

      smartWrap.querySelectorAll("[data-smart-hex]").forEach(btn => {
        btn.addEventListener("click", () => {
          const hex = btn.getAttribute("data-smart-hex") || "";
          syncSmartTextColorUI(state.color, hex);
          setDirty("editor", true);
          Preview.renderPostPreview(true);
        });
      });
    }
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
      setDirty("editor", true);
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
      portfolio: "pf-dirty-pill"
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
    } else if (subId === "cv") {
      setSitePreviewMode("cv", true);
    } else {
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
      if (viewId === "view-portfolio" && Preview.renderPortfolioPreview) Preview.renderPortfolioPreview();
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

  /* ================= 2. FOTO, QUALITÀ ALTA NITIDEZZA, EXIF GPS & DRAG-DROP ================= */
  async function compressImageFile(file, presetOverride) {
    const presetKey = presetOverride || $("p-img-quality")?.value || "standard";
    const { maxDim, q } = Core.QUALITY_PRESETS[presetKey] || Core.QUALITY_PRESETS.standard;
    const isPng = file.type === "image/png";

    const srcUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = srcUrl;
      });

      let { width, height } = img;
      if (maxDim && (width > maxDim || height > maxDim)) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, width, height);

      const outMime = isPng ? "image/png" : "image/jpeg";
      const blob = await new Promise(resolve => canvas.toBlob(resolve, outMime, isPng ? undefined : q));
      const previewUrl = URL.createObjectURL(blob);
      const ext = isPng ? "png" : "jpg";
      const baseName = Core.safeFileName(file.name.replace(/\.[^.]+$/, "")) || "foto";
      const uniq = Math.random().toString(36).slice(2, 6);

      return {
        previewUrl,
        _objUrl: previewUrl,
        blob,
        contentType: outMime,
        filename: `${baseName}-${uniq}.${ext}`
      };
    } finally {
      try { URL.revokeObjectURL(srcUrl); } catch (_) {}
    }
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
        const objUrl = URL.createObjectURL(file);
        const safe = Core.safeFileName(file.name);
        state.gallery.push({
          url: objUrl,
          _objUrl: objUrl,
          tipo: "video",
          caption: "",
          lat: null,
          lng: null,
          needsUpload: true,
          blob: file,
          contentType: file.type || "video/mp4",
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
        _objUrl: processed._objUrl,
        tipo: "image",
        caption: "",
        lat: gps ? gps.lat : null,
        lng: gps ? gps.lng : null,
        needsUpload: true,
        blob: processed.blob,
        contentType: processed.contentType,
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

    list.innerHTML = state.gallery.map((g, idx) => {
      const isVid = AdminMedia ? AdminMedia.isVideo(g.url, g.tipo) : false;
      return `
        <div class="adm-photo-card" draggable="true" data-gidx="${idx}">
          <div class="adm-photo-thumb">
            ${isVid
              ? `<video src="${esc(g.url)}" muted playsinline preload="metadata"></video><span class="photo-badge-cover">▶ VIDEO</span>`
              : `<img src="${esc(g.url)}" alt="">`}
            ${Number.isFinite(g.lat) ? `<span class="photo-badge-gps">GPS</span>` : ""}
          </div>
          <div class="adm-photo-body">
            <input type="text" class="adm-input" autocomplete="off" style="padding:5px 8px;font-size:0.76rem;" data-cap-idx="${idx}" value="${esc(g.caption)}" placeholder="Didascalia...">
            <div class="adm-photo-actions">
              <div style="display:flex;gap:4px;">
                <button type="button" class="adm-btn is-sm" data-gal-left="${idx}" ${idx === 0 ? "disabled" : ""} title="Sposta prima">←</button>
                <button type="button" class="adm-btn is-sm" data-gal-right="${idx}" ${idx === state.gallery.length - 1 ? "disabled" : ""} title="Sposta dopo">→</button>
              </div>
              <button type="button" class="adm-btn is-sm is-danger" data-del-img="${idx}" title="Rimuovi elemento">✕</button>
            </div>
          </div>
        </div>
      `;
    }).join("");

    list.querySelectorAll("[data-cap-idx]").forEach(inp => {
      inp.addEventListener("input", (e) => {
        state.gallery[Number(inp.dataset.capIdx)].caption = e.target.value;
        setDirty("editor", true);
        Preview.renderPostPreview();
      });
    });

    list.querySelectorAll("[data-gal-left]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.galLeft);
        if (i <= 0) return;
        [state.gallery[i - 1], state.gallery[i]] = [state.gallery[i], state.gallery[i - 1]];
        setDirty("editor", true);
        renderGalleryUI();
        Preview.renderPostPreview(true);
      });
    });

    list.querySelectorAll("[data-gal-right]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.galRight);
        if (i >= state.gallery.length - 1) return;
        [state.gallery[i], state.gallery[i + 1]] = [state.gallery[i + 1], state.gallery[i]];
        setDirty("editor", true);
        renderGalleryUI();
        Preview.renderPostPreview(true);
      });
    });

    list.querySelectorAll("[data-del-img]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.delImg);
        state.gallery.splice(i, 1);
        setDirty("editor", true);
        renderGalleryUI();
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
        setDirty("editor", true);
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
      if (AdminMedia && !AdminMedia.checkFileWeight(file, `File "${file.name}"`)) continue;
      const safeName = Core.safeFileName(file.name);
      state.downloads.push({
        titolo: Core.cleanFileTitle(file.name),
        formato: Core.extractExt(file.name),
        url: `(verrà caricato su Cloudflare R2: ${safeName})`,
        peso: Core.formatBytes(file.size),
        data: $("p-data").value.trim() || Core.todayMMYYYY().mmYYYY,
        needsUpload: true,
        blob: file,
        contentType: file.type || "application/octet-stream",
        filename: `${Math.random().toString(36).slice(2, 6)}-${safeName}`
      });
    }
    renderDownloadsUI();
    Preview.setPostPreviewMode("detail", false);
    Preview.renderPostPreview(true);
  }

  /* ================= 4. MODALITÀ DINAMICHE, FORM & PUBBLICAZIONE ================= */
  function setMode(modeOrCatKey, applyDefaultCat = false) {
    const cats = Core.getCategoriesConfig();
    const fallbackKey = (cats[0] && cats[0].key) || "progetti";
    const norm = Core.normalizeCatKey(modeOrCatKey);
    const catKey = cats.some(c => c.key === norm) ? norm : fallbackKey;

    state.mode = catKey;
    const grid = $("mode-grid");
    if (grid) {
      grid.querySelectorAll(".mode-btn").forEach(b => {
        b.classList.toggle("is-active", b.dataset.mode === catKey);
      });
    }
    if (applyDefaultCat) {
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
    $("p-titolo").value = "";
    $("p-no-translate").checked = false;
    $("p-sottotitolo").value = "";
    $("p-data").value = mmYYYY;
    $("p-anno").value = year;
    $("p-stato").value = "Completato";
    $("p-tema").value = "";
    if ($("p-valutazione")) $("p-valutazione").value = "";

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
    syncSmartTextColorUI(state.color, "");
    syncEditingContextUI();
    renderGalleryUI();
    renderDownloadsUI();
    if (AdminMedia) {
      AdminMedia.renderAll();
      AdminMedia.syncFoldPanels();
    }
    switchEditorSubtab("content");
    const firstCat = (Core.getCategoriesConfig()[0] && Core.getCategoriesConfig()[0].key) || "progetti";
    setMode(firstCat, true);
    setDirty("editor", false);
  }

  function loadPostIntoEditor(item) {
    state.isEditingExisting = true;
    const tax = Core.resolveTaxonomy(item);

    $("p-id").value = item.id || "";
    $("p-bozza").checked = Boolean(item.bozza);
    $("p-titolo").value = item.titolo || "";
    $("p-no-translate").checked = Boolean(item.nonTradurreTitolo);
    $("p-sottotitolo").value = item.sottotitolo || "";
    $("p-data").value = item.data || Core.todayMMYYYY().mmYYYY;
    $("p-anno").value = item.anno || Core.extractYearFromDate(item.data) || Core.todayMMYYYY().year;
    $("p-stato").value = Core.normalizeStato(item.stato);

    populateCategorySelect(tax.catKey);
    populateSubtypesSelect(tax.catKey, tax.sottotipo);
    $("p-tema").value = item.tema || "";
    if ($("p-valutazione")) {
      $("p-valutazione").value = (typeof item.valutazione === "number" && Number.isFinite(item.valutazione))
        ? String(item.valutazione)
        : "";
    }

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
    syncSmartTextColorUI(state.color, item.coloreTesto || "");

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

    syncEditingContextUI(item.titolo);
    renderGalleryUI();
    renderDownloadsUI();
    if (AdminMedia) {
      AdminMedia.renderAll();
      AdminMedia.syncFoldPanels();
    }
    switchEditorSubtab("content");
    setMode(tax.catKey, false);
    setDirty("editor", false);
    switchTab("editor");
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
    btn.textContent = "Caricamento...";

    try {
      const postId = $("p-id").value.trim() || Core.slugify(title);
      $("p-id").value = postId;

      const prevPost = state.archivio.find(x => x.id === postId) || null;
      const oldKeys = prevPost ? Core.extractR2KeysFromObject(prevPost) : [];

      // Raccoglie TUTTI i file da caricare (Galleria + Cover/Video/Tavole/Book + Download) in un unico batch parallelo
      const tasks = [];

      (state.gallery || []).forEach(g => {
        if (!g.needsUpload || (!g.blob && !g.base64)) return;
        tasks.push({
          key: `media/posts/${postId}/${g.filename}`,
          blob: g.blob,
          base64: g.base64,
          contentType: g.contentType || (g.tipo === "video" ? "video/mp4" : "image/jpeg"),
          onDone: (url) => {
            if (g._objUrl) { try { URL.revokeObjectURL(g._objUrl); } catch (_) {} delete g._objUrl; }
            g.url = url;
            g.needsUpload = false;
            delete g.blob;
            delete g.base64;
          }
        });
      });

      if (AdminMedia && AdminMedia.collectPendingUploadTasks) {
        tasks.push(...AdminMedia.collectPendingUploadTasks(postId));
      }

      (state.downloads || []).forEach(d => {
        if (!d.needsUpload || (!d.blob && !d.base64)) return;
        tasks.push({
          key: `media/files/posts/${postId}/${d.filename}`,
          blob: d.blob,
          base64: d.base64,
          contentType: d.contentType || "application/octet-stream",
          onDone: (url) => {
            d.url = url;
            d.needsUpload = false;
            delete d.blob;
            delete d.base64;
          }
        });
      });

      if (tasks.length) {
        Core.startOperation({
          title: `Preparazione e upload di ${tasks.length} file...`,
          detail: `Post "${title}" · invio parallelo su Cloudflare R2`,
          percent: 12,
          step: 1,
          openUrl: `${Core.SITE_PUBLIC_URL}#item/${postId}`
        });
        await Core.r2UploadBatch(tasks, {
          concurrency: 6,
          onProgress: (done, total) => {
            btn.textContent = `Upload ${done}/${total}...`;
          }
        });
      } else {
        Core.startOperation({
          title: `${prevPost ? "Aggiornamento" : "Pubblicazione"} "${title}"...`,
          detail: "Preparazione dati scheda e controllo collegamenti",
          percent: 25,
          step: 1,
          openUrl: `${Core.SITE_PUBLIC_URL}#item/${postId}`
        });
      }

      const postObj = Core.collectPostFromForm();
      postObj.id = postId;
      postObj.titolo = title;

      const idx = state.archivio.findIndex(x => x.id === postId);
      if (idx >= 0) state.archivio[idx] = postObj;
      else state.archivio.unshift(postObj);

      // Calcola eventuali media rimossi o sostituiti rispetto alla versione precedente del post
      const newKeysSet = new Set(Core.extractR2KeysFromObject(postObj));
      const deleteKeys = oldKeys.filter(k => !newKeysSet.has(k));

      // Aggiorna i pin Mappamondo prima del salvataggio atomico unico
      const linkArchivio = `#item/${postId}`;
      state.viaggiPins = state.viaggiPins.filter(p => !(p.linkArchivio || "").includes(postId));

      if ($("p-globe-enabled").checked && !postObj.bozza) {
        const fallbackLat = parseFloat($("p-lat").value.replace(",", "."));
        const fallbackLng = parseFloat($("p-lng").value.replace(",", "."));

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
        }
      }

      btn.textContent = "Pubblicazione...";
      const saveRes = await Core.r2SaveContent({
        deleteKeys,
        openUrl: postObj.bozza ? `${Core.SITE_PUBLIC_URL}#archivio` : `${Core.SITE_PUBLIC_URL}#item/${postId}`,
        actionMeta: {
          type: prevPost ? "edit" : "publish",
          label: postObj.bozza ? `Bozza salvata: ${title}` : `${prevPost ? "Modificato" : "Pubblicato"}: ${title}`,
          detail: tasks.length ? `${tasks.length} nuovi file caricati` : " Scheda aggiornata",
          stepLabel: `Salvataggio "${title}" su Cloudflare...`
        }
      });

      state.isEditingExisting = true;
      setDirty("editor", false);
      syncEditingContextUI(title);
      renderPostsList();
      renderPinsList();
      populateFeaturedSelect();
      if (Taxonomy) Taxonomy.syncTagDatalist();
      renderGalleryUI();
      renderDownloadsUI();
      if (AdminMedia) AdminMedia.renderAll();

      const cleanedMsg = saveRes.deletedCount ? ` (${saveRes.deletedCount} file vecchi rimossi)` : "";
      showToast(
        postObj.bozza
          ? `Bozza salvata e verificata!${cleanedMsg}`
          : `Ufficialmente online: "${title}" è sul sito!${cleanedMsg}`,
        "ok"
      );

      if (Notify) {
        Notify.notifyLiveSuccess({
          label: postObj.bozza ? `${title} (bozza)` : title,
          hashRoute: postObj.bozza ? "#archivio" : `#item/${postId}`
        });
      }
    } catch (err) {
      console.error(err);
      if (Notify && Notify.playNotificationSound) Notify.playNotificationSound("error");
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
        if (!it || !confirm(`Eliminare definitivamente "${it.titolo}" e TUTTI i suoi file media da Cloudflare R2?`)) return;

        const prevArchivio = state.archivio.slice();
        const prevPins = state.viaggiPins.slice();
        const deleteKeys = Core.extractR2KeysFromObject(it);

        state.archivio = state.archivio.filter(x => x.id !== id);
        state.viaggiPins = state.viaggiPins.filter(p => !(p.linkArchivio || "").includes(id));

        btn.disabled = true;
        btn.textContent = "Elimino...";
        Core.startOperation({
          title: `Eliminazione "${it.titolo}"...`,
          detail: deleteKeys.length ? `Rimozione post e di ${deleteKeys.length} file media da Cloudflare R2` : "Rimozione post dall'archivio",
          percent: 32,
          step: 3,
          openUrl: `${Core.SITE_PUBLIC_URL}#archivio`
        });
        try {
          const saveRes = await Core.r2SaveContent({
            deleteKeys,
            openUrl: `${Core.SITE_PUBLIC_URL}#archivio`,
            actionMeta: {
              type: "delete",
              label: `Eliminato post: ${it.titolo}`,
              detail: deleteKeys.length ? `${deleteKeys.length} file media rimossi` : "Scheda rimossa",
              stepLabel: `Rimozione "${it.titolo}" e pulizia R2...`
            }
          });
          postsOrderSnapshot = null;
          if ($("posts-order-bar")) $("posts-order-bar").classList.add("is-hidden");
          if ($("p-id")?.value === id) resetPostForm(true);
          renderPostsList();
          renderPinsList();
          populateFeaturedSelect();
          const freed = saveRes.deletedCount ? ` (${saveRes.deletedCount} media eliminati da R2)` : "";
          showToast(`Post eliminato e sito aggiornato${freed}`, "ok");
          if (Notify) {
            Notify.notifyLiveSuccess({
              label: `Eliminato: ${it.titolo}`,
              hashRoute: "#archivio"
            });
          }
        } catch (err) {
          state.archivio = prevArchivio;
          state.viaggiPins = prevPins;
          if (Notify && Notify.playNotificationSound) Notify.playNotificationSound("error");
          showToast(err.message, "error");
        } finally {
          btn.disabled = false;
          btn.textContent = "Elimina";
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
    const defs = (window.GiparcCantiere && window.GiparcCantiere.getDynamicSections)
      ? window.GiparcCantiere.getDynamicSections(state.siteConfig)
      : FALLBACK_CANTIERE_SECTIONS;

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
        setDirty("site", true);
        Preview.renderSitePreview();
        if (Preview.renderPortfolioPreview) Preview.renderPortfolioPreview();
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

  function loadSiteForm() {
    const cfg = state.siteConfig || {};
    const cv = state.cvData || {};
    const nav = { ...Core.DEFAULT_NAV_LABELS, ...(cfg.navLabels || {}) };
    const cCfg = Core.getCantiereConfig();

    // Cantiere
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

    if ($("s-nav-archivio")) $("s-nav-archivio").value = nav.archivio;
    if ($("s-nav-wip")) $("s-nav-wip").value = nav.wip;
    if ($("s-nav-portfolio")) $("s-nav-portfolio").value = nav.portfolio;
    if ($("s-nav-cv")) $("s-nav-cv").value = nav.cv;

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

    if (Taxonomy) {
      Taxonomy.init("taxonomy-manager-mount", syncEditorTaxonomyFromConfig, "navbar-categories-mount");
    }

    if (AdminGeko) {
      AdminGeko.init("geko-manager-mount", () => {
        setDirty("site", true);
        Preview.renderSitePreview();
      });
    }

    if (window.AdminLibraries) {
      window.AdminLibraries.init("libraries-manager-mount", () => {
        refreshFontAndAnimSelects();
        setDirty("site", true);
        Preview.renderPostPreview(true);
        Preview.renderSitePreview();
      });
    }

    // Sotto-tab CV / Info integrata in Sito
    $("s-cv-attivo").checked = cfg.cvAttivo === true;
    $("cv-intro").value = cv.intro_it || cv.intro || "";
    $("cv-pdf-url").value = (cv.pdfUrl && cv.pdfUrl !== "#") ? cv.pdfUrl : "";
    $("cv-pdf-data").value = cv.pdfData || "12.2026";
    $("cv-pdf-peso").value = cv.pdfPeso || "PDF";

    if (!Array.isArray(state.cvData.sezioni)) state.cvData.sezioni = [];
    renderCvSectionsUI();

    if (AdminPortfolio && AdminPortfolio.loadForm) {
      AdminPortfolio.loadForm();
    }

    Preview.renderSitePreview();
    if (Preview.renderPortfolioPreview) Preview.renderPortfolioPreview();
    setDirty("site", false);
    setDirty("portfolio", false);
  }

  /* ================= 7. SOTTO-TAB CV / INFO (DENTRO SITO) & SALVATAGGIO ================= */
  function renderCvSectionsUI() {
    const wrap = $("cv-sections-list");
    if (!wrap) return;
    const secs = state.cvData.sezioni || [];
    wrap.innerHTML = secs.map((sec, sIdx) => `
      <div style="border:1px solid #e0e0dc;border-radius:12px;padding:10px;background:#fafaf8;display:flex;flex-direction:column;gap:8px;">
        <div style="display:flex;gap:8px;align-items:center;">
          <input type="text" class="adm-input" autocomplete="off" data-cv-sec-title="${sIdx}" value="${esc(sec.titolo_it || sec.titolo || "")}" placeholder="Titolo sezione (es. Formazione)">
          <button type="button" class="adm-btn is-sm is-danger" data-cv-sec-del="${sIdx}" title="Elimina sezione">✕</button>
        </div>
        ${(sec.righe || []).map((r, rIdx) => `
          <div style="display:grid;grid-template-columns:110px 1fr auto;gap:6px;">
            <input type="text" class="adm-input" autocomplete="off" style="padding:6px 8px;font-size:0.78rem;" data-cv-r-l="${sIdx}:${rIdx}" value="${esc(r.sinistra || "")}" placeholder="2023-2026">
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
        setDirty("site", true);
        setSitePreviewMode("cv", true);
      });
    });
    wrap.querySelectorAll("[data-cv-sec-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.cvSecDel);
        const secTitle = state.cvData.sezioni[idx]?.titolo_it || "questa sezione";
        if (!confirm(`Eliminare la sezione "${secTitle}" dal CV?`)) return;
        state.cvData.sezioni.splice(idx, 1);
        setDirty("site", true);
        renderCvSectionsUI();
        setSitePreviewMode("cv", true);
      });
    });
    wrap.querySelectorAll("[data-cv-r-l]").forEach(inp => {
      inp.addEventListener("input", () => {
        const [s, r] = inp.dataset.cvRL.split(":").map(Number);
        state.cvData.sezioni[s].righe[r].sinistra = inp.value;
        setDirty("site", true);
        setSitePreviewMode("cv", true);
      });
    });
    wrap.querySelectorAll("[data-cv-r-r]").forEach(inp => {
      inp.addEventListener("input", () => {
        const [s, r] = inp.dataset.cvRR.split(":").map(Number);
        state.cvData.sezioni[s].righe[r].destra_it = inp.value;
        setDirty("site", true);
        setSitePreviewMode("cv", true);
      });
    });
    wrap.querySelectorAll("[data-cv-r-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        const [s, r] = btn.dataset.cvRDel.split(":").map(Number);
        state.cvData.sezioni[s].righe.splice(r, 1);
        setDirty("site", true);
        renderCvSectionsUI();
        setSitePreviewMode("cv", true);
      });
    });
    wrap.querySelectorAll("[data-cv-r-add]").forEach(btn => {
      btn.addEventListener("click", () => {
        const s = Number(btn.dataset.cvRAdd);
        state.cvData.sezioni[s].righe = state.cvData.sezioni[s].righe || [];
        state.cvData.sezioni[s].righe.push({ sinistra: "", destra_it: "" });
        setDirty("site", true);
        renderCvSectionsUI();
        setSitePreviewMode("cv", true);
      });
    });
  }

  async function saveDatabaseFromTab(btnId, idleLabel, commitMsg, okMsg, hashRoute = "#archivio", dirtyScope = "") {
    const btn = $(btnId);
    if (!btn) return;
    btn.disabled = true;
    btn.textContent = "Pubblicazione...";
    Core.startOperation({
      title: `Aggiornamento ${commitMsg}...`,
      detail: "Preparazione impostazioni Sito e Curriculum",
      percent: 24,
      step: 1,
      openUrl: `${Core.SITE_PUBLIC_URL}${hashRoute}`
    });
    try {
      state.siteConfig = Core.collectSiteConfigFromForm();
      state.cvData.intro_it = $("cv-intro").value.trim();
      state.cvData.pdfUrl = $("cv-pdf-url").value.trim();
      state.cvData.pdfData = $("cv-pdf-data").value.trim();
      state.cvData.pdfPeso = $("cv-pdf-peso").value.trim();

      await Core.r2SaveContent({
        openUrl: `${Core.SITE_PUBLIC_URL}${hashRoute}`,
        actionMeta: {
          type: "site",
          label: commitMsg || "Impostazioni Sito e CV",
          detail: okMsg,
          stepLabel: "Salvataggio impostazioni Sito su Cloudflare..."
        }
      });
      if (dirtyScope) setDirty(dirtyScope, false);
      showToast(`${okMsg} · Ufficialmente online!`, "ok");

      if (Notify) {
        Notify.notifyLiveSuccess({
          label: commitMsg,
          hashRoute
        });
      }
    } catch (err) {
      if (Notify && Notify.playNotificationSound) Notify.playNotificationSound("error");
      showToast(err.message || "Errore salvataggio", "error");
    } finally {
      btn.disabled = false;
      btn.textContent = idleLabel;
    }
  }

  async function savePortfolioFromTab() {
    const btn = $("btn-save-portfolio");
    if (!btn) return;
    btn.disabled = true;
    btn.textContent = "Pubblicazione...";
    Core.startOperation({
      title: "Preparazione Portfolio Book...",
      detail: "Controllo file PDF / tavole ad alta risoluzione",
      percent: 14,
      step: 1,
      openUrl: `${Core.SITE_PUBLIC_URL}#portfolio`
    });
    try {
      if (AdminPortfolio) {
        AdminPortfolio.syncFromInputs();
        await AdminPortfolio.uploadPendingPortfolioAssets(showToast);
      }
      state.siteConfig = Core.collectSiteConfigFromForm();
      state.cvData.intro_it = $("cv-intro").value.trim();
      state.cvData.pdfUrl = $("cv-pdf-url").value.trim();
      state.cvData.pdfData = $("cv-pdf-data").value.trim();
      state.cvData.pdfPeso = $("cv-pdf-peso").value.trim();

      const deleteKeys = AdminPortfolio && AdminPortfolio.getRemovedR2Keys
        ? AdminPortfolio.getRemovedR2Keys()
        : [];

      const saveRes = await Core.r2SaveContent({
        deleteKeys,
        openUrl: `${Core.SITE_PUBLIC_URL}#portfolio`,
        actionMeta: {
          type: "portfolio",
          label: "Pubblicazione Portfolio Book",
          detail: state.siteConfig.portfolioAttivo ? "Portfolio attivo sul sito" : "Portfolio salvato (in allestimento)",
          stepLabel: "Salvataggio Portfolio Book su Cloudflare..."
        }
      });
      if (AdminPortfolio && AdminPortfolio.captureSavedSnapshot) {
        AdminPortfolio.captureSavedSnapshot();
      }
      setDirty("portfolio", false);
      if (Preview.renderPortfolioPreview) Preview.renderPortfolioPreview();

      const cleanedMsg = saveRes.deletedCount ? ` (${saveRes.deletedCount} vecchi file eliminati da R2)` : "";
      showToast(`Portfolio ufficialmente online!${cleanedMsg}`, "ok");

      if (Notify) {
        Notify.notifyLiveSuccess({
          label: "Portfolio Book",
          hashRoute: "#portfolio"
        });
      }
    } catch (err) {
      console.error(err);
      if (Notify && Notify.playNotificationSound) Notify.playNotificationSound("error");
      showToast(err.message || "Errore durante la pubblicazione del Portfolio", "error");
    } finally {
      btn.disabled = false;
      btn.textContent = "Pubblica Portfolio";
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
        const prevPins = state.viaggiPins.slice();
        const removedLabel = state.viaggiPins[i]?.viaggio || state.viaggiPins[i]?.citta || "Pin";
        state.viaggiPins.splice(i, 1);
        Core.startOperation({
          title: `Rimozione luogo "${removedLabel}"...`,
          detail: "Aggiornamento coordinate Mappamondo 3D",
          percent: 35,
          step: 3,
          openUrl: `${Core.SITE_PUBLIC_URL}mappamondo.html`
        });
        try {
          await Core.r2SaveContent({
            openUrl: `${Core.SITE_PUBLIC_URL}mappamondo.html`,
            actionMeta: {
              type: "pins",
              label: `Rimosso pin Mappamondo: ${removedLabel}`,
              detail: `${state.viaggiPins.length} pin attivi`,
              stepLabel: "Salvataggio Mappamondo 3D..."
            }
          });
          renderPinsList();
          showToast("Luogo rimosso dal Mappamondo 3D · Online!", "ok");
          if (Notify) {
            Notify.notifyLiveSuccess({
              label: "Aggiornamento Pin Mappamondo",
              openUrl: `${Core.SITE_PUBLIC_URL}mappamondo.html`
            });
          }
        } catch (err) {
          state.viaggiPins = prevPins;
          if (Notify && Notify.playNotificationSound) Notify.playNotificationSound("error");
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
    if (tabId === "dashboard" && window.AdminDashboard) {
      window.AdminDashboard.onTabOpen();
    }
    if (tabId === "editor") Preview.renderPostPreview(true);
    if (tabId === "posts") renderPostsList();
    if (tabId === "site") {
      populateFeaturedSelect();
      Preview.renderSitePreview();
    }
    if (tabId === "portfolio" && Preview.renderPortfolioPreview) {
      Preview.renderPortfolioPreview();
    }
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
    const pfLeft = document.querySelector("#view-portfolio .ws-left");
    if (pfLeft) {
      pfLeft.addEventListener("input", () => setDirty("portfolio", true));
      pfLeft.addEventListener("change", () => setDirty("portfolio", true));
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
        Core.startOperation({
          title: "Aggiornamento ordine post...",
          detail: "Riordino indice Archivio e categorie",
          percent: 30,
          step: 3,
          openUrl: `${Core.SITE_PUBLIC_URL}#archivio`
        });
        try {
          await Core.r2SaveContent({
            openUrl: `${Core.SITE_PUBLIC_URL}#archivio`,
            actionMeta: {
              type: "order",
              label: "Aggiornato ordine dei post in Archivio",
              detail: `${state.archivio.length} post ordinati`,
              stepLabel: "Salvataggio nuovo ordine su Cloudflare..."
            }
          });
          postsOrderSnapshot = null;
          if ($("posts-order-bar")) $("posts-order-bar").classList.add("is-hidden");
          showToast("Nuovo ordine ufficialmente online!", "ok");
          if (Notify) {
            Notify.notifyLiveSuccess({
              label: "Nuovo ordine archivio",
              hashRoute: "#archivio"
            });
          }
        } catch (err) {
          if (Notify && Notify.playNotificationSound) Notify.playNotificationSound("error");
          showToast(err.message || "Errore salvataggio ordine", "error");
        } finally {
          btnSaveOrder.disabled = false;
          btnSaveOrder.textContent = "Pubblica nuovo ordine";
        }
      });
    }

    $("editor-subtabs").querySelectorAll(".subtab-btn").forEach(btn => {
      btn.addEventListener("click", () => switchEditorSubtab(btn.dataset.subtab));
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
      const cats = Core.getCategoriesConfig();
      const fallbackKey = (cats[0] && cats[0].key) || "progetti";
      const catKey = Core.normalizeCatKey(e.target.value) || fallbackKey;
      populateSubtypesSelect(catKey);
      state.mode = catKey;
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
      "p-titolo", "p-no-translate", "p-sottotitolo", "p-anno", "p-stato", "p-tema", "p-valutazione",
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

    // Switch anteprima Sito (Home / CV / Cantiere)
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

    // Switch anteprima Portfolio Book
    const ppvSwitch = $("ppv-device-switch");
    if (ppvSwitch) {
      ppvSwitch.querySelectorAll("[data-ppv-device]").forEach(btn => {
        btn.addEventListener("click", () => {
          state.ppvDevice = btn.dataset.ppvDevice;
          ppvSwitch.querySelectorAll(".seg-btn").forEach(b => b.classList.toggle("is-active", b === btn));
          if (Preview.renderPortfolioPreview) Preview.renderPortfolioPreview();
        });
      });
    }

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

    $("s-feat-height").addEventListener("input", () => Preview.patchSiteSliderVars());

    [
      "s-nome", "s-citta", "s-email", "s-hero-eyebrow", "s-footer-left", "s-footer-right", "s-intro",
      "s-nav-archivio", "s-nav-wip", "s-nav-portfolio", "s-nav-cv",
      "s-feat-id", "s-feat-label", "s-feat-layout", "s-feat-font", "s-feat-ratio", "s-feat-abstract"
    ].forEach(id => {
      const el = $(id);
      if (!el) return;
      el.addEventListener("input", () => Preview.renderSitePreview());
      el.addEventListener("change", () => Preview.renderSitePreview());
    });

    ["s-cv-attivo", "cv-intro", "cv-pdf-url", "cv-pdf-data", "cv-pdf-peso"].forEach(id => {
      const el = $(id);
      if (!el) return;
      el.addEventListener("input", () => setSitePreviewMode("cv", true));
      el.addEventListener("change", () => setSitePreviewMode("cv", true));
    });

    $("btn-add-cv-sec").addEventListener("click", () => {
      state.cvData.sezioni.push({ titolo_it: "Nuova sezione", righe: [{ sinistra: "2026", destra_it: "" }] });
      setDirty("site", true);
      renderCvSectionsUI();
      setSitePreviewMode("cv", true);
    });

    $("btn-save-site").addEventListener("click", () => {
      saveDatabaseFromTab(
        "btn-save-site",
        "Pubblica Sito",
        "Aggiorna impostazioni Sito, CV / Info, Cantiere e Tassonomia",
        "Impostazioni Sito e CV pubblicate! Verifica live avviata...",
        "#archivio",
        "site"
      );
    });

    if ($("btn-save-portfolio")) {
      $("btn-save-portfolio").addEventListener("click", savePortfolioFromTab);
    }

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
      setDirty("editor", true);
      renderGalleryUI();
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
        titolo: "Materiale progetto (OneDrive)",
        formato: "ZIP",
        url: "https://1drv.ms/",
        peso: "OneDrive",
        data: $("p-data").value.trim() || Core.todayMMYYYY().mmYYYY,
        needsUpload: false
      });
      setDirty("editor", true);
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

    // Modal Connessione Cloudflare R2 & Spazio Archiviazione
    const openCloudModal = () => {
      const cfg = Core.loadCloudConfig();
      if ($("cf-admin-key")) $("cf-admin-key").value = cfg.key;
      if ($("cf-api-url")) $("cf-api-url").value = cfg.apiUrl;
      $("gh-modal").classList.add("is-open");
      if (cfg.key) {
        Core.r2Ping().catch(() => {});
      }
    };
    $("btn-gh-config").addEventListener("click", openCloudModal);
    $("btn-close-gh").addEventListener("click", () => $("gh-modal").classList.remove("is-open"));
    $("gh-modal").addEventListener("click", (e) => {
      if (e.target === $("gh-modal")) $("gh-modal").classList.remove("is-open");
    });
    $("btn-save-gh").addEventListener("click", async () => {
      const clean = Core.saveCloudConfig({
        key: $("cf-admin-key")?.value || "",
        apiUrl: $("cf-api-url")?.value || Core.DEFAULT_R2_API
      });
      if ($("cf-api-url")) $("cf-api-url").value = clean.apiUrl;
      $("gh-modal").classList.remove("is-open");
      showToast("Chiave Cloudflare salvata", "ok");
      if (clean.key) {
        try {
          await Core.r2Ping();
          if (window.AdminDashboard) window.AdminDashboard.refreshQuiet();
        } catch (err) {
          showToast(err.message, "error");
        }
      } else if (window.AdminDashboard) {
        window.AdminDashboard.refreshQuiet();
      }
    });
    $("btn-test-gh").addEventListener("click", async () => {
      const clean = Core.saveCloudConfig({
        key: $("cf-admin-key")?.value || "",
        apiUrl: $("cf-api-url")?.value || Core.DEFAULT_R2_API
      });
      if ($("cf-api-url")) $("cf-api-url").value = clean.apiUrl;
      try {
        const res = await Core.r2Ping();
        if (Notify && Notify.playNotificationSound) Notify.playNotificationSound("ok");
        showToast(`Connesso a Cloudflare R2 (${Core.formatBytes(res.storage?.totalBytes || 0)} usati su 10 GB)`, "ok");
        if (window.AdminDashboard) window.AdminDashboard.refreshQuiet();
      } catch (err) {
        if (Notify && Notify.playNotificationSound) Notify.playNotificationSound("error");
        showToast(err.message, "error");
      }
    });
    $("btn-r2-cleanup")?.addEventListener("click", async () => {
      if (!confirm("Scansionare Cloudflare R2 ed eliminare tutti i file media orfani non più usati da nessun post o dal Portfolio?")) return;
      const btn = $("btn-r2-cleanup");
      btn.disabled = true;
      btn.textContent = "Pulizia...";
      try {
        const res = await Core.r2CleanupOrphans();
        if (Notify && Notify.playNotificationSound) Notify.playNotificationSound("ok");
        showToast(
          res.deletedCount > 0
            ? `Puliti ${res.deletedCount} file orfani (${Core.formatBytes(res.freedBytes || 0)} liberati!)`
            : "Tutto già pulito: zero file orfani trovati su R2!",
          "ok"
        );
        if (window.AdminDashboard) window.AdminDashboard.refreshQuiet();
      } catch (err) {
        showToast(err.message, "error");
      } finally {
        btn.disabled = false;
        btn.textContent = "Pulisci file orfani";
      }
    });

    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(() => {
        if ($("view-editor")?.classList.contains("is-active")) {
          Preview.updateViewportScale($("preview-stage"), $("preview-shell"), $("preview-viewport"), state.pvDevice, $("pv-zoom-badge"));
        }
        if ($("view-site")?.classList.contains("is-active")) {
          Preview.updateViewportScale($("site-preview-stage"), $("site-preview-shell"), $("site-preview-viewport"), state.spvDevice, $("spv-zoom-badge"));
        }
        if ($("view-portfolio")?.classList.contains("is-active")) {
          Preview.updateViewportScale($("portfolio-preview-stage"), $("portfolio-preview-shell"), $("portfolio-preview-viewport"), state.ppvDevice || "desktop", $("ppv-zoom-badge"));
        }
      });
      if ($("preview-stage")) ro.observe($("preview-stage"));
      if ($("site-preview-stage")) ro.observe($("site-preview-stage"));
      if ($("portfolio-preview-stage")) ro.observe($("portfolio-preview-stage"));
    }
  }

  /* ================= 10. AVVIO ================= */
  buildSelectsAndSwatches();
  Editor.init(() => {
    setDirty("editor", true);
    Preview.setPostPreviewMode("detail", false);
    Preview.renderPostPreview();
  });
  if (AdminMedia) {
    AdminMedia.init({
      compressImageFile,
      onChange: (immediate) => {
        setDirty("editor", true);
        renderGalleryUI();
        Preview.renderPostPreview(immediate);
      }
    });
  }
  if (AdminPortfolio) {
    AdminPortfolio.init({
      compressImageFile,
      onChange: (markDirty) => {
        if (markDirty) setDirty("portfolio", true);
        if (Preview.renderPortfolioPreview) Preview.renderPortfolioPreview();
      }
    });
  }
  if (Notify) Notify.init("btn-notify-toggle", "btn-sound-toggle");
  bindAllEvents();
  Core.updateCloudIndicator();
  if (Core.loadCloudConfig().key) {
    Core.r2Ping().catch(() => {});
  }
  resetPostForm(true);
  loadSiteForm();
  renderPostsList();
  renderPinsList();
  if (window.AdminDashboard) window.AdminDashboard.init();
})();
