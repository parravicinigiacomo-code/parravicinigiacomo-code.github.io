/* ==========================================================================
   GIP-ARC — ADMIN MEDIA STUDIO (js/admin/admin-media.js)
   Gestisce: Copertina Indipendente (Foto/Video), Video Render, Tavole
   (immagini hi-res + rasterizzazione PDF nel browser), Book PDF e Vista Larga
   ========================================================================== */

(function (global) {
  "use strict";

  const WARN_BYTES = 15 * 1024 * 1024;  // 15 MB: avviso peso GitHub
  const MAX_GH_BYTES = 24 * 1024 * 1024; // ~24 MB limite pratico Contents API GitHub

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
    if (file.size > MAX_GH_BYTES) {
      Core.showToast(
        `${label} pesa ${Core.formatBytes(file.size)} (> 24 MB): supera il limite di upload diretto su GitHub. Caricalo su storage esterno (es. Cloudflare R2) e incolla l'URL.`,
        "error"
      );
      return false;
    }
    if (file.size > WARN_BYTES) {
      Core.showToast(
        `Attenzione: ${label} pesa ${Core.formatBytes(file.size)}. Per file molto grandi in futuro conviene usare un URL esterno (es. Cloudflare R2).`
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

  /* ================= 1. COPERTINA INDIPENDENTE (FOTO O VIDEO) ================= */
  function renderCoverUI() {
    const { state, esc } = getCore();
    const box = $("cover-slot-preview");
    const picker = $("cover-gallery-picker");
    if (!box) return;

    const cov = state.cover;
    if (!cov || !cov.url) {
      box.innerHTML = `
        <div class="adm-cover-empty">
          <span>Nessuna copertina impostata (indipendente dalla Galleria).</span>
        </div>
      `;
    } else {
      const vid = isVideo(cov.url, cov.tipo);
      box.innerHTML = `
        <div class="adm-cover-card">
          <div class="adm-cover-thumb">
            ${vid
              ? `<video src="${esc(cov.url)}" autoplay muted loop playsinline></video><span class="photo-badge-cover">VIDEO LOOP</span>`
              : `<img src="${esc(cov.url)}" alt=""><span class="photo-badge-cover">COPERTINA</span>`}
          </div>
          <div class="adm-cover-info">
            <div style="font-size:0.78rem;font-weight:700;word-break:break-all;">
              ${cov.needsUpload ? `Pronto per upload: ${esc(cov.filename || "media")}` : esc(cov.url)}
            </div>
            <div class="adm-card-sub">${vid ? "Video copertina in loop silenzioso automatico" : "Immagine copertina dedicata"}</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
              <button type="button" class="adm-btn is-sm is-danger" id="btn-remove-cover">Rimuovi copertina</button>
            </div>
          </div>
        </div>
      `;
      const remBtn = $("btn-remove-cover");
      if (remBtn) {
        remBtn.addEventListener("click", () => {
          state.cover = null;
          renderCoverUI();
          notify(true);
        });
      }
    }

    if (picker && !picker.classList.contains("is-hidden")) {
      renderGalleryPickerForCover();
    }
    updateMediaCounts();
  }

  function renderGalleryPickerForCover() {
    const { state, esc } = getCore();
    const picker = $("cover-gallery-picker");
    if (!picker) return;
    const gal = state.gallery || [];
    if (!gal.length) {
      picker.innerHTML = `<div style="font-size:0.76rem;color:var(--muted);padding:6px 0;">La Galleria è vuota: carica prima foto o video in Galleria oppure carica direttamente la Copertina qui sopra.</div>`;
      return;
    }

    picker.innerHTML = `
      <div style="font-size:0.74rem;font-weight:700;margin-bottom:6px;">Seleziona un elemento dalla Galleria come Copertina (copia riferimento):</div>
      <div class="adm-cover-picker-grid">
        ${gal.map((g, i) => {
          const vid = isVideo(g.url, g.tipo);
          return `
            <button type="button" class="adm-cover-pick-btn" data-pick-cover="${i}" title="Imposta come Copertina">
              ${vid ? `<video src="${esc(g.url)}" muted playsinline></video>` : `<img src="${esc(g.url)}" alt="">`}
              <span>${vid ? "▶ Video" : `Foto ${i + 1}`}</span>
            </button>
          `;
        }).join("")}
      </div>
    `;

    picker.querySelectorAll("[data-pick-cover]").forEach(btn => {
      btn.addEventListener("click", () => {
        const g = state.gallery[Number(btn.dataset.pickCover)];
        if (!g) return;
        const vid = isVideo(g.url, g.tipo);
        state.cover = {
          url: g.url,
          tipo: vid ? "video" : "image",
          needsUpload: false,
          fromGalleryIndex: Number(btn.dataset.pickCover)
        };
        picker.classList.add("is-hidden");
        renderCoverUI();
        notify(true);
      });
    });
  }

  async function handleCoverFile(file) {
    if (!file) return;
    const Core = getCore();
    const isVid = file.type.startsWith("video/") || isVideo(file.name);

    if (isVid) {
      if (!checkFileWeight(file, "Video copertina")) return;
      Core.showToast("Preparazione video copertina...");
      const { dataUrl, base64 } = await fileToBase64(file);
      const safe = Core.safeFileName(file.name);
      stateCoverSet({
        url: dataUrl,
        tipo: "video",
        needsUpload: true,
        base64,
        filename: `cover-${Math.random().toString(36).slice(2, 6)}-${safe}`
      });
      Core.showToast("Video copertina pronto (loop silenzioso)", "ok");
      return;
    }

    if (!file.type.startsWith("image/")) {
      Core.showToast("Formato non supportato per la copertina (usa immagine o video)", "error");
      return;
    }

    if (typeof compressImgFn === "function") {
      const processed = await compressImgFn(file);
      stateCoverSet({
        url: processed.previewUrl,
        tipo: "image",
        needsUpload: true,
        base64: processed.base64,
        filename: `cover-${processed.filename}`
      });
      Core.showToast("Copertina pronta", "ok");
    }
  }

  function stateCoverSet(coverObj) {
    const { state } = getCore();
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

    wrap.innerHTML = list.map((v, idx) => `
      <div class="adm-media-row">
        <div class="adm-media-thumb">
          <video src="${esc(v.url)}" muted playsinline preload="metadata"></video>
        </div>
        <div class="adm-media-fields">
          <input type="text" class="adm-input" autocomplete="off" style="padding:5px 8px;font-size:0.78rem;" data-vid-title="${idx}" value="${esc(v.titolo || "")}" placeholder="Titolo video render (es. Animazione struttura)">
          <input type="text" class="adm-input" autocomplete="off" style="padding:5px 8px;font-size:0.74rem;" data-vid-cap="${idx}" value="${esc(v.didascalia || "")}" placeholder="Didascalia opzionale...">
          <div class="adm-card-sub" style="word-break:break-all;">${v.needsUpload ? `Upload su GitHub: ${esc(v.filename)}` : esc(v.url)}</div>
        </div>
        <div class="adm-media-btns">
          <button type="button" class="adm-btn is-sm" data-vid-up="${idx}" ${idx === 0 ? "disabled" : ""}>↑</button>
          <button type="button" class="adm-btn is-sm" data-vid-dn="${idx}" ${idx === list.length - 1 ? "disabled" : ""}>↓</button>
          <button type="button" class="adm-btn is-sm is-danger" data-vid-del="${idx}">✕</button>
        </div>
      </div>
    `).join("");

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
        state.videos.splice(Number(btn.dataset.vidDel), 1);
        renderVideosUI();
        notify(true);
      });
    });
  }

  async function handleVideoRenderFiles(fileList) {
    const Core = getCore();
    const files = Array.from(fileList || []).filter(f => f.type.startsWith("video/") || isVideo(f.name));
    if (!files.length) return;

    for (const file of files) {
      if (!checkFileWeight(file, `Video "${file.name}"`)) continue;
      Core.showToast(`Preparazione video ${file.name}...`);
      const { dataUrl, base64 } = await fileToBase64(file);
      const safe = Core.safeFileName(file.name);
      Core.state.videos.push({
        url: dataUrl,
        titolo: Core.cleanFileTitle(file.name),
        didascalia: "",
        needsUpload: true,
        base64,
        filename: `${Math.random().toString(36).slice(2, 6)}-${safe}`
      });
    }
    renderVideosUI();
    notify(true);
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
        state.tavole.splice(Number(btn.dataset.tavDel), 1);
        renderTavoleUI();
        notify(true);
      });
    });
  }

  async function compressTavolaImage(file) {
    const Core = getCore();
    const { dataUrl } = await fileToBase64(file);
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = dataUrl;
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

    const outDataUrl = canvas.toDataURL("image/jpeg", 0.92);
    const base = Core.safeFileName(file.name.replace(/\.[^.]+$/, "")) || "tavola";
    return {
      previewUrl: outDataUrl,
      base64: outDataUrl.split(",")[1],
      filename: `${base}-${Math.random().toString(36).slice(2, 6)}.jpg`
    };
  }

  async function handleTavoleFiles(fileList) {
    const Core = getCore();
    const Media = getMedia();
    const files = Array.from(fileList || []);
    if (!files.length) return;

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
          pages.forEach(pg => {
            const safeBase = Core.safeFileName(baseTitle) || "tavola";
            Core.state.tavole.push({
              url: pg.previewUrl,
              titolo: pages.length > 1 ? `${baseTitle} — Tav. ${pg.pageNumber}` : baseTitle,
              formato: pg.formato || "A1",
              didascalia: "",
              needsUpload: true,
              base64: pg.base64,
              filename: `${safeBase}-p${pg.pageNumber}-${Math.random().toString(36).slice(2, 5)}.jpg`
            });
          });
          Core.showToast(`${pages.length} tavole estratte dal PDF pronte per Zoom & Pan`, "ok");
        } catch (err) {
          console.error(err);
          Core.showToast(err.message || "Errore rasterizzazione PDF tavole", "error");
        }
      } else if (file.type.startsWith("image/")) {
        Core.showToast(`Preparazione tavola hi-res ${file.name}...`);
        const processed = await compressTavolaImage(file);
        Core.state.tavole.push({
          url: processed.previewUrl,
          titolo: Core.cleanFileTitle(file.name),
          formato: "A1",
          didascalia: "",
          needsUpload: true,
          base64: processed.base64,
          filename: processed.filename
        });
      }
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
          <input type="text" class="adm-input" autocomplete="off" style="padding:5px 8px;font-size:0.78rem;" data-book-title="${idx}" value="${esc(b.titolo || "")}" placeholder="Titolo Book / Dossier (es. Book Progetto ULB)">
          <input type="text" class="adm-input" autocomplete="off" style="padding:5px 8px;font-size:0.74rem;" data-book-url="${idx}" value="${esc(b.url || "")}" ${b.needsUpload ? "readonly" : ""} placeholder="URL PDF (es. Cloudflare R2 o percorso repo)">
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
        state.books[Number(inp.dataset.bookUrl)].url = inp.value.trim();
        notify(false);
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

  async function handleBookPdfFiles(fileList) {
    const Core = getCore();
    const files = Array.from(fileList || []).filter(f => f.type === "application/pdf" || /\.pdf$/i.test(f.name));
    if (!files.length) return;

    for (const file of files) {
      if (!checkFileWeight(file, `Book PDF "${file.name}"`)) continue;
      Core.showToast(`Preparazione Book ${file.name}...`);
      const { base64 } = await fileToBase64(file);
      const safe = Core.safeFileName(file.name);
      Core.state.books.push({
        titolo: Core.cleanFileTitle(file.name),
        url: `(verrà caricato su GitHub: ${safe})`,
        needsUpload: true,
        base64,
        filename: safe
      });
    }
    renderBooksUI();
    notify(true);
  }

  /* ================= 5. UPLOAD PENDING MEDIA SU GITHUB ================= */
  async function uploadPendingMedia(postId, title, showToast) {
    const Core = getCore();
    const { state } = Core;

    // Copertina indipendente
    if (state.cover && state.cover.needsUpload && state.cover.base64) {
      const folder = state.cover.tipo === "video" ? "media/posts" : "img/posts";
      const path = `${folder}/${postId}/${state.cover.filename}`;
      showToast("Upload copertina...");
      await Core.ghPutFile(path, state.cover.base64, `Copertina per ${title}`);
      state.cover.url = path;
      state.cover.needsUpload = false;
      delete state.cover.base64;
    }

    // Se la copertina puntava a un elemento di galleria appena caricato, aggiorna URL
    if (state.cover && Number.isInteger(state.cover.fromGalleryIndex)) {
      const g = state.gallery[state.cover.fromGalleryIndex];
      if (g && g.url) state.cover.url = g.url;
      delete state.cover.fromGalleryIndex;
    }

    // Video Render
    for (let i = 0; i < (state.videos || []).length; i++) {
      const v = state.videos[i];
      if (!v.needsUpload || !v.base64) continue;
      const path = `media/posts/${postId}/${v.filename}`;
      showToast(`Upload video render ${i + 1}/${state.videos.length}...`);
      await Core.ghPutFile(path, v.base64, `Video render ${v.filename} per ${title}`);
      v.url = path;
      v.needsUpload = false;
      delete v.base64;
    }

    // Tavole hi-res
    for (let i = 0; i < (state.tavole || []).length; i++) {
      const t = state.tavole[i];
      if (!t.needsUpload || !t.base64) continue;
      const path = `img/posts/${postId}/tavole/${t.filename}`;
      showToast(`Upload tavola ${i + 1}/${state.tavole.length}...`);
      await Core.ghPutFile(path, t.base64, `Tavola ${t.filename} per ${title}`);
      t.url = path;
      t.needsUpload = false;
      delete t.base64;
    }

    // Book PDF
    for (let i = 0; i < (state.books || []).length; i++) {
      const b = state.books[i];
      if (!b.needsUpload || !b.base64) continue;
      const path = `files/posts/${postId}/books/${b.filename}`;
      showToast(`Upload Book PDF ${b.filename}...`);
      await Core.ghPutFile(path, b.base64, `Book PDF ${b.filename} per ${title}`);
      b.url = path;
      b.needsUpload = false;
      delete b.base64;
    }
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
    const pickGalBtn = $("btn-pick-cover-gallery");
    if (pickGalBtn) {
      pickGalBtn.addEventListener("click", () => {
        const picker = $("cover-gallery-picker");
        if (!picker) return;
        const hidden = picker.classList.toggle("is-hidden");
        if (!hidden) renderGalleryPickerForCover();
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
    uploadPendingMedia,
    checkFileWeight,
    fileToBase64,
    isVideo
  };
})(window);
