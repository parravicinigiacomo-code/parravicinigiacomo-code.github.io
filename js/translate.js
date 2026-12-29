/* ==========================================================================
   MOTORE DI TRADUZIONE MULTILINGUA ON-DEMAND CON CONSENSO ESPLICITO (GDPR 100%)
   - Il sito parte sempre in italiano (IT) senza chiamate esterne ne cookie.
   - Dizionario statico locale per tutte le lingue del selettore (fallback EN):
     il modale appare subito nella lingua scelta PRIMA di caricare Google Translate.
   - Grafica coerente: vero Geko zenitale dell'Archivio (linguetta animata)
     con nuvoletta fumetto contenente l'SVG minimalista del biscotto.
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

  var CONSENT_I18N = {
    it: {
      kicker: "Traduzione esterna · GDPR",
      title: "Vuoi tradurre il sito in {lang}?",
      body: "La traduzione si appoggia al servizio esterno <strong>Google Translate</strong>. Proseguendo, il browser si collegherà ai server di Google trasmettendo il tuo indirizzo IP e attivando il cookie tecnico di traduzione.",
      note: "Il consenso vale solo per questa visita. Puoi tornare all'italiano in qualsiasi momento dal selettore lingua per revocarlo e rimuovere il cookie.",
      cancel: "Annulla",
      accept: "Accetta e traduci"
    },
    en: {
      kicker: "External translation · GDPR",
      title: "Translate this site into {lang}?",
      body: "Translation is powered by the external service <strong>Google Translate</strong>. By continuing, your browser will connect to Google's servers, transmitting your IP address and setting a technical translation cookie.",
      note: "This consent applies only to your current visit. Switch back to Italiano in the language menu at any time to revoke it and clear the cookie.",
      cancel: "Cancel",
      accept: "Accept & translate"
    },
    fr: {
      kicker: "Traduction externe · RGPD",
      title: "Traduire ce site en {lang} ?",
      body: "La traduction utilise le service externe <strong>Google Translate</strong>. En continuant, votre navigateur se connectera aux serveurs de Google, transmettant votre adresse IP et activant un cookie technique de traduction.",
      note: "Ce consentement est valable uniquement pour cette visite. Revenez à l'italien dans le sélecteur de langue à tout moment pour le révoquer et supprimer le cookie.",
      cancel: "Annuler",
      accept: "Accepter et traduire"
    },
    pt: {
      kicker: "Tradução externa · RGPD",
      title: "Traduzir este site para {lang}?",
      body: "A tradução utiliza o serviço externo <strong>Google Translate</strong>. Ao continuar, o seu navegador ligar-se-á aos servidores da Google, transmitindo o seu endereço IP e ativando um cookie técnico de tradução.",
      note: "Este consentimento aplica-se apenas a esta visita. Pode voltar para Italiano no seletor de idioma a qualquer momento para o revogar e limpar o cookie.",
      cancel: "Cancelar",
      accept: "Aceitar e traduzir"
    },
    es: {
      kicker: "Traducción externa · RGPD",
      title: "¿Traducir este sitio al {lang}?",
      body: "La traducción utiliza el servicio externo <strong>Google Translate</strong>. Al continuar, tu navegador se conectará a los servidores de Google, transmitiendo tu dirección IP y activando una cookie técnica de traducción.",
      note: "Este consentimiento solo es válido para esta visita. Puedes volver a Italiano en el selector de idioma en cualquier momento para revocarlo y eliminar la cookie.",
      cancel: "Cancelar",
      accept: "Aceptar y traducir"
    },
    de: {
      kicker: "Externe Übersetzung · DSGVO",
      title: "Diese Website auf {lang} übersetzen?",
      body: "Die Übersetzung nutzt den externen Dienst <strong>Google Translate</strong>. Wenn du fortfährst, verbindet sich dein Browser mit den Servern von Google, übermittelt deine IP-Adresse und setzt ein technisches Übersetzungs-Cookie.",
      note: "Diese Einwilligung gilt nur für diesen Besuch. Du kannst jederzeit im Sprachmenü zu Italiano zurückkehren, um sie zu widerrufen und das Cookie zu löschen.",
      cancel: "Abbrechen",
      accept: "Akzeptieren & übersetzen"
    },
    nl: {
      kicker: "Externe vertaling · AVG",
      title: "Deze website vertalen naar het {lang}?",
      body: "De vertaling maakt gebruik van de externe dienst <strong>Google Translate</strong>. Door verder te gaan maakt je browser verbinding met de servers van Google, waarbij je IP-adres wordt doorgegeven en een technische vertaalcookie wordt geplaatst.",
      note: "Deze toestemming geldt alleen voor dit bezoek. Kies op elk moment weer Italiano in het taalmenu om dit in te trekken en de cookie te verwijderen.",
      cancel: "Annuleren",
      accept: "Accepteren en vertalen"
    },
    sv: {
      kicker: "Extern översättning · GDPR",
      title: "Översätta webbplatsen till {lang}?",
      body: "Översättningen använder den externa tjänsten <strong>Google Translate</strong>. Genom att fortsätta ansluter din webbläsare till Googles servrar, skickar din IP-adress och sparar en teknisk översättningscookie.",
      note: "Samtycket gäller endast för detta besök. Du kan när som helst byta tillbaka till Italiano i språkmenyn för att återkalla det och ta bort cookien.",
      cancel: "Avbryt",
      accept: "Acceptera och översätt"
    },
    ja: {
      kicker: "外部翻訳 · GDPR",
      title: "このサイトを{lang}に翻訳しますか？",
      body: "翻訳には外部サービス <strong>Google Translate</strong> を使用します。続行するとブラウザがGoogleのサーバーに接続され、IPアドレスが送信されるほか、翻訳用の技術的Cookieが有効になります。",
      note: "この同意は現在の閲覧セッション中のみ有効です。言語メニューからいつでも Italiano に戻して同意を取り消し、Cookieを削除できます。",
      cancel: "キャンセル",
      accept: "同意して翻訳"
    },
    "zh-CN": {
      kicker: "外部翻译 · GDPR",
      title: "是否将本网站翻译为{lang}？",
      body: "翻译功能由外部服务 <strong>Google Translate</strong> 提供。继续操作将使您的浏览器连接到 Google 服务器，传输您的 IP 地址并启用翻译所需的技术性 Cookie。",
      note: "此同意仅在本次访问期间有效。您可以随时在语言菜单中切回 Italiano 以撤回同意并清除 Cookie。",
      cancel: "取消",
      accept: "同意并翻译"
    }
  };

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

  function getConsentCopy(langCode) {
    var langObj = LANGUAGES.find(function (l) { return l.code === langCode; }) || LANGUAGES[1];
    var dict = CONSENT_I18N[langCode] || CONSENT_I18N.en;
    return {
      langLabel: langObj.label,
      kicker: dict.kicker,
      title: dict.title.replace(/\{lang\}/g, langObj.label),
      body: dict.body,
      note: dict.note,
      cancel: dict.cancel,
      accept: dict.accept
    };
  }

  var currentLang = getStoredSessionLang();
  var gtScriptRequested = false;
  var consentModalEl = null;
  var pendingLang = null;
  var isPreviewMode = false;
  var modalGekoActor = null;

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
          width: min(468px, 100%);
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
        .gtc-geko-scene {
          flex-shrink: 0;
          position: relative;
          width: 92px;
          height: 82px;
          display: flex;
          align-items: flex-end;
          justify-content: flex-start;
        }
        .gtc-geko-stage {
          width: 64px;
          height: 68px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .gtc-geko-bubble {
          position: absolute;
          top: -2px;
          right: -2px;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          pointer-events: none;
        }
        .gtc-geko-bubble .geko-thought-cloud {
          padding: 6px 8px;
          border-radius: 12px;
          box-shadow: 0 6px 14px rgba(15, 15, 15, 0.12);
        }
        .gtc-geko-bubble .geko-vec-svg {
          width: 24px;
          height: 24px;
        }
        .gtc-geko-bubble .geko-thought-dots {
          margin-left: 6px;
          margin-top: 2px;
          gap: 2px;
        }
        .gtc-geko-bubble .geko-thought-dot.d1 {
          width: 6px;
          height: 6px;
        }
        .gtc-geko-bubble .geko-thought-dot.d2 {
          width: 4px;
          height: 4px;
          margin-left: -4px;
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
          .gtc-geko-scene { width: 82px; height: 74px; }
          .gtc-geko-stage { width: 58px; height: 62px; }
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

  function getCookieThoughtHTML(siteCfg) {
    var Geko = window.GiparcGeko;
    if (!Geko) {
      return '<div class="geko-thought-cloud is-vector"><span class="geko-vec-wrap"><svg class="geko-vec-svg" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2"><circle cx="16" cy="16" r="11" fill="#f2d194"/><circle cx="12" cy="13" r="1.4" fill="#0f0f0f" stroke="none"/><circle cx="19" cy="18" r="1.5" fill="#0f0f0f" stroke="none"/><circle cx="13" cy="21" r="1.2" fill="#0f0f0f" stroke="none"/></svg></span></div>';
    }
    var gCfg = Geko.getConfig(siteCfg || window.SITE_CONFIG);
    var cCfg = gCfg.cookie || { vectorId: "cookie", anim: "native" };
    return '<div class="geko-thought-cloud is-vector">' + Geko.renderVectorHTML(cCfg.vectorId || "cookie", cCfg.anim || "native", siteCfg || window.SITE_CONFIG) + '</div>';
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
          <div class="gtc-geko-scene">
            <div class="gtc-geko-stage" id="gtc-geko-stage"></div>
            <div class="gtc-geko-bubble" id="gtc-geko-bubble"></div>
          </div>
          <div class="gtc-hero-copy">
            <div class="gtc-kicker" id="gtc-kicker"></div>
            <h2 class="gtc-title" id="gtc-title"></h2>
          </div>
        </div>
        <p class="gtc-text" id="gtc-text"></p>
        <div class="gtc-note" id="gtc-note"></div>
        <div class="gtc-actions">
          <button type="button" class="gtc-btn-cancel" id="gtc-cancel-btn"></button>
          <button type="button" class="gtc-btn-accept" id="gtc-accept-btn"></button>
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

  function mountModalGeko(siteCfg) {
    if (modalGekoActor) {
      modalGekoActor.destroy();
      modalGekoActor = null;
    }
    if (!consentModalEl) return;
    var stage = consentModalEl.querySelector("#gtc-geko-stage");
    var bubble = consentModalEl.querySelector("#gtc-geko-bubble");
    if (bubble) {
      bubble.innerHTML = getCookieThoughtHTML(siteCfg) +
        '<div class="geko-thought-dots" aria-hidden="true"><span class="geko-thought-dot d1"></span><span class="geko-thought-dot d2"></span></div>';
    }
    if (stage) {
      if (window.GiparcGeko && window.GiparcGeko.createZenithActor) {
        modalGekoActor = window.GiparcGeko.createZenithActor(stage, {
          mode: "compact",
          headAngle: -52 * Math.PI / 180,
          tongueIntervalSec: 2.3,
          siteCfg: siteCfg || window.SITE_CONFIG
        });
      } else if (window.GiparcGeko && window.GiparcGeko.buildGekoSVG) {
        stage.innerHTML = window.GiparcGeko.buildGekoSVG();
      }
    }
  }

  function openConsentModal(langCode, previewOnly, siteCfg) {
    var modal = ensureConsentModal();
    var targetCode = LANGUAGES.some(function (l) { return l.code === langCode; }) ? langCode : "en";
    var copy = getConsentCopy(targetCode);
    pendingLang = targetCode;
    isPreviewMode = Boolean(previewOnly);

    modal.querySelector("#gtc-kicker").textContent = copy.kicker;
    modal.querySelector("#gtc-title").textContent = copy.title;
    modal.querySelector("#gtc-text").innerHTML = copy.body;
    modal.querySelector("#gtc-note").textContent = copy.note;
    modal.querySelector("#gtc-cancel-btn").textContent = copy.cancel;
    modal.querySelector("#gtc-accept-btn").textContent = copy.accept;

    mountModalGeko(siteCfg);
    modal.classList.add("is-open");
    if (window.GiparcSheet) {
      window.GiparcSheet.pushOverlay("translate-consent", function (fromPop) { closeConsentModal(fromPop); });
    }
  }

  function closeConsentModal(fromPopstate) {
    var wasOpen = Boolean(consentModalEl && consentModalEl.classList.contains("is-open"));
    pendingLang = null;
    isPreviewMode = false;
    if (modalGekoActor) {
      modalGekoActor.destroy();
      modalGekoActor = null;
    }
    if (consentModalEl) consentModalEl.classList.remove("is-open");
    if (wasOpen && window.GiparcSheet) {
      window.GiparcSheet.popOverlay("translate-consent", Boolean(fromPopstate));
    }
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
      btn.innerHTML = '<span>' + activeObj.short + '</span><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>';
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
        return '<button type="button" class="lang-option ' + (l.code === currentLang ? "active" : "") + '" data-lang="' + l.code + '">' +
          '<span>' + l.label + '</span>' +
          '<span style="font-family:\'IBM Plex Mono\',monospace;font-size:0.72rem;opacity:0.7;">' + l.short + '</span>' +
          '</button>';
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
    getConsentCopy: getConsentCopy,
    getCookieThoughtHTML: getCookieThoughtHTML,
    openConsentPreview: function (langCode, siteCfg) { openConsentModal(langCode || "en", true, siteCfg); },
    languages: LANGUAGES,
    i18n: CONSENT_I18N
  };
})();
