/* ==========================================================================
   GIP-ARC - MOTORE ANTEPRIMA LIVE 1:1 IN IFRAME (js/admin/admin-preview.js)
   Viewport reale 1440px (Desktop) e 390px (Mobile) dentro iframe same-origin
   così @media query, unità vw e proporzioni Geko coincidono 1:1 col sito vero.
   Anteprime dedicate per: Editor Post, Sito (Home / CV / Cantiere) e Portfolio Book.
   ========================================================================== */

(function (global) {
  "use strict";

  let previewDebounce = 0;

  function getCore() {
    return global.AdminCore;
  }

  function getBaseHref() {
    const loc = global.location;
    const path = loc.pathname.replace(/[^/]*$/, "");
    return `${loc.origin}${path}`;
  }

  /* Crea (una sola volta per contenitore) un iframe persistente same-origin
     con tutti i fogli di stile del sito pubblico precaricati. */
  function ensurePreviewIframe(viewportEl) {
    if (!viewportEl) return null;
    if (viewportEl.__pvFrame && viewportEl.__pvFrame.contentDocument) {
      const doc = viewportEl.__pvFrame.contentDocument;
      const root = doc.getElementById("pv-root");
      if (root) {
        return { iframe: viewportEl.__pvFrame, doc, root };
      }
    }

    viewportEl.innerHTML = "";
    viewportEl.style.width = "auto";
    viewportEl.style.transform = "none";

    const iframe = document.createElement("iframe");
    iframe.className = "preview-iframe";
    iframe.setAttribute("title", "Anteprima Live 1:1");
    iframe.setAttribute("tabindex", "-1");
    viewportEl.appendChild(iframe);

    const doc = iframe.contentDocument;
    const baseHref = getBaseHref();

    doc.open();
    doc.write(`<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="UTF-8">
  <base href="${baseHref}">
  <link rel="stylesheet" href="css/styles.css?v=10">
  <link rel="stylesheet" href="css/animations.css?v=10">
  <link rel="stylesheet" href="css/cantiere.css?v=10">
  <link rel="stylesheet" href="css/geko.css?v=10">
  <link rel="stylesheet" href="css/media-viewers.css?v=10">
  <link rel="stylesheet" href="css/portfolio-book.css?v=10">
  <link rel="stylesheet" href="css/custom-select.css?v=10">
  <style>
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      min-height: 0 !important;
      height: auto !important;
      background: #ffffff;
      overflow: hidden !important;
    }
    #pv-root {
      display: flow-root;
      width: 100%;
      background: #ffffff;
      color: var(--ink, #0f0f0f);
    }
    #pv-root .cantiere-section-stage {
      min-height: 440px !important;
    }
    #pv-root a,
    #pv-root .band,
    #pv-root .featured-section {
      cursor: default;
    }
    .pv-ghost-band {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 20px 28px;
      min-height: 112px;
      border-bottom: 1px solid rgba(0, 0, 0, 0.1);
      opacity: 0.56;
      filter: saturate(0.55);
      pointer-events: none;
      user-select: none;
    }
    .pv-ghost-band-title {
      font-family: "Inter", sans-serif;
      font-size: 1.55rem;
      font-weight: 800;
      letter-spacing: -0.03em;
      opacity: 0.8;
    }
    .pv-ghost-label {
      font-family: "IBM Plex Mono", monospace;
      font-size: 0.72rem;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      padding: 3px 8px;
      border-radius: 6px;
      background: rgba(255, 255, 255, 0.82);
      color: #111111;
    }
    .pv-marquee-current {
      box-shadow: 0 0 0 2px #ffffff, 0 0 0 4px #0f0f0f;
    }
    .pv-standby-banner {
      background: #fff6dc;
      color: #6f4b00;
      border-bottom: 1px solid #e0b84c;
      padding: 9px 18px;
      font-family: "IBM Plex Mono", monospace;
      font-size: 0.74rem;
      font-weight: 600;
      text-align: center;
    }
    @media (max-width: 780px) {
      .pv-ghost-band {
        padding: 14px 16px;
        min-height: 84px;
        gap: 10px;
      }
      .pv-ghost-band-title {
        font-size: 1.05rem;
      }
    }
  </style>
</head>
<body>
  <div id="pv-root"></div>
</body>
</html>`);
    doc.close();

    const root = doc.getElementById("pv-root");

    // Evita navigazioni accidentali cliccando link finti nell'anteprima
    doc.addEventListener("click", (e) => {
      const a = e.target.closest && e.target.closest("a");
      if (a && !a.hasAttribute("data-open-pbook")) {
        e.preventDefault();
      }
    });

    const triggerSync = () => {
      if (typeof viewportEl.__pvScaleSync === "function") {
        viewportEl.__pvScaleSync();
      }
    };

    doc.querySelectorAll('link[rel="stylesheet"]').forEach((lnk) => {
      lnk.addEventListener("load", triggerSync);
    });
    iframe.addEventListener("load", triggerSync);

    if (typeof ResizeObserver !== "undefined" && root) {
      const ro = new ResizeObserver(() => triggerSync());
      ro.observe(root);
      viewportEl.__pvRo = ro;
    }

    viewportEl.__pvFrame = iframe;
    return { iframe, doc, root };
  }

  function bindMediaLoadSync(root, viewportEl) {
    if (!root || !viewportEl) return;
    const sync = () => {
      if (typeof viewportEl.__pvScaleSync === "function") {
        viewportEl.__pvScaleSync();
      }
    };
    root.querySelectorAll("img").forEach((img) => {
      if (!img.complete) img.addEventListener("load", sync, { once: true });
    });
    root.querySelectorAll("video").forEach((vid) => {
      vid.addEventListener("loadedmetadata", sync, { once: true });
    });
  }

  function updateViewportScale(stageEl, shellEl, viewportEl, device, badgeEl) {
    if (!stageEl || !shellEl || !viewportEl) return;
    const ctx = ensurePreviewIframe(viewportEl);
    if (!ctx) return;

    const apply = () => {
      const targetW = device === "mobile" ? 390 : 1440;
      const stageW = stageEl.clientWidth;
      if (stageW <= 0) return;

      const availW = Math.max(240, stageW - 32);
      const scale = Math.min(1, availW / targetW);

      ctx.iframe.style.width = `${targetW}px`;
      const measuredH = Math.max(
        320,
        Math.ceil(ctx.root.offsetHeight || ctx.root.scrollHeight || 420)
      );
      ctx.iframe.style.height = `${measuredH}px`;
      ctx.iframe.style.transform = `scale(${scale.toFixed(4)})`;

      shellEl.style.width = `${Math.round(targetW * scale)}px`;
      shellEl.style.height = `${Math.round(measuredH * scale)}px`;

      if (badgeEl) {
        badgeEl.textContent = `${targetW}px · ${Math.round(scale * 100)}%`;
      }
    };

    viewportEl.__pvScaleSync = apply;
    apply();
  }

  function setPostPreviewMode(nextMode, rerender = true) {
    const { state, $ } = getCore();
    if (state.pvMode === nextMode) return;
    state.pvMode = nextMode;
    const sw = $("pv-mode-switch");
    if (sw) {
      sw.querySelectorAll("[data-pv-mode]").forEach(b => {
        b.classList.toggle("is-active", b.dataset.pvMode === nextMode);
      });
    }
    if (rerender) renderPostPreview(true);
  }

  function updateConditionalPanels() {
    const { state, $ } = getCore();
    const layout = state.layout || $("p-layout")?.value || "hero";
    const hasCover = Boolean(state.cover && state.cover.url);
    const anim = $("p-anim")?.value || "none";

    $("p-contrasto-wrap")?.classList.toggle("is-hidden", layout !== "fullbleed");
    $("p-cover-controls-wrap")?.classList.toggle("is-hidden", layout !== "hero" || !hasCover);
    $("p-anim-extra-wrap")?.classList.toggle("is-hidden", !anim || anim === "none");

    const globeEnabled = Boolean($("p-globe-enabled")?.checked);
    $("globe-coords-row")?.classList.toggle("is-hidden", !globeEnabled);

    if ($("val-altezza") && $("p-altezza")) $("val-altezza").textContent = `${$("p-altezza").value}px`;
    if ($("val-scala") && $("p-scala")) $("val-scala").textContent = `${Number($("p-scala").value).toFixed(2)}×`;
    if ($("val-dim-cover") && $("p-dim-cover")) $("val-dim-cover").textContent = `${$("p-dim-cover").value}px`;
  }

  function buildContextMarquee(currentItem) {
    const { state, esc, resolveTaxonomy } = getCore();
    const others = state.archivio.filter(x => !x.bozza && x.id !== currentItem.id);
    const items = [currentItem, ...others].slice(0, 10);
    if (!items.length) return "";

    const pills = items.map((it, idx) => {
      const isCur = idx === 0;
      const noTr = it.nonTradurreTitolo ? "notranslate" : "";
      const tax = resolveTaxonomy(it);
      const taxLabel = tax.sottotipo ? `${tax.categoria} · ${tax.sottotipo}` : tax.categoria;
      return `
        <span class="marquee-pill bg-${it.colore || "grigio"} ${isCur ? "pv-marquee-current" : ""}">
          <span class="marquee-date notranslate">${esc(it.data)}</span>
          <span class="${noTr}">${esc(it.titolo)}</span>
          <span>· ${esc(taxLabel)}</span>
        </span>
      `;
    }).join("");

    return `
      <div class="marquee-bar" aria-label="Anteprima barra scorrevole">
        <div class="marquee-track">${pills}${pills}</div>
      </div>
    `;
  }

  function buildGhostBand(item, positionLabel) {
    if (!item) return "";
    const { esc, resolveTaxonomy } = getCore();
    const tax = resolveTaxonomy(item);
    return `
      <div class="pv-ghost-band bg-${item.colore || "grigio"}">
        <div class="ticket" style="pointer-events:none;">
          <div class="ticket-date">${esc(item.data)}</div>
          <div class="ticket-tags">
            <span class="tag-box">${esc(tax.categoria)}</span>
            ${tax.sottotipo ? `<span class="tag-box">${esc(tax.sottotipo)}</span>` : ""}
            ${item.tema ? `<span class="tag-box">${esc(item.tema)}</span>` : ""}
          </div>
        </div>
        <div class="pv-ghost-band-title">${esc(item.titolo)}</div>
        <span class="pv-ghost-label">${esc(positionLabel)}</span>
      </div>
    `;
  }

  function buildDynamicMetaRows(item, tax) {
    const { esc } = getCore();
    const rows = [];
    const addRow = (label, val) => {
      const clean = String(val || "").trim();
      const lbl = String(label || "").trim();
      if (!lbl || !clean) return;
      if (/^https?:\/\//i.test(clean)) {
        const shortLabel = clean.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
        rows.push(`
          <div class="dash-row">
            <span class="dash-label">${esc(lbl)}</span>
            <span class="dash-val"><span style="text-decoration:underline;">${esc(shortLabel)} ↗</span></span>
          </div>
        `);
      } else {
        rows.push(`
          <div class="dash-row">
            <span class="dash-label">${esc(lbl)}</span>
            <span class="dash-val">${esc(clean)}</span>
          </div>
        `);
      }
    };

    if (Array.isArray(item.schedaTecnica)) {
      item.schedaTecnica.forEach(r => {
        if (r) addRow(r.label, r.value);
      });
      return rows.join("");
    }

    if (tax.catKey === "viaggi") {
      addRow("Luogo", item.luogo);
      addRow("Attrezzatura", item.attrezzatura || item.strumenti);
      addRow("Durata / Periodo", item.durata);
    } else if (tax.catKey === "making") {
      addRow("Materiali", item.materiali);
      addRow("Macchine / Utensili", item.macchine);
      addRow("Software", item.strumenti);
      addRow("Luogo", item.luogo);
    } else if (tax.catKey === "coding") {
      addRow("Linguaggi / Stack", item.stack || item.strumenti);
      addRow("Piattaforma", item.piattaforma);
      addRow("Repository / Risorsa", item.repoUrl);
    } else {
      addRow("Luogo", item.luogo);
      addRow("Software / Strumenti", item.strumenti);
      addRow("Corso / Committente", item.committente);
      addRow("Collaboratori", item.collaboratori);
    }

    return rows.join("");
  }

  function buildSingleBandHTML(item, idAttr = "") {
    const { esc, resolveTaxonomy } = getCore();
    const tax = resolveTaxonomy(item);
    const bgClass = `bg-${item.colore || "grigio"}`;
    const effectiveAnim = item.animazione || "none";
    const isCss = global.KineticCatalog ? global.KineticCatalog.isCssAnim(effectiveAnim) : true;
    const cssClass = effectiveAnim !== "none" && isCss ? `anim-${effectiveAnim}` : "";
    const dataAttrs = effectiveAnim !== "none"
      ? `data-anim="${esc(effectiveAnim)}" data-anim-mode="${esc(item.ritmoAnimazione || "auto")}"`
      : "";
    const tcCss = item.coloreTesto && /^#[0-9a-fA-F]{6}$/.test(item.coloreTesto) ? `--band-ink:${item.coloreTesto};color:${item.coloreTesto};` : "";
    const vars = `style="--band-h:${item.altezzaFascia || 440}px;--title-scale:${item.scalaTitolo || 1};--cover-w:${item.dimCopertina || 220}px;${tcCss}"`;
    const ratioClass = `ratio-${item.formatoCopertina || "auto"}`;
    const isFullBleed = item.layout === "fullbleed" && Boolean(item.copertina);
    const contrastClass = item.contrastoFoto === "dark" ? "ink-dark" : "ink-light";
    const noTr = item.nonTradurreTitolo ? " notranslate" : "";

    const rawScoreVal = item.valutazione !== undefined ? item.valutazione : item.autovalutazione;
    const parsedScore = (() => {
      if (rawScoreVal === "" || rawScoreVal === null || rawScoreVal === undefined) return null;
      const n = Number(String(rawScoreVal).replace(",", "."));
      return Number.isFinite(n) ? Math.max(0, Math.min(10, Math.round(n * 10) / 10)) : null;
    })();
    const scoreTicksHTML = parsedScore !== null ? (() => {
      let ticks = "";
      for (let i = 1; i <= 10; i++) {
        const major = i === 5 || i === 10 ? " is-major" : "";
        const st = parsedScore >= i ? " is-on" : (parsedScore >= i - 0.5 ? " is-half" : "");
        ticks += `<span class="score-tick${major}${st}"></span>`;
      }
      return `<span class="ticket-score notranslate" title="Autovalutazione personale (processo, risultato finale e skill maturate)"><span class="ticket-score-val">${parsedScore.toFixed(1)}<small>/10</small></span><span class="score-ticks" aria-hidden="true">${ticks}</span></span>`;
    })() : "";

    const ticket = `
      <div class="ticket">
        <div class="ticket-head-row">
          <div class="ticket-date notranslate">${esc(item.data)}</div>
          ${scoreTicksHTML}
        </div>
        <div class="ticket-tags">
          <span class="tag-box">${esc(tax.categoria)}</span>
          ${tax.sottotipo ? `<span class="tag-box">${esc(tax.sottotipo)}</span>` : ""}
          ${item.tema ? `<span class="tag-box">${esc(item.tema)}</span>` : ""}
        </div>
      </div>
    `;

    const buildTitle = (tag, base) => {
      const fc = `t-${item.stileTitolo || "italic-light"}`;
      if (effectiveAnim === "marquee-title") {
        const chunk = `<span>${esc(item.titolo)}</span><span>·</span>`;
        return `<${tag} class="${base} ${fc}${noTr}"><span class="title-marquee-track">${chunk}${chunk}${chunk}${chunk}</span></${tag}>`;
      }
      if (effectiveAnim && effectiveAnim !== "none") {
        return `
          <div class="title-lock-slot">
            <span class="title-sizer ${base} ${fc}${noTr}" aria-hidden="true">${esc(item.titolo)}</span>
            <div class="title-live-layer"><${tag} class="${base} ${fc}${noTr}">${esc(item.titolo)}</${tag}></div>
          </div>
        `;
      }
      return `<${tag} class="${base} ${fc}${noTr}">${esc(item.titolo)}</${tag}>`;
    };

    const kineticBg = effectiveAnim === "kinetic-bg"
      ? `<div class="kinetic-bg-wrap" aria-hidden="true"><div class="kinetic-bg-track">${`<span>${esc(item.titolo)}</span>`.repeat(10)}</div></div>`
      : "";

    const renderPreviewCover = (url, cls, tipo) => {
      if (!url) return "";
      if (global.GiparcMedia) {
        return global.GiparcMedia.buildCoverMediaHTML(url, cls, item.titolo || "", tipo);
      }
      return `<img class="${cls}" src="${url}" alt="">`;
    };

    const idPart = idAttr ? `id="${idAttr}"` : "";

    if (isFullBleed) {
      return `
        <section ${idPart} class="band band-hero band-fullbleed ${contrastClass} ${cssClass}" ${dataAttrs} ${vars}>
          ${renderPreviewCover(item.copertina, "band-bg-photo", item.copertinaTipo)}
          <div class="band-bg-scrim"></div>
          ${kineticBg}
          ${ticket}
          <div class="band-hero-center">
            ${buildTitle("h2", "band-title")}
            ${item.sottotitolo ? `<p class="band-subtitle">${esc(item.sottotitolo)}</p>` : ""}
          </div>
          <div></div>
        </section>
      `;
    }

    if (item.layout === "compact") {
      return `
        <section ${idPart} class="band band-compact ${bgClass} ${cssClass}" ${dataAttrs} ${vars}>
          ${kineticBg}
          ${ticket}
          <div class="compact-main">
            ${buildTitle("h2", "compact-title")}
            ${item.sottotitolo ? `<p class="band-subtitle">${esc(item.sottotitolo)}</p>` : ""}
          </div>
        </section>
      `;
    }

    return `
      <section ${idPart} class="band band-hero ${bgClass} ${cssClass}" ${dataAttrs} ${vars}>
        ${kineticBg}
        ${ticket}
        <div class="band-hero-center">
          ${item.copertina ? renderPreviewCover(item.copertina, `hero-thumb ${ratioClass}`, item.copertinaTipo) : ""}
          ${buildTitle("h2", "band-title")}
          ${item.sottotitolo ? `<p class="band-subtitle">${esc(item.sottotitolo)}</p>` : ""}
        </div>
        <div></div>
      </section>
    `;
  }

  function buildBandMarkup(item, isDetail) {
    const { state, esc, formatDownloadTitle, inferDownloadFormat, resolveTaxonomy } = getCore();
    const tax = resolveTaxonomy(item);
    const bgClass = `bg-${item.colore || "grigio"}`;
    const effectiveAnim = isDetail
      ? (!item.animaInDettaglio || item.animazione === "marquee-title" ? "none" : item.animazione)
      : (item.animazione || "none");
    const isCss = global.KineticCatalog ? global.KineticCatalog.isCssAnim(effectiveAnim) : true;
    const cssClass = effectiveAnim !== "none" && isCss ? `anim-${effectiveAnim}` : "";
    const dataAttrs = effectiveAnim !== "none"
      ? `data-anim="${esc(effectiveAnim)}" data-anim-mode="${esc(item.ritmoAnimazione || "auto")}"`
      : "";
    const tcCss = item.coloreTesto && /^#[0-9a-fA-F]{6}$/.test(item.coloreTesto) ? `--band-ink:${item.coloreTesto};color:${item.coloreTesto};` : "";
    const vars = `style="--band-h:${item.altezzaFascia}px;--title-scale:${item.scalaTitolo};--cover-w:${item.dimCopertina}px;${tcCss}"`;
    const ratioClass = `ratio-${item.formatoCopertina || "auto"}`;
    const isFullBleed = item.layout === "fullbleed" && Boolean(item.copertina);
    const contrastClass = item.contrastoFoto === "dark" ? "ink-dark" : "ink-light";
    const noTr = item.nonTradurreTitolo ? " notranslate" : "";

    const renderPreviewCover = (url, cls, tipo) => {
      if (!url) return "";
      if (global.GiparcMedia) {
        return global.GiparcMedia.buildCoverMediaHTML(url, cls, item.titolo || "", tipo);
      }
      return `<img class="${cls}" src="${url}" alt="">`;
    };

    const ticket = `
      <div class="ticket">
        <div class="ticket-date notranslate">${esc(item.data)}</div>
        <div class="ticket-tags">
          <span class="tag-box">${esc(tax.categoria)}</span>
          ${tax.sottotipo ? `<span class="tag-box">${esc(tax.sottotipo)}</span>` : ""}
          ${item.tema ? `<span class="tag-box">${esc(item.tema)}</span>` : ""}
        </div>
      </div>
    `;

    const buildTitle = (tag, base) => {
      const fc = `t-${item.stileTitolo || "italic-light"}`;
      if (effectiveAnim === "marquee-title") {
        const chunk = `<span>${esc(item.titolo)}</span><span>·</span>`;
        return `<${tag} class="${base} ${fc}${noTr}"><span class="title-marquee-track">${chunk}${chunk}${chunk}${chunk}</span></${tag}>`;
      }
      if (effectiveAnim && effectiveAnim !== "none") {
        return `
          <div class="title-lock-slot">
            <span class="title-sizer ${base} ${fc}${noTr}" aria-hidden="true">${esc(item.titolo)}</span>
            <div class="title-live-layer"><${tag} class="${base} ${fc}${noTr}">${esc(item.titolo)}</${tag}></div>
          </div>
        `;
      }
      return `<${tag} class="${base} ${fc}${noTr}">${esc(item.titolo)}</${tag}>`;
    };

    const kineticBg = effectiveAnim === "kinetic-bg"
      ? `<div class="kinetic-bg-wrap" aria-hidden="true"><div class="kinetic-bg-track">${`<span>${esc(item.titolo)}</span>`.repeat(10)}</div></div>`
      : "";

    if (!isDetail) {
      const pub = state.archivio.filter(x => !x.bozza);
      const curIdx = pub.findIndex(x => x.id === item.id);
      const prevItem = curIdx > 0 ? pub[curIdx - 1] : null;
      const nextItem = curIdx >= 0 ? (pub[curIdx + 1] || null) : (pub[0] || null);

      return `
        ${buildContextMarquee(item)}
        ${buildGhostBand(prevItem, "Fascia sopra")}
        ${buildSingleBandHTML(item, "pv-active-band")}
        ${buildGhostBand(nextItem, "Fascia sotto")}
      `;
    }

    const showCover = Boolean(item.copertina) && item.layout !== "compact";
    const galleryFitClass = item.stileGalleria === "contain" ? "fit-contain" : "";
    const videosHTML = global.GiparcMedia ? global.GiparcMedia.buildVideoRenderHTML(item.videos) : "";
    const galleryHTML = global.GiparcMedia
      ? global.GiparcMedia.buildGallerySectionHTML(item.galleria, item.titolo, galleryFitClass, true)
      : "";
    const tavoleHTML = global.GiparcMedia ? global.GiparcMedia.buildTavoleHTML(item.tavole, true) : "";
    const booksHTML = global.GiparcMedia ? global.GiparcMedia.buildBooksHTML(item.books, true) : "";

    return `
      <section id="pv-active-band" class="detail-hero ${isFullBleed ? `band-fullbleed ${contrastClass}` : bgClass} ${!showCover ? "no-cover" : ""} ${cssClass}" ${dataAttrs} ${vars}>
        ${isFullBleed ? `${renderPreviewCover(item.copertina, "band-bg-photo", item.copertinaTipo)}<div class="band-bg-scrim"></div>` : ""}
        ${kineticBg}
        <div class="detail-hero-top">
          ${ticket}
          <span class="btn-black">← Archivio</span>
        </div>
        <div class="band-hero-center">
          ${showCover && !isFullBleed ? renderPreviewCover(item.copertina, `hero-thumb ${ratioClass}`, item.copertinaTipo) : ""}
          ${buildTitle("h1", "band-title")}
          ${item.sottotitolo ? `<p class="band-subtitle">${esc(item.sottotitolo)}</p>` : ""}
        </div>
        <div class="detail-caption">${showCover && item.didascaliaCopertina ? esc(item.didascaliaCopertina) : ""}</div>
      </section>

      <article class="detail-container">
        ${item.abstract ? `<p class="detail-abstract">${esc(item.abstract)}</p>` : ""}

        <div class="detail-grid">
          <div class="article-body">
            ${item.testoHtml || '<p style="color:#999;">Il testo del tuo articolo apparirà qui in tempo reale...</p>'}
          </div>
          <aside class="dashboard is-sticky">
            <div class="dash-row"><span class="dash-label">Stato</span><span class="dash-val"><span class="tag-box">${esc(item.stato)}</span></span></div>
            <div class="dash-row"><span class="dash-label">Data</span><span class="dash-val is-mono">${esc(item.data)}</span></div>
            <div class="dash-row">
              <span class="dash-label">Categoria</span>
              <span class="dash-val">
                <span class="tag-box">${esc(tax.categoria)}</span>
                ${tax.sottotipo ? `<span class="tag-box">${esc(tax.sottotipo)}</span>` : ""}
                ${item.tema ? `<span class="tag-box">${esc(item.tema)}</span>` : ""}
              </span>
            </div>
            ${(() => {
              const rawV = item.valutazione !== undefined ? item.valutazione : item.autovalutazione;
              if (rawV === "" || rawV === null || rawV === undefined) return "";
              const n = Number(String(rawV).replace(",", "."));
              if (!Number.isFinite(n)) return "";
              const sc = Math.max(0, Math.min(10, Math.round(n * 10) / 10));
              const pct = (sc / 10) * 100;
              let ticks = "";
              for (let i = 0; i <= 10; i++) ticks += `<span class="${(i === 0 || i === 5 || i === 10) ? "is-major" : ""}"></span>`;
              return `
                <div class="dash-row is-score-row">
                  <div class="dash-score-head">
                    <span class="dash-label">Autovalutazione</span>
                    <span class="dash-score-readout notranslate">${sc.toFixed(1)}<small>/ 10</small></span>
                  </div>
                  <div class="dash-ruler-wrap">
                    <div class="dash-ruler-track">
                      <div class="dash-ruler-fill" style="width:${pct.toFixed(1)}%"></div>
                      <div class="dash-ruler-ticks" aria-hidden="true">${ticks}</div>
                      <div class="dash-ruler-marker" style="left:${pct.toFixed(1)}%"></div>
                    </div>
                    <div class="dash-ruler-scale notranslate" aria-hidden="true"><span>0</span><span>5</span><span>10</span></div>
                  </div>
                  <span class="dash-score-note">Valutazione personale complessiva: processo, risultato finale e skill maturate.</span>
                </div>
              `;
            })()}
            ${buildDynamicMetaRows(item, tax)}
          </aside>
        </div>

        ${(() => {
          const downloadsHTML = item.downloads.length ? `
            <section class="section-divider">
              <h3 class="section-heading">Materiali &amp; Download</h3>
              <div class="download-grid">
                ${item.downloads.map(dl => {
                  const fmt = inferDownloadFormat(dl);
                  return `
                    <div class="dl-card ${bgClass}">
                      <div class="dl-meta">
                        <span>${esc(dl.data || item.data)}</span>
                        <span>${esc(dl.peso || "File")}</span>
                        ${fmt ? `<span class="dl-format"><b>${esc(fmt)}</b></span>` : ""}
                      </div>
                      <div class="dl-title">${formatDownloadTitle(dl.titolo)}</div>
                      <span class="dl-btn">Download ↓</span>
                    </div>
                  `;
                }).join("")}
              </div>
            </section>
          ` : "";
          const codiceHTML = [
            item.demoUrl ? `
              <section class="section-divider">
                <h3 class="section-heading">Anteprima interattiva</h3>
                <div style="border:1px solid var(--line);border-radius:var(--r-xl);padding:26px;text-align:center;color:var(--muted);font-family:'IBM Plex Mono',monospace;font-size:0.82rem;">iframe → ${esc(item.demoUrl)}</div>
              </section>
            ` : "",
            item.codice ? `
              <section class="section-divider">
                <h3 class="section-heading">Codice / Script</h3>
                <pre style="background:#141414;color:#f3f3f3;padding:20px;border-radius:var(--r-lg);overflow-x:auto;font-family:'IBM Plex Mono',monospace;font-size:0.82rem;line-height:1.5;"><code>${esc(item.codice)}</code></pre>
              </section>
            ` : ""
          ].join("");
          const map = {
            videos: videosHTML,
            galleria: galleryHTML,
            tavole: tavoleHTML,
            books: booksHTML,
            downloads: downloadsHTML,
            codice: codiceHTML
          };
          const defOrder = ["videos", "galleria", "tavole", "books", "downloads", "codice"];
          const order = Array.isArray(item.ordineModuli) && item.ordineModuli.length
            ? [...item.ordineModuli, ...defOrder.filter(k => !item.ordineModuli.includes(k))]
            : defOrder;
          return order.map(k => map[k] || "").join("");
        })()}
      </article>
    `;
  }

  /* Aggiornamento ultra-fluido 60fps per gli slider senza ricostruire il DOM */
  function patchPostSliderVars() {
    const { state, $ } = getCore();
    updateConditionalPanels();

    if (state.pvMode !== "band") {
      setPostPreviewMode("band", true);
      return;
    }

    const vp = $("preview-viewport");
    const ctx = ensurePreviewIframe(vp);
    const band = ctx && ctx.doc.getElementById("pv-active-band");
    if (!band) {
      renderPostPreview(true);
      return;
    }

    band.style.setProperty("--band-h", `${$("p-altezza").value}px`);
    band.style.setProperty("--title-scale", String($("p-scala").value));
    band.style.setProperty("--cover-w", `${$("p-dim-cover").value}px`);

    updateViewportScale(
      $("preview-stage"),
      $("preview-shell"),
      vp,
      state.pvDevice,
      $("pv-zoom-badge")
    );
  }

  function renderPostPreview(immediate = false) {
    const { state, $, collectPostFromForm } = getCore();
    updateConditionalPanels();

    const run = () => {
      const stage = $("preview-stage");
      const shell = $("preview-shell");
      const vp = $("preview-viewport");
      if (!stage || !shell || !vp) return;
      const prevScroll = stage.scrollTop;

      const ctx = ensurePreviewIframe(vp);
      if (!ctx) return;

      if (global.KineticEngine) global.KineticEngine.destroy(ctx.root);
      const item = collectPostFromForm();
      ctx.root.innerHTML = buildBandMarkup(item, state.pvMode === "detail");
      bindMediaLoadSync(ctx.root, vp);

      requestAnimationFrame(() => {
        updateViewportScale(stage, shell, vp, state.pvDevice, $("pv-zoom-badge"));
        stage.scrollTop = prevScroll;
        if (global.GiparcCustomAssets) {
          global.GiparcCustomAssets.applyAll(state.siteConfig, ctx.doc);
          global.GiparcCustomAssets.mountCustomAnimations(ctx.root, state.siteConfig, true);
        }
        if (global.KineticEngine) global.KineticEngine.init(ctx.root);
        if (global.GiparcMedia) global.GiparcMedia.bindGalleryControls(ctx.root);
      });
    };

    clearTimeout(previewDebounce);
    if (immediate) run();
    else previewDebounce = setTimeout(run, 45);
  }

  /* ================= HELPER TOPBAR & FOOTER CON VOCI DINAMICHE ================= */
  function buildFakeChrome(cfg, activeRoute) {
    const { esc, DEFAULT_NAV_LABELS, getCategoriesConfig } = getCore();
    const nav = { ...DEFAULT_NAV_LABELS, ...(cfg.navLabels || {}) };
    const cats = getCategoriesConfig();
    const brandSvg = (global.GIPARC_BRAND && global.GIPARC_BRAND.svg) || "";
    const secStates = (cfg.cantiere && cfg.cantiere.sections) || {};

    const navItem = (key, isActive, explicitLabel) => {
      const st = secStates[key] || "active";
      if (st === "hidden") return "";
      const cls = [
        isActive ? "active" : "",
        st === "cantiere" ? "is-section-cantiere" : ""
      ].filter(Boolean).join(" ");
      const lbl = explicitLabel || nav[key] || key;
      return `<a href="#${esc(key)}" class="${cls}">${esc(lbl)}</a>`;
    };

    const cvHidden = secStates.cv === "hidden";
    const pfHidden = secStates.portfolio === "hidden";
    const pfCantiere = secStates.portfolio === "cantiere" ? " is-section-cantiere" : "";
    const pfActive = activeRoute === "portfolio" ? " active" : "";

    const fakeTopbar = `
      <header class="topbar" style="position:relative;">
        <span class="brand" style="opacity:${activeRoute === "home" ? "0" : "1"};">${brandSvg}</span>
        <nav class="nav-links">
          ${navItem("archivio", activeRoute === "home")}
          ${cats.map(c => navItem(c.key, activeRoute === c.key, nav[c.key] || c.label)).join("")}
          ${navItem("wip", activeRoute === "wip")}
        </nav>
        <div class="topbar-right">
          <span class="lang-btn">IT</span>
          ${!pfHidden ? `<span class="btn-top-portfolio${pfActive}${pfCantiere}">${esc(nav.portfolio)}</span>` : ""}
          ${!cvHidden ? `<span class="btn-black${activeRoute === "cv" ? " active" : ""}">${esc(nav.cv)}</span>` : ""}
        </div>
      </header>
    `;

    const defaultFooterLeft = `© 2026 ${cfg.nome}${cfg.citta ? " - " + cfg.citta : ""}`;
    const defaultFooterRight = cfg.email || "GIP-ARC · Archive & Playground";
    const fakeFooter = `
      <footer>
        <span>${esc(cfg.footerLeft || defaultFooterLeft)}</span>
        <span>${esc(cfg.footerRight || defaultFooterRight)}</span>
      </footer>
    `;

    return { fakeTopbar, fakeFooter, brandSvg };
  }

  /* ================= ANTEPRIMA TAB 3: HOME, CV / INFO & CANTIERE ================= */
  function patchSiteSliderVars() {
    const { state, $ } = getCore();
    if ($("val-feat-height") && $("s-feat-height")) {
      $("val-feat-height").textContent = `${$("s-feat-height").value}px`;
    }
    const vp = $("site-preview-viewport");
    const ctx = ensurePreviewIframe(vp);
    const feat = ctx && ctx.doc.querySelector(".featured-section");
    if (!feat) {
      renderSitePreview();
      return;
    }
    feat.style.setProperty("--feat-h", `${$("s-feat-height").value}px`);
    updateViewportScale(
      $("site-preview-stage"),
      $("site-preview-shell"),
      vp,
      state.spvDevice,
      $("spv-zoom-badge")
    );
  }

  function renderCantierePreviewHTML(cfg, brandSvg) {
    const { esc } = getCore();
    const cCfg = (global.GiparcCantiere && global.GiparcCantiere.getConfig)
      ? global.GiparcCantiere.getConfig(cfg)
      : (cfg.cantiere || {});
    const validEmail = cfg.email && !/esempio\.com|example\.com/i.test(cfg.email) ? cfg.email : "";

    const blockedKey = Object.keys(cCfg.sections || {}).find(k => cCfg.sections[k] !== "active") || "portfolio";
    const sectionSampleHTML = global.GiparcCantiere
      ? global.GiparcCantiere.buildSectionHTML(blockedKey, null, cfg)
      : "";

    return `
      <div class="cantiere-global-overlay" style="position:relative;min-height:640px;">
        <div class="cantiere-tape" aria-hidden="true"></div>
        <div class="cantiere-global-inner">
          <div class="cantiere-brand-bar">
            <div class="cantiere-brand-slot notranslate">${brandSvg}</div>
            <span class="cantiere-section-tag notranslate">${esc(cfg.nome || "Giacomo Parravicini")}</span>
          </div>

          <span class="cantiere-pill">
            <span class="cantiere-dot" aria-hidden="true"></span>
            ${cCfg.global ? "Cantiere globale ATTIVO" : "Anteprima (attualmente SPENTO)"}
          </span>

          <h1 class="cantiere-title">${esc(cCfg.title || "Sito in cantiere.")}</h1>
          <p class="cantiere-text">${esc(cCfg.message || "")}</p>

          <div class="cantiere-meter" aria-hidden="true">
            <div class="cantiere-meter-bar"></div>
          </div>

          <div class="cantiere-meta-row">
            <span>Stato: <strong>${cCfg.global ? "Chiuso ai visitatori" : "Sito aperto"}</strong></span>
            ${cCfg.eta ? `<span>Ritorno stimato: <strong>${esc(cCfg.eta)}</strong></span>` : ""}
          </div>

          ${validEmail ? `
            <div class="cantiere-actions">
              <span class="btn-black">Contattami via mail ↗</span>
            </div>
          ` : ""}
        </div>
        <div class="cantiere-tape is-bottom" aria-hidden="true"></div>
      </div>

      ${sectionSampleHTML ? `
        <div style="border-top:2px solid #111;background:#fff;padding:12px 24px;font-family:'IBM Plex Mono',monospace;font-size:0.74rem;text-transform:uppercase;letter-spacing:0.06em;color:#555;">
          Anteprima card singola sezione (/${esc(blockedKey)})
        </div>
        ${sectionSampleHTML}
      ` : ""}
    `;
  }

  function buildCvPreviewHTML(cfg, fakeTopbar, fakeFooter) {
    const { state, $, esc } = getCore();
    if (!cfg.cvAttivo) {
      return `
        ${fakeTopbar}
        <section class="wip-stage">
          <span class="wip-badge">
            <span class="wip-dot"><span class="ka-ping-ring"></span><span class="ka-ping-ring delay"></span></span>
            Work in Progress
          </span>
          <h1 class="wip-title">CV / Info in aggiornamento.</h1>
          <p class="wip-text">Questa sezione è attualmente in fase di impaginazione. Nel frattempo puoi esplorare l'archivio completo di progetti, sperimentazioni e viaggi.</p>
          <div class="wip-actions"><span class="btn-black">← Torna all'Archivio</span></div>
        </section>
        ${fakeFooter}
      `;
    }

    const secs = state.cvData.sezioni || [];
    const pdfData = $("cv-pdf-data") ? $("cv-pdf-data").value : (state.cvData.pdfData || "");
    const pdfPeso = $("cv-pdf-peso") ? $("cv-pdf-peso").value : (state.cvData.pdfPeso || "PDF");
    const cvIntro = $("cv-intro") ? $("cv-intro").value : (state.cvData.intro_it || "");

    return `
      ${fakeTopbar}
      <section class="detail-hero bg-grigio no-cover">
        <div class="detail-hero-top">
          <div class="ticket"><div class="ticket-date">Aggiornato ${esc(pdfData)}</div><div class="ticket-tags"><span class="tag-box">Curriculum</span><span class="tag-box">Info</span></div></div>
          <span class="btn-black">← Archivio</span>
        </div>
        <div class="band-hero-center" style="margin:16px auto 24px;"><h1 class="band-title t-heavy-caps">CV / INFO</h1></div>
        <div></div>
      </section>
      <article class="detail-container">
        <p class="detail-abstract">${esc(cvIntro)}</p>
        <div class="detail-grid">
          <div>
            ${secs.map(s => `
              <div style="margin-bottom:32px;">
                <h3 class="section-heading">${esc(s.titolo_it || s.titolo || "")}</h3>
                <div class="dashboard">
                  ${(s.righe || []).map(r => `<div class="dash-row"><span class="dash-label">${esc(r.sinistra)}</span><span class="dash-val">${esc(r.destra_it || r.destra)}</span></div>`).join("")}
                </div>
              </div>
            `).join("")}
          </div>
          <div class="dl-card bg-giallo">
            <div class="dl-meta"><span>${esc(pdfData)}</span><span>${esc(pdfPeso)}</span><span class="dl-format"><b>PDF</b></span></div>
            <div class="dl-title">Curriculum Vitae - ${esc(cfg.nome)}</div>
            <span class="dl-btn">Download CV.pdf ↓</span>
          </div>
        </div>
      </article>
      ${fakeFooter}
    `;
  }

  function renderSitePreview() {
    const { state, $, esc, collectSiteConfigFromForm, resolveTaxonomy } = getCore();
    if ($("val-feat-height") && $("s-feat-height")) {
      $("val-feat-height").textContent = `${$("s-feat-height").value}px`;
    }
    const cfg = collectSiteConfigFromForm();
    const { fakeTopbar, fakeFooter, brandSvg } = buildFakeChrome(cfg, state.spvMode);

    const stage = $("site-preview-stage");
    const shell = $("site-preview-shell");
    const vp = $("site-preview-viewport");
    if (!stage || !shell || !vp) return;
    const prevScroll = stage.scrollTop;

    const ctx = ensurePreviewIframe(vp);
    if (!ctx) return;

    const publicItems = state.archivio.filter(x => !x.bozza);

    if (state.spvMode === "cantiere") {
      ctx.root.innerHTML = renderCantierePreviewHTML(cfg, brandSvg);
      if (global.GiparcCantiere && global.GiparcCantiere.mountAll) {
        global.GiparcCantiere.mountAll(ctx.root, cfg);
      }
    } else if (state.spvMode === "cv") {
      ctx.root.innerHTML = buildCvPreviewHTML(cfg, fakeTopbar, fakeFooter);
    } else {
      const featItem = publicItems.find(x => x.id === cfg.featuredId);
      const eyebrow = cfg.heroEyebrow || `BY ${cfg.nome.toUpperCase()} - ARCHIVE & PLAYGROUND`;

      const marqueeHTML = publicItems.length
        ? `<div class="marquee-bar"><div class="marquee-track" style="animation:none;">${publicItems.slice(0, 8).map(it => {
            const tax = resolveTaxonomy(it);
            const taxLabel = tax.sottotipo ? `${tax.categoria} · ${tax.sottotipo}` : tax.categoria;
            return `<span class="marquee-pill bg-${it.colore || "grigio"}"><span class="marquee-date">${esc(it.data)}</span><span>${esc(it.titolo)}</span><span>· ${esc(taxLabel)}</span></span>`;
          }).join("")}</div></div>`
        : "";

      let featHTML = "";
      if (featItem) {
        const imgUrl = featItem.copertina || (featItem.galleria && featItem.galleria[0]?.url) || "";
        const lClass = cfg.featuredLayout === "split-left" ? "" : `feat-${cfg.featuredLayout}`;
        const fClass = cfg.featuredTitleStyle ? `t-${cfg.featuredTitleStyle}` : "";
        const rClass = cfg.featuredCoverRatio ? `ratio-${cfg.featuredCoverRatio}` : "";
        const fStyle = `style="--feat-h:${cfg.featuredHeight}px;"`;

        if (cfg.featuredLayout === "fullbleed" && imgUrl) {
          featHTML = `
            <section class="featured-section feat-fullbleed" ${fStyle}>
              <img class="band-bg-photo" src="${imgUrl}" alt="">
              <div class="band-bg-scrim"></div>
              <div class="featured-grid">
                <div class="featured-content">
                  <div class="featured-meta-row"><span class="featured-pill">${esc(cfg.featuredLabel)}</span><span>${esc(featItem.data)}</span></div>
                  <h2 class="featured-title ${fClass}">${esc(featItem.titolo)}</h2>
                  ${cfg.featuredShowAbstract && featItem.abstract ? `<p class="featured-abstract">${esc(featItem.abstract)}</p>` : ""}
                  <span class="btn-black">Esplora progetto →</span>
                </div>
              </div>
            </section>
          `;
        } else {
          featHTML = `
            <section class="featured-section bg-${cfg.featuredColor} ${lClass}" ${fStyle}>
              <div class="featured-grid">
                ${imgUrl ? `<div class="featured-media"><div class="featured-media-frame ${rClass}"><img src="${imgUrl}" alt=""></div></div>` : ""}
                <div class="featured-content" ${!imgUrl ? 'style="grid-column:1/-1;"' : ""}>
                  <div class="featured-meta-row"><span class="featured-pill">${esc(cfg.featuredLabel)}</span><span>${esc(featItem.data)}</span></div>
                  <h2 class="featured-title ${fClass}">${esc(featItem.titolo)}</h2>
                  ${cfg.featuredShowAbstract && featItem.abstract ? `<p class="featured-abstract">${esc(featItem.abstract)}</p>` : ""}
                  <span class="btn-black">Esplora progetto →</span>
                </div>
              </div>
            </section>
          `;
        }
      }

      const gekoOn = global.GiparcGeko ? global.GiparcGeko.getConfig(cfg).enabled : true;
      const gekoBadgeHTML = (gekoOn && global.GiparcGeko)
        ? `<div class="adm-preview-geko-badge" aria-hidden="true">${global.GiparcGeko.buildGekoSVG()}</div>`
        : "";

      ctx.root.innerHTML = `
        ${fakeTopbar}
        <section class="archive-hero">
          <div class="archive-hero-grid">
            <div class="archive-hero-logo-slot" style="position:relative;">${brandSvg}${gekoBadgeHTML}</div>
            <div class="archive-hero-copy">
              <div class="archive-eyebrow">${esc(eyebrow)}</div>
              <p class="intro-text">${esc(cfg.intro_it)}</p>
            </div>
          </div>
        </section>
        ${marqueeHTML}
        ${featHTML}
        ${fakeFooter}
      `;
    }

    bindMediaLoadSync(ctx.root, vp);
    requestAnimationFrame(() => {
      updateViewportScale(stage, shell, vp, state.spvDevice, $("spv-zoom-badge"));
      stage.scrollTop = prevScroll;
    });
  }

  function renderCvPreview() {
    const { state } = getCore();
    if (state.spvMode === "cv") {
      renderSitePreview();
    }
  }

  /* ================= ANTEPRIMA TAB 4: PORTFOLIO BOOK SFOGLIABILE ================= */
  function renderPortfolioPreview() {
    const { state, $, collectSiteConfigFromForm } = getCore();
    if (global.AdminPortfolio && global.AdminPortfolio.syncFromInputs) {
      global.AdminPortfolio.syncFromInputs();
    }
    const cfg = collectSiteConfigFromForm();
    const { fakeTopbar, fakeFooter } = buildFakeChrome(cfg, "portfolio");

    const stage = $("portfolio-preview-stage");
    const shell = $("portfolio-preview-shell");
    const vp = $("portfolio-preview-viewport");
    if (!stage || !shell || !vp) return;
    const prevScroll = stage.scrollTop;

    const ctx = ensurePreviewIframe(vp);
    if (!ctx) return;

    const pf = (global.AdminPortfolio && global.AdminPortfolio.getPreviewConfig)
      ? global.AdminPortfolio.getPreviewConfig()
      : (cfg.portfolio || {});
    const hasContent = global.GiparcPortfolio
      ? global.GiparcPortfolio.hasReadableContent(pf)
      : false;

    const pfSecState = (cfg.cantiere && cfg.cantiere.sections && cfg.cantiere.sections.portfolio) || "active";
    const standbyBanner = pfSecState !== "active"
      ? `<div class="pv-standby-banner">SEZIONE PORTFOLIO IN ${pfSecState === "hidden" ? "NASCOSTA" : "CANTIERE"} - Gestisci la visibilità in Sito -&gt; Cantiere</div>`
      : "";
    const previewCfg = {
      ...cfg,
      portfolio: { ...pf }
    };
    const bookHTML = global.GiparcPortfolio
      ? global.GiparcPortfolio.buildLandingHTML(previewCfg, { isPreview: true })
      : "";

    ctx.root.innerHTML = `
      ${standbyBanner}
      ${fakeTopbar}
      ${bookHTML}
      ${fakeFooter}
    `;

    if (global.GiparcPortfolio) {
      global.GiparcPortfolio.mountLanding(ctx.root, previewCfg).then(() => {
        if (typeof vp.__pvScaleSync === "function") vp.__pvScaleSync();
      });
    }

    bindMediaLoadSync(ctx.root, vp);
    requestAnimationFrame(() => {
      updateViewportScale(stage, shell, vp, state.ppvDevice || "desktop", $("ppv-zoom-badge"));
      stage.scrollTop = prevScroll;
    });
  }

  global.AdminPreview = {
    updateViewportScale,
    updateConditionalPanels,
    setPostPreviewMode,
    patchPostSliderVars,
    renderPostPreview,
    patchSiteSliderVars,
    renderSitePreview,
    renderCvPreview,
    renderPortfolioPreview
  };
})(window);
