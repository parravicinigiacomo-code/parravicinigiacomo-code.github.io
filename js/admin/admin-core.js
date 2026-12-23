/* ==========================================================================
   GIP-ARC — ADMIN CORE: STATO, CATALOGHI, TASSONOMIA, CANTIERE & GITHUB API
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
    layout: "hero",
    cover: null,
    gallery: [],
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
      attivo: typeof raw.attivo === "boolean" ? raw.attivo : Boolean(cfg.portfolioAttivo),
      titolo: String(raw.titolo || "").trim() || "Portfolio — Architettura & Ingegneria",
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

  /* Barra progresso upload + blocco chiusura scheda durante il trasferimento */
  let activeUploadOps = 0;

  function setUploadProgress(done, total, label = "") {
    const bar = $("admin-upload-bar");
    const fill = $("admin-upload-fill");
    const txt = $("admin-upload-text");
    if (!bar) return;
    if (!total || total <= 0) {
      bar.classList.remove("is-open");
      return;
    }
    const pct = Math.min(100, Math.round((done / total) * 100));
    bar.classList.add("is-open");
    if (fill) fill.style.width = `${pct}%`;
    if (txt) txt.textContent = label || `Upload su Cloudflare R2: ${done}/${total} (${pct}%)`;
  }

  function beginUploadGuard() {
    activeUploadOps++;
  }

  function endUploadGuard() {
    activeUploadOps = Math.max(0, activeUploadOps - 1);
    if (activeUploadOps === 0) {
      setTimeout(() => {
        if (activeUploadOps === 0) setUploadProgress(0, 0);
      }, 650);
    }
  }

  global.addEventListener("beforeunload", (e) => {
    if (activeUploadOps > 0) {
      e.preventDefault();
      e.returnValue = "Upload dei file su Cloudflare ancora in corso. Attendi qualche secondo prima di chiudere.";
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
    return data || { ok: true };
  }

  async function r2Ping() {
    return r2ApiRequest("/api/ping", { method: "GET" });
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
   * Carica in parallelo (default 6 file contemporanei) su Cloudflare R2 con barra di progresso.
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
    setUploadProgress(0, total, `Invio su Cloudflare R2: 0/${total}...`);
    try {
      const workers = Array.from({ length: Math.min(concurrency, total) }, async () => {
        while (nextIdx < total) {
          const i = nextIdx++;
          const t = list[i];
          const res = await r2UploadBlob(t.key, t.blob || t.file || t.base64, t.contentType);
          results[i] = res;
          if (typeof t.onDone === "function") t.onDone(res.url, res);
          done++;
          setUploadProgress(done, total, `Invio su Cloudflare R2: ${done}/${total} (${Math.round((done / total) * 100)}%)`);
          if (typeof opts.onProgress === "function") opts.onProgress(done, total, t);
        }
      });
      await Promise.all(workers);
      return results;
    } finally {
      endUploadGuard();
    }
  }

  async function r2DeleteKeys(keys) {
    const clean = [...new Set((keys || []).map(k => extractR2KeyFromUrl(k) || String(k || "").replace(/^\/+/, "")))]
      .filter(k => k.startsWith("media/"));
    if (!clean.length) return { ok: true, deletedCount: 0 };
    return r2ApiRequest("/api/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keys: clean })
    });
  }

  async function r2CleanupOrphans() {
    return r2ApiRequest("/api/cleanup-orphans", { method: "POST" });
  }

  async function r2SaveContent(opts = {}) {
    const deleteKeys = Array.isArray(opts.deleteKeys)
      ? [...new Set(opts.deleteKeys.map(k => extractR2KeyFromUrl(k) || String(k || "").replace(/^\/+/, "")))].filter(k => k.startsWith("media/"))
      : [];

    const payload = {
      siteConfig: state.siteConfig,
      cvData: state.cvData,
      archivio: state.archivio,
      viaggiPins: state.viaggiPins,
      deleteKeys
    };

    sanitizeNoDataUris(payload);

    beginUploadGuard();
    setUploadProgress(95, 100, "Pubblicazione istantanea su Cloudflare...");
    try {
      const res = await r2ApiRequest("/api/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      setUploadProgress(100, 100, "Pubblicato online!");
      return res;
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
      luogo: ($("p-luogo")?.value || "").trim(),
      strumenti: ($("p-strumenti")?.value || "").trim(),
      committente: ($("p-committente")?.value || "").trim(),
      collaboratori: ($("p-collaboratori")?.value || "").trim(),
      attrezzatura: ($("p-attrezzatura")?.value || "").trim(),
      durata: ($("p-durata")?.value || "").trim(),
      materiali: ($("p-materiali")?.value || "").trim(),
      macchine: ($("p-macchine")?.value || "").trim(),
      stack: ($("p-stack")?.value || "").trim(),
      piattaforma: ($("p-piattaforma")?.value || "").trim(),
      repoUrl: ($("p-repo-url")?.value || "").trim(),

      layout: state.layout || $("p-layout").value || "hero",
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

      copertina: coverObj ? coverObj.url : "",
      didascaliaCopertina: $("p-cover-caption").value.trim(),
      abstract: $("p-abstract").value.trim(),
      testoHtml: isEmptyHtml ? "" : rawHtml,

      galleria: state.gallery.map(g => {
        const entry = { url: g.url, caption: g.caption || "" };
        if (g.tipo === "video" || (global.GiparcMedia && global.GiparcMedia.isVideoUrl(g.url))) {
          entry.tipo = "video";
        }
        if (Number.isFinite(g.lat) && Number.isFinite(g.lng)) {
          entry.lat = Number(g.lat.toFixed(5));
          entry.lng = Number(g.lng.toFixed(5));
        }
        return entry;
      }),
      downloads: state.downloads.map(d => ({
        titolo: d.titolo,
        formato: (d.formato || inferDownloadFormat(d)).toUpperCase(),
        url: d.url,
        peso: d.peso,
        data: d.data
      })),
      demoUrl: catKey === "coding" || state.mode === "lab" ? ($("p-demo-url")?.value || "").trim() : "",
      codice: catKey === "coding" || state.mode === "lab" ? ($("p-codice")?.value || "") : ""
    };

    if (coverObj && coverObj.tipo === "video") {
      post.copertinaTipo = "video";
    }
    if (Array.isArray(state.videos) && state.videos.length) {
      post.videos = state.videos.map(v => ({
        url: v.url,
        titolo: v.titolo || "",
        didascalia: v.didascalia || ""
      }));
    }
    if (Array.isArray(state.tavole) && state.tavole.length) {
      post.tavole = state.tavole.map(t => ({
        url: t.url,
        titolo: t.titolo || "",
        formato: t.formato || "",
        didascalia: t.didascalia || ""
      }));
    }
    if (Array.isArray(state.books) && state.books.length) {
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
      attivo: pf.attivo,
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
      portfolioAttivo: cleanPf.attivo,
      portfolio: cleanPf,
      cvAttivo: Boolean($("s-cv-attivo")?.checked),
      cantiere,
      geko: state.siteConfig.geko
        ? JSON.parse(JSON.stringify(state.siteConfig.geko))
        : (global.GiparcGeko ? global.GiparcGeko.getConfig(state.siteConfig) : undefined)
    };
  }

  global.AdminCore = {
    DATA_PATHS,
    KANAL_COLORS,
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
    DEFAULT_R2_API,
    SITE_PUBLIC_URL,
    loadCloudConfig,
    saveCloudConfig,
    updateCloudIndicator,
    renderStorageMeter,
    setUploadProgress,
    extractR2KeyFromUrl,
    extractR2KeysFromObject,
    r2Ping,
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
    collectPostFromForm,
    collectSiteConfigFromForm
  };
})(window);
