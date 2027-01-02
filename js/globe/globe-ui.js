/* ==========================================================================
   GIP-ARC - GLOBE PINS: VISTA PULITA SOLO POST & PIN MANUALI
   File: js/globe/globe-ui.js
   - 1 pin per ogni post pubblico con flag Mappa attivo (+ eventuali pin manuali)
   - Card compatta ancorata accanto al pin con copertina e link al post completo
   ========================================================================== */

import * as THREE from "three";
import { latLngToMorph } from "./globe-atlas.js?v=14";

const KANAL_HEX = {
  giallo: "#d6c900",
  ottanio: "#167d9a",
  rosso: "#c7413d",
  blu: "#0077b6",
  celeste: "#289ebb",
  lilla: "#847bc4",
  arancione: "#e34612",
  "arancio-chiaro": "#f0761e",
  ocra: "#c49419",
  rosa: "#e04a98",
  "verde-lime": "#5cb528",
  grigio: "#3a3a3a",
  nero: "#111111",
  bianco: "#111111"
};

function esc(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function toTitleCasePlace(str) {
  const raw = String(str || "").trim();
  if (!raw) return "";
  const letters = raw.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g, "");
  // Normalizza in Title Case quando il titolo/luogo è tutto MAIUSCOLO (es. ANVERSA, BRUGGE, VAL D'AOSTA)
  if (!letters || letters !== letters.toUpperCase()) return raw;
  const minor = new Set(["di", "da", "de", "del", "della", "delle", "degli", "dei", "dello", "in", "su", "a", "al", "la", "le", "il", "lo", "e", "et", "of", "the", "sur", "en", "du", "des"]);
  const words = raw.toLowerCase().split(/\s+/);
  return words.map((w, idx) => {
    // Gestisce apostrofi (es. d'aosta, l'aquila) e trattini (es. saint-tropez)
    return w.split("-").map((seg, sIdx) => {
      if (seg.includes("'")) {
        const parts = seg.split("'");
        return parts.map((p, pIdx) => {
          if (!p) return "";
          if (pIdx === 0 && idx > 0 && p.length <= 2) return p;
          return p.charAt(0).toUpperCase() + p.slice(1);
        }).join("'");
      }
      if (idx > 0 && sIdx === 0 && minor.has(seg)) return seg;
      return seg.charAt(0).toUpperCase() + seg.slice(1);
    }).join("-");
  }).join(" ");
}

function resolvePinColor(col) {
  if (!col) return "#0077b6";
  if (String(col).startsWith("#")) return col;
  return KANAL_HEX[String(col).toLowerCase()] || "#0077b6";
}

function extractPostIdFromPin(p) {
  if (!p) return "";
  if (p.postId) return String(p.postId).trim();
  const raw = String(p.linkArchivio || p.link || "").trim();
  const m = raw.match(/#item\/([^/?#]+)/i);
  return m ? decodeURIComponent(m[1]) : "";
}

function resolveLink(p) {
  if (p && p.manual && !p.linkArchivio && !p.postId) return "";
  const raw = (p && (p.linkArchivio || p.link || p.postId)) || "";
  if (!raw) return "";
  if (raw.startsWith("http") || raw.includes(".html")) return raw;
  if (raw.startsWith("#")) return `index.html${raw}`;
  return `index.html#item/${raw}`;
}

function isVideoUrl(url) {
  return /\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(String(url || ""));
}

function buildPostPins(rawPins, archivio) {
  const safePins = Array.isArray(rawPins) ? rawPins : [];
  const safePosts = (Array.isArray(archivio) ? archivio : []).filter(p => p && !p.bozza);
  const postById = new Map(safePosts.map(p => [p.id, p]));

  const pinsByPostId = new Map();
  const manualPins = [];

  function hasValidCoordPair(lat, lng) {
    if (lat === null || lat === undefined || lat === "" || lng === null || lng === undefined || lng === "") return false;
    const la = Number(lat);
    const lo = Number(lng);
    if (!Number.isFinite(la) || !Number.isFinite(lo)) return false;
    if (Math.abs(la) < 1e-6 && Math.abs(lo) < 1e-6) return false;
    return la >= -90 && la <= 90 && lo >= -180 && lo <= 180;
  }

  safePins.forEach((pin, idx) => {
    if (!pin || !hasValidCoordPair(pin.lat, pin.lng)) return;
    const pid = extractPostIdFromPin(pin);
    if (pid && postById.has(pid)) {
      if (!pinsByPostId.has(pid)) pinsByPostId.set(pid, []);
      pinsByPostId.get(pid).push(pin);
    } else if (pin.manual || !pid || !postById.has(pid)) {
      manualPins.push({ pin, idx });
    }
  });

  const postClusters = [];
  const seenPostIds = new Set();

  safePosts.forEach(post => {
    const legacyPins = pinsByPostId.get(post.id) || [];
    const hasPostCoords = hasValidCoordPair(post.lat, post.lng);
    const isMapped = typeof post.inMappa === "boolean"
      ? post.inMappa
      : (hasPostCoords || legacyPins.length > 0);
    if (!isMapped) return;

    let lat = hasPostCoords ? Number(post.lat) : null;
    let lng = hasPostCoords ? Number(post.lng) : null;

    if (!hasValidCoordPair(lat, lng)) {
      const explicitPin = legacyPins.find(p => p.kind === "post") || legacyPins[0];
      if (explicitPin && hasValidCoordPair(explicitPin.lat, explicitPin.lng)) {
        lat = Number(explicitPin.lat);
        lng = Number(explicitPin.lng);
      } else {
        const galWithGps = (Array.isArray(post.galleria) ? post.galleria : [])
          .filter(g => g && hasValidCoordPair(g.lat, g.lng));
        if (galWithGps.length) {
          lat = galWithGps.reduce((s, g) => s + Number(g.lat), 0) / galWithGps.length;
          lng = galWithGps.reduce((s, g) => s + Number(g.lng), 0) / galWithGps.length;
        }
      }
    }
    if (!hasValidCoordPair(lat, lng)) return;

    seenPostIds.add(post.id);
    const mediaList = Array.isArray(post.galleria) ? post.galleria : [];
    const photoCount = mediaList.length;
    const coverImg = (post.copertina && !isVideoUrl(post.copertina))
      ? post.copertina
      : ((mediaList.find(g => g && g.url && !isVideoUrl(g.url)) || {}).url || "");

    const cleanTitle = toTitleCasePlace(post.titolo || post.luogo || "Senza titolo");
    postClusters.push({
      id: `post-${post.id}`,
      postId: post.id,
      lat,
      lng,
      color: resolvePinColor(post.colore),
      title: cleanTitle,
      date: post.data || "",
      caption: post.abstract || post.sottotitolo || toTitleCasePlace(post.luogo || ""),
      link: `index.html#item/${post.id}`,
      coverImg,
      photoCount
    });
  });

  // Pin manuali liberi non legati a un post
  manualPins.forEach(({ pin, idx }) => {
    const pid = extractPostIdFromPin(pin);
    if (pid && seenPostIds.has(pid)) return;
    postClusters.push({
      id: `manual-${idx}`,
      postId: "",
      lat: Number(pin.lat),
      lng: Number(pin.lng),
      color: resolvePinColor(pin.colore),
      title: toTitleCasePlace(pin.viaggio || pin.titolo || "Luogo"),
      date: pin.data || "",
      caption: pin.didascalia || "",
      link: resolveLink(pin),
      coverImg: pin.foto || "",
      photoCount: pin.foto ? 1 : 0
    });
  });

  return postClusters;
}

export function initGlobeUI({ rawPins, archivio, onFlyToCluster, onUserInteract }) {
  const pinsLayer = document.getElementById("pins-layer");
  const chipsRow = document.getElementById("trip-chips");
  const pinCounter = document.getElementById("pin-counter");

  const cardEl = document.getElementById("pin-card");
  const pcaClose = document.getElementById("pca-close");
  const pcaDate = document.getElementById("pca-date");
  const pcaCount = document.getElementById("pca-count");
  const pcaImg = document.getElementById("pca-img");
  const pcaTitle = document.getElementById("pca-title");
  const pcaCoords = document.getElementById("pca-coords");
  const pcaCaption = document.getElementById("pca-caption");
  const pcaLink = document.getElementById("pca-link");
  const pcaPrevCluster = document.getElementById("pca-prev-cluster");
  const pcaNextCluster = document.getElementById("pca-next-cluster");

  const openSearchBtn = document.getElementById("open-search-btn");
  const closeSearchBtn = document.getElementById("close-search-btn");
  const searchPanel = document.getElementById("search-panel");
  const searchInput = document.getElementById("globe-search-input");

  const allClusters = buildPostPins(rawPins, archivio);

  let activeFilter = "all";
  let searchQuery = "";
  let selectedClusterId = null;
  let pinItems = [];
  let visibleList = [];

  function matchesCluster(c) {
    if (activeFilter !== "all" && c.id !== activeFilter) return false;
    if (searchQuery) {
      const hay = `${c.title} ${c.date} ${c.caption}`.toLowerCase();
      if (!hay.includes(searchQuery)) return false;
    }
    return true;
  }

  function updateCounter() {
    if (!pinCounter) return;
    const n = visibleList.length;
    pinCounter.textContent = `${n} ${n === 1 ? "luogo" : "luoghi"}`;
  }

  function renderTripChips() {
    if (!chipsRow) return;
    chipsRow.innerHTML = "";
    allClusters.forEach(c => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hud-chip" + (activeFilter === c.id ? " is-active" : "");
      btn.innerHTML = `<span class="hud-chip-dot" style="background:${esc(c.color)}"></span><span>${esc(c.title)}</span>`;
      btn.addEventListener("click", () => {
        onUserInteract();
        if (activeFilter === c.id) {
          activeFilter = "all";
          closeCard();
        } else {
          activeFilter = c.id;
        }
        renderTripChips();
        rebuildPinsDOM();
        if (activeFilter === c.id) {
          selectCluster(c, true);
        }
      });
      chipsRow.appendChild(btn);
    });
  }

  function renderCard(c) {
    if (!c) return;
    pcaTitle.textContent = c.title;
    pcaDate.textContent = c.date || "Mappa";
    pcaDate.style.display = c.date ? "" : "none";
    pcaCount.textContent = c.photoCount > 0
      ? `${c.photoCount} foto`
      : "Tappa";

    const latStr = `${Math.abs(c.lat).toFixed(3)}°${c.lat >= 0 ? "N" : "S"}`;
    const lngStr = `${Math.abs(c.lng).toFixed(3)}°${c.lng >= 0 ? "E" : "W"}`;
    pcaCoords.textContent = `${latStr} · ${lngStr}`;

    pcaCaption.textContent = c.caption || "";
    pcaCaption.style.display = c.caption ? "" : "none";

    if (c.coverImg) {
      pcaImg.src = c.coverImg;
      pcaImg.alt = c.title;
      pcaImg.style.display = "";
    } else {
      pcaImg.removeAttribute("src");
      pcaImg.style.display = "none";
    }

    if (c.link) {
      pcaLink.href = c.link;
      pcaLink.style.display = "";
    } else {
      pcaLink.style.display = "none";
    }

    const multi = visibleList.length > 1;
    if (pcaPrevCluster) pcaPrevCluster.disabled = !multi;
    if (pcaNextCluster) pcaNextCluster.disabled = !multi;
  }

  function selectCluster(c, fly = true) {
    if (!c) return;
    selectedClusterId = c.id;
    renderCard(c);
    cardEl.classList.add("is-open");
    cardEl.classList.remove("is-occluded");
    pinItems.forEach(p => p.el.classList.toggle("is-selected", p.cluster.id === selectedClusterId));
    if (fly && typeof onFlyToCluster === "function") {
      onFlyToCluster(c);
    }
  }

  function closeCard() {
    selectedClusterId = null;
    cardEl.classList.remove("is-open", "is-occluded");
    pinItems.forEach(p => p.el.classList.remove("is-selected"));
  }

  function stepCluster(dir) {
    if (visibleList.length < 2) return;
    const curIdx = visibleList.findIndex(c => c.id === selectedClusterId);
    const nextIdx = (curIdx + dir + visibleList.length) % visibleList.length;
    selectCluster(visibleList[nextIdx], true);
  }

  function rebuildPinsDOM() {
    pinsLayer.innerHTML = "";
    visibleList = allClusters.filter(matchesCluster);
    pinItems = visibleList.map(c => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "map-pin" + (c.id === selectedClusterId ? " is-selected" : "");
      btn.dataset.clusterId = c.id;
      btn.style.setProperty("--pin-color", c.color);
      btn.setAttribute("aria-label", `${c.title}${c.date ? ` (${c.date})` : ""}`);
      btn.innerHTML = `
        <span class="map-pin-dot">
          <span class="pin-ping" aria-hidden="true"></span>
          <span class="pin-ping is-delay" aria-hidden="true"></span>
        </span>
        <span class="map-pin-label notranslate">${esc(c.title)}</span>
      `;
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        onUserInteract();
        if (selectedClusterId === c.id) {
          closeCard();
        } else {
          selectCluster(c, true);
        }
      });
      pinsLayer.appendChild(btn);
      return {
        cluster: c,
        el: btn,
        screenX: 0,
        screenY: 0,
        frontVisible: false,
        edgeAlpha: 1
      };
    });

    if (selectedClusterId && !visibleList.some(c => c.id === selectedClusterId)) {
      closeCard();
    }
    updateCounter();
  }

  pcaClose?.addEventListener("click", closeCard);
  pcaPrevCluster?.addEventListener("click", () => { onUserInteract(); stepCluster(-1); });
  pcaNextCluster?.addEventListener("click", () => { onUserInteract(); stepCluster(1); });

  openSearchBtn?.addEventListener("click", () => {
    searchPanel?.classList.add("open");
    searchInput?.focus();
  });
  closeSearchBtn?.addEventListener("click", () => {
    searchPanel?.classList.remove("open");
    if (searchInput && searchInput.value) {
      searchInput.value = "";
      searchQuery = "";
      rebuildPinsDOM();
    }
  });
  searchInput?.addEventListener("input", () => {
    searchQuery = (searchInput.value || "").trim().toLowerCase();
    rebuildPinsDOM();
    if (searchQuery && visibleList.length === 1) {
      selectCluster(visibleList[0], true);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (searchPanel && searchPanel.classList.contains("open")) {
        searchPanel.classList.remove("open");
      } else if (selectedClusterId) {
        closeCard();
      }
    }
  });

  const worldVec = new THREE.Vector3();
  const projVec = new THREE.Vector3();
  const camDir = new THREE.Vector3();
  const normalVec = new THREE.Vector3();

  function project(camera, stage, morph, effectiveAlt) {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;

    const isMobile = w <= 780;
    const pinZoomFactor = THREE.MathUtils.clamp((2.2 - effectiveAlt) / 2.0, 0, 1);
    const pinScale = (1 + pinZoomFactor * 0.16).toFixed(3);

    camDir.copy(camera.position).normalize();

    pinItems.forEach((p) => {
      const sample = latLngToMorph(p.cluster.lat, p.cluster.lng, morph, 0.012);
      worldVec.copy(sample.position);
      let facing = 1;
      if (morph < 0.96) {
        normalVec.copy(sample.normal);
        facing = normalVec.dot(camDir);
      }

      const hideFromTab = () => {
        p.el.tabIndex = -1;
        p.el.setAttribute("aria-hidden", "true");
      };

      if (morph < 0.85 && facing < 0.05) {
        p.frontVisible = false;
        p.el.style.opacity = "0";
        p.el.style.pointerEvents = "none";
        hideFromTab();
        return;
      }

      projVec.copy(worldVec).project(camera);
      if (projVec.z > 1) {
        p.frontVisible = false;
        p.el.style.opacity = "0";
        p.el.style.pointerEvents = "none";
        hideFromTab();
        return;
      }

      const sx = (projVec.x * 0.5 + 0.5) * w;
      const sy = (-projVec.y * 0.5 + 0.5) * h;

      if (sx < -42 || sx > w + 42 || sy < -42 || sy > h + 42) {
        p.frontVisible = false;
        p.el.style.opacity = "0";
        p.el.style.pointerEvents = "none";
        hideFromTab();
        return;
      }

      p.screenX = sx;
      p.screenY = sy;
      p.frontVisible = true;
      p.edgeAlpha = morph >= 0.85
        ? 1.0
        : THREE.MathUtils.lerp(THREE.MathUtils.smoothstep(facing, 0.05, 0.22), 1.0, morph);

      p.el.style.display = "flex";
      p.el.style.opacity = p.edgeAlpha.toFixed(3);
      p.el.style.pointerEvents = "auto";
      p.el.tabIndex = 0;
      p.el.removeAttribute("aria-hidden");
      p.el.style.setProperty("--pin-scale", pinScale);
      p.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
    });

    if (selectedClusterId && !isMobile) {
      const activePin = pinItems.find((p) => p.cluster.id === selectedClusterId);
      const hidden = !activePin || !activePin.frontVisible;
      cardEl.classList.toggle("is-occluded", hidden);

      if (!hidden) {
        const cardW = cardEl.offsetWidth || 280;
        const cardH = cardEl.offsetHeight || 220;
        const gap = 22 + pinZoomFactor * 9;

        let cx = activePin.screenX + gap;
        if (cx + cardW > w - 18) cx = activePin.screenX - cardW - gap;
        cx = Math.max(18, Math.min(w - cardW - 18, cx));

        const topSafe = 68;
        const bottomSafe = 76;
        let cy = activePin.screenY - cardH * 0.44;
        cy = Math.max(topSafe, Math.min(h - cardH - bottomSafe, cy));

        cardEl.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
      }
    }
  }

  renderTripChips();
  rebuildPinsDOM();

  return {
    get clusters() { return visibleList; },
    project,
    closeCard,
    isCardOpen: () => Boolean(selectedClusterId),
    getClusterById: (id) => visibleList.find((c) => String(c.id) === String(id)) || null,
    getSelectedCluster: () => visibleList.find((c) => c.id === selectedClusterId) || null
  };
}
