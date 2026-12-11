/* ==========================================================================
   GIP-ARC — GLOBE ATLAS & MORPH MATH (js/globe/globe-atlas.js)
   Carica countries-50m con d3-geo, genera la texture Country-ID (4096x2048)
   ed esporta la proiezione condivisa dello svolgimento continuo 3D <-> 2D.
   ========================================================================== */

import * as THREE from "three";
import * as topojson from "https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/+esm";
import { geoEquirectangular, geoPath } from "https://cdn.jsdelivr.net/npm/d3-geo@3.1.0/+esm";

export const FLAT_SCALE = 0.64;
export const FLAT_HALF_W = Math.PI * FLAT_SCALE;
export const FLAT_HALF_H = (Math.PI * 0.5) * FLAT_SCALE;

export function latLngToMorph(latDeg, lngDeg, morph = 0, elevation = 0) {
  const lat = THREE.MathUtils.degToRad(latDeg);
  const lng = THREE.MathUtils.degToRad(lngDeg);
  const t = THREE.MathUtils.clamp(morph, 0, 1);

  if (t >= 0.9999) {
    const position = new THREE.Vector3(lng * FLAT_SCALE, lat * FLAT_SCALE, elevation);
    const normal = new THREE.Vector3(0, 0, 1);
    return { position, normal };
  }

  const k = Math.max(0.0005, 1.0 - t);
  const aLat = lat * k;
  const aLng = lng * k;
  const r = THREE.MathUtils.lerp(1.0, FLAT_SCALE, t) / k;

  const cosALat = Math.cos(aLat);
  const sinALat = Math.sin(aLat);
  const sinALng = Math.sin(aLng);
  const cosALng = Math.cos(aLng);

  const sHalfLat = Math.sin(aLat * 0.5);
  const sHalfLng = Math.sin(aLng * 0.5);
  const zOffset = -2.0 * cosALat * (sHalfLng * sHalfLng) - 2.0 * (sHalfLat * sHalfLat);

  const normal = new THREE.Vector3(
    cosALat * sinALng,
    sinALat,
    cosALat * cosALng
  ).normalize();

  const position = new THREE.Vector3(
    r * cosALat * sinALng + normal.x * elevation,
    r * sinALat + normal.y * elevation,
    r * zOffset + (1.0 - t) + normal.z * elevation
  );

  return { position, normal };
}

export function latLngToSphereDir(latDeg, lngDeg) {
  const lat = THREE.MathUtils.degToRad(latDeg);
  const lng = THREE.MathUtils.degToRad(lngDeg);
  return new THREE.Vector3(
    Math.cos(lat) * Math.sin(lng),
    Math.sin(lat),
    Math.cos(lat) * Math.cos(lng)
  ).normalize();
}

export function flatXYToLatLng(x, y) {
  const lngRad = THREE.MathUtils.clamp(x / FLAT_SCALE, -Math.PI, Math.PI);
  const latRad = THREE.MathUtils.clamp(y / FLAT_SCALE, -Math.PI * 0.5, Math.PI * 0.5);
  return {
    lat: THREE.MathUtils.radToDeg(latRad),
    lng: THREE.MathUtils.radToDeg(lngRad)
  };
}

export async function loadAtlasTexture(renderer) {
  let res = await fetch("https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json");
  if (!res.ok) {
    res = await fetch("https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json");
  }
  const topology = await res.json();

  const maxTex = renderer.capabilities.maxTextureSize || 2048;
  const W = maxTex >= 4096 ? 4096 : 2048;
  const H = W / 2;

  const off = document.createElement("canvas");
  off.width = W;
  off.height = H;
  const ctx = off.getContext("2d");

  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, W, H);

  const projection = geoEquirectangular()
    .translate([W / 2, H / 2])
    .scale(W / (2 * Math.PI));
  const path = geoPath(projection, ctx);

  const countries = topojson.feature(topology, topology.objects.countries).features;
  countries.forEach((feat, i) => {
    const id = (i * 73 + 1) % 256;
    const r = 15 + (id % 16) * 16;
    const g = 15 + Math.floor(id / 16) * 16;
    ctx.fillStyle = `rgb(${r},${g},255)`;
    ctx.beginPath();
    path(feat);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(off);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}
