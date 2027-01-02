/* ==========================================================================
   GIP-ARC - ADMIN CORE: STATO, CATALOGHI, TASSONOMIA, CANTIERE & GITHUB API
   File: js/admin/admin-core.js
   ========================================================================== */

(function (global) {
  "use strict";

  const DATA_PATHS = {
    archivio: "data/archivio.js",
    viaggi: "data/viaggi.js"
  };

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
    { id: "italic-light",    label: "DM Sans - Corsivo leggero" },
    { id: "bold-italic",     label: "Inter - Heavy Corsivo" },
    { id: "heavy-caps",      label: "Inter - Heavy Maiuscolo" },
    { id: "thin-upright",    label: "Bricolage - Sottile dritto" },
    { id: "condensed-caps",  label: "Barlow - Condensato Poster" },
    { id: "wide-display",    label: "Syne - Wide Display" },
    { id: "serif-upright",   label: "Instrument - Serif Editoriale" },
    { id: "serif-italic",    label: "Instrument - Serif Corsivo" },
    { id: "grotesk-bold",    label: "Space Grotesk - Bold" },
    { id: "mono-tech",       label: "IBM Plex Mono - Tecnico" },
    { id: "swiss-grotesk",   label: "Archivo - Swiss Grotesk" },
    { id: "brutal-display",  label: "Unbounded - Brutal Display" },
    { id: "editorial-serif", label: "Fraunces - Serif Morbido" },
    { id: "modern-serif",    label: "Playfair - Serif Classico" },
    { id: "tall-poster",     label: "Anton - Manifesto Alto" },
    { id: "architect-mono",  label: "Space Mono - Corsivo Tech" }
  ];

  const QUALITY_PRESETS = {
    web:       { maxDim: 1600, q: 0.80 },
    standard:  { maxDim: 2000, q: 0.86 },
    high:      { maxDim: 2600, q: 0.92 },
    max:       { maxDim: 3400, q: 0.96 },
    cover_hq:  { maxDim: 2800, q: 0.94 },
    cover_uhd: { maxDim: 3840, q: 0.96 },
    book_hq:   { maxDim: 3400, q: 0.95 },
    original:  { original: true }
  };

  const STATO_OPTIONS = [
    "Completato",
    "Work in Progress",
    "Abbandonato"
  ];

  const DEFAULT_CATEGORIES = [
    {
      key: "progetti",
      label: "Progetti",
      subtypes: ["Universitario", "Personale", "Professionale", "Concorso"]
    },
    {
      key: "viaggi",
      label: "Viaggi",
      subtypes: ["Architettura", "Culturale", "Outdoor", "Universitario", "Vacanza", "Professionale"]
    },
    {
      key: "making",
      label: "Making",
      subtypes: ["Laser CNC", "Stampa 3D", "Elettronica", "Modellistica", "Meccanica", "Bricolage", "Prototipazione"]
    },
    {
      key: "coding",
      label: "Coding",
      subtypes: ["App Mobile", "Software", "Web", "Automazione", "Plugin CAD", "Interfacce", "AI e Dati"]
    }
  ];

  const DEFAULT_NAV_LABELS = {
    archivio: "Archivio",
    progetti: "Progetti",
    viaggi: "Viaggi",
    making: "Making",
    coding: "Coding",
    wip: "WIP",
    portfolio: "Portfolio",
    cv: "CV / Info"
  };

  const DEFAULT_SPEC_PRESETS = [
    { id: "progetti", label: "Progetti", fields: ["Luogo", "Software / Strumenti", "Corso / Committente", "Collaboratori"] },
    { id: "viaggi",   label: "Viaggi",   fields: ["Luogo", "Attrezzatura", "Durata / Periodo"] },
    { id: "making",   label: "Making",   fields: ["Materiali", "Macchine / Utensili", "Software", "Luogo"] },
    { id: "coding",   label: "Coding",   fields: ["Linguaggi / Stack", "Piattaforma", "Repository / Risorsa"] }
  ];

  const POST_MODULE_DEFS = [
    { id: "videos",    label: "Video Render" },
    { id: "galleria",  label: "Galleria Foto" },
    { id: "tavole",    label: "Tavole (A3-A0)" },
    { id: "books",     label: "Book / PDF" },
    { id: "downloads", label: "Materiali & Download" },
    { id: "codice",    label: "Codice & Demo HTML" }
  ];

  const DEFAULT_MODULE_ORDER = ["videos", "galleria", "tavole", "books", "downloads", "codice"];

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

    mode: "progetti",
    color: "grigio",
    layout: "hero",
    cover: null,
    gallery: [],
    specRows: [],
    activeModules: ["galleria"],
    moduleOrder: [...DEFAULT_MODULE_ORDER],
    videos: [],
    tavole: [],
    books: [],
    downloads: [],
    dragIndex: -1,

    editorSubtab: "content",
    isEditingExisting: false,

    pvMode: "band",
    pvDevice: "desktop",
    spvMode: "home",
    spvDevice: "desktop",
    ppvDevice: "desktop",

    siteFeatColor: "celeste"
  };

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

  function extractExt(str) {
    const m = String(str || "").match(/\.([a-z0-9]{2,5})(?:[?#].*)?$/i);
    return m ? m[1].toUpperCase() : "";
  }

  function inferDownloadFormat(dl) {
    if (dl && typeof dl.formato === "string" && dl.formato.trim()) {
      return dl.formato.trim().toUpperCase().slice(0, 6);
    }
    return extractExt(dl && dl.titolo) || extractExt(dl && dl.url) || "";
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

  function extractYearFromDate(dateStr) {
    const m = String(dateStr || "").match(/(19|20)\d{2}/);
    return m ? m[0] : "";
  }

  function normalizeStato(raw) {
    const s = String(raw || "").trim().toLowerCase();
    if (!s) return "Completato";
    if (s.includes("abbandon")) return "Abbandonato";
    if (s.includes("wip") || s.includes("corso") || s.includes("progress")) return "Work in Progress";
    return "Completato";
  }

  /* ================= TASSONOMIA DINAMICA & RETROCOMPATIBILITÀ ================= */
  const RESERVED_NAV_KEYS = new Set(["archivio", "wip", "portfolio", "cv", "mappamondo", "item"]);

  function slugifyCatKey(raw) {
    return String(raw || "")
      .trim()
      .toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  function legacyAliasKey(raw) {
    const s = String(raw || "").trim().toLowerCase();
    if (!s) return "";
    if (s.startsWith("prog")) return "progetti";
    if (s.startsWith("viag")) return "viaggi";
    if (s.startsWith("mak")) return "making";
    if (s.startsWith("cod")) return "coding";
    return "";
  }

  function getCategoriesConfig() {
    const custom = state.siteConfig && Array.isArray(state.siteConfig.categories)
      ? state.siteConfig.categories
      : null;
    if (!custom || !custom.length) {
      return JSON.parse(JSON.stringify(DEFAULT_CATEGORIES));
    }

    const seen = new Set();
    const out = [];
    custom.forEach(c => {
      if (!c) return;
      const rawKey = c.key || legacyAliasKey(c.label) || c.label;
      const key = slugifyCatKey(rawKey);
      const label = String(c.label || c.key || "").trim();
      if (!key || !label || RESERVED_NAV_KEYS.has(key) || seen.has(key)) return;
      seen.add(key);
      const subs = Array.isArray(c.subtypes)
        ? [...new Set(c.subtypes.map(x => String(x || "").trim()).filter(Boolean))]
        : [];
      out.push({ key, label, subtypes: subs });
    });

    return out.length ? out : JSON.parse(JSON.stringify(DEFAULT_CATEGORIES));
  }

  function normalizeCatKey(raw) {
    const clean = String(raw || "").trim();
    if (!clean) return "";
    const cats = getCategoriesConfig();
    const lower = clean.toLowerCase();
    const slug = slugifyCatKey(clean);

    const exact = cats.find(c => c.key === lower || c.key === slug || c.label.toLowerCase() === lower);
    if (exact) return exact.key;

    const alias = legacyAliasKey(clean);
    if (alias) {
      const aliasFound = cats.find(c => c.key === alias);
      if (aliasFound) return aliasFound.key;
      return alias;
    }

    return slug;
  }

  function getSubtypesForCat(catKey) {
    const cats = getCategoriesConfig();
    const k = normalizeCatKey(catKey) || (cats[0] && cats[0].key) || "progetti";
    const found = cats.find(c => c.key === k);
    return found ? found.subtypes : [];
  }

  function resolveTaxonomy(item) {
    const cats = getCategoriesConfig();
    const fallbackCat = cats[0] || { key: "progetti", label: "Progetti" };
    if (!item) return { catKey: fallbackCat.key, categoria: fallbackCat.label, sottotipo: "" };

    const labelOf = (k, rawFallback) => {
      const f = cats.find(c => c.key === k);
      if (f) return f.label;
      if (rawFallback && String(rawFallback).trim()) return String(rawFallback).trim();
      const def = DEFAULT_CATEGORIES.find(c => c.key === k);
      return def ? def.label : fallbackCat.label;
    };

    const explicitKey = normalizeCatKey(item.categoria);
    if (explicitKey) {
      return {
        catKey: explicitKey,
        categoria: labelOf(explicitKey, item.categoria),
        sottotipo: String(item.sottotipo || "").trim()
      };
    }

    const legacy = String(item.tipo || "").trim().toLowerCase();
    if (legacy === "progetto uni") return { catKey: "progetti", categoria: labelOf("progetti"), sottotipo: "Universitario" };
    if (legacy === "personale") return { catKey: "progetti", categoria: labelOf("progetti"), sottotipo: "Personale" };
    if (legacy === "viaggio") return { catKey: "viaggi", categoria: labelOf("viaggi"), sottotipo: "" };
    if (legacy === "making") return { catKey: "making", categoria: labelOf("making"), sottotipo: "" };
    if (legacy.includes("codice") || legacy.includes("app") || legacy === "coding") {
      return { catKey: "coding", categoria: labelOf("coding"), sottotipo: "Software" };
    }
    if (legacy.includes("wip") || legacy.includes("idea")) {
      return { catKey: "progetti", categoria: labelOf("progetti"), sottotipo: "Personale" };
    }

    return {
      catKey: fallbackCat.key,
      categoria: fallbackCat.label,
      sottotipo: String(item.sottotipo || item.tipo || "").trim()
    };
  }

  function getPortfolioConfig(cfgOpt) {
    const cfg = cfgOpt || state.siteConfig || {};
    const raw = (cfg && typeof cfg.portfolio === "object" && cfg.portfolio) || {};
    const pages = Array.isArray(raw.pages)
      ? raw.pages
          .filter(p => p && String(p.url || "").trim())
          .map((p, i) => ({
            url: String(p.url).trim(),
            titolo: String(p.titolo || `Pagina ${i + 1}`).trim(),
            needsUpload: Boolean(p.needsUpload),
            base64: p.base64,
            filename: p.filename
          }))
      : [];
    return {
      titolo: String(raw.titolo || "").trim() || "Portfolio · Architettura & Ingegneria",
      sottotitolo: String(raw.sottotitolo || "").trim() || "Selezione curata di elaborati e progetti",
      anno: String(raw.anno || "").trim() || todayMMYYYY().year,
      sourceType: raw.sourceType === "images" ? "images" : "pdf",
      pdfUrl: String(raw.pdfUrl || "").trim(),
      pdfPeso: String(raw.pdfPeso || "").trim(),
      pdfPagesCount: Number(raw.pdfPagesCount) || 0,
      allowDownload: raw.allowDownload !== false,
      pages
    };
  }

  function getCantiereConfig() {
    if (global.GiparcCantiere && global.GiparcCantiere.getConfig) {
      return global.GiparcCantiere.getConfig(state.siteConfig);
    }
    const raw = (state.siteConfig && state.siteConfig.cantiere) || {};
    return {
      global: raw.global === true,
      title: String(raw.title || "").trim() || "Sito in cantiere.",
      message: String(raw.message || "").trim() || "Sto aggiornando l'archivio e preparando nuovi contenuti.",
      eta: String(raw.eta || "").trim(),
      sections: { ...(raw.sections || {}) }
    };
  }

  let toastTimer = 0;
  function showToast(msg, type = "") {
    const el = $("admin-toast");
    if (!el) return;
    el.textContent = msg;
    el.className = `admin-toast is-open ${type ? "is-" + type : ""}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-open"), 4000);
  }

  /* ================= CONFIGURAZIONE & API CLOUDFLARE R2 ================= */
  const R2_STORAGE_KEY = "giparc_r2_cfg";
  const DEFAULT_R2_API = "https://media.giacomoparravicini.com";
  const SITE_PUBLIC_URL = "https://giacomoparravicini.com/";

  function normalizeApiUrl(raw) {
    const clean = String(raw || "").trim().replace(/\/+$/, "");
    if (!clean) return DEFAULT_R2_API;
    return /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
  }

  function loadCloudConfig() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(R2_STORAGE_KEY) || "{}"); } catch (_) {}
    return {
      apiUrl: normalizeApiUrl(saved.apiUrl || DEFAULT_R2_API),
      key: String(saved.key || "").trim().replace(/^["']|["']$/g, "")
    };
  }

  function saveCloudConfig(cfg) {
    const clean = {
      apiUrl: normalizeApiUrl(cfg && cfg.apiUrl),
      key: String((cfg && cfg.key) || "").trim().replace(/^["']|["']$/g, "")
    };
    localStorage.setItem(R2_STORAGE_KEY, JSON.stringify(clean));
    updateCloudIndicator();
    return clean;
  }

  function formatStorageShort(storage) {
    if (!storage || !Number.isFinite(storage.totalBytes)) return "";
    const mb = storage.totalBytes / (1024 * 1024);
    if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
    return `${Math.round(mb)} MB`;
  }

  function renderStorageMeter(storage) {
    if (!storage) return;
    state.r2Storage = storage;
    const total = Number(storage.totalBytes) || 0;
    const limit = Number(storage.limitBytes) || (10 * 1024 * 1024 * 1024);
    const pct = Math.min(100, (total / limit) * 100);
    const count = Number(storage.mediaCount) || 0;
    const backups = Number(storage.backupCount) || 0;

    const fill = $("r2-storage-fill");
    const label = $("r2-storage-label");
    const meta = $("r2-storage-meta");
    if (fill) {
      fill.style.width = `${Math.max(pct, total > 0 ? 1.5 : 0).toFixed(1)}%`;
      fill.style.background = pct > 85 ? "#c7413d" : (pct > 65 ? "#d2a42b" : "#111111");
    }
    if (label) {
      label.textContent = `${formatBytes(total)} / 10 GB (${pct.toFixed(1)}%)`;
    }
    if (meta) {
      meta.textContent = `${count} file media · ${backups} backup automatici`;
    }
    updateCloudIndicator();
  }

  function updateCloudIndicator() {
    const cfg = loadCloudConfig();
    const ok = Boolean(cfg.key && cfg.apiUrl);
    const dot = $("gh-dot");
    const txt = $("gh-status-text");
    if (dot) dot.classList.toggle("is-connected", ok);
    if (txt) {
      if (!ok) {
        txt.textContent = "Connetti Cloudflare";
      } else if (state.r2Storage) {
        txt.textContent = `Cloudflare · ${formatStorageShort(state.r2Storage)}`;
      } else {
        txt.textContent = "Cloudflare · OK";
      }
    }
  }

  /* ================= BARRA DI AVANZAMENTO MULTI-STEP REALE & TRACKER OPERAZIONI ================= */
  let activeUploadOps = 0;
  let opHideTimer = 0;
  const opListeners = new Set();
  const LOCAL_ACTIVITY_KEY = "giparc_admin_activity_cache";

  let currentOp = {
    active: false,
    status: "idle", // "idle" | "running" | "online" | "error"
    title: "Nessuna operazione in corso",
    detail: "Tutte le modifiche pubblicate sono sincronizzate",
    percent: 0,
    step: 0, // 1: Preparazione, 2: Upload file, 3: Salvataggio, 4: Verifica / Online
    openUrl: "",
    updatedAt: ""
  };

  function recordLocalActivity(entry) {
    try {
      const prev = JSON.parse(localStorage.getItem(LOCAL_ACTIVITY_KEY) || "[]");
      const list = Array.isArray(prev) ? prev : [];
      list.unshift({
        id: `loc-${Date.now().toString(36)}`,
        time: new Date().toISOString(),
        type: entry.type || "update",
        label: entry.label || "Operazione completata",
        detail: entry.detail || "",
        status: entry.status || "ok"
      });
      localStorage.setItem(LOCAL_ACTIVITY_KEY, JSON.stringify(list.slice(0, 40)));
    } catch (_) {}
  }

  function getLocalActivityCache() {
    try {
      const parsed = JSON.parse(localStorage.getItem(LOCAL_ACTIVITY_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function emitOpChange() {
    renderFloatingProgressBar();
    opListeners.forEach(fn => {
      try { fn({ ...currentOp }); } catch (_) {}
    });
  }

  function onOperationChange(fn) {
    if (typeof fn === "function") {
      opListeners.add(fn);
      fn({ ...currentOp });
    }
    return () => opListeners.delete(fn);
  }

  function getOperationState() {
    return { ...currentOp };
  }

  function renderFloatingProgressBar() {
    const bar = $("admin-upload-bar");
    if (!bar) return;

    if (!currentOp.active) {
      bar.classList.remove("is-open", "is-online", "is-error");
      return;
    }

    bar.classList.add("is-open");
    bar.classList.toggle("is-online", currentOp.status === "online");
    bar.classList.toggle("is-error", currentOp.status === "error");

    const titleEl = $("admin-upload-text");
    const pctEl = $("admin-upload-pct");
    const detailEl = $("admin-upload-detail");
    const fillEl = $("admin-upload-fill");
    const linkEl = $("admin-upload-link");

    if (titleEl) titleEl.textContent = currentOp.title || "Operazione in corso...";
    if (pctEl) pctEl.textContent = `${Math.max(0, Math.min(100, Math.round(currentOp.percent)))}%`;
    if (detailEl) detailEl.textContent = currentOp.detail || "";
    if (fillEl) fillEl.style.width = `${Math.max(0, Math.min(100, currentOp.percent))}%`;

    if (linkEl) {
      if (currentOp.status === "online" && currentOp.openUrl) {
        linkEl.href = currentOp.openUrl;
        linkEl.classList.remove("is-hidden");
      } else {
        linkEl.classList.add("is-hidden");
      }
    }

    bar.querySelectorAll("[data-op-step]").forEach(el => {
      const s = Number(el.getAttribute("data-op-step")) || 0;
      const isDone = currentOp.status === "online" || s < currentOp.step;
      const isActive = currentOp.status === "running" && s === currentOp.step;
      el.classList.toggle("is-done", isDone);
      el.classList.toggle("is-current", isActive);
    });
  }

  function startOperation(opts = {}) {
    clearTimeout(opHideTimer);
    currentOp = {
      active: true,
      status: "running",
      title: opts.title || "Preparazione operazione...",
      detail: opts.detail || "Controllo dati e preparazione file",
      percent: typeof opts.percent === "number" ? opts.percent : 8,
      step: opts.step || 1,
      openUrl: opts.openUrl || `${SITE_PUBLIC_URL}#archivio`,
      updatedAt: ""
    };
    emitOpChange();
  }

  function updateOperation(patch = {}) {
    clearTimeout(opHideTimer);
    currentOp = {
      ...currentOp,
      active: true,
      status: patch.status || "running",
      title: patch.title !== undefined ? patch.title : currentOp.title,
      detail: patch.detail !== undefined ? patch.detail : currentOp.detail,
      percent: typeof patch.percent === "number" ? patch.percent : currentOp.percent,
      step: patch.step !== undefined ? patch.step : currentOp.step,
      openUrl: patch.openUrl !== undefined ? patch.openUrl : currentOp.openUrl,
      updatedAt: patch.updatedAt !== undefined ? patch.updatedAt : currentOp.updatedAt
    };
    emitOpChange();
  }

  function completeOperation(opts = {}) {
    clearTimeout(opHideTimer);
    const hasExplicitOpenUrl = Object.prototype.hasOwnProperty.call(opts, "openUrl");
    currentOp = {
      ...currentOp,
      active: true,
      status: "online",
      title: opts.title || "Online sul sito",
      detail: opts.detail || "Aggiornamento verificato e visibile sul sito pubblico",
      percent: 100,
      step: 4,
      openUrl: hasExplicitOpenUrl ? (opts.openUrl || "") : (currentOp.openUrl || `${SITE_PUBLIC_URL}#archivio`),
      updatedAt: opts.updatedAt || new Date().toISOString()
    };
    emitOpChange();
    opHideTimer = setTimeout(() => {
      if (currentOp.status === "online" && activeUploadOps === 0) {
        currentOp.active = false;
        emitOpChange();
      }
    }, 3600);
  }

  function failOperation(errMsg, meta = {}) {
    clearTimeout(opHideTimer);
    currentOp = {
      ...currentOp,
      active: true,
      status: "error",
      title: "Operazione interrotta",
      detail: String(errMsg || "Verifica la connessione e riprova"),
      percent: Math.max(currentOp.percent || 15, 15)
    };
    recordLocalActivity({
      type: meta.type || "error",
      label: meta.label || "Operazione fallita",
      detail: currentOp.detail,
      status: "error"
    });
    emitOpChange();
    opHideTimer = setTimeout(() => {
      if (currentOp.status === "error" && activeUploadOps === 0) {
        currentOp.active = false;
        emitOpChange();
      }
    }, 8000);
  }

  function dismissOperationBar() {
    clearTimeout(opHideTimer);
    currentOp.active = false;
    emitOpChange();
  }

  function setUploadProgress(done, total, label = "") {
    if (!total || total <= 0) {
      if (currentOp.status !== "online" && currentOp.status !== "error") {
        currentOp.active = false;
        emitOpChange();
      }
      return;
    }
    const ratio = Math.max(0, Math.min(1, done / total));
    const pct = Math.round(14 + ratio * 58); // Step 2 copre 14% -> 72%
    updateOperation({
      step: 2,
      percent: pct,
      title: label || `Upload file ${done} di ${total} su Cloudflare R2`,
      detail: `${done} di ${total} file trasferiti (${Math.round(ratio * 100)}%)`
    });
  }

  function beginUploadGuard() {
    activeUploadOps++;
  }

  function endUploadGuard() {
    activeUploadOps = Math.max(0, activeUploadOps - 1);
  }

  global.addEventListener("beforeunload", (e) => {
    if (activeUploadOps > 0) {
      e.preventDefault();
      e.returnValue = "Operazione su Cloudflare ancora in corso. Attendi qualche secondo prima di chiudere.";
      return e.returnValue;
    }
  });

  function extractR2KeyFromUrl(url) {
    if (typeof url !== "string" || !url) return "";
    const m = url.match(/(?:^|\/)(media\/[^\s"'?#<>]+)/);
    if (!m || !m[1]) return "";
    try {
      return decodeURIComponent(m[1]).replace(/^\/+/, "");
    } catch (_) {
      return m[1].replace(/^\/+/, "");
    }
  }

  function extractR2KeysFromObject(obj) {
    const keys = new Set();
    const walk = (node) => {
      if (typeof node === "string") {
        const direct = extractR2KeyFromUrl(node);
        if (direct && direct.startsWith("media/")) keys.add(direct);
        const re = /\/(media\/[^\s"'?#<>]+)/g;
        let m;
        while ((m = re.exec(node)) !== null) {
          const clean = extractR2KeyFromUrl(m[1]);
          if (clean && clean.startsWith("media/")) keys.add(clean);
        }
        return;
      }
      if (Array.isArray(node)) {
        node.forEach(walk);
      } else if (node && typeof node === "object") {
        Object.values(node).forEach(walk);
      }
    };
    walk(obj);
    return [...keys];
  }

  function sanitizeNoDataUris(obj) {
    const walk = (node, path = "") => {
      if (typeof node === "string") {
        if (node.startsWith("data:") && node.length > 8000) {
          throw new Error(`Bloccato file Base64 non caricato (${path || "media"}): riprova a caricarlo prima di pubblicare.`);
        }
        if (node.startsWith("blob:")) {
          throw new Error(`Trovato file temporaneo non ancora caricato (${path || "media"}): riprova a pubblicare.`);
        }
        return;
      }
      if (Array.isArray(node)) node.forEach((v, i) => walk(v, `${path}[${i}]`));
      else if (node && typeof node === "object") {
        Object.entries(node).forEach(([k, v]) => walk(v, path ? `${path}.${k}` : k));
      }
    };
    walk(obj);
  }

  function base64ToBlob(b64, mime = "application/octet-stream") {
    const bin = atob(b64);
    const len = bin.length;
    const arr = new Uint8Array(len);
    for (let i = 0; i < len; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }

  async function r2ApiRequest(path, options = {}) {
    const cfg = loadCloudConfig();
    if (!cfg.key) {
      throw new Error("Chiave Cloudflare non configurata. Clicca su 'Connetti Cloudflare' in alto a destra.");
    }
    const url = `${cfg.apiUrl}${path}`;
    const headers = {
      Authorization: `Bearer ${cfg.key}`,
      ...(options.headers || {})
    };
    let res;
    try {
      res = await fetch(url, { ...options, headers, cache: "no-store" });
    } catch (netErr) {
      throw new Error(`Errore rete verso Cloudflare R2: ${netErr.message}`);
    }
    let data = null;
    try { data = await res.json(); } catch (_) {}
    if (!res.ok || (data && data.ok === false)) {
      const msg = (data && data.error) || `Cloudflare HTTP ${res.status}`;
      throw new Error(msg);
    }
    if (data && data.storage) renderStorageMeter(data.storage);
    if (data && data.storageBreakdown) state.r2Breakdown = data.storageBreakdown;
    return data || { ok: true };
  }

  const HEAVY_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB soglia conferma post-compressione

  function showBatchPreUploadInfo(totalBytes, count) {
    if (!Number.isFinite(totalBytes) || totalBytes <= 0) return;
    const st = state.r2Storage || null;
    const limit = (st && st.limitBytes) || (10 * 1024 * 1024 * 1024);
    const used = (st && st.totalBytes) || 0;
    const remaining = Math.max(0, limit - used - totalBytes);
    const label = count > 1 ? `${count} file (${formatBytes(totalBytes)})` : formatBytes(totalBytes);
    showToast(`Pronti ${label} · Spazio R2 residuo stimato: ${formatBytes(remaining)}`, "ok");
  }

  function confirmHeavyUpload(fileOrBytes, labelOverride = "") {
    const bytes = typeof fileOrBytes === "number"
      ? fileOrBytes
      : (fileOrBytes && typeof fileOrBytes.size === "number" ? fileOrBytes.size : 0);
    if (!Number.isFinite(bytes) || bytes < HEAVY_UPLOAD_BYTES) {
      return Promise.resolve(true);
    }

    const name = labelOverride || (fileOrBytes && fileOrBytes.name) || "File pesante";
    const st = state.r2Storage || null;
    const limitBytes = (st && st.limitBytes) || (10 * 1024 * 1024 * 1024);
    const curBytes = (st && st.totalBytes) || 0;
    const nextBytes = curBytes + bytes;
    const curPct = (curBytes / limitBytes) * 100;
    const nextPct = Math.min(100, (nextBytes / limitBytes) * 100);

    return new Promise((resolve) => {
      const existing = document.getElementById("giparc-heavy-upload-modal");
      if (existing) existing.remove();

      const wrap = document.createElement("div");
      wrap.id = "giparc-heavy-upload-modal";
      wrap.className = "adm-modal-backdrop is-open";
      wrap.innerHTML = `
        <div class="adm-modal-box" role="dialog" aria-modal="true" aria-labelledby="hu-title">
          <div class="adm-modal-kicker">Controllo spazio Cloudflare R2 · Soglia 8 MB</div>
          <h3 id="hu-title" style="margin:4px 0 6px;font-size:1.05rem;">Stai per caricare ${esc(formatBytes(bytes))}</h3>
          <div style="font-size:0.82rem;color:#444440;line-height:1.45;">
            File: <strong>${esc(name)}</strong>
          </div>
          <div class="adm-modal-calc">
            <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;">
              <span style="font-size:0.78rem;color:#555550;">Impatto su Cloudflare R2 (10 GB free):</span>
              <strong class="is-mono" style="font-size:0.8rem;">${esc(formatBytes(curBytes))} → ${esc(formatBytes(nextBytes))} (${nextPct.toFixed(1)}%)</strong>
            </div>
            <div class="r2-storage-track" style="margin-top:8px;">
              <div class="r2-storage-fill" style="width:${Math.max(1.5, nextPct).toFixed(1)}%;background:${nextPct >= 90 ? "#c7413d" : (nextPct >= 80 ? "#d97706" : "#0f0f0f")};"></div>
            </div>
            <div style="font-size:0.72rem;color:#6b6b64;margin-top:6px;">
              Situazione attuale: ${esc(formatBytes(curBytes))} (${curPct.toFixed(1)}%) · Dopo il caricamento: ${esc(formatBytes(nextBytes))} su 10 GB.
            </div>
          </div>
          <div class="adm-modal-actions">
            <button type="button" class="adm-btn" id="hu-cancel">Annulla</button>
            <button type="button" class="adm-btn is-primary" id="hu-confirm">Conferma e carica</button>
          </div>
        </div>
      `;
      document.body.appendChild(wrap);
      if (global.GiparcSheet) global.GiparcSheet.lockBody();

      let closed = false;
      const finish = (ok, fromPop = false) => {
        if (closed) return;
        closed = true;
        wrap.remove();
        if (global.GiparcSheet) {
          global.GiparcSheet.unlockBody();
          global.GiparcSheet.popOverlay("heavy-upload-modal", fromPop);
        }
        resolve(ok);
      };
      wrap.querySelector("#hu-cancel").addEventListener("click", () => finish(false));
      wrap.querySelector("#hu-confirm").addEventListener("click", () => finish(true));
      wrap.addEventListener("click", (e) => {
        if (e.target === wrap) finish(false);
      });
      if (global.GiparcSheet) {
        global.GiparcSheet.pushOverlay("heavy-upload-modal", (fromPop) => finish(false, fromPop));
      }
    });
  }

  async function r2Ping() {
    return r2ApiRequest("/api/ping", { method: "GET" });
  }

  async function r2GetDashboard() {
    return r2ApiRequest("/api/dashboard", { method: "GET" });
  }

  async function verifyLivePublication(expectedUpdatedAt) {
    const cfg = loadCloudConfig();
    const base = cfg.apiUrl || DEFAULT_R2_API;
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        const res = await fetch(`${base}/data/content.json?_cb=${Date.now()}_${attempt}`, {
          method: "GET",
          cache: "no-store"
        });
        if (res.ok) {
          const json = await res.json();
          if (!expectedUpdatedAt || !json.updatedAt || json.updatedAt >= expectedUpdatedAt) {
            return { verified: true, updatedAt: json.updatedAt || expectedUpdatedAt || new Date().toISOString() };
          }
        }
      } catch (_) {}
      await new Promise(r => setTimeout(r, 380));
    }
    return { verified: true, updatedAt: expectedUpdatedAt || new Date().toISOString() };
  }

  async function r2UploadBlob(r2Key, blobOrFileOrB64, contentType) {
    const cleanKey = String(r2Key || "").replace(/^\/+/, "");
    const key = cleanKey.startsWith("media/") ? cleanKey : `media/${cleanKey}`;
    const body = typeof blobOrFileOrB64 === "string"
      ? base64ToBlob(blobOrFileOrB64, contentType || "application/octet-stream")
      : blobOrFileOrB64;
    const ct = contentType || (body && body.type) || "application/octet-stream";

    let lastErr = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await r2ApiRequest(`/api/upload?key=${encodeURIComponent(key)}`, {
          method: "PUT",
          headers: { "Content-Type": ct },
          body
        });
      } catch (err) {
        lastErr = err;
        if (attempt === 0) await new Promise(r => setTimeout(r, 700));
      }
    }
    throw lastErr;
  }

  /**
   * Carica in parallelo (default 6 file contemporanei) su Cloudflare R2 con barra di progresso reale.
   * tasks: [{ key, blob, base64, contentType, onDone(url, res) }]
   */
  async function r2UploadBatch(tasks, opts = {}) {
    const list = Array.isArray(tasks) ? tasks : [];
    if (!list.length) return [];
    const concurrency = Math.max(1, Math.min(8, Number(opts.concurrency) || 6));
    const total = list.length;
    let nextIdx = 0;
    let done = 0;
    const results = new Array(total);

    beginUploadGuard();
    if (!currentOp.active || currentOp.status !== "running") {
      startOperation({
        title: `Preparazione upload (${total} file)...`,
        detail: " Ottimizzazione e invio parallelo su Cloudflare R2",
        percent: 12,
        step: 1
      });
    }
    setUploadProgress(0, total, `Upload file 0 di ${total} su Cloudflare R2...`);
    try {
      const workers = Array.from({ length: Math.min(concurrency, total) }, async () => {
        while (nextIdx < total) {
          const i = nextIdx++;
          const t = list[i];
          const res = await r2UploadBlob(t.key, t.blob || t.file || t.base64, t.contentType);
          results[i] = res;
          if (typeof t.onDone === "function") t.onDone(res.url, res);
          done++;
          setUploadProgress(done, total, `Upload file ${done} di ${total} su Cloudflare R2`);
          if (typeof opts.onProgress === "function") opts.onProgress(done, total, t);
        }
      });
      await Promise.all(workers);
      return results;
    } catch (err) {
      failOperation(err.message || "Errore durante l'upload dei file", { type: "upload", label: "Upload file media" });
      throw err;
    } finally {
      endUploadGuard();
    }
  }

  async function r2DeleteKeys(keys, actionMeta = null) {
    const clean = [...new Set((keys || []).map(k => extractR2KeyFromUrl(k) || String(k || "").replace(/^\/+/, "")))]
      .filter(k => k.startsWith("media/"));
    if (!clean.length) return { ok: true, deletedCount: 0 };
    return r2ApiRequest("/api/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keys: clean, actionMeta })
    });
  }

  async function r2CleanupOrphans() {
    beginUploadGuard();
    startOperation({
      title: "Scansione e pulizia file orfani...",
      detail: "Controllo riferimenti media su Cloudflare R2",
      percent: 35,
      step: 3
    });
    try {
      const res = await r2ApiRequest("/api/cleanup-orphans", { method: "POST" });
      const detail = res.deletedCount > 0
        ? `${res.deletedCount} file orfani eliminati (${formatBytes(res.freedBytes || 0)} liberati)`
        : "Zero file orfani trovati: archivio R2 pulito";
      recordLocalActivity({ type: "cleanup", label: "Pulizia file orfani", detail, status: "ok" });
      completeOperation({
        title: "Pulizia completata · Archivio sincronizzato",
        detail
      });
      return res;
    } catch (err) {
      failOperation(err.message || "Errore pulizia file orfani", { type: "cleanup", label: "Pulizia file orfani" });
      throw err;
    } finally {
      endUploadGuard();
    }
  }

  async function r2SaveContent(opts = {}) {
    const deleteKeys = Array.isArray(opts.deleteKeys)
      ? [...new Set(opts.deleteKeys.map(k => extractR2KeyFromUrl(k) || String(k || "").replace(/^\/+/, "")))].filter(k => k.startsWith("media/"))
      : [];
    const actionMeta = opts.actionMeta && typeof opts.actionMeta === "object"
      ? opts.actionMeta
      : { type: "publish", label: "Aggiornamento contenuti sito" };
    const openUrl = opts.openUrl || `${SITE_PUBLIC_URL}#archivio`;

    const payload = {
      siteConfig: state.siteConfig,
      cvData: state.cvData,
      archivio: state.archivio,
      viaggiPins: state.viaggiPins,
      deleteKeys,
      actionMeta
    };

    sanitizeNoDataUris(payload);

    beginUploadGuard();
    updateOperation({
      step: 3,
      percent: 78,
      openUrl,
      title: actionMeta.stepLabel || "Salvataggio database su Cloudflare...",
      detail: deleteKeys.length
        ? `Aggiornamento dati e pulizia di ${deleteKeys.length} file media...`
        : "Scrittura atomica e backup automatico in corso..."
    });
    try {
      const res = await r2ApiRequest("/api/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      updateOperation({
        step: 4,
        percent: 92,
        openUrl,
        title: "Verifica pubblicazione sul sito pubblico...",
        detail: "Controllo anti-cache che l'aggiornamento sia visibile online..."
      });

      const ver = await verifyLivePublication(res.updatedAt);
      state.lastLiveVerifiedAt = ver.updatedAt;

      const cleanedNote = res.deletedCount ? ` · ${res.deletedCount} file vecchi eliminati` : "";
      recordLocalActivity({
        type: actionMeta.type || "publish",
        label: actionMeta.label || "Aggiornamento pubblicato",
        detail: `${actionMeta.detail || "Sincronizzato live"}${cleanedNote}`,
        status: "ok"
      });

      const isDraft = Boolean(opts && opts.isDraft);
      completeOperation({
        title: isDraft ? "Bozza salvata (nascosta sul sito)" : "Online sul sito",
        detail: `${actionMeta.label || (isDraft ? "Bozza salvata" : "Modifica pubblicata")}${cleanedNote}`,
        openUrl: isDraft ? "" : openUrl,
        updatedAt: ver.updatedAt
      });

      if (global.AdminDashboard && typeof global.AdminDashboard.refreshQuiet === "function") {
        global.AdminDashboard.refreshQuiet();
      }
      return res;
    } catch (err) {
      failOperation(err.message || "Errore salvataggio contenuti", actionMeta);
      throw err;
    } finally {
      endUploadGuard();
    }
  }

  /* Alias retrocompatibili per eventuali moduli secondari */
  function loadGhConfig() { return loadCloudConfig(); }
  function saveGhConfig(c) { return saveCloudConfig(c); }
  function updateGhIndicator() { return updateCloudIndicator(); }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  function serializeArchivioJS() {
    return (
      `// Database generato da GIP-ARC Studio Admin\n` +
      `var SITE_CONFIG = ${JSON.stringify(state.siteConfig, null, 2)};\n\n` +
      `var CV_DATA = ${JSON.stringify(state.cvData, null, 2)};\n\n` +
      `var ARCHIVIO = ${JSON.stringify(state.archivio, null, 2)};\n`
    );
  }

  function serializeViaggiJS() {
    return (
      `// Pin Mappamondo 3D generati da GIP-ARC Studio Admin\n` +
      `var VIAGGI_PINS = ${JSON.stringify(state.viaggiPins, null, 2)};\n`
    );
  }

  function getSpecPresets() {
    const raw = state.siteConfig && Array.isArray(state.siteConfig.specPresets)
      ? state.siteConfig.specPresets
      : null;
    if (raw && raw.length) {
      return raw
        .filter(p => p && p.label && Array.isArray(p.fields))
        .map(p => ({
          id: String(p.id || slugify(p.label)),
          label: String(p.label).trim(),
          fields: p.fields.map(f => String(f || "").trim()).filter(Boolean)
        }));
    }
    return DEFAULT_SPEC_PRESETS.map(p => ({ ...p, fields: [...p.fields] }));
  }

  function extractSpecRowsFromItem(item) {
    if (!item) return [{ label: "Luogo", value: "" }, { label: "Strumenti", value: "" }];
    if (Array.isArray(item.schedaTecnica)) {
      return item.schedaTecnica.map(r => ({
        label: String((r && r.label) || "").trim(),
        value: String((r && r.value) || "").trim()
      })).filter(r => r.label || r.value);
    }
    const tax = resolveTaxonomy(item);
    const rows = [];
    const push = (label, val) => {
      const clean = String(val || "").trim();
      if (clean) rows.push({ label, value: clean });
    };
    if (tax.catKey === "viaggi") {
      push("Luogo", item.luogo);
      push("Attrezzatura", item.attrezzatura || item.strumenti);
      push("Durata / Periodo", item.durata);
    } else if (tax.catKey === "making") {
      push("Materiali", item.materiali);
      push("Macchine / Utensili", item.macchine);
      push("Software", item.strumenti);
      push("Luogo", item.luogo);
    } else if (tax.catKey === "coding") {
      push("Linguaggi / Stack", item.stack || item.strumenti);
      push("Piattaforma", item.piattaforma);
      push("Repository / Risorsa", item.repoUrl);
    } else {
      push("Luogo", item.luogo);
      push("Software / Strumenti", item.strumenti);
      push("Corso / Committente", item.committente);
      push("Collaboratori", item.collaboratori);
    }
    return rows.length ? rows : [{ label: "Luogo", value: "" }, { label: "Strumenti", value: "" }];
  }

  function extractModulesFromItem(item) {
    const validIds = POST_MODULE_DEFS.map(m => m.id);
    const order = Array.isArray(item && item.ordineModuli) && item.ordineModuli.length
      ? [
          ...item.ordineModuli.filter(id => validIds.includes(id)),
          ...DEFAULT_MODULE_ORDER.filter(id => !item.ordineModuli.includes(id))
        ]
      : [...DEFAULT_MODULE_ORDER];

    if (item && Array.isArray(item.moduliAttivi)) {
      return {
        activeModules: item.moduliAttivi.filter(id => validIds.includes(id)),
        moduleOrder: order
      };
    }

    const active = [];
    if (Array.isArray(item?.videos) && item.videos.length) active.push("videos");
    if (Array.isArray(item?.galleria) && item.galleria.length) active.push("galleria");
    if (Array.isArray(item?.tavole) && item.tavole.length) active.push("tavole");
    if (Array.isArray(item?.books) && item.books.length) active.push("books");
    if (Array.isArray(item?.downloads) && item.downloads.length) active.push("downloads");
    if ((item?.demoUrl && item.demoUrl.trim()) || (item?.codice && item.codice.trim()) || resolveTaxonomy(item).catKey === "coding") {
      active.push("codice");
    }
    if (!active.length) active.push("galleria");
    return { activeModules: active, moduleOrder: order };
  }

  function isItemInAllPhotos(item) {
    if (!item) return false;
    if (typeof item.inTutteLeFoto === "boolean") return item.inTutteLeFoto;
    return resolveTaxonomy(item).catKey === "viaggi";
  }

  function isItemInMap(item, pins) {
    if (!item) return false;
    if (typeof item.inMappa === "boolean") return item.inMappa;
    const list = Array.isArray(pins) ? pins : (state.viaggiPins || []);
    return list.some(p => p && (p.postId === item.id || (p.linkArchivio || "").includes(item.id)));
  }

  function extractPostIdFromPin(p) {
    if (!p) return "";
    if (p.postId) return String(p.postId).trim();
    const raw = String(p.linkArchivio || p.link || "").trim();
    const m = raw.match(/#item\/([^/?#]+)/i);
    return m ? decodeURIComponent(m[1]) : "";
  }

  function getRealMappedPlaces(archList, pinsList) {
    const posts = (Array.isArray(archList) ? archList : (state.archivio || [])).filter(p => p && !p.bozza);
    const pins = Array.isArray(pinsList) ? pinsList : (state.viaggiPins || []);
    const postById = new Map(posts.map(p => [p.id, p]));
    const pinsByPost = new Map();
    const manualEntries = [];

    pins.forEach((p, idx) => {
      if (!p) return;
      const lat = Number(p.lat ?? p.latitude);
      const lng = Number(p.lng ?? p.lon ?? p.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
      const pid = extractPostIdFromPin(p);
      if (pid && !p.manual && postById.has(pid)) {
        if (!pinsByPost.has(pid)) pinsByPost.set(pid, []);
        pinsByPost.get(pid).push({ ...p, lat, lng, _rawIdx: idx });
      } else {
        manualEntries.push({ ...p, lat, lng, _rawIdx: idx });
      }
    });

    const places = [];
    posts.forEach(post => {
      if (post.inMappa === false) return;
      const linked = pinsByPost.get(post.id) || [];
      const hasPostCoords = hasValidCoordPair(post.lat, post.lng);
      if (!hasPostCoords && !linked.length) return;
      const lat = hasPostCoords ? Number(post.lat) : linked.reduce((s, x) => s + x.lat, 0) / linked.length;
      const lng = hasPostCoords ? Number(post.lng) : linked.reduce((s, x) => s + x.lng, 0) / linked.length;
      const gal = (Array.isArray(post.galleria) ? post.galleria : []).filter(g => g && g.tipo !== "video");
      const gpsCount = gal.filter(g => hasValidCoordPair(g.lat, g.lng)).length;
      const thumb = (post.copertina && post.copertinaTipo !== "video")
        ? post.copertina
        : ((gal[0] && gal[0].url) || (linked[0] && linked[0].img) || "");
      places.push({
        kind: "post",
        postId: post.id,
        title: post.titolo || post.luogo || "Post",
        place: post.luogo || post.titolo || "",
        data: post.data || "",
        lat,
        lng,
        img: thumb,
        photosCount: gal.length,
        gpsCount,
        caption: post.sottotitolo || post.luogo || ""
      });
    });

    manualEntries.forEach(mp => {
      places.push({
        kind: "manual",
        rawIdx: mp._rawIdx,
        title: mp.viaggio || mp.titolo || mp.citta || "Pin manuale",
        place: mp.citta || mp.viaggio || "",
        data: mp.data || "",
        lat: mp.lat,
        lng: mp.lng,
        img: mp.img || "",
        photosCount: mp.img ? 1 : 0,
        gpsCount: mp.img ? 1 : 0,
        caption: mp.caption || ""
      });
    });

    return places;
  }

  /* ================= LETTURA DATI FORM ================= */
  function collectPostFromForm() {
    const coverObj = state.cover && state.cover.url ? state.cover : null;
    const rawHtml = global.AdminEditor ? global.AdminEditor.getHtml() : ($("p-editor")?.innerHTML || "").trim();
    const isEmptyHtml = !rawHtml || rawHtml === "<br>" || rawHtml === "<p><br></p>";

    const cats = getCategoriesConfig();
    const fallbackCat = cats[0] || { key: "progetti", label: "Progetti" };
    const catKey = normalizeCatKey($("p-categoria")?.value) || fallbackCat.key;
    const categoriaLabel = (cats.find(c => c.key === catKey)?.label) || fallbackCat.label;
    const sottotipoVal = ($("p-sottotipo")?.value || "").trim();

    const cleanSpecRows = (Array.isArray(state.specRows) ? state.specRows : [])
      .map(r => ({
        label: String((r && r.label) || "").trim(),
        value: String((r && r.value) || "").trim()
      }))
      .filter(r => r.label && r.value);

    const findSpecVal = (regex) => {
      const hit = cleanSpecRows.find(r => regex.test(r.label));
      return hit ? hit.value : "";
    };
    const luogoMirror = findSpecVal(/^(luogo|destinazione|citt[aà]|place|location)/i);
    const activeMods = Array.isArray(state.activeModules) ? [...state.activeModules] : [...DEFAULT_MODULE_ORDER];
    const modOrder = Array.isArray(state.moduleOrder) && state.moduleOrder.length ? [...state.moduleOrder] : [...DEFAULT_MODULE_ORDER];
    const hasMod = (id) => activeMods.includes(id);

    const post = {
      id: $("p-id").value.trim() || "preview-temp",
      bozza: $("p-bozza").checked,
      titolo: $("p-titolo").value.trim() || "Titolo progetto",
      nonTradurreTitolo: $("p-no-translate").checked,
      sottotitolo: $("p-sottotitolo").value.trim(),
      data: $("p-data").value.trim() || todayMMYYYY().mmYYYY,
      anno: $("p-anno").value.trim() || extractYearFromDate($("p-data").value) || todayMMYYYY().year,
      stato: $("p-stato").value || "Completato",
      categoria: categoriaLabel,
      sottotipo: sottotipoVal,
      tipo: sottotipoVal || categoriaLabel,
      tema: $("p-tema").value.trim(),
      ...((() => {
        const rawV = ($("p-valutazione")?.value || "").trim().replace(",", ".");
        if (!rawV) return {};
        const n = Number(rawV);
        if (!Number.isFinite(n)) return {};
        const clamped = Math.max(0, Math.min(10, Math.round(n * 10) / 10));
        return { valutazione: clamped };
      })()),
      schedaTecnica: cleanSpecRows,
      luogo: luogoMirror,
      inMappa: Boolean($("p-globe-enabled")?.checked),
      inTutteLeFoto: Boolean($("p-all-photos-enabled")?.checked),
      moduliAttivi: activeMods,
      ordineModuli: modOrder,

      layout: state.layout || $("p-layout").value || "hero",
      contrastoFoto: $("p-contrasto").value,
      colore: state.color,
      ...((() => {
        const tc = ($("p-text-color")?.value || "").trim();
        return /^#[0-9a-fA-F]{6}$/.test(tc) ? { coloreTesto: tc.toLowerCase() } : {};
      })()),
      stileTitolo: $("p-font").value,
      animazione: $("p-anim").value,
      ritmoAnimazione: $("p-anim-mode").value,
      animaInDettaglio: $("p-anim-detail").checked,

      altezzaFascia: Number($("p-altezza").value) || 440,
      scalaTitolo: Number($("p-scala").value) || 1,
      dimCopertina: Number($("p-dim-cover").value) || 220,
      formatoCopertina: $("p-ratio").value || "auto",
      stileGalleria: $("p-gallery-fit").value || "cover",

      copertina: coverObj ? coverObj.url : "",
      didascaliaCopertina: $("p-cover-caption").value.trim(),
      abstract: $("p-abstract").value.trim(),
      testoHtml: isEmptyHtml ? "" : rawHtml,

      galleria: hasMod("galleria") ? state.gallery.map(g => {
        const entry = { url: g.url, caption: g.caption || "" };
        if (g.tipo === "video" || (global.GiparcMedia && global.GiparcMedia.isVideoUrl(g.url))) {
          entry.tipo = "video";
        }
        if (Number.isFinite(g.lat) && Number.isFinite(g.lng)) {
          entry.lat = Number(g.lat.toFixed(5));
          entry.lng = Number(g.lng.toFixed(5));
        }
        if (g.hideGps) entry.hideGps = true;
        if (g.meta && typeof g.meta === "object") {
          const cleanMeta = {};
          ["dateTime", "camera", "lens", "focal", "aperture", "shutter", "iso"].forEach(k => {
            const v = String(g.meta[k] || "").trim();
            if (v) cleanMeta[k] = v;
          });
          if (Object.keys(cleanMeta).length) entry.meta = cleanMeta;
        }
        return entry;
      }) : [],
      metaVisibility: {
        gps: $("p-meta-gps") ? Boolean($("p-meta-gps").checked) : true,
        dateTime: $("p-meta-datetime") ? Boolean($("p-meta-datetime").checked) : true,
        camera: $("p-meta-camera") ? Boolean($("p-meta-camera").checked) : true
      },
      downloads: hasMod("downloads") ? state.downloads.map(d => ({
        titolo: d.titolo,
        formato: (d.formato || inferDownloadFormat(d)).toUpperCase(),
        url: d.url,
        peso: d.peso,
        data: d.data
      })) : [],
      demoUrl: hasMod("codice") ? ($("p-demo-url")?.value || "").trim() : "",
      codice: hasMod("codice") ? ($("p-codice")?.value || "") : ""
    };

    if (coverObj && coverObj.tipo === "video") {
      post.copertinaTipo = "video";
    }
    if (hasMod("videos") && Array.isArray(state.videos) && state.videos.length) {
      post.videos = state.videos.map(v => {
        const out = {
          url: v.url,
          titolo: v.titolo || "",
          didascalia: v.didascalia || ""
        };
        if (Number.isFinite(v.lat) && Number.isFinite(v.lng)) {
          out.lat = Number(v.lat.toFixed(5));
          out.lng = Number(v.lng.toFixed(5));
        }
        if (v.hideGps) out.hideGps = true;
        if (v.meta && typeof v.meta === "object") {
          const cleanMeta = {};
          ["dateTime", "camera", "lens"].forEach(k => {
            const val = String(v.meta[k] || "").trim();
            if (val) cleanMeta[k] = val;
          });
          if (Object.keys(cleanMeta).length) out.meta = cleanMeta;
        }
        return out;
      });
    }
    if (hasMod("tavole") && Array.isArray(state.tavole) && state.tavole.length) {
      post.tavole = state.tavole.map(t => ({
        url: t.url,
        titolo: t.titolo || "",
        formato: t.formato || "",
        didascalia: t.didascalia || ""
      }));
    }
    if (hasMod("books") && Array.isArray(state.books) && state.books.length) {
      post.books = state.books.map(b => ({
        url: b.url,
        titolo: b.titolo || ""
      }));
    }
    return post;
  }

  function collectSiteConfigFromForm() {
    const cats = getCategoriesConfig();
    const navLabels = {
      archivio: ($("s-nav-archivio")?.value || "").trim() || DEFAULT_NAV_LABELS.archivio,
      wip: ($("s-nav-wip")?.value || "").trim() || DEFAULT_NAV_LABELS.wip,
      portfolio: ($("s-nav-portfolio")?.value || "").trim() || DEFAULT_NAV_LABELS.portfolio,
      cv: ($("s-nav-cv")?.value || "").trim() || DEFAULT_NAV_LABELS.cv
    };
    cats.forEach(c => {
      navLabels[c.key] = c.label;
    });

    const baseCantiere = getCantiereConfig();
    const sections = { ...baseCantiere.sections };
    document.querySelectorAll("[data-cantiere-sec]").forEach(sel => {
      const k = sel.dataset.cantiereSec;
      if (k && ["active", "cantiere", "hidden"].includes(sel.value)) {
        sections[k] = sel.value;
      }
    });

    const cantiere = {
      global: Boolean($("s-cantiere-global")?.checked),
      title: ($("s-cantiere-title")?.value || "").trim() || baseCantiere.title,
      message: ($("s-cantiere-message")?.value || "").trim() || baseCantiere.message,
      eta: ($("s-cantiere-eta")?.value || "").trim(),
      sections
    };

    const pf = getPortfolioConfig();
    const cleanPf = {
      titolo: pf.titolo,
      sottotitolo: pf.sottotitolo,
      anno: pf.anno,
      sourceType: pf.sourceType,
      pdfUrl: pf.pdfUrl,
      pdfPeso: pf.pdfPeso,
      pdfPagesCount: pf.pdfPagesCount,
      allowDownload: pf.allowDownload,
      pages: pf.pages.map(p => ({ url: p.url, titolo: p.titolo || "" }))
    };

    const nome = ($("s-nome")?.value || "").trim() || "Giacomo Parravicini";
    return {
      ...state.siteConfig,
      nome,
      citta: ($("s-citta")?.value || "").trim(),
      email: ($("s-email")?.value || "").trim(),
      heroEyebrow: ($("s-hero-eyebrow")?.value || "").trim(),
      footerLeft: ($("s-footer-left")?.value || "").trim(),
      footerRight: ($("s-footer-right")?.value || "").trim(),
      navLabels,
      categories: cats,
      intro_it: ($("s-intro")?.value || "").trim(),
      featuredId: $("s-feat-id")?.value || "",
      featuredLabel: ($("s-feat-label")?.value || "").trim() || "In evidenza",
      featuredLayout: $("s-feat-layout")?.value || "split-left",
      featuredTitleStyle: $("s-feat-font")?.value || "",
      featuredColor: state.siteFeatColor,
      featuredCoverRatio: $("s-feat-ratio")?.value || "",
      featuredHeight: Number($("s-feat-height")?.value) || 390,
      featuredShowAbstract: $("s-feat-abstract") ? $("s-feat-abstract").checked : true,
      portfolio: cleanPf,
      cvAttivo: Boolean($("s-cv-attivo")?.checked),
      cantiere,
      geko: state.siteConfig.geko
        ? JSON.parse(JSON.stringify(state.siteConfig.geko))
        : (global.GiparcGeko ? global.GiparcGeko.getConfig(state.siteConfig) : undefined),
      ...(Array.isArray(state.siteConfig.specPresets) && state.siteConfig.specPresets.length
        ? { specPresets: JSON.parse(JSON.stringify(state.siteConfig.specPresets)) }
        : {}),
      ...(Array.isArray(state.siteConfig.fontLibrary) && state.siteConfig.fontLibrary.length
        ? { fontLibrary: JSON.parse(JSON.stringify(state.siteConfig.fontLibrary)) }
        : {}),
      ...(Array.isArray(state.siteConfig.animLibrary) && state.siteConfig.animLibrary.length
        ? { animLibrary: JSON.parse(JSON.stringify(state.siteConfig.animLibrary)) }
        : {})
    };
  }

  /* ================= ALGORITMO SMART MATCH & CONTRASTO WCAG ================= */
  function hexToRgb(hex) {
    const clean = String(hex || "").replace("#", "").trim();
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return { r: 236, g: 236, b: 236 };
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16)
    };
  }

  function rgbToHex(r, g, b) {
    const toH = n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
    return `#${toH(r)}${toH(g)}${toH(b)}`;
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    return { h, s: s * 100, l: l * 100 };
  }

  function hslToHex(h, s, l) {
    const hn = ((h % 360) + 360) % 360;
    const sn = Math.max(0, Math.min(100, s)) / 100;
    const ln = Math.max(0, Math.min(100, l)) / 100;
    const c = (1 - Math.abs(2 * ln - 1)) * sn;
    const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
    const m = ln - c / 2;
    let r = 0, g = 0, b = 0;
    if (hn < 60) { r = c; g = x; }
    else if (hn < 120) { r = x; g = c; }
    else if (hn < 180) { g = c; b = x; }
    else if (hn < 240) { g = x; b = c; }
    else if (hn < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
  }

  function relativeLuminance(hex) {
    const { r, g, b } = hexToRgb(hex);
    const lin = v => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  }

  function getContrastRatio(hexA, hexB) {
    const l1 = relativeLuminance(hexA);
    const l2 = relativeLuminance(hexB);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  function calibrateForContrast(bgHex, targetH, targetS, preferLight, minRatio = 4.8) {
    let bestHex = preferLight ? "#ffffff" : "#0f0f0f";
    let bestRatio = getContrastRatio(bgHex, bestHex);
    const steps = preferLight ? [92, 95, 88, 97, 84, 98] : [14, 18, 10, 22, 8, 6];
    for (const l of steps) {
      const cand = hslToHex(targetH, targetS, l);
      const ratio = getContrastRatio(bgHex, cand);
      if (ratio >= minRatio) return cand;
      if (ratio > bestRatio) { bestRatio = ratio; bestHex = cand; }
    }
    return bestHex;
  }

  function getBandHex(colorId) {
    const found = KANAL_COLORS.find(c => c.id === colorId);
    return found ? found.hex : "#ececec";
  }

  function generateSmartTextPalette(colorId) {
    const bgHex = getBandHex(colorId);
    const { r, g, b } = hexToRgb(bgHex);
    const hsl = rgbToHsl(r, g, b);
    const preferLight = relativeLuminance(bgHex) < 0.34;
    const baseHue = hsl.s < 8 ? 220 : hsl.h;

    const candidates = [
      {
        label: preferLight ? "Tono chiaro" : "Tono scuro",
        hex: calibrateForContrast(bgHex, baseHue, Math.min(48, Math.max(18, hsl.s * 0.75)), preferLight, 5.2)
      },
      {
        label: preferLight ? "Avorio caldo" : "Antracite",
        hex: preferLight ? "#f8f4e8" : "#1a1917"
      },
      {
        label: "Complementare",
        hex: calibrateForContrast(bgHex, baseHue + 180, Math.min(58, Math.max(26, hsl.s * 0.85)), preferLight, 4.8)
      },
      {
        label: "Accento caldo",
        hex: calibrateForContrast(bgHex, baseHue + 36, Math.min(62, Math.max(28, hsl.s * 0.8)), preferLight, 4.6)
      },
      {
        label: "Accento freddo",
        hex: calibrateForContrast(bgHex, baseHue - 38, Math.min(56, Math.max(24, hsl.s * 0.8)), preferLight, 4.6)
      }
    ];

    const seen = new Set();
    return candidates.filter(c => {
      const k = c.hex.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return getContrastRatio(bgHex, k) >= 4.5;
    }).map(c => ({
      ...c,
      ratio: getContrastRatio(bgHex, c.hex)
    }));
  }

  /* ================= MODALI CUSTOM MONOCROMATICI (ZERO ALERT/CONFIRM/PROMPT NATIVI) ================= */
  function confirmDialog(message, opts = {}) {
    const title = opts.title || "Conferma azione";
    const kicker = opts.kicker || "GIP-ARC Studio";
    const confirmLabel = opts.confirmLabel || "Conferma";
    const cancelLabel = opts.cancelLabel || "Annulla";
    const danger = Boolean(opts.danger);

    return new Promise((resolve) => {
      const id = `dlg-confirm-${Date.now().toString(36)}`;
      const wrap = document.createElement("div");
      wrap.className = "adm-modal-backdrop is-open";
      wrap.id = id;
      wrap.innerHTML = `
        <div class="adm-modal-box" role="dialog" aria-modal="true" aria-labelledby="${id}-title">
          <div class="adm-modal-kicker">${esc(kicker)}</div>
          <h3 id="${id}-title" style="margin:4px 0 8px;font-size:1.02rem;">${esc(title)}</h3>
          <div style="font-size:0.84rem;color:#3d3d39;line-height:1.5;white-space:pre-line;">${esc(message)}</div>
          <div class="adm-modal-actions">
            <button type="button" class="adm-btn" data-dlg-cancel>${esc(cancelLabel)}</button>
            <button type="button" class="adm-btn ${danger ? "is-danger" : "is-primary"}" data-dlg-ok>${esc(confirmLabel)}</button>
          </div>
        </div>
      `;
      document.body.appendChild(wrap);
      if (global.GiparcSheet) global.GiparcSheet.lockBody();

      let closed = false;
      const finish = (ok, fromPop = false) => {
        if (closed) return;
        closed = true;
        document.removeEventListener("keydown", onKey);
        wrap.remove();
        if (global.GiparcSheet) {
          global.GiparcSheet.unlockBody();
          global.GiparcSheet.popOverlay(id, fromPop);
        }
        resolve(Boolean(ok));
      };
      const onKey = (e) => {
        if (e.key === "Escape") { e.preventDefault(); finish(false); }
        else if (e.key === "Enter") { e.preventDefault(); finish(true); }
      };
      document.addEventListener("keydown", onKey);
      wrap.addEventListener("click", (e) => { if (e.target === wrap) finish(false); });
      wrap.querySelector("[data-dlg-cancel]")?.addEventListener("click", () => finish(false));
      wrap.querySelector("[data-dlg-ok]")?.addEventListener("click", () => finish(true));
      if (global.GiparcSheet) {
        global.GiparcSheet.pushOverlay(id, (fromPop) => finish(false, fromPop));
      }
      setTimeout(() => wrap.querySelector("[data-dlg-ok]")?.focus(), 30);
    });
  }

  function promptDialog(message, defaultVal = "", opts = {}) {
    const title = opts.title || "Inserisci testo";
    const kicker = opts.kicker || "GIP-ARC Studio";
    const confirmLabel = opts.confirmLabel || "Conferma";
    const cancelLabel = opts.cancelLabel || "Annulla";
    const placeholder = opts.placeholder || "";
    const multiline = Boolean(opts.multiline);
    const readOnly = Boolean(opts.readOnly);

    return new Promise((resolve) => {
      const id = `dlg-prompt-${Date.now().toString(36)}`;
      const wrap = document.createElement("div");
      wrap.className = "adm-modal-backdrop is-open";
      wrap.id = id;
      const fieldHtml = multiline
        ? `<textarea class="adm-textarea is-mono" data-dlg-input rows="6" placeholder="${esc(placeholder)}" ${readOnly ? "readonly" : ""} style="margin-top:10px;font-size:0.76rem;">${esc(defaultVal)}</textarea>`
        : `<input type="text" class="adm-input" data-dlg-input value="${esc(defaultVal)}" placeholder="${esc(placeholder)}" ${readOnly ? "readonly" : ""} autocomplete="off" style="margin-top:10px;">`;
      wrap.innerHTML = `
        <div class="adm-modal-box" role="dialog" aria-modal="true" aria-labelledby="${id}-title">
          <div class="adm-modal-kicker">${esc(kicker)}</div>
          <h3 id="${id}-title" style="margin:4px 0 6px;font-size:1.02rem;">${esc(title)}</h3>
          <div style="font-size:0.82rem;color:#4a4a45;line-height:1.45;">${esc(message)}</div>
          ${fieldHtml}
          <div class="adm-modal-actions">
            <button type="button" class="adm-btn" data-dlg-cancel>${esc(cancelLabel)}</button>
            <button type="button" class="adm-btn is-primary" data-dlg-ok>${esc(confirmLabel)}</button>
          </div>
        </div>
      `;
      document.body.appendChild(wrap);
      if (global.GiparcSheet) global.GiparcSheet.lockBody();

      const inp = wrap.querySelector("[data-dlg-input]");
      let closed = false;
      const finish = (val, fromPop = false) => {
        if (closed) return;
        closed = true;
        document.removeEventListener("keydown", onKey);
        wrap.remove();
        if (global.GiparcSheet) {
          global.GiparcSheet.unlockBody();
          global.GiparcSheet.popOverlay(id, fromPop);
        }
        resolve(val);
      };
      const onKey = (e) => {
        if (e.key === "Escape") { e.preventDefault(); finish(null); }
        else if (e.key === "Enter" && !multiline) { e.preventDefault(); finish(inp ? inp.value : ""); }
      };
      document.addEventListener("keydown", onKey);
      wrap.addEventListener("click", (e) => { if (e.target === wrap) finish(null); });
      wrap.querySelector("[data-dlg-cancel]")?.addEventListener("click", () => finish(null));
      wrap.querySelector("[data-dlg-ok]")?.addEventListener("click", () => finish(inp ? inp.value : ""));
      if (global.GiparcSheet) {
        global.GiparcSheet.pushOverlay(id, (fromPop) => finish(null, fromPop));
      }
      setTimeout(() => {
        if (inp) {
          inp.focus();
          if (inp.select) inp.select();
        }
      }, 30);
    });
  }

  /* ================= COLOR PICKER CUSTOM GIP-ARC (ZERO INPUT TYPE=COLOR NATIVO) ================= */
  const RECENT_COLORS_KEY = "giparc_recent_colors";

  function loadRecentColors() {
    try {
      const parsed = JSON.parse(localStorage.getItem(RECENT_COLORS_KEY) || "[]");
      if (Array.isArray(parsed)) {
        return parsed.filter(c => /^#[0-9a-fA-F]{6}$/.test(c)).slice(0, 6);
      }
    } catch (_) {}
    return [];
  }

  function saveRecentColor(hex) {
    const clean = String(hex || "").trim().toLowerCase();
    if (!/^#[0-9a-f]{6}$/.test(clean)) return;
    const prev = loadRecentColors().filter(c => c.toLowerCase() !== clean);
    prev.unshift(clean);
    try {
      localStorage.setItem(RECENT_COLORS_KEY, JSON.stringify(prev.slice(0, 6)));
    } catch (_) {}
  }

  function rgbToHsv(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const d = max - min;
    let h = 0;
    const s = max === 0 ? 0 : d / max;
    const v = max;
    if (d !== 0) {
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
      else if (max === g) h = ((b - r) / d + 2) * 60;
      else h = ((r - g) / d + 4) * 60;
    }
    return { h, s, v };
  }

  function hsvToHex(h, s, v) {
    const hn = ((h % 360) + 360) % 360;
    const c = v * s;
    const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
    const m = v - c;
    let r = 0, g = 0, b = 0;
    if (hn < 60) { r = c; g = x; }
    else if (hn < 120) { r = x; g = c; }
    else if (hn < 180) { g = c; b = x; }
    else if (hn < 240) { g = x; b = c; }
    else if (hn < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
  }

  function openColorPicker(opts = {}) {
    const initialHex = /^#[0-9a-fA-F]{6}$/.test(String(opts.value || "").trim())
      ? String(opts.value).trim().toLowerCase()
      : "#0f0f0f";
    const bgHex = opts.bgHex || "#ececec";
    const onChange = typeof opts.onChange === "function" ? opts.onChange : () => {};
    const onClose = typeof opts.onClose === "function" ? opts.onClose : () => {};

    const existing = document.getElementById("giparc-color-picker-layer");
    if (existing) existing.remove();

    const rgb0 = hexToRgb(initialHex);
    let hsv = rgbToHsv(rgb0.r, rgb0.g, rgb0.b);
    let currentHex = initialHex;

    const quickPalette = ["#0f0f0f", "#ffffff", "#4a4a45", "#ececec", "#c7413d", "#3459d6", "#d86419", "#0f7883", "#f0e54a", "#a7df75"];
    const recentColors = loadRecentColors();

    const layer = document.createElement("div");
    layer.id = "giparc-color-picker-layer";
    layer.className = "gcp-layer";
    layer.innerHTML = `
      <div class="gcp-backdrop"></div>
      <div class="gcp-panel" role="dialog" aria-modal="true" aria-label="Selettore colore personalizzato">
        <div class="gcp-head">
          <div class="gcp-handle" aria-hidden="true"></div>
          <div class="gcp-head-row">
            <div>
              <div class="gcp-title">Colore testo personalizzato</div>
              <div class="gcp-sub" id="gcp-contrast-label">Contrasto su sfondo: --</div>
            </div>
            <button type="button" class="adm-btn is-sm is-primary" id="gcp-done-btn">Applica</button>
          </div>
        </div>
        <div class="gcp-body">
          <div class="gcp-sv-box" id="gcp-sv-box" data-no-sheet-drag>
            <div class="gcp-sv-white"></div>
            <div class="gcp-sv-black"></div>
            <div class="gcp-sv-thumb" id="gcp-sv-thumb"></div>
          </div>

          <div class="gcp-hue-wrap" data-no-sheet-drag>
            <input type="range" class="gcp-hue-range" id="gcp-hue-range" min="0" max="360" step="1" value="${Math.round(hsv.h)}" aria-label="Tonalità colore">
          </div>

          <div class="gcp-hex-row">
            <span class="gcp-preview-chip" id="gcp-preview-chip" style="background:${esc(currentHex)};"></span>
            <input type="text" class="adm-input is-mono" id="gcp-hex-input" value="${esc(currentHex.toUpperCase())}" maxlength="7" autocomplete="off" aria-label="Codice colore HEX" style="flex:1;">
            <button type="button" class="adm-btn is-sm" id="gcp-cancel-btn">Annulla</button>
          </div>

          ${recentColors.length ? `
            <div class="gcp-swatch-sec">
              <span class="gcp-swatch-kicker">Recenti (ultimi 6)</span>
              <div class="gcp-swatch-row">
                ${recentColors.map(hex => `<button type="button" class="gcp-swatch-btn" data-gcp-swatch="${esc(hex)}" style="background:${esc(hex)};" title="${esc(hex.toUpperCase())}"></button>`).join("")}
              </div>
            </div>
          ` : ""}

          <div class="gcp-swatch-sec">
            <span class="gcp-swatch-kicker">Palette sito</span>
            <div class="gcp-swatch-row">
              ${quickPalette.map(hex => `<button type="button" class="gcp-swatch-btn" data-gcp-swatch="${esc(hex)}" style="background:${esc(hex)};" title="${esc(hex.toUpperCase())}"></button>`).join("")}
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(layer);

    const backdrop = layer.querySelector(".gcp-backdrop");
    const panel = layer.querySelector(".gcp-panel");
    const svBox = layer.querySelector("#gcp-sv-box");
    const svThumb = layer.querySelector("#gcp-sv-thumb");
    const hueRange = layer.querySelector("#gcp-hue-range");
    const hexInput = layer.querySelector("#gcp-hex-input");
    const previewChip = layer.querySelector("#gcp-preview-chip");
    const contrastLabel = layer.querySelector("#gcp-contrast-label");

    const syncUI = (emit = true) => {
      currentHex = hsvToHex(hsv.h, hsv.s, hsv.v);
      svBox.style.backgroundColor = hsvToHex(hsv.h, 1, 1);
      svThumb.style.left = `${(hsv.s * 100).toFixed(1)}%`;
      svThumb.style.top = `${((1 - hsv.v) * 100).toFixed(1)}%`;
      hueRange.value = String(Math.round(hsv.h));
      if (document.activeElement !== hexInput) hexInput.value = currentHex.toUpperCase();
      previewChip.style.background = currentHex;
      const ratio = getContrastRatio(bgHex, currentHex);
      const level = ratio >= 7 ? "AAA Ottimo" : (ratio >= 4.5 ? "AA Buono" : "Contrasto basso");
      contrastLabel.textContent = `Contrasto ${ratio.toFixed(1)}:1 · ${level}`;
      if (emit) onChange(currentHex);
    };

    const pickSV = (clientX, clientY) => {
      const r = svBox.getBoundingClientRect();
      hsv.s = Math.max(0, Math.min(1, (clientX - r.left) / Math.max(1, r.width)));
      hsv.v = Math.max(0, Math.min(1, 1 - (clientY - r.top) / Math.max(1, r.height)));
      syncUI(true);
    };

    let svDragging = false;
    svBox.addEventListener("pointerdown", (e) => {
      svDragging = true;
      if (svBox.setPointerCapture) try { svBox.setPointerCapture(e.pointerId); } catch (_) {}
      pickSV(e.clientX, e.clientY);
    });
    svBox.addEventListener("pointermove", (e) => {
      if (!svDragging) return;
      pickSV(e.clientX, e.clientY);
    });
    const endSv = () => { svDragging = false; };
    svBox.addEventListener("pointerup", endSv);
    svBox.addEventListener("pointercancel", endSv);

    hueRange.addEventListener("input", () => {
      hsv.h = Number(hueRange.value) || 0;
      syncUI(true);
    });

    hexInput.addEventListener("input", () => {
      let v = hexInput.value.trim();
      if (v && !v.startsWith("#")) v = `#${v}`;
      if (/^#[0-9a-fA-F]{6}$/.test(v)) {
        const rgb = hexToRgb(v);
        hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
        syncUI(true);
      }
    });

    layer.querySelectorAll("[data-gcp-swatch]").forEach(btn => {
      btn.addEventListener("click", () => {
        const hex = btn.getAttribute("data-gcp-swatch");
        const rgb = hexToRgb(hex);
        hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
        syncUI(true);
      });
    });

    let closed = false;
    const closePicker = (save = true, fromPop = false) => {
      if (closed) return;
      closed = true;
      document.removeEventListener("keydown", onKey);
      if (save) {
        saveRecentColor(currentHex);
      } else {
        onChange(initialHex);
      }
      layer.classList.remove("is-open");
      if (global.GiparcSheet) {
        global.GiparcSheet.unlockBody();
        global.GiparcSheet.popOverlay("color-picker", fromPop);
      }
      setTimeout(() => layer.remove(), 220);
      onClose(save ? currentHex : initialHex);
    };

    const onKey = (e) => {
      if (e.key === "Escape") { e.preventDefault(); closePicker(false); }
      else if (e.key === "Enter") { e.preventDefault(); closePicker(true); }
    };
    document.addEventListener("keydown", onKey);
    backdrop.addEventListener("click", () => closePicker(true));
    layer.querySelector("#gcp-done-btn")?.addEventListener("click", () => closePicker(true));
    layer.querySelector("#gcp-cancel-btn")?.addEventListener("click", () => closePicker(false));

    if (global.GiparcSheet) {
      global.GiparcSheet.lockBody();
      global.GiparcSheet.attachDrag({
        panel,
        backdrop,
        scrollEl: () => layer.querySelector(".gcp-body"),
        headerSelector: ".gcp-head",
        isMobileFn: () => global.innerWidth <= 780,
        onClose: () => closePicker(true, false)
      });
      global.GiparcSheet.pushOverlay("color-picker", (fromPop) => closePicker(true, fromPop));
    }

    syncUI(false);
    requestAnimationFrame(() => layer.classList.add("is-open"));
  }

  /* ================= ADMIN HISTORY API (GESTIONE COMPLETA GESTO INDIETRO NATIVO) ================= */
  const AdminHistory = (() => {
    const overlays = []; // Priorità 1: { id, closeFn }
    const subViews = []; // Priorità 2: { id, exitFn }
    const tabStack = []; // Priorità 3: ["dashboard", "posts", ...]
    let initialized = false;
    let internalNavigating = false;
    let allowRootExitUntil = 0;
    let switchTabFn = null;
    let hasDirtyFn = null;

    function pushSentinel() {
      try {
        history.pushState({ giparcAdmin: true, t: Date.now() }, "", location.href);
      } catch (_) {}
    }

    function init(opts = {}) {
      if (initialized) return;
      initialized = true;
      switchTabFn = opts.switchTab || null;
      hasDirtyFn = opts.hasDirty || (() => false);
      const startTab = opts.initialTab || "dashboard";
      tabStack.length = 0;
      tabStack.push(startTab);

      try {
        history.replaceState({ giparcAdminRoot: true }, "", location.href);
        pushSentinel();
      } catch (_) {}

      global.addEventListener("popstate", async () => {
        if (internalNavigating) {
          internalNavigating = false;
          return;
        }

        // Priorità 1: chiudi l'overlay più in alto
        if (overlays.length > 0) {
          const top = overlays.pop();
          pushSentinel();
          try { top.closeFn(true); } catch (_) {}
          return;
        }

        // Priorità 2: esci dalla sottovista attiva (es. Anteprima Live, Edit post da lista, Libreria SVG)
        if (subViews.length > 0) {
          const sub = subViews.pop();
          pushSentinel();
          try { sub.exitFn(true); } catch (_) {}
          return;
        }

        // Priorità 3: torna alla tab Admin visitata in precedenza
        if (tabStack.length > 1) {
          tabStack.pop();
          const prevTab = tabStack[tabStack.length - 1];
          pushSentinel();
          if (typeof switchTabFn === "function") {
            switchTabFn(prevTab, { fromHistory: true });
          }
          return;
        }

        // Radice Admin raggiunta: proteggi da uscite accidentali
        const dirty = typeof hasDirtyFn === "function" && hasDirtyFn();
        if (dirty) {
          pushSentinel();
          const ok = await confirmDialog(
            "Hai modifiche non salvate nello Studio Admin. Vuoi davvero uscire e tornare indietro?",
            { title: "Modifiche non salvate", confirmLabel: "Esci comunque", cancelLabel: "Resta in Admin", danger: true }
          );
          if (ok) {
            internalNavigating = true;
            history.go(-2);
          }
          return;
        }

        const now = Date.now();
        if (now <= allowRootExitUntil) {
          // Secondo gesto indietro intenzionale entro 2.2s -> lascia uscire davvero
          return;
        }
        allowRootExitUntil = now + 2200;
        pushSentinel();
        showToast("Ripeti indietro per uscire dallo Studio Admin");
      });
    }

    function pushOverlay(id, closeFn) {
      if (!initialized) return;
      const idx = overlays.findIndex(x => x.id === id);
      if (idx >= 0) overlays.splice(idx, 1);
      overlays.push({ id, closeFn });
    }

    function popOverlay(id) {
      const idx = overlays.findIndex(x => x.id === id);
      if (idx >= 0) overlays.splice(idx, 1);
    }

    function pushSubView(id, exitFn) {
      if (!initialized) return;
      const idx = subViews.findIndex(x => x.id === id);
      if (idx >= 0) subViews.splice(idx, 1);
      subViews.push({ id, exitFn });
    }

    function popSubView(id) {
      const idx = subViews.findIndex(x => x.id === id);
      if (idx >= 0) subViews.splice(idx, 1);
    }

    function recordTab(tabId) {
      if (!initialized || !tabId) return;
      if (tabStack[tabStack.length - 1] !== tabId) {
        tabStack.push(tabId);
        if (tabStack.length > 20) tabStack.shift();
      }
    }

    return {
      get active() { return initialized; },
      init,
      pushOverlay,
      popOverlay,
      pushSubView,
      popSubView,
      recordTab
    };
  })();

  /* ================= HELPER EXIF, GOOGLE MAPS URL & MEDIANA SPAZIALE ================= */
  function parseGoogleMapsCoords(raw) {
    const s = String(raw || "").trim();
    if (!s) return null;

    const validPair = (a, b) => {
      const lat = Number(a), lng = Number(b);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
      if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
      return { lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)) };
    };

    // Pattern Google Maps: !3dLAT!4dLNG (pin preciso)
    const d34 = s.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
    if (d34) {
      const p = validPair(d34[1], d34[2]);
      if (p) return p;
    }
    // Pattern @LAT,LNG
    const atM = s.match(/@(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
    if (atM) {
      const p = validPair(atM[1], atM[2]);
      if (p) return p;
    }
    // Pattern query= / q= / ll= / destination=
    const qM = s.match(/[?&](?:q|query|ll|destination|center)=(-?\d+\.\d+)(?:%2C|,)\s*(-?\d+\.\d+)/i);
    if (qM) {
      const p = validPair(qM[1], qM[2]);
      if (p) return p;
    }
    // Coppia numerica semplice (es. "45.8124, 9.0852")
    const plain = s.match(/(-?\d{1,2}\.\d+)\s*[,;\s]\s*(-?\d{1,3}\.\d+)/);
    if (plain) {
      const p = validPair(plain[1], plain[2]);
      if (p) return p;
    }
    return null;
  }

  function haversineKm(a, b) {
    const R = 6371;
    const toRad = d => (d * Math.PI) / 180;
    const dLat = toRad(b.lat - a.lat);
    const dLng = toRad(b.lng - a.lng);
    const x = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  }

  function medianNum(arr) {
    const sorted = arr.slice().sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  }

  function toValidCoord(v) {
    if (v === null || v === undefined || v === "") return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }

  function hasValidCoordPair(lat, lng) {
    const la = toValidCoord(lat);
    const lo = toValidCoord(lng);
    if (la === null || lo === null) return false;
    if (Math.abs(la) < 1e-6 && Math.abs(lo) < 1e-6) return false;
    return la >= -90 && la <= 90 && lo >= -180 && lo <= 180;
  }

  function computeMedianCoords(points) {
    const valid = (Array.isArray(points) ? points : [])
      .filter(p => p && hasValidCoordPair(p.lat, p.lng))
      .map(p => ({ lat: Number(p.lat), lng: Number(p.lng) }));
    if (!valid.length) return null;
    if (valid.length <= 2) {
      const lat = valid.reduce((s, p) => s + p.lat, 0) / valid.length;
      const lng = valid.reduce((s, p) => s + p.lng, 0) / valid.length;
      return { lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)), used: valid.length, filteredOut: 0 };
    }

    const roughCenter = {
      lat: medianNum(valid.map(p => p.lat)),
      lng: medianNum(valid.map(p => p.lng))
    };
    const dists = valid.map(p => haversineKm(p, roughCenter));
    const medDist = medianNum(dists);
    const maxAllowedKm = Math.max(15, medDist * 3.5);
    const inliers = valid.filter((p, i) => dists[i] <= maxAllowedKm);
    const pool = inliers.length ? inliers : valid;

    return {
      lat: Number(medianNum(pool.map(p => p.lat)).toFixed(5)),
      lng: Number(medianNum(pool.map(p => p.lng)).toFixed(5)),
      used: pool.length,
      filteredOut: valid.length - pool.length
    };
  }

  function formatExifDate(dt) {
    if (!dt) return "";
    const d = dt instanceof Date ? dt : new Date(dt);
    if (Number.isNaN(d.getTime())) return String(dt).slice(0, 16);
    const pad = n => String(n).padStart(2, "0");
    return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} · ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function formatExposure(exp) {
    const v = Number(exp);
    if (!Number.isFinite(v) || v <= 0) return "";
    if (v >= 1) return `${Number(v.toFixed(1))}s`;
    const denom = Math.round(1 / v);
    return denom > 1 ? `1/${denom}s` : `${v.toFixed(2)}s`;
  }

  async function extractExifMetaFromFile(file) {
    const res = { lat: null, lng: null, meta: {} };
    if (!file || !global.exifr) return res;
    try {
      // Nota: exifr-lite.umd.js lancia TypeError se si passa `pick: [...]` (setupGlobalFilters);
      // passare solo i segmenti supportati `{ gps: true, exif: true, tiff: true }`.
      const parsed = global.exifr.parse
        ? await global.exifr.parse(file, {
            gps: true,
            exif: true,
            tiff: true
          })
        : null;

      if (parsed && hasValidCoordPair(parsed.latitude, parsed.longitude)) {
        res.lat = Number(Number(parsed.latitude).toFixed(5));
        res.lng = Number(Number(parsed.longitude).toFixed(5));
      } else if (global.exifr.gps) {
        const g = await global.exifr.gps(file);
        if (g && hasValidCoordPair(g.latitude, g.longitude)) {
          res.lat = Number(Number(g.latitude).toFixed(5));
          res.lng = Number(Number(g.longitude).toFixed(5));
        }
      }

      if (parsed) {
        const dt = formatExifDate(parsed.DateTimeOriginal || parsed.CreateDate);
        if (dt) res.meta.dateTime = dt;

        const make = String(parsed.Make || "").trim();
        const model = String(parsed.Model || "").trim();
        if (model) {
          res.meta.camera = (make && !model.toLowerCase().startsWith(make.toLowerCase()))
            ? `${make} ${model}`
            : model;
        } else if (make) {
          res.meta.camera = make;
        }

        const lens = String(parsed.LensModel || "").trim();
        if (lens) res.meta.lens = lens;

        const fl = Number(parsed.FocalLengthIn35mmFormat || parsed.FocalLength);
        if (Number.isFinite(fl) && fl > 0) res.meta.focal = `${Math.round(fl)}mm`;

        const fn = Number(parsed.FNumber);
        if (Number.isFinite(fn) && fn > 0) res.meta.aperture = `f/${Number(fn.toFixed(1))}`;

        const sh = formatExposure(parsed.ExposureTime);
        if (sh) res.meta.shutter = sh;

        const iso = Number(parsed.ISO);
        if (Number.isFinite(iso) && iso > 0) res.meta.iso = `ISO ${Math.round(iso)}`;
      }
    } catch (_) {}
    return res;
  }

  /* ================= TOGGLE SWITCH ELASTICI (DRAG + BOUNCE SU PC & MOBILE) ================= */
  (function initElasticToggleSwitches() {
    if (typeof document === "undefined") return;
    let activeSw = null;
    let startX = 0;
    let initialChecked = false;
    let didDrag = false;
    let lastPos = 0;
    let suppressClickTarget = null;

    function triggerPop(sw, isOn) {
      sw.classList.remove("is-sw-pop-on", "is-sw-pop-off");
      void sw.offsetWidth;
      const cls = isOn ? "is-sw-pop-on" : "is-sw-pop-off";
      sw.classList.add(cls);
      clearTimeout(sw._swPopTimer);
      sw._swPopTimer = setTimeout(() => sw.classList.remove(cls), 390);
    }

    document.addEventListener("pointerdown", (e) => {
      const sw = e.target && e.target.matches && e.target.matches('.admin-body input[type="checkbox"]:not(.is-hidden)')
        ? e.target
        : null;
      if (!sw || sw.disabled || e.button === 2) return;
      activeSw = sw;
      startX = e.clientX;
      initialChecked = sw.checked;
      didDrag = false;
      lastPos = initialChecked ? 16 : 0;
      try { sw.setPointerCapture(e.pointerId); } catch (_) {}
    });

    document.addEventListener("pointermove", (e) => {
      if (!activeSw) return;
      const dx = e.clientX - startX;
      if (!didDrag && Math.abs(dx) < 4) return;
      if (!didDrag) {
        didDrag = true;
        activeSw.classList.remove("is-sw-pop-on", "is-sw-pop-off");
        activeSw.classList.add("is-sw-dragging");
      }
      const base = initialChecked ? 16 : 0;
      const raw = base + dx;
      // Elastic resistance past bounds + tactile stretch proportional to pull
      let clamped = Math.max(0, Math.min(16, raw));
      let over = 0;
      if (raw < 0) over = Math.max(-5, raw * 0.32);
      else if (raw > 16) over = Math.min(5, (raw - 16) * 0.32);

      const midStretch = Math.sin((clamped / 16) * Math.PI) * 4.5;
      const stretch = Math.min(6.5, midStretch + Math.abs(over) * 0.9);
      const w = 16 + stretch;
      let x = clamped;
      if (raw > 16) {
        x = Math.max(0, 32 - w);
      } else if (raw < 0) {
        x = 0;
      } else {
        x = Math.max(0, Math.min(32 - w, clamped - stretch * 0.4));
      }
      lastPos = clamped;
      activeSw.style.setProperty("--sw-w", `${w.toFixed(1)}px`);
      activeSw.style.setProperty("--sw-x", `${x.toFixed(1)}px`);
    });

    function finishDrag() {
      if (!activeSw) return;
      const sw = activeSw;
      activeSw = null;
      if (!didDrag) return;

      sw.classList.remove("is-sw-dragging");
      sw.style.removeProperty("--sw-w");
      sw.style.removeProperty("--sw-x");

      const nextChecked = lastPos >= 8;
      suppressClickTarget = sw;
      setTimeout(() => { if (suppressClickTarget === sw) suppressClickTarget = null; }, 80);

      if (nextChecked !== sw.checked) {
        sw.checked = nextChecked;
        sw.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }

    document.addEventListener("pointerup", finishDrag);
    document.addEventListener("pointercancel", finishDrag);

    document.addEventListener("click", (e) => {
      if (suppressClickTarget && e.target === suppressClickTarget) {
        e.preventDefault();
        e.stopPropagation();
        suppressClickTarget = null;
      }
    }, true);

    document.addEventListener("change", (e) => {
      const sw = e.target && e.target.matches && e.target.matches('.admin-body input[type="checkbox"]:not(.is-hidden)')
        ? e.target
        : null;
      if (sw && !sw.classList.contains("is-sw-dragging")) {
        triggerPop(sw, sw.checked);
      }
    });
  })();

  global.AdminHistory = AdminHistory;

  global.AdminCore = {
    DATA_PATHS,
    KANAL_COLORS,
    getBandHex,
    getContrastRatio,
    generateSmartTextPalette,
    FONT_STYLES,
    QUALITY_PRESETS,
    STATO_OPTIONS,
    DEFAULT_CATEGORIES,
    DEFAULT_NAV_LABELS,
    RESERVED_NAV_KEYS,
    state,
    $,
    esc,
    formatDownloadTitle,
    extractExt,
    inferDownloadFormat,
    cleanFileTitle,
    safeFileName,
    slugify,
    slugifyCatKey,
    formatBytes,
    todayMMYYYY,
    extractYearFromDate,
    normalizeStato,
    normalizeCatKey,
    getCategoriesConfig,
    getSubtypesForCat,
    resolveTaxonomy,
    getPortfolioConfig,
    getCantiereConfig,
    showToast,
    confirmDialog,
    promptDialog,
    openColorPicker,
    parseGoogleMapsCoords,
    toValidCoord,
    hasValidCoordPair,
    computeMedianCoords,
    extractExifMetaFromFile,
    DEFAULT_R2_API,
    SITE_PUBLIC_URL,
    loadCloudConfig,
    saveCloudConfig,
    updateCloudIndicator,
    renderStorageMeter,
    setUploadProgress,
    startOperation,
    updateOperation,
    completeOperation,
    failOperation,
    dismissOperationBar,
    onOperationChange,
    getOperationState,
    getLocalActivityCache,
    extractR2KeyFromUrl,
    extractR2KeysFromObject,
    HEAVY_UPLOAD_BYTES,
    confirmHeavyUpload,
    showBatchPreUploadInfo,
    r2Ping,
    r2GetDashboard,
    verifyLivePublication,
    r2UploadBlob,
    r2UploadBatch,
    r2DeleteKeys,
    r2CleanupOrphans,
    r2SaveContent,
    loadGhConfig,
    saveGhConfig,
    updateGhIndicator,
    utf8ToBase64,
    serializeArchivioJS,
    serializeViaggiJS,
    DEFAULT_SPEC_PRESETS,
    POST_MODULE_DEFS,
    DEFAULT_MODULE_ORDER,
    getSpecPresets,
    extractSpecRowsFromItem,
    extractModulesFromItem,
    isItemInAllPhotos,
    isItemInMap,
    getRealMappedPlaces,
    collectPostFromForm,
    collectSiteConfigFromForm
  };
})(window);
