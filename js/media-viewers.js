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

  /* ================= 2B. METADATI TECNICI DISCRETI (SOLO FULLSCREEN / DETTAGLIO) ================= */
  function buildTechMetaHTML(entry, extraClass = "") {
    if (!entry || typeof entry !== "object") return "";
    const mv = entry.metaVisibility && typeof entry.metaVisibility === "object"
      ? entry.metaVisibility
      : {};
    const showGps = mv.gps !== false && !entry.hideGps;
    const showDate = mv.dateTime !== false;
    const showCam = mv.camera !== false;
    const meta = entry.meta && typeof entry.meta === "object" ? entry.meta : {};

    const parts = [];
    if (showDate && meta.dateTime) {
      parts.push(`<span class="tech-meta-item">${esc(String(meta.dateTime))}</span>`);
    }
    if (showCam) {
      const gear = [meta.camera, meta.lens].filter(Boolean).join(" · ");
      const params = [meta.focal, meta.aperture, meta.shutter, meta.iso].filter(Boolean).join(" ");
      const camStr = [gear, params].filter(Boolean).join(" · ");
      if (camStr) {
        parts.push(`<span class="tech-meta-item">${esc(camStr)}</span>`);
      }
    }
    if (showGps && entry.lat != null && entry.lng != null) {
      const lat = Number(entry.lat);
      const lng = Number(entry.lng);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        const latStr = `${Math.abs(lat).toFixed(4)}° ${lat >= 0 ? "N" : "S"}`;
        const lngStr = `${Math.abs(lng).toFixed(4)}° ${lng >= 0 ? "E" : "W"}`;
        const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lng.toFixed(6)}`;
        parts.push(
          `<a class="tech-meta-maps" href="${mapsUrl}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()" title="Apri coordinate su Google Maps">${latStr}, ${lngStr} · Google Maps ↗</a>`
        );
      }
    }
    if (!parts.length) return "";
    const cls = ["tech-meta-bar", extraClass, "notranslate"].filter(Boolean).join(" ");
    return `<div class="${cls}">${parts.join('<span class="tech-meta-sep" aria-hidden="true">·</span>')}</div>`;
  }

  /* ================= 3. SEZIONE VIDEO RENDER / ANIMAZIONI ================= */
  function buildVideoRenderHTML(videos, postMetaVisibility = null) {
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
            const techHTML = buildTechMetaHTML(
              Object.assign({}, v, { metaVisibility: v.metaVisibility || postMetaVisibility }),
              "video-tech-meta"
            );
            return `
              <figure class="video-render-card">
                <div class="video-render-stage">
                  <video src="${esc(src)}" controls playsinline preload="metadata"${v.poster ? ` poster="${esc(v.poster)}"` : ""}></video>
                </div>
                ${(title || v.didascalia || techHTML) ? `
                  <figcaption class="video-render-meta">
                    <span class="video-render-title">${esc(title)}</span>
                    ${v.didascalia ? `<span class="video-render-cap">${esc(v.didascalia)}</span>` : ""}
                    ${techHTML}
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

  /* ================= 5. VISUALIZZATORE PDF MONOCROMATICO (CARD EDITORIALE + FULLSCREEN SCROLL) ================= */
  function cleanPdfTitle(raw, fallbackIdx = 0) {
    let s = String(raw || "").trim();
    if (!s) return `Documento ${fallbackIdx + 1}`;
    s = s
      .replace(/\.pdf$/i, "")
      .replace(/[\s_-]*(compresso|compressed|compress|web|lowres|low|ridotto|ottimizzato|light|small|final|definitivo|v\d+)$/gi, "")
      .replace(/[_]+/g, " ")
      .replace(/\s{2,}/g, " ")
      .trim();
    return s || `Documento ${fallbackIdx + 1}`;
  }

  function buildBooksHTML(books, isPreview = false) {
    if (!Array.isArray(books) || !books.length) return "";
    return `
      <section class="section-divider">
        <div class="section-head-row">
          <h3 class="section-heading">Documenti &amp; Book (${books.length})</h3>
        </div>
        <div class="pdf-cards-grid">
          ${books.map((b, idx) => {
            const src = b.url || b.src || "";
            if (!src) return "";
            const title = cleanPdfTitle(b.titolo, idx);
            if (isPreview) {
              return `
                <article class="pdf-ed-card is-preview">
                  <div class="pdf-ed-cover">
                    <div class="pdf-ed-cover-placeholder notranslate">PAG. 1 · ANTEPRIMA PDF</div>
                  </div>
                  <div class="pdf-ed-info">
                    <div class="pdf-ed-meta notranslate">PDF · Lettura a schermo intero</div>
                    <h4 class="pdf-ed-title">${esc(title)}</h4>
                    <span class="pdf-ed-cta">Apri a schermo intero ⤢</span>
                  </div>
                </article>
              `;
            }
            return `
              <article class="pdf-ed-card" data-pdf-card data-pdf-src="${esc(src)}" data-pdf-title="${esc(title)}" tabindex="0" role="button" aria-label="Apri ${esc(title)} a schermo intero">
                <div class="pdf-ed-cover">
                  <canvas class="pdf-ed-cover-canvas" data-pdf-cover-canvas></canvas>
                  <div class="pdf-ed-cover-loading notranslate" data-pdf-cover-status>Caricamento copertina...</div>
                </div>
                <div class="pdf-ed-info">
                  <div class="pdf-ed-meta notranslate">
                    <span>PDF</span>
                    <span aria-hidden="true">·</span>
                    <span data-pdf-card-pages>Caricamento...</span>
                  </div>
                  <h4 class="pdf-ed-title">${esc(title)}</h4>
                  <button type="button" class="pdf-ed-cta" data-pdf-open-btn>Apri a schermo intero ⤢</button>
                </div>
              </article>
            `;
          }).join("")}
        </div>
      </section>
    `;
  }

  /* ---- Fullscreen PDF Reader singleton (scroll verticale continuo + gesture + History API) ---- */
  let pdfModalEl = null;
  let pdfScrollEl = null;
  let pdfContentEl = null;
  let pdfTitleEl = null;
  let pdfPageBadgeEl = null;
  let pdfZoomReadoutEl = null;
  let pdfHintEl = null;
  let pdfTotalPages = 0;
  let pdfZoom = 1;
  let pdfPanX = 0;
  let pdfPanY = 0;
  let pdfHistoryPushed = false;
  let pdfObserver = null;
  let pdfHintTimer = 0;
  let pdfRenderToken = 0;
  const pdfDocCache = new Map();

  function getCachedPdfDoc(src) {
    if (pdfDocCache.has(src)) return pdfDocCache.get(src);
    const p = loadPdfJs().then(lib => lib.getDocument({
      url: src,
      disableAutoFetch: true,
      disableStream: false
    }).promise).catch(err => {
      pdfDocCache.delete(src);
      throw err;
    });
    pdfDocCache.set(src, p);
    return p;
  }

  function getPdfPanBounds(z = pdfZoom) {
    if (!pdfScrollEl || !pdfContentEl || z <= 1.02) {
      return { minX: 0, maxX: 0, minY: 0, maxY: 0 };
    }
    const vw = pdfScrollEl.clientWidth || window.innerWidth;
    const vh = pdfScrollEl.clientHeight || window.innerHeight;
    const scrollTop = pdfScrollEl.scrollTop || 0;
    const cw = pdfContentEl.offsetWidth || vw;
    const ch = pdfContentEl.scrollHeight || vh;

    const scaledW = cw * z;
    const scaledH = ch * z;

    let minX, maxX;
    if (scaledW <= vw) {
      const center = (vw - scaledW) / 2;
      minX = center;
      maxX = center;
    } else {
      minX = vw - scaledW;
      maxX = 0;
    }

    const maxY = scrollTop;
    const minY = scaledH <= vh ? scrollTop : (scrollTop + vh - scaledH);
    return { minX, maxX, minY: Math.min(minY, maxY), maxY };
  }

  function clampPdfPan(z = pdfZoom) {
    if (!pdfScrollEl || !pdfContentEl || z <= 1.02) {
      pdfPanX = 0;
      pdfPanY = 0;
      return;
    }
    const b = getPdfPanBounds(z);
    pdfPanX = Math.max(b.minX, Math.min(b.maxX, pdfPanX));
    pdfPanY = Math.max(b.minY, Math.min(b.maxY, pdfPanY));
  }

  function applyPdfTransform(animate) {
    if (!pdfContentEl) return;
    pdfContentEl.style.transition = animate ? "transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)" : "none";
    if (pdfZoom <= 1.02) {
      pdfZoom = 1;
      pdfPanX = 0;
      pdfPanY = 0;
      pdfContentEl.style.transform = "";
      if (pdfScrollEl) pdfScrollEl.classList.remove("is-zoomed");
    } else {
      pdfContentEl.style.transform = `translate3d(${pdfPanX.toFixed(1)}px, ${pdfPanY.toFixed(1)}px, 0) scale(${pdfZoom.toFixed(4)})`;
      if (pdfScrollEl) pdfScrollEl.classList.add("is-zoomed");
    }
    if (pdfZoomReadoutEl) pdfZoomReadoutEl.textContent = `${Math.round(pdfZoom * 100)}%`;
  }

  let pdfInertiaRaf = 0;

  function stopPdfInertia() {
    if (pdfInertiaRaf) {
      cancelAnimationFrame(pdfInertiaRaf);
      pdfInertiaRaf = 0;
    }
  }

  function startPdfInertia(vxInit, vyInit) {
    stopPdfInertia();
    if (!pdfScrollEl || !pdfContentEl || pdfZoom <= 1.03) return;
    const maxSpeed = 3400;
    let vx = Math.max(-maxSpeed, Math.min(maxSpeed, vxInit));
    let vy = Math.max(-maxSpeed, Math.min(maxSpeed, vyInit));
    if (Math.hypot(vx, vy) < 55) return;

    let lastTs = performance.now();
    const step = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      if (!pdfModalEl || !pdfModalEl.classList.contains("is-open") || pdfZoom <= 1.03) {
        pdfInertiaRaf = 0;
        return;
      }

      pdfPanX += vx * dt;
      pdfPanY += vy * dt;

      // Clamping indipendente su X e Y: se un asse tocca il bordo, l'altro continua a scivolare
      const b = getPdfPanBounds(pdfZoom);
      if (pdfPanX <= b.minX) {
        pdfPanX = b.minX;
        if (vx < 0) vx = 0;
      } else if (pdfPanX >= b.maxX) {
        pdfPanX = b.maxX;
        if (vx > 0) vx = 0;
      }
      if (pdfPanY <= b.minY) {
        pdfPanY = b.minY;
        if (vy < 0) vy = 0;
      } else if (pdfPanY >= b.maxY) {
        pdfPanY = b.maxY;
        if (vy > 0) vy = 0;
      }

      applyPdfTransform(false);

      // Attrito esponenziale normalizzato su dt (sensazione identica su 60Hz e 120Hz)
      const decay = Math.pow(0.935, dt * 60);
      vx *= decay;
      vy *= decay;

      if (Math.hypot(vx, vy) < 12) {
        pdfInertiaRaf = 0;
        return;
      }
      pdfInertiaRaf = requestAnimationFrame(step);
    };
    pdfInertiaRaf = requestAnimationFrame(step);
  }

  function zoomPdfAtPoint(targetZoom, clientX, clientY, animate = true) {
    stopPdfInertia();
    if (!pdfScrollEl || !pdfContentEl) return;
    const rect = pdfScrollEl.getBoundingClientRect();
    const vx = clientX - rect.left;
    const vy = clientY - rect.top;
    const scrollTop = pdfScrollEl.scrollTop || 0;
    const z0 = pdfZoom;
    const cx = (vx - pdfPanX) / z0;
    const cy = (vy + scrollTop - pdfPanY) / z0;

    const z1 = Math.max(1, Math.min(3.5, targetZoom));
    if (z1 <= 1.02) {
      // Ripristina 1x mantenendo centrata verticalmente la stessa zona di pagina
      pdfZoom = 1;
      pdfPanX = 0;
      pdfPanY = 0;
      applyPdfTransform(animate);
      const maxScroll = Math.max(0, pdfScrollEl.scrollHeight - pdfScrollEl.clientHeight);
      const targetScroll = Math.max(0, Math.min(maxScroll, cy - vy));
      pdfScrollEl.scrollTop = targetScroll;
      return;
    }

    pdfZoom = z1;
    pdfPanX = vx - cx * z1;
    pdfPanY = vy + scrollTop - cy * z1;
    clampPdfPan(z1);
    applyPdfTransform(animate);
  }

  function closePdfReaderUI() {
    stopPdfInertia();
    clearTimeout(pdfHintTimer);
    if (pdfObserver) {
      pdfObserver.disconnect();
      pdfObserver = null;
    }
    pdfRenderToken++;
    pdfZoom = 1;
    pdfPanX = 0;
    pdfPanY = 0;
    pdfHistoryPushed = false;
    if (pdfModalEl) pdfModalEl.classList.remove("is-open", "is-hud-hidden");
    if (pdfContentEl) {
      pdfContentEl.innerHTML = "";
      pdfContentEl.style.transform = "";
    }
    document.body.style.overflow = "";
  }

  function requestClosePdfReader() {
    if (!pdfModalEl || !pdfModalEl.classList.contains("is-open")) return;
    if (pdfHistoryPushed && history.state && history.state.giparcPdfReader) {
      history.back();
    } else {
      closePdfReaderUI();
    }
  }

  function ensurePdfModal() {
    if (pdfModalEl && document.body.contains(pdfModalEl)) return pdfModalEl;
    pdfModalEl = document.createElement("div");
    pdfModalEl.className = "pdf-fs-modal";
    pdfModalEl.id = "giparc-pdf-fs-modal";
    pdfModalEl.setAttribute("role", "dialog");
    pdfModalEl.setAttribute("aria-modal", "true");
    pdfModalEl.setAttribute("aria-label", "Lettore documento PDF");
    pdfModalEl.innerHTML = `
      <header class="pdf-fs-bar">
        <div class="pdf-fs-title" id="pdf-fs-title">Documento</div>
        <div class="pdf-fs-controls">
          <div class="pdf-fs-zoom-group">
            <button type="button" class="pdf-fs-btn" id="pdf-fs-zout" aria-label="Riduci zoom">-</button>
            <span class="pdf-fs-zoom-val notranslate" id="pdf-fs-zval">100%</span>
            <button type="button" class="pdf-fs-btn" id="pdf-fs-zin" aria-label="Aumenta zoom">+</button>
          </div>
          <button type="button" class="pdf-fs-close" id="pdf-fs-close" aria-label="Chiudi lettore">×</button>
        </div>
      </header>
      <div class="pdf-fs-scroll" id="pdf-fs-scroll">
        <div class="pdf-fs-pages" id="pdf-fs-pages"></div>
      </div>
      <div class="pdf-fs-hint notranslate" id="pdf-fs-hint">Scorri per leggere</div>
      <div class="pdf-fs-page-pill notranslate" id="pdf-fs-page-pill">1 / 1</div>
    `;
    document.body.appendChild(pdfModalEl);

    pdfScrollEl = pdfModalEl.querySelector("#pdf-fs-scroll");
    pdfContentEl = pdfModalEl.querySelector("#pdf-fs-pages");
    pdfTitleEl = pdfModalEl.querySelector("#pdf-fs-title");
    pdfPageBadgeEl = pdfModalEl.querySelector("#pdf-fs-page-pill");
    pdfZoomReadoutEl = pdfModalEl.querySelector("#pdf-fs-zval");
    pdfHintEl = pdfModalEl.querySelector("#pdf-fs-hint");

    const zoomFromCenter = (nextZ) => {
      if (!pdfScrollEl) return;
      const r = pdfScrollEl.getBoundingClientRect();
      zoomPdfAtPoint(nextZ, r.left + r.width / 2, r.top + r.height / 2, true);
    };

    pdfModalEl.querySelector("#pdf-fs-close").addEventListener("click", requestClosePdfReader);
    pdfModalEl.querySelector("#pdf-fs-zin").addEventListener("click", () => {
      zoomFromCenter(Math.min(3.2, Math.round((pdfZoom + 0.3) * 100) / 100));
    });
    pdfModalEl.querySelector("#pdf-fs-zout").addEventListener("click", () => {
      zoomFromCenter(Math.max(1, Math.round((pdfZoom - 0.3) * 100) / 100));
    });

    let mode = "none";
    let startX = 0, startY = 0, startPanX = 0, startPanY = 0;
    let movedDist = 0;
    let pinchDist0 = 1, pinchZoom0 = 1, pinchAnchorCx = 0, pinchAnchorCy = 0;
    let lastTapTs = 0, lastTapX = 0, lastTapY = 0;
    let singleTapTimer = 0;
    let panSamples = [];
    let suppressNextClick = false;

    function recordPanSample(x, y) {
      const now = performance.now();
      panSamples.push({ x, y, t: now });
      const cutoff = now - 85;
      while (panSamples.length > 2 && panSamples[0].t < cutoff) {
        panSamples.shift();
      }
      if (panSamples.length > 8) panSamples.shift();
    }

    function computeReleaseVelocity() {
      const now = performance.now();
      const recent = panSamples.filter(s => (now - s.t) <= 95);
      if (recent.length < 2) return { vx: 0, vy: 0 };
      const first = recent[0];
      const last = recent[recent.length - 1];
      const dtSec = (last.t - first.t) / 1000;
      if (dtSec < 0.008) return { vx: 0, vy: 0 };
      return {
        vx: (last.x - first.x) / dtSec,
        vy: (last.y - first.y) / dtSec
      };
    }

    pdfScrollEl.addEventListener("touchstart", (e) => {
      stopPdfInertia();
      panSamples = [];
      if (e.touches.length === 2) {
        clearTimeout(singleTapTimer);
        mode = "pinch";
        const a = e.touches[0], b = e.touches[1];
        const rect = pdfScrollEl.getBoundingClientRect();
        const midX = (a.clientX + b.clientX) / 2 - rect.left;
        const midY = (a.clientY + b.clientY) / 2 - rect.top;
        pinchDist0 = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY) || 1;
        pinchZoom0 = pdfZoom;
        const scrollTop = pdfScrollEl.scrollTop || 0;
        pinchAnchorCx = (midX - pdfPanX) / pdfZoom;
        pinchAnchorCy = (midY + scrollTop - pdfPanY) / pdfZoom;
        e.preventDefault();
        return;
      }
      if (e.touches.length === 1) {
        const t = e.touches[0];
        startX = t.clientX;
        startY = t.clientY;
        startPanX = pdfPanX;
        startPanY = pdfPanY;
        movedDist = 0;
        mode = pdfZoom > 1.03 ? "pan" : "tap";
        if (mode === "pan") recordPanSample(pdfPanX, pdfPanY);
      }
    }, { passive: false });

    pdfScrollEl.addEventListener("touchmove", (e) => {
      if (mode === "pinch" && e.touches.length === 2) {
        e.preventDefault();
        const a = e.touches[0], b = e.touches[1];
        const rect = pdfScrollEl.getBoundingClientRect();
        const midX = (a.clientX + b.clientX) / 2 - rect.left;
        const midY = (a.clientY + b.clientY) / 2 - rect.top;
        const dist = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY) || 1;
        const nextZ = Math.max(1, Math.min(3.5, pinchZoom0 * (dist / pinchDist0)));
        const scrollTop = pdfScrollEl.scrollTop || 0;
        pdfZoom = nextZ;
        if (nextZ <= 1.02) {
          pdfPanX = 0;
          pdfPanY = 0;
        } else {
          pdfPanX = midX - pinchAnchorCx * nextZ;
          pdfPanY = midY + scrollTop - pinchAnchorCy * nextZ;
          clampPdfPan(nextZ);
        }
        applyPdfTransform(false);
        return;
      }
      if (e.touches.length === 1) {
        const t = e.touches[0];
        const dx = t.clientX - startX;
        const dy = t.clientY - startY;
        movedDist = Math.max(movedDist, Math.hypot(dx, dy));
        if (mode === "pan" && pdfZoom > 1.03) {
          e.preventDefault();
          pdfPanX = startPanX + dx;
          pdfPanY = startPanY + dy;
          clampPdfPan(pdfZoom);
          applyPdfTransform(false);
          recordPanSample(pdfPanX, pdfPanY);
        }
      }
    }, { passive: false });

    pdfScrollEl.addEventListener("touchend", (e) => {
      // Transizione fluida da 2 dita -> 1 dito senza scatto
      if (e.touches.length === 1 && mode === "pinch") {
        const rem = e.touches[0];
        startX = rem.clientX;
        startY = rem.clientY;
        startPanX = pdfPanX;
        startPanY = pdfPanY;
        movedDist = 12; // evita falsi tap al rilascio del pinch
        panSamples = [];
        mode = pdfZoom > 1.03 ? "pan" : "none";
        if (mode === "pan") recordPanSample(pdfPanX, pdfPanY);
        return;
      }
      if (e.touches.length === 0) {
        const wasMode = mode;
        mode = "none";
        if (pdfZoom <= 1.05 && wasMode === "pinch") {
          const r = pdfScrollEl.getBoundingClientRect();
          zoomPdfAtPoint(1, r.left + r.width / 2, r.top + r.height / 2, true);
          return;
        }
        if (wasMode === "pan" && movedDist >= 10 && pdfZoom > 1.03) {
          const vel = computeReleaseVelocity();
          panSamples = [];
          startPdfInertia(vel.vx, vel.vy);
          return;
        }
        if (movedDist < 10 && e.changedTouches.length === 1) {
          const t = e.changedTouches[0];
          const now = Date.now();
          const dt = now - lastTapTs;
          const dTap = Math.hypot(t.clientX - lastTapX, t.clientY - lastTapY);
          if (dt > 40 && dt < 310 && dTap < 36) {
            clearTimeout(singleTapTimer);
            lastTapTs = 0;
            if (pdfZoom > 1.05) {
              zoomPdfAtPoint(1, t.clientX, t.clientY, true);
            } else {
              zoomPdfAtPoint(2.2, t.clientX, t.clientY, true);
            }
            return;
          }
          lastTapTs = now;
          lastTapX = t.clientX;
          lastTapY = t.clientY;
          clearTimeout(singleTapTimer);
          singleTapTimer = setTimeout(() => {
            if (pdfModalEl && pdfModalEl.classList.contains("is-open")) {
              pdfModalEl.classList.toggle("is-hud-hidden");
            }
          }, 270);
        }
      }
    }, { passive: true });

    pdfScrollEl.addEventListener("touchcancel", () => {
      stopPdfInertia();
      mode = "none";
      panSamples = [];
    }, { passive: true });

    // Pan cinetico con mouse su Desktop quando la pagina PDF è zoomata
    let mouseDragging = false;
    pdfScrollEl.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch" || e.button !== 0) return;
      stopPdfInertia();
      if (pdfZoom <= 1.03) return;
      mouseDragging = true;
      startX = e.clientX;
      startY = e.clientY;
      startPanX = pdfPanX;
      startPanY = pdfPanY;
      movedDist = 0;
      panSamples = [];
      recordPanSample(pdfPanX, pdfPanY);
      try { pdfScrollEl.setPointerCapture(e.pointerId); } catch (_) {}
    });
    pdfScrollEl.addEventListener("pointermove", (e) => {
      if (!mouseDragging || e.pointerType === "touch") return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      movedDist = Math.max(movedDist, Math.hypot(dx, dy));
      pdfPanX = startPanX + dx;
      pdfPanY = startPanY + dy;
      clampPdfPan(pdfZoom);
      applyPdfTransform(false);
      recordPanSample(pdfPanX, pdfPanY);
    });
    const finishMouseDrag = (e) => {
      if (!mouseDragging || e.pointerType === "touch") return;
      mouseDragging = false;
      if (movedDist >= 6 && pdfZoom > 1.03) {
        suppressNextClick = true;
        setTimeout(() => { suppressNextClick = false; }, 120);
        const vel = computeReleaseVelocity();
        panSamples = [];
        startPdfInertia(vel.vx, vel.vy);
      }
    };
    pdfScrollEl.addEventListener("pointerup", finishMouseDrag);
    pdfScrollEl.addEventListener("pointercancel", finishMouseDrag);

    pdfScrollEl.addEventListener("dblclick", (e) => {
      if ("ontouchstart" in window && window.innerWidth <= 820) return;
      if (e.target && e.target.closest("button")) return;
      if (pdfZoom > 1.05) zoomPdfAtPoint(1, e.clientX, e.clientY, true);
      else zoomPdfAtPoint(2.1, e.clientX, e.clientY, true);
    });

    pdfScrollEl.addEventListener("click", (e) => {
      if (suppressNextClick) { suppressNextClick = false; return; }
      if ("ontouchstart" in window && window.innerWidth <= 820) return;
      if (e.target && e.target.closest("button")) return;
      pdfModalEl.classList.toggle("is-hud-hidden");
    });

    document.addEventListener("keydown", (e) => {
      if (!pdfModalEl || !pdfModalEl.classList.contains("is-open")) return;
      if (e.key === "Escape") { e.preventDefault(); requestClosePdfReader(); }
      else if (e.key === "+" || e.key === "=") {
        zoomFromCenter(Math.min(3.2, Math.round((pdfZoom + 0.3) * 100) / 100));
      } else if (e.key === "-") {
        zoomFromCenter(Math.max(1, Math.round((pdfZoom - 0.3) * 100) / 100));
      } else if (e.key === "0") {
        zoomFromCenter(1);
      }
    });

    window.addEventListener("popstate", (e) => {
      if (pdfModalEl && pdfModalEl.classList.contains("is-open") && !(e.state && e.state.giparcPdfReader)) {
        closePdfReaderUI();
      }
    });

    return pdfModalEl;
  }

  async function renderPdfPageIntoSlot(pdfDoc, pageNum, slotEl, token) {
    if (!slotEl || slotEl.dataset.rendered === "1" || slotEl.dataset.rendering === "1") return;
    slotEl.dataset.rendering = "1";
    try {
      const page = await pdfDoc.getPage(pageNum);
      if (token !== pdfRenderToken || !document.body.contains(slotEl)) return;
      const baseVp = page.getViewport({ scale: 1 });
      const maxCssW = Math.min(980, Math.max(280, (pdfScrollEl ? pdfScrollEl.clientWidth : window.innerWidth) - (window.innerWidth <= 640 ? 16 : 48)));
      const cssScale = maxCssW / baseVp.width;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const renderVp = page.getViewport({ scale: cssScale * dpr });

      const canvas = slotEl.querySelector("canvas");
      if (!canvas) return;
      canvas.width = Math.round(renderVp.width);
      canvas.height = Math.round(renderVp.height);
      canvas.style.width = `${Math.round(baseVp.width * cssScale)}px`;
      canvas.style.height = `${Math.round(baseVp.height * cssScale)}px`;
      slotEl.style.aspectRatio = `${baseVp.width} / ${baseVp.height}`;

      const ctx = canvas.getContext("2d", { alpha: false });
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: renderVp }).promise;
      if (token !== pdfRenderToken) return;
      slotEl.dataset.rendered = "1";
      slotEl.classList.add("is-ready");
    } catch (err) {
      console.warn(`Errore rendering pagina PDF ${pageNum}:`, err);
    } finally {
      slotEl.dataset.rendering = "0";
    }
  }

  async function openPdfReader(src, title) {
    if (!src) return;
    const modal = ensurePdfModal();
    const myToken = ++pdfRenderToken;
    pdfZoom = 1;
    pdfPanX = 0;
    pdfPanY = 0;
    applyPdfTransform(false);

    if (pdfTitleEl) pdfTitleEl.textContent = cleanPdfTitle(title, 0);
    if (pdfPageBadgeEl) pdfPageBadgeEl.textContent = "...";
    if (pdfContentEl) pdfContentEl.innerHTML = `<div class="pdf-fs-loading">Caricamento documento...</div>`;

    modal.classList.remove("is-hud-hidden");
    modal.classList.add("is-open");
    document.body.style.overflow = "hidden";
    if (pdfScrollEl) pdfScrollEl.scrollTop = 0;

    if (!pdfHistoryPushed) {
      try {
        history.pushState({ giparcPdfReader: true }, "", location.href);
        pdfHistoryPushed = true;
      } catch (_) {}
    }

    clearTimeout(pdfHintTimer);
    if (pdfHintEl) {
      if (window.innerWidth <= 820) {
        pdfHintEl.classList.add("is-show");
        pdfHintTimer = setTimeout(() => {
          if (pdfHintEl) pdfHintEl.classList.remove("is-show");
        }, 1850);
      } else {
        pdfHintEl.classList.remove("is-show");
      }
    }

    try {
      const doc = await getCachedPdfDoc(src);
      if (myToken !== pdfRenderToken) return;
      pdfTotalPages = doc.numPages;
      if (pdfPageBadgeEl) pdfPageBadgeEl.textContent = `1 / ${pdfTotalPages}`;

      const firstPage = await doc.getPage(1);
      if (myToken !== pdfRenderToken) return;
      const firstVp = firstPage.getViewport({ scale: 1 });
      const defRatio = `${firstVp.width} / ${firstVp.height}`;

      const frag = document.createDocumentFragment();
      for (let p = 1; p <= pdfTotalPages; p++) {
        const slot = document.createElement("div");
        slot.className = "pdf-fs-page-slot";
        slot.dataset.pageNum = String(p);
        slot.style.aspectRatio = defRatio;
        slot.innerHTML = `<canvas></canvas><span class="pdf-fs-page-num notranslate">${p}</span>`;
        frag.appendChild(slot);
      }
      pdfContentEl.innerHTML = "";
      pdfContentEl.appendChild(frag);

      const allSlots = Array.from(pdfContentEl.querySelectorAll(".pdf-fs-page-slot"));
      renderPdfPageIntoSlot(doc, 1, allSlots[0], myToken);
      if (allSlots[1]) renderPdfPageIntoSlot(doc, 2, allSlots[1], myToken);

      if (pdfObserver) pdfObserver.disconnect();
      if ("IntersectionObserver" in window) {
        pdfObserver = new IntersectionObserver((entries) => {
          let bestVis = null;
          entries.forEach(en => {
            const pNum = Number(en.target.dataset.pageNum) || 1;
            if (en.isIntersecting) {
              renderPdfPageIntoSlot(doc, pNum, en.target, myToken);
              if (allSlots[pNum]) renderPdfPageIntoSlot(doc, pNum + 1, allSlots[pNum], myToken);
              if (!bestVis || en.intersectionRatio > bestVis.intersectionRatio) {
                bestVis = en;
              }
            }
          });
          if (bestVis && pdfPageBadgeEl) {
            const cur = Number(bestVis.target.dataset.pageNum) || 1;
            pdfPageBadgeEl.textContent = `${cur} / ${pdfTotalPages}`;
          }
        }, { root: pdfScrollEl, rootMargin: "420px 0px", threshold: [0.05, 0.45] });
        allSlots.forEach(s => pdfObserver.observe(s));
      }
    } catch (err) {
      console.warn("Errore apertura PDF fullscreen:", err);
      if (pdfContentEl) {
        pdfContentEl.innerHTML = `<div class="pdf-fs-loading">Impossibile caricare questo documento PDF.</div>`;
      }
    }
  }

  function initSinglePdfCard(cardEl) {
    const src = cardEl.dataset.pdfSrc;
    const title = cardEl.dataset.pdfTitle || "Documento";
    if (!src) return;

    const canvas = cardEl.querySelector("[data-pdf-cover-canvas]");
    const statusEl = cardEl.querySelector("[data-pdf-cover-status]");
    const pagesEl = cardEl.querySelector("[data-pdf-card-pages]");

    const openHandler = (e) => {
      if (e) e.stopPropagation();
      openPdfReader(src, title);
    };
    cardEl.addEventListener("click", openHandler);
    cardEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openHandler(e);
      }
    });

    getCachedPdfDoc(src)
      .then(async (doc) => {
        if (!document.body.contains(cardEl)) return;
        const n = doc.numPages || 1;
        if (pagesEl) pagesEl.textContent = `${n} ${n === 1 ? "pagina" : "pagine"}`;
        const page = await doc.getPage(1);
        if (!document.body.contains(cardEl) || !canvas) return;
        const vp1 = page.getViewport({ scale: 1 });
        const targetW = 460;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const vp = page.getViewport({ scale: (targetW / vp1.width) * dpr });
        canvas.width = Math.round(vp.width);
        canvas.height = Math.round(vp.height);
        const ctx = canvas.getContext("2d", { alpha: false });
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
        if (statusEl) statusEl.style.display = "none";
        cardEl.classList.add("is-cover-ready");
      })
      .catch(() => {
        if (pagesEl) pagesEl.textContent = "Documento PDF";
        if (statusEl) statusEl.textContent = "Anteprima pronta al click";
      });
  }

  function mountBooks(rootEl) {
    const root = rootEl || document;
    root.querySelectorAll("[data-pdf-card]").forEach(el => {
      if (el.dataset.pdfCardMounted === "1") return;
      el.dataset.pdfCardMounted = "1";
      initSinglePdfCard(el);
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
      const rawPlace = String(entry.luogo || "").trim();
      const date = String(entry.data || "").trim();
      const place = showPostLink
        ? String(rawPlace || entry.postTitle || title || "Scatto").trim()
        : (rawPlace && rawPlace.toLowerCase() !== String(title).trim().toLowerCase() ? rawPlace : (date || `Scatto ${idx + 1}`));
      const subMeta = showPostLink
        ? [date, entry.postTitle && entry.postTitle !== place ? entry.postTitle : ""].filter(Boolean).join(" · ")
        : (place !== date ? date : "");
      const colorClass = entry.colore ? `bg-${entry.colore}` : "bg-nero";
      const nearTarget = Math.abs(idx - safeIdx) <= 3;
      const loadAttr = nearTarget ? `loading="eager" fetchpriority="high"` : `loading="lazy" decoding="async"`;

      const techMetaHTML = buildTechMetaHTML(entry, "ig-tech-meta");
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
          ${techMetaHTML}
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
    buildTechMetaHTML,
    buildVideoRenderHTML,
    buildTavoleHTML,
    setActiveTavole,
    openTavolaViewer,
    closeTavolaViewer,
    buildBooksHTML,
    mountBooks,
    openPdfReader,
    closePdfReader: closePdfReaderUI,
    cleanPdfTitle,
    rasterizePdfToImages,
    openMobileFeed,
    closeMobileFeed: closeMobileFeedUI,
    isMobileFeedOpen
  };
})(window);
