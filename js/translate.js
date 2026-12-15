/* ==========================================================================
   MOTORE DI TRADUZIONE AUTOMATICA MULTILINGUA
   (IT, EN, FR, PT, ES, DE, NL, SV, JA, ZH)
   ========================================================================== */

(function () {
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

  let currentLang = localStorage.getItem("site_lang") || "it";
  if (!LANGUAGES.some(l => l.code === currentLang)) currentLang = "it";

  // Nasconde barra superiore, tooltip e spinner colorato di Google Translate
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
      #lang-menu {
        max-height: min(320px, 65vh);
        overflow-y: auto;
      }
    `;
    document.head.appendChild(style);
  }

  function setGoogTransCookie(langCode) {
    var val = langCode === "it" ? "" : `/it/${langCode}`;
    var host = location.hostname;
    var expires = langCode === "it"
      ? "expires=Thu, 01 Jan 1970 00:00:00 UTC;"
      : "";

    document.cookie = `googtrans=${val}; ${expires} path=/;`;
    if (host && host !== "localhost") {
      document.cookie = `googtrans=${val}; ${expires} path=/; domain=${host};`;
      var parts = host.split(".");
      if (parts.length >= 2) {
        var rootDomain = "." + parts.slice(-2).join(".");
        document.cookie = `googtrans=${val}; ${expires} path=/; domain=${rootDomain};`;
      }
    }
  }

  function loadGoogleTranslateScript() {
    if (document.getElementById("google_translate_element")) return;

    var holder = document.createElement("div");
    holder.id = "google_translate_element";
    holder.className = "notranslate";
    document.body.appendChild(holder);

    window.googleTranslateElementInit = function () {
      if (!window.google || !window.google.translate) return;
      new window.google.translate.TranslateElement(
        {
          pageLanguage: "it",
          includedLanguages: LANGUAGES.map(l => l.code).join(","),
          autoDisplay: false
        },
        "google_translate_element"
      );

      if (currentLang !== "it") {
        setTimeout(() => triggerCombo(currentLang), 400);
      }
    };

    var s = document.createElement("script");
    s.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
    s.async = true;
    document.head.appendChild(s);
  }

  function triggerCombo(langCode, attempt = 0) {
    var combo = document.querySelector(".goog-te-combo");
    if (!combo) {
      if (attempt < 20) setTimeout(() => triggerCombo(langCode, attempt + 1), 250);
      return;
    }
    if (combo.value !== langCode) {
      combo.value = langCode;
    }
    combo.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function setLanguage(langCode) {
    if (!LANGUAGES.some(l => l.code === langCode)) return;
    currentLang = langCode;
    localStorage.setItem("site_lang", langCode);
    setGoogTransCookie(langCode);
    updateUI();

    if (langCode === "it") {
      location.reload();
      return;
    }

    triggerCombo(langCode);
  }

  function updateUI() {
    var btn = document.getElementById("lang-toggle");
    var menu = document.getElementById("lang-menu");
    var activeObj = LANGUAGES.find(l => l.code === currentLang) || LANGUAGES[0];

    if (btn) {
      btn.innerHTML = `<span>${activeObj.short}</span><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>`;
    }

    if (menu) {
      menu.querySelectorAll(".lang-option").forEach(opt => {
        opt.classList.toggle("active", opt.dataset.lang === currentLang);
      });
    }
  }

  function init() {
    injectHideCSS();
    setGoogTransCookie(currentLang);

    var btn = document.getElementById("lang-toggle");
    var menu = document.getElementById("lang-menu");

    if (menu) {
      menu.classList.add("notranslate");
      menu.innerHTML = LANGUAGES.map(l => `
        <button type="button" class="lang-option ${l.code === currentLang ? "active" : ""}" data-lang="${l.code}">
          <span>${l.label}</span>
          <span style="font-family:'IBM Plex Mono',monospace;font-size:0.72rem;opacity:0.7;">${l.short}</span>
        </button>
      `).join("");

      menu.querySelectorAll(".lang-option").forEach(opt => {
        opt.addEventListener("click", (e) => {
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
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = menu.classList.toggle("open");
        btn.setAttribute("aria-expanded", String(isOpen));
      });
      document.addEventListener("click", () => {
        menu.classList.remove("open");
        btn.setAttribute("aria-expanded", "false");
      });
    }

    updateUI();
    loadGoogleTranslateScript();
  }

  window.SiteTranslator = {
    init,
    setLanguage,
    getLanguage: () => currentLang,
    languages: LANGUAGES
  };
})();
