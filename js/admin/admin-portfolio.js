/* ==========================================================================
   GIP-ARC - ADMIN TAB DEDICATA PORTFOLIO BOOK (js/admin/admin-portfolio.js)
   Gestisce caricamento PDF unico oppure Pagine Immagine ad altissima qualità
   (3400px 95% o File Originale senza compressione), riordino pagine, test
   dello sfoglio a schermo intero e pubblicazione su GitHub.
   FIX: Il PDF non viene mai salvato in Base64 dentro SITE_CONFIG.portfolio.pdfUrl.
   ========================================================================== */

(function (global) {
  "use strict";

  const MAX_GH_BYTES = 24 * 1024 * 1024;
  const WARN_BYTES = 14 * 1024 * 1024;

  let onChangeCb = () => {};
  let compressImgFn = null;
  let pendingPdfUpload = null; // { base64, filename, previewUrl }
  let dragIdx = -1;

  function getCore() { return global.AdminCore; }
  function $(id) { return document.getElementById(id); }

  function revokePendingPdfPreview() {
    if (pendingPdfUpload && pendingPdfUpload.previewUrl) {
      try { URL.revokeObjectURL(pendingPdfUpload.previewUrl); } catch (_) {}
    }
  }

  function ensurePf() {
    const Core = getCore();
    const norm = Core.getPortfolioConfig();
    if (!Core.state.siteConfig.portfolio || typeof Core.state.siteConfig.portfolio !== "object") {
      Core.state.siteConfig.portfolio = norm;
    } else {
      Core.state.siteConfig.portfolio = {
        ...norm,
        ...Core.state.siteConfig.portfolio,
        pages: Array.isArray(Core.state.siteConfig.portfolio.pages)
          ? Core.state.siteConfig.portfolio.pages
          : norm.pages
      };
    }

    // Guardia anti-bloat: rimuove automaticamente eventuali PDF Base64 residui in memoria
    if (typeof Core.state.siteConfig.portfolio.pdfUrl === "string" &&
        Core.state.siteConfig.portfolio.pdfUrl.startsWith("data:")) {
      Core.state.siteConfig.portfolio.pdfUrl = "";
      Core.state.siteConfig.portfolio.pdfPeso = "";
      Core.state.siteConfig.portfolio.pdfPagesCount = 0;
    }

    return Core.state.siteConfig.portfolio;
  }

  function fileToDataUrlAndBase64(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => {
        const dataUrl = String(r.result);
        resolve({ dataUrl, base64: dataUrl.split(",")[1] });
      };
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  }

  function checkWeight(file, label) {
    const Core = getCore();
    if (file.size > MAX_GH_BYTES) {
      Core.showToast(
        `${label} pesa ${Core.formatBytes(file.size)} (> 24 MB): supera il limite GitHub. Caricalo su un link esterno (es. Cloudflare R2) e incolla l'URL.`,
        "error"
      );
      return false;
    }
    if (file.size > WARN_BYTES) {
      Core.showToast(`Nota: ${label} pesa ${Core.formatBytes(file.size)}. L'upload richiederà qualche secondo.`);
    }
    return true;
  }

  function notify(markDirty = true) {
    try { onChangeCb(markDirty); } catch (_) {}
  }

  function syncSourcePanels() {
    const pf = ensurePf();
    const isImg = pf.sourceType === "images";
    const sw = $("pf-source-switch");
    if (sw) {
      sw.querySelectorAll("[data-pf-src]").forEach(btn => {
        btn.classList.toggle("is-active", btn.dataset.pfSrc === pf.sourceType);
      });
    }
    $("pf-panel-pdf")?.classList.toggle("is-hidden", isImg);
    $("pf-panel-images")?.classList.toggle("is-hidden", !isImg);
    renderPdfStatusUI();
    renderPagesGridUI();
  }

  function renderPdfStatusUI() {
    const Core = getCore();
    const { esc } = Core;
    const pf = ensurePf();
    const box = $("pf-pdf-status");
    if (!box) return;

    if (!pf.pdfUrl && !pendingPdfUpload) {
      box.innerHTML = `<div class="adm-cover-empty">Nessun PDF impostato. Carica un file PDF qui sopra oppure incolla un link diretto.</div>`;
      return;
    }

    const displayUrl = pendingPdfUpload
      ? `Pronto per pubblicazione: ${pendingPdfUpload.filename}`
      : pf.pdfUrl;

    box.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 13px;border:1.5px solid var(--ink);border-radius:12px;background:#ffffff;flex-wrap:wrap;">
        <div style="min-width:0;flex:1;">
          <div style="font-size:0.82rem;font-weight:700;word-break:break-all;">${esc(displayUrl)}</div>
          <div class="adm-card-sub">
            ${pf.pdfPeso ? `${esc(pf.pdfPeso)} · ` : ""}${pf.pdfPagesCount > 0 ? `${pf.pdfPagesCount} pagine rilevate` : "PDF pronto per lo sfoglio"}
          </div>
        </div>
        <button type="button" class="adm-btn is-sm is-danger" id="btn-pf-clear-pdf">Rimuovi PDF</button>
      </div>
    `;

    $("btn-pf-clear-pdf")?.addEventListener("click", () => {
      revokePendingPdfPreview();
      pendingPdfUpload = null;
      pf.pdfUrl = "";
      pf.pdfPeso = "";
      pf.pdfPagesCount = 0;
      if ($("pf-pdf-url")) $("pf-pdf-url").value = "";
      renderPdfStatusUI();
      notify(true);
    });
  }

  function renderPagesGridUI() {
    const Core = getCore();
    const { esc } = Core;
    const pf = ensurePf();
    const countPill = $("pf-pages-count-pill");
    if (countPill) countPill.textContent = String(pf.pages.length);

    const grid = $("pf-pages-grid");
    if (!grid) return;

    if (!pf.pages.length) {
      grid.innerHTML = `<div style="grid-column:1/-1;font-size:0.78rem;color:var(--muted);text-align:center;padding:12px 0;">Nessuna pagina caricata. Trascina qui le tue tavole o pagine in PNG / JPG / WebP.</div>`;
      return;
    }

    grid.innerHTML = pf.pages.map((p, idx) => `
      <div class="adm-photo-card" draggable="true" data-pf-pidx="${idx}">
        <div class="adm-photo-thumb" style="aspect-ratio:1.414/1;background:#f0f0ec;">
          <img src="${esc(p.url)}" alt="" style="object-fit:contain;">
          <span class="photo-badge-cover">${idx === 0 ? "COPERTINA · 01" : `PAG. ${String(idx + 1).padStart(2, "0")}`}</span>
        </div>
        <div class="adm-photo-body">
          <div class="adm-photo-actions">
            <button type="button" class="adm-btn is-sm" data-pf-left="${idx}" ${idx === 0 ? "disabled" : ""} title="Sposta indietro">←</button>
            <button type="button" class="adm-btn is-sm" data-pf-right="${idx}" ${idx === pf.pages.length - 1 ? "disabled" : ""} title="Sposta avanti">→</button>
            <button type="button" class="adm-btn is-sm is-danger" data-pf-del="${idx}" title="Rimuovi pagina">✕</button>
          </div>
        </div>
      </div>
    `).join("");

    grid.querySelectorAll("[data-pf-left]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.pfLeft);
        if (i <= 0) return;
        [pf.pages[i - 1], pf.pages[i]] = [pf.pages[i], pf.pages[i - 1]];
        renderPagesGridUI();
        notify(true);
      });
    });

    grid.querySelectorAll("[data-pf-right]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.pfRight);
        if (i >= pf.pages.length - 1) return;
        [pf.pages[i], pf.pages[i + 1]] = [pf.pages[i + 1], pf.pages[i]];
        renderPagesGridUI();
        notify(true);
      });
    });

    grid.querySelectorAll("[data-pf-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        pf.pages.splice(Number(btn.dataset.pfDel), 1);
        renderPagesGridUI();
        notify(true);
      });
    });

    grid.querySelectorAll("[data-pf-pidx]").forEach(card => {
      card.addEventListener("dragstart", () => {
        dragIdx = Number(card.dataset.pfPidx);
        card.classList.add("is-dragging");
      });
      card.addEventListener("dragend", () => {
        card.classList.remove("is-dragging");
        dragIdx = -1;
      });
      card.addEventListener("dragover", e => e.preventDefault());
      card.addEventListener("drop", e => {
        e.preventDefault();
        const target = Number(card.dataset.pfPidx);
        if (dragIdx < 0 || dragIdx === target) return;
        const [moved] = pf.pages.splice(dragIdx, 1);
        pf.pages.splice(target, 0, moved);
        renderPagesGridUI();
        notify(true);
      });
    });
  }

  async function detectPdfPagesCount(srcUrl) {
    if (!srcUrl || !global.GiparcPortfolio) return 0;
    try {
      const pdfjsLib = await global.GiparcPortfolio.ensurePdfJs();
      const doc = await pdfjsLib.getDocument(srcUrl).promise;
      return doc.numPages || 0;
    } catch (_) {
      return 0;
    }
  }

  async function handlePdfFile(fileList) {
    const file = fileList && fileList[0];
    if (!file) return;
    const Core = getCore();
    if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) {
      Core.showToast("Seleziona un file PDF valido (.pdf)", "error");
      return;
    }
    if (!checkWeight(file, `PDF "${file.name}"`)) return;

    Core.showToast("Lettura PDF Portfolio...");
    const { base64 } = await fileToDataUrlAndBase64(file);
    const safe = Core.safeFileName(file.name) || "portfolio.pdf";
    const pf = ensurePf();

    revokePendingPdfPreview();
    const previewUrl = URL.createObjectURL(file);

    pendingPdfUpload = {
      base64,
      filename: `${Math.random().toString(36).slice(2, 6)}-${safe}`,
      previewUrl
    };

    // NON scrivere mai dataUrl in pf.pdfUrl: evita di iniettare Base64 in data/archivio.js
    pf.sourceType = "pdf";
    pf.pdfUrl = "";
    pf.pdfPeso = `PDF · ${Core.formatBytes(file.size)}`;
    pf.pdfPagesCount = await detectPdfPagesCount(previewUrl);

    syncSourcePanels();
    notify(true);
    Core.showToast(
      pf.pdfPagesCount > 0
        ? `PDF caricato (${pf.pdfPagesCount} pagine pronte allo sfoglio!)`
        : "PDF pronto per la pubblicazione",
      "ok"
    );
  }

  async function handlePageImages(fileList) {
    const files = Array.from(fileList || []).filter(f => f.type.startsWith("image/"));
    if (!files.length) return;
    const Core = getCore();
    const pf = ensurePf();
    const presetKey = $("pf-img-quality")?.value || "book_hq";

    Core.showToast(`Elaborazione ad alta qualità di ${files.length} pagine...`);
    let added = 0;

    for (const file of files) {
      if (!checkWeight(file, `Pagina "${file.name}"`)) continue;
      if (presetKey === "original" || typeof compressImgFn !== "function") {
        const { dataUrl, base64 } = await fileToDataUrlAndBase64(file);
        const safe = Core.safeFileName(file.name) || "pagina.png";
        pf.pages.push({
          url: dataUrl,
          titolo: Core.cleanFileTitle(file.name),
          needsUpload: true,
          base64,
          filename: `p-${String(pf.pages.length + 1).padStart(2, "0")}-${Math.random().toString(36).slice(2, 5)}-${safe}`
        });
        added++;
      } else {
        const processed = await compressImgFn(file, presetKey);
        pf.pages.push({
          url: processed.previewUrl,
          titolo: Core.cleanFileTitle(file.name),
          needsUpload: true,
          base64: processed.base64,
          filename: `p-${String(pf.pages.length + 1).padStart(2, "0")}-${processed.filename}`
        });
        added++;
      }
    }

    pf.sourceType = "images";
    syncSourcePanels();
    notify(true);
    if (added) Core.showToast(`${added} pagine aggiunte al Book Portfolio`, "ok");
  }

  async function uploadPendingPortfolioAssets(showToastFn) {
    const Core = getCore();
    const pf = ensurePf();

    if (pendingPdfUpload && pendingPdfUpload.base64) {
      const repoPath = `files/portfolio/${pendingPdfUpload.filename}`;
      if (showToastFn) showToastFn(`Upload PDF Portfolio (${pf.pdfPeso || "PDF"})...`);
      await Core.ghPutFile(repoPath, pendingPdfUpload.base64, `Upload Portfolio PDF ${pendingPdfUpload.filename}`);
      pf.pdfUrl = repoPath;
      revokePendingPdfPreview();
      pendingPdfUpload = null;
    }

    for (let i = 0; i < pf.pages.length; i++) {
      const p = pf.pages[i];
      if (!p.needsUpload || !p.base64) continue;
      const repoPath = `img/portfolio/${p.filename}`;
      if (showToastFn) showToastFn(`Upload pagina Portfolio ${i + 1}/${pf.pages.length}...`);
      await Core.ghPutFile(repoPath, p.base64, `Upload pagina Portfolio ${i + 1}`);
      p.url = repoPath;
      p.needsUpload = false;
      delete p.base64;
    }

    Core.state.siteConfig.portfolioAttivo = Boolean(pf.attivo);
    renderPdfStatusUI();
    renderPagesGridUI();
  }

  function loadForm() {
    const pf = ensurePf();
    if ($("pf-attivo")) $("pf-attivo").checked = Boolean(pf.attivo);
    if ($("pf-titolo")) $("pf-titolo").value = pf.titolo || "";
    if ($("pf-anno")) $("pf-anno").value = pf.anno || "";
    if ($("pf-sottotitolo")) $("pf-sottotitolo").value = pf.sottotitolo || "";
    if ($("pf-allow-download")) $("pf-allow-download").checked = pf.allowDownload !== false;
    if ($("pf-pdf-url")) {
      $("pf-pdf-url").value = pf.pdfUrl && !pf.pdfUrl.startsWith("data:") ? pf.pdfUrl : "";
    }
    syncSourcePanels();
  }

  function syncFromInputs() {
    const pf = ensurePf();
    if ($("pf-attivo")) pf.attivo = $("pf-attivo").checked;
    if ($("pf-titolo")) pf.titolo = $("pf-titolo").value.trim() || "Portfolio - Architettura & Ingegneria";
    if ($("pf-anno")) pf.anno = $("pf-anno").value.trim() || "2026";
    if ($("pf-sottotitolo")) pf.sottotitolo = $("pf-sottotitolo").value.trim();
    if ($("pf-allow-download")) pf.allowDownload = $("pf-allow-download").checked;
    getCore().state.siteConfig.portfolioAttivo = pf.attivo;
  }

  function bindDropzone(dzId, inputId, handler) {
    const dz = $(dzId);
    const inp = $(inputId);
    if (!dz || !inp) return;
    dz.addEventListener("click", () => inp.click());
    dz.addEventListener("dragover", e => { e.preventDefault(); dz.classList.add("is-dragover"); });
    dz.addEventListener("dragleave", () => dz.classList.remove("is-dragover"));
    dz.addEventListener("drop", e => {
      e.preventDefault();
      dz.classList.remove("is-dragover");
      handler(e.dataTransfer.files);
    });
    inp.addEventListener("change", e => {
      handler(e.target.files);
      e.target.value = "";
    });
  }

  function init(opts = {}) {
    compressImgFn = opts.compressImageFile || null;
    onChangeCb = typeof opts.onChange === "function" ? opts.onChange : () => {};

    ["pf-attivo", "pf-titolo", "pf-anno", "pf-sottotitolo", "pf-allow-download"].forEach(id => {
      const el = $(id);
      if (!el) return;
      const evt = el.type === "checkbox" ? "change" : "input";
      el.addEventListener(evt, () => {
        syncFromInputs();
        notify(true);
      });
    });

    const sw = $("pf-source-switch");
    if (sw) {
      sw.querySelectorAll("[data-pf-src]").forEach(btn => {
        btn.addEventListener("click", () => {
          const pf = ensurePf();
          pf.sourceType = btn.dataset.pfSrc === "images" ? "images" : "pdf";
          syncSourcePanels();
          notify(true);
        });
      });
    }

    bindDropzone("pf-pdf-dropzone", "pf-pdf-file", handlePdfFile);
    bindDropzone("pf-pages-dropzone", "pf-pages-file", handlePageImages);

    $("btn-pf-set-pdf-url")?.addEventListener("click", async () => {
      const url = ($("pf-pdf-url")?.value || "").trim();
      if (!url) return;
      const pf = ensurePf();
      revokePendingPdfPreview();
      pendingPdfUpload = null;
      pf.sourceType = "pdf";
      pf.pdfUrl = url;
      pf.pdfPeso = "PDF";
      pf.pdfPagesCount = await detectPdfPagesCount(url);
      syncSourcePanels();
      notify(true);
      getCore().showToast("Link PDF Portfolio impostato", "ok");
    });

    $("btn-pf-add-page-url")?.addEventListener("click", () => {
      const url = ($("pf-page-url")?.value || "").trim();
      if (!url) return;
      const pf = ensurePf();
      pf.pages.push({
        url,
        titolo: `Pagina ${pf.pages.length + 1}`,
        needsUpload: false
      });
      $("pf-page-url").value = "";
      pf.sourceType = "images";
      syncSourcePanels();
      notify(true);
    });

    $("btn-pf-test-reader")?.addEventListener("click", () => {
      syncFromInputs();
      const pf = ensurePf();
      const previewPf = (pendingPdfUpload && pendingPdfUpload.previewUrl)
        ? { ...pf, pdfUrl: pendingPdfUpload.previewUrl }
        : pf;
      if (!global.GiparcPortfolio || !global.GiparcPortfolio.hasReadableContent(previewPf)) {
        getCore().showToast("Carica prima un PDF o almeno una pagina immagine per provare lo sfoglio!", "error");
        return;
      }
      global.GiparcPortfolio.openReader({ ...getCore().state.siteConfig, portfolio: previewPf }, 1);
    });

    loadForm();
  }

  global.AdminPortfolio = {
    init,
    loadForm,
    syncFromInputs,
    uploadPendingPortfolioAssets
  };
})(window);
