/* ==========================================================================
   GIP-ARC - MOTORI MEDIA EVOLUTI: VIDEO, GALLERIA 3 LIVELLI, TAVOLE & BOOK
   File: js/media-viewers.js
   ========================================================================== */

(function (global) {
  "use strict";

  const PDFJS_CDN_SCRIPT = "assets/vendor/pdf.min.js";
  const PDFJS_CDN_WORKER = "assets/vendor/pdf.worker.min.js";
  let pdfJsLoadPromise = null;

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function isVideoUrl(url) {
    const s = String(url || "").trim().toLowerCase();
    if (!s) return false;
    if (s.startsWith("data:video/")) return true;
    return /\.(mp4|webm|mov|m4v|ogv)(?:[?#].*)?$/i.test(s);
  }

  function isVideoEntry(entry) {
    if (!entry) return false;
    if (typeof entry === "string") return isVideoUrl(entry);
    if (entry.tipo === "video" || entry.mediaType === "video") return true;
    return isVideoUrl(entry.url || entry.src);
  }

  /* Carica pdf.js on-demand (zero peso sulle pagine senza PDF) */
  function loadPdfJs() {
    if (global.pdfjsLib) {
      if (!global.pdfjsLib.GlobalWorkerOptions.workerSrc) {
        global.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_CDN_WORKER;
      }
      return Promise.resolve(global.pdfjsLib);
    }
    if (pdfJsLoadPromise) return pdfJsLoadPromise;

    pdfJsLoadPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = PDFJS_CDN_SCRIPT;
      s.async = true;
      s.onload = () => {
        if (global.pdfjsLib) {
          global.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_CDN_WORKER;
          resolve(global.pdfjsLib);
        } else {
          reject(new Error("pdf.js non disponibile dopo il caricamento"));
        }
      };
      s.onerror = () => {
        pdfJsLoadPromise = null;
        reject(new Error("Impossibile caricare la libreria pdf.js"));
      };
      document.head.appendChild(s);
    });
    return pdfJsLoadPromise;
  }

  /* ================= 1. COPERTINA MEDIA (IMMAGINE O VIDEO LOOP) ================= */
  function buildCoverMediaHTML(url, className, altText, isVideoHint, eager = false) {
    if (!url) return "";
    const video = isVideoHint === true || isVideoHint === "video" || isVideoUrl(url);
    if (video) {
      return `<video class="${esc(className)}" src="${esc(url)}" autoplay muted loop playsinline preload="metadata" aria-label="${esc(altText)}"></video>`;
    }
    const loadAttr = eager ? `loading="eager" fetchpriority="high"` : `loading="lazy"`;
    return `<img class="${esc(className)}" src="${esc(url)}" alt="${esc(altText)}" ${loadAttr}>`;
  }

  /* ================= 2. GALLERIA A 3 LIVELLI + PINCH-TO-ZOOM ================= */
  function buildGallerySectionHTML(gallery, itemTitle, fitClass, isPreview = false, opts = {}) {
    if (!Array.isArray(gallery) || !gallery.length) return "";
    const isTravel = Boolean(opts && opts.isTravel);
    const isMobileNow = !isPreview && global.innerWidth <= 780;
    const defaultDensity = (isTravel && isMobileNow)
      ? 1
      : (gallery.length >= 12 ? 2 : (gallery.length <= 4 ? 1 : 2));

    const densityControls = `
      <div class="gallery-density-bar" data-gallery-density-bar role="group" aria-label="Densità galleria">
        <button type="button" class="gallery-density-btn ${defaultDensity === 1 ? "is-active" : ""}" data-density="1" aria-pressed="${defaultDensity === 1 ? "true" : "false"}" title="Dettaglio / Ampia">
          <svg viewBox="0 0 16 16" fill="currentColor"><rect x="1.5" y="2" width="5.5" height="12" rx="1.2"/><rect x="9" y="2" width="5.5" height="12" rx="1.2"/></svg>
          <span>Dettaglio</span>
        </button>
        <button type="button" class="gallery-density-btn ${defaultDensity === 2 ? "is-active" : ""}" data-density="2" aria-pressed="${defaultDensity === 2 ? "true" : "false"}" title="Griglia media">
          <svg viewBox="0 0 16 16" fill="currentColor"><rect x="1.5" y="2" width="3.7" height="5.2" rx="1"/><rect x="6.15" y="2" width="3.7" height="5.2" rx="1"/><rect x="10.8" y="2" width="3.7" height="5.2" rx="1"/><rect x="1.5" y="8.8" width="3.7" height="5.2" rx="1"/><rect x="6.15" y="8.8" width="3.7" height="5.2" rx="1"/><rect x="10.8" y="8.8" width="3.7" height="5.2" rx="1"/></svg>
          <span>Media</span>
        </button>
        <button type="button" class="gallery-density-btn ${defaultDensity === 3 ? "is-active" : ""}" data-density="3" aria-pressed="${defaultDensity === 3 ? "true" : "false"}" title="Panoramica (stile telefono)">
          <svg viewBox="0 0 16 16" fill="currentColor"><rect x="1.5" y="1.5" width="2.6" height="2.6" rx="0.6"/><rect x="5" y="1.5" width="2.6" height="2.6" rx="0.6"/><rect x="8.5" y="1.5" width="2.6" height="2.6" rx="0.6"/><rect x="12" y="1.5" width="2.6" height="2.6" rx="0.6"/><rect x="1.5" y="6.7" width="2.6" height="2.6" rx="0.6"/><rect x="5" y="6.7" width="2.6" height="2.6" rx="0.6"/><rect x="8.5" y="6.7" width="2.6" height="2.6" rx="0.6"/><rect x="12" y="6.7" width="2.6" height="2.6" rx="0.6"/><rect x="1.5" y="11.9" width="2.6" height="2.6" rx="0.6"/><rect x="5" y="11.9" width="2.6" height="2.6" rx="0.6"/><rect x="8.5" y="11.9" width="2.6" height="2.6" rx="0.6"/><rect x="12" y="11.9" width="2.6" height="2.6" rx="0.6"/></svg>
          <span>Panoramica</span>
        </button>
      </div>
    `;

    return `
      <section class="section-divider" data-gallery-section>
        <div class="section-head-row">
          <h3 class="section-heading">Galleria (${gallery.length})</h3>
          ${densityControls}
        </div>
        <div class="gallery-grid density-${defaultDensity} ${isTravel ? "is-travel-gallery" : ""} ${fitClass || ""}" data-gallery-grid data-density-level="${defaultDensity}">
          ${gallery.map((media, idx) => {
            const isVid = isVideoEntry(media);
            const src = media.url || media.src || "";
            const loadAttr = idx < 4
              ? `loading="eager" fetchpriority="${idx < 2 ? "high" : "auto"}" decoding="async"`
              : `loading="eager" decoding="async"`;
            const clickAttr = isPreview
              ? ""
              : `tabindex="0" role="button" aria-label="Apri media ${idx + 1} di ${gallery.length}" onclick="openLightbox(${idx})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openLightbox(${idx});}"`;
            return `
              <figure class="gallery-item" ${clickAttr}>
                <div class="gallery-img-wrap">
                  ${isVid
                    ? `<video src="${esc(src)}" muted playsinline preload="metadata"></video><span class="gallery-video-badge notranslate">▶ VIDEO</span>`
                    : `<img src="${esc(src)}" alt="${esc(media.caption || itemTitle)}" ${loadAttr}>`}
                </div>
                ${media.caption ? `<figcaption class="gallery-cap">${esc(media.caption)}</figcaption>` : ""}
              </figure>
            `;
          }).join("")}
        </div>
      </section>
    `;
  }

  function bindGalleryControls(rootEl) {
    const root = rootEl || document;
    root.querySelectorAll("[data-gallery-section]").forEach(sec => {
      const grid = sec.querySelector("[data-gallery-grid]");
      const bar = sec.querySelector("[data-gallery-density-bar]");
      if (!grid || !bar) return;

      const setLevel = (lvl) => {
        const clamped = Math.max(1, Math.min(3, Number(lvl) || 2));
        grid.dataset.densityLevel = String(clamped);
        grid.classList.remove("density-1", "density-2", "density-3");
        grid.classList.add(`density-${clamped}`);
        bar.querySelectorAll("[data-density]").forEach(b => {
          const on = Number(b.dataset.density) === clamped;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", String(on));
        });
      };

      bar.querySelectorAll("[data-density]").forEach(btn => {
        btn.addEventListener("click", () => setLevel(btn.dataset.density));
      });

      // Pinch-to-zoom stile galleria smartphone su dispositivi touch
      let pinchStartDist = 0;
      let pinchLocked = false;
      grid.addEventListener("touchstart", (e) => {
        if (e.touches.length === 2) {
          pinchStartDist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
          pinchLocked = false;
        }
      }, { passive: true });

      grid.addEventListener("touchmove", (e) => {
        if (e.touches.length !== 2 || !pinchStartDist || pinchLocked) return;
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        const delta = dist - pinchStartDist;
        const cur = Number(grid.dataset.densityLevel || 2);
        if (delta < -42 && cur < 3) {
          setLevel(cur + 1); // Stringi dita → zoom-out (mosaico più fitto)
          pinchLocked = true;
        } else if (delta > 42 && cur > 1) {
          setLevel(cur - 1); // Allarga dita → zoom-in (più dettaglio)
          pinchLocked = true;
        }
      }, { passive: true });

      grid.addEventListener("touchend", () => {
        pinchStartDist = 0;
        pinchLocked = false;
      }, { passive: true });
    });
  }

  /* ================= 3. SEZIONE VIDEO RENDER / ANIMAZIONI ================= */
  function buildVideoRenderHTML(videos) {
    if (!Array.isArray(videos) || !videos.length) return "";
    return `
      <section class="section-divider">
        <div class="section-head-row">
          <h3 class="section-heading">Video &amp; Render (${videos.length})</h3>
        </div>
        <div class="video-render-stack">
          ${videos.map((v, idx) => {
            const src = v.url || v.src || "";
            if (!src) return "";
            const title = v.titolo || `Video ${idx + 1}`;
            return `
              <figure class="video-render-card">
                <div class="video-render-stage">
                  <video src="${esc(src)}" controls playsinline preload="metadata"${v.poster ? ` poster="${esc(v.poster)}"` : ""}></video>
                </div>
                ${(title || v.didascalia) ? `
                  <figcaption class="video-render-meta">
                    <span class="video-render-title">${esc(title)}</span>
                    ${v.didascalia ? `<span class="video-render-cap">${esc(v.didascalia)}</span>` : ""}
                  </figcaption>
                ` : ""}
              </figure>
            `;
          }).join("")}
        </div>
      </section>
    `;
  }

  /* ================= 4. SEZIONE TAVOLE + FULLSCREEN ZOOM & PAN ================= */
  let activeTavole = [];
  let activeTavolaIdx = 0;
  let tvEl = null;

  const panState = {
    scale: 1,
    minScale: 0.25,
    maxScale: 6,
    tx: 0,
    ty: 0,
    naturalW: 1,
    naturalH: 1,
    dragging: false,
    pointers: new Map(),
    dragStartX: 0,
    dragStartY: 0,
    dragOriginTx: 0,
    dragOriginTy: 0,
    pinchStartDist: 0,
    pinchStartScale: 1,
    pinchCenterX: 0,
    pinchCenterY: 0
  };

  function buildTavoleHTML(tavole, isPreview = false) {
    if (!Array.isArray(tavole) || !tavole.length) return "";
    return `
      <section class="section-divider">
        <div class="section-head-row">
          <h3 class="section-heading">Tavole (${tavole.length})</h3>
        </div>
        <div class="tavole-stack">
          ${tavole.map((t, idx) => {
            const src = t.url || t.src || "";
            if (!src) return "";
            const num = String(idx + 1).padStart(2, "0");
            const title = t.titolo || `Tavola ${num}`;
            const openAttr = isPreview ? "" : `onclick="GiparcMedia.openTavolaViewer(${idx})"`;
            return `
              <figure class="tavola-card">
                <div class="tavola-bar">
                  <div class="tavola-bar-left">
                    <span class="tavola-index notranslate">TAV. ${num}</span>
                    <span class="tavola-title">${esc(title)}</span>
                    ${t.formato ? `<span class="tavola-format-badge notranslate">${esc(t.formato)}</span>` : ""}
                  </div>
                  ${!isPreview ? `<button type="button" class="tavola-zoom-cta" ${openAttr}>Zoom &amp; Pan ⤢</button>` : ""}
                </div>
                <div class="tavola-frame" ${openAttr}>
                  <img src="${esc(src)}" alt="${esc(title)}" loading="lazy">
                </div>
                ${t.didascalia ? `<figcaption class="tavola-caption">${esc(t.didascalia)}</figcaption>` : ""}
              </figure>
            `;
          }).join("")}
        </div>
      </section>
    `;
  }

  function setActiveTavole(tavole) {
    activeTavole = Array.isArray(tavole) ? tavole.filter(t => t && (t.url || t.src)) : [];
  }

  function applyTavolaTransform() {
    if (!tvEl) return;
    const img = tvEl.querySelector(".tv-canvas-img");
    const readout = tvEl.querySelector(".tv-zoom-readout");
    if (img) {
      img.style.transform = `translate3d(${panState.tx.toFixed(1)}px, ${panState.ty.toFixed(1)}px, 0) scale(${panState.scale.toFixed(4)})`;
    }
    if (readout) {
      readout.textContent = `${Math.round(panState.scale * 100)}%`;
    }
  }

  function fitTavolaToStage() {
    if (!tvEl) return;
    const stage = tvEl.querySelector(".tv-stage");
    if (!stage) return;
    const sw = stage.clientWidth;
    const sh = stage.clientHeight;
    const pad = window.innerWidth <= 780 ? 18 : 44;
    const fitScale = Math.min(
      (sw - pad * 2) / Math.max(1, panState.naturalW),
      (sh - pad * 2) / Math.max(1, panState.naturalH),
      1.5
    );
    panState.minScale = Math.min(0.25, fitScale * 0.65);
    panState.scale = fitScale;
    panState.tx = (sw - panState.naturalW * fitScale) / 2;
    panState.ty = (sh - panState.naturalH * fitScale) / 2;
    applyTavolaTransform();
  }

  function zoomTavolaAt(nextScale, pivotX, pivotY) {
    const clamped = Math.max(panState.minScale, Math.min(panState.maxScale, nextScale));
    const ratio = clamped / panState.scale;
    panState.tx = pivotX - (pivotX - panState.tx) * ratio;
    panState.ty = pivotY - (pivotY - panState.ty) * ratio;
    panState.scale = clamped;
    applyTavolaTransform();
  }

  function ensureTavolaViewerEl() {
    if (tvEl && document.body.contains(tvEl)) return tvEl;
    tvEl = document.createElement("div");
    tvEl.className = "tavola-viewer";
    tvEl.setAttribute("role", "dialog");
    tvEl.setAttribute("aria-modal", "true");
    tvEl.setAttribute("aria-label", "Visualizzatore Tavole Zoom e Pan");
    tvEl.innerHTML = `
      <div class="tv-topbar">
        <div class="tv-info">
          <span class="tv-counter notranslate" id="tv-counter">1 / 1</span>
          <span class="tv-name" id="tv-name">Tavola</span>
        </div>
        <div class="tv-controls">
          <button type="button" class="tv-btn" id="tv-zoom-out" title="Riduci (-)">−</button>
          <span class="tv-zoom-readout notranslate" id="tv-zoom-readout">100%</span>
          <button type="button" class="tv-btn" id="tv-zoom-in" title="Ingrandisci (+)">+</button>
          <button type="button" class="tv-btn" id="tv-zoom-fit" title="Adatta allo schermo">Adatta</button>
          <button type="button" class="tv-btn" id="tv-zoom-100" title="Scala 100%">100%</button>
          <button type="button" class="tv-btn is-close" id="tv-close" aria-label="Chiudi">×</button>
        </div>
      </div>
      <div class="tv-stage" id="tv-stage">
        <img class="tv-canvas-img" id="tv-img" src="" alt="" draggable="false">
        <button type="button" class="tv-nav-btn tv-nav-prev" id="tv-prev" aria-label="Tavola precedente">←</button>
        <button type="button" class="tv-nav-btn tv-nav-next" id="tv-next" aria-label="Tavola successiva">→</button>
        <div class="tv-hint notranslate">Rotella o pinch per zoom · Trascina per esplorare · Doppio clic Adatta/200% · Esc chiudi</div>
      </div>
    `;
    document.body.appendChild(tvEl);

    const stage = tvEl.querySelector("#tv-stage");
    const img = tvEl.querySelector("#tv-img");

    const centerZoom = (factor) => {
      const r = stage.getBoundingClientRect();
      zoomTavolaAt(panState.scale * factor, r.width / 2, r.height / 2);
    };

    tvEl.querySelector("#tv-zoom-in").addEventListener("click", () => centerZoom(1.32));
    tvEl.querySelector("#tv-zoom-out").addEventListener("click", () => centerZoom(1 / 1.32));
    tvEl.querySelector("#tv-zoom-fit").addEventListener("click", fitTavolaToStage);
    tvEl.querySelector("#tv-zoom-100").addEventListener("click", () => {
      const r = stage.getBoundingClientRect();
      zoomTavolaAt(1, r.width / 2, r.height / 2);
    });
    tvEl.querySelector("#tv-close").addEventListener("click", closeTavolaViewer);
    tvEl.querySelector("#tv-prev").addEventListener("click", () => stepTavola(-1));
    tvEl.querySelector("#tv-next").addEventListener("click", () => stepTavola(1));

    // Wheel zoom centrato sul puntatore
    stage.addEventListener("wheel", (e) => {
      e.preventDefault();
      const r = stage.getBoundingClientRect();
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
      zoomTavolaAt(panState.scale * factor, px, py);
    }, { passive: false });

    // Doppio clic: alterna Adatta <-> 220% nel punto cliccato
    stage.addEventListener("dblclick", (e) => {
      if (e.target.closest(".tv-nav-btn")) return;
      const r = stage.getBoundingClientRect();
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      const fitRef = Math.min(
        (r.width - 60) / Math.max(1, panState.naturalW),
        (r.height - 60) / Math.max(1, panState.naturalH)
      );
      if (panState.scale > fitRef * 1.45) {
        fitTavolaToStage();
      } else {
        zoomTavolaAt(Math.max(fitRef * 2.2, 1.35), px, py);
      }
    });

    // Pointer drag & two-finger pinch
    stage.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".tv-nav-btn")) return;
      stage.setPointerCapture(e.pointerId);
      panState.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (panState.pointers.size === 1) {
        panState.dragging = true;
        stage.classList.add("is-dragging");
        panState.dragStartX = e.clientX;
        panState.dragStartY = e.clientY;
        panState.dragOriginTx = panState.tx;
        panState.dragOriginTy = panState.ty;
      } else if (panState.pointers.size === 2) {
        panState.dragging = false;
        const pts = [...panState.pointers.values()];
        panState.pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        panState.pinchStartScale = panState.scale;
        const r = stage.getBoundingClientRect();
        panState.pinchCenterX = ((pts[0].x + pts[1].x) / 2) - r.left;
        panState.pinchCenterY = ((pts[0].y + pts[1].y) / 2) - r.top;
      }
    });

    stage.addEventListener("pointermove", (e) => {
      if (!panState.pointers.has(e.pointerId)) return;
      panState.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (panState.pointers.size === 1 && panState.dragging) {
        panState.tx = panState.dragOriginTx + (e.clientX - panState.dragStartX);
        panState.ty = panState.dragOriginTy + (e.clientY - panState.dragStartY);
        applyTavolaTransform();
      } else if (panState.pointers.size === 2 && panState.pinchStartDist > 0) {
        const pts = [...panState.pointers.values()];
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const nextScale = panState.pinchStartScale * (dist / panState.pinchStartDist);
        zoomTavolaAt(nextScale, panState.pinchCenterX, panState.pinchCenterY);
      }
    });

    const releasePointer = (e) => {
      panState.pointers.delete(e.pointerId);
      if (panState.pointers.size === 0) {
        panState.dragging = false;
        stage.classList.remove("is-dragging");
      } else if (panState.pointers.size === 1) {
        const [pt] = panState.pointers.values();
        panState.dragging = true;
        panState.dragStartX = pt.x;
        panState.dragStartY = pt.y;
        panState.dragOriginTx = panState.tx;
        panState.dragOriginTy = panState.ty;
      }
    };
    stage.addEventListener("pointerup", releasePointer);
    stage.addEventListener("pointercancel", releasePointer);

    img.addEventListener("load", () => {
      panState.naturalW = img.naturalWidth || 1200;
      panState.naturalH = img.naturalHeight || 850;
      fitTavolaToStage();
    });

    document.addEventListener("keydown", (e) => {
      if (!tvEl || !tvEl.classList.contains("is-open")) return;
      if (e.key === "Escape") closeTavolaViewer();
      else if (e.key === "ArrowLeft") stepTavola(-1);
      else if (e.key === "ArrowRight") stepTavola(1);
      else if (e.key === "+" || e.key === "=") centerZoom(1.25);
      else if (e.key === "-") centerZoom(1 / 1.25);
      else if (e.key === "0") fitTavolaToStage();
    });

    window.addEventListener("resize", () => {
      if (tvEl && tvEl.classList.contains("is-open")) fitTavolaToStage();
    });

    return tvEl;
  }

  function renderCurrentTavola() {
    if (!tvEl || !activeTavole.length) return;
    const t = activeTavole[activeTavolaIdx];
    const num = String(activeTavolaIdx + 1).padStart(2, "0");
    const label = [t.titolo || `Tavola ${num}`, t.formato].filter(Boolean).join(" · ");
    tvEl.querySelector("#tv-counter").textContent = `${activeTavolaIdx + 1} / ${activeTavole.length}`;
    tvEl.querySelector("#tv-name").textContent = label;
    tvEl.querySelector("#tv-prev").style.display = activeTavole.length > 1 ? "" : "none";
    tvEl.querySelector("#tv-next").style.display = activeTavole.length > 1 ? "" : "none";

    const img = tvEl.querySelector("#tv-img");
    img.src = t.url || t.src;
    if (img.complete && img.naturalWidth > 0) {
      panState.naturalW = img.naturalWidth;
      panState.naturalH = img.naturalHeight;
      fitTavolaToStage();
    }
  }

  function stepTavola(delta) {
    if (activeTavole.length < 2) return;
    activeTavolaIdx = (activeTavolaIdx + delta + activeTavole.length) % activeTavole.length;
    renderCurrentTavola();
  }

  function openTavolaViewer(index = 0) {
    if (!activeTavole.length) return;
    activeTavolaIdx = Math.max(0, Math.min(activeTavole.length - 1, Number(index) || 0));
    const el = ensureTavolaViewerEl();
    el.classList.add("is-open");
    document.body.style.overflow = "hidden";
    renderCurrentTavola();
  }

  function closeTavolaViewer() {
    if (!tvEl) return;
    tvEl.classList.remove("is-open");
    document.body.style.overflow = "";
  }

  /* ================= 5. SEZIONE BOOK SFOGLIABILE CON PDF.JS (FORMATI MISTI) ================= */
  function buildBooksHTML(books, isPreview = false) {
    if (!Array.isArray(books) || !books.length) return "";
    return `
      <section class="section-divider">
        <div class="section-head-row">
          <h3 class="section-heading">Book &amp; Dossier (${books.length})</h3>
        </div>
        <div class="books-stack">
          ${books.map((b, idx) => {
            const src = b.url || b.src || "";
            if (!src) return "";
            const title = b.titolo || `Book ${idx + 1}`;
            if (isPreview) {
              return `
                <div class="book-reader">
                  <div class="book-topbar">
                    <div class="book-head-left">
                      <span class="book-pill">BOOK PDF</span>
                      <span class="book-title">${esc(title)}</span>
                    </div>
                    <span class="book-page-format">Lettore pdf.js interattivo</span>
                  </div>
                  <div class="book-stage" style="height:220px;">
                    <div style="text-align:center;color:#d0d0d0;font-family:'IBM Plex Mono',monospace;font-size:0.8rem;">
                      📖 ${esc(title)}<br>
                      <span style="font-size:0.72rem;color:#999;">${esc(src)}</span>
                    </div>
                  </div>
                </div>
              `;
            }
            return `
              <div class="book-reader" data-book-reader data-book-src="${esc(src)}" tabindex="0">
                <div class="book-topbar">
                  <div class="book-head-left">
                    <span class="book-pill notranslate">BOOK</span>
                    <span class="book-title">${esc(title)}</span>
                    <span class="book-page-format notranslate" data-book-format></span>
                  </div>
                  <div class="book-head-actions">
                    <button type="button" class="book-ctrl-btn" data-book-zoom title="Zoom per tavole/formati larghi">Zoom 1.6×</button>
                    <button type="button" class="book-ctrl-btn" data-book-fs title="Schermo intero">⤢ Schermo intero</button>
                    <a class="book-ctrl-btn" href="${esc(src)}" target="_blank" rel="noopener" title="Apri o scarica PDF">PDF ↗</a>
                  </div>
                </div>
                <div class="book-stage" data-book-stage>
                  <button type="button" class="book-side-arrow book-prev" data-book-prev aria-label="Pagina precedente" disabled>←</button>
                  <div class="book-canvas-wrap">
                    <canvas class="book-canvas" data-book-canvas></canvas>
                  </div>
                  <button type="button" class="book-side-arrow book-next" data-book-next aria-label="Pagina successiva" disabled>→</button>
                  <div class="book-status-overlay" data-book-status>
                    <span>Caricamento Book PDF...</span>
                  </div>
                </div>
                <div class="book-footer">
                  <input type="range" class="book-scrubber" data-book-scrubber min="1" max="1" value="1" disabled aria-label="Seleziona pagina">
                  <div class="book-page-jump notranslate">
                    <input type="number" class="book-page-input" data-book-input min="1" max="1" value="1" aria-label="Numero pagina">
                    <span>/ <strong data-book-total>-</strong></span>
                  </div>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </section>
    `;
  }

  function describePageFormat(wPts, hPts) {
    // 1 pt = 0.352778 mm
    const mmW = Math.round(wPts * 0.352778);
    const mmH = Math.round(hPts * 0.352778);
    const ratio = wPts / Math.max(1, hPts);
    const near = (a, b, tol = 14) => Math.abs(a - b) <= tol;
    let std = "";
    if ((near(mmW, 297) && near(mmH, 210)) || (near(mmW, 210) && near(mmH, 297))) std = "A4";
    else if ((near(mmW, 420) && near(mmH, 297)) || (near(mmW, 297) && near(mmH, 420))) std = "A3";
    else if ((near(mmW, 594) && near(mmH, 420)) || (near(mmW, 420) && near(mmH, 594))) std = "A2";
    else if (ratio > 1.85) std = "Panoramico";
    else std = `${mmW}×${mmH}mm`;
    return `${std} · ${mmW >= mmH ? "Orizz." : "Vert."}`;
  }

  function initSingleBook(readerEl) {
    const src = readerEl.dataset.bookSrc;
    if (!src) return;

    const stageEl = readerEl.querySelector("[data-book-stage]");
    const canvasEl = readerEl.querySelector("[data-book-canvas]");
    const statusEl = readerEl.querySelector("[data-book-status]");
    const formatEl = readerEl.querySelector("[data-book-format]");
    const prevBtn = readerEl.querySelector("[data-book-prev]");
    const nextBtn = readerEl.querySelector("[data-book-next]");
    const zoomBtn = readerEl.querySelector("[data-book-zoom]");
    const fsBtn = readerEl.querySelector("[data-book-fs]");
    const scrubber = readerEl.querySelector("[data-book-scrubber]");
    const pageInput = readerEl.querySelector("[data-book-input]");
    const totalEl = readerEl.querySelector("[data-book-total]");

    let pdfDoc = null;
    let currentPage = 1;
    let totalPages = 0;
    let isZoomed = false;
    let renderToken = 0;
    const pageCache = new Map(); // pageNum -> { canvas, formatLabel, cacheKey }

    const showStatus = (html, visible = true) => {
      if (!statusEl) return;
      statusEl.innerHTML = html;
      statusEl.classList.toggle("is-hidden", !visible);
    };

    const updateNavUI = () => {
      prevBtn.disabled = currentPage <= 1;
      nextBtn.disabled = currentPage >= totalPages;
      scrubber.value = String(currentPage);
      pageInput.value = String(currentPage);
    };

    /* Renderizza la pagina rispettando il SUO formato reale (A3, A4, custom, panoramico) */
    async function renderPageOffscreen(pageNum) {
      const page = await pdfDoc.getPage(pageNum);
      const baseVp = page.getViewport({ scale: 1 });
      const formatLabel = describePageFormat(baseVp.width, baseVp.height);

      const padX = window.innerWidth <= 780 ? 28 : 132;
      const padY = 40;
      const availW = Math.max(240, stageEl.clientWidth - padX);
      const availH = Math.max(220, stageEl.clientHeight - padY);

      const fitScale = Math.min(availW / baseVp.width, availH / baseVp.height);
      const targetCssScale = isZoomed ? fitScale * 1.65 : fitScale;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const renderScale = Math.max(0.5, targetCssScale * dpr);

      const cacheKey = `${Math.round(availW / 24)}x${Math.round(availH / 24)}:${isZoomed ? 1 : 0}`;
      const existing = pageCache.get(pageNum);
      if (existing && existing.cacheKey === cacheKey) {
        return existing;
      }

      const vp = page.getViewport({ scale: renderScale });
      const off = document.createElement("canvas");
      off.width = Math.round(vp.width);
      off.height = Math.round(vp.height);
      const ctx = off.getContext("2d", { alpha: false });
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, off.width, off.height);

      await page.render({ canvasContext: ctx, viewport: vp }).promise;

      const entry = {
        canvas: off,
        cssW: Math.round(baseVp.width * targetCssScale),
        cssH: Math.round(baseVp.height * targetCssScale),
        formatLabel,
        cacheKey
      };

      pageCache.set(pageNum, entry);
      // Limita la cache LRU a 8 pagine (così anche su 150+ pagine la RAM resta leggerissima)
      if (pageCache.size > 8) {
        const oldestKey = pageCache.keys().next().value;
        if (oldestKey !== currentPage) pageCache.delete(oldestKey);
      }
      return entry;
    }

    async function showPage(num) {
      if (!pdfDoc) return;
      const clamped = Math.max(1, Math.min(totalPages, Number(num) || 1));
      currentPage = clamped;
      updateNavUI();

      const myToken = ++renderToken;
      canvasEl.style.opacity = "0.55";

      try {
        const entry = await renderPageOffscreen(clamped);
        if (myToken !== renderToken) return;

        canvasEl.width = entry.canvas.width;
        canvasEl.height = entry.canvas.height;
        canvasEl.style.width = `${entry.cssW}px`;
        canvasEl.style.height = `${entry.cssH}px`;
        const ctx = canvasEl.getContext("2d");
        ctx.drawImage(entry.canvas, 0, 0);
        canvasEl.style.opacity = "1";
        if (formatEl) formatEl.textContent = entry.formatLabel;
        showStatus("", false);

        // Pre-carica silenziosamente la pagina successiva e precedente
        [clamped + 1, clamped - 1, clamped + 2].forEach(adj => {
          if (adj >= 1 && adj <= totalPages && !pageCache.has(adj)) {
            renderPageOffscreen(adj).catch(() => {});
          }
        });
      } catch (err) {
        if (myToken !== renderToken) return;
        showStatus(`<span>Errore rendering pagina ${clamped}.</span><a class="book-ctrl-btn" href="${esc(src)}" target="_blank" rel="noopener">Apri PDF ↗</a>`, true);
      }
    }

    prevBtn.addEventListener("click", () => showPage(currentPage - 1));
    nextBtn.addEventListener("click", () => showPage(currentPage + 1));
    scrubber.addEventListener("input", () => showPage(scrubber.value));
    pageInput.addEventListener("change", () => showPage(pageInput.value));

    zoomBtn.addEventListener("click", () => {
      isZoomed = !isZoomed;
      readerEl.classList.toggle("is-zoomed", isZoomed);
      zoomBtn.classList.toggle("is-active", isZoomed);
      zoomBtn.textContent = isZoomed ? "Adatta" : "Zoom 1.6×";
      pageCache.clear();
      showPage(currentPage);
    });

    const toggleFs = () => {
      const isNativeFs = document.fullscreenElement === readerEl;
      const isFallbackFs = readerEl.classList.contains("is-fullscreen-fallback");
      if (isNativeFs) {
        document.exitFullscreen().catch(() => {});
      } else if (isFallbackFs) {
        readerEl.classList.remove("is-fullscreen-fallback");
        document.body.style.overflow = "";
        fsBtn.textContent = "⤢ Schermo intero";
        pageCache.clear();
        setTimeout(() => showPage(currentPage), 80);
      } else if (readerEl.requestFullscreen) {
        readerEl.requestFullscreen().catch(() => {
          readerEl.classList.add("is-fullscreen-fallback");
          document.body.style.overflow = "hidden";
          fsBtn.textContent = "✕ Esci";
          pageCache.clear();
          setTimeout(() => showPage(currentPage), 80);
        });
      } else {
        readerEl.classList.add("is-fullscreen-fallback");
        document.body.style.overflow = "hidden";
        fsBtn.textContent = "✕ Esci";
        pageCache.clear();
        setTimeout(() => showPage(currentPage), 80);
      }
    };
    fsBtn.addEventListener("click", toggleFs);

    document.addEventListener("fullscreenchange", () => {
      if (!document.body.contains(readerEl)) return;
      const on = document.fullscreenElement === readerEl;
      fsBtn.textContent = on ? "✕ Esci" : "⤢ Schermo intero";
      pageCache.clear();
      setTimeout(() => showPage(currentPage), 100);
    });

    // Tastiera (quando il lettore ha focus o è a schermo intero)
    readerEl.addEventListener("keydown", (e) => {
      if (e.target && e.target.tagName === "INPUT") return;
      if (e.key === "ArrowLeft") { e.preventDefault(); showPage(currentPage - 1); }
      else if (e.key === "ArrowRight") { e.preventDefault(); showPage(currentPage + 1); }
      else if (e.key === "Escape" && readerEl.classList.contains("is-fullscreen-fallback")) {
        toggleFs();
      }
    });

    // Swipe orizzontale su mobile/touch
    let touchStartX = 0;
    let touchStartY = 0;
    stageEl.addEventListener("touchstart", (e) => {
      if (e.touches.length === 1 && !isZoomed) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }
    }, { passive: true });

    stageEl.addEventListener("touchend", (e) => {
      if (!touchStartX || isZoomed || e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      touchStartX = 0;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (dx < 0) showPage(currentPage + 1);
        else showPage(currentPage - 1);
      }
    }, { passive: true });

    let resizeTimer = 0;
    window.addEventListener("resize", () => {
      if (!document.body.contains(readerEl) || !pdfDoc) return;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        pageCache.clear();
        showPage(currentPage);
      }, 160);
    });

    // Caricamento PDF on-demand
    loadPdfJs()
      .then(lib => lib.getDocument({ url: src, disableAutoFetch: true, disableStream: false }).promise)
      .then(doc => {
        if (!document.body.contains(readerEl)) return;
        pdfDoc = doc;
        totalPages = doc.numPages;
        totalEl.textContent = String(totalPages);
        scrubber.max = String(totalPages);
        scrubber.disabled = totalPages <= 1;
        pageInput.max = String(totalPages);
        showPage(1);
      })
      .catch(err => {
        console.warn("Errore caricamento Book PDF:", err);
        showStatus(`
          <span>Non riesco a caricare il PDF direttamente in pagina (possibile blocco CORS o file non raggiungibile).</span>
          <a class="book-ctrl-btn is-active" href="${esc(src)}" target="_blank" rel="noopener">Apri PDF in nuova scheda ↗</a>
        `, true);
      });
  }

  function mountBooks(rootEl) {
    const root = rootEl || document;
    root.querySelectorAll("[data-book-reader]").forEach(el => {
      if (el.dataset.bookMounted === "1") return;
      el.dataset.bookMounted = "1";
      initSingleBook(el);
    });
  }

  /* Helper per Admin: rasterizza un PDF di tavole nel browser in immagini hi-res */
  async function rasterizePdfToImages(file, options = {}) {
    const maxDim = options.maxDim || 3000;
    const quality = options.quality || 0.90;
    const onProgress = typeof options.onProgress === "function" ? options.onProgress : () => {};

    const lib = await loadPdfJs();
    const buf = await file.arrayBuffer();
    const pdf = await lib.getDocument({ data: buf }).promise;
    const results = [];

    for (let p = 1; p <= pdf.numPages; p++) {
      onProgress(p, pdf.numPages);
      const page = await pdf.getPage(p);
      const baseVp = page.getViewport({ scale: 1 });
      const scale = Math.min(maxDim / Math.max(baseVp.width, baseVp.height), 3.0);
      const vp = page.getViewport({ scale: Math.max(1, scale) });

      const canvas = document.createElement("canvas");
      canvas.width = Math.round(vp.width);
      canvas.height = Math.round(vp.height);
      const ctx = canvas.getContext("2d", { alpha: false });
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport: vp }).promise;

      const dataUrl = canvas.toDataURL("image/jpeg", quality);
      const formatLabel = describePageFormat(baseVp.width, baseVp.height).split(" · ")[0];
      results.push({
        pageNumber: p,
        totalPages: pdf.numPages,
        previewUrl: dataUrl,
        base64: dataUrl.split(",")[1],
        formato: formatLabel
      });
    }
    return results;
  }

  /* ================= 6. FEED VERTICALE STILE INSTAGRAM SU MOBILE ================= */
  let igModalEl = null;
  let igListEl = null;
  let igTitleEl = null;
  let igCountEl = null;
  let igHistoryPushed = false;
  let igObserver = null;

  function ensureMobileFeedModal() {
    if (igModalEl && document.body.contains(igModalEl)) return igModalEl;
    igModalEl = document.createElement("div");
    igModalEl.className = "ig-feed-modal";
    igModalEl.setAttribute("role", "dialog");
    igModalEl.setAttribute("aria-modal", "true");
    igModalEl.setAttribute("aria-label", "Feed fotografico");
    igModalEl.innerHTML = `
      <header class="ig-feed-topbar">
        <button type="button" class="ig-feed-back" data-ig-close aria-label="Torna alla griglia">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
          <span>Indietro</span>
        </button>
        <div class="ig-feed-top-title" id="ig-feed-top-title">Foto</div>
        <div class="ig-feed-top-count notranslate" id="ig-feed-top-count">1 / 1</div>
      </header>
      <div class="ig-feed-scroll" id="ig-feed-scroll"></div>
    `;
    document.body.appendChild(igModalEl);

    igListEl = igModalEl.querySelector("#ig-feed-scroll");
    igTitleEl = igModalEl.querySelector("#ig-feed-top-title");
    igCountEl = igModalEl.querySelector("#ig-feed-top-count");

    igModalEl.querySelector("[data-ig-close]").addEventListener("click", () => {
      requestCloseMobileFeed();
    });

    igListEl.addEventListener("click", (e) => {
      const linkBtn = e.target.closest("[data-ig-open-post]");
      if (linkBtn) {
        const postId = linkBtn.getAttribute("data-ig-open-post");
        closeMobileFeedUI();
        if (postId) global.location.hash = `#item/${postId}`;
      }
    });

    global.addEventListener("popstate", (e) => {
      if (igModalEl && igModalEl.classList.contains("is-open") && !(e.state && e.state.giparcIgFeed)) {
        closeMobileFeedUI();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && igModalEl && igModalEl.classList.contains("is-open")) {
        requestCloseMobileFeed();
      }
    });

    return igModalEl;
  }

  function closeMobileFeedUI() {
    if (!igModalEl) return;
    if (igObserver) {
      try { igObserver.disconnect(); } catch (_) {}
      igObserver = null;
    }
    igModalEl.querySelectorAll("video").forEach(v => {
      try { v.pause(); } catch (_) {}
    });
    igModalEl.classList.remove("is-open");
    document.body.style.overflow = "";
    igHistoryPushed = false;
  }

  function requestCloseMobileFeed() {
    if (!igModalEl || !igModalEl.classList.contains("is-open")) return;
    if (igHistoryPushed && history.state && history.state.giparcIgFeed) {
      history.back();
    } else {
      closeMobileFeedUI();
    }
  }

  function isMobileFeedOpen() {
    return Boolean(igModalEl && igModalEl.classList.contains("is-open"));
  }

  /**
   * Apre il feed verticale stile Instagram centrato sulla foto toccata.
   * items: [{ url, caption, tipo, luogo, data, postTitle, postId, colore }]
   */
  function openMobileFeed(items, startIndex = 0, options = {}) {
    if (!Array.isArray(items) || !items.length) return;
    ensureMobileFeedModal();

    const safeIdx = Math.max(0, Math.min(items.length - 1, Number(startIndex) || 0));
    const title = options.title || "Foto";
    const showPostLink = Boolean(options.showPostLink);

    igTitleEl.textContent = title;
    igCountEl.textContent = `${safeIdx + 1} / ${items.length}`;

    igListEl.innerHTML = items.map((entry, idx) => {
      const isVid = isVideoEntry(entry);
      const src = entry.url || entry.src || "";
      const place = String(entry.luogo || entry.postTitle || title || "").trim();
      const date = String(entry.data || "").trim();
      const subMeta = [date, entry.postTitle && entry.postTitle !== place ? entry.postTitle : ""]
        .filter(Boolean)
        .join(" · ");
      const colorClass = entry.colore ? `bg-${entry.colore}` : "bg-nero";
      const nearTarget = Math.abs(idx - safeIdx) <= 3;
      const loadAttr = nearTarget ? `loading="eager" fetchpriority="high"` : `loading="lazy" decoding="async"`;

      return `
        <article class="ig-card" data-ig-idx="${idx}">
          <div class="ig-card-head">
            <div class="ig-card-loc-wrap">
              <span class="ig-card-dot ${esc(colorClass)}" aria-hidden="true"></span>
              <div class="ig-card-meta">
                <div class="ig-card-place">${esc(place || "Scatto")}</div>
                ${subMeta ? `<div class="ig-card-date notranslate">${esc(subMeta)}</div>` : ""}
              </div>
            </div>
            <div class="ig-card-right">
              ${showPostLink && entry.postId
                ? `<button type="button" class="ig-card-post-btn" data-ig-open-post="${esc(entry.postId)}">Diario →</button>`
                : `<span class="ig-card-num notranslate">${idx + 1}/${items.length}</span>`}
            </div>
          </div>
          <div class="ig-card-media">
            ${isVid
              ? `<video src="${esc(src)}" controls playsinline preload="metadata"></video>`
              : `<img src="${esc(src)}" alt="${esc(entry.caption || place)}" ${loadAttr}>`}
          </div>
          ${entry.caption ? `<div class="ig-card-caption">${esc(entry.caption)}</div>` : ""}
        </article>
      `;
    }).join("");

    igModalEl.classList.add("is-open");
    document.body.style.overflow = "hidden";

    if (!igHistoryPushed) {
      history.pushState({ giparcIgFeed: true }, "", global.location.href);
      igHistoryPushed = true;
    }

    // Posiziona istantaneamente la vista sulla foto toccata
    const jumpToTarget = () => {
      const targetCard = igListEl.querySelector(`[data-ig-idx="${safeIdx}"]`);
      if (!targetCard) return;
      if (safeIdx === 0) {
        igListEl.scrollTop = 0;
      } else {
        const listH = igListEl.clientHeight || global.innerHeight;
        const cardTop = targetCard.offsetTop;
        const cardH = targetCard.offsetHeight || 380;
        const desired = Math.max(0, cardTop - Math.max(12, (listH - cardH) * 0.35));
        igListEl.scrollTop = desired;
      }
    };

    jumpToTarget();
    requestAnimationFrame(() => {
      jumpToTarget();
      const targetImg = igListEl.querySelector(`[data-ig-idx="${safeIdx}"] img`);
      if (targetImg && !targetImg.complete) {
        targetImg.addEventListener("load", jumpToTarget, { once: true });
      }
    });

    // Zoom pinch-to-zoom + pan fluido con 1 dito + double tap (zoom/reset) su ogni foto del feed
    let zoomedCardCount = 0;
    const syncListScrollLock = () => {
      if (!igListEl) return;
      igListEl.style.overflowY = zoomedCardCount > 0 ? "hidden" : "";
      igListEl.style.touchAction = zoomedCardCount > 0 ? "none" : "";
    };

    const bindIgZoomPan = (mediaEl) => {
      const img = mediaEl.querySelector("img");
      if (!img) return;
      let scale = 1;
      let tx = 0;
      let ty = 0;
      let isZoomed = false;
      let mode = "none"; // "none" | "pan" | "pinch"
      let startX = 0;
      let startY = 0;
      let startTx = 0;
      let startTy = 0;
      let pinchStartDist = 0;
      let pinchStartScale = 1;
      let lastTapTime = 0;
      let lastTapX = 0;
      let lastTapY = 0;

      const hintPill = document.createElement("span");
      hintPill.className = "ig-zoom-hint notranslate";
      hintPill.textContent = "Doppio tap per uscire";
      mediaEl.appendChild(hintPill);

      const clampPan = (nx, ny, sc) => {
        if (sc <= 1.01) return { x: 0, y: 0 };
        const rect = mediaEl.getBoundingClientRect();
        const maxX = Math.max(0, (rect.width * (sc - 1)) / 2);
        const maxY = Math.max(0, (rect.height * (sc - 1)) / 2);
        return {
          x: Math.max(-maxX, Math.min(maxX, nx)),
          y: Math.max(-maxY, Math.min(maxY, ny))
        };
      };

      const applyTransform = (animate) => {
        img.style.transition = animate ? "transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)" : "none";
        img.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
        const nowZoomed = scale > 1.03;
        if (nowZoomed !== isZoomed) {
          isZoomed = nowZoomed;
          zoomedCardCount = Math.max(0, zoomedCardCount + (isZoomed ? 1 : -1));
          mediaEl.classList.toggle("is-zoomed", isZoomed);
          syncListScrollLock();
        }
      };

      const resetZoom = () => {
        scale = 1;
        tx = 0;
        ty = 0;
        applyTransform(true);
      };

      mediaEl.addEventListener("touchstart", (e) => {
        if (e.touches.length === 2) {
          mode = "pinch";
          const t0 = e.touches[0];
          const t1 = e.touches[1];
          pinchStartDist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY) || 1;
          pinchStartScale = scale;
          e.preventDefault();
          return;
        }
        if (e.touches.length === 1) {
          const t = e.touches[0];
          const now = Date.now();
          const dt = now - lastTapTime;
          const distTap = Math.hypot(t.clientX - lastTapX, t.clientY - lastTapY);
          if (dt > 40 && dt < 300 && distTap < 30) {
            lastTapTime = 0;
            e.preventDefault();
            if (scale > 1.05) {
              resetZoom();
            } else {
              const rect = mediaEl.getBoundingClientRect();
              const targetScale = 2.35;
              const ox = (rect.left + rect.width / 2) - t.clientX;
              const oy = (rect.top + rect.height / 2) - t.clientY;
              scale = targetScale;
              const c = clampPan(ox * 0.9, oy * 0.9, scale);
              tx = c.x;
              ty = c.y;
              applyTransform(true);
            }
            mode = "none";
            return;
          }
          lastTapTime = now;
          lastTapX = t.clientX;
          lastTapY = t.clientY;

          if (scale > 1.03) {
            mode = "pan";
            startX = t.clientX;
            startY = t.clientY;
            startTx = tx;
            startTy = ty;
            e.preventDefault();
          } else {
            mode = "none";
          }
        }
      }, { passive: false });

      mediaEl.addEventListener("touchmove", (e) => {
        if (mode === "pinch" && e.touches.length === 2) {
          e.preventDefault();
          const t0 = e.touches[0];
          const t1 = e.touches[1];
          const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY) || 1;
          scale = Math.max(1, Math.min(4.2, pinchStartScale * (dist / pinchStartDist)));
          const c = clampPan(tx, ty, scale);
          tx = c.x;
          ty = c.y;
          applyTransform(false);
          return;
        }
        if (mode === "pan" && e.touches.length === 1 && scale > 1.03) {
          e.preventDefault();
          const t = e.touches[0];
          const c = clampPan(startTx + (t.clientX - startX), startTy + (t.clientY - startY), scale);
          tx = c.x;
          ty = c.y;
          applyTransform(false);
        }
      }, { passive: false });

      const finishTouch = (e) => {
        if (e.touches.length === 1 && scale > 1.03) {
          mode = "pan";
          startX = e.touches[0].clientX;
          startY = e.touches[0].clientY;
          startTx = tx;
          startTy = ty;
          return;
        }
        if (e.touches.length === 0) {
          mode = "none";
          if (scale <= 1.05) {
            resetZoom();
          } else {
            const c = clampPan(tx, ty, scale);
            tx = c.x;
            ty = c.y;
            applyTransform(true);
          }
        }
      };

      mediaEl.addEventListener("touchend", finishTouch, { passive: true });
      mediaEl.addEventListener("touchcancel", finishTouch, { passive: true });
    };

    igListEl.querySelectorAll(".ig-card-media").forEach(bindIgZoomPan);

    // Aggiorna contatore in alto mentre l'utente scorre in verticale
    if ("IntersectionObserver" in global) {
      if (igObserver) igObserver.disconnect();
      igObserver = new IntersectionObserver((entries) => {
        let best = null;
        entries.forEach(en => {
          if (en.isIntersecting && (!best || en.intersectionRatio > best.intersectionRatio)) {
            best = en;
          }
        });
        if (best && igCountEl) {
          const i = Number(best.target.getAttribute("data-ig-idx")) || 0;
          igCountEl.textContent = `${i + 1} / ${items.length}`;
        }
      }, { root: igListEl, threshold: [0.45, 0.75] });

      igListEl.querySelectorAll(".ig-card").forEach(card => igObserver.observe(card));
    }
  }

  global.GiparcMedia = {
    isVideoUrl,
    isVideoEntry,
    loadPdfJs,
    buildCoverMediaHTML,
    buildGallerySectionHTML,
    bindGalleryControls,
    buildVideoRenderHTML,
    buildTavoleHTML,
    setActiveTavole,
    openTavolaViewer,
    closeTavolaViewer,
    buildBooksHTML,
    mountBooks,
    rasterizePdfToImages,
    openMobileFeed,
    closeMobileFeed: closeMobileFeedUI,
    isMobileFeedOpen
  };
})(window);
