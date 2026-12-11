/* ==========================================================================
   GIPARC — GLOBE MORPH SHADER & 5-LOD ENGINE (globe-shader.js)
   Mesh srotolabile 3D <-> 2D con 5 livelli LOD a scatto rapido,
   confini nazionali a 1 puntino e resa cartografica coerente in 3D e 2D.
   ========================================================================== */

import * as THREE from "three";
import { FLAT_SCALE } from "./globe-atlas.js";

export const LOD_ROWS = [210, 420, 840, 1680, 3360];

// Soglie su altitudine normalizzata (identica resa visiva sia in 3D che in 2D)
const LOD_DOWN = [1.35, 0.72, 0.36, 0.17];
const LOD_UP   = [1.46, 0.81, 0.43, 0.23];

export function createMorphGlobe(atlasTex) {
  // Griglia ad alta suddivisione: si chiude perfettamente in sfera (3D) e si apre in tavola 2:1 (2D)
  const geometry = new THREE.PlaneGeometry(1, 1, 144, 72);

  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    extensions: { derivatives: true },
    uniforms: {
      uAtlas: { value: atlasTex },
      uMorph: { value: 0.0 },
      uFlatScale: { value: FLAT_SCALE },
      uRowsA: { value: LOD_ROWS[0] },
      uRowsB: { value: LOD_ROWS[0] },
      uLodMix: { value: 0.0 },
      uBorderStrength: { value: 0.0 }
    },
    vertexShader: `
      uniform float uMorph;
      uniform float uFlatScale;

      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      const float PI = 3.141592653589793;

      void main() {
        vUv = uv;
        float lng = (uv.x - 0.5) * 2.0 * PI;
        float lat = (uv.y - 0.5) * PI;
        float t = clamp(uMorph, 0.0, 1.0);

        vec3 pos;
        vec3 nrm;

        if (t >= 0.9999) {
          pos = vec3(lng * uFlatScale, lat * uFlatScale, 0.0);
          nrm = vec3(0.0, 0.0, 1.0);
        } else {
          float k = max(0.0005, 1.0 - t);
          float aLat = lat * k;
          float aLng = lng * k;
          float r = mix(1.0, uFlatScale, t) / k;

          float cosALat = cos(aLat);
          float sinALat = sin(aLat);
          float sinALng = sin(aLng);
          float cosALng = cos(aLng);

          float sHalfLat = sin(aLat * 0.5);
          float sHalfLng = sin(aLng * 0.5);
          float zOffset = -2.0 * cosALat * (sHalfLng * sHalfLng) - 2.0 * (sHalfLat * sHalfLat);

          pos = vec3(
            r * cosALat * sinALng,
            r * sinALat,
            r * zOffset + (1.0 - t)
          );
          nrm = normalize(vec3(
            cosALat * sinALng,
            sinALat,
            cosALat * cosALng
          ));
        }

        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        vNormalView = normalize(normalMatrix * nrm);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform sampler2D uAtlas;
      uniform float uMorph;
      uniform float uRowsA;
      uniform float uRowsB;
      uniform float uLodMix;
      uniform float uBorderStrength;

      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      const float PI = 3.141592653589793;

      float checkCountryDiff(vec3 s0, vec3 sOther) {
        if (sOther.b <= 0.54) return 0.0;
        vec2 id0 = s0.rg / s0.b;
        vec2 id1 = sOther.rg / sOther.b;
        return max(abs(id0.x - id1.x), abs(id0.y - id1.y)) > 0.032 ? 1.0 : 0.0;
      }

      // Griglia sferica a spaziatura costante (vista 3D)
      vec2 evalSphericalLayer(vec2 uv, float rows) {
        float latNorm = clamp(uv.y, 0.0002, 0.9998);
        float lngNorm = fract(uv.x);
        float rowIdx = floor(latNorm * rows);
        float cellLat = ((rowIdx + 0.5) / rows - 0.5) * PI;
        float cosLat = max(0.06, cos(cellLat));

        float cols = max(8.0, floor(rows * 2.0 * cosLat + 0.5));
        float colIdx = floor(lngNorm * cols);

        vec2 uv0 = vec2((colIdx + 0.5) / cols, (rowIdx + 0.5) / rows);
        vec3 s0 = texture2D(uAtlas, uv0).rgb;
        if (s0.b < 0.48) return vec2(0.0, 0.0);

        float dy = fract(latNorm * rows) - 0.5;
        float dx = (fract(lngNorm * cols) - 0.5) * (2.0 * cosLat * rows / cols);
        float d = length(vec2(dx, dy));

        float isBorder = 0.0;
        if (uBorderStrength > 0.001 && s0.b > 0.54) {
          vec2 uvR = vec2(fract((colIdx + 1.5) / cols), uv0.y);
          isBorder = checkCountryDiff(s0, texture2D(uAtlas, uvR).rgb);
          if (isBorder < 0.5 && rowIdx + 1.0 < rows) {
            vec2 uvU = vec2(uv0.x, (rowIdx + 1.5) / rows);
            isBorder = checkCountryDiff(s0, texture2D(uAtlas, uvU).rgb);
          }
        }

        float pxStep = clamp(fwidth(latNorm * rows), 0.012, 0.30);
        float dotRad = mix(0.28, 0.31, isBorder * uBorderStrength);
        float circle = smoothstep(dotRad + pxStep * 0.65, dotRad - pxStep * 0.65, d);
        return vec2(circle, isBorder);
      }

      // Griglia cartesiana 2:1 perfettamente ortogonale (vista 2D)
      vec2 evalFlatLayer(vec2 uv, float rows) {
        float latNorm = clamp(uv.y, 0.0002, 0.9998);
        float lngNorm = clamp(uv.x, 0.0001, 0.9999);
        float cols = rows * 2.0;

        float rowIdx = floor(latNorm * rows);
        float colIdx = floor(lngNorm * cols);

        vec2 uv0 = vec2((colIdx + 0.5) / cols, (rowIdx + 0.5) / rows);
        vec3 s0 = texture2D(uAtlas, uv0).rgb;
        if (s0.b < 0.48) return vec2(0.0, 0.0);

        float dy = fract(latNorm * rows) - 0.5;
        float dx = fract(lngNorm * cols) - 0.5;
        float d = length(vec2(dx, dy));

        float isBorder = 0.0;
        if (uBorderStrength > 0.001 && s0.b > 0.54) {
          if (colIdx + 1.0 < cols) {
            vec2 uvR = vec2((colIdx + 1.5) / cols, uv0.y);
            isBorder = checkCountryDiff(s0, texture2D(uAtlas, uvR).rgb);
          }
          if (isBorder < 0.5 && rowIdx + 1.0 < rows) {
            vec2 uvU = vec2(uv0.x, (rowIdx + 1.5) / rows);
            isBorder = checkCountryDiff(s0, texture2D(uAtlas, uvU).rgb);
          }
        }

        float pxStep = clamp(fwidth(latNorm * rows), 0.012, 0.30);
        float dotRad = mix(0.28, 0.31, isBorder * uBorderStrength);
        float circle = smoothstep(dotRad + pxStep * 0.65, dotRad - pxStep * 0.65, d);
        return vec2(circle, isBorder);
      }

      vec2 sampleGrid(vec2 uv, float rows) {
        if (uMorph <= 0.001) return evalSphericalLayer(uv, rows);
        if (uMorph >= 0.999) return evalFlatLayer(uv, rows);
        float gridMix = smoothstep(0.22, 0.78, uMorph);
        vec2 sph = evalSphericalLayer(uv, rows);
        vec2 flt = evalFlatLayer(uv, rows);
        return mix(sph, flt, gridMix);
      }

      void main() {
        // Retro pulito carta opaca visibile solo durante lo svolgimento laterale
        if (!gl_FrontFacing) {
          gl_FragColor = vec4(0.91, 0.915, 0.92, 1.0);
          return;
        }

        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewPos);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);

        // 1. Base superficie: sfera 3D luminosa -> tavola cartografica bianca 2D
        vec3 lightDir = normalize(vec3(-0.32, 0.55, 0.77));
        float diff = clamp(dot(N, lightDir) * 0.5 + 0.5, 0.0, 1.0);
        float softRim = pow(1.0 - ndotv, 2.9);
        float crispEdge = smoothstep(0.10, 0.012, ndotv);

        vec3 sphereCol = mix(vec3(0.955, 0.960, 0.966), vec3(1.0, 1.0, 1.0), diff);
        sphereCol = mix(sphereCol, vec3(0.84, 0.855, 0.88), softRim * 0.62);
        sphereCol = mix(sphereCol, vec3(0.55, 0.58, 0.62), crispEdge * 0.88);

        vec3 flatCol = vec3(0.992, 0.992, 0.990);
        vec3 oceanCol = mix(sphereCol, flatCol, smoothstep(0.0, 0.85, uMorph));

        // 2. Reticolo geografico leggerissimo ogni 30°
        float latDeg = (vUv.y - 0.5) * 180.0;
        float lngDeg = (vUv.x - 0.5) * 360.0;
        float gLat = abs(fract(latDeg / 30.0 + 0.5) - 0.5);
        float gLng = abs(fract(lngDeg / 30.0 + 0.5) - 0.5);
        float fwLat = max(fwidth(latDeg / 30.0), 0.002);
        float fwLng = max(fwidth(lngDeg / 30.0), 0.002);
        float poleFade = mix(smoothstep(82.0, 72.0, abs(latDeg)), 1.0, uMorph);
        float grat = max(
          1.0 - smoothstep(0.0, fwLat * 1.15, gLat),
          (1.0 - smoothstep(0.0, fwLng * 1.15, gLng)) * poleFade
        );
        float gratVis = mix(smoothstep(0.06, 0.26, ndotv), 1.0, uMorph);
        oceanCol = mix(oceanCol, vec3(0.76, 0.78, 0.81), grat * 0.22 * gratVis);

        // 3. Matrice puntini 5-LOD (un solo livello a riposo, crossfade 0.18s allo scatto)
        vec2 dots = sampleGrid(vUv, uRowsA);
        if (uLodMix > 0.001) {
          vec2 dotsB = sampleGrid(vUv, uRowsB);
          dots = mix(dots, dotsB, uLodMix);
        }

        float dotAlpha = dots.x;
        float borderFlag = dots.y;
        float bs = uBorderStrength;

        vec3 landDotCol = mix(vec3(0.32, 0.34, 0.38), vec3(0.49, 0.52, 0.56), bs * 0.78);
        vec3 borderDotCol = vec3(0.09, 0.10, 0.13);
        vec3 dotCol = mix(landDotCol, borderDotCol, borderFlag * bs);

        float limbFade = mix(smoothstep(0.02, 0.18, ndotv), 1.0, uMorph);
        float finalDot = clamp(dotAlpha * mix(0.92, 1.0, borderFlag * bs) * limbFade, 0.0, 1.0);

        vec3 finalCol = mix(oceanCol, dotCol, finalDot);

        // 4. Filetto perimetrale sottile e nitido sulla tavola 2D
        if (uMorph > 0.01) {
          float distX = min(vUv.x, 1.0 - vUv.x);
          float distY = min(vUv.y, 1.0 - vUv.y);
          float borderX = 1.0 - smoothstep(0.0, max(fwidth(vUv.x), 0.0003) * 1.45, distX);
          float borderY = 1.0 - smoothstep(0.0, max(fwidth(vUv.y), 0.0003) * 1.45, distY);
          float frame = max(borderX, borderY) * smoothstep(0.25, 0.95, uMorph);
          finalCol = mix(finalCol, vec3(0.45, 0.48, 0.52), frame * 0.85);
        }

        gl_FragColor = vec4(finalCol, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(geometry, material);
  // Evita frustum culling errato durante lo svolgimento o allo zoom spinto in 2D
  mesh.frustumCulled = false;

  let activeLod = 0;
  let prevLod = 0;
  let lodBlend = 1.0;

  function updateLodAndBorders(effectiveAlt, dt, bordersEnabled, morph) {
    material.uniforms.uMorph.value = morph;

    let targetLod = activeLod;
    while (targetLod < LOD_ROWS.length - 1 && effectiveAlt < LOD_DOWN[targetLod]) targetLod++;
    while (targetLod > 0 && effectiveAlt > LOD_UP[targetLod - 1]) targetLod--;

    if (targetLod !== activeLod) {
      prevLod = activeLod;
      activeLod = targetLod;
      lodBlend = 0.0;
    }

    if (lodBlend < 1.0) {
      lodBlend = Math.min(1.0, lodBlend + dt / 0.18);
      const eased = lodBlend * lodBlend * (3.0 - 2.0 * lodBlend);
      material.uniforms.uRowsA.value = LOD_ROWS[prevLod];
      material.uniforms.uRowsB.value = LOD_ROWS[activeLod];
      material.uniforms.uLodMix.value = eased;
    } else {
      material.uniforms.uRowsA.value = LOD_ROWS[activeLod];
      material.uniforms.uLodMix.value = 0.0;
    }

    // Confini a 1 puntino dallo zoom medio sull'Europa (effectiveAlt 1.02 -> 0.60)
    const borderFactor = bordersEnabled
      ? THREE.MathUtils.smoothstep(1.02 - effectiveAlt, 0.0, 0.42)
      : 0.0;
    material.uniforms.uBorderStrength.value = borderFactor;
  }

  return { mesh, material, updateLodAndBorders };
}
