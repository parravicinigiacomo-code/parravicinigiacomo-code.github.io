/* ==========================================================================
   GIP-ARC — GLOBE PINS, CLUSTERING & ANCHORED CARD UI (js/globe/globe-ui.js)
   Gestisce micro-pin dinamici con ping, micro-separazione pin vicini,
   card fotografica ancorata (anche senza foto), chip a capsula e ricerca live.
   ========================================================================== */

import * as THREE from "three";
import { latLngToMorph } from "./globe-atlas.js";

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

function resolvePinColor(col) {
  if (!col) return "#0077b6";
  if (String(col).startsWith("#")) return col;
  return KANAL_HEX[String(col).toLowerCase()] || "#0077b6";
}

function resolveLink(p) {
  const raw = p.linkArchivio || p.link || p.postId || "";
  if (!raw) return "index.html#viaggi";
  if (raw.startsWith("http") || raw.includes(".html")) return raw;
  if (raw.startsWith("#")) return `index.html${raw}`;
  return `index.html#item/${raw}`;
}

function normalizeAndCluster(rawPins) {
  const clean = (Array.isArray(rawPins) ? rawPins : [])
    .map((p) => ({
      lat: Number(p.lat ?? p.latitude),
      lng: Number(p.lng ?? p.lon ?? p.longitude),
      viaggio: p.viaggio || p.titolo || p.title || p.citta || "Viaggio",
      citta: p.citta || p.luogo || p.city || p.viaggio || "",
      caption: p.caption || p.didascalia || p.descrizione || "",
      data: p.data || p.date || "",
      coloreHex: resolvePinColor(p.colore || p.color),
      img: String(p.img || p.foto || p.url || p.copertina || "").trim(),
      link: resolveLink(p)
    }))
    .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));

  const clusters = [];
  const THRESHOLD_DEG = 0.18;

  clean.forEach((p) => {
    let match = clusters.find(
      (c) => Math.hypot(c.lat - p.lat, c.lng - p.lng) < THRESHOLD_DEG
    );
    if (!match) {
      match = {
        id: clusters.length,
        lat: p.lat,
        lng: p.lng,
        viaggio: p.viaggio,
        citta: p.citta,
        data: p.data,
        coloreHex: p.coloreHex,
        link: p.link,
        photos: []
      };
      clusters.push(match);
    }
    match.photos.push(p);
  });

  clusters.forEach((c) => {
    c.lat = c.photos.reduce((s, x) => s + x.lat, 0) / c.photos.length;
    c.lng = c.photos.reduce((s, x) => s + x.lng, 0) / c.photos.length;
    c.mediaPhotos = c.photos.filter((x) => Boolean(x.img));
  });

  return clusters;
}

export function initGlobeUI({ rawPins, onFlyToCluster, onUserInteract }) {
  const clusters = normalizeAndCluster(rawPins);

  const pinsLayer = document.getElementById("pins-layer");
  const tripChipsEl = document.getElementById("trip-chips");
  const counterEl = document.getElementById("pin-counter");
  const cardEl = document.getElementById("pin-card");

  let filteredClusterIds = clusters.map((c) => c.id);
  let selectedClusterId = -1;
  let selectedPhotoIndex = 0;

  const pinItems = clusters.map((cluster, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "map-pin";
    btn.dataset.clusterId = String(cluster.id);
    btn.style.setProperty("--pin-color", cluster.coloreHex);
    btn.setAttribute("aria-label", cluster.citta || cluster.viaggio);

    const phaseOffset = -((idx * 0.45) % 2.4).toFixed(2);

    btn.innerHTML = `
      <span class="map-pin-dot">
        <span class="pin-ping" style="animation-delay:${phaseOffset}s;"></span>
        <span class="pin-ping is-delay" style="animation-delay:${(Number(phaseOffset) + 0.24).toFixed(2)}s;"></span>
      </span>
      <span class="map-pin-label">${esc(cluster.viaggio)}</span>
    `;

    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (onUserInteract) onUserInteract();
      selectCluster(cluster.id, true);
    });

    pinsLayer.appendChild(btn);

    return {
      cluster,
      el: btn,
      visible: true,
      rawX: -9999,
      rawY: -9999,
      screenX: -9999,
      screenY: -9999,
      frontVisible: false
    };
  });

  function renderTripChips() {
    const visibleClusters = clusters.filter((c) => filteredClusterIds.includes(c.id));
    counterEl.textContent = `${visibleClusters.length} ${visibleClusters.length === 1 ? "luogo" : "luoghi"}`;

    if (!visibleClusters.length) {
      tripChipsEl.innerHTML = `<span class="hud-chip" style="cursor:default;opacity:0.75;">Nessun luogo trovato</span>`;
      return;
    }

    tripChipsEl.innerHTML = visibleClusters.map((c) => {
      const active = c.id === selectedClusterId;
      return `
        <button type="button" class="hud-chip ${active ? "is-active" : ""}" data-cluster-id="${c.id}">
          <span class="hud-chip-dot" style="background:${c.coloreHex};"></span>
          <span>${esc(c.viaggio)}</span>
        </button>
      `;
    }).join("");

    tripChipsEl.querySelectorAll("[data-cluster-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (onUserInteract) onUserInteract();
        selectCluster(Number(btn.dataset.clusterId), true);
      });
    });
  }

  function updateCardContent() {
    const cluster = clusters.find((c) => c.id === selectedClusterId);
    if (!cluster) return;

    const mediaList = cluster.mediaPhotos;
    const hasMedia = mediaList.length > 0;
    const totalMedia = mediaList.length;
    const activeEntry = hasMedia
      ? (mediaList[selectedPhotoIndex] || mediaList[0])
      : cluster.photos[0];

    const mediaEl = document.getElementById("pca-media");
    const imgEl = document.getElementById("pca-img");

    cardEl.classList.toggle("no-media", !hasMedia);
    mediaEl.classList.toggle("has-multi", totalMedia > 1);

    if (hasMedia) {
      imgEl.onerror = () => cardEl.classList.add("no-media");
      imgEl.src = activeEntry.img;
      imgEl.alt = activeEntry.caption || cluster.viaggio;
    } else {
      imgEl.onerror = null;
      imgEl.removeAttribute("src");
      imgEl.alt = "";
    }

    document.getElementById("pca-date").textContent = activeEntry.data || cluster.data || "Viaggio";

    const countEl = document.getElementById("pca-count");
    countEl.style.setProperty("--card-accent", cluster.coloreHex);
    if (totalMedia > 1) {
      countEl.textContent = `${totalMedia} foto`;
      countEl.style.display = "inline-block";
    } else {
      countEl.style.display = "none";
    }

    const photoNav = document.getElementById("pca-photo-nav");
    if (totalMedia > 1) {
      photoNav.style.display = "inline-flex";
      document.getElementById("pca-photo-idx").textContent = `${selectedPhotoIndex + 1}/${totalMedia}`;
    } else {
      photoNav.style.display = "none";
    }

    document.getElementById("pca-title").textContent = cluster.viaggio;
    document.getElementById("pca-coords").textContent = `${cluster.lat.toFixed(2)}°, ${cluster.lng.toFixed(2)}°`;
    document.getElementById("pca-caption").textContent =
      activeEntry.caption && activeEntry.caption.toLowerCase() !== cluster.viaggio.toLowerCase()
        ? activeEntry.caption
        : (cluster.citta && cluster.citta.toLowerCase() !== cluster.viaggio.toLowerCase()
          ? cluster.citta
          : "Esplora fotografie e note di questo viaggio nell'Archivio.");
    document.getElementById("pca-link").href = activeEntry.link || cluster.link;

    const stepBtns = document.querySelector(".pca-steps");
    stepBtns.style.visibility = filteredClusterIds.length > 1 ? "visible" : "hidden";
  }

  function selectCluster(clusterId, shouldFly) {
    const cluster = clusters.find((c) => c.id === clusterId);
    if (!cluster) return;
    selectedClusterId = clusterId;
    selectedPhotoIndex = 0;

    pinItems.forEach((p) => p.el.classList.toggle("is-selected", p.cluster.id === clusterId));
    updateCardContent();
    cardEl.classList.remove("is-occluded");
    cardEl.classList.add("is-open");
    renderTripChips();

    // Scorre la chip attiva in vista nella barra superiore
    const activeChip = tripChipsEl.querySelector(`[data-cluster-id="${clusterId}"]`);
    if (activeChip && activeChip.scrollIntoView) {
      activeChip.scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" });
    }

    if (shouldFly && onFlyToCluster) {
      onFlyToCluster(cluster);
    }
  }

  function closeCard() {
    selectedClusterId = -1;
    cardEl.classList.remove("is-open", "is-occluded");
    pinItems.forEach((p) => p.el.classList.remove("is-selected"));
    renderTripChips();
  }

  function stepPhoto(delta) {
    const cluster = clusters.find((c) => c.id === selectedClusterId);
    if (!cluster || cluster.mediaPhotos.length < 2) return;
    selectedPhotoIndex = (selectedPhotoIndex + delta + cluster.mediaPhotos.length) % cluster.mediaPhotos.length;
    updateCardContent();
  }

  // Eventi card fotografica
  document.getElementById("pca-close").addEventListener("click", (e) => {
    e.stopPropagation();
    closeCard();
  });
  document.getElementById("pca-photo-prev").addEventListener("click", (e) => {
    e.stopPropagation();
    stepPhoto(-1);
  });
  document.getElementById("pca-photo-next").addEventListener("click", (e) => {
    e.stopPropagation();
    stepPhoto(1);
  });
  document.getElementById("pca-img").addEventListener("click", () => stepPhoto(1));

  document.getElementById("pca-prev-cluster").addEventListener("click", () => {
    if (filteredClusterIds.length < 2) return;
    const idx = filteredClusterIds.indexOf(selectedClusterId);
    const prev = filteredClusterIds[(idx - 1 + filteredClusterIds.length) % filteredClusterIds.length];
    selectCluster(prev, true);
  });
  document.getElementById("pca-next-cluster").addEventListener("click", () => {
    if (filteredClusterIds.length < 2) return;
    const idx = filteredClusterIds.indexOf(selectedClusterId);
    const next = filteredClusterIds[(idx + 1) % filteredClusterIds.length];
    selectCluster(next, true);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && selectedClusterId >= 0) closeCard();
  });

  // Ricerca nella topbar
  const topbar = document.getElementById("topbar");
  const searchInput = document.getElementById("globe-search-input");
  document.getElementById("open-search-btn").addEventListener("click", () => {
    topbar.classList.add("search-open");
    searchInput.focus();
  });
  document.getElementById("close-search-btn").addEventListener("click", () => {
    topbar.classList.remove("search-open");
    searchInput.value = "";
    applySearch("");
  });
  searchInput.addEventListener("input", (e) => applySearch(e.target.value));

  function applySearch(q) {
    const term = (q || "").trim().toLowerCase();
    filteredClusterIds = [];
    pinItems.forEach((p) => {
      const hay = [
        p.cluster.viaggio,
        p.cluster.citta,
        p.cluster.data,
        ...p.cluster.photos.map((ph) => ph.caption)
      ].join(" ").toLowerCase();
      const match = !term || hay.includes(term);
      p.visible = match;
      if (match) filteredClusterIds.push(p.cluster.id);
    });
    if (selectedClusterId >= 0 && !filteredClusterIds.includes(selectedClusterId)) {
      closeCard();
    }
    renderTripChips();
    if (term && filteredClusterIds.length === 1) {
      selectCluster(filteredClusterIds[0], true);
    }
  }

  /* ================= PROIEZIONE 2D PIN, MICRO-SEPARAZIONE & CARD ================= */
  const projVec = new THREE.Vector3();
  const viewVec = new THREE.Vector3();

  function project(camera, stage, morph, effectiveAlt) {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    const isMobile = window.innerWidth <= 860;

    const pinZoomFactor = THREE.MathUtils.clamp((1.5 - effectiveAlt) / (1.5 - 0.07), 0, 1);
    const pinScale = (1.0 + Math.pow(pinZoomFactor, 1.1) * 1.05).toFixed(3);

    const visiblePins = [];

    pinItems.forEach((p) => {
      if (!p.visible) {
        p.el.style.display = "none";
        p.frontVisible = false;
        return;
      }

      const { position, normal } = latLngToMorph(p.cluster.lat, p.cluster.lng, morph, 0.003);

      viewVec.copy(camera.position).sub(position).normalize();
      const facing = normal.dot(viewVec);

      if (morph < 0.85 && facing < 0.05) {
        p.el.style.opacity = "0";
        p.el.style.pointerEvents = "none";
        p.frontVisible = false;
        return;
      }

      projVec.copy(position).project(camera);
      if (projVec.z > 1.0 || projVec.z < -1.0) {
        p.el.style.opacity = "0";
        p.el.style.pointerEvents = "none";
        p.frontVisible = false;
        return;
      }

      const sx = (projVec.x * 0.5 + 0.5) * w;
      const sy = (-projVec.y * 0.5 + 0.5) * h;

      if (sx < -42 || sx > w + 42 || sy < -42 || sy > h + 42) {
        p.el.style.opacity = "0";
        p.el.style.pointerEvents = "none";
        p.frontVisible = false;
        return;
      }

      p.rawX = sx;
      p.rawY = sy;
      p.screenX = sx;
      p.screenY = sy;
      p.frontVisible = true;
      p.edgeAlpha = morph >= 0.85
        ? 1.0
        : THREE.MathUtils.lerp(THREE.MathUtils.smoothstep(facing, 0.05, 0.22), 1.0, morph);

      visiblePins.push(p);
    });

    // Leggera separazione a schermo (max 14px) quando due pin sono molto vicini
    const MIN_SEP = 22;
    const MAX_DRIFT = 14;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < visiblePins.length; i++) {
        for (let j = i + 1; j < visiblePins.length; j++) {
          const a = visiblePins[i];
          const b = visiblePins[j];
          let dx = b.screenX - a.screenX;
          let dy = b.screenY - a.screenY;
          let dist = Math.hypot(dx, dy);
          if (dist < MIN_SEP) {
            if (dist < 0.5) {
              const ang = (i * 1.7 + j * 2.3) % (Math.PI * 2);
              dx = Math.cos(ang);
              dy = Math.sin(ang);
              dist = 1;
            }
            const push = (MIN_SEP - dist) * 0.5;
            const ux = dx / dist;
            const uy = dy / dist;
            a.screenX = THREE.MathUtils.clamp(a.screenX - ux * push, a.rawX - MAX_DRIFT, a.rawX + MAX_DRIFT);
            a.screenY = THREE.MathUtils.clamp(a.screenY - uy * push, a.rawY - MAX_DRIFT, a.rawY + MAX_DRIFT);
            b.screenX = THREE.MathUtils.clamp(b.screenX + ux * push, b.rawX - MAX_DRIFT, b.rawX + MAX_DRIFT);
            b.screenY = THREE.MathUtils.clamp(b.screenY + uy * push, b.rawY - MAX_DRIFT, b.rawY + MAX_DRIFT);
          }
        }
      }
    }

    visiblePins.forEach((p) => {
      p.el.style.display = "flex";
      p.el.style.opacity = p.edgeAlpha.toFixed(3);
      p.el.style.pointerEvents = "auto";
      p.el.style.setProperty("--pin-scale", pinScale);
      p.el.style.transform = `translate3d(${p.screenX.toFixed(1)}px, ${p.screenY.toFixed(1)}px, 0)`;
    });

    if (selectedClusterId >= 0 && !isMobile) {
      const activePin = pinItems.find((p) => p.cluster.id === selectedClusterId);
      const hidden = !activePin || !activePin.frontVisible;
      cardEl.classList.toggle("is-occluded", hidden);

      if (!hidden) {
        const cardW = cardEl.offsetWidth || 280;
        const cardH = cardEl.offsetHeight || 220;
        const gap = 22 + pinZoomFactor * 9;

        let cx = activePin.screenX + gap;
        if (cx + cardW > w - 18) {
          cx = activePin.screenX - cardW - gap;
        }
        cx = Math.max(18, Math.min(w - cardW - 18, cx));

        // Margine superiore e inferiore protetti così la card non copre mai chip o HUD
        const topSafe = 68;
        const bottomSafe = 76;
        let cy = activePin.screenY - cardH * 0.44;
        cy = Math.max(topSafe, Math.min(h - cardH - bottomSafe, cy));

        cardEl.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
      }
    }
  }

  renderTripChips();

  return {
    clusters,
    project,
    closeCard,
    isCardOpen: () => selectedClusterId >= 0,
    getClusterById: (id) => clusters.find((c) => c.id === id) || null,
    getSelectedCluster: () => clusters.find((c) => c.id === selectedClusterId) || null
  };
}
