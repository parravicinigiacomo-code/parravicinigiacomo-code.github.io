/* ==========================================================================
   GIP-ARC — MOTORE PORTFOLIO BOOK SFOGLIABILE (js/portfolio-book.js)
   Unifica sorgenti PDF (pdf.js ad alta risoluzione dinamica) e Pagine Immagine
   (PNG / JPG / WebP) in un'unica esperienza di Book cartaceo a pagina intera:
   frecce tastiera, swipe trackpad a 2 dita, swipe touch mobile, animazione
   volta-pagina 3D e Zoom & Pan nitido fino a 4×.
   ========================================================================== */

(function (global) {
  "use strict";

  const PDFJS_CDN_SCRIPT = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js";
  const PDFJS_CDN_WORKER = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
  let pdfJsPromise = null;

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function clamp(v, a, b) {
    return Math.min(b, Math.max(a, v));
  }

  function ensurePdfJs() {
    if (global.GiparcMedia && typeof global.GiparcMedia.loadPdfJs === "function") {
      return global.GiparcMedia.loadPdfJs();
    }
    if (global.pdfjsLib) {
      if (!global.pdfjsLib.GlobalWorkerOptions.workerSrc) {
        global.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_CDN_WORKER;
      }
      return Promise.resolve(global.pdfjsLib);
    }
    if (pdfJsPromise) return pdfJsPromise;
    pdfJsPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = PDFJS_CDN_SCRIPT;
      s.async = true;
      s.onload = () => {
        if (global.pdfjsLib) {
          global.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_CDN_WORKER;
          resolve(global.pdfjsLib);
        } else {
          reject(new Error("pdf.js non disponibile"));
        }
      };
      s.onerror = () => {
        pdfJsPromise = null;
        reject(new Error("Errore caricamento pdf.js"));
      };
      document.head.appendChild(s);
    });
    return pdfJsPromise;
  }

  function normalizePortfolioConfig(siteCfg) {
    const base = siteCfg || global.SITE_CONFIG || {};
    const raw = (base && typeof base.portfolio === "object" && base.portfolio) || {};
    const pages = Array.isArray(raw.pages)
      ? raw.pages.filter(p => p && String(p.url || "").trim()).map((p, idx) => ({
          url: String(p.url).trim(),
          titolo: String(p.titolo || `Pagina ${idx + 1}`).trim()
        }))
      : [];
    const attivo = typeof raw.attivo === "boolean" ? raw.attivo : Boolean(base.portfolioAttivo);
    const sourceType = raw.sourceType === "images" ? "images" : "pdf";
    const pdfUrl = String(raw.pdfUrl || "").trim();
    return {
      attivo,
      titolo: String(raw.titolo || "").trim() || "Portfolio — Architettura & Ingegneria",
      sottotitolo: String(raw.sottotitolo || "").trim() || "Selezione curata di progetti ed elaborati tecnici.",
      anno: String(raw.anno || "").trim() || "2026",
      sourceType,
      pdfUrl,
      pdfPeso: String(raw.pdfPeso || "").trim(),
      pdfPagesCount: Number(raw.pdfPagesCount) || 0,
      allowDownload: raw.allowDownload !== false,
      pages,
      ownerName: String(base.nome || "Giacomo Parravicini").trim()
    };
  }

  function hasReadableContent(pf) {
    if (pf.sourceType === "images") return pf.pages.length > 0;
    return Boolean(pf.pdfUrl);
  }

  /* ================= 1. LANDING PAGE HTML & COPERTINA AUTOMATICA ================= */
  function buildLandingHTML(siteCfg, options = {}) {
    const pf = normalizePortfolioConfig(siteCfg);
    const isPreview = Boolean(options.isPreview);

    if (!pf.attivo) {
      return `
        <section class="wip-stage">
          <span class="wip-badge">
            <span class="wip-dot" aria-hidden="true">
              <span class="ka-ping-ring"></span>
              <span class="ka-ping-ring delay"></span>
            </span>
            Work in Progress
          </span>
          <h1 class="wip-title">Portfolio in allestimento.</h1>
          <p class="wip-text">
            Il book con la selezione curata dei progetti architettonici e ingegneristici è in fase di impaginazione.
            Nel frattempo puoi esplorare l'archivio completo.
          </p>
          <div class="wip-actions">
            <a href="#archivio" class="btn-black">← Torna all'Archivio</a>
          </div>
        </section>
      `;
    }

    const ready = hasReadableContent(pf);
    const initialCount = pf.sourceType === "images"
      ? pf.pages.length
      : (pf.pdfPagesCount > 0 ? pf.pdfPagesCount : 0);

    const countBadgeHTML = initialCount > 0
      ? `<span class="pbook-badge is-accent notranslate" data-pbook-count-badge>${initialCount} ${initialCount === 1 ? "pagina" : "pagine"}</span>`
      : `<span class="pbook-badge is-accent notranslate" data-pbook-count-badge style="display:none;"></span>`;

    let coverInnerHTML = "";
    if (pf.sourceType === "images" && pf.pages.length) {
      coverInnerHTML = `<img src="${esc(pf.pages[0].url)}" alt="${esc(pf.titolo)}">`;
    } else if (pf.sourceType === "pdf" && pf.pdfUrl) {
      coverInnerHTML = `<canvas data-pbook-cover-canvas></canvas>`;
    } else {
      coverInnerHTML = `
        <div class="pbook-cover-placeholder">
          <div class="pbook-cover-ph-top notranslate">
            <span>GIP-ARC · BOOK</span>
            <span>${esc(pf.anno)}</span>
          </div>
          <div class="pbook-cover-ph-title">${esc(pf.titolo)}</div>
          <div class="pbook-cover-ph-top">
            <span>${esc(pf.ownerName)}</span>
            <span>${ready ? "APRI ⤢" : "IN PREPARAZIONE"}</span>
          </div>
        </div>
      `;
    }

    const canDownloadPdf = pf.allowDownload && Boolean(pf.pdfUrl) && !pf.pdfUrl.startsWith("data:");

    return `
      <section class="pbook-landing" data-pbook-landing>
        <div class="pbook-cover-showcase">
          <div class="pbook-volume" ${ready ? 'role="button" tabindex="0" data-open-pbook' : ""} aria-label="Apri ${esc(pf.titolo)} a schermo intero">
            <div class="pbook-spine-crease" aria-hidden="true"></div>
            <div class="pbook-volume-cover">
              ${coverInnerHTML}
            </div>
            ${ready ? `<span class="pbook-open-pill">Sfoglia a schermo intero ⤢</span>` : ""}
          </div>
        </div>

        <div class="pbook-meta-col">
          <div class="pbook-eyebrow-row">
            <span class="pbook-badge notranslate">PORTFOLIO · ${esc(pf.anno)}</span>
            ${countBadgeHTML}
          </div>

          <h1 class="pbook-heading">${esc(pf.titolo)}</h1>
          ${pf.sottotitolo ? `<p class="pbook-subtitle">${esc(pf.sottotitolo)}</p>` : ""}

          <div class="pbook-cta-row">
            ${ready
              ? `<button type="button" class="btn-black pbook-cta-primary" data-open-pbook>Apri Portfolio ⤢</button>`
              : `<span class="pbook-badge" style="padding:10px 14px;">Carica un PDF o le pagine immagine in Studio Admin</span>`}
            ${canDownloadPdf && !isPreview
              ? `<a class="btn-black pbook-cta-ghost" href="${esc(pf.pdfUrl)}" target="_blank" rel="noopener" download>Scarica PDF${pf.pdfPeso ? ` (${esc(pf.pdfPeso)})` : ""} ↓</a>`
              : ""}
          </div>

          <div class="pbook-gesture-note">
            Esperienza Book a pagina intera · Sfoglia con frecce <strong>← / →</strong>, swipe a due dita sul trackpad o swipe su smartphone · Doppio clic o pinch per Zoom ad alta risoluzione.
          </div>
        </div>
      </section>
    `;
  }

  async function mountLanding(rootEl, siteCfg) {
    const scope = rootEl || document;
    const landing = scope.querySelector && scope.querySelector("[data-pbook-landing]");
    if (!landing) return;
    const pf = normalizePortfolioConfig(siteCfg);

    landing.querySelectorAll("[data-open-pbook]").forEach(el => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        openReader(siteCfg, 1);
      });
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openReader(siteCfg, 1);
        }
      });
    });

    // Se la sorgente è un PDF, renderizza automaticamente Pagina 1 come copertina cartacea nitida!
    const coverCanvas = landing.querySelector("[data-pbook-cover-canvas]");
    const countBadge = landing.querySelector("[data-pbook-count-badge]");
    if (coverCanvas && pf.sourceType === "pdf" && pf.pdfUrl) {
      try {
        const pdfjsLib = await ensurePdfJs();
        const doc = await pdfjsLib.getDocument(pf.pdfUrl).promise;
        if (countBadge && doc.numPages) {
          countBadge.textContent = `${doc.numPages} ${doc.numPages === 1 ? "pagina" : "pagine"}`;
          countBadge.style.display = "inline-block";
        }
        const page1 = await doc.getPage(1);
        const vp1 = page1.getViewport({ scale: 1 });
        const targetW = Math.min(1200, Math.max(640, (coverCanvas.parentElement?.clientWidth || 540) * Math.min(global.devicePixelRatio || 1, 2)));
        const scale = targetW / Math.max(1, vp1.width);
        const vp = page1.getViewport({ scale });
        coverCanvas.width = Math.round(vp.width);
        coverCanvas.height = Math.round(vp.height);
        const ctx = coverCanvas.getContext("2d", { alpha: false });
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, coverCanvas.width, coverCanvas.height);
        await page1.render({ canvasContext: ctx, viewport: vp }).promise;
      } catch (_) {
        // Fallback tipografico pulito se il PDF esterno blocca CORS in anteprima
        const wrap = coverCanvas.parentElement;
        if (wrap) {
          wrap.innerHTML = `
            <div class="pbook-cover-placeholder">
              <div class="pbook-cover-ph-top notranslate"><span>PORTFOLIO PDF</span><span>${esc(pf.anno)}</span></div>
              <div class="pbook-cover-ph-title">${esc(pf.titolo)}</div>
              <div class="pbook-cover-ph-top"><span>${esc(pf.ownerName)}</span><span>APRI ⤢</span></div>
            </div>
          `;
        }
      }
    }
  }

  /* ================= 2. FULLSCREEN TACTILE BOOK READER ================= */
  let modalEl = null;
  const reader = {
    open: false,
    pf: null,
    pdfDoc: null,
    totalPages: 0,
    currentPage: 1,
    zoom: 1,
    minZoom: 1,
    maxZoom: 4,
    panX: 0,
    panY: 0,
    sheetW: 0,
    sheetH: 0,
    renderToken: 0,
    hiResTimer: 0,
    wheelLockUntil: 0,
    cache: new Map(), // key `${page}:${hiResBucket}` -> { dataUrlOrCanvas, w, h, ratio }
    pointers: new Map(),
    dragging: false,
    dragStartX: 0,
    dragStartY: 0,
    originPanX: 0,
    originPanY: 0,
    swipeDeltaX: 0,
    pinchStartDist: 0,
    pinchStartZoom: 1
  };

  const reducedMotion = Boolean(
    global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  function ensureModal() {
    if (modalEl && document.body.contains(modalEl)) return modalEl;
    modalEl = document.createElement("div");
    modalEl.className = "pbook-modal";
    modalEl.setAttribute("role", "dialog");
    modalEl.setAttribute("aria-modal", "true");
    modalEl.setAttribute("aria-label", "Portfolio Book Sfogliabile");

    modalEl.innerHTML = `
      <div class="pbook-topbar">
        <div class="pbook-top-left">
          <span class="pbook-counter-pill notranslate" id="pbook-counter">1 / 1</span>
          <span class="pbook-top-title" id="pbook-top-title">Portfolio</span>
        </div>
        <div class="pbook-top-controls">
          <button type="button" class="pbook-ctrl-btn notranslate" id="pbook-zoom-out" title="Riduci zoom (-)" aria-label="Riduci zoom">−</button>
          <span class="pbook-zoom-readout notranslate" id="pbook-zoom-readout">100%</span>
          <button type="button" class="pbook-ctrl-btn notranslate" id="pbook-zoom-in" title="Aumenta zoom (+)" aria-label="Aumenta zoom">+</button>
          <button type="button" class="pbook-ctrl-btn" id="pbook-zoom-fit" title="Adatta pagina intera">Adatta</button>
          <a class="pbook-ctrl-btn" id="pbook-dl-btn" href="#" target="_blank" rel="noopener" download style="display:none;">PDF ↓</a>
          <button type="button" class="pbook-ctrl-btn is-close notranslate" id="pbook-close" aria-label="Chiudi Portfolio">✕</button>
        </div>
      </div>

      <div class="pbook-stage" id="pbook-stage">
        <button type="button" class="pbook-nav-arrow pbook-nav-prev notranslate" id="pbook-prev" aria-label="Pagina precedente">‹</button>

        <div class="pbook-pan-layer" id="pbook-pan-layer">
          <div class="pbook-sheet" id="pbook-sheet">
            <div id="pbook-page-mount" style="width:100%;height:100%;"></div>
          </div>
        </div>

        <button type="button" class="pbook-nav-arrow pbook-nav-next notranslate" id="pbook-next" aria-label="Pagina successiva">›</button>

        <div class="pbook-loading is-hidden" id="pbook-loading">
          <span>Apertura Portfolio...</span>
        </div>
      </div>

      <div class="pbook-bottombar">
        <input type="range" class="pbook-scrubber" id="pbook-scrubber" min="1" max="1" value="1" aria-label="Scorri pagine del Portfolio">
        <span class="pbook-hint">← / → o swipe 2 dita per sfogliare · Doppio clic o pinch per Zoom</span>
      </div>
    `;

    document.body.appendChild(modalEl);
    bindModalEvents();
    return modalEl;
  }

  function applyPanZoomTransform() {
    if (!modalEl) return;
    const panLayer = modalEl.querySelector("#pbook-pan-layer");
    const stage = modalEl.querySelector("#pbook-stage");
    const readout = modalEl.querySelector("#pbook-zoom-readout");
    if (reader.zoom <= 1.01) {
      reader.zoom = 1;
      reader.panX = 0;
      reader.panY = 0;
    } else {
      const maxX = Math.max(0, (reader.sheetW * reader.zoom - stage.clientWidth) * 0.5 + 80);
      const maxY = Math.max(0, (reader.sheetH * reader.zoom - stage.clientHeight) * 0.5 + 80);
      reader.panX = clamp(reader.panX, -maxX, maxX);
      reader.panY = clamp(reader.panY, -maxY, maxY);
    }
    if (panLayer) {
      panLayer.style.transform = `translate3d(${reader.panX.toFixed(1)}px, ${reader.panY.toFixed(1)}px, 0) scale(${reader.zoom.toFixed(4)})`;
    }
    if (stage) {
      stage.classList.toggle("is-zoomed", reader.zoom > 1.02);
    }
    if (readout) {
      readout.textContent = `${Math.round(reader.zoom * 100)}%`;
    }
  }

  function setZoomLevel(nextZoom) {
    const prev = reader.zoom;
    reader.zoom = clamp(nextZoom, reader.minZoom, reader.maxZoom);
    applyPanZoomTransform();

    // Se è un PDF e abbiamo aumentato lo zoom, ri-renderizza nitidamente i vettori del PDF!
    if (reader.pf && reader.pf.sourceType === "pdf" && Math.abs(reader.zoom - prev) > 0.22) {
      clearTimeout(reader.hiResTimer);
      reader.hiResTimer = setTimeout(() => {
        if (reader.open && reader.zoom > 1.25) {
          renderPage(reader.currentPage, "none", true);
        }
      }, 180);
    }
  }

  function updateHudControls() {
    if (!modalEl) return;
    modalEl.querySelector("#pbook-counter").textContent = `${reader.currentPage} / ${Math.max(1, reader.totalPages)}`;
    modalEl.querySelector("#pbook-prev").disabled = reader.currentPage <= 1;
    modalEl.querySelector("#pbook-next").disabled = reader.currentPage >= reader.totalPages;
    const scrub = modalEl.querySelector("#pbook-scrubber");
    scrub.max = String(Math.max(1, reader.totalPages));
    scrub.value = String(reader.currentPage);
    scrub.disabled = reader.totalPages <= 1;
  }

  function computeFitBox(aspectRatio) {
    const stage = modalEl.querySelector("#pbook-stage");
    const isMob = global.innerWidth <= 860;
    const padX = isMob ? 20 : 136;
    const padY = isMob ? 24 : 44;
    const availW = Math.max(240, stage.clientWidth - padX);
    const availH = Math.max(240, stage.clientHeight - padY);

    let w = availW;
    let h = w / Math.max(0.2, aspectRatio);
    if (h > availH) {
      h = availH;
      w = h * aspectRatio;
    }
    return { w: Math.round(w), h: Math.round(h) };
  }

  /* Carica/renderizza una pagina (1-indexed) da PDF o da Array Immagini */
  async function loadPageEntry(pageNum, zoomFactor = 1) {
    const pf = reader.pf;
    const hiBucket = zoomFactor > 2.2 ? 3 : (zoomFactor > 1.3 ? 2 : 1);
    const cacheKey = `${pageNum}:${pf.sourceType === "pdf" ? hiBucket : 1}`;
    if (reader.cache.has(cacheKey)) {
      return reader.cache.get(cacheKey);
    }

    if (pf.sourceType === "images") {
      const item = pf.pages[pageNum - 1];
      if (!item) throw new Error("Pagina non trovata");
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = item.url;
      });
      const ratio = (img.naturalWidth || 1400) / Math.max(1, img.naturalHeight || 1000);
      const entry = { kind: "image", src: item.url, ratio };
      reader.cache.set(cacheKey, entry);
      return entry;
    }

    // Sorgente PDF tramite pdf.js
    const page = await reader.pdfDoc.getPage(pageNum);
    const vp1 = page.getViewport({ scale: 1 });
    const ratio = vp1.width / Math.max(1, vp1.height);
    const fit = computeFitBox(ratio);
    const dpr = Math.min(global.devicePixelRatio || 1, 2.25);
    const desiredPxW = fit.w * dpr * (hiBucket === 3 ? 2.6 : (hiBucket === 2 ? 1.85 : 1.15));
    const maxSafeScale = 4096 / Math.max(vp1.width, vp1.height);
    const renderScale = Math.min(maxSafeScale, Math.max(1, desiredPxW / Math.max(1, vp1.width)));

    const vp = page.getViewport({ scale: renderScale });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(vp.width);
    canvas.height = Math.round(vp.height);
    const ctx = canvas.getContext("2d", { alpha: false });
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;

    const entry = { kind: "canvas", canvas, ratio };
    reader.cache.set(cacheKey, entry);
    if (reader.cache.size > 10) {
      const firstKey = reader.cache.keys().next().value;
      reader.cache.delete(firstKey);
    }
    return entry;
  }

  function snapshotCurrentSheet() {
    const mount = modalEl && modalEl.querySelector("#pbook-page-mount");
    if (!mount || !mount.firstElementChild) return null;
    const child = mount.firstElementChild;
    if (child.tagName === "IMG") {
      const clone = document.createElement("img");
      clone.src = child.src;
      return clone;
    }
    if (child.tagName === "CANVAS" && child.width > 0 && child.height > 0) {
      const c = document.createElement("canvas");
      c.width = child.width;
      c.height = child.height;
      c.getContext("2d").drawImage(child, 0, 0);
      return c;
    }
    return null;
  }

  async function renderPage(targetPage, flipDir = "none", keepZoom = false) {
    if (!modalEl || !reader.pf) return;
    const clamped = clamp(Number(targetPage) || 1, 1, Math.max(1, reader.totalPages));
    const outgoingSnap = (flipDir !== "none" && !reducedMotion && !keepZoom) ? snapshotCurrentSheet() : null;

    reader.currentPage = clamped;
    if (!keepZoom) {
      reader.zoom = 1;
      reader.panX = 0;
      reader.panY = 0;
      applyPanZoomTransform();
    }
    updateHudControls();

    const myToken = ++reader.renderToken;
    const loadingEl = modalEl.querySelector("#pbook-loading");
    const sheetEl = modalEl.querySelector("#pbook-sheet");
    const mountEl = modalEl.querySelector("#pbook-page-mount");

    try {
      const entry = await loadPageEntry(clamped, keepZoom ? reader.zoom : 1);
      if (myToken !== reader.renderToken) return;

      const box = computeFitBox(entry.ratio);
      reader.sheetW = box.w;
      reader.sheetH = box.h;
      sheetEl.style.width = `${box.w}px`;
      sheetEl.style.height = `${box.h}px`;

      // Animazione cartacea volta-pagina
      sheetEl.querySelectorAll(".pbook-flip-ghost").forEach(g => g.remove());

      mountEl.innerHTML = "";
      if (entry.kind === "image") {
        const img = document.createElement("img");
        img.src = entry.src;
        img.alt = `${reader.pf.titolo} — Pagina ${clamped}`;
        mountEl.appendChild(img);
      } else {
        const c = document.createElement("canvas");
        c.width = entry.canvas.width;
        c.height = entry.canvas.height;
        c.getContext("2d").drawImage(entry.canvas, 0, 0);
        mountEl.appendChild(c);
      }

      if (outgoingSnap && flipDir === "next") {
        const ghost = document.createElement("div");
        ghost.className = "pbook-flip-ghost is-turning-next";
        ghost.appendChild(outgoingSnap);
        const shade = document.createElement("div");
        shade.className = "pbook-flip-shade";
        ghost.appendChild(shade);
        sheetEl.appendChild(ghost);
        ghost.addEventListener("animationend", () => ghost.remove(), { once: true });
      } else if (flipDir === "prev" && !reducedMotion) {
        const incomingClone = snapshotCurrentSheet();
        if (incomingClone) {
          const ghost = document.createElement("div");
          ghost.className = "pbook-flip-ghost is-turning-prev";
          ghost.appendChild(incomingClone);
          const shade = document.createElement("div");
          shade.className = "pbook-flip-shade";
          ghost.appendChild(shade);
          sheetEl.appendChild(ghost);
          ghost.addEventListener("animationend", () => ghost.remove(), { once: true });
        }
      }

      loadingEl.classList.add("is-hidden");

      // Preload silenzioso delle pagine adiacenti per sfoglio istantaneo
      [clamped + 1, clamped - 1, clamped + 2].forEach(adj => {
        if (adj >= 1 && adj <= reader.totalPages) {
          loadPageEntry(adj, 1).catch(() => {});
        }
      });
    } catch (_) {
      if (myToken !== reader.renderToken) return;
      loadingEl.innerHTML = `<span>Impossibile renderizzare la pagina ${clamped}.</span>`;
      loadingEl.classList.remove("is-hidden");
    }
  }

  function stepPage(delta) {
    if (!reader.open || reader.totalPages <= 1) return;
    const next = reader.currentPage + delta;
    if (next < 1 || next > reader.totalPages) return;
    renderPage(next, delta > 0 ? "next" : "prev", false);
  }

  function bindModalEvents() {
    const stage = modalEl.querySelector("#pbook-stage");
    const scrub = modalEl.querySelector("#pbook-scrubber");

    modalEl.querySelector("#pbook-close").addEventListener("click", closeReader);
    modalEl.querySelector("#pbook-prev").addEventListener("click", () => stepPage(-1));
    modalEl.querySelector("#pbook-next").addEventListener("click", () => stepPage(1));
    modalEl.querySelector("#pbook-zoom-in").addEventListener("click", () => setZoomLevel(reader.zoom * 1.32));
    modalEl.querySelector("#pbook-zoom-out").addEventListener("click", () => setZoomLevel(reader.zoom / 1.32));
    modalEl.querySelector("#pbook-zoom-fit").addEventListener("click", () => setZoomLevel(1));

    scrub.addEventListener("input", () => {
      const target = Number(scrub.value) || 1;
      if (target !== reader.currentPage) {
        renderPage(target, "none", false);
      }
    });

    // Doppio clic / doppio tap: alterna Adatta (100%) <-> Zoom 2.25x
    stage.addEventListener("dblclick", (e) => {
      if (e.target.closest(".pbook-nav-arrow")) return;
      if (reader.zoom > 1.15) {
        setZoomLevel(1);
      } else {
        setZoomLevel(2.25);
      }
    });

    // Trackpad 2-dita (swipe orizzontale per sfogliare + pinch ctrlKey per zoom + pan quando zoomato)
    stage.addEventListener("wheel", (e) => {
      if (!reader.open) return;
      e.preventDefault();

      if (e.ctrlKey || e.metaKey) {
        const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
        setZoomLevel(reader.zoom * factor);
        return;
      }

      if (reader.zoom > 1.03) {
        reader.panX -= e.deltaX;
        reader.panY -= e.deltaY;
        applyPanZoomTransform();
        return;
      }

      const now = performance.now();
      if (now < reader.wheelLockUntil) return;

      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.15 && Math.abs(e.deltaX) > 20) {
        reader.wheelLockUntil = now + 430;
        if (e.deltaX > 0) stepPage(1);
        else stepPage(-1);
      }
    }, { passive: false });

    // Pointer / Touch: Swipe 1 dito per sfogliare (a zoom 100%), Pan 1 dito (se zoomato), Pinch 2 dita per zoom
    stage.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".pbook-nav-arrow")) return;
      stage.setPointerCapture(e.pointerId);
      reader.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (reader.pointers.size === 1) {
        reader.dragging = true;
        stage.classList.add("is-dragging");
        reader.dragStartX = e.clientX;
        reader.dragStartY = e.clientY;
        reader.originPanX = reader.panX;
        reader.originPanY = reader.panY;
        reader.swipeDeltaX = 0;
      } else if (reader.pointers.size === 2) {
        reader.dragging = false;
        const pts = [...reader.pointers.values()];
        reader.pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        reader.pinchStartZoom = reader.zoom;
      }
    });

    stage.addEventListener("pointermove", (e) => {
      if (!reader.pointers.has(e.pointerId)) return;
      reader.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (reader.pointers.size === 2 && reader.pinchStartDist > 0) {
        const pts = [...reader.pointers.values()];
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        setZoomLevel(reader.pinchStartZoom * (dist / reader.pinchStartDist));
        return;
      }

      if (reader.pointers.size === 1 && reader.dragging) {
        const dx = e.clientX - reader.dragStartX;
        const dy = e.clientY - reader.dragStartY;
        if (reader.zoom > 1.03) {
          reader.panX = reader.originPanX + dx;
          reader.panY = reader.originPanY + dy;
          applyPanZoomTransform();
        } else {
          reader.swipeDeltaX = dx;
        }
      }
    });

    const endPointer = (e) => {
      if (!reader.pointers.has(e.pointerId)) return;
      const dx = e.clientX - reader.dragStartX;
      const dy = e.clientY - reader.dragStartY;
      const wasSingle = reader.pointers.size === 1 && reader.dragging;
      reader.pointers.delete(e.pointerId);

      if (reader.pointers.size === 0) {
        reader.dragging = false;
        stage.classList.remove("is-dragging");
        if (wasSingle && reader.zoom <= 1.03 && Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.3) {
          if (dx < 0) stepPage(1);
          else stepPage(-1);
        }
        reader.swipeDeltaX = 0;
      }
    };

    stage.addEventListener("pointerup", endPointer);
    stage.addEventListener("pointercancel", endPointer);

    document.addEventListener("keydown", (e) => {
      if (!reader.open) return;
      if (e.key === "Escape") { e.preventDefault(); closeReader(); }
      else if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") { e.preventDefault(); stepPage(1); }
      else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); stepPage(-1); }
      else if (e.key === "+" || e.key === "=") { e.preventDefault(); setZoomLevel(reader.zoom * 1.25); }
      else if (e.key === "-") { e.preventDefault(); setZoomLevel(reader.zoom / 1.25); }
      else if (e.key === "0") { e.preventDefault(); setZoomLevel(1); }
    });

    global.addEventListener("resize", () => {
      if (reader.open) {
        reader.cache.clear();
        renderPage(reader.currentPage, "none", false);
      }
    });
  }

  async function openReader(siteCfg, startPage = 1) {
    const pf = normalizePortfolioConfig(siteCfg);
    if (!hasReadableContent(pf)) return;

    const el = ensureModal();
    reader.pf = pf;
    reader.open = true;
    reader.cache.clear();
    reader.pdfDoc = null;
    reader.zoom = 1;
    reader.panX = 0;
    reader.panY = 0;

    el.querySelector("#pbook-top-title").textContent = pf.titolo;
    const dlBtn = el.querySelector("#pbook-dl-btn");
    if (pf.allowDownload && pf.pdfUrl && !pf.pdfUrl.startsWith("data:")) {
      dlBtn.href = pf.pdfUrl;
      dlBtn.style.display = "inline-flex";
    } else {
      dlBtn.style.display = "none";
    }

    const loadingEl = el.querySelector("#pbook-loading");
    loadingEl.innerHTML = `<span>Apertura Portfolio...</span>`;
    loadingEl.classList.remove("is-hidden");

    el.classList.add("is-open");
    document.body.style.overflow = "hidden";

    try {
      if (pf.sourceType === "images") {
        reader.totalPages = pf.pages.length;
      } else {
        const pdfjsLib = await ensurePdfJs();
        reader.pdfDoc = await pdfjsLib.getDocument(pf.pdfUrl).promise;
        reader.totalPages = reader.pdfDoc.numPages || 1;
      }
      await renderPage(startPage, "none", false);
    } catch (err) {
      loadingEl.innerHTML = `
        <span>Impossibile aprire il documento (${esc(err && err.message ? err.message : "errore di rete")}).</span>
        ${pf.pdfUrl ? `<a class="pbook-ctrl-btn" href="${esc(pf.pdfUrl)}" target="_blank" rel="noopener">Apri PDF in nuova scheda ↗</a>` : ""}
      `;
    }
  }

  function closeReader() {
    if (!modalEl || !reader.open) return;
    reader.open = false;
    modalEl.classList.remove("is-open");
    document.body.style.overflow = "";
  }

  global.GiparcPortfolio = {
    ensurePdfJs,
    normalizePortfolioConfig,
    hasReadableContent,
    buildLandingHTML,
    mountLanding,
    openReader,
    closeReader
  };
})(window);
