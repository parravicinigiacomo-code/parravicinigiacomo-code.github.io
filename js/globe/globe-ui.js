/* ==========================================================================
   GIP-ARC - GLOBE PINS v2: DOPPIA VISTA POST / FOTO, BARICENTRO 25m & CLUSTERING
   File: js/globe/globe-ui.js
   - Vista "Post" (default): 1 pin per post con flag Mappa + eventuali pin manuali
   - Vista "Foto": EXIF GPS reale (con fallback alle coordinate del post),
     fusione per prossimità (~25m -> baricentro edificio) e clustering dinamico
     per livello di zoom (area/paese -> città -> quartiere -> edificio)
   - Card compatta con swipe orizzontale su mobile, frecce su desktop e link al post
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

const BUILDING_MERGE_METERS = 25;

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

function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getZoomTier(effectiveAlt) {
  if (effectiveAlt > 1.35) return 0; // Paese / Regione (~180 km)
  if (effectiveAlt > 0.42) return 1; // Città (~18 km)
  if (effectiveAlt > 0.16) return 2; // Quartiere (~600 m)
  return 3;                          // Edificio (25 m baricentro)
}

function getTierRadiusMeters(tier) {
  if (tier === 0) return 180000;
  if (tier === 1) return 18000;
  if (tier === 2) return 600;
  return 0;
}

/* ================= COSTRUZIONE DATASET: POST PINS & PHOTO BUILDING SPOTS ================= */
function buildDatasets(rawPins, archivio) {
  const safePins = Array.isArray(rawPins) ? rawPins : [];
  const safePosts = (Array.isArray(archivio) ? archivio : []).filter(p => p && !p.bozza);
  const postById = new Map(safePosts.map(p => [p.id, p]));

  // Raggruppa i legacy/nuovi VIAGGI_PINS per postId (o manuali)
  const pinsByPostId = new Map();
  const manualPins = [];
  safePins.forEach(p => {
    const lat = Number(p.lat ?? p.latitude);
    const lng = Number(p.lng ?? p.lon ?? p.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    const pid = extractPostIdFromPin(p);
    if (pid && !p.manual && postById.has(pid)) {
      if (!pinsByPostId.has(pid)) pinsByPostId.set(pid, []);
      pinsByPostId.get(pid).push({ ...p, lat, lng });
    } else if (p.manual || !pid || !postById.has(pid)) {
      // Se era un vecchio pin senza postId nel catalogo, raggruppa solo se stesso titolo/luogo
      manualPins.push({ ...p, lat, lng, postId: pid });
    }
  });

  // 1) POST CLUSTERS (1 pin per ogni post mappato + 1 pin per ogni pin manuale)
  const postClusters = [];
  const allRawPhotos = [];
  let fallbackPhotoCount = 0;

  safePosts.forEach(post => {
    const linkedPins = pinsByPostId.get(post.id) || [];
    const explicitlyOff = post.inMappa === false;
    if (explicitlyOff) return;
    const postLat = Number(post.lat);
    const postLng = Number(post.lng);
    const hasPostCoords = Number.isFinite(postLat) && Number.isFinite(postLng);

    if (!hasPostCoords && !linkedPins.length) return;

    // Coordinate di default del post (esplicite o media dei pin salvati)
    const defLat = hasPostCoords
      ? postLat
      : linkedPins.reduce((s, x) => s + x.lat, 0) / linkedPins.length;
    const defLng = hasPostCoords
      ? postLng
      : linkedPins.reduce((s, x) => s + x.lng, 0) / linkedPins.length;

    const luogo = String(post.luogo || post.titolo || "").trim();
    const coloreHex = resolvePinColor(post.colore);
    const link = `index.html#item/${post.id}`;

    // Foto della galleria del post (deduplicate)
    const seenUrls = new Set();
    const postMedia = [];

    const addPhoto = (url, caption, lat, lng, usedFallback) => {
      const cleanUrl = String(url || "").trim();
      if (!cleanUrl || isVideoUrl(cleanUrl) || seenUrls.has(cleanUrl)) return;
      seenUrls.add(cleanUrl);
      const entry = {
        url: cleanUrl,
        img: cleanUrl,
        caption: String(caption || "").trim(),
        lat,
        lng,
        usedFallback: Boolean(usedFallback),
        postId: post.id,
        viaggio: post.titolo || luogo,
        citta: luogo || post.titolo || "",
        data: post.data || "",
        coloreHex,
        link
      };
      postMedia.push(entry);
      allRawPhotos.push(entry);
      if (usedFallback) fallbackPhotoCount++;
    };

    const gal = Array.isArray(post.galleria) ? post.galleria : [];
    // Mappa eventuali vecchie coordinate salvate in VIAGGI_PINS per URL
    const legacyCoordsByUrl = new Map();
    linkedPins.forEach(lp => {
      if (lp.img) legacyCoordsByUrl.set(String(lp.img).trim(), { lat: lp.lat, lng: lp.lng });
    });

    gal.forEach(g => {
      if (!g || g.tipo === "video") return;
      const u = String(g.url || g.src || "").trim();
      if (!u || isVideoUrl(u)) return;
      if (Number.isFinite(Number(g.lat)) && Number.isFinite(Number(g.lng))) {
        addPhoto(u, g.caption, Number(g.lat), Number(g.lng), false);
      } else if (legacyCoordsByUrl.has(u)) {
        const lc = legacyCoordsByUrl.get(u);
        const sameAsDef = Math.hypot(lc.lat - defLat, lc.lng - defLng) < 0.00005;
        addPhoto(u, g.caption, lc.lat, lc.lng, sameAsDef && linkedPins.length > 1);
      } else {
        addPhoto(u, g.caption, defLat, defLng, true);
      }
    });

    // Se la galleria è vuota, usa la copertina (se immagine)
    const coverPhotos = [];
    if (post.copertina && post.copertinaTipo !== "video" && !isVideoUrl(post.copertina)) {
      coverPhotos.push({
        img: post.copertina,
        caption: post.sottotitolo || post.abstract || "",
        data: post.data || "",
        link
      });
    }

    const cardMedia = postMedia.length ? postMedia : coverPhotos;
    postClusters.push({
      id: `post-${post.id}`,
      kind: "post",
      postId: post.id,
      lat: defLat,
      lng: defLng,
      viaggio: post.titolo || luogo || "Luogo",
      citta: luogo || post.titolo || "",
      data: post.data || "",
      caption: post.sottotitolo || post.abstract || "",
      coloreHex,
      link,
      mediaPhotos: cardMedia,
      photosCount: cardMedia.length,
      spotCount: 1
    });
  });

  // Aggiungi pin manuali liberi (o pin legacy senza post corrispondente)
  manualPins.forEach((mp, idx) => {
    const imgUrl = String(mp.img || mp.foto || mp.url || "").trim();
    const coloreHex = resolvePinColor(mp.colore || mp.color || "grigio");
    const link = resolveLink(mp);
    const title = mp.viaggio || mp.titolo || mp.citta || `Luogo ${idx + 1}`;
    const media = imgUrl && !isVideoUrl(imgUrl)
      ? [{ img: imgUrl, url: imgUrl, caption: mp.caption || "", data: mp.data || "", link }]
      : [];

    postClusters.push({
      id: `manual-${idx}`,
      kind: "manual",
      lat: mp.lat,
      lng: mp.lng,
      viaggio: title,
      citta: mp.citta || title,
      data: mp.data || "",
      caption: mp.caption || "",
      coloreHex,
      link,
      mediaPhotos: media,
      photosCount: media.length,
      spotCount: 1
    });

    if (imgUrl && !isVideoUrl(imgUrl)) {
      allRawPhotos.push({
        url: imgUrl,
        img: imgUrl,
        caption: mp.caption || "",
        lat: mp.lat,
        lng: mp.lng,
        usedFallback: false,
        postId: "",
        viaggio: title,
        citta: mp.citta || title,
        data: mp.data || "",
        coloreHex,
        link
      });
    }
  });

  // 2) FUSIONE PROSSIMITÀ (~25m -> BARICENTRO EDIFICIO) PER VISTA FOTO
  const buildingSpots = [];
  allRawPhotos.forEach(ph => {
    let found = null;
    for (let i = 0; i < buildingSpots.length; i++) {
      const sp = buildingSpots[i];
      if (haversineMeters(sp.lat, sp.lng, ph.lat, ph.lng) <= BUILDING_MERGE_METERS) {
        found = sp;
        break;
      }
    }
    if (!found) {
      found = {
        lat: ph.lat,
        lng: ph.lng,
        sumLat: ph.lat,
        sumLng: ph.lng,
        photos: [ph],
        viaggio: ph.viaggio,
        citta: ph.citta,
        data: ph.data,
        coloreHex: ph.coloreHex,
        link: ph.link
      };
      buildingSpots.push(found);
    } else {
      found.photos.push(ph);
      found.sumLat += ph.lat;
      found.sumLng += ph.lng;
      found.lat = found.sumLat / found.photos.length;
      found.lng = found.sumLng / found.photos.length;
    }
  });

  return {
    postClusters,
    buildingSpots,
    totalPhotos: allRawPhotos.length,
    fallbackPhotoCount
  };
}

function clusterBuildingSpotsForTier(buildingSpots, tier) {
  const radius = getTierRadiusMeters(tier);
  if (radius <= 0) {
    return buildingSpots.map((sp, i) => ({
      id: `spot-t3-${i}`,
      kind: "photo",
      lat: sp.lat,
      lng: sp.lng,
      viaggio: sp.viaggio,
      citta: sp.citta,
      data: sp.data,
      caption: "",
      coloreHex: sp.coloreHex,
      link: sp.link,
      mediaPhotos: sp.photos,
      photosCount: sp.photos.length,
      spotCount: 1,
      canZoomSplit: false
    }));
  }

  const groups = [];
  buildingSpots.forEach(sp => {
    let target = null;
    for (let i = 0; i < groups.length; i++) {
      const g = groups[i];
      if (haversineMeters(g.lat, g.lng, sp.lat, sp.lng) <= radius) {
        target = g;
        break;
      }
    }
    if (!target) {
      target = {
        sumLat: sp.lat * sp.photos.length,
        sumLng: sp.lng * sp.photos.length,
        weight: sp.photos.length,
        lat: sp.lat,
        lng: sp.lng,
        spots: [sp],
        photos: [...sp.photos]
      };
      groups.push(target);
    } else {
      target.spots.push(sp);
      target.photos.push(...sp.photos);
      target.sumLat += sp.lat * sp.photos.length;
      target.sumLng += sp.lng * sp.photos.length;
      target.weight += sp.photos.length;
      target.lat = target.sumLat / target.weight;
      target.lng = target.sumLng / target.weight;
    }
  });

  return groups.map((g, idx) => {
    const first = g.spots[0];
    const uniqueTitles = [...new Set(g.spots.map(s => s.viaggio).filter(Boolean))];
    const title = uniqueTitles.length === 1
      ? uniqueTitles[0]
      : `${uniqueTitles[0]} +${uniqueTitles.length - 1}`;
    return {
      id: `spot-t${tier}-${idx}`,
      kind: "photo",
      lat: g.lat,
      lng: g.lng,
      viaggio: title,
      citta: first.citta,
      data: first.data,
      caption: "",
      coloreHex: first.coloreHex,
      link: first.link,
      mediaPhotos: g.photos,
      photosCount: g.photos.length,
      spotCount: g.spots.length,
      canZoomSplit: g.spots.length > 1
    };
  });
}

/* ================= CONTROLLER UI GLOBE ================= */
export function initGlobeUI({ rawPins, archivio, onFlyToCluster, onZoomCluster, onUserInteract }) {
  const datasets = buildDatasets(rawPins, archivio);

  const pinsLayer = document.getElementById("pins-layer");
  const tripChipsEl = document.getElementById("trip-chips");
  const counterEl = document.getElementById("pin-counter");
  const fallbackPillEl = document.getElementById("photo-fallback-pill");
  const cardEl = document.getElementById("pin-card");
  const btnModePosts = document.getElementById("btn-pin-mode-posts");
  const btnModePhotos = document.getElementById("btn-pin-mode-photos");
  const zoomClusterBtn = document.getElementById("pca-zoom-cluster");

  let pinMode = "posts"; // "posts" | "photos"
  let currentTier = 0;
  let searchTerm = "";
  let activeClusters = [];
  let filteredClusterIds = [];
  let selectedClusterId = null;
  let selectedPhotoIndex = 0;
  let pinItems = [];

  function rebuildPinDOM(nextClusters) {
    activeClusters = nextClusters;
    pinsLayer.innerHTML = "";

    pinItems = activeClusters.map((cluster, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `map-pin ${pinMode === "photos" ? "is-photo-pin" : ""}`;
      btn.dataset.clusterId = String(cluster.id);
      btn.style.setProperty("--pin-color", cluster.coloreHex);
      btn.setAttribute("aria-label", cluster.citta || cluster.viaggio);

      const phaseOffset = -((idx * 0.45) % 2.4).toFixed(2);
      const countBadge = pinMode === "photos" && cluster.photosCount > 1
        ? `<span class="map-pin-badge notranslate">${cluster.photosCount}</span>`
        : "";

      btn.innerHTML = `
        <span class="map-pin-dot">
          <span class="pin-ping" style="animation-delay:${phaseOffset}s;"></span>
          <span class="pin-ping is-delay" style="animation-delay:${(Number(phaseOffset) + 0.24).toFixed(2)}s;"></span>
          ${countBadge}
        </span>
        <span class="map-pin-label">${esc(cluster.viaggio)}${pinMode === "photos" ? ` · ${cluster.photosCount}` : ""}</span>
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

    applySearch(searchTerm, false);
  }

  function refreshModeClusters(forceRebuild = false) {
    if (pinMode === "posts") {
      if (fallbackPillEl) fallbackPillEl.classList.add("is-hidden");
      if (forceRebuild || !pinItems.length) {
        rebuildPinDOM(datasets.postClusters);
      }
    } else {
      if (fallbackPillEl) {
        if (datasets.fallbackPhotoCount > 0) {
          fallbackPillEl.textContent = `${datasets.fallbackPhotoCount} foto senza GPS sulla città`;
          fallbackPillEl.classList.remove("is-hidden");
        } else {
          fallbackPillEl.classList.add("is-hidden");
        }
      }
      const next = clusterBuildingSpotsForTier(datasets.buildingSpots, currentTier);
      rebuildPinDOM(next);
    }
  }

  function setPinMode(nextMode) {
    if (nextMode !== "posts" && nextMode !== "photos") return;
    if (nextMode === pinMode) return;
    pinMode = nextMode;
    if (btnModePosts) btnModePosts.classList.toggle("is-active", pinMode === "posts");
    if (btnModePhotos) btnModePhotos.classList.toggle("is-active", pinMode === "photos");
    closeCard();
    refreshModeClusters(true);
  }

  if (btnModePosts) btnModePosts.addEventListener("click", () => {
    if (onUserInteract) onUserInteract();
    setPinMode("posts");
  });
  if (btnModePhotos) btnModePhotos.addEventListener("click", () => {
    if (onUserInteract) onUserInteract();
    setPinMode("photos");
  });

  function renderTripChips() {
    const visibleClusters = activeClusters.filter(c => filteredClusterIds.includes(c.id));

    if (pinMode === "posts") {
      const n = visibleClusters.length;
      counterEl.textContent = `${n} ${n === 1 ? "luogo" : "luoghi"}`;
    } else {
      const totalVisiblePhotos = visibleClusters.reduce((s, c) => s + (c.photosCount || 0), 0);
      counterEl.textContent = `${visibleClusters.length} punti · ${totalVisiblePhotos} foto`;
    }

    if (!visibleClusters.length) {
      tripChipsEl.innerHTML = `<span class="hud-chip" style="cursor:default;opacity:0.75;">Nessun luogo trovato</span>`;
      return;
    }

    // In modalità Foto, le chip in alto restano sempre i luoghi/post principali per navigazione pulita
    const chipSource = pinMode === "posts" ? visibleClusters : datasets.postClusters;
    tripChipsEl.innerHTML = chipSource.map((c) => {
      const active = c.id === selectedClusterId;
      return `
        <button type="button" class="hud-chip ${active ? "is-active" : ""}" data-chip-id="${esc(c.id)}" data-chip-lat="${c.lat}" data-chip-lng="${c.lng}">
          <span class="hud-chip-dot" style="background:${c.coloreHex};"></span>
          <span>${esc(c.viaggio)}</span>
        </button>
      `;
    }).join("");

    tripChipsEl.querySelectorAll("[data-chip-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (onUserInteract) onUserInteract();
        const cid = btn.dataset.chipId;
        if (pinMode === "posts") {
          selectCluster(cid, true);
        } else {
          const lat = Number(btn.dataset.chipLat);
          const lng = Number(btn.dataset.chipLng);
          if (Number.isFinite(lat) && Number.isFinite(lng) && onFlyToCluster) {
            onFlyToCluster({ lat, lng });
          }
        }
      });
    });
  }

  function updateCardContent() {
    const cluster = activeClusters.find((c) => c.id === selectedClusterId);
    if (!cluster) return;

    const mediaList = cluster.mediaPhotos || [];
    const hasMedia = mediaList.length > 0;
    const totalMedia = mediaList.length;
    const activeEntry = hasMedia
      ? (mediaList[selectedPhotoIndex] || mediaList[0])
      : cluster;

    const mediaEl = document.getElementById("pca-media");
    const imgEl = document.getElementById("pca-img");

    cardEl.classList.toggle("no-media", !hasMedia);
    mediaEl.classList.toggle("has-multi", totalMedia > 1);

    if (hasMedia) {
      imgEl.onerror = () => cardEl.classList.add("no-media");
      imgEl.src = activeEntry.img || activeEntry.url;
      imgEl.alt = activeEntry.caption || cluster.viaggio;
    } else {
      imgEl.onerror = null;
      imgEl.removeAttribute("src");
      imgEl.alt = "";
    }

    document.getElementById("pca-date").textContent = activeEntry.data || cluster.data || (cluster.kind === "manual" ? "Pin" : "Post");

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

    const postTitle = activeEntry.viaggio || cluster.viaggio;
    const cityLabel = activeEntry.citta || cluster.citta;
    document.getElementById("pca-title").textContent = postTitle;
    document.getElementById("pca-coords").textContent = `${cluster.lat.toFixed(4)}°, ${cluster.lng.toFixed(4)}°`;

    const captionText = pinMode === "photos"
      ? (activeEntry.caption || (cityLabel && cityLabel !== postTitle ? cityLabel : (activeEntry.usedFallback ? "Posizione di default del post (senza GPS EXIF)." : "Scorri per sfogliare gli scatti in questo punto.")))
      : (cluster.caption || (cityLabel && cityLabel.toLowerCase() !== postTitle.toLowerCase() ? cityLabel : "Esplora fotografie e dettagli di questo post nell'Archivio."));
    document.getElementById("pca-caption").textContent = captionText;

    const linkEl = document.getElementById("pca-link");
    const targetHref = activeEntry.link || cluster.link || "";
    if (targetHref) {
      linkEl.href = targetHref;
      linkEl.style.display = "";
    } else {
      linkEl.style.display = "none";
    }

    if (zoomClusterBtn) {
      zoomClusterBtn.classList.toggle("is-hidden", !cluster.canZoomSplit);
    }

    const stepBtns = document.querySelector(".pca-steps");
    stepBtns.style.visibility = (filteredClusterIds.length > 1 || cluster.canZoomSplit) ? "visible" : "hidden";
  }

  function selectCluster(clusterId, shouldFly) {
    const cluster = activeClusters.find((c) => c.id === clusterId);
    if (!cluster) return;
    selectedClusterId = clusterId;
    selectedPhotoIndex = 0;

    pinItems.forEach((p) => p.el.classList.toggle("is-selected", p.cluster.id === clusterId));
    updateCardContent();
    cardEl.classList.remove("is-occluded");
    cardEl.classList.add("is-open");
    renderTripChips();

    const activeChip = tripChipsEl.querySelector(`[data-chip-id="${CSS.escape(String(clusterId))}"]`);
    if (activeChip && activeChip.scrollIntoView) {
      activeChip.scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" });
    }

    if (shouldFly && onFlyToCluster) {
      onFlyToCluster(cluster);
    }
  }

  function closeCard() {
    selectedClusterId = null;
    cardEl.classList.remove("is-open", "is-occluded");
    pinItems.forEach((p) => p.el.classList.remove("is-selected"));
    renderTripChips();
  }

  function stepPhoto(delta) {
    const cluster = activeClusters.find((c) => c.id === selectedClusterId);
    if (!cluster || !cluster.mediaPhotos || cluster.mediaPhotos.length < 2) return;
    selectedPhotoIndex = (selectedPhotoIndex + delta + cluster.mediaPhotos.length) % cluster.mediaPhotos.length;
    updateCardContent();
  }

  // Eventi card fotografica + SWIPE ORIZZONTALE CON IL POLLICE SU MOBILE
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

  const mediaBox = document.getElementById("pca-media");
  let swStartX = 0, swStartY = 0, swMoved = false;
  mediaBox.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1) return;
    swStartX = e.touches[0].clientX;
    swStartY = e.touches[0].clientY;
    swMoved = false;
  }, { passive: true });
  mediaBox.addEventListener("touchend", (e) => {
    if (!e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - swStartX;
    const dy = e.changedTouches[0].clientY - swStartY;
    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      swMoved = true;
      stepPhoto(dx < 0 ? 1 : -1);
    }
  }, { passive: true });
  document.getElementById("pca-img").addEventListener("click", () => {
    if (swMoved) { swMoved = false; return; }
    stepPhoto(1);
  });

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
  if (zoomClusterBtn) {
    zoomClusterBtn.addEventListener("click", () => {
      const cluster = activeClusters.find(c => c.id === selectedClusterId);
      if (cluster && onZoomCluster) {
        onZoomCluster(cluster);
      }
    });
  }

  document.addEventListener("keydown", (e) => {
    if (!selectedClusterId) return;
    if (e.key === "Escape") closeCard();
    else if (e.key === "ArrowLeft") stepPhoto(-1);
    else if (e.key === "ArrowRight") stepPhoto(1);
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
    applySearch("", true);
  });
  searchInput.addEventListener("input", (e) => applySearch(e.target.value, true));

  function applySearch(q, allowAutoSelect = true) {
    searchTerm = (q || "").trim().toLowerCase();
    filteredClusterIds = [];
    pinItems.forEach((p) => {
      const hay = [
        p.cluster.viaggio,
        p.cluster.citta,
        p.cluster.data,
        p.cluster.caption,
        ...(p.cluster.mediaPhotos || []).map((ph) => ph.caption)
      ].join(" ").toLowerCase();
      const match = !searchTerm || hay.includes(searchTerm);
      p.visible = match;
      if (match) filteredClusterIds.push(p.cluster.id);
    });
    if (selectedClusterId && !filteredClusterIds.includes(selectedClusterId)) {
      closeCard();
    }
    renderTripChips();
    if (allowAutoSelect && searchTerm && filteredClusterIds.length === 1) {
      selectCluster(filteredClusterIds[0], true);
    }
  }

  /* ================= PROIEZIONE 2D PIN (COORDINATE ESATTE) & DYNAMIC TIER ================= */
  const projVec = new THREE.Vector3();
  const viewVec = new THREE.Vector3();

  function project(camera, stage, morph, effectiveAlt) {
    if (pinMode === "photos") {
      const nextTier = getZoomTier(effectiveAlt);
      if (nextTier !== currentTier) {
        currentTier = nextTier;
        const prevSelectedCoords = selectedClusterId
          ? (() => {
              const c = activeClusters.find(x => x.id === selectedClusterId);
              return c ? { lat: c.lat, lng: c.lng } : null;
            })()
          : null;
        selectedClusterId = null;
        cardEl.classList.remove("is-open", "is-occluded");
        refreshModeClusters(true);
        if (prevSelectedCoords && activeClusters.length) {
          // Mantieni aperta la card solo se il nuovo cluster è esattamente lo stesso spot
          const exact = activeClusters.find(c => haversineMeters(c.lat, c.lng, prevSelectedCoords.lat, prevSelectedCoords.lng) < 40);
          if (exact) {
            selectedClusterId = exact.id;
            pinItems.forEach(p => p.el.classList.toggle("is-selected", p.cluster.id === exact.id));
            updateCardContent();
            cardEl.classList.add("is-open");
          }
        }
      }
    }

    const w = stage.clientWidth;
    const h = stage.clientHeight;
    const isMobile = window.innerWidth <= 860;

    const pinZoomFactor = THREE.MathUtils.clamp((1.5 - effectiveAlt) / (1.5 - 0.07), 0, 1);
    const pinScale = (1.0 + Math.pow(pinZoomFactor, 1.1) * 1.05).toFixed(3);

    const visiblePins = [];

    pinItems.forEach((p) => {
      const hideFromTab = () => {
        p.el.tabIndex = -1;
        p.el.setAttribute("aria-hidden", "true");
        p.frontVisible = false;
      };

      if (!p.visible) {
        p.el.style.display = "none";
        hideFromTab();
        return;
      }

      const { position, normal } = latLngToMorph(p.cluster.lat, p.cluster.lng, morph, 0.003);

      viewVec.copy(camera.position).sub(position).normalize();
      const facing = normal.dot(viewVec);

      if (morph < 0.85 && facing < 0.05) {
        p.el.style.opacity = "0";
        p.el.style.pointerEvents = "none";
        hideFromTab();
        return;
      }

      projVec.copy(position).project(camera);
      if (projVec.z > 1.0 || projVec.z < -1.0) {
        p.el.style.opacity = "0";
        p.el.style.pointerEvents = "none";
        hideFromTab();
        return;
      }

      const sx = (projVec.x * 0.5 + 0.5) * w;
      const sy = (-projVec.y * 0.5 + 0.5) * h;

      if (sx < -42 || sx > w + 42 || sy < -42 || sy > h + 42) {
        p.el.style.opacity = "0";
        p.el.style.pointerEvents = "none";
        hideFromTab();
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

    visiblePins.forEach((p) => {
      p.el.style.display = "flex";
      p.el.style.opacity = p.edgeAlpha.toFixed(3);
      p.el.style.pointerEvents = "auto";
      p.el.tabIndex = 0;
      p.el.removeAttribute("aria-hidden");
      p.el.style.setProperty("--pin-scale", pinScale);
      p.el.style.transform = `translate3d(${p.screenX.toFixed(1)}px, ${p.screenY.toFixed(1)}px, 0)`;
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
        if (cx + cardW > w - 18) {
          cx = activePin.screenX - cardW - gap;
        }
        cx = Math.max(18, Math.min(w - cardW - 18, cx));

        const topSafe = 68;
        const bottomSafe = 76;
        let cy = activePin.screenY - cardH * 0.44;
        cy = Math.max(topSafe, Math.min(h - cardH - bottomSafe, cy));

        cardEl.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
      }
    }
  }

  refreshModeClusters(true);

  return {
    get clusters() { return activeClusters; },
    project,
    closeCard,
    setPinMode,
    isCardOpen: () => Boolean(selectedClusterId),
    getClusterById: (id) => activeClusters.find((c) => String(c.id) === String(id)) || null,
    getSelectedCluster: () => activeClusters.find((c) => c.id === selectedClusterId) || null
  };
}
