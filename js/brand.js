/* ==========================================================================
   GIP-ARC — SORGENTE UNICA WORDMARK SVG (SITO + MAPPAMONDO + ADMIN)
   ========================================================================== */

(function (global) {
  "use strict";

  const WORDMARK_SVG = `
    <svg class="giparc-logo" viewBox="0 -2 442 104" fill="currentColor" aria-hidden="true">
      <g class="giparc-letter">
        <path d="M 73 30 C 71 11, 57 0, 38 0 C 14 0, 0 15, 0 40 L 0 60 C 0 85, 14 100, 38 100 C 60 100, 74 87, 74 63 L 74 46 L 38 46 L 38 63 L 55 63 L 55 66 C 55 77, 48 83, 38 83 C 25 83, 19 74, 19 60 L 19 40 C 19 26, 25 17, 38 17 C 48 17, 54 22, 55 30 Z"/>
      </g>
      <g class="giparc-letter">
        <path d="M 77.5 0 H 96.5 V 100 H 77.5 Z"/>
      </g>
      <g class="giparc-letter">
        <path fill-rule="evenodd" d="M 100 0 H 136 C 155 0, 165 11, 165 30 C 165 49, 155 60, 136 60 H 127 C 121 60, 119 63, 119 69 V 100 H 100 Z M 119 17 H 134 C 142 17, 146 22, 146 30 C 146 38, 142 43, 134 43 H 119 Z"/>
      </g>
      <g class="giparc-letter">
        <path d="M 174 43 H 208 V 60 H 174 Z"/>
      </g>
      <g class="giparc-letter">
        <path fill-rule="evenodd" d="M 240 0 H 266 L 294 100 H 274 L 269 82 H 237 L 232 100 H 212 Z M 242 65 L 249.5 38 C 251.5 29, 254.5 29, 256.5 38 L 264 65 Z"/>
      </g>
      <g class="giparc-letter">
        <path fill-rule="evenodd" d="M 294 0 H 330 C 349 0, 359 10, 359 29 C 359 44, 352 54, 340 57 L 366 100 H 344 L 322 61 C 320 58, 318 57, 315 58 C 313 59, 313 62, 313 67 V 100 H 294 Z M 313 17 H 328 C 336 17, 340 21, 340 29 C 340 37, 336 42, 328 42 H 313 Z"/>
      </g>
      <g class="giparc-letter">
        <path d="M 440 32 C 438 12, 424 0, 404 0 C 380 0, 366 15, 366 40 V 60 C 366 85, 380 100, 404 100 C 424 100, 438 88, 440 68 H 421 C 420 77, 414 83, 404 83 C 391 83, 385 74, 385 60 V 40 C 385 26, 391 17, 404 17 C 414 17, 420 23, 421 32 Z"/>
      </g>
    </svg>
  `;

  function mount(target) {
    const el = typeof target === "string" ? document.getElementById(target) : target;
    if (el) el.innerHTML = WORDMARK_SVG;
  }

  global.GIPARC_BRAND = {
    svg: WORDMARK_SVG,
    mount
  };
})(window);
