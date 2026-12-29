/* ==========================================================================
   GIP-ARC - GLOBE MAIN SCENE, CAMERA & CONTROLS (js/globe/globe-main.js)
   ========================================================================== */

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  FLAT_SCALE,
  FLAT_HALF_W,
  FLAT_HALF_H,
  latLngToMorph,
  latLngToSphereDir,
  flatXYToLatLng,
  loadAtlasTexture
} from "./globe-atlas.js";
import { createMorphGlobe } from "./globe-shader.js";
import { initGlobeUI } from "./globe-ui.js";

/* ================= 0. BRAND, NAVBAR DINAMICA, CANTIERE & TRADUTTORE ================= */
const siteCfg = window.SITE_CONFIG || {};

if (window.GIPARC_BRAND) {
  window.GIPARC_BRAND.mount("topbar-brand");
}

if (window.GiparcCantiere && window.GiparcCantiere.rebuildPublicNavbar) {
  window.GiparcCantiere.rebuildPublicNavbar(siteCfg, document, "index.html");
} else {
  if (siteCfg.navLabels) {
    const navLabels = siteCfg.navLabels;
    document.querySelectorAll("[data-nav]").forEach((el) => {
      const key = el.dataset.nav;
      if (key && typeof navLabels[key] === "string" && navLabels[key].trim()) {
        el.textContent = navLabels[key].trim();
      }
    });
  }
  if (window.GiparcCantiere) {
    window.GiparcCantiere.applyNavbarStates(siteCfg, document);
  }
}

if (window.SiteTranslator) {
  window.SiteTranslator.init();
}

const isGlobalCantiere = Boolean(
  window.GiparcCantiere && window.GiparcCantiere.checkPageGlobal(siteCfg)
);

const isGlobeSectionBlocked = !isGlobalCantiere && Boolean(
  window.GiparcCantiere && window.GiparcCantiere.isSectionBlocked("mappamondo", siteCfg)
);

if (isGlobeSectionBlocked) {
  const stageEl = document.getElementById("globe-stage");
  if (stageEl) {
    stageEl.style.overflowY = "auto";
    stageEl.innerHTML = window.GiparcCantiere.buildSectionHTML(
      "mappamondo",
      "Mappamondo 3D",
      siteCfg,
      { backHref: "index.html#viaggi", backLabel: "← Torna a Viaggi" }
    );
  }
} else if (!isGlobalCantiere) {
  startGlobe();
}

function startGlobe() {
  const rawPins = (typeof VIAGGI_PINS !== "undefined" ? VIAGGI_PINS : window.VIAGGI_PINS) || [];
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ================= 1. SCENA, CAMERA & DISTANZE 3D / 2D ================= */
  const stage = document.getElementById("globe-stage");
  const canvas = document.getElementById("globe-canvas");
  const loaderEl = document.getElementById("globe-loader");
  const btn3D = document.getElementById("btn-view-3d");
  const btn2D = document.getElementById("btn-view-2d");
  const btnReset = document.getElementById("btn-reset");
  const btnBorders = document.getElementById("btn-borders");
  const btnSpin = document.getElementById("btn-spin");
  const hintEl = document.getElementById("hud-hint");

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(stage.clientWidth, stage.clientHeight, false);

  const scene = new THREE.Scene();
  const FOV = 36;
  const halfFovRad = THREE.MathUtils.degToRad(FOV * 0.5);
  const tanHalfFov = Math.tan(halfFovRad);
  const sinHalfFov = Math.sin(halfFovRad);
  const camera = new THREE.PerspectiveCamera(FOV, stage.clientWidth / stage.clientHeight, 0.01, 60);

  const MIN_3D_DIST = 1.07;
  const MAX_3D_DIST = 6.0;
  const MIN_2D_Z = 0.055;
  const MAX_2D_Z = 6.2;

  // Calcola la distanza 3D ideale affinché la sfera sia sempre intera con margine sopra e sotto
  function getDefault3DDist() {
    const aspect = Math.max(0.5, stage.clientWidth / Math.max(1, stage.clientHeight));
    const needH = 1.0 / (0.76 * sinHalfFov);
    const halfFovH = Math.atan(tanHalfFov * aspect);
    const needW = 1.0 / (0.82 * Math.sin(halfFovH));
    return THREE.MathUtils.clamp(Math.max(needH, needW), 3.95, 5.4);
  }

  function getDefaultFlatZ() {
    const aspect = Math.max(0.55, stage.clientWidth / Math.max(1, stage.clientHeight));
    const needH = (FLAT_HALF_H * 2 / 0.78) / (2 * tanHalfFov);
    const needW = (FLAT_HALF_W * 2 / 0.88) / (2 * tanHalfFov * aspect);
    return THREE.MathUtils.clamp(Math.max(needH, needW), 3.3, 5.6);
  }

  camera.position.copy(latLngToSphereDir(47, 9).multiplyScalar(getDefault3DDist()));

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.screenSpacePanning = true;
  controls.minPolarAngle = 0.04;
  controls.maxPolarAngle = Math.PI - 0.04;
  controls.autoRotate = !reducedMotion;
  controls.autoRotateSpeed = 0.25;

  if (reducedMotion) btnSpin.classList.remove("is-on");

  /* ================= 2. STATO VISTA (3D / 2D) & TRANSIZIONI ================= */
  let viewMode = "3d";
  let morph = 0.0;
  let bordersEnabled = true;

  let morphAnim = null;
  let flyAnim = null;

  function stopAutoRotate() {
    if (!controls.autoRotate) return;
    controls.autoRotate = false;
    btnSpin.classList.remove("is-on");
  }

  function applyControlsMode(mode) {
    if (mode === "2d") {
      controls.enableRotate = false;
      controls.enablePan = true;
      controls.minDistance = MIN_2D_Z;
      controls.maxDistance = MAX_2D_Z;
      controls.mouseButtons = {
        LEFT: THREE.MOUSE.PAN,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.PAN
      };
      controls.touches = {
        ONE: THREE.TOUCH.PAN,
        TWO: THREE.TOUCH.DOLLY_PAN
      };
      btnSpin.disabled = true;
      btnSpin.classList.remove("is-on");
      controls.autoRotate = false;
      hintEl.textContent = "Trascina per spostarti · Scorri sul punto per avvicinarti · Clicca un pin";
    } else {
      controls.enableRotate = true;
      controls.enablePan = false;
      controls.minDistance = MIN_3D_DIST;
      controls.maxDistance = MAX_3D_DIST;
      controls.mouseButtons = {
        LEFT: THREE.MOUSE.ROTATE,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.ROTATE
      };
      controls.touches = {
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_ROTATE
      };
      btnSpin.disabled = false;
      hintEl.textContent = "Trascina per ruotare · Scorri sul punto per avvicinarti · Clicca un pin";
    }
    btn3D.classList.toggle("is-active", mode === "3d");
    btn2D.classList.toggle("is-active", mode === "2d");
  }

  applyControlsMode("3d");

  function slerpDir(a, b, t) {
    const dot = THREE.MathUtils.clamp(a.dot(b), -1, 1);
    if (dot > 0.9995) return new THREE.Vector3().lerpVectors(a, b, t).normalize();
    if (dot < -0.9995) {
      const mid = new THREE.Vector3(1, 0.14, 0).normalize();
      return t < 0.5 ? slerpDir(a, mid, t * 2) : slerpDir(mid, b, (t - 0.5) * 2);
    }
    const omega = Math.acos(dot);
    const sinO = Math.sin(omega);
    return a.clone()
      .multiplyScalar(Math.sin((1 - t) * omega) / sinO)
      .addScaledVector(b, Math.sin(t * omega) / sinO)
      .normalize();
  }

  function setViewMode(nextMode) {
    if (nextMode === viewMode && !morphAnim) return;
    stopAutoRotate();
    flyAnim = null;
    zoomVel = 0;
    zoomTargetDir = null;
    zoomTargetFlat = null;

    viewMode = nextMode;
    btn3D.classList.toggle("is-active", nextMode === "3d");
    btn2D.classList.toggle("is-active", nextMode === "2d");

    const startTarget = controls.target.clone();
    const startOffset = camera.position.clone().sub(startTarget);
    const startDist = Math.max(0.05, startOffset.length());
    const startDir = startOffset.clone().normalize();

    let endTarget, endDir, endDist;
    const selected = ui.getSelectedCluster();

    if (nextMode === "2d") {
      endDir = new THREE.Vector3(0, 0, 1);
      if (selected) {
        const p = latLngToMorph(selected.lat, selected.lng, 1, 0).position;
        endTarget = new THREE.Vector3(p.x, p.y, 0);
        endDist = 1.15;
      } else {
        endTarget = new THREE.Vector3(0, 0.08, 0);
        endDist = getDefaultFlatZ();
      }
    } else {
      endTarget = new THREE.Vector3(0, 0, 0);
      const default3D = getDefault3DDist();
      if (selected) {
        endDir = latLngToSphereDir(selected.lat, selected.lng);
        endDist = 1.72;
      } else if (startDist < 2.2) {
        const ll = flatXYToLatLng(startTarget.x, startTarget.y);
        endDir = latLngToSphereDir(ll.lat, ll.lng);
        endDist = THREE.MathUtils.clamp(1.0 + startDist / FLAT_SCALE, 1.35, default3D);
      } else {
        endDir = latLngToSphereDir(47, 9);
        endDist = default3D;
      }
    }

    controls.enabled = false;
    morphAnim = {
      targetMode: nextMode,
      startMorph: morph,
      endMorph: nextMode === "2d" ? 1.0 : 0.0,
      startTarget,
      endTarget,
      startDir,
      endDir,
      startDist,
      endDist,
      startTime: performance.now(),
      duration: reducedMotion ? 10 : 920
    };
  }

  function updateMorphAnim(now) {
    if (!morphAnim) return;
    const raw = Math.min(1, (now - morphAnim.startTime) / morphAnim.duration);
    const ease = raw < 0.5
      ? 4 * raw * raw * raw
      : 1 - Math.pow(-2 * raw + 2, 3) / 2;

    morph = THREE.MathUtils.lerp(morphAnim.startMorph, morphAnim.endMorph, ease);

    const curTarget = new THREE.Vector3().lerpVectors(morphAnim.startTarget, morphAnim.endTarget, ease);
    const curDir = slerpDir(morphAnim.startDir, morphAnim.endDir, ease);
    const curDist = THREE.MathUtils.lerp(morphAnim.startDist, morphAnim.endDist, ease);

    controls.target.copy(curTarget);
    camera.position.copy(curTarget).addScaledVector(curDir, curDist);
    camera.lookAt(curTarget);

    if (raw >= 1) {
      const doneMode = morphAnim.targetMode;
      morph = morphAnim.endMorph;
      morphAnim = null;
      applyControlsMode(doneMode);
      controls.enabled = true;
      controls.update();
    }
  }

  /* ================= 3. FLY-TO FLUIDO (3D E 2D) ================= */
  function flyToLatLng(lat, lng, targetDist3D = 1.65, targetZ2D = 0.72) {
    if (morphAnim) return;
    zoomVel = 0;
    zoomTargetDir = null;
    zoomTargetFlat = null;

    if (viewMode === "2d") {
      const p = latLngToMorph(lat, lng, 1, 0).position;
      flyAnim = {
        mode: "2d",
        startTarget: controls.target.clone(),
        endTarget: new THREE.Vector3(p.x, p.y, 0),
        startZ: camera.position.z,
        endZ: Math.min(camera.position.z, targetZ2D),
        startTime: performance.now(),
        duration: reducedMotion ? 10 : 760
      };
    } else {
      const startPos = camera.position.clone();
      flyAnim = {
        mode: "3d",
        startDir: startPos.clone().normalize(),
        endDir: latLngToSphereDir(lat, lng),
        startDist: startPos.length(),
        endDist: targetDist3D,
        startTime: performance.now(),
        duration: reducedMotion ? 10 : 800
      };
    }
  }

  function updateFlyAnim(now) {
    if (!flyAnim) return;
    const t = Math.min(1, (now - flyAnim.startTime) / flyAnim.duration);
    const ease = 1 - Math.pow(1 - t, 3);

    if (flyAnim.mode === "2d") {
      const curTarget = new THREE.Vector3().lerpVectors(flyAnim.startTarget, flyAnim.endTarget, ease);
      const curZ = THREE.MathUtils.lerp(flyAnim.startZ, flyAnim.endZ, ease);
      controls.target.copy(curTarget);
      camera.position.set(curTarget.x, curTarget.y, curZ);
    } else {
      const dir = slerpDir(flyAnim.startDir, flyAnim.endDir, ease);
      const dist = THREE.MathUtils.lerp(flyAnim.startDist, flyAnim.endDist, ease);
      controls.target.set(0, 0, 0);
      camera.position.copy(dir.multiplyScalar(dist));
    }

    controls.update();
    if (t >= 1) flyAnim = null;
  }

  /* ================= 4. ZOOM INERZIALE VERSO CURSORE/PIN (3D E 2D) ================= */
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  const unitSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 1.0);
  const flatPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const rayHit = new THREE.Vector3();

  let zoomVel = 0;
  let zoomTargetDir = null;
  let zoomTargetFlat = null;

  controls.addEventListener("start", () => {
    flyAnim = null;
    zoomVel = 0;
    zoomTargetDir = null;
    zoomTargetFlat = null;
    stopAutoRotate();
  });

  stage.addEventListener("wheel", (e) => {
    if (e.target.closest("#pin-card") || e.target.closest("#trip-chips")) return;
    e.preventDefault();
    e.stopPropagation();
    if (morphAnim) return;

    flyAnim = null;
    stopAutoRotate();

    let dy = e.deltaY;
    if (e.deltaMode === 1) dy *= 32;
    else if (e.deltaMode === 2) dy *= 380;
    dy = THREE.MathUtils.clamp(dy, -135, 135);

    zoomVel = THREE.MathUtils.clamp(zoomVel + dy * 0.0078, -2.55, 2.55);

    if (dy < 0) {
      const pinBtn = e.target.closest(".map-pin");
      const hoveredCluster = pinBtn ? ui.getClusterById(pinBtn.dataset.clusterId) : null;

      if (viewMode === "2d") {
        if (hoveredCluster) {
          const p = latLngToMorph(hoveredCluster.lat, hoveredCluster.lng, 1, 0).position;
          zoomTargetFlat = new THREE.Vector2(p.x, p.y);
          return;
        }
        const rect = canvas.getBoundingClientRect();
        pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNDC, camera);
        if (raycaster.ray.intersectPlane(flatPlane, rayHit)) {
          zoomTargetFlat = new THREE.Vector2(
            THREE.MathUtils.clamp(rayHit.x, -FLAT_HALF_W, FLAT_HALF_W),
            THREE.MathUtils.clamp(rayHit.y, -FLAT_HALF_H, FLAT_HALF_H)
          );
        }
      } else {
        if (hoveredCluster) {
          zoomTargetDir = latLngToSphereDir(hoveredCluster.lat, hoveredCluster.lng);
          return;
        }
        const rect = canvas.getBoundingClientRect();
        pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNDC, camera);
        if (raycaster.ray.intersectSphere(unitSphere, rayHit)) {
          zoomTargetDir = rayHit.clone().normalize();
        }
      }
    } else {
      zoomTargetDir = null;
      zoomTargetFlat = null;
    }
  }, { passive: false, capture: true });

  function clampFlatBounds() {
    const cx = THREE.MathUtils.clamp(controls.target.x, -FLAT_HALF_W, FLAT_HALF_W);
    const cy = THREE.MathUtils.clamp(controls.target.y, -FLAT_HALF_H, FLAT_HALF_H);
    const dx = cx - controls.target.x;
    const dy = cy - controls.target.y;
    controls.target.set(cx, cy, 0);
    camera.position.x += dx;
    camera.position.y += dy;
  }

  function updateInertialZoom(dt) {
    if (Math.abs(zoomVel) < 0.0012 || morphAnim) {
      zoomVel = 0;
      zoomTargetDir = null;
      zoomTargetFlat = null;
      return;
    }

    if (viewMode === "2d") {
      const z = camera.position.z;
      const nextZ = THREE.MathUtils.clamp(z * Math.exp(zoomVel * dt), MIN_2D_Z, MAX_2D_Z);

      if (zoomVel < 0 && zoomTargetFlat && nextZ < z) {
        const frac = 1 - nextZ / z;
        controls.target.x = THREE.MathUtils.lerp(controls.target.x, zoomTargetFlat.x, frac);
        controls.target.y = THREE.MathUtils.lerp(controls.target.y, zoomTargetFlat.y, frac);
      }

      camera.position.set(controls.target.x, controls.target.y, nextZ);
      clampFlatBounds();

      if ((nextZ <= MIN_2D_Z + 0.0005 && zoomVel < 0) ||
          (nextZ >= MAX_2D_Z - 0.0005 && zoomVel > 0)) {
        zoomVel *= 0.4;
      }
    } else {
      const dist = camera.position.length();
      const alt = Math.max(MIN_3D_DIST - 1.0, dist - 1.0);
      const nextAlt = THREE.MathUtils.clamp(
        alt * Math.exp(zoomVel * dt),
        MIN_3D_DIST - 1.0,
        MAX_3D_DIST - 1.0
      );

      const camDir = camera.position.clone().normalize();
      if (zoomVel < 0 && zoomTargetDir && nextAlt < alt) {
        const zoomInFrac = 1 - nextAlt / alt;
        const steer = Math.min(0.6, zoomInFrac * 1.15);
        camDir.lerp(zoomTargetDir, steer).normalize();
      }

      camera.position.copy(camDir.multiplyScalar(1.0 + nextAlt));

      if ((nextAlt <= MIN_3D_DIST - 1.0 + 0.0005 && zoomVel < 0) ||
          (nextAlt >= MAX_3D_DIST - 1.0 - 0.0005 && zoomVel > 0)) {
        zoomVel *= 0.4;
      }
    }

    zoomVel *= Math.exp(-5.4 * dt);
  }

  /* ================= 5. UI PIN, CONTROLLI HUD & CURSORE DRAG ================= */
  const rawArchivio = (typeof ARCHIVIO !== "undefined" ? ARCHIVIO : window.ARCHIVIO) || [];
  const ui = initGlobeUI({
    rawPins,
    archivio: rawArchivio,
    onUserInteract: stopAutoRotate,
    onFlyToCluster: (cluster) => {
      if (viewMode === "2d") {
        flyToLatLng(cluster.lat, cluster.lng, 1.65, Math.min(camera.position.z, 0.72));
      } else {
        flyToLatLng(cluster.lat, cluster.lng, Math.min(camera.position.length(), 1.65), 0.72);
      }
    },
    onZoomCluster: (cluster) => {
      if (viewMode === "2d") {
        const nextZ = Math.max(MIN_2D_Z + 0.02, camera.position.z * 0.42);
        flyToLatLng(cluster.lat, cluster.lng, 1.25, nextZ);
      } else {
        const curAlt = Math.max(0.08, camera.position.length() - 1.0);
        const nextDist = 1.0 + Math.max(0.08, curAlt * 0.36);
        flyToLatLng(cluster.lat, cluster.lng, nextDist, 0.28);
      }
    }
  });

  btn3D.addEventListener("click", () => setViewMode("3d"));
  btn2D.addEventListener("click", () => setViewMode("2d"));

  btnReset.addEventListener("click", () => {
    ui.closeCard();
    if (viewMode === "2d") {
      flyAnim = {
        mode: "2d",
        startTarget: controls.target.clone(),
        endTarget: new THREE.Vector3(0, 0.08, 0),
        startZ: camera.position.z,
        endZ: getDefaultFlatZ(),
        startTime: performance.now(),
        duration: reducedMotion ? 10 : 760
      };
    } else {
      flyToLatLng(47, 9, getDefault3DDist(), getDefaultFlatZ());
    }
  });

  btnBorders.addEventListener("click", () => {
    bordersEnabled = !bordersEnabled;
    btnBorders.classList.toggle("is-on", bordersEnabled);
  });

  btnSpin.addEventListener("click", () => {
    if (viewMode !== "3d") return;
    controls.autoRotate = !controls.autoRotate;
    btnSpin.classList.toggle("is-on", controls.autoRotate);
  });

  let downPt = { x: 0, y: 0 };
  canvas.addEventListener("pointerdown", (e) => {
    downPt = { x: e.clientX, y: e.clientY };
    stage.classList.add("is-dragging");
  });
  window.addEventListener("pointerup", () => stage.classList.remove("is-dragging"));
  window.addEventListener("pointercancel", () => stage.classList.remove("is-dragging"));

  canvas.addEventListener("pointerup", (e) => {
    if (Math.hypot(e.clientX - downPt.x, e.clientY - downPt.y) < 5 && ui.isCardOpen()) {
      ui.closeCard();
    }
  });

  let morphGlobe = null;

  async function initAtlas() {
    try {
      if (window.GiparcLoader) window.GiparcLoader.setProgress(54, "Atlante geografico...");
      const atlasTex = await loadAtlasTexture(renderer);
      if (window.GiparcLoader) window.GiparcLoader.setProgress(86, "Posizionamento pin...");
      morphGlobe = createMorphGlobe(atlasTex);
      scene.add(morphGlobe.mesh);
    } catch (err) {
      console.error("Errore caricamento atlante:", err);
    } finally {
      canvas.classList.add("is-ready");
      if (loaderEl) loaderEl.classList.add("is-hidden");
      if (window.GiparcLoader) window.GiparcLoader.hide(140);
    }
  }

  /* ================= 6. RENDER LOOP 60FPS ================= */
  let lastTime = performance.now();

  function animate() {
    requestAnimationFrame(animate);
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    if (document.hidden) return;

    updateMorphAnim(now);
    updateFlyAnim(now);
    updateInertialZoom(dt);

    if (!morphAnim) {
      if (viewMode === "3d") {
        const dist3D = camera.position.length();
        const zoomNorm = THREE.MathUtils.clamp((dist3D - MIN_3D_DIST) / (MAX_3D_DIST - MIN_3D_DIST), 0, 1);
        controls.rotateSpeed = 0.025 + Math.pow(zoomNorm, 1.55) * 0.58;
        controls.update();
      } else {
        const zNorm = THREE.MathUtils.clamp((camera.position.z - MIN_2D_Z) / (MAX_2D_Z - MIN_2D_Z), 0, 1);
        controls.panSpeed = 0.45 + zNorm * 0.75;
        controls.update();
        clampFlatBounds();
      }
    }

    const distFromTarget = camera.position.distanceTo(controls.target);
    const alt3D = Math.max(0.07, distFromTarget - 1.0);
    const alt2D = Math.max(0.07, distFromTarget / FLAT_SCALE);
    const effectiveAlt = THREE.MathUtils.lerp(alt3D, alt2D, morph);

    if (morphGlobe) {
      morphGlobe.updateLodAndBorders(effectiveAlt, dt, bordersEnabled, morph);
    }

    renderer.render(scene, camera);
    ui.project(camera, stage, morph, effectiveAlt);
  }

  function handleResize() {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  window.addEventListener("resize", handleResize);

  initAtlas();
  animate();
}
