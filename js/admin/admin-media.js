/* ==========================================================================
   GIP-ARC - ADMIN MEDIA STUDIO (js/admin/admin-media.js)
   Gestisce: Copertina Indipendente (Foto/Video), Video Render, Tavole
   (immagini hi-res + rasterizzazione PDF nel browser), Book PDF e Vista Larga
   ========================================================================== */

(function (global) {
  "use strict";

  const WARN_BYTES = 45 * 1024 * 1024;  // 45 MB: nota informativa
  const MAX_R2_BYTES = 95 * 1024 * 1024; // 95 MB limite singolo upload diretto su Cloudflare R2

  let onChangeCb = () => {};
  let compressImgFn = null;

  function getCore() { return global.AdminCore; }
  function getMedia() { return global.GiparcMedia; }
  function $(id) { return document.getElementById(id); }

  function isVideo(url, tipo) {
    if (tipo === "video") return true;
    return Boolean(getMedia() && getMedia().isVideoUrl(url));
  }

  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve({
        dataUrl: String(r.result),
        base64: String(r.result).split(",")[1]
      });
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  }

  function checkFileWeight(file, label) {
    const Core = getCore();
    if (file.size > MAX_R2_BYTES) {
      Core.showToast(
        `${label} pesa ${Core.formatBytes(file.size)} (> 95 MB): supera il limite del singolo upload. Comprimilo leggermente o usa un link OneDrive/esterno.`,
        "error"
      );
      return false;
    }
    if (file.size > WARN_BYTES) {
      Core.showToast(
        `Nota: ${label} pesa ${Core.formatBytes(file.size)}. L'upload su Cloudflare R2 richiederà qualche secondo.`
      );
    }
    return true;
  }

  function notify(immediate = true) {
    updateMediaCounts();
    try { onChangeCb(immediate); } catch (_) {}
  }

  function updateMediaCounts() {
    const { state } = getCore();
    const hasCover = state.cover && state.cover.url ? 1 : 0;
    const total = hasCover
      + (state.gallery || []).length
      + (state.videos || []).length
      + (state.tavole || []).length
      + (state.books || []).length
      + (state.downloads || []).length;

    const badge = $("subtab-media-count");
    if (badge) badge.textContent = String(total);
    if ($("videos-count-pill")) $("videos-count-pill").textContent = String((state.videos || []).length);
    if ($("tavole-count-pill")) $("tavole-count-pill").textContent = String((state.tavole || []).length);
    if ($("books-count-pill")) $("books-count-pill").textContent = String((state.books || []).length);
    if ($("downloads-count-pill")) $("downloads-count-pill").textContent = String((state.downloads || []).length);
  }

  function syncFoldPanels() {
    const { state } = getCore();
    const pairs = [
      ["fold-videos", (state.videos || []).length > 0],
      ["fold-tavole", (state.tavole || []).length > 0],
      ["fold-books", (state.books || []).length > 0],
      ["panel-downloads", (state.downloads || []).length > 0]
    ];
    pairs.forEach(([id, shouldOpen]) => {
      const el = $(id);
      if (el && el.tagName === "DETAILS") {
        el.open = shouldOpen;
      }
    });
  }

  /* ================= 1. COPERTINA INDIPENDENTE AD ALTA QUALITÀ (FOTO O VIDEO) ================= */
  function renderCoverUI() {
    const { state, esc } = getCore();
    const box = $("cover-slot-preview");
    if (!box) return;

    const cov = state.cover;
    if (!cov || !cov.url) {
      box.innerHTML = `
        <div class="adm-cover-empty">
          <span>Nessuna copertina impostata (file dedicato ad alta nitidezza, separato dalla Galleria).</span>
        </div>
      `;
    } else {
      const vid = isVideo(cov.url, cov.tipo);
      const qTag = cov.qualityLabel ? ` · ${esc(cov.qualityLabel)}` : "";
      box.innerHTML = `
        <div class="adm-cover-card">
          <div class="adm-cover-thumb">
            ${vid
              ? `<video src="${esc(cov.url)}" autoplay muted loop playsinline></video><span class="photo-badge-cover">VIDEO LOOP</span>`
              : `<img src="${esc(cov.url)}" alt=""><span class="photo-badge-cover">COPERTINA HQ</span>`}
          </div>
          <div class="adm-cover-info">
            <div style="font-size:0.78rem;font-weight:700;word-break:break-all;">
              ${cov.needsUpload ? `Pronto al salvataggio: ${esc(cov.filename || "media")}` : esc(cov.url)}
            </div>
            <div class="adm-card-sub">${vid ? "Video copertina in loop silenzioso automatico" : `Immagine copertina dedicata${qTag}`}</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
              <button type="button" class="adm-btn is-sm is-danger" id="btn-remove-cover">Rimuovi copertina</button>
            </div>
          </div>
        </div>
      `;
      const remBtn = $("btn-remove-cover");
      if (remBtn) {
        remBtn.addEventListener("click", () => {
          if (state.cover && state.cover._objUrl) {
            try { URL.revokeObjectURL(state.cover._objUrl); } catch (_) {}
          }
          state.cover = null;
          renderCoverUI();
          notify(true);
        });
      }
    }

    updateMediaCounts();
  }

  async function handleCoverFile(file) {
    if (!file) return;
    const Core = getCore();
    const isVid = file.type.startsWith("video/") || isVideo(file.name);

    if (isVid) {
      if (!checkFileWeight(file, "Video copertina")) return;
      if (typeof Core.confirmHeavyUpload === "function") {
        const ok = await Core.confirmHeavyUpload(file, `Video copertina "${file.name}"`);
        if (!ok) return;
      }
      const objUrl = URL.createObjectURL(file);
      const safe = Core.safeFileName(file.name);
      stateCoverSet({
        url: objUrl,
        _objUrl: objUrl,
        tipo: "video",
        needsUpload: true,
        blob: file,
        contentType: file.type || "video/mp4",
        filename: `cover-${Math.random().toString(36).slice(2, 6)}-${safe}`
      });
      Core.showBatchPreUploadInfo(file.size, 1);
      return;
    }

    if (!file.type.startsWith("image/")) {
      Core.showToast("Formato non supportato per la copertina (usa immagine o video)", "error");
      return;
    }

    if (!checkFileWeight(file, "Immagine copertina")) return;
    const coverPreset = $("p-cover-quality")?.value || "cover_hq";

    if (coverPreset === "original" || typeof compressImgFn !== "function") {
      if (typeof Core.confirmHeavyUpload === "function") {
        const ok = await Core.confirmHeavyUpload(file, `Copertina originale "${file.name}"`);
        if (!ok) return;
      }
      const objUrl = URL.createObjectURL(file);
      const safe = Core.safeFileName(file.name);
      stateCoverSet({
        url: objUrl,
        _objUrl: objUrl,
        tipo: "image",
        qualityLabel: `Originale · ${Core.formatBytes(file.size)}`,
        needsUpload: true,
        blob: file,
        contentType: file.type || "image/jpeg",
        filename: `cover-orig-${Math.random().toString(36).slice(2, 6)}-${safe}`
      });
      Core.showBatchPreUploadInfo(file.size, 1);
      return;
    }

    const processed = await compressImgFn(file, coverPreset);
    const outSize = processed && processed.blob ? processed.blob.size : 0;
    if (typeof Core.confirmHeavyUpload === "function" && outSize >= Core.HEAVY_UPLOAD_BYTES) {
      const ok = await Core.confirmHeavyUpload(outSize, `Copertina "${file.name}" (post-compressione)`);
      if (!ok) return;
    }
    const labelMap = {
      cover_hq: "2800px · 94%",
      cover_uhd: "4K 3840px · 96%"
    };
    stateCoverSet({
      url: processed.previewUrl,
      _objUrl: processed._objUrl || "",
      tipo: "image",
      qualityLabel: labelMap[coverPreset] || "Alta qualità",
      needsUpload: true,
      blob: processed.blob,
      base64: processed.base64,
      contentType: processed.contentType || "image/jpeg",
      filename: `cover-${processed.filename}`
    });
    Core.showBatchPreUploadInfo(outSize, 1);
  }

  function stateCoverSet(coverObj) {
    const { state } = getCore();
    if (state.cover && state.cover._objUrl) {
      try { URL.revokeObjectURL(state.cover._objUrl); } catch (_) {}
    }
    state.cover = coverObj;
    renderCoverUI();
    notify(true);
  }

  /* ================= 2. VIDEO RENDER DEDICATI ================= */
  function renderVideosUI() {
    const { state, esc } = getCore();
    const wrap = $("videos-list");
    if (!wrap) return;
    const list = state.videos || [];
    updateMediaCounts();

    if (!list.length) {
      wrap.innerHTML = `<div style="font-size:0.78rem;color:var(--muted);">Nessun video render aggiunto.</div>`;
      return;
    }

    wrap.innerHTML = list.map((v, idx) => {
      const coreRef = getCore();
      const hasGps = coreRef && coreRef.hasValidCoordPair ? coreRef.hasValidCoordPair(v.lat, v.lng) : false;
      return `
      <div class="adm-media-row">
        <div class="adm-media-thumb">
          <video src="${esc(v.url)}" muted playsinline preload="metadata"></video>
        </div>
        <div class="adm-media-fields">
          <input type="text" class="adm-input" autocomplete="off" style="padding:5px 8px;font-size:0.78rem;" data-vid-title="${idx}" value="${esc(v.titolo || "")}" placeholder="Titolo video render (es. Animazione struttura)">
          <input type="text" class="adm-input" autocomplete="off" style="padding:5px 8px;font-size:0.74rem;" data-vid-cap="${idx}" value="${esc(v.didascalia || "")}" placeholder="Didascalia opzionale...">
          <div class="adm-card-sub" style="display:flex;flex-wrap:wrap;gap:2px 8px;align-items:center;">
            <span style="overflow-wrap:anywhere;">${v.needsUpload ? `Pronto al salvataggio: ${esc(v.filename)}` : esc(v.url)}</span>
            ${hasGps ? `<span style="white-space:nowrap;">· GPS ${Number(v.lat).toFixed(4)}, ${Number(v.lng).toFixed(4)}</span>` : ""}
          </div>
        </div>
        <div class="adm-media-btns">
          <button type="button" class="adm-btn is-sm" data-vid-meta="${idx}" title="Imposta posizione GPS, link Google Maps o data/dispositivo">${hasGps ? "GPS ·" : "GPS"}</button>
          <button type="button" class="adm-btn is-sm" data-vid-up="${idx}" ${idx === 0 ? "disabled" : ""}>↑</button>
          <button type="button" class="adm-btn is-sm" data-vid-dn="${idx}" ${idx === list.length - 1 ? "disabled" : ""}>↓</button>
          <button type="button" class="adm-btn is-sm is-danger" data-vid-del="${idx}">✕</button>
        </div>
      </div>
    `;
    }).join("");

    wrap.querySelectorAll("[data-vid-meta]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.vidMeta);
        const item = state.videos[i];
        if (!item || !global.AdminUI || !global.AdminUI.openMediaMetaModal) return;
        global.AdminUI.openMediaMetaModal(item, item.titolo || `Video #${i + 1}`, () => {
          renderVideosUI();
          notify(true);
        });
      });
    });

    wrap.querySelectorAll("[data-vid-title]").forEach(inp => {
      inp.addEventListener("input", () => {
        state.videos[Number(inp.dataset.vidTitle)].titolo = inp.value;
        notify(false);
      });
    });
    wrap.querySelectorAll("[data-vid-cap]").forEach(inp => {
      inp.addEventListener("input", () => {
        state.videos[Number(inp.dataset.vidCap)].didascalia = inp.value;
        notify(false);
      });
    });
    wrap.querySelectorAll("[data-vid-up]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.vidUp);
        if (i <= 0) return;
        [state.videos[i - 1], state.videos[i]] = [state.videos[i], state.videos[i - 1]];
        renderVideosUI();
        notify(true);
      });
    });
    wrap.querySelectorAll("[data-vid-dn]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.vidDn);
        if (i >= state.videos.length - 1) return;
        [state.videos[i], state.videos[i + 1]] = [state.videos[i + 1], state.videos[i]];
        renderVideosUI();
        notify(true);
      });
    });
    wrap.querySelectorAll("[data-vid-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        const [removed] = state.videos.splice(Number(btn.dataset.vidDel), 1);
        if (removed && removed._objUrl) {
          try { URL.revokeObjectURL(removed._objUrl); } catch (_) {}
        }
        renderVideosUI();
        notify(true);
      });
    });
  }

  async function handleVideoRenderFiles(fileList) {
    const Core = getCore();
    const files = Array.from(fileList || []).filter(f => f.type.startsWith("video/") || isVideo(f.name));
    if (!files.length) return;

    let added = 0;
    let totalBytes = 0;
    for (const file of files) {
      if (!checkFileWeight(file, `Video "${file.name}"`)) continue;
      if (typeof Core.confirmHeavyUpload === "function") {
        const ok = await Core.confirmHeavyUpload(file, `Video "${file.name}"`);
        if (!ok) continue;
      }
      const objUrl = URL.createObjectURL(file);
      const safe = Core.safeFileName(file.name);
      Core.state.videos.push({
        url: objUrl,
        _objUrl: objUrl,
        titolo: Core.cleanFileTitle(file.name),
        didascalia: "",
        needsUpload: true,
        blob: file,
        contentType: file.type || "video/mp4",
        filename: `${Math.random().toString(36).slice(2, 6)}-${safe}`
      });
      added++;
      totalBytes += file.size;
    }
    renderVideosUI();
    notify(true);
    if (added && typeof Core.showBatchPreUploadInfo === "function") {
      Core.showBatchPreUploadInfo(totalBytes, added);
    }
  }

  /* ================= 3. TAVOLE (IMMAGINI HI-RES & RASTERIZZAZIONE PDF) ================= */
  function renderTavoleUI() {
    const { state, esc } = getCore();
    const wrap = $("tavole-list");
    if (!wrap) return;
    const list = state.tavole || [];
    updateMediaCounts();

    if (!list.length) {
      wrap.innerHTML = `<div style="font-size:0.78rem;color:var(--muted);">Nessuna tavola caricata (immagini ad alta risoluzione o PDF rasterizzati).</div>`;
      return;
    }

    wrap.innerHTML = list.map((t, idx) => `
      <div class="adm-media-row">
        <div class="adm-media-thumb">
          <img src="${esc(t.url)}" alt="">
        </div>
        <div class="adm-media-fields">
          <div style="display:grid;grid-template-columns:1fr 88px;gap:6px;">
            <input type="text" class="adm-input" autocomplete="off" style="padding:5px 8px;font-size:0.78rem;" data-tav-title="${idx}" value="${esc(t.titolo || "")}" placeholder="Titolo tavola (es. Pianta piano terra)">
            <input type="text" class="adm-input" autocomplete="off" style="padding:5px 8px;font-size:0.74rem;" data-tav-fmt="${idx}" value="${esc(t.formato || "")}" placeholder="A1 / A3">
          </div>
          <input type="text" class="adm-input" autocomplete="off" style="padding:5px 8px;font-size:0.74rem;" data-tav-cap="${idx}" value="${esc(t.didascalia || "")}" placeholder="Note / scala (es. Scala 1:100)...">
        </div>
        <div class="adm-media-btns">
          <button type="button" class="adm-btn is-sm" data-tav-up="${idx}" ${idx === 0 ? "disabled" : ""}>↑</button>
          <button type="button" class="adm-btn is-sm" data-tav-dn="${idx}" ${idx === list.length - 1 ? "disabled" : ""}>↓</button>
          <button type="button" class="adm-btn is-sm is-danger" data-tav-del="${idx}">✕</button>
        </div>
      </div>
    `).join("");

    wrap.querySelectorAll("[data-tav-title]").forEach(inp => {
      inp.addEventListener("input", () => {
        state.tavole[Number(inp.dataset.tavTitle)].titolo = inp.value;
        notify(false);
      });
    });
    wrap.querySelectorAll("[data-tav-fmt]").forEach(inp => {
      inp.addEventListener("input", () => {
        state.tavole[Number(inp.dataset.tavFmt)].formato = inp.value.toUpperCase();
        notify(false);
      });
    });
    wrap.querySelectorAll("[data-tav-cap]").forEach(inp => {
      inp.addEventListener("input", () => {
        state.tavole[Number(inp.dataset.tavCap)].didascalia = inp.value;
        notify(false);
      });
    });
    wrap.querySelectorAll("[data-tav-up]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.tavUp);
        if (i <= 0) return;
        [state.tavole[i - 1], state.tavole[i]] = [state.tavole[i], state.tavole[i - 1]];
        renderTavoleUI();
        notify(true);
      });
    });
    wrap.querySelectorAll("[data-tav-dn]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.tavDn);
        if (i >= state.tavole.length - 1) return;
        [state.tavole[i], state.tavole[i + 1]] = [state.tavole[i + 1], state.tavole[i]];
        renderTavoleUI();
        notify(true);
      });
    });
    wrap.querySelectorAll("[data-tav-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        const [removed] = state.tavole.splice(Number(btn.dataset.tavDel), 1);
        if (removed && removed._objUrl) {
          try { URL.revokeObjectURL(removed._objUrl); } catch (_) {}
        }
        renderTavoleUI();
        notify(true);
      });
    });
  }

  async function compressTavolaImage(file) {
    const Core = getCore();
    const srcUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = srcUrl;
      });

      const maxDim = 3400;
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
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", 0.92));
      const previewUrl = URL.createObjectURL(blob);
      const base = Core.safeFileName(file.name.replace(/\.[^.]+$/, "")) || "tavola";
      return {
        previewUrl,
        _objUrl: previewUrl,
        blob,
        contentType: "image/jpeg",
        filename: `${base}-${Math.random().toString(36).slice(2, 6)}.jpg`
      };
    } finally {
      try { URL.revokeObjectURL(srcUrl); } catch (_) {}
    }
  }

  async function handleTavoleFiles(fileList) {
    const Core = getCore();
    const Media = getMedia();
    const files = Array.from(fileList || []);
    if (!files.length) return;

    let addedBytes = 0;
    let addedCount = 0;

    for (const file of files) {
      const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
      if (isPdf && Media && Media.rasterizePdfToImages) {
        try {
          Core.showToast(`Rasterizzazione PDF tavole (${file.name})...`);
          const baseTitle = Core.cleanFileTitle(file.name);
          const pages = await Media.rasterizePdfToImages(file, {
            maxDim: 3200,
            quality: 0.90,
            onProgress: (p, tot) => Core.showToast(`Rasterizzazione tavola ${p}/${tot}...`)
          });
          for (const pg of pages) {
            const approxBytes = pg.base64 ? Math.round((pg.base64.length * 3) / 4) : 0;
            const pgLabel = pages.length > 1 ? `${baseTitle} - Tav. ${pg.pageNumber}` : baseTitle;
            if (Core.confirmHeavyUpload) {
              const ok = await Core.confirmHeavyUpload(approxBytes, pgLabel);
              if (!ok) continue;
            }
            const safeBase = Core.safeFileName(baseTitle) || "tavola";
            Core.state.tavole.push({
              url: pg.previewUrl,
              titolo: pgLabel,
              formato: pg.formato || "A1",
              didascalia: "",
              needsUpload: true,
              base64: pg.base64,
              contentType: "image/jpeg",
              filename: `${safeBase}-p${pg.pageNumber}-${Math.random().toString(36).slice(2, 5)}.jpg`
            });
            addedBytes += approxBytes;
            addedCount++;
          }
          if (addedCount > 0) {
            Core.showToast(`${pages.length} tavole estratte dal PDF pronte per Zoom & Pan`, "ok");
          }
        } catch (err) {
          console.error(err);
          Core.showToast(err.message || "Errore rasterizzazione PDF tavole", "error");
        }
      } else if (file.type.startsWith("image/")) {
        Core.showToast(`Preparazione tavola hi-res ${file.name}...`);
        const processed = await compressTavolaImage(file);
        if (Core.confirmHeavyUpload && processed.blob) {
          const ok = await Core.confirmHeavyUpload(processed.blob, file.name);
          if (!ok) {
            try { URL.revokeObjectURL(processed.previewUrl); } catch (_) {}
            continue;
          }
        }
        Core.state.tavole.push({
          url: processed.previewUrl,
          _objUrl: processed._objUrl,
          titolo: Core.cleanFileTitle(file.name),
          formato: "A1",
          didascalia: "",
          needsUpload: true,
          blob: processed.blob,
          contentType: processed.contentType,
          filename: processed.filename
        });
        addedBytes += (processed.blob && processed.blob.size) || 0;
        addedCount++;
      }
    }
    if (addedCount > 0 && Core.showBatchPreUploadInfo) {
      Core.showBatchPreUploadInfo(addedBytes, addedCount);
    }
    renderTavoleUI();
    notify(true);
  }

  /* ================= 4. BOOK SFOGLIABILI (PDF ANCHE 100+ PAGINE) ================= */
  function renderBooksUI() {
    const { state, esc } = getCore();
    const wrap = $("books-list");
    if (!wrap) return;
    const list = state.books || [];
    updateMediaCounts();

    if (!list.length) {
      wrap.innerHTML = `<div style="font-size:0.78rem;color:var(--muted);">Nessun Book PDF collegato.</div>`;
      return;
    }

    wrap.innerHTML = list.map((b, idx) => `
      <div class="adm-media-row">
        <div class="adm-media-thumb is-pdf">PDF</div>
        <div class="adm-media-fields">
          <input type="text" class="adm-input" autocomplete="off" style="padding:5px 8px;font-size:0.78rem;" data-book-title="${idx}" value="${esc(b.titolo || "")}" placeholder="Titolo documento (es. Book Progetto ULB)">
          <input type="text" class="adm-input" autocomplete="off" style="padding:5px 8px;font-size:0.74rem;" data-book-url="${idx}" value="${esc(b.needsUpload ? `Pronto per Cloudflare R2: ${b.filename}` : (b.url || ""))}" ${b.needsUpload ? "readonly" : ""} placeholder="URL PDF diretto">
          ${b.needsUpload ? `<label class="adm-inline-check" style="margin-top:4px;font-size:0.72rem;color:#444440;display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" data-book-inc-dl="${idx}" ${b.includeInDownloads !== false ? "checked" : ""}> Includi anche in Materiali &amp; Download (stesso file R2)</label>` : ""}
        </div>
        <div class="adm-media-btns">
          <button type="button" class="adm-btn is-sm" data-book-up="${idx}" ${idx === 0 ? "disabled" : ""}>↑</button>
          <button type="button" class="adm-btn is-sm" data-book-dn="${idx}" ${idx === list.length - 1 ? "disabled" : ""}>↓</button>
          <button type="button" class="adm-btn is-sm is-danger" data-book-del="${idx}">✕</button>
        </div>
      </div>
    `).join("");

    wrap.querySelectorAll("[data-book-title]").forEach(inp => {
      inp.addEventListener("input", () => {
        state.books[Number(inp.dataset.bookTitle)].titolo = inp.value;
        notify(false);
      });
    });
    wrap.querySelectorAll("[data-book-url]").forEach(inp => {
      inp.addEventListener("input", () => {
        const b = state.books[Number(inp.dataset.bookUrl)];
        if (b && !b.needsUpload) {
          b.url = inp.value.trim();
          notify(false);
        }
      });
    });
    wrap.querySelectorAll("[data-book-inc-dl]").forEach(chk => {
      chk.addEventListener("change", () => {
        const b = state.books[Number(chk.dataset.bookIncDl)];
        if (b) {
          b.includeInDownloads = chk.checked;
          notify(false);
        }
      });
    });
    wrap.querySelectorAll("[data-book-up]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.bookUp);
        if (i <= 0) return;
        [state.books[i - 1], state.books[i]] = [state.books[i], state.books[i - 1]];
        renderBooksUI();
        notify(true);
      });
    });
    wrap.querySelectorAll("[data-book-dn]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.bookDn);
        if (i >= state.books.length - 1) return;
        [state.books[i], state.books[i + 1]] = [state.books[i + 1], state.books[i]];
        renderBooksUI();
        notify(true);
      });
    });
    wrap.querySelectorAll("[data-book-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.books.splice(Number(btn.dataset.bookDel), 1);
        renderBooksUI();
        notify(true);
      });
    });
  }

  function cleanDocumentTitle(raw) {
    if (global.GiparcMedia && global.GiparcMedia.cleanPdfTitle) {
      return global.GiparcMedia.cleanPdfTitle(raw, 0);
    }
    return getCore().cleanFileTitle(raw)
      .replace(/[\s_-]*(compresso|compressed|compress|web|lowres|low|ridotto|ottimizzato|light)$/gi, "")
      .trim();
  }

  async function handleBookPdfFiles(fileList) {
    const Core = getCore();
    const files = Array.from(fileList || []).filter(f => f.type === "application/pdf" || /\.pdf$/i.test(f.name));
    if (!files.length) return;

    for (const file of files) {
      if (typeof Core.confirmHeavyUpload === "function") {
        const ok = await Core.confirmHeavyUpload(file, `Documento PDF "${file.name}"`);
        if (!ok) continue;
      } else if (!checkFileWeight(file, `Book PDF "${file.name}"`)) {
        continue;
      }
      const safe = Core.safeFileName(file.name);
      Core.state.books.push({
        titolo: cleanDocumentTitle(file.name),
        url: "",
        peso: Core.formatBytes ? Core.formatBytes(file.size) : "PDF",
        includeInDownloads: true,
        needsUpload: true,
        blob: file,
        contentType: "application/pdf",
        filename: `${Math.random().toString(36).slice(2, 6)}-${safe}`
      });
    }
    renderBooksUI();
    notify(true);
  }

  /* ================= 5. RACCOLTA TASK UPLOAD PENDING PER CLOUDFLARE R2 ================= */
  function collectPendingUploadTasks(postId) {
    const Core = getCore();
    const { state } = Core;
    const tasks = [];

    if (state.cover && state.cover.needsUpload && (state.cover.blob || state.cover.base64)) {
      const cov = state.cover;
      tasks.push({
        key: `media/posts/${postId}/${cov.filename}`,
        blob: cov.blob,
        base64: cov.base64,
        contentType: cov.contentType || (cov.tipo === "video" ? "video/mp4" : "image/jpeg"),
        onDone: (url) => {
          if (cov._objUrl) { try { URL.revokeObjectURL(cov._objUrl); } catch (_) {} delete cov._objUrl; }
          cov.url = url;
          cov.needsUpload = false;
          delete cov.blob;
          delete cov.base64;
        }
      });
    }

    (state.videos || []).forEach(v => {
      if (!v.needsUpload || (!v.blob && !v.base64)) return;
      tasks.push({
        key: `media/posts/${postId}/${v.filename}`,
        blob: v.blob,
        base64: v.base64,
        contentType: v.contentType || "video/mp4",
        onDone: (url) => {
          if (v._objUrl) { try { URL.revokeObjectURL(v._objUrl); } catch (_) {} delete v._objUrl; }
          v.url = url;
          v.needsUpload = false;
          delete v.blob;
          delete v.base64;
        }
      });
    });

    (state.tavole || []).forEach(t => {
      if (!t.needsUpload || (!t.blob && !t.base64)) return;
      tasks.push({
        key: `media/posts/${postId}/tavole/${t.filename}`,
        blob: t.blob,
        base64: t.base64,
        contentType: t.contentType || "image/jpeg",
        onDone: (url) => {
          if (t._objUrl) { try { URL.revokeObjectURL(t._objUrl); } catch (_) {} delete t._objUrl; }
          t.url = url;
          t.needsUpload = false;
          delete t.blob;
          delete t.base64;
        }
      });
    });

    (state.books || []).forEach(b => {
      if (!b.needsUpload || (!b.blob && !b.base64)) return;
      const fileSizeBytes = b.blob ? b.blob.size : 0;
      tasks.push({
        key: `media/files/posts/${postId}/books/${b.filename}`,
        blob: b.blob,
        base64: b.base64,
        contentType: b.contentType || "application/pdf",
        onDone: (url) => {
          b.url = url;
          b.needsUpload = false;
          delete b.blob;
          delete b.base64;
          // Automazione: aggiungi la stessa risorsa R2 anche a Materiali & Download se la spunta e attiva
          if (b.includeInDownloads !== false) {
            if (!Array.isArray(state.downloads)) state.downloads = [];
            const already = state.downloads.some(d => d && d.url === url);
            if (!already) {
              const dateVal = (document.getElementById("p-data")?.value || "").trim() || Core.todayMMYYYY().mmYYYY;
              state.downloads.push({
                titolo: cleanDocumentTitle(b.titolo || b.filename || "Documento PDF"),
                url,
                data: dateVal,
                peso: b.peso || (fileSizeBytes ? Core.formatBytes(fileSizeBytes) : "PDF"),
                formato: "PDF"
              });
              if (global.AdminUI && typeof global.AdminUI.renderDownloadsUI === "function") {
                global.AdminUI.renderDownloadsUI();
              }
            }
          }
        }
      });
    });

    return tasks;
  }

  async function uploadPendingMedia(postId, title, showToast) {
    const Core = getCore();
    const tasks = collectPendingUploadTasks(postId);
    if (!tasks.length) return;
    await Core.r2UploadBatch(tasks, {
      concurrency: 6,
      onProgress: (done, total) => {
        if (showToast) showToast(`Upload media su Cloudflare R2 (${done}/${total})...`);
      }
    });
  }

  /* ================= 6. BINDING EVENTI & VISTA MEDIA LARGA ================= */
  function bindDropzone(dzId, inputId, handler) {
    const dz = $(dzId);
    const inp = $(inputId);
    if (!dz || !inp) return;
    dz.addEventListener("click", () => inp.click());
    dz.addEventListener("dragover", (e) => { e.preventDefault(); dz.classList.add("is-dragover"); });
    dz.addEventListener("dragleave", () => dz.classList.remove("is-dragover"));
    dz.addEventListener("drop", (e) => {
      e.preventDefault();
      dz.classList.remove("is-dragover");
      handler(e.dataTransfer.files);
    });
    inp.addEventListener("change", (e) => {
      handler(e.target.files);
      e.target.value = "";
    });
  }

  function renderAll() {
    renderCoverUI();
    renderVideosUI();
    renderTavoleUI();
    renderBooksUI();
  }

  function init(options = {}) {
    onChangeCb = typeof options.onChange === "function" ? options.onChange : () => {};
    compressImgFn = options.compressImageFile || null;

    // 4.4 Pulsante Vista Media Larga (espande la colonna editor per gestire comodamente decine di foto/tavole)
    const wideBtn = $("btn-wide-media-workspace");
    if (wideBtn) {
      wideBtn.addEventListener("click", () => {
        const ws = document.querySelector("#view-editor .workstation");
        if (!ws) return;
        const wide = ws.classList.toggle("is-wide-media");
        wideBtn.classList.toggle("is-primary", wide);
        wideBtn.textContent = wide ? "↩ Ripristina 50/50" : "⤢ Espandi area media";
      });
    }

    // 5.1 Copertina Indipendente
    bindDropzone("cover-dropzone", "cover-file-input", (files) => {
      if (files && files[0]) handleCoverFile(files[0]);
    });
    const addCoverUrlBtn = $("btn-add-cover-url");
    if (addCoverUrlBtn) {
      addCoverUrlBtn.addEventListener("click", () => {
        const url = ($("cover-url-input")?.value || "").trim();
        if (!url) return;
        stateCoverSet({
          url,
          tipo: isVideo(url) ? "video" : "image",
          needsUpload: false
        });
        $("cover-url-input").value = "";
      });
    }

    // 5.2 Video Render
    bindDropzone("video-dropzone", "video-file-input", handleVideoRenderFiles);
    const addVidUrlBtn = $("btn-add-video-url");
    if (addVidUrlBtn) {
      addVidUrlBtn.addEventListener("click", () => {
        const url = ($("video-url-input")?.value || "").trim();
        if (!url) return;
        getCore().state.videos.push({
          url,
          titolo: "Video Render",
          didascalia: "",
          needsUpload: false
        });
        $("video-url-input").value = "";
        renderVideosUI();
        notify(true);
      });
    }

    // 5.4 Tavole
    bindDropzone("tavole-dropzone", "tavole-file-input", handleTavoleFiles);
    const addTavUrlBtn = $("btn-add-tavola-url");
    if (addTavUrlBtn) {
      addTavUrlBtn.addEventListener("click", () => {
        const url = ($("tavola-url-input")?.value || "").trim();
        if (!url) return;
        getCore().state.tavole.push({
          url,
          titolo: `Tavola ${getCore().state.tavole.length + 1}`,
          formato: "A1",
          didascalia: "",
          needsUpload: false
        });
        $("tavola-url-input").value = "";
        renderTavoleUI();
        notify(true);
      });
    }

    // 5.5 Book PDF
    bindDropzone("book-dropzone", "book-file-input", handleBookPdfFiles);
    const addBookUrlBtn = $("btn-add-book-url");
    if (addBookUrlBtn) {
      addBookUrlBtn.addEventListener("click", () => {
        const url = ($("book-url-input")?.value || "").trim();
        if (!url) return;
        getCore().state.books.push({
          url,
          titolo: `Book ${getCore().state.books.length + 1}`,
          needsUpload: false
        });
        $("book-url-input").value = "";
        renderBooksUI();
        notify(true);
      });
    }

    renderAll();
  }

  global.AdminMedia = {
    init,
    renderAll,
    renderCoverUI,
    renderVideosUI,
    renderTavoleUI,
    renderBooksUI,
    updateMediaCounts,
    syncFoldPanels,
    collectPendingUploadTasks,
    uploadPendingMedia,
    checkFileWeight,
    fileToBase64,
    isVideo
  };
})(window);
