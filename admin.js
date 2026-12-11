/* ==========================================================================
   GIPARC — STUDIO ADMIN ENGINE (admin.js)
   Workstation 50/50 scalata 1440px, Rich Text Editor, Qualità Foto + EXIF,
   Gestione Bozze, Sito & CV Live Preview, Sync GitHub API (archivio.js + viaggi.js)
   ========================================================================== */

(function () {
  "use strict";

  /* ================= 1. CATALOGHI CONDIVISI ================= */
  const KANAL_COLORS = [
    { id: "giallo",         label: "Giallo",         hex: "#e6e72a" },
    { id: "ottanio",        label: "Ottanio",        hex: "#167d9a" },
    { id: "rosso",          label: "Rosso",          hex: "#c7413d" },
    { id: "blu",            label: "Blu",            hex: "#0077b6" },
    { id: "celeste",        label: "Celeste",        hex: "#81d4e6" },
    { id: "lilla",          label: "Lilla",          hex: "#b9b4dc" },
    { id: "arancione",      label: "Arancione",      hex: "#e34612" },
    { id: "arancio-chiaro", label: "Arancio chiaro", hex: "#ff8e3c" },
    { id: "ocra",           label: "Ocra",           hex: "#d2a42b" },
    { id: "rosa",           label: "Rosa",           hex: "#ff86c3" },
    { id: "verde-lime",     label: "Verde lime",     hex: "#c8f59b" },
    { id: "grigio",         label: "Grigio",         hex: "#ececec" },
    { id: "nero",           label: "Nero",           hex: "#111111" },
    { id: "bianco",         label: "Bianco",         hex: "#ffffff" }
  ];

  const FONT_STYLES = [
    { id: "italic-light",    label: "DM Sans — Corsivo leggero" },
    { id: "bold-italic",     label: "Inter — Heavy Corsivo" },
    { id: "heavy-caps",      label: "Inter — Heavy Maiuscolo" },
    { id: "thin-upright",    label: "Bricolage — Sottile dritto" },
    { id: "condensed-caps",  label: "Barlow — Condensato Poster" },
    { id: "wide-display",    label: "Syne — Wide Display" },
    { id: "serif-upright",   label: "Instrument — Serif Editoriale" },
    { id: "serif-italic",    label: "Instrument — Serif Corsivo" },
    { id: "grotesk-bold",    label: "Space Grotesk — Bold" },
    { id: "mono-tech",       label: "IBM Plex Mono — Tecnico" },
    { id: "swiss-grotesk",   label: "Archivo — Swiss Grotesk" },
    { id: "brutal-display",  label: "Unbounded — Brutal Display" },
    { id: "editorial-serif", label: "Fraunces — Serif Morbido" },
    { id: "modern-serif",    label: "Playfair — Serif Classico" },
    { id: "tall-poster",     label: "Anton — Manifesto Alto" },
    { id: "architect-mono",  label: "Space Mono — Corsivo Tech" }
  ];

  const QUALITY_PRESETS = {
    web:      { maxDim: 1600, q: 0.80 },
    standard: { maxDim: 2000, q: 0.86 },
    high:     { maxDim: 2600, q: 0.92 },
    max:      { maxDim: 3400, q: 0.96 }
  };

  const GIPARC_SVG_INLINE = `
    <svg class="giparc-logo" viewBox="0 -2 380 104" fill="currentColor" aria-hidden="true">
      <path d="M 73 30 C 71 11, 57 0, 38 0 C 14 0, 0 15, 0 40 L 0 60 C 0 85, 14 100, 38 100 C 60 100, 74 87, 74 63 L 74 46 L 38 46 L 38 63 L 55 63 L 55 66 C 55 77, 48 83, 38 83 C 25 83, 19 74, 19 60 L 19 40 C 19 26, 25 17, 38 17 C 48 17, 54 22, 55 30 Z"/>
      <path d="M 77.5 0 H 96.5 V 100 H 77.5 Z"/>
      <path fill-rule="evenodd" d="M 100 0 H 136 C 155 0, 165 11, 165 30 C 165 49, 155 60, 136 60 H 127 C 121 60, 119 63, 119 69 V 100 H 100 Z M 119 17 H 134 C 142 17, 146 22, 146 30 C 146 38, 142 43, 134 43 H 119 Z"/>
      <path fill-rule="evenodd" d="M 178 0 H 204 L 232 100 H 212 L 207 82 H 175 L 170 100 H 150 Z M 180 65 L 187.5 38 C 189.5 29, 192.5 29, 194.5 38 L 202 65 Z"/>
      <path fill-rule="evenodd" d="M 232 0 H 268 C 287 0, 297 10, 297 29 C 297 44, 290 54, 278 57 L 304 100 H 282 L 260 61 C 258 58, 256 57, 253 58 C 251 59, 251 62, 251 67 V 100 H 232 Z M 251 17 H 266 C 274 17, 278 21, 278 29 C 278 37, 274 42, 266 42 H 251 Z"/>
      <path d="M 378 32 C 376 12, 362 0, 342 0 C 318 0, 304 15, 304 40 V 60 C 304 85, 318 100, 342 100 C 362 100, 376 88, 378 68 H 359 C 358 77, 352 83, 342 83 C 329 83, 323 74, 323 60 V 40 C 323 26, 329 17, 342 17 C 352 17, 358 23, 359 32 Z"/>
    </svg>
  `;

  /* ================= 2. STATO APPLICAZIONE ================= */
  function readGlobal(name, fallback) {
    try {
      const val = Function(`return typeof ${name} !== "undefined" ? ${name} : window.${name};`)();
      return val !== undefined ? JSON.parse(JSON.stringify(val)) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  const state = {
    siteConfig: readGlobal("SITE_CONFIG", {}),
    cvData: readGlobal("CV_DATA", { intro_it: "", sezioni: [] }),
    archivio: readGlobal("ARCHIVIO", []),
    viaggiPins: readGlobal("VIAGGI_PINS", []),

    mode: "progetto",
    color: "grigio",
    gallery: [],     // { url, caption, isCover, lat, lng, needsUpload, base64, filename }
    downloads: [],   // { titolo, url, peso, data, needsUpload, base64, filename }
    dragIndex: -1,

    pvMode: "band",
    pvDevice: "desktop",
    spvMode: "home",
    spvDevice: "desktop",

    siteFeatColor: "celeste"
  };

  /* ================= 3. HELPER DOM & UTILITÀ ================= */
  const $ = (id) => document.getElementById(id);

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatDownloadTitle(str) {
    return esc(str).replace(/([_\-/\.])/g, "$1<wbr>");
  }

  function cleanFileTitle(filename) {
    return String(filename || "File")
      .replace(/\.[^.]+$/, "")
      .replace(/[_\-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function safeFileName(name) {
    return String(name || "file")
      .toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9.\-_]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
  }

  function slugify(str) {
    const base = String(str || "post")
      .toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 36) || "post";
    const rnd = Math.random().toString(36).slice(2, 6);
    return `${base}-${rnd}`;
  }

  function formatBytes(bytes) {
    if (!bytes) return "File";
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function todayMMYYYY() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    return { mmYYYY: `${m}.${d.getFullYear()}`, year: String(d.getFullYear()) };
  }

  let toastTimer = 0;
  function showToast(msg, type = "") {
    const el = $("admin-toast");
    el.textContent = msg;
    el.className = `admin-toast is-open ${type ? "is-" + type : ""}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-open"), 4000);
  }

  /* ================= 4. CONFIGURAZIONE & API GITHUB ================= */
  const GH_STORAGE_KEY = "giparc_gh_cfg";

  function cleanRepoPart(val) {
    return String(val || "")
      .trim()
      .replace(/^https?:\/\/github\.com\//i, "")
      .replace(/^\/+|\/+$/g, "");
  }

  function loadGhConfig() {
    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(GH_STORAGE_KEY) || "{}");
    } catch (_) {}

    const rawToken =
      saved.token ||
      localStorage.getItem("gh_token") ||
      localStorage.getItem("github_token") ||
      "";

    let owner = cleanRepoPart(saved.owner || localStorage.getItem("gh_owner") || "parravicinigiacomo-code");
    let repo = cleanRepoPart(saved.repo || localStorage.getItem("gh_repo") || "parravicinigiacomo-code.github.io");

    // Se nel vecchio localStorage era salvato "utente/repo" nel campo repo, separa automaticamente
    if (repo.includes("/")) {
      const parts = repo.split("/").filter(Boolean);
      if (parts.length >= 2) {
        owner = parts[0];
        repo = parts[1];
      }
    }

    return {
      token: String(rawToken).trim().replace(/^["']|["']$/g, ""),
      owner: owner || "parravicinigiacomo-code",
      repo: repo || "parravicinigiacomo-code.github.io",
      branch: String(saved.branch || localStorage.getItem("gh_branch") || "main").trim() || "main"
    };
  }

  function saveGhConfig(cfg) {
    let owner = cleanRepoPart(cfg.owner) || "parravicinigiacomo-code";
    let repo = cleanRepoPart(cfg.repo) || "parravicinigiacomo-code.github.io";
    if (repo.includes("/")) {
      const parts = repo.split("/").filter(Boolean);
      if (parts.length >= 2) {
        owner = parts[0];
        repo = parts[1];
      }
    }
    const clean = {
      token: String(cfg.token || "").trim().replace(/^["']|["']$/g, ""),
      owner,
      repo,
      branch: String(cfg.branch || "main").trim() || "main"
    };
    localStorage.setItem(GH_STORAGE_KEY, JSON.stringify(clean));
    updateGhIndicator();
    return clean;
  }

  function updateGhIndicator() {
    const cfg = loadGhConfig();
    const ok = Boolean(cfg.token && cfg.owner && cfg.repo);
    $("gh-dot").classList.toggle("is-connected", ok);
    $("gh-status-text").textContent = ok ? `${cfg.owner.split("-")[0]} · OK` : "Configura GitHub";
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  function encodeRepoPath(filePath) {
    return String(filePath || "")
      .replace(/^\/+/, "")
      .split("/")
      .map(encodeURIComponent)
      .join("/");
  }

  async function ghRequest(path, options = {}) {
    const cfg = loadGhConfig();
    if (!cfg.token) throw new Error("Token GitHub non configurato. Clicca su 'GitHub' in alto a destra.");
    const suffix = path ? `/${String(path).replace(/^\/+/, "")}` : "";
    const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}${suffix}`;

    const headers = {
      Authorization: `Bearer ${cfg.token}`,
      Accept: "application/vnd.github+json",
      ...(options.headers || {})
    };
    if (options.body) headers["Content-Type"] = "application/json";

    let res;
    try {
      res = await fetch(url, { ...options, headers });
    } catch (netErr) {
      throw new Error(`Errore rete/CORS verso GitHub (${cfg.owner}/${cfg.repo}): ${netErr.message}`);
    }

    if (!res.ok) {
      let detail = "";
      try {
        const j = await res.json();
        detail = j.message || "";
      } catch (_) {}
      throw new Error(`GitHub ${res.status}${detail ? ": " + detail : ""}`);
    }
    return res.json();
  }

  async function ghGetSha(filePath) {
    const cfg = loadGhConfig();
    try {
      const data = await ghRequest(`contents/${encodeRepoPath(filePath)}?ref=${encodeURIComponent(cfg.branch)}`);
      return data.sha || null;
    } catch (_) {
      return null;
    }
  }

  async function ghPutFile(filePath, contentBase64, message) {
    const cfg = loadGhConfig();
    const sha = await ghGetSha(filePath);
    const body = {
      message,
      content: contentBase64,
      branch: cfg.branch
    };
    if (sha) body.sha = sha;
    return ghRequest(`contents/${encodeRepoPath(filePath)}`, {
      method: "PUT",
      body: JSON.stringify(body)
    });
  }

  function serializeArchivioJS() {
    // Uso di var per garantire compatibilità sia con accesso diretto che con window.*
    return (
      `// Database generato da GIPARC Studio Admin\n` +
      `var SITE_CONFIG = ${JSON.stringify(state.siteConfig, null, 2)};\n\n` +
      `var CV_DATA = ${JSON.stringify(state.cvData, null, 2)};\n\n` +
      `var ARCHIVIO = ${JSON.stringify(state.archivio, null, 2)};\n`
    );
  }

  function serializeViaggiJS() {
    return (
      `// Pin Mappamondo 3D generati da GIPARC Studio Admin\n` +
      `var VIAGGI_PINS = ${JSON.stringify(state.viaggiPins, null, 2)};\n`
    );
  }

  /* ================= 5. POPOLAMENTO CONTROLLI INIZIALI ================= */
  function buildSelectsAndSwatches() {
    // Font selects (Post + In Evidenza)
    const fontOptions = FONT_STYLES.map(f => `<option value="${f.id}">${f.label}</option>`).join("");
    $("p-font").innerHTML = fontOptions;
    $("s-feat-font").innerHTML = `<option value="">Default (Inter Heavy)</option>${fontOptions}`;

    // Animazioni da KineticCatalog (condiviso con animations.js)
    const groups = window.KineticCatalog ? KineticCatalog.GROUPS : [{ group: "Base", items: [{ id: "none", label: "Nessuna" }] }];
    $("p-anim").innerHTML = groups.map(g => `
      <optgroup label="${esc(g.group)}">
        ${g.items.map(it => `<option value="${it.id}">${esc(it.label)}</option>`).join("")}
      </optgroup>
    `).join("");

    const modes = window.KineticCatalog ? KineticCatalog.MODES : [{ id: "auto", label: "Automatico" }];
    $("p-anim-mode").innerHTML = modes.map(m => `<option value="${m.id}">${esc(m.label)}</option>`).join("");

    // Palette swatch Post
    $("p-color-grid").innerHTML = KANAL_COLORS.map(c => `
      <button type="button" class="swatch-btn" data-color="${c.id}" title="${c.label}" style="background:${c.hex};"></button>
    `).join("");
    $("p-color-grid").querySelectorAll(".swatch-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        state.color = btn.dataset.color;
        syncColorSwatches("p-color-grid", "p-color-label", state.color);
        renderPostPreview();
      });
    });

    // Palette swatch In Evidenza (tutti i 14 colori Kanal)
    $("s-feat-color-grid").innerHTML = KANAL_COLORS.map(c => `
      <button type="button" class="swatch-btn" data-color="${c.id}" title="${c.label}" style="background:${c.hex};"></button>
    `).join("");
    $("s-feat-color-grid").querySelectorAll(".swatch-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        state.siteFeatColor = btn.dataset.color;
        syncColorSwatches("s-feat-color-grid", "s-feat-color-label", state.siteFeatColor);
        renderSitePreview();
      });
    });

    // Evidenziatori RTE
    const hlColors = KANAL_COLORS.filter(c => c.id !== "bianco");
    $("rte-hl-palette").innerHTML = hlColors.map(c => `
      <button type="button" class="rte-hl-dot" data-hl="${c.id}" title="Evidenzia ${c.label}" style="background:${c.hex};"></button>
    `).join("");
    $("rte-hl-palette").querySelectorAll(".rte-hl-dot").forEach(btn => {
      btn.addEventListener("mousedown", (e) => {
        e.preventDefault();
        toggleHighlight(btn.dataset.hl);
      });
    });
  }

  function syncColorSwatches(gridId, labelId, activeId) {
    $(labelId).textContent = activeId;
    $(gridId).querySelectorAll(".swatch-btn").forEach(btn => {
      btn.classList.toggle("is-active", btn.dataset.color === activeId);
    });
  }

  /* ================= 6. MOTORE ANTEPRIMA SCALATA 1440px / 390px ================= */
  function updateViewportScale(stageEl, shellEl, viewportEl, device, badgeEl) {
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

  function collectPostFromForm() {
    const coverItem = state.gallery.find(g => g.isCover) || state.gallery[0] || null;
    const rawHtml = $("p-editor").innerHTML.trim();
    const isEmptyHtml = !rawHtml || rawHtml === "<br>" || rawHtml === "<p><br></p>";

    return {
      id: $("p-id").value.trim() || "preview-temp",
      bozza: $("p-bozza").checked,
      titolo: $("p-titolo").value.trim() || "Titolo progetto",
      sottotitolo: $("p-sottotitolo").value.trim(),
      data: $("p-data").value.trim() || todayMMYYYY().mmYYYY,
      anno: $("p-anno").value.trim() || todayMMYYYY().year,
      stato: $("p-stato").value.trim() || "Completato",
      tipo: $("p-tipo").value,
      tema: $("p-tema").value.trim(),
      luogo: $("p-luogo").value.trim(),
      strumenti: $("p-strumenti").value.trim(),

      layout: $("p-layout").value,
      contrastoFoto: $("p-contrasto").value,
      colore: state.color,
      stileTitolo: $("p-font").value,
      animazione: $("p-anim").value,
      ritmoAnimazione: $("p-anim-mode").value,
      animaInDettaglio: $("p-anim-detail").checked,

      altezzaFascia: Number($("p-altezza").value) || 440,
      scalaTitolo: Number($("p-scala").value) || 1,
      dimCopertina: Number($("p-dim-cover").value) || 220,
      formatoCopertina: $("p-ratio").value || "auto",
      stileGalleria: $("p-gallery-fit").value || "cover",

      copertina: coverItem ? coverItem.url : "",
      didascaliaCopertina: $("p-cover-caption").value.trim(),
      abstract: $("p-abstract").value.trim(),
      testoHtml: isEmptyHtml ? "" : rawHtml,

      galleria: state.gallery.map(g => ({ url: g.url, caption: g.caption || "" })),
      downloads: state.downloads.map(d => ({ titolo: d.titolo, url: d.url, peso: d.peso, data: d.data })),
      demoUrl: state.mode === "lab" ? $("p-demo-url").value.trim() : "",
      codice: state.mode === "lab" ? $("p-codice").value : ""
    };
  }

  function updateConditionalPanels() {
    const layout = $("p-layout").value;
    const hasCover = state.gallery.length > 0;
    const anim = $("p-anim").value;

    $("p-contrasto-wrap").classList.toggle("is-hidden", layout !== "fullbleed");
    $("p-cover-controls-wrap").classList.toggle("is-hidden", layout !== "hero" || !hasCover);
    $("p-anim-extra-wrap").classList.toggle("is-hidden", !anim || anim === "none");

    $("panel-lab-extra").classList.toggle("is-hidden", state.mode !== "lab");
    $("globe-options-box").classList.toggle("is-hidden", state.mode !== "viaggio");

    $("val-altezza").textContent = `${$("p-altezza").value}px`;
    $("val-scala").textContent = `${Number($("p-scala").value).toFixed(2)}×`;
    $("val-dim-cover").textContent = `${$("p-dim-cover").value}px`;
  }

  function buildBandMarkup(item, isDetail) {
    const bgClass = `bg-${item.colore || "grigio"}`;
    const effectiveAnim = isDetail
      ? (!item.animaInDettaglio || item.animazione === "marquee-title" ? "none" : item.animazione)
      : (item.animazione || "none");
    const isCss = window.KineticCatalog ? KineticCatalog.isCssAnim(effectiveAnim) : true;
    const cssClass = effectiveAnim !== "none" && isCss ? `anim-${effectiveAnim}` : "";
    const dataAttrs = effectiveAnim !== "none"
      ? `data-anim="${esc(effectiveAnim)}" data-anim-mode="${esc(item.ritmoAnimazione || "auto")}"`
      : "";
    const vars = `style="--band-h:${item.altezzaFascia}px;--title-scale:${item.scalaTitolo};--cover-w:${item.dimCopertina}px;"`;
    const ratioClass = `ratio-${item.formatoCopertina || "auto"}`;
    const isFullBleed = item.layout === "fullbleed" && Boolean(item.copertina);
    const contrastClass = item.contrastoFoto === "dark" ? "ink-dark" : "ink-light";

    const ticket = `
      <div class="ticket">
        <div class="ticket-date notranslate">${esc(item.data)}</div>
        <div class="ticket-tags">
          <span class="tag-box">${esc(item.tipo)}</span>
          ${item.tema ? `<span class="tag-box">${esc(item.tema)}</span>` : ""}
        </div>
      </div>
    `;

    const buildTitle = (tag, base) => {
      const fc = `t-${item.stileTitolo || "italic-light"}`;
      if (effectiveAnim === "marquee-title") {
        const chunk = `<span>${esc(item.titolo)}</span><span>·</span>`;
        return `<${tag} class="${base} ${fc}"><span class="title-marquee-track">${chunk}${chunk}${chunk}${chunk}</span></${tag}>`;
      }
      return `<${tag} class="${base} ${fc}">${esc(item.titolo)}</${tag}>`;
    };

    const kineticBg = effectiveAnim === "kinetic-bg"
      ? `<div class="kinetic-bg-wrap" aria-hidden="true"><div class="kinetic-bg-track">${`<span>${esc(item.titolo)}</span>`.repeat(10)}</div></div>`
      : "";

    if (!isDetail) {
      if (isFullBleed) {
        return `
          <section class="band band-hero band-fullbleed ${contrastClass} ${cssClass}" ${dataAttrs} ${vars}>
            <img class="band-bg-photo" src="${item.copertina}" alt="">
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
          <section class="band band-compact ${bgClass} ${cssClass}" ${dataAttrs} ${vars}>
            ${kineticBg}
            ${ticket}
            ${buildTitle("h2", "compact-title")}
          </section>
        `;
      }
      return `
        <section class="band band-hero ${bgClass} ${cssClass}" ${dataAttrs} ${vars}>
          ${kineticBg}
          ${ticket}
          <div class="band-hero-center">
            ${item.copertina ? `<img class="hero-thumb ${ratioClass}" src="${item.copertina}" alt="">` : ""}
            ${buildTitle("h2", "band-title")}
            ${item.sottotitolo ? `<p class="band-subtitle">${esc(item.sottotitolo)}</p>` : ""}
          </div>
          <div></div>
        </section>
      `;
    }

    // Scheda completa Post
    const showCover = Boolean(item.copertina) && item.layout !== "compact";
    const galleryFitClass = item.stileGalleria === "contain" ? "fit-contain" : "";
    return `
      <section class="detail-hero ${isFullBleed ? `band-fullbleed ${contrastClass}` : bgClass} ${!showCover ? "no-cover" : ""} ${cssClass}" ${dataAttrs} ${vars}>
        ${isFullBleed ? `<img class="band-bg-photo" src="${item.copertina}" alt=""><div class="band-bg-scrim"></div>` : ""}
        ${kineticBg}
        <div class="detail-hero-top">
          ${ticket}
          <span class="btn-black">← Indice</span>
        </div>
        <div class="band-hero-center">
          ${showCover && !isFullBleed ? `<img class="hero-thumb ${ratioClass}" src="${item.copertina}" alt="">` : ""}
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
          <aside class="dashboard">
            <div class="dash-row"><span class="dash-label">Stato</span><span class="dash-val"><span class="tag-box">${esc(item.stato)}</span></span></div>
            <div class="dash-row"><span class="dash-label">Data</span><span class="dash-val is-mono">${esc(item.data)}</span></div>
            <div class="dash-row"><span class="dash-label">Tipo</span><span class="dash-val"><span class="tag-box">${esc(item.tipo)}</span>${item.tema ? `<span class="tag-box">${esc(item.tema)}</span>` : ""}</span></div>
            ${item.luogo ? `<div class="dash-row"><span class="dash-label">Luogo</span><span class="dash-val">${esc(item.luogo)}</span></div>` : ""}
            ${item.strumenti ? `<div class="dash-row"><span class="dash-label">Strumenti</span><span class="dash-val">${esc(item.strumenti)}</span></div>` : ""}
          </aside>
        </div>

        ${item.galleria.length ? `
          <section class="section-divider">
            <h3 class="section-heading">Galleria (${item.galleria.length})</h3>
            <div class="gallery-grid ${galleryFitClass}">
              ${item.galleria.map(img => `
                <figure class="gallery-item">
                  <div class="gallery-img-wrap"><img src="${img.url}" alt=""></div>
                  ${img.caption ? `<figcaption class="gallery-cap">${esc(img.caption)}</figcaption>` : ""}
                </figure>
              `).join("")}
            </div>
          </section>
        ` : ""}

        ${item.downloads.length ? `
          <section class="section-divider">
            <h3 class="section-heading">Materiali &amp; Download</h3>
            <div class="download-grid">
              ${item.downloads.map(dl => `
                <div class="dl-card ${bgClass}">
                  <div class="dl-meta"><span>${esc(dl.data || item.data)}</span><span>${esc(dl.peso || "File")}</span></div>
                  <div class="dl-title">${formatDownloadTitle(dl.titolo)}</div>
                  <span class="dl-btn">Download ↓</span>
                </div>
              `).join("")}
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

  let previewDebounce = 0;
  function renderPostPreview(immediate = false) {
    updateConditionalPanels();
    const run = () => {
      const stage = $("preview-stage");
      const shell = $("preview-shell");
      const vp = $("preview-viewport");
      const prevScroll = stage.scrollTop;

      if (window.KineticEngine) KineticEngine.destroy(vp);
      const item = collectPostFromForm();
      vp.innerHTML = buildBandMarkup(item, state.pvMode === "detail");

      requestAnimationFrame(() => {
        updateViewportScale(stage, shell, vp, state.pvDevice, $("pv-zoom-badge"));
        stage.scrollTop = prevScroll;
        if (window.KineticEngine) KineticEngine.init(vp);
      });
    };

    clearTimeout(previewDebounce);
    if (immediate) run();
    else previewDebounce = setTimeout(run, 40);
  }

  /* ================= 7. RICH TEXT EDITOR POTENZIATO ================= */
  function unwrapElement(el) {
    const parent = el.parentNode;
    if (!parent) return;
    while (el.firstChild) parent.insertBefore(el.firstChild, el);
    parent.removeChild(el);
    parent.normalize();
  }

  function findHlAncestor(node, root) {
    let cur = node && node.nodeType === 3 ? node.parentElement : node;
    while (cur && cur !== root) {
      if (cur.classList && cur.classList.contains("hl")) return cur;
      cur = cur.parentElement;
    }
    return null;
  }

  function clearHighlightFromSelection() {
    const editor = $("p-editor");
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || !editor.contains(sel.anchorNode)) return false;

    const range = sel.getRangeAt(0);
    const ancStart = findHlAncestor(range.startContainer, editor);
    const ancEnd = findHlAncestor(range.endContainer, editor);

    if (range.collapsed) {
      if (ancStart) {
        unwrapElement(ancStart);
        renderPostPreview();
        return true;
      }
      return false;
    }

    if (ancStart && ancStart === ancEnd) {
      unwrapElement(ancStart);
      renderPostPreview();
      return true;
    }

    const frag = range.extractContents();
    frag.querySelectorAll("span.hl").forEach(unwrapElement);
    range.insertNode(frag);
    if (ancStart && !ancStart.textContent) ancStart.remove();
    if (ancEnd && !ancEnd.textContent) ancEnd.remove();
    editor.normalize();
    sel.removeAllRanges();
    renderPostPreview();
    return true;
  }

  function toggleHighlight(colorId) {
    const editor = $("p-editor");
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || !editor.contains(sel.anchorNode)) {
      showToast("Seleziona prima una parola nel testo", "error");
      return;
    }

    const range = sel.getRangeAt(0);
    const existing = findHlAncestor(range.commonAncestorContainer, editor);

    if (existing) {
      const sameColor = existing.classList.contains(`hl-${colorId}`);
      if (sameColor) {
        unwrapElement(existing);
      } else {
        existing.className = `hl hl-${colorId}`;
      }
      renderPostPreview();
      return;
    }

    if (range.collapsed) {
      showToast("Seleziona del testo da evidenziare");
      return;
    }

    const frag = range.extractContents();
    frag.querySelectorAll("span.hl").forEach(unwrapElement);

    const span = document.createElement("span");
    span.className = `hl hl-${colorId}`;
    span.appendChild(frag);
    range.insertNode(span);

    sel.removeAllRanges();
    const newRange = document.createRange();
    newRange.selectNodeContents(span);
    sel.addRange(newRange);
    renderPostPreview();
  }

  function initRichTextEditor() {
    const editor = $("p-editor");

    $("rte-toolbar").querySelectorAll("[data-cmd]").forEach(btn => {
      btn.addEventListener("mousedown", (e) => {
        e.preventDefault();
        editor.focus();
        document.execCommand(btn.dataset.cmd, false, null);
        renderPostPreview();
      });
    });

    $("rte-toolbar").querySelectorAll("[data-block]").forEach(btn => {
      btn.addEventListener("mousedown", (e) => {
        e.preventDefault();
        editor.focus();
        document.execCommand("formatBlock", false, `<${btn.dataset.block}>`);
        renderPostPreview();
      });
    });

    $("rte-link-btn").addEventListener("mousedown", (e) => {
      e.preventDefault();
      const url = prompt("Incolla l'URL del link (es. https://...):");
      if (url && url.trim()) {
        editor.focus();
        document.execCommand("createLink", false, url.trim());
        renderPostPreview();
      }
    });

    $("rte-callout-btn").addEventListener("mousedown", (e) => {
      e.preventDefault();
      editor.focus();
      const sel = window.getSelection();
      const txt = sel && sel.toString().trim() ? esc(sel.toString().trim()) : "Nota tecnica o approfondimento...";
      document.execCommand("insertHTML", false, `<div class="callout">${txt}</div><p><br></p>`);
      renderPostPreview();
    });

    $("rte-hr-btn").addEventListener("mousedown", (e) => {
      e.preventDefault();
      editor.focus();
      document.execCommand("insertHTML", false, `<hr><p><br></p>`);
      renderPostPreview();
    });

    $("rte-img-btn").addEventListener("mousedown", (e) => {
      e.preventDefault();
      const url = prompt("Incolla l'URL dell'immagine da inserire nel testo:");
      if (url && url.trim()) {
        editor.focus();
        document.execCommand("insertHTML", false, `<p><img src="${esc(url.trim())}" alt=""></p><p><br></p>`);
        renderPostPreview();
      }
    });

    $("rte-clear-hl").addEventListener("mousedown", (e) => {
      e.preventDefault();
      if (!clearHighlightFromSelection()) {
        showToast("Metti il cursore o seleziona un testo evidenziato");
      }
    });

    $("rte-clear-all").addEventListener("mousedown", (e) => {
      e.preventDefault();
      editor.focus();
      clearHighlightFromSelection();
      document.execCommand("removeFormat", false, null);
      renderPostPreview();
    });

    editor.addEventListener("paste", (e) => {
      e.preventDefault();
      const plain = (e.clipboardData || window.clipboardData).getData("text/plain");
      if (!plain) return;
      const lines = plain.replace(/\r\n/g, "\n").split(/\n{2,}/);
      if (lines.length === 1) {
        document.execCommand("insertText", false, plain);
      } else {
        const html = lines
          .map(p => `<p>${esc(p.trim()).replace(/\n/g, "<br>")}</p>`)
          .join("");
        document.execCommand("insertHTML", false, html);
      }
      renderPostPreview();
    });

    editor.addEventListener("input", () => renderPostPreview());

    const toggleFocus = (on) => {
      $("rte-wrap").classList.toggle("is-fullscreen", on);
      $("rte-exit-focus").classList.toggle("is-hidden", !on);
      if (on) editor.focus();
    };
    $("btn-rte-focus").addEventListener("click", () => toggleFocus(true));
    $("rte-exit-focus").addEventListener("click", () => toggleFocus(false));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && $("rte-wrap").classList.contains("is-fullscreen")) {
        toggleFocus(false);
      }
    });
  }

  /* ================= 8. FOTO, QUALITÀ, EXIF GPS & DRAG-DROP ================= */
  async function compressImageFile(file) {
    const presetKey = $("p-img-quality").value || "standard";
    const { maxDim, q } = QUALITY_PRESETS[presetKey] || QUALITY_PRESETS.standard;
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
    const baseName = safeFileName(file.name.replace(/\.[^.]+$/, "")) || "foto";
    const uniq = Math.random().toString(36).slice(2, 6);

    return {
      previewUrl: outDataUrl,
      base64,
      filename: `${baseName}-${uniq}.${ext}`
    };
  }

  async function handleImageFiles(fileList) {
    const files = Array.from(fileList || []).filter(f => f.type.startsWith("image/"));
    if (!files.length) return;
    showToast(`Ottimizzazione di ${files.length} foto in corso...`);

    for (const file of files) {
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
        caption: "",
        isCover: state.gallery.length === 0,
        lat: gps ? gps.lat : null,
        lng: gps ? gps.lng : null,
        needsUpload: true,
        base64: processed.base64,
        filename: processed.filename
      });

      if (gps && !$("p-lat").value.trim()) {
        $("p-lat").value = gps.lat.toFixed(5);
        $("p-lng").value = gps.lng.toFixed(5);
      }
    }

    renderGalleryUI();
    renderPostPreview(true);
    showToast(`${files.length} foto pronte per la pubblicazione`, "ok");
  }

  function renderGalleryUI() {
    $("gallery-count-pill").textContent = String(state.gallery.length);
    const list = $("gallery-list");
    if (!state.gallery.length) {
      list.innerHTML = `<div style="grid-column:1/-1;font-size:0.78rem;color:var(--muted);text-align:center;padding:8px 0;">Nessuna immagine caricata.</div>`;
      return;
    }

    list.innerHTML = state.gallery.map((g, idx) => `
      <div class="adm-photo-card ${g.isCover ? "is-cover" : ""}" draggable="true" data-gidx="${idx}">
        <div class="adm-photo-thumb">
          <img src="${g.url}" alt="">
          ${g.isCover ? `<span class="photo-badge-cover">Copertina</span>` : ""}
          ${Number.isFinite(g.lat) ? `<span class="photo-badge-gps">GPS</span>` : ""}
        </div>
        <div class="adm-photo-body">
          <input type="text" class="adm-input" style="padding:5px 8px;font-size:0.76rem;" data-cap-idx="${idx}" value="${esc(g.caption)}" placeholder="Didascalia foto...">
          <div class="adm-photo-actions">
            <button type="button" class="adm-btn is-sm" data-set-cover="${idx}">${g.isCover ? "★ Cover" : "Usa Cover"}</button>
            <button type="button" class="adm-btn is-sm is-danger" data-del-img="${idx}">✕</button>
          </div>
        </div>
      </div>
    `).join("");

    list.querySelectorAll("[data-cap-idx]").forEach(inp => {
      inp.addEventListener("input", (e) => {
        state.gallery[Number(inp.dataset.capIdx)].caption = e.target.value;
        renderPostPreview();
      });
    });

    list.querySelectorAll("[data-set-cover]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.setCover);
        state.gallery.forEach((g, idx) => { g.isCover = idx === i; });
        renderGalleryUI();
        renderPostPreview(true);
      });
    });

    list.querySelectorAll("[data-del-img]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.delImg);
        const wasCover = state.gallery[i].isCover;
        state.gallery.splice(i, 1);
        if (wasCover && state.gallery.length) state.gallery[0].isCover = true;
        renderGalleryUI();
        renderPostPreview(true);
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
        renderPostPreview(true);
      });
    });
  }

  /* ================= 9. DOWNLOAD & MATERIALI ================= */
  function renderDownloadsUI() {
    const list = $("dl-list");
    if (!state.downloads.length) {
      list.innerHTML = `<div style="font-size:0.78rem;color:var(--muted);">Nessun file allegato.</div>`;
      return;
    }

    list.innerHTML = state.downloads.map((d, idx) => `
      <div class="dl-item-row">
        <div style="display:flex;flex-direction:column;gap:6px;min-width:0;">
          <input type="text" class="adm-input" style="padding:6px 8px;font-size:0.8rem;" data-dl-title="${idx}" value="${esc(d.titolo)}" placeholder="Titolo file (pulito, senza underscore)">
          <div style="display:grid;grid-template-columns:1fr 90px;gap:6px;">
            <input type="text" class="adm-input" style="padding:5px 8px;font-size:0.74rem;" data-dl-url="${idx}" value="${esc(d.url)}" ${d.needsUpload ? "readonly" : ""} placeholder="URL download">
            <input type="text" class="adm-input" style="padding:5px 8px;font-size:0.74rem;" data-dl-peso="${idx}" value="${esc(d.peso)}" placeholder="Peso">
          </div>
        </div>
        <button type="button" class="adm-btn is-sm is-danger" data-dl-del="${idx}">✕</button>
      </div>
    `).join("");

    list.querySelectorAll("[data-dl-title]").forEach(inp => {
      inp.addEventListener("input", () => {
        state.downloads[Number(inp.dataset.dlTitle)].titolo = inp.value;
        renderPostPreview();
      });
    });
    list.querySelectorAll("[data-dl-url]").forEach(inp => {
      inp.addEventListener("input", () => {
        state.downloads[Number(inp.dataset.dlUrl)].url = inp.value;
      });
    });
    list.querySelectorAll("[data-dl-peso]").forEach(inp => {
      inp.addEventListener("input", () => {
        state.downloads[Number(inp.dataset.dlPeso)].peso = inp.value;
        renderPostPreview();
      });
    });
    list.querySelectorAll("[data-dl-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.downloads.splice(Number(btn.dataset.dlDel), 1);
        renderDownloadsUI();
        renderPostPreview(true);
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
      const safeName = safeFileName(file.name);
      state.downloads.push({
        titolo: cleanFileTitle(file.name),
        url: `(verrà caricato su GitHub: ${safeName})`,
        peso: formatBytes(file.size),
        data: $("p-data").value.trim() || todayMMYYYY().mmYYYY,
        needsUpload: true,
        base64,
        filename: safeName
      });
    }
    renderDownloadsUI();
    renderPostPreview(true);
  }

  /* ================= 10. GESTIONE MODALITÀ, FORM & PUBBLICAZIONE ================= */
  function setMode(mode, applyDefaultType = false) {
    state.mode = mode;
    $("mode-grid").querySelectorAll(".mode-btn").forEach(b => {
      b.classList.toggle("is-active", b.dataset.mode === mode);
    });
    if (applyDefaultType) {
      if (mode === "viaggio") $("p-tipo").value = "Viaggio";
      else if (mode === "progetto") $("p-tipo").value = "Progetto Uni";
      else if (mode === "lab") $("p-tipo").value = "Codice / App";
      else if (mode === "wip") $("p-tipo").value = "Idea / WIP";
    }
    updateConditionalPanels();
    renderPostPreview(true);
  }

  function resetPostForm(skipConfirm = false) {
    if (!skipConfirm && !confirm("Vuoi davvero svuotare tutti i campi dell'editor?")) return;
    const { mmYYYY, year } = todayMMYYYY();

    $("p-id").value = "";
    $("p-bozza").checked = false;
    $("editing-indicator").textContent = "Nuovo post";
    $("p-titolo").value = "";
    $("p-sottotitolo").value = "";
    $("p-data").value = mmYYYY;
    $("p-anno").value = year;
    $("p-stato").value = "Completato";
    $("p-tema").value = "";
    $("p-luogo").value = "";
    $("p-strumenti").value = "";
    $("p-layout").value = "hero";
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
    $("p-editor").innerHTML = "";
    $("p-demo-url").value = "";
    $("p-codice").value = "";
    $("p-globe-enabled").checked = true;
    $("p-lat").value = "";
    $("p-lng").value = "";

    state.color = "grigio";
    state.gallery = [];
    state.downloads = [];

    syncColorSwatches("p-color-grid", "p-color-label", state.color);
    renderGalleryUI();
    renderDownloadsUI();
    setMode("progetto", true);
  }

  function loadPostIntoEditor(item) {
    $("p-id").value = item.id || "";
    $("p-bozza").checked = Boolean(item.bozza);
    $("editing-indicator").textContent = `Modifica: ${item.id}`;
    $("p-titolo").value = item.titolo || "";
    $("p-sottotitolo").value = item.sottotitolo || "";
    $("p-data").value = item.data || todayMMYYYY().mmYYYY;
    $("p-anno").value = item.anno || todayMMYYYY().year;
    $("p-stato").value = item.stato || "Completato";
    $("p-tipo").value = item.tipo || "Progetto Uni";
    $("p-tema").value = item.tema || "";
    $("p-luogo").value = item.luogo || "";
    $("p-strumenti").value = item.strumenti || "";

    $("p-layout").value = item.layout || "hero";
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
    $("p-editor").innerHTML = item.testoHtml || (item.testo || []).map(p => `<p>${esc(p)}</p>`).join("");
    $("p-demo-url").value = item.demoUrl || "";
    $("p-codice").value = item.codice || "";

    state.color = item.colore || "grigio";
    syncColorSwatches("p-color-grid", "p-color-label", state.color);

    const coverUrl = item.copertina || "";
    const existingGal = Array.isArray(item.galleria) ? item.galleria : [];
    state.gallery = existingGal.map((g, idx) => ({
      url: g.url,
      caption: g.caption || "",
      isCover: coverUrl ? g.url === coverUrl : idx === 0,
      lat: null,
      lng: null,
      needsUpload: false
    }));
    if (coverUrl && !state.gallery.some(g => g.url === coverUrl)) {
      state.gallery.unshift({ url: coverUrl, caption: "", isCover: true, lat: null, lng: null, needsUpload: false });
    }

    state.downloads = (item.downloads || []).map(d => ({
      titolo: d.titolo || "File",
      url: d.url || "#",
      peso: d.peso || "File",
      data: d.data || item.data || "",
      needsUpload: false
    }));

    const existingPin = state.viaggiPins.find(p => (p.linkArchivio || "").includes(item.id));
    $("p-lat").value = existingPin ? String(existingPin.lat) : "";
    $("p-lng").value = existingPin ? String(existingPin.lng) : "";
    $("p-globe-enabled").checked = Boolean(existingPin || item.tipo === "Viaggio");

    const detectedMode =
      item.tipo === "Viaggio" ? "viaggio" :
      (["Codice / App", "Making"].includes(item.tipo) || item.demoUrl || item.codice) ? "lab" :
      item.tipo === "Idea / WIP" ? "wip" : "progetto";

    renderGalleryUI();
    renderDownloadsUI();
    setMode(detectedMode, false);
    switchTab("editor");
  }

  async function publishPost() {
    const title = $("p-titolo").value.trim();
    if (!title) {
      showToast("Inserisci almeno il titolo del post", "error");
      $("p-titolo").focus();
      return;
    }

    const btn = $("btn-publish-post");
    btn.disabled = true;
    btn.textContent = "Pubblicazione...";

    try {
      const postId = $("p-id").value.trim() || slugify(title);
      $("p-id").value = postId;

      for (let i = 0; i < state.gallery.length; i++) {
        const g = state.gallery[i];
        if (!g.needsUpload || !g.base64) continue;
        const path = `img/posts/${postId}/${g.filename}`;
        showToast(`Upload foto ${i + 1}/${state.gallery.length}...`);
        await ghPutFile(path, g.base64, `Foto ${g.filename} per ${title}`);
        g.url = path;
        g.needsUpload = false;
        delete g.base64;
      }

      for (let i = 0; i < state.downloads.length; i++) {
        const d = state.downloads[i];
        if (!d.needsUpload || !d.base64) continue;
        const path = `files/posts/${postId}/${d.filename}`;
        showToast(`Upload file ${d.filename}...`);
        await ghPutFile(path, d.base64, `File ${d.filename} per ${title}`);
        d.url = path;
        d.needsUpload = false;
        delete d.base64;
      }

      const postObj = collectPostFromForm();
      postObj.id = postId;
      postObj.titolo = title;

      const idx = state.archivio.findIndex(x => x.id === postId);
      if (idx >= 0) state.archivio[idx] = postObj;
      else state.archivio.unshift(postObj);

      showToast("Salvataggio archivio.js...");
      await ghPutFile(
        "archivio.js",
        utf8ToBase64(serializeArchivioJS()),
        `Pubblica/aggiorna ${title}${postObj.bozza ? " (bozza)" : ""}`
      );

      if (state.mode === "viaggio" && $("p-globe-enabled").checked && !postObj.bozza) {
        const fallbackLat = parseFloat($("p-lat").value.replace(",", "."));
        const fallbackLng = parseFloat($("p-lng").value.replace(",", "."));
        const linkArchivio = `#item/${postId}`;

        state.viaggiPins = state.viaggiPins.filter(p => p.linkArchivio !== linkArchivio);

        const newPins = [];
        state.gallery.forEach((g) => {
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
            img: postObj.copertina || "",
            linkArchivio
          });
        }

        if (newPins.length) {
          state.viaggiPins.unshift(...newPins);
          showToast("Aggiornamento pin in viaggi.js...");
          await ghPutFile(
            "viaggi.js",
            utf8ToBase64(serializeViaggiJS()),
            `Aggiorna pin globo per ${title}`
          );
        }
      }

      $("editing-indicator").textContent = `Salvato: ${postId}`;
      renderPostsList();
      renderPinsList();
      populateFeaturedSelect();
      renderGalleryUI();
      renderDownloadsUI();
      showToast(postObj.bozza ? "Bozza salvata su GitHub!" : "Post pubblicato su GitHub!", "ok");
    } catch (err) {
      console.error(err);
      showToast(err.message || "Errore durante la pubblicazione", "error");
    } finally {
      btn.disabled = false;
      btn.textContent = "Pubblica su GitHub";
    }
  }

  /* ================= 11. TAB 2: I MIEI POST ================= */
  function renderPostsList() {
    $("count-posts").textContent = String(state.archivio.length);
    const q = ($("posts-search").value || "").trim().toLowerCase();
    const status = $("posts-filter-status").value;

    const list = state.archivio.filter(item => {
      if (status === "published" && item.bozza) return false;
      if (status === "draft" && !item.bozza) return false;
      if (q) {
        const hay = `${item.titolo} ${item.tipo} ${item.tema} ${item.data} ${item.luogo}`.toLowerCase();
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
      const colObj = KANAL_COLORS.find(c => c.id === item.colore) || KANAL_COLORS[11];
      const realIdx = state.archivio.indexOf(item);
      return `
        <div class="post-row">
          <span class="post-row-dot" style="background:${colObj.hex};" title="${colObj.label}"></span>
          ${item.copertina ? `<img class="post-row-thumb" src="${item.copertina}" alt="">` : `<div class="post-row-thumb"></div>`}
          <div style="min-width:0;">
            <div class="post-row-title">
              <span>${esc(item.titolo)}</span>
              ${item.bozza ? `<span class="draft-tag">Bozza</span>` : ""}
            </div>
            <div class="post-row-meta">
              ${esc(item.data)} · ${esc(item.tipo)}${item.tema ? " · " + esc(item.tema) : ""}${item.animazione && item.animazione !== "none" ? " · anim: " + esc(item.animazione) : ""}
            </div>
          </div>
          <div class="post-row-actions">
            <button type="button" class="adm-btn is-sm" data-move-up="${realIdx}" title="Sposta su">↑</button>
            <button type="button" class="adm-btn is-sm" data-move-dn="${realIdx}" title="Sposta giù">↓</button>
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
      btn.addEventListener("click", async () => {
        const isUp = btn.hasAttribute("data-move-up");
        const i = Number(isUp ? btn.dataset.moveUp : btn.dataset.moveDn);
        const target = isUp ? i - 1 : i + 1;
        if (target < 0 || target >= state.archivio.length) return;
        const [moved] = state.archivio.splice(i, 1);
        state.archivio.splice(target, 0, moved);
        renderPostsList();
        try {
          await ghPutFile("archivio.js", utf8ToBase64(serializeArchivioJS()), "Riordina elementi archivio");
          showToast("Ordine salvato su GitHub", "ok");
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    });

    container.querySelectorAll("[data-del-post]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.delPost;
        const it = state.archivio.find(x => x.id === id);
        if (!it || !confirm(`Eliminare definitivamente "${it.titolo}" da archivio.js?`)) return;
        state.archivio = state.archivio.filter(x => x.id !== id);
        const hadPins = state.viaggiPins.some(p => p.linkArchivio === `#item/${id}`);
        if (hadPins) state.viaggiPins = state.viaggiPins.filter(p => p.linkArchivio !== `#item/${id}`);

        try {
          await ghPutFile("archivio.js", utf8ToBase64(serializeArchivioJS()), `Elimina post ${it.titolo}`);
          if (hadPins) {
            await ghPutFile("viaggi.js", utf8ToBase64(serializeViaggiJS()), `Rimuovi pin per ${it.titolo}`);
          }
          renderPostsList();
          renderPinsList();
          populateFeaturedSelect();
          showToast("Post eliminato", "ok");
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    });
  }

  /* ================= 12. TAB 3: SITO & CV (CON ANTEPRIMA 50/50 SCALATA) ================= */
  function populateFeaturedSelect() {
    const sel = $("s-feat-id");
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

    $("s-nome").value = cfg.nome || "Giacomo Parravicini";
    $("s-citta").value = cfg.citta || "";
    $("s-email").value = /esempio\.com|example\.com/i.test(cfg.email || "") ? "" : (cfg.email || "");
    $("s-intro").value = cfg.intro_it || cfg.intro || "";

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

    $("s-cv-attivo").checked = cfg.cvAttivo === true;
    $("cv-intro").value = cv.intro_it || cv.intro || "";
    $("cv-pdf-url").value = cv.pdfUrl || "";
    $("cv-pdf-data").value = cv.pdfData || "12.2026";
    $("cv-pdf-peso").value = cv.pdfPeso || "PDF";

    if (!Array.isArray(state.cvData.sezioni)) state.cvData.sezioni = [];
    renderCvSectionsUI();
    renderSitePreview();
  }

  function renderCvSectionsUI() {
    const wrap = $("cv-sections-list");
    const secs = state.cvData.sezioni || [];
    wrap.innerHTML = secs.map((sec, sIdx) => `
      <div style="border:1px solid #e0e0dc;border-radius:12px;padding:10px;background:#fafaf8;display:flex;flex-direction:column;gap:8px;">
        <div style="display:flex;gap:8px;align-items:center;">
          <input type="text" class="adm-input" data-cv-sec-title="${sIdx}" value="${esc(sec.titolo_it || sec.titolo || "")}" placeholder="Titolo sezione (es. Formazione)">
          <button type="button" class="adm-btn is-sm is-danger" data-cv-sec-del="${sIdx}">✕</button>
        </div>
        ${(sec.righe || []).map((r, rIdx) => `
          <div style="display:grid;grid-template-columns:110px 1fr auto;gap:6px;">
            <input type="text" class="adm-input" style="padding:6px 8px;font-size:0.78rem;" data-cv-r-l="${sIdx}:${rIdx}" value="${esc(r.sinistra || "")}" placeholder="2023—2026">
            <input type="text" class="adm-input" style="padding:6px 8px;font-size:0.78rem;" data-cv-r-r="${sIdx}:${rIdx}" value="${esc(r.destra_it || r.destra || "")}" placeholder="Descrizione...">
            <button type="button" class="adm-btn is-sm is-danger" data-cv-r-del="${sIdx}:${rIdx}">✕</button>
          </div>
        `).join("")}
        <button type="button" class="adm-btn is-sm" data-cv-r-add="${sIdx}" style="align-self:flex-start;">+ Riga</button>
      </div>
    `).join("");

    wrap.querySelectorAll("[data-cv-sec-title]").forEach(inp => {
      inp.addEventListener("input", () => {
        state.cvData.sezioni[Number(inp.dataset.cvSecTitle)].titolo_it = inp.value;
        renderSitePreview();
      });
    });
    wrap.querySelectorAll("[data-cv-sec-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.cvData.sezioni.splice(Number(btn.dataset.cvSecDel), 1);
        renderCvSectionsUI();
        renderSitePreview();
      });
    });
    wrap.querySelectorAll("[data-cv-r-l]").forEach(inp => {
      inp.addEventListener("input", () => {
        const [s, r] = inp.dataset.cvRL.split(":").map(Number);
        state.cvData.sezioni[s].righe[r].sinistra = inp.value;
        renderSitePreview();
      });
    });
    wrap.querySelectorAll("[data-cv-r-r]").forEach(inp => {
      inp.addEventListener("input", () => {
        const [s, r] = inp.dataset.cvRR.split(":").map(Number);
        state.cvData.sezioni[s].righe[r].destra_it = inp.value;
        renderSitePreview();
      });
    });
    wrap.querySelectorAll("[data-cv-r-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        const [s, r] = btn.dataset.cvRDel.split(":").map(Number);
        state.cvData.sezioni[s].righe.splice(r, 1);
        renderCvSectionsUI();
        renderSitePreview();
      });
    });
    wrap.querySelectorAll("[data-cv-r-add]").forEach(btn => {
      btn.addEventListener("click", () => {
        const s = Number(btn.dataset.cvRAdd);
        state.cvData.sezioni[s].righe = state.cvData.sezioni[s].righe || [];
        state.cvData.sezioni[s].righe.push({ sinistra: "", destra_it: "" });
        renderCvSectionsUI();
      });
    });
  }

  function collectSiteConfigFromForm() {
    return {
      ...state.siteConfig,
      nome: $("s-nome").value.trim() || "Giacomo Parravicini",
      citta: $("s-citta").value.trim(),
      email: $("s-email").value.trim(),
      intro_it: $("s-intro").value.trim(),
      featuredId: $("s-feat-id").value,
      featuredLabel: $("s-feat-label").value.trim() || "In evidenza",
      featuredLayout: $("s-feat-layout").value || "split-left",
      featuredTitleStyle: $("s-feat-font").value || "",
      featuredColor: state.siteFeatColor,
      featuredCoverRatio: $("s-feat-ratio").value || "",
      featuredHeight: Number($("s-feat-height").value) || 390,
      featuredShowAbstract: $("s-feat-abstract").checked,
      cvAttivo: $("s-cv-attivo").checked
    };
  }

  function renderSitePreview() {
    $("val-feat-height").textContent = `${$("s-feat-height").value}px`;
    const cfg = collectSiteConfigFromForm();
    const stage = $("site-preview-stage");
    const shell = $("site-preview-shell");
    const vp = $("site-preview-viewport");
    const prevScroll = stage.scrollTop;

    const fakeTopbar = `
      <header class="topbar" style="position:relative;">
        <span class="brand" style="opacity:${state.spvMode === "home" ? "0" : "1"};">${GIPARC_SVG_INLINE}</span>
        <nav class="nav-links">
          <a class="${state.spvMode === "home" ? "active" : ""}">Archivio</a>
          <a>Progetti</a><a>Viaggi</a><a>Lab &amp; Codice</a><a>Quaderno / WIP</a>
        </nav>
        <div class="topbar-right">
          <span class="lang-btn">IT</span>
          <span class="btn-black">CV / Info</span>
        </div>
      </header>
    `;

    if (state.spvMode === "cv") {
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
                <div class="dl-meta"><span>${esc($("cv-pdf-data").value)}</span><span>${esc($("cv-pdf-peso").value)}</span></div>
                <div class="dl-title">Curriculum Vitae — ${esc(cfg.nome)}</div>
                <span class="dl-btn">Download CV.pdf ↓</span>
              </div>
            </div>
          </article>
        `;
      }
    } else {
      const publicItems = state.archivio.filter(x => !x.bozza);
      const featItem = publicItems.find(x => x.id === cfg.featuredId);
      const marqueeHTML = publicItems.length
        ? `<div class="marquee-bar"><div class="marquee-track" style="animation:none;">${publicItems.slice(0, 8).map(it => `<span class="marquee-pill bg-${it.colore || "grigio"}"><span class="marquee-date">${esc(it.data)}</span><span>${esc(it.titolo)}</span><span>· ${esc(it.tipo)}</span></span>`).join("")}</div></div>`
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

      vp.innerHTML = `
        ${fakeTopbar}
        <section class="archive-hero">
          <div class="archive-hero-grid">
            <div style="width:100%;max-width:540px;">${GIPARC_SVG_INLINE}</div>
            <div class="archive-hero-copy">
              <div class="archive-eyebrow">BY ${esc(cfg.nome.toUpperCase())} — ARCHIVE &amp; PLAYGROUND</div>
              <p class="intro-text">${esc(cfg.intro_it)}</p>
            </div>
          </div>
        </section>
        ${marqueeHTML}
        ${featHTML}
      `;
    }

    requestAnimationFrame(() => {
      updateViewportScale(stage, shell, vp, state.spvDevice, $("spv-zoom-badge"));
      stage.scrollTop = prevScroll;
    });
  }

  async function saveSiteAndCv() {
    const btn = $("btn-save-site");
    btn.disabled = true;
    btn.textContent = "Salvataggio...";
    try {
      state.siteConfig = collectSiteConfigFromForm();
      state.cvData.intro_it = $("cv-intro").value.trim();
      state.cvData.pdfUrl = $("cv-pdf-url").value.trim();
      state.cvData.pdfData = $("cv-pdf-data").value.trim();
      state.cvData.pdfPeso = $("cv-pdf-peso").value.trim();

      await ghPutFile(
        "archivio.js",
        utf8ToBase64(serializeArchivioJS()),
        "Aggiorna impostazioni Sito, In Evidenza e CV"
      );
      showToast("Impostazioni Sito & CV salvate su GitHub!", "ok");
    } catch (err) {
      showToast(err.message || "Errore salvataggio", "error");
    } finally {
      btn.disabled = false;
      btn.textContent = "Salva Sito & CV su GitHub";
    }
  }

  /* ================= 13. TAB 4: PIN MAPPAMONDO ================= */
  function renderPinsList() {
    $("count-pins").textContent = String(state.viaggiPins.length);
    const wrap = $("pins-list");
    if (!state.viaggiPins.length) {
      wrap.innerHTML = `<div class="adm-card" style="grid-column:1/-1;text-align:center;color:var(--muted);">Nessun pin salvato in viaggi.js.</div>`;
      return;
    }

    wrap.innerHTML = state.viaggiPins.map((p, idx) => `
      <div class="pin-card">
        ${p.img ? `<img src="${p.img}" alt="">` : ""}
        <div class="pin-card-body">
          <div style="display:flex;justify-content:space-between;align-items:center;font-family:'IBM Plex Mono',monospace;font-size:0.7rem;color:var(--muted);">
            <span>${esc(p.data || "")}</span>
            <span>${Number(p.lat).toFixed(2)}°, ${Number(p.lng).toFixed(2)}°</span>
          </div>
          <strong style="font-size:0.95rem;">${esc(p.viaggio || p.citta)}</strong>
          <div style="font-size:0.78rem;color:#444;">${esc(p.caption || p.citta || "")}</div>
          <button type="button" class="adm-btn is-sm is-danger" style="margin-top:6px;" data-del-pin="${idx}">Rimuovi pin</button>
        </div>
      </div>
    `).join("");

    wrap.querySelectorAll("[data-del-pin]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const i = Number(btn.dataset.delPin);
        if (!confirm("Rimuovere questo pin dal Mappamondo 3D?")) return;
        state.viaggiPins.splice(i, 1);
        try {
          await ghPutFile("viaggi.js", utf8ToBase64(serializeViaggiJS()), "Rimuovi pin dal mappamondo");
          renderPinsList();
          showToast("Pin rimosso da viaggi.js", "ok");
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    });
  }

  /* ================= 14. NAVIGAZIONE TAB & EVENTI ================= */
  function switchTab(tabId) {
    document.querySelectorAll(".admin-tab").forEach(b => b.classList.toggle("is-active", b.dataset.tab === tabId));
    document.querySelectorAll(".admin-view").forEach(v => v.classList.toggle("is-active", v.id === `view-${tabId}`));
    if (tabId === "editor") renderPostPreview(true);
    if (tabId === "posts") renderPostsList();
    if (tabId === "site") {
      populateFeaturedSelect();
      renderSitePreview();
    }
    if (tabId === "pins") renderPinsList();
  }

  function bindAllEvents() {
    document.querySelectorAll(".admin-tab").forEach(btn => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    $("mode-grid").querySelectorAll(".mode-btn").forEach(btn => {
      btn.addEventListener("click", () => setMode(btn.dataset.mode, true));
    });

    const postLiveIds = [
      "p-titolo", "p-sottotitolo", "p-data", "p-anno", "p-stato", "p-tipo", "p-tema",
      "p-luogo", "p-strumenti", "p-layout", "p-contrasto", "p-font", "p-anim",
      "p-anim-mode", "p-anim-detail", "p-altezza", "p-scala", "p-dim-cover", "p-ratio",
      "p-gallery-fit", "p-cover-caption", "p-abstract", "p-demo-url", "p-codice"
    ];
    postLiveIds.forEach(id => {
      const el = $(id);
      if (!el) return;
      el.addEventListener("input", () => renderPostPreview());
      el.addEventListener("change", () => renderPostPreview(true));
    });

    $("pv-mode-switch").querySelectorAll("[data-pv-mode]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.pvMode = btn.dataset.pvMode;
        $("pv-mode-switch").querySelectorAll(".seg-btn").forEach(b => b.classList.toggle("is-active", b === btn));
        renderPostPreview(true);
      });
    });
    $("pv-device-switch").querySelectorAll("[data-pv-device]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.pvDevice = btn.dataset.pvDevice;
        $("pv-device-switch").querySelectorAll(".seg-btn").forEach(b => b.classList.toggle("is-active", b === btn));
        renderPostPreview(true);
      });
    });
    $("btn-replay-anim").addEventListener("click", () => renderPostPreview(true));

    $("spv-mode-switch").querySelectorAll("[data-spv-mode]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.spvMode = btn.dataset.spvMode;
        $("spv-mode-switch").querySelectorAll(".seg-btn").forEach(b => b.classList.toggle("is-active", b === btn));
        renderSitePreview();
      });
    });
    $("spv-device-switch").querySelectorAll("[data-spv-device]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.spvDevice = btn.dataset.spvDevice;
        $("spv-device-switch").querySelectorAll(".seg-btn").forEach(b => b.classList.toggle("is-active", b === btn));
        renderSitePreview();
      });
    });

    ["s-nome", "s-citta", "s-email", "s-intro", "s-feat-id", "s-feat-label", "s-feat-layout",
     "s-feat-font", "s-feat-ratio", "s-feat-height", "s-feat-abstract", "s-cv-attivo",
     "cv-intro", "cv-pdf-url", "cv-pdf-data", "cv-pdf-peso"].forEach(id => {
      const el = $(id);
      if (!el) return;
      el.addEventListener("input", renderSitePreview);
      el.addEventListener("change", renderSitePreview);
    });

    $("btn-add-cv-sec").addEventListener("click", () => {
      state.cvData.sezioni.push({ titolo_it: "Nuova sezione", righe: [{ sinistra: "2026", destra_it: "" }] });
      renderCvSectionsUI();
      renderSitePreview();
    });
    $("btn-save-site").addEventListener("click", saveSiteAndCv);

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
      state.gallery.push({ url, caption: "", isCover: state.gallery.length === 0, lat: null, lng: null, needsUpload: false });
      $("img-url-input").value = "";
      renderGalleryUI();
      renderPostPreview(true);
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

    $("dl-file-input").addEventListener("change", (e) => {
      handleDownloadFiles(e.target.files);
      e.target.value = "";
    });
    $("btn-add-dl-manual").addEventListener("click", () => {
      state.downloads.push({
        titolo: "Nuovo file",
        url: "https://",
        peso: "PDF",
        data: $("p-data").value.trim() || todayMMYYYY().mmYYYY,
        needsUpload: false
      });
      renderDownloadsUI();
      renderPostPreview(true);
    });

    $("btn-clear-post").addEventListener("click", () => resetPostForm(false));
    $("btn-publish-post").addEventListener("click", publishPost);
    $("btn-new-from-list").addEventListener("click", () => {
      resetPostForm(true);
      switchTab("editor");
    });
    $("posts-search").addEventListener("input", renderPostsList);
    $("posts-filter-status").addEventListener("change", renderPostsList);

    const openGhModal = () => {
      const cfg = loadGhConfig();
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
      const clean = saveGhConfig({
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
      const clean = saveGhConfig({
        token: $("gh-token").value,
        owner: $("gh-owner").value,
        repo: $("gh-repo").value,
        branch: $("gh-branch").value
      });
      $("gh-owner").value = clean.owner;
      $("gh-repo").value = clean.repo;
      $("gh-branch").value = clean.branch;
      try {
        const repo = await ghRequest("");
        showToast(`Connesso a ${repo.full_name}`, "ok");
      } catch (err) {
        showToast(err.message, "error");
      }
    });

    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(() => {
        if ($("view-editor").classList.contains("is-active")) {
          updateViewportScale($("preview-stage"), $("preview-shell"), $("preview-viewport"), state.pvDevice, $("pv-zoom-badge"));
        }
        if ($("view-site").classList.contains("is-active")) {
          updateViewportScale($("site-preview-stage"), $("site-preview-shell"), $("site-preview-viewport"), state.spvDevice, $("spv-zoom-badge"));
        }
      });
      ro.observe($("preview-stage"));
      ro.observe($("site-preview-stage"));
    }
  }

  /* ================= 15. AVVIO ================= */
  buildSelectsAndSwatches();
  initRichTextEditor();
  bindAllEvents();
  updateGhIndicator();
  resetPostForm(true);
  loadSiteForm();
  renderPostsList();
  renderPinsList();
})();
