/* ==========================================================================
   GIP-ARC — MOTORE ANTEPRIMA LIVE SCALATA (js/admin/admin-preview.js)
   Contesto leggero (Marquee + fasce adiacenti) · Slider 60fps senza scatti ·
   Anteprime dedicate per Editor Post, Sito/Portfolio/Cantiere e CV separato
   ========================================================================== */

(function (global) {
  "use strict";

  let previewDebounce = 0;

  function getCore() {
    return global.AdminCore;
  }

  function updateViewportScale(stageEl, shellEl, viewportEl, device, badgeEl) {
    if (!stageEl || !shellEl || !viewportEl) return;
    const targetW = device === "mobile" ? 390 : 1440;
    const availW = Math.max(260, stageEl.clientWidth - 36);
    const scale = Math.min(1, availW / targetW);

    viewportEl.style.width = `${targetW}px`;
    viewportEl.style.transform = `scale(${scale.toFixed(4)})`;

    const rawH = Math.max(240, viewportEl.scrollHeight);
    shellEl.style.width = `${Math.round(targetW * scale)}px`;
    shellEl.style.height = `${Math.round(rawH * scale)}px`;

    if (badgeEl) {
      badgeEl.textContent = `${targetW}px · ${Math.round(scale * 100)}%`;
    }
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
    const { state, $, normalizeCatKey } = getCore();
    const layout = state.layout || $("p-layout")?.value || "hero";
    const hasCover = Boolean(state.cover && state.cover.url);
    const anim = $("p-anim")?.value || "none";

    $("p-contrasto-wrap")?.classList.toggle("is-hidden", layout !== "fullbleed");
    $("p-cover-controls-wrap")?.classList.toggle("is-hidden", layout !== "hero" || !hasCover);
    $("p-anim-extra-wrap")?.classList.toggle("is-hidden", !anim || anim === "none");

    const catKey = normalizeCatKey($("p-categoria")?.value) || "progetti";

    // Mostra/nasconde i campi metadati dinamici in base alla categoria selezionata
    document.querySelectorAll("[data-meta-cats]").forEach(el => {
      const allowed = String(el.dataset.metaCats || "")
        .split(",")
        .map(s => s.trim())
        .filter(Boolean);
      el.classList.toggle("is-hidden", !allowed.includes(catKey));
    });

    const lblStrumenti = $("lbl-strumenti");
    if (lblStrumenti) {
      lblStrumenti.textContent = catKey === "making" ? "Software" : "Software / Strumenti";
    }

    const showCodingExtra = catKey === "coding" || state.mode === "coding" || state.mode === "lab";
    $("panel-lab-extra")?.classList.toggle("is-hidden", !showCodingExtra);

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
    const addRow = (label, val, isLink = false) => {
      const clean = String(val || "").trim();
      if (!clean) return;
      if (isLink && /^https?:\/\//i.test(clean)) {
        const shortLabel = clean.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
        rows.push(`
          <div class="dash-row">
            <span class="dash-label">${esc(label)}</span>
            <span class="dash-val"><span style="text-decoration:underline;">${esc(shortLabel)} ↗</span></span>
          </div>
        `);
      } else {
        rows.push(`
          <div class="dash-row">
            <span class="dash-label">${esc(label)}</span>
            <span class="dash-val">${esc(clean)}</span>
          </div>
        `);
      }
    };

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
      addRow("Repository / Risorsa", item.repoUrl, true);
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
    const vars = `style="--band-h:${item.altezzaFascia || 440}px;--title-scale:${item.scalaTitolo || 1};--cover-w:${item.dimCopertina || 220}px;"`;
    const ratioClass = `ratio-${item.formatoCopertina || "auto"}`;
    const isFullBleed = item.layout === "fullbleed" && Boolean(item.copertina);
    const contrastClass = item.contrastoFoto === "dark" ? "ink-dark" : "ink-light";
    const noTr = item.nonTradurreTitolo ? " notranslate" : "";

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
          ${buildTitle("h2", "compact-title")}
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
    const vars = `style="--band-h:${item.altezzaFascia}px;--title-scale:${item.scalaTitolo};--cover-w:${item.dimCopertina}px;"`;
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
          <span class="btn-black">← Indice</span>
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
            ${buildDynamicMetaRows(item, tax)}
          </aside>
        </div>

        ${videosHTML}
        ${galleryHTML}
        ${tavoleHTML}
        ${booksHTML}

        ${item.downloads.length ? `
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
        ` : ""}

        ${item.demoUrl ? `
          <section class="section-divider">
            <h3 class="section-heading">Anteprima interattiva</h3>
            <div style="border:1px solid var(--line);border-radius:var(--r-xl);padding:26px;text-align:center;color:var(--muted);font-family:'IBM Plex Mono',monospace;font-size:0.82rem;">iframe → ${esc(item.demoUrl)}</div>
          </section>
        ` : ""}

        ${item.codice ? `
          <section class="section-divider">
            <h3 class="section-heading">Codice / Script</h3>
            <pre style="background:#141414;color:#f3f3f3;padding:20px;border-radius:var(--r-lg);overflow-x:auto;font-family:'IBM Plex Mono',monospace;font-size:0.82rem;line-height:1.5;"><code>${esc(item.codice)}</code></pre>
          </section>
        ` : ""}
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

    const band = document.getElementById("pv-active-band");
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
      $("preview-viewport"),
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

      if (global.KineticEngine) global.KineticEngine.destroy(vp);
      const item = collectPostFromForm();
      vp.innerHTML = buildBandMarkup(item, state.pvMode === "detail");

      requestAnimationFrame(() => {
        updateViewportScale(stage, shell, vp, state.pvDevice, $("pv-zoom-badge"));
        stage.scrollTop = prevScroll;
        if (global.KineticEngine) global.KineticEngine.init(vp);
        if (global.GiparcMedia) global.GiparcMedia.bindGalleryControls(vp);
      });
    };

    clearTimeout(previewDebounce);
    if (immediate) run();
    else previewDebounce = setTimeout(run, 45);
  }

  /* ================= HELPER TOPBAR & FOOTER PER ANTEPRIME SITO / CV ================= */
  function buildFakeChrome(cfg, activeRoute) {
    const { esc, DEFAULT_NAV_LABELS } = getCore();
    const nav = { ...DEFAULT_NAV_LABELS, ...(cfg.navLabels || {}) };
    const brandSvg = (global.GIPARC_BRAND && global.GIPARC_BRAND.svg) || "";
    const secStates = (cfg.cantiere && cfg.cantiere.sections) || {};

    const navItem = (key, isActive) => {
      const st = secStates[key] || "active";
      if (st === "hidden") return "";
      const cls = [
        isActive ? "active" : "",
        st === "cantiere" ? "is-section-cantiere" : ""
      ].filter(Boolean).join(" ");
      return `<a class="${cls}">${esc(nav[key])}</a>`;
    };

    const cvHidden = secStates.cv === "hidden";

    const fakeTopbar = `
      <header class="topbar" style="position:relative;">
        <span class="brand" style="opacity:${activeRoute === "home" ? "0" : "1"};">${brandSvg}</span>
        <nav class="nav-links">
          ${navItem("archivio", activeRoute === "home")}
          ${navItem("progetti", false)}
          ${navItem("viaggi", false)}
          ${navItem("making", false)}
          ${navItem("coding", false)}
          ${navItem("wip", false)}
          ${navItem("portfolio", activeRoute === "portfolio")}
        </nav>
        <div class="topbar-right">
          <span class="lang-btn">IT</span>
          ${!cvHidden ? `<span class="btn-black">${esc(nav.cv)}</span>` : ""}
        </div>
      </header>
    `;

    const defaultFooterLeft = `© 2026 ${cfg.nome}${cfg.citta ? " — " + cfg.citta : ""}`;
    const defaultFooterRight = cfg.email || "GIP-ARC — Archive & Playground";
    const fakeFooter = `
      <footer>
        <span>${esc(cfg.footerLeft || defaultFooterLeft)}</span>
        <span>${esc(cfg.footerRight || defaultFooterRight)}</span>
      </footer>
    `;

    return { fakeTopbar, fakeFooter, brandSvg };
  }

  /* ================= ANTEPRIMA TAB 3: HOME, PORTFOLIO & CANTIERE ================= */
  function patchSiteSliderVars() {
    const { state, $ } = getCore();
    $("val-feat-height").textContent = `${$("s-feat-height").value}px`;
    const feat = document.querySelector("#site-preview-viewport .featured-section");
    if (!feat) {
      renderSitePreview();
      return;
    }
    feat.style.setProperty("--feat-h", `${$("s-feat-height").value}px`);
    updateViewportScale(
      $("site-preview-stage"),
      $("site-preview-shell"),
      $("site-preview-viewport"),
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
      <div class="cantiere-global-overlay" style="position:relative;min-height:680px;">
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

  function renderSitePreview() {
    const { state, $, esc, collectSiteConfigFromForm, resolveTaxonomy } = getCore();
    $("val-feat-height").textContent = `${$("s-feat-height").value}px`;
    const cfg = collectSiteConfigFromForm();
    const { fakeTopbar, fakeFooter, brandSvg } = buildFakeChrome(cfg, state.spvMode);

    const stage = $("site-preview-stage");
    const shell = $("site-preview-shell");
    const vp = $("site-preview-viewport");
    if (!stage || !shell || !vp) return;
    const prevScroll = stage.scrollTop;

    const publicItems = state.archivio.filter(x => !x.bozza);

    if (state.spvMode === "cantiere") {
      vp.innerHTML = renderCantierePreviewHTML(cfg, brandSvg);
    } else if (state.spvMode === "portfolio") {
      if (!cfg.portfolioAttivo) {
        vp.innerHTML = `
          ${fakeTopbar}
          <section class="wip-stage">
            <span class="wip-badge">
              <span class="wip-dot"><span class="ka-ping-ring"></span><span class="ka-ping-ring delay"></span></span>
              Work in Progress
            </span>
            <h1 class="wip-title">Portfolio in allestimento.</h1>
            <p class="wip-text">La selezione curata dei progetti principali è in fase di impaginazione. Nel frattempo puoi esplorare l'archivio completo.</p>
            <div class="wip-actions"><span class="btn-black">← Torna all'Archivio</span></div>
          </section>
          ${fakeFooter}
        `;
      } else {
        const ids = Array.isArray(cfg.portfolioIds) ? cfg.portfolioIds : [];
        const selected = ids.length
          ? ids.map(id => publicItems.find(x => x.id === id)).filter(Boolean)
          : publicItems.filter(x => x.inPortfolio === true);

        vp.innerHTML = `
          ${fakeTopbar}
          <section class="detail-hero bg-bianco no-cover">
            <div class="detail-hero-top">
              <div class="ticket">
                <div class="ticket-date">${selected.length} selezionati</div>
                <div class="ticket-tags"><span class="tag-box">Portfolio</span></div>
              </div>
              <span class="btn-black">← Archivio</span>
            </div>
            <div class="band-hero-center" style="margin:16px auto 24px;"><h1 class="band-title t-heavy-caps">PORTFOLIO</h1></div>
            <div></div>
          </section>
          <main>
            ${selected.length
              ? selected.map(it => buildSingleBandHTML(it)).join("")
              : `<div class="empty-state">Nessun progetto selezionato per il Portfolio.</div>`}
          </main>
          ${fakeFooter}
        `;
      }
    } else {
      const featItem = publicItems.find(x => x.id === cfg.featuredId);
      const eyebrow = cfg.heroEyebrow || `BY ${cfg.nome.toUpperCase()} — ARCHIVE & PLAYGROUND`;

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

      vp.innerHTML = `
        ${fakeTopbar}
        <section class="archive-hero">
          <div class="archive-hero-grid">
            <div class="archive-hero-logo-slot" style="width:100%;max-width:560px;position:relative;">${brandSvg}${gekoBadgeHTML}</div>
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

    requestAnimationFrame(() => {
      updateViewportScale(stage, shell, vp, state.spvDevice, $("spv-zoom-badge"));
      stage.scrollTop = prevScroll;
    });
  }

  /* ================= ANTEPRIMA TAB 4: CV SEPARATO ================= */
  function renderCvPreview() {
    const { state, $, esc, collectSiteConfigFromForm } = getCore();
    const cfg = collectSiteConfigFromForm();
    const { fakeTopbar, fakeFooter } = buildFakeChrome(cfg, "cv");

    const stage = $("cv-preview-stage");
    const shell = $("cv-preview-shell");
    const vp = $("cv-preview-viewport");
    if (!stage || !shell || !vp) return;
    const prevScroll = stage.scrollTop;

    if (!cfg.cvAttivo) {
      vp.innerHTML = `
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
    } else {
      const secs = state.cvData.sezioni || [];
      vp.innerHTML = `
        ${fakeTopbar}
        <section class="detail-hero bg-grigio no-cover">
          <div class="detail-hero-top">
            <div class="ticket"><div class="ticket-date">Aggiornato ${esc($("cv-pdf-data").value)}</div><div class="ticket-tags"><span class="tag-box">Curriculum</span><span class="tag-box">Info</span></div></div>
            <span class="btn-black">← Indice</span>
          </div>
          <div class="band-hero-center" style="margin:16px auto 24px;"><h1 class="band-title t-heavy-caps">CV / INFO</h1></div>
          <div></div>
        </section>
        <article class="detail-container">
          <p class="detail-abstract">${esc($("cv-intro").value)}</p>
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
              <div class="dl-meta"><span>${esc($("cv-pdf-data").value)}</span><span>${esc($("cv-pdf-peso").value)}</span><span class="dl-format"><b>PDF</b></span></div>
              <div class="dl-title">Curriculum Vitae — ${esc(cfg.nome)}</div>
              <span class="dl-btn">Download CV.pdf ↓</span>
            </div>
          </div>
        </article>
        ${fakeFooter}
      `;
    }

    requestAnimationFrame(() => {
      updateViewportScale(stage, shell, vp, state.cpvDevice, $("cpv-zoom-badge"));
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
    renderCvPreview
  };
})(window);
