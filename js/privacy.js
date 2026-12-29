/* ==========================================================================
   GIP-ARC - MINI PRIVACY POLICY MODAL & COOKIELESS ANONYMOUS PAGE HIT
   File: js/privacy.js
   - Aggiunge nel footer pubblico il link discreto "Privacy" + modale pulito
   - Invia un micro-ping anonimo cookieless (zero IP salvati, zero cookie)
     al proprio dominio media.giacomoparravicini.com per le statistiche Admin
   ========================================================================== */

(function (global) {
  "use strict";

  const HIT_ENDPOINT = "https://media.giacomoparravicini.com/data/hit";
  let modalEl = null;
  let lastTrackedPath = "";

  function ensurePrivacyStyles() {
    if (document.getElementById("giparc-privacy-css")) return;
    const st = document.createElement("style");
    st.id = "giparc-privacy-css";
    st.textContent = `
      .footer-right-group {
        display: inline-flex;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
      }
      .footer-privacy-btn {
        appearance: none;
        border: 0;
        background: none;
        padding: 2px 0;
        font: inherit;
        color: var(--muted, #666666);
        cursor: pointer;
        text-decoration: underline;
        text-underline-offset: 3px;
        text-decoration-color: rgba(15, 15, 15, 0.25);
        transition: color 0.15s ease, text-decoration-color 0.15s ease;
      }
      .footer-privacy-btn:hover,
      .footer-privacy-btn:focus-visible {
        color: var(--ink, #0f0f0f);
        text-decoration-color: var(--ink, #0f0f0f);
      }
      .gpriv-modal {
        position: fixed;
        inset: 0;
        z-index: 2400;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        background: rgba(12, 12, 12, 0.42);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.18s ease;
      }
      .gpriv-modal.is-open {
        opacity: 1;
        pointer-events: auto;
      }
      .gpriv-card {
        width: min(560px, 100%);
        max-height: min(84vh, 680px);
        overflow-y: auto;
        background: #ffffff;
        color: var(--ink, #0f0f0f);
        border: 1px solid rgba(15, 15, 15, 0.1);
        border-radius: 18px;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.16);
        padding: 24px 26px 22px;
        transform: translateY(8px) scale(0.985);
        transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .gpriv-modal.is-open .gpriv-card {
        transform: translateY(0) scale(1);
      }
      .gpriv-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding-bottom: 14px;
        margin-bottom: 14px;
        border-bottom: 1px solid var(--line, #e2e2e2);
      }
      .gpriv-title {
        font-size: 1.05rem;
        font-weight: 700;
        letter-spacing: -0.015em;
      }
      .gpriv-close {
        width: 34px;
        height: 34px;
        border-radius: 999px;
        border: 1px solid var(--line, #e2e2e2);
        background: #fafaf8;
        color: var(--ink, #0f0f0f);
        font-size: 1.05rem;
        line-height: 1;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .gpriv-close:hover {
        border-color: var(--ink, #0f0f0f);
        background: #f0f0ec;
      }
      .gpriv-body {
        font-size: 0.9rem;
        line-height: 1.6;
        color: #262626;
      }
      .gpriv-body p {
        margin-bottom: 12px;
      }
      .gpriv-list {
        list-style: none;
        padding: 0;
        margin: 0;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .gpriv-list li {
        padding: 10px 12px;
        background: #fafaf8;
        border: 1px solid #ecece8;
        border-radius: 11px;
        font-size: 0.86rem;
        line-height: 1.52;
      }
      .gpriv-list strong {
        color: var(--ink, #0f0f0f);
      }
      .gpriv-body a {
        color: var(--ink, #0f0f0f);
        text-decoration: underline;
        text-underline-offset: 2px;
      }
    `;
    document.head.appendChild(st);
  }

  function ensureModal() {
    if (modalEl && document.body.contains(modalEl)) return modalEl;
    ensurePrivacyStyles();
    modalEl = document.createElement("div");
    modalEl.className = "gpriv-modal";
    modalEl.setAttribute("role", "dialog");
    modalEl.setAttribute("aria-modal", "true");
    modalEl.setAttribute("aria-labelledby", "gpriv-title");
    const cfgEmail = (global.SITE_CONFIG && typeof global.SITE_CONFIG.email === "string" && global.SITE_CONFIG.email.includes("@"))
      ? global.SITE_CONFIG.email.trim()
      : "parravicinigiacomo@gmail.com";
    const safeEmail = cfgEmail.replace(/[<>"'&]/g, "");

    modalEl.innerHTML = `
      <div class="gpriv-card">
        <div class="gpriv-head">
          <h2 class="gpriv-title" id="gpriv-title">Privacy Policy - GIP-ARC</h2>
          <button type="button" class="gpriv-close" data-gpriv-close aria-label="Chiudi Privacy Policy">×</button>
        </div>
        <div class="gpriv-body">
          <p>
            Questo sito (<strong>giacomoparravicini.com</strong>) è un archivio e portfolio personale a scopo non commerciale,
            gestito da Giacomo Parravicini (contatto: <a href="mailto:${safeEmail}">${safeEmail}</a>).
          </p>
          <ul class="gpriv-list">
            <li><strong>Cookie e tracciamento:</strong> il sito è statico e non utilizza cookie di profilazione, marketing o strumenti di tracciamento di terze parti.</li>
            <li><strong>Traduzione opzionale (Google Translate):</strong> Google Translate è disattivato di default e non effettua alcuna richiesta esterna al caricamento del sito. Viene caricato solo su richiesta e previo consenso esplicito dell'utente quando sceglie una lingua diversa dall'italiano (comportando la connessione ai server di Google e il cookie tecnico di traduzione per la sessione).</li>
            <li><strong>Infrastruttura tecnica:</strong> il sito è ospitato su GitHub Pages e distribuito tramite Cloudflare, che possono trattare temporaneamente dati tecnici di navigazione (come l'indirizzo IP) esclusivamente per il funzionamento, la distribuzione e la sicurezza del servizio.</li>
            <li><strong>Contatti:</strong> eventuali email inviate volontariamente all'indirizzo indicato sul sito vengono utilizzate unicamente per rispondere alla richiesta e non vengono cedute a terzi.</li>
          </ul>
        </div>
      </div>
    `;
    document.body.appendChild(modalEl);

    modalEl.addEventListener("click", (e) => {
      if (e.target === modalEl || e.target.closest("[data-gpriv-close]")) {
        closePrivacyModal();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modalEl && modalEl.classList.contains("is-open")) {
        closePrivacyModal();
      }
    });

    return modalEl;
  }

  function openPrivacyModal() {
    const m = ensureModal();
    m.classList.add("is-open");
    if (window.GiparcSheet) {
      window.GiparcSheet.pushOverlay("privacy-modal", (fromPop) => closePrivacyModal(fromPop));
    }
  }

  function closePrivacyModal(fromPopstate) {
    const wasOpen = Boolean(modalEl && modalEl.classList.contains("is-open"));
    if (modalEl) modalEl.classList.remove("is-open");
    if (wasOpen && window.GiparcSheet) {
      window.GiparcSheet.popOverlay("privacy-modal", Boolean(fromPopstate));
    }
  }

  function mountFooterLink() {
    ensurePrivacyStyles();
    const footer = document.getElementById("site-footer");
    if (!footer || footer.querySelector("[data-open-privacy]")) return;

    const rightEl = document.getElementById("footer-right");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "footer-privacy-btn";
    btn.setAttribute("data-open-privacy", "1");
    btn.textContent = "Privacy";
    btn.addEventListener("click", openPrivacyModal);

    if (rightEl && rightEl.parentNode === footer) {
      const wrap = document.createElement("span");
      wrap.className = "footer-right-group";
      footer.replaceChild(wrap, rightEl);
      wrap.appendChild(rightEl);
      const sep = document.createElement("span");
      sep.setAttribute("aria-hidden", "true");
      sep.style.opacity = "0.4";
      sep.textContent = "·";
      wrap.appendChild(sep);
      wrap.appendChild(btn);
    } else {
      footer.appendChild(btn);
    }
  }

  /* Conteggio visite 100% cookieless & anonimo (nessun cookie, nessun IP salvato, solo aggregati) */
  function trackAnonymousPageView(customPath) {
    try {
      const host = location.hostname || "";
      if (!host || host === "localhost" || host === "127.0.0.1") return;
      const params = new URLSearchParams(location.search || "");
      if (params.get("preview") === "1") return;
      if (/admin\.html/i.test(location.pathname)) return;

      const page = customPath || ((location.pathname === "/mappamondo.html" ? "/mappamondo" : "/") + (location.hash || "#archivio"));
      if (page === lastTrackedPath) return;
      lastTrackedPath = page;

      const device = global.innerWidth <= 780 ? "mobile" : "desktop";
      let refHost = "";
      try {
        if (document.referrer) {
          const rh = new URL(document.referrer).hostname.replace(/^www\./, "");
          if (rh && rh !== host.replace(/^www\./, "")) refHost = rh;
        }
      } catch (_) {}

      const payload = JSON.stringify({ page, device, ref: refHost });
      if (navigator.sendBeacon) {
        const blob = new Blob([payload], { type: "text/plain;charset=UTF-8" });
        navigator.sendBeacon(HIT_ENDPOINT, blob);
      } else {
        fetch(HIT_ENDPOINT, {
          method: "POST",
          body: payload,
          headers: { "Content-Type": "text/plain;charset=UTF-8" },
          keepalive: true,
          credentials: "omit"
        }).catch(() => {});
      }
    } catch (_) {}
  }

  function init() {
    mountFooterLink();
    trackAnonymousPageView();
    global.addEventListener("hashchange", () => trackAnonymousPageView());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  global.GiparcPrivacy = {
    open: openPrivacyModal,
    close: closePrivacyModal,
    trackPageView: trackAnonymousPageView
  };
})(window);
