/* ==========================================================================
   MOTORE DI TRADUZIONE MULTILINGUA ON-DEMAND CON CONSENSO ESPLICITO (GDPR 100%)
   - Il sito parte sempre in italiano (IT) senza chiamate esterne ne cookie.
   - Alla scelta di una lingua diversa dall'italiano mostra un modale pulito
     con il Geko vettoriale e un biscotto animato, chiedendo consenso esplicito.
   - Il consenso vive solo in sessionStorage e si revoca tornando a Italiano.
   ========================================================================== */

(function () {
  "use strict";

  var LANGUAGES = [
    { code: "it", label: "Italiano", short: "IT" },
    { code: "en", label: "English", short: "EN" },
    { code: "fr", label: "Français", short: "FR" },
    { code: "pt", label: "Português", short: "PT" },
    { code: "es", label: "Español", short: "ES" },
    { code: "de", label: "Deutsch", short: "DE" },
    { code: "nl", label: "Nederlands", short: "NL" },
    { code: "sv", label: "Svenska", short: "SV" },
    { code: "ja", label: "日本語", short: "JA" },
    { code: "zh-CN", label: "中文", short: "ZH" }
  ];

  var CONSENT_KEY = "giparc_gt_consent";
  var LANG_KEY = "giparc_gt_lang";

  // Rimuovi eventuale vecchio localStorage legacy cosi ogni nuova visita parte sempre in IT
  try { localStorage.removeItem("site_lang"); } catch (_) {}

  function hasSessionConsent() {
    try { return sessionStorage.getItem(CONSENT_KEY) === "1"; } catch (_) { return false; }
  }

  function getStoredSessionLang() {
    if (!hasSessionConsent()) return "it";
    try {
      var saved = sessionStorage.getItem(LANG_KEY) || "it";
      return LANGUAGES.some(function (l) { return l.code === saved; }) ? saved : "it";
    } catch (_) {
      return "it";
    }
  }

  var currentLang = getStoredSessionLang();
  var gtScriptRequested = false;
  var consentModalEl = null;
  var pendingLang = null;
  var isPreviewMode = false;

  function injectStyles() {
    if (!document.getElementById("gt-consent-css")) {
      var st = document.createElement("style");
      st.id = "gt-consent-css";
      st.textContent = `
        #lang-menu {
          max-height: min(320px, 65vh);
          overflow-y: auto;
        }
        .gtc-modal {
          position: fixed;
          inset: 0;
          z-index: 2600;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          background: rgba(12, 12, 12, 0.44);
          backdrop-filter: blur(6px);
          -webkit-backdrop-filter: blur(6px);
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.2s ease;
        }
        .gtc-modal.is-open {
          opacity: 1;
          pointer-events: auto;
        }
        .gtc-card {
          width: min(460px, 100%);
          background: #ffffff;
          color: #0f0f0f;
          border: 1px solid rgba(15, 15, 15, 0.1);
          border-radius: 20px;
          box-shadow: 0 24px 64px rgba(0, 0, 0, 0.18);
          padding: 24px 24px 22px;
          transform: translateY(10px) scale(0.98);
          transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
          font-family: "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif;
        }
        .gtc-modal.is-open .gtc-card {
          transform: translateY(0) scale(1);
        }
        .gtc-hero {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 14px 16px;
          margin-bottom: 16px;
          background: #f8f7f3;
          border: 1px solid #eceae2;
          border-radius: 14px;
        }
        .gtc-geko-wrap {
          flex-shrink: 0;
          width: 78px;
          height: 78px;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
        }
        .gtc-geko-svg {
          width: 78px;
          height: 78px;
          overflow: visible;
        }
        .gtc-geko-body {
          transform-origin: 38px 46px;
          animation: gtcGekoBreathe 2.6s ease-in-out infinite;
        }
        .gtc-geko-tail {
          transform-origin: 24px 52px;
          animation: gtcTailWag 2.2s ease-in-out infinite;
        }
        .gtc-geko-arm-cookie {
          transform-origin: 48px 40px;
          animation: gtcCookieWave 1.5s ease-in-out infinite;
        }
        .gtc-cookie-spark {
          animation: gtcSparkPulse 1.5s ease-in-out infinite;
        }
        @keyframes gtcGekoBreathe {
          0%, 100% { transform: translateY(0) rotate(0deg); }
          50% { transform: translateY(-1.6px) rotate(-1.5deg); }
        }
        @keyframes gtcTailWag {
          0%, 100% { transform: rotate(0deg); }
          50% { transform: rotate(9deg); }
        }
        @keyframes gtcCookieWave {
          0%, 100% { transform: rotate(-6deg) translateY(0); }
          45% { transform: rotate(12deg) translateY(-2px); }
          70% { transform: rotate(4deg) translateY(-0.5px); }
        }
        @keyframes gtcSparkPulse {
          0%, 100% { opacity: 0.35; transform: scale(0.9); }
          50% { opacity: 1; transform: scale(1.12); }
        }
        .gtc-hero-copy {
          min-width: 0;
        }
        .gtc-kicker {
          font-family: "IBM Plex Mono", monospace;
          font-size: 0.68rem;
          font-weight: 600;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          color: #666660;
          margin-bottom: 4px;
        }
        .gtc-title {
          font-size: 1.04rem;
          font-weight: 700;
          letter-spacing: -0.02em;
          line-height: 1.25;
          margin: 0;
          color: #0f0f0f;
        }
        .gtc-text {
          font-size: 0.88rem;
          line-height: 1.58;
          color: #2f2f2b;
          margin: 0 0 12px;
        }
        .gtc-note {
          font-size: 0.8rem;
          line-height: 1.48;
          color: #5b5b55;
          background: #fafaf8;
          border: 1px solid #ecece6;
          border-radius: 10px;
          padding: 9px 11px;
          margin-bottom: 18px;
        }
        .gtc-actions {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 10px;
        }
        .gtc-btn-cancel {
          appearance: none;
          border: 1px solid #d2d2cc;
          background: #ffffff;
          color: #222220;
          font-family: inherit;
          font-size: 0.84rem;
          font-weight: 600;
          padding: 10px 15px;
          border-radius: 10px;
          cursor: pointer;
          transition: border-color 0.15s, background 0.15s;
        }
        .gtc-btn-cancel:hover {
          border-color: #0f0f0f;
          background: #f6f6f2;
        }
        .gtc-btn-accept {
          appearance: none;
          border: 1px solid #0f0f0f;
          background: #0f0f0f;
          color: #ffffff;
          font-family: inherit;
          font-size: 0.84rem;
          font-weight: 600;
          padding: 10px 16px;
          border-radius: 10px;
          cursor: pointer;
          transition: opacity 0.15s, transform 0.12s;
        }
        .gtc-btn-accept:hover {
          opacity: 0.88;
        }
        .gtc-btn-accept:active {
          transform: scale(0.98);
        }
        @media (max-width: 520px) {
          .gtc-card { padding: 20px 18px 18px; }
          .gtc-hero { gap: 12px; padding: 12px; }
          .gtc-geko-wrap, .gtc-geko-svg { width: 66px; height: 66px; }
          .gtc-actions { flex-direction: column-reverse; align-items: stretch; }
          .gtc-btn-cancel, .gtc-btn-accept { width: 100%; min-height: 42px; text-align: center; }
        }
      `;
      document.head.appendChild(st);
    }
  }

  function injectHideCSS() {
    if (document.getElementById("gt-clean-css")) return;
    var style = document.createElement("style");
    style.id = "gt-clean-css";
    style.textContent = `
      .goog-te-banner-frame,
      .goog-te-balloon-frame,
      #goog-gt-tt,
      .goog-te-spinner-pos,
      .VIpgJd-ZVi9od-aZ2wEe-wOHMyf,
      .VIpgJd-ZVi9od-aZ2wEe-OiiCO,
      .VIpgJd-ZVi9od-ORHb-OEVmcd,
      .VIpgJd-ZVi9od-l4eHX-hSRGPd,
      .VIpgJd-yAWNEb-L7lbkb,
      .skiptranslate > iframe,
      iframe.skiptranslate {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
        pointer-events: none !important;
      }
      body {
        top: 0 !important;
        position: static !important;
      }
      font[style] {
        background-color: transparent !important;
        box-shadow: none !important;
      }
      .goog-text-highlight {
        background: transparent !important;
        box-shadow: none !important;
      }
      #google_translate_element {
        position: fixed;
        bottom: -9999px;
        left: -9999px;
        opacity: 0;
        pointer-events: none;
      }
    `;
    document.head.appendChild(style);
  }

  function buildGekoCookieSVG() {
    return `
      <svg class="gtc-geko-svg" viewBox="0 0 88 88" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="42" cy="75" rx="22" ry="4.5" fill="rgba(15,15,15,0.08)"/>
        <g class="gtc-geko-tail">
          <path d="M27 56 C16 61, 9 53, 13 44 C15 39, 19 41, 18 46" stroke="#141414" stroke-width="5.2" stroke-linecap="round" fill="none"/>
        </g>
        <g class="gtc-geko-body">
          <!-- Zampe posteriori -->
          <path d="M29 58 L23 68 M23 68 L18 67 M23 68 L22 72 M23 68 L27 71" stroke="#141414" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M44 60 L48 69 M48 69 L44 72 M48 69 L50 73 M48 69 L53 70" stroke="#141414" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
          <!-- Zampa anteriore sinistra -->
          <path d="M28 45 L19 50 M19 50 L15 48 M19 50 L17 54" stroke="#141414" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
          <!-- Corpo Geko -->
          <path d="M27 57 C25 46, 29 33, 37 26 C44 21, 52 25, 51 34 C50 43, 47 54, 42 60 C37 64, 29 63, 27 57 Z" fill="#161616"/>
          <!-- Dorso chiaro minimal -->
          <ellipse cx="38" cy="45" rx="4.2" ry="7.5" transform="rotate(14 38 45)" fill="#2d2d2a"/>
          <!-- Occhi espressivi -->
          <circle cx="38.5" cy="27.5" r="3.6" fill="#ffffff"/>
          <circle cx="39.3" cy="27.2" r="1.9" fill="#0f0f0f"/>
          <circle cx="46.2" cy="29.8" r="3.4" fill="#ffffff"/>
          <circle cx="46.9" cy="29.5" r="1.8" fill="#0f0f0f"/>
          <!-- Sorriso piccolo -->
          <path d="M41 34.5 Q44 36.6 46.8 35" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" fill="none"/>
        </g>
        <!-- Zampa destra con biscotto animato -->
        <g class="gtc-geko-arm-cookie">
          <path d="M48 41 L61 35" stroke="#141414" stroke-width="3.5" stroke-linecap="round"/>
          <!-- Biscotto -->
          <circle cx="67" cy="30" r="11.5" fill="#e5b371" stroke="#141414" stroke-width="2.1"/>
          <circle cx="67" cy="30" r="8.6" fill="#efc384"/>
          <!-- Gocce di cioccolato -->
          <circle cx="63.5" cy="26.5" r="1.6" fill="#3a2414"/>
          <circle cx="70.8" cy="27.4" r="1.5" fill="#3a2414"/>
          <circle cx="66.2" cy="32.4" r="1.7" fill="#3a2414"/>
          <circle cx="71.2" cy="33.2" r="1.2" fill="#3a2414"/>
          <circle cx="62.4" cy="32.8" r="1.1" fill="#3a2414"/>
          <!-- Piccole dita del Geko sul bordo del biscotto -->
          <path d="M58.5 34.5 L61.5 32.5 M59.5 36.8 L63 35.4" stroke="#141414" stroke-width="2.2" stroke-linecap="round"/>
          <!-- Scintilla minima -->
          <g class="gtc-cookie-spark" stroke="#141414" stroke-width="1.6" stroke-linecap="round">
            <line x1="75" y1="14" x2="77.5" y2="11.5"/>
            <line x1="80.5" y1="19.5" x2="83.5" y2="18.8"/>
          </g>
        </g>
      </svg>
    `;
  }

  function ensureConsentModal() {
    if (consentModalEl && document.body.contains(consentModalEl)) return consentModalEl;
    injectStyles();

    consentModalEl = document.createElement("div");
    consentModalEl.className = "gtc-modal notranslate";
    consentModalEl.id = "giparc-gt-consent-modal";
    consentModalEl.setAttribute("role", "dialog");
    consentModalEl.setAttribute("aria-modal", "true");
    consentModalEl.setAttribute("aria-labelledby", "gtc-title");
    consentModalEl.innerHTML = `
      <div class="gtc-card">
        <div class="gtc-hero">
          <div class="gtc-geko-wrap">${buildGekoCookieSVG()}</div>
          <div class="gtc-hero-copy">
            <div class="gtc-kicker">Traduzione esterna · GDPR</div>
            <h2 class="gtc-title" id="gtc-title">Vuoi tradurre il sito in <span id="gtc-target-lang">English</span>?</h2>
          </div>
        </div>
        <p class="gtc-text">
          La traduzione si appoggia al servizio esterno <strong>Google Translate</strong>. Proseguendo, il browser si collegherà ai server di Google trasmettendo il tuo indirizzo IP e attivando il cookie tecnico di traduzione.
        </p>
        <div class="gtc-note" id="gtc-note">
          Il consenso vale solo per questa visita. Puoi tornare all'italiano in qualsiasi momento dal selettore lingua per revocarlo e rimuovere il cookie.
        </div>
        <div class="gtc-actions">
          <button type="button" class="gtc-btn-cancel" id="gtc-cancel-btn">Annulla</button>
          <button type="button" class="gtc-btn-accept" id="gtc-accept-btn">Accetta e traduci</button>
        </div>
      </div>
    `;
    document.body.appendChild(consentModalEl);

    consentModalEl.addEventListener("click", function (e) {
      if (e.target === consentModalEl) closeConsentModal();
    });

    var cancelBtn = consentModalEl.querySelector("#gtc-cancel-btn");
    var acceptBtn = consentModalEl.querySelector("#gtc-accept-btn");

    cancelBtn.addEventListener("click", function () {
      closeConsentModal();
    });

    acceptBtn.addEventListener("click", function () {
      var target = pendingLang;
      var preview = isPreviewMode;
      closeConsentModal();
      if (preview) return;
      if (target && target !== "it") {
        try {
          sessionStorage.setItem(CONSENT_KEY, "1");
          sessionStorage.setItem(LANG_KEY, target);
        } catch (_) {}
        applyLanguage(target);
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && consentModalEl && consentModalEl.classList.contains("is-open")) {
        closeConsentModal();
      }
    });

    return consentModalEl;
  }

  function openConsentModal(langCode, previewOnly) {
    var modal = ensureConsentModal();
    var langObj = LANGUAGES.find(function (l) { return l.code === langCode; }) || LANGUAGES[1];
    pendingLang = langObj.code;
    isPreviewMode = Boolean(previewOnly);

    var targetSpan = modal.querySelector("#gtc-target-lang");
    if (targetSpan) targetSpan.textContent = langObj.label;

    var acceptBtn = modal.querySelector("#gtc-accept-btn");
    if (acceptBtn) {
      acceptBtn.textContent = isPreviewMode ? "Chiudi anteprima" : "Accetta e traduci";
    }

    modal.classList.add("is-open");
  }

  function closeConsentModal() {
    pendingLang = null;
    isPreviewMode = false;
    if (consentModalEl) consentModalEl.classList.remove("is-open");
  }

  function clearGoogTransCookies() {
    var host = location.hostname;
    var exp = "expires=Thu, 01 Jan 1970 00:00:00 UTC;";
    document.cookie = "googtrans=; " + exp + " path=/;";
    if (host && host !== "localhost") {
      document.cookie = "googtrans=; " + exp + " path=/; domain=" + host + ";";
      document.cookie = "googtrans=; " + exp + " path=/; domain=." + host + ";";
      var parts = host.split(".");
      if (parts.length >= 2) {
        var rootDomain = "." + parts.slice(-2).join(".");
        document.cookie = "googtrans=; " + exp + " path=/; domain=" + rootDomain + ";";
      }
    }
  }

  function setGoogTransCookie(langCode) {
    if (langCode === "it") {
      clearGoogTransCookies();
      return;
    }
    var val = "/it/" + langCode;
    var host = location.hostname;
    document.cookie = "googtrans=" + val + "; path=/; SameSite=Lax";
    if (host && host !== "localhost") {
      document.cookie = "googtrans=" + val + "; path=/; domain=" + host + "; SameSite=Lax";
      var parts = host.split(".");
      if (parts.length >= 2) {
        var rootDomain = "." + parts.slice(-2).join(".");
        document.cookie = "googtrans=" + val + "; path=/; domain=" + rootDomain + "; SameSite=Lax";
      }
    }
  }

  function ensureGoogleTranslateLoaded(targetLang) {
    if (targetLang === "it" || !hasSessionConsent()) return;
    injectHideCSS();

    if (window.google && window.google.translate && document.querySelector(".goog-te-combo")) {
      triggerCombo(targetLang);
      return;
    }

    if (!document.getElementById("google_translate_element")) {
      var holder = document.createElement("div");
      holder.id = "google_translate_element";
      holder.className = "notranslate";
      document.body.appendChild(holder);
    }

    window.googleTranslateElementInit = function () {
      if (!window.google || !window.google.translate) return;
      new window.google.translate.TranslateElement(
        {
          pageLanguage: "it",
          includedLanguages: LANGUAGES.map(function (l) { return l.code; }).join(","),
          autoDisplay: false
        },
        "google_translate_element"
      );
      if (currentLang !== "it") {
        setTimeout(function () { triggerCombo(currentLang); }, 280);
      }
    };

    if (!gtScriptRequested) {
      gtScriptRequested = true;
      var s = document.createElement("script");
      s.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
      s.async = true;
      document.head.appendChild(s);
    } else {
      setTimeout(function () { triggerCombo(targetLang); }, 350);
    }
  }

  function triggerCombo(langCode, attempt) {
    var tries = attempt || 0;
    var combo = document.querySelector(".goog-te-combo");
    if (!combo) {
      if (tries < 24) setTimeout(function () { triggerCombo(langCode, tries + 1); }, 220);
      return;
    }
    if (combo.value !== langCode) {
      combo.value = langCode;
    }
    combo.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function applyLanguage(langCode) {
    var prev = currentLang;
    currentLang = langCode;
    if (langCode === "it") {
      try {
        sessionStorage.removeItem(CONSENT_KEY);
        sessionStorage.removeItem(LANG_KEY);
        localStorage.removeItem("site_lang");
      } catch (_) {}
      clearGoogTransCookies();
      updateUI();
      if (prev !== "it" || gtScriptRequested) {
        location.reload();
      }
      return;
    }

    try { sessionStorage.setItem(LANG_KEY, langCode); } catch (_) {}
    setGoogTransCookie(langCode);
    updateUI();
    ensureGoogleTranslateLoaded(langCode);
  }

  function setLanguage(langCode) {
    if (!LANGUAGES.some(function (l) { return l.code === langCode; })) return;
    if (langCode === "it") {
      applyLanguage("it");
      return;
    }
    if (!hasSessionConsent()) {
      openConsentModal(langCode, false);
      return;
    }
    applyLanguage(langCode);
  }

  function updateUI() {
    var btn = document.getElementById("lang-toggle");
    var menu = document.getElementById("lang-menu");
    var activeObj = LANGUAGES.find(function (l) { return l.code === currentLang; }) || LANGUAGES[0];

    if (btn) {
      btn.innerHTML = `<span>${activeObj.short}</span><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>`;
    }

    if (menu) {
      menu.querySelectorAll(".lang-option").forEach(function (opt) {
        opt.classList.toggle("active", opt.dataset.lang === currentLang);
      });
    }
  }

  function init() {
    injectStyles();

    if (currentLang === "it" || !hasSessionConsent()) {
      currentLang = "it";
      clearGoogTransCookies();
    } else {
      setGoogTransCookie(currentLang);
    }

    var btn = document.getElementById("lang-toggle");
    var menu = document.getElementById("lang-menu");

    if (menu) {
      menu.classList.add("notranslate");
      menu.innerHTML = LANGUAGES.map(function (l) {
        return `
          <button type="button" class="lang-option ${l.code === currentLang ? "active" : ""}" data-lang="${l.code}">
            <span>${l.label}</span>
            <span style="font-family:'IBM Plex Mono',monospace;font-size:0.72rem;opacity:0.7;">${l.short}</span>
          </button>
        `;
      }).join("");

      menu.querySelectorAll(".lang-option").forEach(function (opt) {
        opt.addEventListener("click", function (e) {
          e.stopPropagation();
          menu.classList.remove("open");
          if (btn) btn.setAttribute("aria-expanded", "false");
          setLanguage(opt.dataset.lang);
        });
      });
    }

    if (btn && menu) {
      btn.classList.add("notranslate");
      btn.setAttribute("aria-haspopup", "menu");
      btn.setAttribute("aria-expanded", "false");
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        var isOpen = menu.classList.toggle("open");
        btn.setAttribute("aria-expanded", String(isOpen));
      });
      document.addEventListener("click", function () {
        menu.classList.remove("open");
        btn.setAttribute("aria-expanded", "false");
      });
    }

    updateUI();

    // Carica Google Translate SOLO se l'utente ha gia dato consenso in questa sessione
    if (currentLang !== "it" && hasSessionConsent()) {
      ensureGoogleTranslateLoaded(currentLang);
    }
  }

  window.SiteTranslator = {
    init: init,
    setLanguage: setLanguage,
    getLanguage: function () { return currentLang; },
    hasConsent: hasSessionConsent,
    openConsentPreview: function (langCode) { openConsentModal(langCode || "en", true); },
    buildGekoCookieSVG: buildGekoCookieSVG,
    languages: LANGUAGES
  };
})();
