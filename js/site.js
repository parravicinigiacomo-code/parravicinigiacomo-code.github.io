/* ==========================================================================
   GIP-ARC - MOTORE FRONTEND (HOME, ARCHIVIO, CATEGORIE, PORTFOLIO, SCHEDE, CV)
   ========================================================================== */

(function () {
  "use strict";

  const CURRENT_YEAR = "2026";
  const CONFIG = window.SITE_CONFIG || {};
  const ALL_ITEMS = Array.isArray(window.ARCHIVIO) ? window.ARCHIVIO : [];
  const PUBLIC_ITEMS = ALL_ITEMS.filter(item => !item.bozza);
  const BRAND_SVG = (window.GIPARC_BRAND && window.GIPARC_BRAND.svg) || "";

  // 0. Controllo Cantiere Globale prima di montare il sito
  if (window.GiparcCantiere && window.GiparcCantiere.checkPageGlobal(CONFIG)) {
    return;
  }

  function slugifyCatKey(str) {
    return String(str || "")
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  function legacyAliasKey(raw) {
    const s = String(raw || "").trim().toLowerCase();
    if (!s) return "";
    if (s === "progetti" || s === "progetto" || s.startsWith("prog")) return "progetti";
    if (s === "viaggi" || s === "viaggio" || s.startsWith("viag")) return "viaggi";
    if (s === "making" || s.startsWith("mak")) return "making";
    if (s === "coding" || s.startsWith("cod")) return "coding";
    return "";
  }

  const FALLBACK_CATEGORIES = [
    { key: "progetti", label: "Progetti" },
    { key: "viaggi",   label: "Viaggi" },
    { key: "making",   label: "Making" },
    { key: "coding",   label: "Coding" }
  ];

  const DYNAMIC_CATEGORIES = (window.GiparcCantiere && window.GiparcCantiere.getDynamicCategories)
    ? window.GiparcCantiere.getDynamicCategories(CONFIG)
    : FALLBACK_CATEGORIES;

  const CATEGORY_KEYS = DYNAMIC_CATEGORIES.map(c => c.key);
  const CATEGORY_LABELS = DYNAMIC_CATEGORIES.reduce((acc, c) => {
    acc[c.key] = c.label;
    return acc;
  }, {});

  function normalizeCatKey(raw) {
    const clean = String(raw || "").trim();
    if (!clean) return "";
    const lower = clean.toLowerCase();
    const slug = slugifyCatKey(clean);
    const exact = DYNAMIC_CATEGORIES.find(c => c.key === lower || c.key === slug || c.label.toLowerCase() === lower);
    if (exact) return exact.key;
    const alias = legacyAliasKey(clean);
    if (alias) return alias;
    return slug;
  }

  let filterState = {
    anno: CURRENT_YEAR,
    cat: "all",
    sottotipo: "all",
    tema: "all",
    voto: "all",
    votoSort: "recent",
    votoMin: 0,
    votoMax: 10,
    votoChip: "all",
    votoOnlyRated: false
  };
  let searchQuery = "";
  let currentGallery = [];
  let currentLbIndex = 0;
  let currentLbContext = { title: "Galleria", showPostLink: false };
  let lbHistoryPushed = false;
  let lastListRoute = "archivio";
  let viaggiViewMode = "diari"; // "diari" | "photos"
  let preloadToken = 0;
  let postLoaderEl = null;

  const app = document.getElementById("app");
  const topbar = document.getElementById("topbar");
  const topbarBrand = document.getElementById("topbar-brand");
  const morphLogo = document.getElementById("morph-logo");
  const searchInput = document.getElementById("search-input");

  if (window.GIPARC_BRAND) {
    GIPARC_BRAND.mount(topbarBrand);
    GIPARC_BRAND.mount(morphLogo);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getValidEmail() {
    const em = (CONFIG.email || "").trim();
    if (!em || /esempio\.com|example\.com/i.test(em)) return "";
    return em;
  }

  /* ================= TASSONOMIA & RETROCOMPATIBILITÀ LEGACY ================= */
  function resolveTaxonomy(item) {
    const fallbackCat = DYNAMIC_CATEGORIES[0] || { key: "progetti", label: "Progetti" };
    if (!item) return { catKey: fallbackCat.key, categoria: fallbackCat.label, sottotipo: "" };

    const labelOf = (k, rawFallback) => {
      if (CATEGORY_LABELS[k]) return CATEGORY_LABELS[k];
      if (rawFallback && String(rawFallback).trim()) return String(rawFallback).trim();
      const def = FALLBACK_CATEGORIES.find(f => f.key === k);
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

    // Mapping automatico per i post legacy che hanno solo item.tipo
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

  function isWipOrAbandoned(item) {
    const s = String(item && item.stato || "").trim().toLowerCase();
    if (s.includes("wip") || s.includes("progress") || s.includes("corso") || s.includes("abbandon")) {
      return true;
    }
    const legacyTipo = String(item && item.tipo || "").trim().toLowerCase();
    if (!item.categoria && legacyTipo.includes("wip")) return true;
    return false;
  }

  // Applica voci Navbar dinamiche, stati Cantiere e Footer personalizzabili da SITE_CONFIG
  function applySiteChrome() {
    if (window.GiparcCantiere && window.GiparcCantiere.rebuildPublicNavbar) {
      window.GiparcCantiere.rebuildPublicNavbar(CONFIG, document, "");
    } else {
      const navLabels = CONFIG.navLabels || {};
      document.querySelectorAll("[data-nav]").forEach(el => {
        const key = el.dataset.nav;
        if (!key) return;
        if (typeof navLabels[key] === "string" && navLabels[key].trim()) {
          el.textContent = navLabels[key].trim();
        } else if (CATEGORY_LABELS[key]) {
          el.textContent = CATEGORY_LABELS[key];
        }
      });
      if (window.GiparcCantiere) {
        window.GiparcCantiere.applyNavbarStates(CONFIG, document);
      }
    }

    const validEmail = getValidEmail();
    const defaultLeft = `© ${CURRENT_YEAR} ${CONFIG.nome || "Giacomo Parravicini"}${CONFIG.citta ? " · " + CONFIG.citta : ""}`;
    const defaultRight = validEmail || "GIP-ARC · Archive & Playground";

    const footerLeft = document.getElementById("footer-left");
    const footerRight = document.getElementById("footer-right");
    if (footerLeft) footerLeft.textContent = (CONFIG.footerLeft || "").trim() || defaultLeft;
    if (footerRight) footerRight.textContent = (CONFIG.footerRight || "").trim() || defaultRight;
  }

  applySiteChrome();

  // Inserisce punti di a-capo puliti solo dopo separatori tecnici (_, -, /, .)
  function formatDownloadTitle(str) {
    return escapeHtml(str).replace(/([_\-/\.])/g, "$1<wbr>");
  }

  function inferDownloadFormat(dl) {
    if (dl && typeof dl.formato === "string" && dl.formato.trim()) {
      return dl.formato.trim().toUpperCase().slice(0, 6);
    }
    const candidates = [dl && dl.titolo, dl && dl.url].filter(Boolean);
    for (const c of candidates) {
      const m = String(c).match(/\.([a-z0-9]{2,5})(?:[?#].*)?$/i);
      if (m) return m[1].toUpperCase();
    }
    return "";
  }

  function isSameText(a, b) {
    return Boolean(a && b && a.trim().toLowerCase() === b.trim().toLowerCase());
  }

  function hasMeaningfulArticle(html) {
    if (!html) return false;
    const stripped = html
      .replace(/<br\s*\/?>/gi, "")
      .replace(/&nbsp;/gi, "")
      .replace(/<[^>]+>/g, "")
      .trim();
    return stripped.length > 0 || /<img\b/i.test(html);
  }

  // ================= SEARCH BAR =================
  document.getElementById("open-search-btn").addEventListener("click", () => {
    topbar.classList.add("search-open");
    syncLogoDock(true);
    searchInput.focus();
  });

  function closeSearch() {
    topbar.classList.remove("search-open");
    if (searchQuery) {
      searchQuery = "";
      searchInput.value = "";
      router();
    } else {
      syncLogoDock(true);
    }
  }

  document.getElementById("close-search-btn").addEventListener("click", closeSearch);

  searchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value.trim().toLowerCase();
    if (location.hash.startsWith("#item/") || location.hash === "#cv" || location.hash === "#portfolio") {
      location.hash = "#archivio";
    } else {
      renderListView(getCurrentSection());
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && topbar.classList.contains("search-open")) closeSearch();
  });

  // ================= MORPH DISCRETO HERO <-> TOPBAR (FRAME-EXACT IN rAF) =================
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let isLogoDocked = true;
  let morphRafId = 0;
  let activeMorphRect = null;

  function getLogoBox(container) {
    if (!container) return null;
    const svg = container.querySelector(".giparc-logo") || container;
    const r = svg.getBoundingClientRect();
    return r.width > 0 ? { left: r.left, top: r.top, width: r.width, height: r.height } : null;
  }

  function stopMorphAnim() {
    if (morphRafId) {
      cancelAnimationFrame(morphRafId);
      morphRafId = 0;
    }
    activeMorphRect = null;
    morphLogo.classList.remove("is-active");
    morphLogo.style.width = "";
    morphLogo.style.transform = "";
    topbar.classList.remove("is-morphing");
  }

  function applyStaticDockState(docked) {
    const slot = document.getElementById("hero-logo-slot");
    if (slot) slot.classList.toggle("is-hidden", docked);
    topbar.classList.toggle("hero-logo-visible", !docked);
  }

  function runDiscreteMorph(toDocked) {
    const slot = document.getElementById("hero-logo-slot");
    const heroLink = document.getElementById("hero-logo-inline");
    if (!slot || !heroLink) return;

    if (reducedMotion) {
      stopMorphAnim();
      applyStaticDockState(toDocked);
      return;
    }

    const fromRect = activeMorphRect || (toDocked ? getLogoBox(heroLink) : getLogoBox(topbarBrand));
    const initialTarget = toDocked ? getLogoBox(topbarBrand) : getLogoBox(heroLink);

    if (!fromRect || !initialTarget) {
      stopMorphAnim();
      applyStaticDockState(toDocked);
      return;
    }

    if (morphRafId) {
      cancelAnimationFrame(morphRafId);
      morphRafId = 0;
    }

    const startLeft = fromRect.left;
    const startTop = Math.max(fromRect.top, -28);
    const startWidth = fromRect.width;
    const duration = 260;
    const startTime = performance.now();

    topbar.classList.add("is-morphing");
    topbar.classList.toggle("hero-logo-visible", !toDocked);
    slot.classList.add("is-hidden");

    morphLogo.style.width = `${startWidth.toFixed(1)}px`;
    morphLogo.style.transform = `translate3d(${startLeft.toFixed(1)}px, ${startTop.toFixed(1)}px, 0) scale(1)`;
    morphLogo.classList.add("is-active");

    function step(now) {
      const p = Math.min(1, (now - startTime) / duration);
      const ease = 1 - Math.pow(1 - p, 3);

      const liveTarget = toDocked ? getLogoBox(topbarBrand) : getLogoBox(heroLink);
      if (!liveTarget) {
        stopMorphAnim();
        applyStaticDockState(toDocked);
        return;
      }

      const curLeft = startLeft + (liveTarget.left - startLeft) * ease;
      const curTop = startTop + (liveTarget.top - startTop) * ease;
      const targetScale = liveTarget.width / startWidth;
      const curScale = 1 + (targetScale - 1) * ease;

      activeMorphRect = {
        left: curLeft,
        top: curTop,
        width: startWidth * curScale
      };

      if (p < 1) {
        morphLogo.style.transform = `translate3d(${curLeft.toFixed(1)}px, ${curTop.toFixed(1)}px, 0) scale(${curScale.toFixed(4)})`;
        morphRafId = requestAnimationFrame(step);
      } else {
        stopMorphAnim();
        applyStaticDockState(toDocked);
      }
    }

    morphRafId = requestAnimationFrame(step);
  }

  function syncLogoDock(immediate) {
    const slot = document.getElementById("hero-logo-slot");
    if (!slot || topbar.classList.contains("search-open")) {
      stopMorphAnim();
      isLogoDocked = true;
      topbar.classList.remove("hero-logo-visible");
      if (window.GiparcGeko) window.GiparcGeko.onScrollDock(true);
      return;
    }

    const y = window.scrollY;
    const nextDocked = immediate
      ? y > 64
      : (isLogoDocked ? y > 36 : y > 72);

    if (immediate) {
      stopMorphAnim();
      isLogoDocked = nextDocked;
      applyStaticDockState(isLogoDocked);
      if (window.GiparcGeko) window.GiparcGeko.onScrollDock(isLogoDocked);
      return;
    }

    if (nextDocked !== isLogoDocked) {
      isLogoDocked = nextDocked;
      if (window.GiparcGeko) window.GiparcGeko.onScrollDock(isLogoDocked);
      runDiscreteMorph(isLogoDocked);
    }
  }

  window.addEventListener("scroll", () => syncLogoDock(false), { passive: true });
  window.addEventListener("resize", () => syncLogoDock(true));

  // ================= MARQUEE INFINITO =================
  function buildMarqueeHTML() {
    if (!PUBLIC_ITEMS.length) return "";
    const pillsHTML = PUBLIC_ITEMS.map(item => {
      const tax = resolveTaxonomy(item);
      const label = tax.sottotipo ? `${tax.categoria} · ${tax.sottotipo}` : tax.categoria;
      return `
        <a href="#item/${item.id}" class="marquee-pill bg-${item.colore || "grigio"}">
          <span class="marquee-date notranslate">${escapeHtml(item.data)}</span>
          <span class="${item.nonTradurreTitolo ? "notranslate" : ""}">${escapeHtml(item.titolo)}</span>
          <span>· ${escapeHtml(label)}</span>
        </a>
      `;
    }).join("");
    return `
      <div class="marquee-bar" aria-label="Indice scorrevole">
        <div class="marquee-track">${pillsHTML}${pillsHTML}</div>
      </div>
    `;
  }

  function initInteractiveMarquee(rootEl) {
    const bar = (rootEl || document).querySelector(".marquee-bar");
    if (!bar || bar.dataset.marqueeBound === "1") return;
    const track = bar.querySelector(".marquee-track");
    if (!track) return;
    bar.dataset.marqueeBound = "1";
    bar.classList.add("is-interactive");

    let offset = 0;
    let inertiaVx = 0;
    let isDragging = false;
    let isHover = false;
    let gestureLock = null; // null | "h" | "v"
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastMoveTs = 0;
    let dragDist = 0;
    let suppressClickUntil = 0;
    let lastRafTs = performance.now();
    let rafId = 0;

    const getHalfW = () => Math.max(1, track.scrollWidth / 2);
    const wrapOffset = (val) => {
      const hw = getHalfW();
      return ((val % hw) + hw) % hw;
    };

    const tick = (now) => {
      if (!document.body.contains(bar)) {
        cancelAnimationFrame(rafId);
        return;
      }
      const dt = Math.min(0.05, Math.max(0.004, (now - lastRafTs) / 1000));
      lastRafTs = now;

      if (!isDragging) {
        if (Math.abs(inertiaVx) > 2) {
          offset = wrapOffset(offset - inertiaVx * dt);
          inertiaVx *= Math.pow(0.04, dt);
        } else {
          inertiaVx = 0;
          if (!isHover) {
            offset = wrapOffset(offset + 34 * dt);
          }
        }
      }
      track.style.transform = `translate3d(${(-offset).toFixed(2)}px, 0, 0)`;
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    bar.addEventListener("mouseenter", () => { isHover = true; });
    bar.addEventListener("mouseleave", () => { isHover = false; });

    // Intercetta click accidentale dopo un trascinamento
    bar.addEventListener("click", (e) => {
      if (Date.now() < suppressClickUntil) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);

    // Mouse drag (desktop)
    bar.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      isDragging = true;
      dragDist = 0;
      inertiaVx = 0;
      startX = lastX = e.clientX;
      lastMoveTs = performance.now();
      bar.classList.add("is-dragging");
      e.preventDefault();
    });

    const onMouseMove = (e) => {
      if (!isDragging) return;
      const now = performance.now();
      const dx = e.clientX - lastX;
      const dt = Math.max(8, now - lastMoveTs);
      dragDist += Math.abs(dx);
      offset = wrapOffset(offset - dx);
      inertiaVx = (dx / dt) * 1000;
      lastX = e.clientX;
      lastMoveTs = now;
    };

    const onMouseUp = () => {
      if (!isDragging) return;
      isDragging = false;
      bar.classList.remove("is-dragging");
      if (dragDist > 7) suppressClickUntil = Date.now() + 260;
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);

    // Touch drag (mobile) con riconoscimento asse orizzontale vs scroll verticale
    bar.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      gestureLock = null;
      dragDist = 0;
      inertiaVx = 0;
      startX = lastX = t.clientX;
      startY = t.clientY;
      lastMoveTs = performance.now();
    }, { passive: true });

    bar.addEventListener("touchmove", (e) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      const totalDx = t.clientX - startX;
      const totalDy = t.clientY - startY;

      if (!gestureLock) {
        if (Math.abs(totalDx) < 7 && Math.abs(totalDy) < 7) return;
        gestureLock = Math.abs(totalDx) >= Math.abs(totalDy) ? "h" : "v";
        if (gestureLock === "h") {
          isDragging = true;
          bar.classList.add("is-dragging");
        }
      }

      if (gestureLock === "h") {
        e.preventDefault();
        const now = performance.now();
        const dx = t.clientX - lastX;
        const dt = Math.max(8, now - lastMoveTs);
        dragDist += Math.abs(dx);
        offset = wrapOffset(offset - dx);
        inertiaVx = (dx / dt) * 1000;
        lastX = t.clientX;
        lastMoveTs = now;
      }
    }, { passive: false });

    const endTouch = () => {
      if (isDragging) {
        isDragging = false;
        bar.classList.remove("is-dragging");
        if (dragDist > 8) suppressClickUntil = Date.now() + 300;
      }
      gestureLock = null;
    };
    bar.addEventListener("touchend", endTouch, { passive: true });
    bar.addEventListener("touchcancel", endTouch, { passive: true });
  }

  function getUnique(items, getter) {
    return [...new Set(items.map(getter).filter(Boolean))];
  }

  function getCurrentSection() {
    const h = (location.hash || "#archivio").replace("#", "");
    if (h === "viaggi-foto") return "viaggi";
    return (h === "archivio" || h === "wip" || CATEGORY_KEYS.includes(h)) ? h : "archivio";
  }

  function getSectionLabel(routeKey) {
    if (routeKey === "viaggi-foto") return `${getSectionLabel("viaggi")} · Foto`;
    const navLabels = CONFIG.navLabels || {};
    if (navLabels[routeKey] && String(navLabels[routeKey]).trim()) {
      return String(navLabels[routeKey]).trim();
    }
    if (CATEGORY_LABELS[routeKey]) return CATEGORY_LABELS[routeKey];
    if (routeKey === "wip") return "WIP";
    return "Archivio";
  }

  function setActiveNav(route) {
    let activeEl = null;
    document.querySelectorAll("[data-nav]").forEach(el => {
      const isAct = el.dataset.nav === route;
      el.classList.toggle("active", isAct);
      if (isAct) {
        el.setAttribute("aria-current", "page");
        activeEl = el;
      } else {
        el.removeAttribute("aria-current");
      }
    });
    if (activeEl && window.innerWidth <= 860 && activeEl.closest(".nav-links")) {
      try {
        activeEl.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      } catch (_) {}
    }
  }

  // Navigazione da tastiera (Enter / Spazio) sulle fasce progetto e sul blocco In Evidenza
  app.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const card = e.target.closest && e.target.closest("[data-open-item]");
    if (card && e.target === card) {
      e.preventDefault();
      location.hash = `#item/${card.dataset.openItem}`;
    }
  });

  function getItemScore(item) {
    if (!item || item.valutazione === undefined || item.valutazione === null || item.valutazione === "") return null;
    const n = Number(String(item.valutazione).replace(",", "."));
    if (!Number.isFinite(n) || n < 0 || n > 10) return null;
    return Math.round(n * 10) / 10;
  }

  function buildTicketScoreHTML(score) {
    if (score === null || score === undefined) return "";
    return `<span class="ticket-score-sep" aria-hidden="true">·</span><span class="ticket-score-inline notranslate" title="Autovalutazione personale complessiva">${score.toFixed(1)}<small>/10</small></span>`;
  }

  function buildDetailScoreRulerHTML(score) {
    if (score === null || score === undefined) return "";
    const pct = Math.max(0, Math.min(100, (score / 10) * 100));
    let ticks = "";
    for (let i = 0; i <= 10; i++) {
      const major = i === 0 || i === 5 || i === 10 ? " is-major" : "";
      ticks += `<span class="${major.trim()}"></span>`;
    }
    return `
      <div class="dash-row is-score-row">
        <div class="dash-score-head">
          <span class="dash-label">Autovalutazione</span>
          <span class="dash-score-readout notranslate">${score.toFixed(1)}<small>/ 10</small></span>
        </div>
        <div class="cad-quota" aria-label="Autovalutazione ${score.toFixed(1)} su 10">
          <div class="cad-quota-rail">
            <div class="cad-quota-base" aria-hidden="true"></div>
            <div class="cad-quota-ticks" aria-hidden="true">${ticks}</div>
            <div class="cad-quota-active" style="width:${pct.toFixed(2)}%"></div>
            <div class="cad-quota-dot" style="left:${pct.toFixed(2)}%"></div>
          </div>
          <div class="cad-quota-scale notranslate" aria-hidden="true">
            <span>0</span><span>5</span><span>10</span>
          </div>
        </div>
        <span class="dash-score-note">Valutazione personale complessiva</span>
      </div>
    `;
  }

  // Ticket contestuale: nasconde la Categoria se siamo già dentro quella categoria
  function renderTicket(item, contextSection = "archivio") {
    const tax = resolveTaxonomy(item);
    const hideCategory = CATEGORY_KEYS.includes(contextSection);
    const tags = [];

    if (!hideCategory && tax.categoria) {
      tags.push(`<span class="tag-box">${escapeHtml(tax.categoria)}</span>`);
    }
    if (tax.sottotipo) {
      tags.push(`<span class="tag-box">${escapeHtml(tax.sottotipo)}</span>`);
    }
    if (item.tema) {
      tags.push(`<span class="tag-box">${escapeHtml(item.tema)}</span>`);
    }

    const score = contextSection !== "portfolio" ? getItemScore(item) : null;
    const scoreHTML = buildTicketScoreHTML(score);

    return `
      <div class="ticket">
        <div class="ticket-head-row">
          <div class="ticket-date notranslate">${escapeHtml(item.data)}</div>
          ${scoreHTML}
        </div>
        <div class="ticket-tags">
          ${tags.join("")}
        </div>
      </div>
    `;
  }

  function buildBandInlineVars(item) {
    const vars = [];
    if (item.altezzaFascia) vars.push(`--band-h:${item.altezzaFascia}px`);
    if (item.scalaTitolo) vars.push(`--title-scale:${item.scalaTitolo}`);
    if (item.dimCopertina) vars.push(`--cover-w:${item.dimCopertina}px`);
    if (item.coloreTesto && /^#[0-9a-fA-F]{6}$/.test(String(item.coloreTesto).trim())) {
      const tc = String(item.coloreTesto).trim();
      vars.push(`--band-ink:${tc}`);
      vars.push(`color:${tc}`);
    }
    return vars.length ? `style="${vars.join(";")}"` : "";
  }

  function getEffectiveAnim(item, isDetail) {
    const anim = item.animazione || "none";
    if (!isDetail) return anim;
    if (!item.animaInDettaglio || anim === "marquee-title") return "none";
    return anim;
  }

  function buildAnimAttrs(anim, mode) {
    if (!anim || anim === "none") return { cssClass: "", dataAttrs: "" };
    const isCss = window.KineticCatalog ? KineticCatalog.isCssAnim(anim) : true;
    const cssClass = isCss ? `anim-${anim}` : "";
    const dataAttrs = `data-anim="${escapeHtml(anim)}" data-anim-mode="${escapeHtml(mode || "auto")}"`;
    return { cssClass, dataAttrs };
  }

  function buildTitleHTML(item, tagName, baseClass, effectiveAnim) {
    const fontClass = `t-${item.stileTitolo || "italic-light"}`;
    const noTr = item.nonTradurreTitolo ? " notranslate" : "";
    const safeTitle = escapeHtml(item.titolo);
    if (effectiveAnim === "marquee-title") {
      const chunk = `<span>${safeTitle}</span><span>·</span>`;
      return `<${tagName} class="${baseClass} ${fontClass}${noTr}"><span class="title-marquee-track">${chunk}${chunk}${chunk}${chunk}</span></${tagName}>`;
    }
    if (effectiveAnim && effectiveAnim !== "none") {
      return `
        <div class="title-lock-slot">
          <span class="title-sizer ${baseClass} ${fontClass}${noTr}" aria-hidden="true">${safeTitle}</span>
          <div class="title-live-layer">
            <${tagName} class="${baseClass} ${fontClass}${noTr}">${safeTitle}</${tagName}>
          </div>
        </div>
      `;
    }
    return `<${tagName} class="${baseClass} ${fontClass}${noTr}">${safeTitle}</${tagName}>`;
  }

  function buildKineticBgHTML(item, effectiveAnim) {
    if (effectiveAnim !== "kinetic-bg") return "";
    const rep = `<span>${escapeHtml(item.titolo)}</span>`.repeat(6);
    return `<div class="kinetic-bg-wrap notranslate" aria-hidden="true"><div class="kinetic-bg-track">${rep}${rep}</div></div>`;
  }

  function renderCoverEl(url, className, alt, tipoHint, eager = false) {
    if (!url) return "";
    if (window.GiparcMedia) {
      return window.GiparcMedia.buildCoverMediaHTML(url, className, alt, tipoHint, eager);
    }
    return `<img class="${className}" src="${url}" alt="${escapeHtml(alt)}" ${eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"'}>`;
  }

  /* ================= PRELOADER PROGRESSIVO A BATCH + TRANSIZIONE RAPIDA CON GEKO ================= */
  function ensurePostLoader() {
    if (postLoaderEl && document.body.contains(postLoaderEl)) return postLoaderEl;
    const gekoSvg = (window.GiparcGeko && typeof window.GiparcGeko.buildGekoSVG === "function")
      ? window.GiparcGeko.buildGekoSVG()
      : `<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="5"/></svg>`;
    postLoaderEl = document.createElement("div");
    postLoaderEl.className = "gpost-loader";
    postLoaderEl.setAttribute("aria-hidden", "true");
    postLoaderEl.innerHTML = `
      <div class="gpost-loader-card">
        <div class="gpost-loader-geko">${gekoSvg}</div>
        <div class="gpost-loader-track"><div class="gpost-loader-fill" id="gpost-loader-fill"></div></div>
        <div class="gpost-loader-label" id="gpost-loader-label">Caricamento scatti...</div>
      </div>
    `;
    document.body.appendChild(postLoaderEl);
    return postLoaderEl;
  }

  function preloadSingleImage(url) {
    return new Promise((resolve) => {
      if (!url || (window.GiparcMedia && window.GiparcMedia.isVideoUrl(url))) {
        resolve();
        return;
      }
      const img = new Image();
      img.decoding = "async";
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        if (typeof img.decode === "function") {
          img.decode().catch(() => {}).finally(resolve);
        } else {
          resolve();
        }
      };
      img.onload = done;
      img.onerror = () => { if (!settled) { settled = true; resolve(); } };
      img.src = url;
      if (img.complete) done();
    });
  }

  function startOrderedImagePreload(urls, opts = {}) {
    const myToken = ++preloadToken;
    const cleanUrls = [...new Set((urls || []).filter(u => typeof u === "string" && u && !(window.GiparcMedia && window.GiparcMedia.isVideoUrl(u))))];
    if (!cleanUrls.length) {
      if (window.GiparcLoader) window.GiparcLoader.hide(0);
      else if (postLoaderEl) postLoaderEl.classList.remove("is-active");
      return;
    }

    const criticalCount = Math.min(cleanUrls.length, Number(opts.criticalCount) || 5);
    const criticalUrls = cleanUrls.slice(0, criticalCount);
    const backgroundUrls = cleanUrls.slice(criticalCount);

    // Controlla se le immagini critiche sono gia in cache del browser
    const uncachedCritical = criticalUrls.filter(u => {
      const probe = new Image();
      probe.src = u;
      return !probe.complete;
    });

    let loaderClosed = true;
    let safetyTimer = 0;

    if (opts.showTransition && uncachedCritical.length > 0) {
      const labelText = opts.label || "Preparazione immagini...";
      if (window.GiparcLoader) {
        window.GiparcLoader.show({ mode: "site", label: labelText, progress: 18 });
      } else {
        const loader = ensurePostLoader();
        const fill = loader.querySelector("#gpost-loader-fill");
        const lbl = loader.querySelector("#gpost-loader-label");
        if (fill) fill.style.width = "18%";
        if (lbl) lbl.textContent = labelText;
        loader.classList.add("is-active");
      }
      loaderClosed = false;

      const closeLoader = () => {
        if (loaderClosed) return;
        loaderClosed = true;
        clearTimeout(safetyTimer);
        if (window.GiparcLoader) {
          if (myToken === preloadToken) window.GiparcLoader.hide(110);
        } else if (postLoaderEl) {
          const fill = postLoaderEl.querySelector("#gpost-loader-fill");
          if (fill) fill.style.width = "100%";
          setTimeout(() => {
            if (myToken === preloadToken && postLoaderEl) postLoaderEl.classList.remove("is-active");
          }, 90);
        }
      };

      // Timeout massimo di sicurezza (~1.5s) per non bloccare mai chi ha connessione lenta
      safetyTimer = setTimeout(closeLoader, 1500);

      let critDone = 0;
      Promise.all(criticalUrls.map(u => preloadSingleImage(u).then(() => {
        if (myToken !== preloadToken) return;
        critDone++;
        if (!loaderClosed) {
          const pct = Math.round(18 + (critDone / criticalUrls.length) * 82);
          if (window.GiparcLoader) {
            window.GiparcLoader.setProgress(pct);
          } else if (postLoaderEl) {
            const fill = postLoaderEl.querySelector("#gpost-loader-fill");
            if (fill) fill.style.width = `${pct}%`;
          }
        }
      }))).then(() => {
        if (myToken === preloadToken) closeLoader();
      });
    } else {
      if (window.GiparcLoader) window.GiparcLoader.hide(0);
      else if (postLoaderEl) postLoaderEl.classList.remove("is-active");
      criticalUrls.forEach(preloadSingleImage);
    }

    // Continua silenziosamente in background a piccoli batch ordinati dall'alto verso il basso
    if (backgroundUrls.length) {
      (async () => {
        const BATCH = 4;
        for (let i = 0; i < backgroundUrls.length; i += BATCH) {
          if (myToken !== preloadToken) return;
          const slice = backgroundUrls.slice(i, i + BATCH);
          await Promise.all(slice.map(preloadSingleImage));
        }
      })();
    }
  }

  function renderBand(item, contextSection = "archivio") {
    const bgClass = `bg-${item.colore || "grigio"}`;
    const effectiveAnim = getEffectiveAnim(item, false);
    const { cssClass, dataAttrs } = buildAnimAttrs(effectiveAnim, item.ritmoAnimazione);
    const inlineVars = buildBandInlineVars(item);
    const ratioClass = `ratio-${item.formatoCopertina || "auto"}`;
    const coverSrc = item.copertina || "";
    const isFullBleed = item.layout === "fullbleed" && Boolean(coverSrc);
    const a11yAttrs = `tabindex="0" role="link" data-open-item="${escapeHtml(item.id)}" aria-label="Apri ${escapeHtml(item.titolo)}" onclick="location.hash='#item/${item.id}'"`;

    if (isFullBleed) {
      const contrastClass = item.contrastoFoto === "dark" ? "ink-dark" : "ink-light";
      return `
        <section class="band band-hero band-fullbleed ${contrastClass} ${cssClass}" ${dataAttrs} ${inlineVars} ${a11yAttrs}>
          ${renderCoverEl(coverSrc, "band-bg-photo", item.titolo, item.copertinaTipo)}
          <div class="band-bg-scrim"></div>
          ${buildKineticBgHTML(item, effectiveAnim)}
          ${renderTicket(item, contextSection)}
          <div class="band-hero-center">
            ${buildTitleHTML(item, "h2", "band-title", effectiveAnim)}
            ${item.sottotitolo ? `<p class="band-subtitle">${escapeHtml(item.sottotitolo)}</p>` : ""}
          </div>
          <div></div>
        </section>
      `;
    }

    if (item.layout === "compact") {
      return `
        <section class="band band-compact ${bgClass} ${cssClass}" ${dataAttrs} ${inlineVars} ${a11yAttrs}>
          ${buildKineticBgHTML(item, effectiveAnim)}
          ${renderTicket(item, contextSection)}
          <div class="compact-main">
            ${buildTitleHTML(item, "h2", "compact-title", effectiveAnim)}
            ${item.sottotitolo ? `<p class="band-subtitle">${escapeHtml(item.sottotitolo)}</p>` : ""}
          </div>
        </section>
      `;
    }

    return `
      <section class="band band-hero ${bgClass} ${cssClass}" ${dataAttrs} ${inlineVars} ${a11yAttrs}>
        ${buildKineticBgHTML(item, effectiveAnim)}
        ${renderTicket(item, contextSection)}
        <div class="band-hero-center">
          ${coverSrc ? renderCoverEl(coverSrc, `hero-thumb ${ratioClass}`, item.titolo, item.copertinaTipo) : ""}
          ${buildTitleHTML(item, "h2", "band-title", effectiveAnim)}
          ${item.sottotitolo ? `<p class="band-subtitle">${escapeHtml(item.sottotitolo)}</p>` : ""}
        </div>
        <div></div>
      </section>
    `;
  }

  function renderFeaturedBlock() {
    const featId = CONFIG.featuredId;
    if (!featId) return "";
    const item = PUBLIC_ITEMS.find(x => x.id === featId);
    if (!item) return "";

    const imgUrl = item.copertina || (item.galleria && item.galleria[0]?.url) || "";
    const mediaTipo = item.copertina ? item.copertinaTipo : (item.galleria && item.galleria[0]?.tipo);
    const bgClass = `bg-${CONFIG.featuredColor || "bianco"}`;
    const label = CONFIG.featuredLabel || "In evidenza";
    const layout = CONFIG.featuredLayout || "split-left";
    const layoutClass = layout === "split-left" ? "" : `feat-${layout}`;
    const titleFontClass = CONFIG.featuredTitleStyle ? `t-${CONFIG.featuredTitleStyle}` : "";
    const noTr = item.nonTradurreTitolo ? " notranslate" : "";
    const coverRatioClass = CONFIG.featuredCoverRatio ? `ratio-${CONFIG.featuredCoverRatio}` : "";
    const showAbstract = CONFIG.featuredShowAbstract !== false;
    const featStyle = CONFIG.featuredHeight ? `style="--feat-h:${CONFIG.featuredHeight}px;"` : "";
    const showCaption = Boolean(item.didascaliaCopertina) && !isSameText(item.didascaliaCopertina, item.titolo);
    const a11yAttrs = `tabindex="0" role="link" data-open-item="${escapeHtml(item.id)}" aria-label="In evidenza: ${escapeHtml(item.titolo)}" onclick="location.hash='#item/${item.id}'"`;

    if (layout === "fullbleed" && imgUrl) {
      return `
        <section class="featured-section feat-fullbleed" ${featStyle} ${a11yAttrs}>
          ${renderCoverEl(imgUrl, "band-bg-photo", item.titolo, mediaTipo)}
          <div class="band-bg-scrim"></div>
          <div class="featured-grid">
            <div class="featured-content">
              <div class="featured-meta-row">
                <span class="featured-pill">${escapeHtml(label)}</span>
                <span class="notranslate">${escapeHtml(item.data)}</span>
              </div>
              <h2 class="featured-title ${titleFontClass}${noTr}">${escapeHtml(item.titolo)}</h2>
              ${showAbstract && item.abstract ? `<p class="featured-abstract">${escapeHtml(item.abstract)}</p>` : ""}
              <span class="btn-black">Esplora progetto →</span>
            </div>
          </div>
        </section>
      `;
    }

    return `
      <section class="featured-section ${bgClass} ${layoutClass}" ${featStyle} ${a11yAttrs}>
        <div class="featured-grid">
          ${imgUrl ? `
            <div class="featured-media">
              <div class="featured-media-frame ${coverRatioClass}">
                ${renderCoverEl(imgUrl, "", item.titolo, mediaTipo)}
              </div>
              ${showCaption ? `<div class="featured-caption">${escapeHtml(item.didascaliaCopertina)}</div>` : ""}
            </div>
          ` : ""}
          <div class="featured-content" ${!imgUrl ? 'style="grid-column:1/-1;"' : ""}>
            <div class="featured-meta-row">
              <span class="featured-pill">${escapeHtml(label)}</span>
              <span class="notranslate">${escapeHtml(item.data)}</span>
            </div>
            <h2 class="featured-title ${titleFontClass}${noTr}">${escapeHtml(item.titolo)}</h2>
            ${showAbstract && item.abstract ? `<p class="featured-abstract">${escapeHtml(item.abstract)}</p>` : ""}
            <span class="btn-black">Esplora progetto →</span>
          </div>
        </div>
      </section>
    `;
  }

  function enrichGalleryForPost(item) {
    const raw = Array.isArray(item && item.galleria) ? item.galleria : [];
    const luogo = String((item && item.luogo) || (item && item.titolo) || "").trim();
    const data = String((item && item.data) || "").trim();
    const metaVisibility = (item && item.metaVisibility && typeof item.metaVisibility === "object")
      ? item.metaVisibility
      : { gps: true, dateTime: true, camera: true };
    return raw.map(entry => Object.assign({}, entry, {
      luogo: entry.luogo || luogo,
      data: entry.data || data,
      postTitle: item.titolo || "",
      postId: item.id || "",
      colore: item.colore || "grigio",
      metaVisibility
    }));
  }

  function isItemInAllPhotos(item) {
    if (!item || isWipOrAbandoned(item)) return false;
    if (typeof item.inTutteLeFoto === "boolean") return item.inTutteLeFoto;
    return resolveTaxonomy(item).catKey === "viaggi";
  }

  function collectAllTravelPhotos(posts) {
    const out = [];
    (posts || []).forEach(post => {
      if (!isItemInAllPhotos(post)) return;
      const gal = enrichGalleryForPost(post);
      gal.forEach(entry => {
        const src = entry && (entry.url || entry.src);
        if (!src) return;
        if (window.GiparcMedia && window.GiparcMedia.isVideoEntry(entry)) return;
        out.push(entry);
      });
    });
    return out;
  }

  // ================= VISTE LISTA PRINCIPALI =================
  function renderListView(section, animateCountBump) {
    if (window.KineticEngine) KineticEngine.destroy(app);
    const isViaggiPhotos = section === "viaggi" && viaggiViewMode === "photos";
    lastListRoute = isViaggiPhotos ? "viaggi-foto" : section;
    setActiveNav(section);

    // Annulla eventuale schermata di caricamento se siamo nelle viste lista / Home
    if (!isViaggiPhotos) {
      ++preloadToken;
      if (postLoaderEl) postLoaderEl.classList.remove("is-active");
    }

    // Controllo Cantiere / Congelamento per singola sezione
    if (!searchQuery && window.GiparcCantiere && window.GiparcCantiere.isSectionBlocked(section, CONFIG)) {
      app.innerHTML = window.GiparcCantiere.buildSectionHTML(section, null, CONFIG);
      window.scrollTo(0, 0);
      syncLogoDock(true);
      return;
    }

    let baseItems = PUBLIC_ITEMS;
    if (!searchQuery) {
      if (CATEGORY_KEYS.includes(section)) {
        // Nelle categorie tematiche entrano solo i post Completati (mai WIP/Abbandonati)
        baseItems = PUBLIC_ITEMS.filter(i => resolveTaxonomy(i).catKey === section && !isWipOrAbandoned(i));
      } else if (section === "wip") {
        baseItems = PUBLIC_ITEMS.filter(i => isWipOrAbandoned(i));
      }
    }

    function matchesNonScoreFilters(item) {
      const tax = resolveTaxonomy(item);
      if (searchQuery) {
        const hay = [
          item.titolo, item.sottotitolo, item.abstract,
          tax.categoria, tax.sottotipo, item.tema,
          item.luogo, item.strumenti, item.committente,
          item.collaboratori, item.materiali, item.macchine,
          item.attrezzatura, item.stack, item.piattaforma,
          ...(Array.isArray(item.schedaTecnica) ? item.schedaTecnica.map(r => `${r.label || ""} ${r.value || ""}`) : [])
        ].join(" ").toLowerCase();
        if (!hay.includes(searchQuery)) return false;
      }
      if (filterState.anno !== "all" && item.anno !== filterState.anno) return false;
      if (!CATEGORY_KEYS.includes(section) && filterState.cat !== "all" && tax.catKey !== filterState.cat) return false;
      if (CATEGORY_KEYS.includes(section) && filterState.sottotipo !== "all" && tax.sottotipo !== filterState.sottotipo) return false;
      if (filterState.tema !== "all" && item.tema !== filterState.tema) return false;
      return true;
    }

    function matchesScoreState(item, st) {
      const needScore = Boolean(st.votoOnlyRated) || (Number(st.votoMin) > 0) || (Number(st.votoMax) < 10) || (st.votoChip && st.votoChip !== "all");
      if (!needScore) return true;
      const sc = getItemScore(item);
      if (sc === null) return false;
      if (sc < Number(st.votoMin || 0)) return false;
      if (sc > Number(st.votoMax !== undefined ? st.votoMax : 10)) return false;
      return true;
    }

    function applyScoreSort(list, sortMode) {
      if (sortMode !== "desc" && sortMode !== "asc") return list;
      return list.slice().sort((a, b) => {
        const sa = getItemScore(a);
        const sb = getItemScore(b);
        if (sa === null && sb === null) return 0;
        if (sa === null) return 1;
        if (sb === null) return -1;
        return sortMode === "desc" ? (sb - sa) : (sa - sb);
      });
    }

    function isScoreActive(st) {
      return Boolean(
        st.votoOnlyRated ||
        Number(st.votoMin) > 0 ||
        Number(st.votoMax) < 10 ||
        (st.votoChip && st.votoChip !== "all") ||
        (st.votoSort && st.votoSort !== "recent")
      );
    }

    function getScoreButtonLabel(st) {
      const parts = [];
      if (st.votoChip === "8plus") parts.push("8.0+");
      else if (st.votoChip === "6to79") parts.push("6.0-7.9");
      else if (st.votoChip === "under6") parts.push("< 6.0");
      else if (Number(st.votoMin) > 0) parts.push(`≥ ${Number(st.votoMin).toFixed(1)}`);
      else if (st.votoOnlyRated) parts.push("Valutati");

      const arrow = st.votoSort === "desc" ? "↓" : (st.votoSort === "asc" ? "↑" : "");
      if (!parts.length && !arrow) return "Voto";
      if (!parts.length && arrow) return `Voto ${arrow}`;
      return `Voto: ${parts.join(" ")}${arrow ? " " + arrow : ""}`;
    }

    const nonScoreFiltered = baseItems.filter(matchesNonScoreFilters);
    const filtered = applyScoreSort(
      nonScoreFiltered.filter(it => matchesScoreState(it, filterState)),
      filterState.votoSort
    );

    const years = [...new Set([CURRENT_YEAR, ...getUnique(baseItems, i => i.anno)])].sort().reverse();
    const subtypes = getUnique(baseItems, i => resolveTaxonomy(i).sottotipo);
    const themes = getUnique(baseItems, i => i.tema);

    const introText = CONFIG.intro_it || CONFIG.intro || "";
    const ownerUpper = (CONFIG.nome || "GIACOMO PARRAVICINI").toUpperCase();
    const heroEyebrow = (CONFIG.heroEyebrow || "").trim() || `BY ${ownerUpper} · ARCHIVE & PLAYGROUND`;

    const archiveHeroHTML = section === "archivio" && !searchQuery ? `
      <section class="archive-hero">
        <div class="archive-hero-grid">
          <div class="archive-hero-logo-slot" id="hero-logo-slot">
            <a href="#archivio" class="hero-brand-link giparc-trigger notranslate" id="hero-logo-inline" aria-label="GIP-ARC">${BRAND_SVG}</a>
          </div>
          <div class="archive-hero-copy">
            <div class="archive-eyebrow notranslate">${escapeHtml(heroEyebrow)}</div>
            ${introText ? `<p class="intro-text">${escapeHtml(introText)}</p>` : ""}
          </div>
        </div>
      </section>
      ${buildMarqueeHTML()}
      ${renderFeaturedBlock()}
    ` : "";

    const allPhotosPool = section === "viaggi" ? PUBLIC_ITEMS.filter(isItemInAllPhotos) : [];
    const totalViaggiPhotosAll = section === "viaggi" ? collectAllTravelPhotos(allPhotosPool).length : 0;
    const filteredViaggiPhotos = isViaggiPhotos
      ? collectAllTravelPhotos(allPhotosPool.filter(matchesNonScoreFilters))
      : [];

    const globeHidden = window.GiparcCantiere && window.GiparcCantiere.getSectionStatus("mappamondo", CONFIG) === "hidden";
    const openGlobeBtn = section === "viaggi" && !globeHidden ? `
      <a href="mappamondo.html" class="btn-black btn-globe-cta">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="2" y1="12" x2="22" y2="12"></line>
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
        </svg>
        Mappamondo 3D →
      </a>
    ` : "";

    const viaggiModeSwitchHTML = section === "viaggi" ? `
      <div class="viaggi-mode-switch" role="tablist" aria-label="Modalità vista Viaggi">
        <button type="button" role="tab" aria-selected="${!isViaggiPhotos}" class="viaggi-mode-btn ${!isViaggiPhotos ? "is-active" : ""}" data-viaggi-mode="diari">Diari</button>
        <button type="button" role="tab" aria-selected="${isViaggiPhotos}" class="viaggi-mode-btn ${isViaggiPhotos ? "is-active" : ""}" data-viaggi-mode="photos">
          <span>Tutte le foto</span>
          <span class="viaggi-mode-pill notranslate">${isViaggiPhotos ? filteredViaggiPhotos.length : totalViaggiPhotosAll}</span>
        </button>
      </div>
    ` : "";

    const secondFilterHTML = CATEGORY_KEYS.includes(section)
      ? (subtypes.length ? `
          <select class="filter-select" id="f-sottotipo" aria-label="Filtra per sottotipo">
            <option value="all">Sottotipo</option>
            ${subtypes.map(st => `<option value="${escapeHtml(st)}" ${filterState.sottotipo === st ? "selected" : ""}>${escapeHtml(st)}</option>`).join("")}
          </select>
        ` : "")
      : `
          <select class="filter-select" id="f-cat" aria-label="Filtra per categoria">
            <option value="all">Categoria</option>
            ${CATEGORY_KEYS.map(ck => `<option value="${escapeHtml(ck)}" ${filterState.cat === ck ? "selected" : ""}>${escapeHtml(CATEGORY_LABELS[ck])}</option>`).join("")}
          </select>
        `;

    const displayCount = isViaggiPhotos ? filteredViaggiPhotos.length : filtered.length;
    const countWord = isViaggiPhotos
      ? (displayCount === 1 ? "scatto" : "scatti")
      : (displayCount === 1 ? "elemento" : "elementi");
    const scoreActive = isScoreActive(filterState);
    const hasActiveFilters = Boolean(
      searchQuery ||
      filterState.anno !== "all" ||
      filterState.cat !== "all" ||
      filterState.sottotipo !== "all" ||
      filterState.tema !== "all" ||
      scoreActive
    );

    const emptyHTML = `
      <div class="empty-state">
        <div style="margin-bottom:14px;">${isViaggiPhotos ? "Nessuna foto trovata con i filtri attuali." : "Nessun elemento trovato con i filtri attuali."}</div>
        ${hasActiveFilters && baseItems.length > 0
          ? `<button type="button" class="btn-black" id="btn-reset-filters">Mostra tutti</button>`
          : ""}
      </div>
    `;

    let mainContentHTML = "";
    if (isViaggiPhotos) {
      currentGallery = filteredViaggiPhotos;
      currentLbContext = { title: `${getSectionLabel("viaggi")} · Foto`, showPostLink: true };
      mainContentHTML = filteredViaggiPhotos.length ? `
        <section class="travel-photos-stage" aria-label="Tutte le foto dei viaggi">
          <div class="travel-photos-grid">
            ${filteredViaggiPhotos.map((ph, idx) => {
              const badge = [ph.luogo, ph.data].filter(Boolean).join(" · ");
              const eagerAttr = idx < 12 ? 'loading="eager" fetchpriority="high"' : 'loading="lazy" decoding="async"';
              return `
                <button type="button" class="travel-photo-tile" onclick="openLightbox(${idx})" aria-label="${escapeHtml(badge || ph.caption || `Foto ${idx + 1}`)}">
                  <img src="${escapeHtml(ph.url || ph.src)}" alt="${escapeHtml(ph.caption || badge || "Foto viaggio")}" ${eagerAttr}>
                  ${badge ? `<span class="travel-photo-tile-badge">${escapeHtml(badge)}</span>` : ""}
                </button>
              `;
            }).join("")}
          </div>
        </section>
      ` : emptyHTML;
    } else {
      mainContentHTML = filtered.length ? filtered.map(it => renderBand(it, section)).join("") : emptyHTML;
    }

    const hasSecondFilter = Boolean(secondFilterHTML && secondFilterHTML.trim());
    const hasVotoFilter = section === "archivio" || section === "progetti";
    const filterCount = 2 + (hasSecondFilter ? 1 : 0) + (hasVotoFilter ? 1 : 0);

    app.innerHTML = `
      ${archiveHeroHTML}

      <div class="filter-bar has-${filterCount}-filters">
        <select class="filter-select" id="f-anno" aria-label="Filtra per anno">
          ${years.map(y => `<option value="${escapeHtml(y)}" ${filterState.anno === y ? "selected" : ""}>${escapeHtml(y)}</option>`).join("")}
          <option value="all" ${filterState.anno === "all" ? "selected" : ""}>Tutti gli anni</option>
        </select>

        ${secondFilterHTML}

        <select class="filter-select" id="f-tema" aria-label="Filtra per tema o tag">
          <option value="all">Tema / Tag</option>
          ${themes.map(th => `<option value="${escapeHtml(th)}" ${filterState.tema === th ? "selected" : ""}>${escapeHtml(th)}</option>`).join("")}
        </select>

        ${hasVotoFilter ? `
          <button type="button" class="filter-select filter-score-btn ${scoreActive ? "is-active" : ""}" id="btn-score-filter" aria-haspopup="dialog" aria-expanded="false" aria-label="Filtra o ordina per autovalutazione">
            <span>${escapeHtml(getScoreButtonLabel(filterState))}</span>
          </button>
        ` : ""}

        <div class="filter-right ${section === "viaggi" ? "is-viaggi" : ""}">
          ${section === "viaggi" ? `
            ${viaggiModeSwitchHTML}
            <div class="viaggi-subrow">
              <span class="filter-count" id="filter-count">
                ${searchQuery ? `Risultati per "${escapeHtml(searchQuery)}" · ` : ""}${displayCount} ${countWord}
              </span>
              ${openGlobeBtn}
            </div>
          ` : `
            <span class="filter-count" id="filter-count">
              ${searchQuery ? `Risultati per "${escapeHtml(searchQuery)}" · ` : ""}${displayCount} ${countWord}
            </span>
            ${openGlobeBtn}
          `}
        </div>
      </div>

      <main>
        ${mainContentHTML}
      </main>
    `;

    initInteractiveMarquee(app);

    app.querySelectorAll("[data-viaggi-mode]").forEach(btn => {
      btn.addEventListener("click", () => {
        const nextMode = btn.getAttribute("data-viaggi-mode") === "photos" ? "photos" : "diari";
        if (nextMode === viaggiViewMode) return;
        viaggiViewMode = nextMode;
        if (nextMode === "photos") {
          filterState.anno = "all";
        }
        const targetHash = nextMode === "photos" ? "#viaggi-foto" : "#viaggi";
        if (location.hash !== targetHash) {
          history.replaceState(null, "", targetHash);
        }
        renderListView("viaggi", true);
      });
    });

    if (isViaggiPhotos && filteredViaggiPhotos.length > 0) {
      startOrderedImagePreload(filteredViaggiPhotos.map(p => p.url || p.src), {
        showTransition: true,
        criticalCount: 9,
        label: "Caricamento galleria viaggi..."
      });
    }

    const resetBtn = document.getElementById("btn-reset-filters");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        filterState = {
          anno: "all", cat: "all", sottotipo: "all", tema: "all",
          voto: "all", votoSort: "recent", votoMin: 0, votoMax: 10, votoChip: "all", votoOnlyRated: false
        };
        if (searchQuery) {
          searchQuery = "";
          if (searchInput) searchInput.value = "";
          topbar.classList.remove("search-open");
        }
        renderListView(section, true);
      });
    }

    document.getElementById("f-anno").addEventListener("change", e => {
      filterState.anno = e.target.value;
      renderListView(section, true);
    });
    const fCat = document.getElementById("f-cat");
    if (fCat) fCat.addEventListener("change", e => {
      filterState.cat = e.target.value;
      renderListView(section, true);
    });
    const fSub = document.getElementById("f-sottotipo");
    if (fSub) fSub.addEventListener("change", e => {
      filterState.sottotipo = e.target.value;
      renderListView(section, true);
    });
    document.getElementById("f-tema").addEventListener("change", e => {
      filterState.tema = e.target.value;
      renderListView(section, true);
    });

    const scoreBtn = document.getElementById("btn-score-filter");
    if (scoreBtn) {
      scoreBtn.addEventListener("click", () => {
        openScoreFilterSheet(scoreBtn, nonScoreFiltered, section, matchesScoreState, isScoreActive);
      });
    }

    if (animateCountBump && window.KineticEngine) {
      KineticEngine.bump(document.getElementById("filter-count"));
    }

    requestAnimationFrame(() => {
      syncLogoDock(true);
      if (window.GiparcCustomAssets) {
        window.GiparcCustomAssets.applyAll(CONFIG, document);
        window.GiparcCustomAssets.mountCustomAnimations(app, CONFIG, false);
      }
      if (window.KineticEngine) KineticEngine.init(app);
      if (window.GiparcGeko) {
        const heroSlot = document.getElementById("hero-logo-slot");
        window.GiparcGeko.onRouteChange(section, section === "archivio" && !searchQuery ? heroSlot : null, CONFIG);
      }
    });
  }

  /* ================= PANNELLO FILTRO AUTOVALUTAZIONE (BOTTOM SHEET MOBILE / POPOVER DESKTOP) ================= */
  let scoreBackdropEl = null;
  let scorePanelEl = null;
  let scoreAnchorBtn = null;
  let scoreDraft = null;
  let scoreCtx = null;

  let scoreSheetLocked = false;

  function closeScoreFilterSheet(fromPopstate = false) {
    const wasOpen = Boolean(scorePanelEl && scorePanelEl.classList.contains("is-open"));
    if (scoreBackdropEl) {
      scoreBackdropEl.classList.remove("is-open", "is-popover");
      scoreBackdropEl.style.opacity = "";
      scoreBackdropEl.style.transition = "";
    }
    if (scorePanelEl) {
      scorePanelEl.classList.remove("is-open");
      scorePanelEl.style.transform = "";
      scorePanelEl.style.transition = "";
    }
    if (scoreAnchorBtn) scoreAnchorBtn.setAttribute("aria-expanded", "false");
    if (scoreSheetLocked) {
      if (window.GiparcSheet) window.GiparcSheet.unlockBody();
      else document.body.style.overflow = "";
      scoreSheetLocked = false;
    } else {
      document.body.style.overflow = "";
    }
    if (wasOpen && window.GiparcSheet) {
      window.GiparcSheet.popOverlay("score-filter", fromPopstate);
    }
    scoreAnchorBtn = null;
    scoreCtx = null;
  }

  function ensureScoreSheetDOM() {
    if (scorePanelEl && document.body.contains(scorePanelEl)) return;
    scoreBackdropEl = document.createElement("div");
    scoreBackdropEl.className = "score-sheet-backdrop";
    scorePanelEl = document.createElement("div");
    scorePanelEl.className = "score-sheet-panel";
    scorePanelEl.setAttribute("role", "dialog");
    scorePanelEl.setAttribute("aria-modal", "true");
    scorePanelEl.setAttribute("aria-label", "Filtra e ordina per autovalutazione");
    document.body.appendChild(scoreBackdropEl);
    document.body.appendChild(scorePanelEl);

    scoreBackdropEl.addEventListener("click", () => {
      closeScoreFilterSheet();
    });

    if (window.GiparcSheet) {
      window.GiparcSheet.attachDrag({
        panel: scorePanelEl,
        backdrop: scoreBackdropEl,
        scrollEl: () => scorePanelEl,
        headerSelector: ".score-sheet-head, .score-sheet-handle",
        isMobileFn: () => Boolean(window.innerWidth <= 780 && scorePanelEl.classList.contains("is-open")),
        onClose: () => closeScoreFilterSheet(false)
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && scorePanelEl && scorePanelEl.classList.contains("is-open")) {
        e.preventDefault();
        closeScoreFilterSheet();
      }
    });
  }

  function openScoreFilterSheet(anchorBtn, poolItems, section, matchesFn, isActiveFn) {
    ensureScoreSheetDOM();
    if (scorePanelEl.classList.contains("is-open") && scoreAnchorBtn === anchorBtn) {
      closeScoreFilterSheet();
      return;
    }
    scoreAnchorBtn = anchorBtn;
    scoreAnchorBtn.setAttribute("aria-expanded", "true");

    scoreDraft = {
      votoSort: filterState.votoSort || "recent",
      votoMin: Number(filterState.votoMin) || 0,
      votoMax: filterState.votoMax !== undefined ? Number(filterState.votoMax) : 10,
      votoChip: filterState.votoChip || "all",
      votoOnlyRated: Boolean(filterState.votoOnlyRated)
    };
    scoreCtx = { poolItems, section, matchesFn, isActiveFn };

    const ratedScores = poolItems
      .map(it => getItemScore(it))
      .filter(sc => sc !== null);

    const renderPanel = () => {
      const d = scoreDraft;
      const matched = poolItems.filter(it => matchesFn(it, d));
      const cnt = matched.length;
      const word = cnt === 1 ? "elemento" : "elementi";
      const activeNow = isActiveFn(d);

      let rangeLabel = "Tutte le fasce";
      if (d.votoChip === "8plus") rangeLabel = "8.0 - 10.0";
      else if (d.votoChip === "6to79") rangeLabel = "6.0 - 7.9";
      else if (d.votoChip === "under6") rangeLabel = "< 6.0";
      else if (d.votoMin > 0) rangeLabel = `≥ ${d.votoMin.toFixed(1)} / 10`;

      const dotsHTML = ratedScores.map(sc => {
        const leftPct = Math.max(0, Math.min(100, (sc / 10) * 100));
        const inRange = sc >= d.votoMin && sc <= d.votoMax;
        return `<span class="score-dist-dot ${inRange ? "is-match" : ""}" style="left:${leftPct.toFixed(1)}%" title="${sc.toFixed(1)}/10"></span>`;
      }).join("");

      scorePanelEl.innerHTML = `
        <div class="score-sheet-handle" id="score-sheet-handle" aria-hidden="true"></div>
        <div class="score-sheet-head">
          <div>
            <div class="score-sheet-title">Autovalutazione</div>
            <div class="score-sheet-sub">Scala personale 0-10: processo, risultato e skill</div>
          </div>
          <div class="score-sheet-head-actions">
            ${activeNow ? `<button type="button" class="score-reset-btn" id="score-btn-reset">Reset</button>` : ""}
            <button type="button" class="score-close-btn" id="score-btn-close" aria-label="Chiudi">×</button>
          </div>
        </div>

        <div class="score-sec">
          <div class="score-sec-head">
            <span class="score-sec-label">Ordinamento</span>
          </div>
          <div class="score-seg" role="group" aria-label="Ordinamento per voto">
            <button type="button" class="score-seg-btn ${d.votoSort === "recent" ? "is-active" : ""}" data-score-sort="recent">Recenti</button>
            <button type="button" class="score-seg-btn ${d.votoSort === "desc" ? "is-active" : ""}" data-score-sort="desc">Voto più alto</button>
            <button type="button" class="score-seg-btn ${d.votoSort === "asc" ? "is-active" : ""}" data-score-sort="asc">Voto più basso</button>
          </div>
        </div>

        <div class="score-sec">
          <div class="score-sec-head">
            <span class="score-sec-label">Soglia minima</span>
            <span class="score-sec-val notranslate" id="score-range-readout">${rangeLabel}</span>
          </div>
          <div class="score-ruler-box">
            <div class="score-dist-row" id="score-dist-row" aria-hidden="true">${dotsHTML}</div>
            <input type="range" class="score-range-input" id="score-range-min" min="0" max="10" step="0.5" value="${d.votoChip === "under6" ? 0 : d.votoMin}" aria-label="Soglia minima autovalutazione">
            <div class="score-ruler-marks notranslate" aria-hidden="true">
              <span>0</span><span>2</span><span>4</span><span>6</span><span>8</span><span>10</span>
            </div>
          </div>
          <div class="score-chips">
            <button type="button" class="score-chip ${d.votoChip === "all" && d.votoMin === 0 && d.votoMax === 10 ? "is-active" : ""}" data-score-chip="all">Tutti</button>
            <button type="button" class="score-chip ${d.votoChip === "8plus" ? "is-active" : ""}" data-score-chip="8plus">8.0+</button>
            <button type="button" class="score-chip ${d.votoChip === "6to79" ? "is-active" : ""}" data-score-chip="6to79">6.0-7.9</button>
            <button type="button" class="score-chip ${d.votoChip === "under6" ? "is-active" : ""}" data-score-chip="under6">&lt; 6.0</button>
          </div>
        </div>

        <label class="score-switch-row">
          <span class="score-switch-text">
            <span class="score-switch-title">Solo progetti valutati</span>
            <span class="score-switch-hint notranslate">${ratedScores.length} valutati su ${poolItems.length} in vista</span>
          </span>
          <input type="checkbox" class="score-switch-input" id="score-only-rated" ${d.votoOnlyRated ? "checked" : ""}>
        </label>

        <button type="button" class="score-apply-cta" id="score-btn-apply">Mostra ${cnt} ${word}</button>
      `;

      const commitAndClose = () => {
        filterState.votoSort = scoreDraft.votoSort;
        filterState.votoMin = scoreDraft.votoMin;
        filterState.votoMax = scoreDraft.votoMax;
        filterState.votoChip = scoreDraft.votoChip;
        filterState.votoOnlyRated = scoreDraft.votoOnlyRated;
        closeScoreFilterSheet();
        renderListView(section, true);
      };

      const closeBtn = scorePanelEl.querySelector("#score-btn-close");
      if (closeBtn) closeBtn.addEventListener("click", closeScoreFilterSheet);

      const resetBtn = scorePanelEl.querySelector("#score-btn-reset");
      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          scoreDraft = { votoSort: "recent", votoMin: 0, votoMax: 10, votoChip: "all", votoOnlyRated: false };
          renderPanel();
        });
      }

      scorePanelEl.querySelectorAll("[data-score-sort]").forEach(btn => {
        btn.addEventListener("click", () => {
          scoreDraft.votoSort = btn.getAttribute("data-score-sort") || "recent";
          renderPanel();
        });
      });

      scorePanelEl.querySelectorAll("[data-score-chip]").forEach(btn => {
        btn.addEventListener("click", () => {
          const c = btn.getAttribute("data-score-chip");
          if (c === "all") {
            scoreDraft.votoChip = "all";
            scoreDraft.votoMin = 0;
            scoreDraft.votoMax = 10;
          } else if (c === "8plus") {
            scoreDraft.votoChip = "8plus";
            scoreDraft.votoMin = 8;
            scoreDraft.votoMax = 10;
          } else if (c === "6to79") {
            scoreDraft.votoChip = "6to79";
            scoreDraft.votoMin = 6;
            scoreDraft.votoMax = 7.99;
          } else if (c === "under6") {
            scoreDraft.votoChip = "under6";
            scoreDraft.votoMin = 0;
            scoreDraft.votoMax = 5.99;
            scoreDraft.votoOnlyRated = true;
          }
          renderPanel();
        });
      });

      const rangeEl = scorePanelEl.querySelector("#score-range-min");
      if (rangeEl) {
        rangeEl.addEventListener("input", () => {
          const val = Number(rangeEl.value) || 0;
          scoreDraft.votoMin = val;
          scoreDraft.votoMax = 10;
          scoreDraft.votoChip = val === 0 ? "all" : (val === 8 ? "8plus" : "custom");
          const readout = scorePanelEl.querySelector("#score-range-readout");
          if (readout) readout.textContent = val > 0 ? `≥ ${val.toFixed(1)} / 10` : "Tutte le fasce";
          const nextCount = poolItems.filter(it => matchesFn(it, scoreDraft)).length;
          const applyBtn = scorePanelEl.querySelector("#score-btn-apply");
          if (applyBtn) applyBtn.textContent = `Mostra ${nextCount} ${nextCount === 1 ? "elemento" : "elementi"}`;
          scorePanelEl.querySelectorAll(".score-dist-dot").forEach((dot, idx) => {
            const sc = ratedScores[idx];
            dot.classList.toggle("is-match", sc >= scoreDraft.votoMin && sc <= scoreDraft.votoMax);
          });
          scorePanelEl.querySelectorAll("[data-score-chip]").forEach(ch => {
            const k = ch.getAttribute("data-score-chip");
            ch.classList.toggle("is-active", (k === "all" && val === 0) || (k === "8plus" && val === 8));
          });
        });
      }

      const onlyChk = scorePanelEl.querySelector("#score-only-rated");
      if (onlyChk) {
        onlyChk.addEventListener("change", () => {
          scoreDraft.votoOnlyRated = onlyChk.checked;
          renderPanel();
        });
      }

      const applyBtn = scorePanelEl.querySelector("#score-btn-apply");
      if (applyBtn) applyBtn.addEventListener("click", commitAndClose);
    };

    renderPanel();

    const isMobile = window.innerWidth <= 780;
    if (isMobile) {
      scoreBackdropEl.classList.remove("is-popover");
      scorePanelEl.style.left = "";
      scorePanelEl.style.top = "";
      if (window.GiparcSheet) {
        if (!scoreSheetLocked) {
          window.GiparcSheet.lockBody();
          scoreSheetLocked = true;
        }
      } else {
        document.body.style.overflow = "hidden";
      }
    } else {
      scoreBackdropEl.classList.add("is-popover");
      const r = anchorBtn.getBoundingClientRect();
      const panelW = 370;
      const left = Math.max(12, Math.min(window.innerWidth - panelW - 12, r.left));
      const top = Math.min(window.innerHeight - 420, r.bottom + 8);
      scorePanelEl.style.left = `${Math.round(left)}px`;
      scorePanelEl.style.top = `${Math.max(64, Math.round(top))}px`;
    }
    if (window.GiparcSheet) {
      window.GiparcSheet.pushOverlay("score-filter", (fromPop) => closeScoreFilterSheet(fromPop));
    }

    requestAnimationFrame(() => {
      scoreBackdropEl.classList.add("is-open");
      scorePanelEl.classList.add("is-open");
    });
  }

  // ================= METADATI DINAMICI (SCHEDA TECNICA LIBERA + RETROCOMPATIBILITÀ) =================
  function buildDynamicMetaRows(item, tax) {
    const rows = [];
    const addRow = (label, val) => {
      const clean = String(val || "").trim();
      const lbl = String(label || "").trim();
      if (!lbl || !clean) return;
      if (/^https?:\/\//i.test(clean)) {
        const shortLabel = clean.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
        rows.push(`
          <div class="dash-row">
            <span class="dash-label">${escapeHtml(lbl)}</span>
            <span class="dash-val"><a href="${escapeHtml(clean)}" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline;">${escapeHtml(shortLabel)} ↗</a></span>
          </div>
        `);
      } else {
        rows.push(`
          <div class="dash-row">
            <span class="dash-label">${escapeHtml(lbl)}</span>
            <span class="dash-val">${escapeHtml(clean)}</span>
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
      // Progetti (default)
      addRow("Luogo", item.luogo);
      addRow("Software / Strumenti", item.strumenti);
      addRow("Corso / Committente", item.committente);
      addRow("Collaboratori", item.collaboratori);
    }

    return rows.join("");
  }

  // ================= SCHEDA DETTAGLIO POST =================
  function renderDetailView(id) {
    if (window.KineticEngine) KineticEngine.destroy(app);
    if (window.GiparcGeko) window.GiparcGeko.onRouteChange("detail", null, CONFIG);
    const item = ALL_ITEMS.find(x => x.id === id);
    if (!item) { location.hash = "#archivio"; return; }
    setActiveNav("");

    const tax = resolveTaxonomy(item);
    const bgClass = `bg-${item.colore || "grigio"}`;
    const effectiveAnim = getEffectiveAnim(item, true);
    const { cssClass, dataAttrs } = buildAnimAttrs(effectiveAnim, item.ritmoAnimazione);
    const ratioClass = `ratio-${item.formatoCopertina || "auto"}`;
    const showCover = Boolean(item.copertina) && item.layout !== "compact";
    const isFullBleed = item.layout === "fullbleed" && Boolean(item.copertina);
    const contrastClass = item.contrastoFoto === "dark" ? "ink-dark" : "ink-light";
    const showDetailCaption = showCover && Boolean(item.didascaliaCopertina) && !isSameText(item.didascaliaCopertina, item.titolo);
    const showAbstract = Boolean(item.abstract) && !isSameText(item.abstract, item.sottotitolo);

    const rawArticleHTML = item.testoHtml
      ? item.testoHtml
      : (item.testo || []).map(p => `<p>${p}</p>`).join("");
    const hasArticle = hasMeaningfulArticle(rawArticleHTML);

    currentGallery = enrichGalleryForPost(item);
    currentLbContext = { title: item.luogo || item.titolo || "Galleria", showPostLink: false };
    const galleryFitClass = item.stileGalleria === "contain" ? "fit-contain" : "";
    const videosList = Array.isArray(item.videos) ? item.videos : [];
    const tavoleList = Array.isArray(item.tavole) ? item.tavole : [];
    const booksList = Array.isArray(item.books) ? item.books : [];

    if (window.GiparcMedia) {
      window.GiparcMedia.setActiveTavole(tavoleList);
    }

    const videoRenderHTML = window.GiparcMedia
      ? window.GiparcMedia.buildVideoRenderHTML(videosList, item.metaVisibility || null)
      : "";

    const galleryHTML = window.GiparcMedia
      ? window.GiparcMedia.buildGallerySectionHTML(currentGallery, item.titolo, galleryFitClass, false, { isTravel: tax.catKey === "viaggi" })
      : (currentGallery.length ? `
        <section class="section-divider">
          <h3 class="section-heading">Galleria (${currentGallery.length})</h3>
          <div class="gallery-grid ${galleryFitClass}">
            ${currentGallery.map((img, idx) => `
              <figure class="gallery-item" onclick="openLightbox(${idx})">
                <div class="gallery-img-wrap">
                  <img src="${img.url}" alt="${escapeHtml(img.caption || item.titolo)}" loading="lazy">
                </div>
                ${img.caption ? `<figcaption class="gallery-cap">${escapeHtml(img.caption)}</figcaption>` : ""}
              </figure>
            `).join("")}
          </div>
        </section>
      ` : "");

    const tavoleHTML = window.GiparcMedia
      ? window.GiparcMedia.buildTavoleHTML(tavoleList, false)
      : "";

    const booksHTML = window.GiparcMedia
      ? window.GiparcMedia.buildBooksHTML(booksList, false)
      : "";

    const downloadsHTML = item.downloads && item.downloads.length ? `
      <section class="section-divider">
        <h3 class="section-heading">Materiali &amp; Download</h3>
        <div class="download-grid">
          ${item.downloads.map(dl => {
            const fmt = inferDownloadFormat(dl);
            return `
              <div class="dl-card ${bgClass}">
                <div class="dl-meta notranslate">
                  <span>${escapeHtml(dl.data || item.data)}</span>
                  <span>${escapeHtml(dl.peso || "File")}</span>
                  ${fmt ? `<span class="dl-format"><b>${escapeHtml(fmt)}</b></span>` : ""}
                </div>
                <div class="dl-title">${formatDownloadTitle(dl.titolo)}</div>
                <a class="dl-btn" href="${dl.url}" target="_blank" rel="noopener">Download ↓</a>
              </div>
            `;
          }).join("")}
        </div>
      </section>
    ` : "";

    const isExternalDemo = Boolean(item.demoUrl) && /^https?:\/\//i.test(item.demoUrl) && !/giacomoparravicini\.com/i.test(item.demoUrl);
    const demoHTML = item.demoUrl ? `
      <section class="section-divider">
        <h3 class="section-heading">Anteprima interattiva</h3>
        <div id="demo-embed-box" style="border:1px solid var(--line);border-radius:var(--r-xl);overflow:hidden;background:#fafaf8;">
          ${isExternalDemo ? `
            <div style="padding:36px 24px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px;">
              <div style="font-size:0.9rem;color:#444440;max-width:46ch;">Per tutelare la privacy e non inviare dati a servizi esterni in automatico, l'anteprima viene caricata solo su tua richiesta.</div>
              <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
                <button type="button" class="btn-black" data-load-external-demo="${escapeHtml(item.demoUrl)}">Carica anteprima interattiva</button>
                <a href="${escapeHtml(item.demoUrl)}" target="_blank" rel="noopener" class="btn-black" style="background:#fff;color:var(--ink);">Apri in nuova scheda ↗</a>
              </div>
            </div>
          ` : `<iframe src="${escapeHtml(item.demoUrl)}" style="width:100%;height:540px;border:0;display:block;" loading="lazy"></iframe>`}
        </div>
      </section>
    ` : "";

    const codeHTML = item.codice ? `
      <section class="section-divider">
        <h3 class="section-heading">Codice / Script</h3>
        <pre class="notranslate" style="background:#141414;color:#f3f3f3;padding:20px;border-radius:var(--r-lg);overflow-x:auto;font-family:'IBM Plex Mono',monospace;font-size:0.82rem;line-height:1.5;"><code>${escapeHtml(item.codice)}</code></pre>
      </section>
    ` : "";

    const backRoute = lastListRoute || "archivio";
    const backLabel = getSectionLabel(backRoute);

    app.innerHTML = `
      <section class="detail-hero ${isFullBleed ? `band-fullbleed ${contrastClass}` : bgClass} ${!showCover ? "no-cover" : ""} ${cssClass}" ${dataAttrs} ${buildBandInlineVars(item)}>
        ${isFullBleed ? `${renderCoverEl(item.copertina, "band-bg-photo", item.titolo, item.copertinaTipo, true)}<div class="band-bg-scrim"></div>` : ""}
        ${buildKineticBgHTML(item, effectiveAnim)}
        <div class="detail-hero-top">
          ${renderTicket(item, "detail")}
          <a href="#${escapeHtml(backRoute)}" class="btn-black">← ${escapeHtml(backLabel)}</a>
        </div>
        <div class="band-hero-center">
          ${showCover && !isFullBleed ? renderCoverEl(item.copertina, `hero-thumb ${ratioClass}`, item.titolo, item.copertinaTipo, true) : ""}
          ${buildTitleHTML(item, "h1", "band-title", effectiveAnim)}
          ${item.sottotitolo ? `<p class="band-subtitle">${escapeHtml(item.sottotitolo)}</p>` : ""}
        </div>
        <div class="detail-caption">${showDetailCaption ? escapeHtml(item.didascaliaCopertina) : ""}</div>
      </section>

      <article class="detail-container">
        ${showAbstract ? `<p class="detail-abstract">${escapeHtml(item.abstract)}</p>` : ""}

        <div class="detail-grid ${!hasArticle ? "is-no-article" : ""}">
          ${hasArticle ? `
            <div class="article-wrap" id="article-wrap">
              <div class="article-body" id="article-body">
                ${rawArticleHTML}
              </div>
              <div class="article-toggle-bar" id="article-toggle-bar" style="display:none;">
                <button type="button" class="article-toggle-btn" id="article-toggle-btn" aria-expanded="false">
                  <span id="article-toggle-label">Leggi tutto</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </button>
              </div>
            </div>
          ` : ""}

          <aside class="dashboard ${hasArticle ? "is-sticky" : ""}">
            <div class="dash-row">
              <span class="dash-label">Stato</span>
              <span class="dash-val"><span class="tag-box">${escapeHtml(item.stato || "-")}</span></span>
            </div>
            <div class="dash-row">
              <span class="dash-label">Data</span>
              <span class="dash-val is-mono notranslate">${escapeHtml(item.data)}</span>
            </div>
            <div class="dash-row">
              <span class="dash-label">Categoria</span>
              <span class="dash-val">
                <span class="tag-box">${escapeHtml(tax.categoria)}</span>
                ${tax.sottotipo ? `<span class="tag-box">${escapeHtml(tax.sottotipo)}</span>` : ""}
                ${item.tema ? `<span class="tag-box">${escapeHtml(item.tema)}</span>` : ""}
              </span>
            </div>
            ${buildDetailScoreRulerHTML(getItemScore(item))}
            ${buildDynamicMetaRows(item, tax)}
          </aside>
        </div>

        ${(() => {
          const activeSet = Array.isArray(item.moduliAttivi) ? new Set(item.moduliAttivi) : null;
          const allow = (k) => !activeSet || activeSet.has(k);
          const map = {
            videos: allow("videos") ? videoRenderHTML : "",
            galleria: allow("galleria") ? galleryHTML : "",
            tavole: allow("tavole") ? tavoleHTML : "",
            books: allow("books") ? booksHTML : "",
            downloads: allow("downloads") ? downloadsHTML : "",
            codice: allow("codice") ? `${demoHTML}${codeHTML}` : ""
          };
          const defOrder = ["videos", "galleria", "tavole", "books", "downloads", "codice"];
          const order = Array.isArray(item.ordineModuli) && item.ordineModuli.length
            ? [...item.ordineModuli, ...defOrder.filter(k => !item.ordineModuli.includes(k))]
            : defOrder;
          return order.map(k => map[k] || "").join("");
        })()}
      </article>
    `;

    const demoLoadBtn = app.querySelector("[data-load-external-demo]");
    if (demoLoadBtn) {
      demoLoadBtn.addEventListener("click", () => {
        const targetUrl = demoLoadBtn.getAttribute("data-load-external-demo");
        const box = document.getElementById("demo-embed-box");
        if (box && targetUrl) {
          box.innerHTML = `<iframe src="${escapeHtml(targetUrl)}" style="width:100%;height:540px;border:0;display:block;" loading="eager"></iframe>`;
        }
      });
    }

    // Avvia subito in background il precaricamento ordinato a batch di tutte le foto del post
    const preloadList = [
      showCover ? item.copertina : "",
      ...currentGallery.map(g => g.url || g.src),
      ...tavoleList.map(t => t.url || t.src)
    ].filter(Boolean);
    startOrderedImagePreload(preloadList, {
      showTransition: preloadList.length > 0,
      criticalCount: 5,
      label: `Caricamento ${item.titolo || "progetto"}...`
    });

    // Attiva la tendina Espandi/Comprimi solo se l'articolo supera l'altezza soglia
    if (hasArticle) {
      requestAnimationFrame(() => {
        const wrap = document.getElementById("article-wrap");
        const body = document.getElementById("article-body");
        const bar = document.getElementById("article-toggle-bar");
        const btn = document.getElementById("article-toggle-btn");
        const lbl = document.getElementById("article-toggle-label");
        if (wrap && body && bar && btn && lbl && body.scrollHeight > 460) {
          wrap.classList.add("is-collapsible");
          bar.style.display = "flex";
          btn.addEventListener("click", () => {
            const expanded = wrap.classList.toggle("is-expanded");
            btn.setAttribute("aria-expanded", String(expanded));
            lbl.textContent = expanded ? "Comprimi testo" : "Leggi tutto";
            if (!expanded) {
              const rect = wrap.getBoundingClientRect();
              if (rect.top < 80) {
                wrap.scrollIntoView({ behavior: "smooth", block: "start" });
              }
            }
          });
        }
      });
    }

    if (window.GiparcMedia) {
      window.GiparcMedia.bindGalleryControls(app);
      window.GiparcMedia.mountBooks(app);
    }

    window.scrollTo(0, 0);
    syncLogoDock(true);
    if (window.GiparcCustomAssets) {
      window.GiparcCustomAssets.applyAll(CONFIG, document);
      window.GiparcCustomAssets.mountCustomAnimations(app, CONFIG, false);
    }
    if (window.KineticEngine) KineticEngine.init(app);
  }

  // ================= SEZIONE PORTFOLIO BOOK SFOGLIABILE =================
  function renderPortfolioView() {
    ++preloadToken;
    if (postLoaderEl) postLoaderEl.classList.remove("is-active");
    if (window.KineticEngine) KineticEngine.destroy(app);
    if (window.GiparcGeko) window.GiparcGeko.onRouteChange("portfolio", null, CONFIG);
    setActiveNav("portfolio");

    if (window.GiparcCantiere && window.GiparcCantiere.isSectionBlocked("portfolio", CONFIG)) {
      app.innerHTML = window.GiparcCantiere.buildSectionHTML("portfolio", null, CONFIG);
      window.scrollTo(0, 0);
      syncLogoDock(true);
      return;
    }

    if (window.GiparcPortfolio) {
      app.innerHTML = window.GiparcPortfolio.buildLandingHTML(CONFIG);
      window.GiparcPortfolio.mountLanding(app, CONFIG);
    }

    window.scrollTo(0, 0);
    syncLogoDock(true);
  }

  // ================= CV / INFO (STANDBY WIP DI DEFAULT) =================
  function renderCVView() {
    ++preloadToken;
    if (postLoaderEl) postLoaderEl.classList.remove("is-active");
    if (window.KineticEngine) KineticEngine.destroy(app);
    if (window.GiparcGeko) window.GiparcGeko.onRouteChange("cv", null, CONFIG);
    setActiveNav("cv");
    const validEmail = getValidEmail();

    if (window.GiparcCantiere && window.GiparcCantiere.isSectionBlocked("cv", CONFIG)) {
      app.innerHTML = window.GiparcCantiere.buildSectionHTML("cv", null, CONFIG);
      window.scrollTo(0, 0);
      syncLogoDock(true);
      return;
    }

    if (CONFIG.cvAttivo !== true) {
      app.innerHTML = `
        <section class="wip-stage">
          <span class="wip-badge">
            <span class="wip-dot" aria-hidden="true">
              <span class="ka-ping-ring"></span>
              <span class="ka-ping-ring delay"></span>
            </span>
            Work in Progress
          </span>
          <h1 class="wip-title">CV / Info in aggiornamento.</h1>
          <p class="wip-text">
            Questa sezione è attualmente in fase di impaginazione. Nel frattempo puoi esplorare
            l'archivio completo di progetti, sperimentazioni e viaggi.
          </p>
          <div class="wip-actions">
            <a href="#archivio" class="btn-black">← Torna all'Archivio</a>
            ${validEmail ? `<a href="mailto:${escapeHtml(validEmail)}" class="btn-black" style="background:#fff;color:var(--ink);">Scrivi una mail ↗</a>` : ""}
          </div>
        </section>
      `;
      window.scrollTo(0, 0);
      syncLogoDock(true);
      return;
    }

    const cv = window.CV_DATA || {};
    const cvIntro = cv.intro_it || cv.intro || "";
    const sezioni = Array.isArray(cv.sezioni) ? cv.sezioni : [];

    app.innerHTML = `
      <section class="detail-hero bg-grigio no-cover">
        <div class="detail-hero-top">
          <div class="ticket">
            <div class="ticket-date notranslate">Aggiornato ${escapeHtml(cv.pdfData || "12.2026")}</div>
            <div class="ticket-tags"><span class="tag-box">Curriculum</span><span class="tag-box">Info</span></div>
          </div>
          <a href="#archivio" class="btn-black">← ${escapeHtml(getSectionLabel("archivio"))}</a>
        </div>
        <div class="band-hero-center" style="margin: 16px auto 24px;">
          <h1 class="band-title t-heavy-caps">CV / INFO</h1>
        </div>
        <div></div>
      </section>

      <article class="detail-container">
        <p class="detail-abstract">${escapeHtml(cvIntro)}</p>

        <div class="detail-grid">
          <div>
            ${sezioni.map(sec => `
              <div style="margin-bottom: 42px;">
                <h3 class="section-heading">${escapeHtml(sec.titolo_it || sec.titolo || "")}</h3>
                <div class="dashboard">
                  ${(sec.righe || []).map(r => `
                    <div class="dash-row">
                      <span class="dash-label">${escapeHtml(r.sinistra || "")}</span>
                      <span class="dash-val">${escapeHtml(r.destra_it || r.destra || "")}</span>
                    </div>
                  `).join("")}
                </div>
              </div>
            `).join("")}
          </div>

          <div>
            <div class="dl-card bg-giallo">
              <div class="dl-meta notranslate">
                <span>${escapeHtml(cv.pdfData || "12.2026")}</span>
                <span>${escapeHtml(cv.pdfPeso || "PDF")}</span>
                <span class="dl-format"><b>PDF</b></span>
              </div>
              <div class="dl-title">Curriculum Vitae · ${escapeHtml(CONFIG.nome || "Giacomo Parravicini")}</div>
              <a class="dl-btn" href="${cv.pdfUrl || "#"}" target="_blank" rel="noopener">Download CV.pdf ↓</a>
            </div>
          </div>
        </div>
      </article>
    `;
    window.scrollTo(0, 0);
    syncLogoDock(true);
  }

  // ================= LIGHTBOX DESKTOP + FEED INSTAGRAM MOBILE =================
  const lb = document.getElementById("lightbox");
  const lbImg = document.getElementById("lb-img");
  const lbVideo = document.getElementById("lb-video");
  const lbCap = document.getElementById("lb-cap");
  const lbPrevBtn = document.getElementById("lb-prev");
  const lbNextBtn = document.getElementById("lb-next");

  function stopLightboxVideo() {
    if (!lbVideo) return;
    try { lbVideo.pause(); } catch (_) {}
    lbVideo.removeAttribute("src");
    lbVideo.load();
  }

  function closeLightboxUI() {
    stopLightboxVideo();
    lb.classList.remove("open", "is-video", "is-hud-hidden");
    document.body.style.overflow = "";
    lbHistoryPushed = false;
  }

  function requestCloseLightbox() {
    if (!lb.classList.contains("open")) return;
    if (lbHistoryPushed && history.state && history.state.giparcLightbox) {
      history.back();
    } else {
      closeLightboxUI();
    }
  }

  window.openLightbox = function(index) {
    if (!currentGallery.length) return;
    // Su mobile (<= 780px): feed verticale stile Instagram centrato sulla foto toccata
    if (window.innerWidth <= 780 && window.GiparcMedia && typeof window.GiparcMedia.openMobileFeed === "function") {
      window.GiparcMedia.openMobileFeed(currentGallery, index, currentLbContext);
      return;
    }
    currentLbIndex = index;
    lb.classList.remove("is-hud-hidden");
    updateLightbox();
    if (!lb.classList.contains("open")) {
      lb.classList.add("open");
      document.body.style.overflow = "hidden";
      history.pushState({ giparcLightbox: true }, "", location.href);
      lbHistoryPushed = true;
    }
  };

  function updateLightbox() {
    const item = currentGallery[currentLbIndex];
    if (!item) return;
    const hasMulti = currentGallery.length > 1;
    if (lbPrevBtn) lbPrevBtn.style.display = hasMulti ? "" : "none";
    if (lbNextBtn) lbNextBtn.style.display = hasMulti ? "" : "none";

    const isVid = window.GiparcMedia && window.GiparcMedia.isVideoEntry(item);
    stopLightboxVideo();
    if (isVid && lbVideo) {
      lb.classList.add("is-video");
      lbImg.removeAttribute("src");
      lbVideo.src = item.url || item.src || "";
      lbVideo.play().catch(() => {});
    } else {
      lb.classList.remove("is-video");
      lbImg.src = item.url || item.src || "";
    }

    const place = String(item.luogo || item.postTitle || currentLbContext.title || "").trim();
    const date = String(item.data || "").trim();
    const metaParts = [place, date, `${currentLbIndex + 1} / ${currentGallery.length}`].filter(Boolean);
    const openPostHTML = (currentLbContext.showPostLink && item.postId)
      ? `<a class="lb-open-post-link" href="#item/${escapeHtml(item.postId)}">Apri diario →</a>`
      : "";
    const techMetaHTML = (window.GiparcMedia && typeof window.GiparcMedia.buildTechMetaHTML === "function")
      ? window.GiparcMedia.buildTechMetaHTML(item, "lb-tech-meta")
      : "";
    lbCap.innerHTML = `
      <div class="lb-meta-wrap">
        <div class="lb-meta-pill-row">
          <span class="lb-loc-pill notranslate">${escapeHtml(metaParts.join(" · "))}</span>
          ${openPostHTML}
        </div>
        ${item.caption ? `<div>${escapeHtml(item.caption)}</div>` : ""}
        ${techMetaHTML}
      </div>
    `;
  }

  document.getElementById("lb-close").onclick = requestCloseLightbox;
  lb.addEventListener("click", (e) => {
    if (e.target === lb) requestCloseLightbox();
  });
  if (lbImg) {
    lbImg.addEventListener("click", (e) => {
      e.stopPropagation();
      lb.classList.toggle("is-hud-hidden");
    });
  }
  lbPrevBtn.onclick = (e) => {
    e.stopPropagation();
    if (currentGallery.length <= 1) return;
    currentLbIndex = (currentLbIndex - 1 + currentGallery.length) % currentGallery.length;
    updateLightbox();
  };
  lbNextBtn.onclick = (e) => {
    e.stopPropagation();
    if (currentGallery.length <= 1) return;
    currentLbIndex = (currentLbIndex + 1) % currentGallery.length;
    updateLightbox();
  };

  window.addEventListener("popstate", (e) => {
    if (lb.classList.contains("open") && !(e.state && e.state.giparcLightbox)) {
      closeLightboxUI();
    }
  });

  document.addEventListener("keydown", e => {
    if (!lb.classList.contains("open")) return;
    if (e.key === "Escape") requestCloseLightbox();
    if (e.key === "ArrowLeft" && currentGallery.length > 1) lbPrevBtn.click();
    if (e.key === "ArrowRight" && currentGallery.length > 1) lbNextBtn.click();
  });

  if ("scrollRestoration" in history) {
    try { history.scrollRestoration = "manual"; } catch (_) {}
  }

  function resetAllFilters() {
    filterState = {
      anno: CURRENT_YEAR,
      cat: "all",
      sottotipo: "all",
      tema: "all",
      voto: "all",
      votoSort: "recent",
      votoMin: 0,
      votoMax: 10,
      votoChip: "all",
      votoOnlyRated: false
    };
    viaggiViewMode = "diari";
    if (searchQuery) {
      searchQuery = "";
      if (searchInput) searchInput.value = "";
      if (topbar) topbar.classList.remove("search-open");
    }
  }

  function resetToArchiveHome() {
    closeScoreFilterSheet();
    if (lb.classList.contains("open")) closeLightboxUI();
    if (window.GiparcMedia) {
      window.GiparcMedia.closeTavolaViewer();
      if (typeof window.GiparcMedia.closeMobileFeed === "function") window.GiparcMedia.closeMobileFeed();
      if (typeof window.GiparcMedia.closePdfReader === "function") window.GiparcMedia.closePdfReader();
    }
    if (window.GiparcPortfolio && window.GiparcPortfolio.isReaderOpen && window.GiparcPortfolio.isReaderOpen()) {
      window.GiparcPortfolio.closeReader();
    }
    resetAllFilters();
    if (window.GiparcGeko && typeof window.GiparcGeko.destroy === "function") {
      window.GiparcGeko.destroy();
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    if (location.hash !== "#archivio") {
      history.pushState(null, "", "#archivio");
    }
    renderListView("archivio", false);
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      syncLogoDock(true);
    });
  }

  if (topbarBrand) {
    topbarBrand.addEventListener("click", (e) => {
      e.preventDefault();
      resetToArchiveHome();
    });
  }
  document.addEventListener("click", (e) => {
    const heroLogo = e.target && e.target.closest ? e.target.closest("#hero-logo-inline") : null;
    if (heroLogo) {
      e.preventDefault();
      resetToArchiveHome();
    }
  });

  // ================= ROUTER DINAMICO =================
  function router() {
    closeScoreFilterSheet();
    if (lb.classList.contains("open")) closeLightboxUI();
    if (window.GiparcMedia) {
      window.GiparcMedia.closeTavolaViewer();
      if (typeof window.GiparcMedia.closeMobileFeed === "function") {
        window.GiparcMedia.closeMobileFeed();
      }
      if (typeof window.GiparcMedia.closePdfReader === "function") {
        window.GiparcMedia.closePdfReader();
      }
    }
    if (window.GiparcPortfolio && window.GiparcPortfolio.isReaderOpen && window.GiparcPortfolio.isReaderOpen()) {
      window.GiparcPortfolio.closeReader();
    }

    const hash = location.hash || "#archivio";
    const cleanRoute = hash.replace(/^#/, "");

    if (hash.startsWith("#item/")) {
      renderDetailView(hash.replace("#item/", ""));
    } else if (hash === "#cv") {
      renderCVView();
    } else if (hash === "#portfolio") {
      renderPortfolioView();
    } else if (cleanRoute === "viaggi-foto") {
      viaggiViewMode = "photos";
      filterState = { anno: "all", cat: "all", sottotipo: "all", tema: "all", voto: "all", votoSort: "recent", votoMin: 0, votoMax: 10, votoChip: "all", votoOnlyRated: false };
      renderListView("viaggi");
    } else if (cleanRoute === "wip" || CATEGORY_KEYS.includes(cleanRoute)) {
      if (cleanRoute === "viaggi") viaggiViewMode = "diari";
      filterState = { anno: CURRENT_YEAR, cat: "all", sottotipo: "all", tema: "all", voto: "all", votoSort: "recent", votoMin: 0, votoMax: 10, votoChip: "all", votoOnlyRated: false };
      renderListView(cleanRoute);
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      renderListView("archivio");
      requestAnimationFrame(() => {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
        syncLogoDock(true);
      });
    }
  }

  window.addEventListener("hashchange", router);
  if (window.SiteTranslator) SiteTranslator.init();
  router();
})();
