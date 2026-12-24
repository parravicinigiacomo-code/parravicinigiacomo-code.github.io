/* ==========================================================================
   GIP-ARC - MOTORE MODALITÀ CANTIERE (GLOBALE & SINGOLE SEZIONI)
   File: js/cantiere.js
   ========================================================================== */

(function (global) {
  "use strict";

  const DEFAULT_SECTIONS = [
    { key: "archivio",   label: "Archivio (Home)" },
    { key: "progetti",   label: "Progetti" },
    { key: "viaggi",     label: "Viaggi" },
    { key: "making",     label: "Making" },
    { key: "coding",     label: "Coding" },
    { key: "wip",        label: "WIP" },
    { key: "portfolio",  label: "Portfolio" },
    { key: "cv",         label: "CV / Info" },
    { key: "mappamondo", label: "Mappamondo 3D" }
  ];

  const DEFAULT_CANTIERE = {
    global: false,
    title: "Sito in cantiere.",
    message: "Sto aggiornando l'archivio, riorganizzando i progetti e preparando nuovi contenuti. Torna a trovarmi tra poco.",
    eta: "",
    sections: {}
  };

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getValidEmail(cfg) {
    const em = String((cfg && cfg.email) || "").trim();
    if (!em || /esempio\.com|example\.com/i.test(em)) return "";
    return em;
  }

  const FALLBACK_CATS = [
    { key: "progetti", label: "Progetti" },
    { key: "viaggi",   label: "Viaggi" },
    { key: "making",   label: "Making" },
    { key: "coding",   label: "Coding" }
  ];

  const RESERVED_KEYS = new Set(["archivio", "wip", "portfolio", "cv", "mappamondo", "item"]);

  function slugKey(raw) {
    return String(raw || "")
      .trim()
      .toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  function getDynamicCategories(siteCfg) {
    const baseCfg = siteCfg || global.SITE_CONFIG || {};
    if (Array.isArray(baseCfg.categories) && baseCfg.categories.length) {
      const seen = new Set();
      const out = [];
      baseCfg.categories.forEach(c => {
        if (!c) return;
        const key = slugKey(c.key || c.label);
        const label = String(c.label || c.key || "").trim();
        if (!key || !label || RESERVED_KEYS.has(key) || seen.has(key)) return;
        seen.add(key);
        out.push({ key, label });
      });
      if (out.length) return out;
    }
    return FALLBACK_CATS.map(c => ({ ...c }));
  }

  function getDynamicSections(siteCfg) {
    const baseCfg = siteCfg || global.SITE_CONFIG || {};
    const navLabels = baseCfg.navLabels || {};
    const cats = getDynamicCategories(baseCfg);
    return [
      { key: "archivio",   label: `${navLabels.archivio || "Archivio"} (Home)` },
      ...cats.map(c => ({ key: c.key, label: navLabels[c.key] || c.label })),
      { key: "wip",        label: navLabels.wip || "WIP" },
      { key: "portfolio",  label: navLabels.portfolio || "Portfolio" },
      { key: "cv",         label: navLabels.cv || "CV / Info" },
      { key: "mappamondo", label: "Mappamondo 3D" }
    ];
  }

  function hasPreviewBypass() {
    try {
      const params = new URLSearchParams(global.location.search || "");
      return params.get("preview") === "1";
    } catch (_) {
      return false;
    }
  }

  function getConfig(siteCfg) {
    const baseCfg = siteCfg || global.SITE_CONFIG || {};
    const raw = (baseCfg && typeof baseCfg.cantiere === "object" && baseCfg.cantiere) || {};
    const sections = {};
    const dynSections = getDynamicSections(baseCfg);

    // Preserva anche eventuali chiavi salvate in precedenza
    if (raw.sections && typeof raw.sections === "object") {
      Object.keys(raw.sections).forEach(k => {
        const val = raw.sections[k];
        if (["active", "cantiere", "hidden"].includes(val)) sections[k] = val;
      });
    }

    dynSections.forEach(s => {
      const val = raw.sections && raw.sections[s.key];
      sections[s.key] = ["active", "cantiere", "hidden"].includes(val) ? val : "active";
    });

    return {
      global: raw.global === true,
      title: String(raw.title || "").trim() || DEFAULT_CANTIERE.title,
      message: String(raw.message || "").trim() || DEFAULT_CANTIERE.message,
      eta: String(raw.eta || "").trim(),
      sections
    };
  }

  function isGlobalActive(siteCfg) {
    if (hasPreviewBypass()) return false;
    return getConfig(siteCfg).global === true;
  }

  function getSectionStatus(sectionKey, siteCfg) {
    if (hasPreviewBypass()) return "active";
    const cfg = getConfig(siteCfg);
    return cfg.sections[sectionKey] || "active";
  }

  function isSectionBlocked(sectionKey, siteCfg) {
    const st = getSectionStatus(sectionKey, siteCfg);
    return st === "cantiere" || st === "hidden";
  }

  function getSectionLabel(sectionKey, siteCfg) {
    const baseCfg = siteCfg || global.SITE_CONFIG || {};
    const navLabels = baseCfg.navLabels || {};
    if (typeof navLabels[sectionKey] === "string" && navLabels[sectionKey].trim()) {
      return navLabels[sectionKey].trim();
    }
    const found = getDynamicSections(baseCfg).find(s => s.key === sectionKey);
    return found ? found.label : sectionKey;
  }

  /* Ricostruisce dinamicamente le voci della barra in alto (Archivio + Categorie + WIP in #main-nav, Portfolio + CV a destra) */
  function rebuildPublicNavbar(siteCfg, rootEl, pagePrefix = "") {
    const root = rootEl || document;
    const baseCfg = siteCfg || global.SITE_CONFIG || {};
    const navLabels = baseCfg.navLabels || {};
    const cats = getDynamicCategories(baseCfg);
    const navEl = root.querySelector ? root.querySelector("#main-nav") : null;

    if (navEl) {
      const items = [
        { key: "archivio", label: (navLabels.archivio || "").trim() || "Archivio" },
        ...cats.map(c => ({
          key: c.key,
          label: (navLabels[c.key] || "").trim() || c.label
        })),
        { key: "wip", label: (navLabels.wip || "").trim() || "WIP" }
      ];

      navEl.innerHTML = items.map(it =>
        `<a href="${esc(pagePrefix)}#${esc(it.key)}" data-nav="${esc(it.key)}">${esc(it.label)}</a>`
      ).join("");
    }

    if (root.querySelectorAll) {
      root.querySelectorAll('[data-nav="portfolio"]').forEach(pfBtn => {
        pfBtn.textContent = (navLabels.portfolio || "").trim() || "Portfolio";
      });
      root.querySelectorAll('[data-nav="cv"]').forEach(cvBtn => {
        cvBtn.textContent = (navLabels.cv || "").trim() || "CV / Info";
      });
    }

    applyNavbarStates(baseCfg, root);
  }

  /* Aggiorna visibilità e badge cantiere sulla navbar pubblica */
  function applyNavbarStates(siteCfg, rootEl) {
    const root = rootEl || document;
    const cfg = getConfig(siteCfg);
    const bypass = hasPreviewBypass();

    root.querySelectorAll("[data-nav]").forEach(el => {
      const key = el.dataset.nav;
      if (!key) return;
      const status = bypass ? "active" : (cfg.sections[key] || "active");
      el.style.display = status === "hidden" ? "none" : "";
      el.classList.toggle("is-section-cantiere", status === "cantiere");
    });
  }

  /* HTML della schermata Cantiere per singola sezione/categoria */
  function buildSectionHTML(sectionKey, customLabel, siteCfg, options = {}) {
    const baseCfg = siteCfg || global.SITE_CONFIG || {};
    const cCfg = getConfig(baseCfg);
    const status = getSectionStatus(sectionKey, baseCfg);
    const label = customLabel || getSectionLabel(sectionKey, baseCfg);
    const email = getValidEmail(baseCfg);
    const backHref = options.backHref || "#archivio";
    const backLabel = options.backLabel || "← Torna all'Archivio";
    const showBack = sectionKey !== "archivio" && getSectionStatus("archivio", baseCfg) === "active";

    const pillText = status === "hidden" ? "Sezione temporaneamente nascosta" : "Sezione in cantiere";
    const heading = status === "hidden"
      ? `${label} non disponibile.`
      : `${label} in allestimento.`;
    const bodyText = status === "hidden"
      ? `Questa area del sito è stata temporaneamente congelata durante i lavori di aggiornamento.`
      : `Sto riorganizzando e aggiornando i contenuti di ${label}. Tornerà online a breve.`;

    return `
      <section class="cantiere-section-stage" aria-label="Sezione in cantiere">
        <div class="cantiere-card">
          <div class="cantiere-tape" aria-hidden="true"></div>
          <div class="cantiere-card-body">
            <div class="cantiere-head-row">
              <span class="cantiere-pill">
                <span class="cantiere-dot" aria-hidden="true"></span>
                ${esc(pillText)}
              </span>
              <span class="cantiere-section-tag notranslate">/${esc(sectionKey)}</span>
            </div>

            <h1 class="cantiere-title">${esc(heading)}</h1>
            <p class="cantiere-text">${esc(bodyText)}</p>

            <div class="cantiere-meter" aria-hidden="true">
              <div class="cantiere-meter-bar"></div>
            </div>

            ${cCfg.eta ? `
              <div class="cantiere-meta-row">
                <span>Riapertura stimata: <strong>${esc(cCfg.eta)}</strong></span>
              </div>
            ` : ""}

            <div class="cantiere-actions">
              ${showBack ? `<a href="${esc(backHref)}" class="btn-black">${esc(backLabel)}</a>` : ""}
              ${email ? `<a href="mailto:${esc(email)}" class="btn-black cantiere-btn-ghost">Scrivi una mail ↗</a>` : ""}
            </div>
          </div>
        </div>
      </section>
    `;
  }

  /* Overlay Cantiere Globale a tutto schermo */
  function renderGlobalOverlay(siteCfg) {
    const baseCfg = siteCfg || global.SITE_CONFIG || {};
    const cCfg = getConfig(baseCfg);
    const brandSvg = (global.GIPARC_BRAND && global.GIPARC_BRAND.svg) || "<strong>GIP-ARC</strong>";
    const owner = String(baseCfg.nome || "Giacomo Parravicini").trim();
    const email = getValidEmail(baseCfg);

    const existing = document.getElementById("giparc-cantiere-global");
    if (existing) existing.remove();

    const overlay = document.createElement("div");
    overlay.id = "giparc-cantiere-global";
    overlay.className = "cantiere-global-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", cCfg.title);

    overlay.innerHTML = `
      <div class="cantiere-tape" aria-hidden="true"></div>

      <div class="cantiere-global-inner">
        <div class="cantiere-brand-bar">
          <div class="cantiere-brand-slot notranslate">${brandSvg}</div>
          <span class="cantiere-section-tag notranslate">${esc(owner)}</span>
        </div>

        <span class="cantiere-pill">
          <span class="cantiere-dot" aria-hidden="true"></span>
          Lavori in corso
        </span>

        <h1 class="cantiere-title">${esc(cCfg.title)}</h1>
        <p class="cantiere-text">${esc(cCfg.message)}</p>

        <div class="cantiere-meter" aria-hidden="true">
          <div class="cantiere-meter-bar"></div>
        </div>

        <div class="cantiere-meta-row">
          <span>Stato: <strong>Cantiere attivo</strong></span>
          ${cCfg.eta ? `<span>Ritorno stimato: <strong>${esc(cCfg.eta)}</strong></span>` : ""}
        </div>

        ${email ? `
          <div class="cantiere-actions">
            <a href="mailto:${esc(email)}" class="btn-black">Contattami via mail ↗</a>
          </div>
        ` : ""}
      </div>

      <div class="cantiere-tape is-bottom" aria-hidden="true"></div>
    `;

    document.body.classList.add("is-site-cantiere");
    document.body.appendChild(overlay);
    return true;
  }

  /* Controllo rapido all'avvio pagina: restituisce true se il sito è bloccato globalmente */
  function checkPageGlobal(siteCfg) {
    if (!isGlobalActive(siteCfg)) return false;
    renderGlobalOverlay(siteCfg);
    return true;
  }

  global.GiparcCantiere = {
    DEFAULT_SECTIONS,
    DEFAULT_CANTIERE,
    getDynamicCategories,
    getDynamicSections,
    rebuildPublicNavbar,
    getConfig,
    isGlobalActive,
    getSectionStatus,
    isSectionBlocked,
    getSectionLabel,
    applyNavbarStates,
    buildSectionHTML,
    renderGlobalOverlay,
    checkPageGlobal
  };
})(window);
