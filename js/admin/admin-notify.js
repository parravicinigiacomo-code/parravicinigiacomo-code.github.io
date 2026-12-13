/* ==========================================================================
   GIP-ARC — NOTIFICHE DESKTOP PC & POLLING LIVE GITHUB PAGES
   File: js/admin/admin-notify.js
   Controlla in background quando GitHub Pages serve la nuova versione
   (anti-cache) e invia una notifica nativa sul computer appena è online.
   ========================================================================== */

(function (global) {
  "use strict";

  const STORAGE_KEY = "giparc_notify_enabled";
  const POLL_INTERVAL_MS = 6000;
  const MAX_POLL_ATTEMPTS = 35; // ~3.5 minuti max

  let activePollTimer = 0;
  let activePollToken = 0;
  let statusBtnEl = null;

  function getCore() {
    return global.AdminCore;
  }

  function isSupported() {
    return typeof global.Notification !== "undefined";
  }

  function isUserEnabled() {
    try {
      const val = localStorage.getItem(STORAGE_KEY);
      if (val === null) return isSupported() && Notification.permission === "granted";
      return val === "1";
    } catch (_) {
      return false;
    }
  }

  function setUserEnabled(on) {
    try {
      localStorage.setItem(STORAGE_KEY, on ? "1" : "0");
    } catch (_) {}
    updateStatusUI();
  }

  function getStatusInfo() {
    if (!isSupported()) {
      return { state: "unsupported", label: "Notifiche N/D", active: false };
    }
    if (Notification.permission === "denied") {
      return { state: "denied", label: "Notifiche bloccate", active: false };
    }
    if (Notification.permission === "granted" && isUserEnabled()) {
      return { state: "on", label: "Notifiche PC · ON", active: true };
    }
    return { state: "off", label: "Attiva notifiche PC", active: false };
  }

  function updateStatusUI(customText) {
    if (!statusBtnEl) return;
    const info = getStatusInfo();
    const dot = statusBtnEl.querySelector(".notify-dot");
    const txt = statusBtnEl.querySelector(".notify-text");
    if (dot) {
      dot.classList.toggle("is-on", info.active);
      dot.classList.toggle("is-polling", Boolean(activePollTimer));
    }
    if (txt) {
      txt.textContent = customText || (activePollTimer ? "Verifica live..." : info.label);
    }
  }

  async function togglePermission() {
    const Core = getCore();
    if (!isSupported()) {
      if (Core) Core.showToast("Questo browser non supporta le notifiche desktop", "error");
      return false;
    }

    if (Notification.permission === "denied") {
      if (Core) {
        Core.showToast("Notifiche bloccate dal browser: riabilitale cliccando il lucchetto nella barra indirizzi", "error");
      }
      updateStatusUI();
      return false;
    }

    if (Notification.permission === "granted") {
      const next = !isUserEnabled();
      setUserEnabled(next);
      if (Core) {
        Core.showToast(next ? "Notifiche desktop attivate" : "Notifiche desktop disattivate", next ? "ok" : "");
      }
      if (next) {
        sendDesktopNotification("GIP-ARC Studio Admin", "Notifiche PC attive: ti avviserò appena GitHub Pages pubblica le modifiche.");
      }
      return next;
    }

    try {
      const res = await Notification.requestPermission();
      if (res === "granted") {
        setUserEnabled(true);
        if (Core) Core.showToast("Notifiche desktop attivate!", "ok");
        sendDesktopNotification("GIP-ARC Studio Admin", "Perfetto! Riceverai una notifica sul PC appena ogni modifica va online.");
        return true;
      }
      setUserEnabled(false);
      if (Core) Core.showToast("Permesso notifiche non concesso", "error");
      return false;
    } catch (_) {
      return false;
    }
  }

  function sendDesktopNotification(title, body, options = {}) {
    if (!isSupported() || Notification.permission !== "granted" || !isUserEnabled()) {
      return false;
    }
    try {
      const n = new Notification(title, {
        body: body || "",
        icon: "assets/brand/favicon.png",
        badge: "assets/brand/favicon.png",
        tag: options.tag || "giparc-deploy",
        renotify: true
      });
      n.onclick = () => {
        try { global.focus(); } catch (_) {}
        if (options.url) {
          global.open(options.url, "_blank", "noopener");
        }
        n.close();
      };
      return true;
    } catch (_) {
      return false;
    }
  }

  /* Hash veloce FNV-1a normalizzato (ignora differenze CRLF/LF) */
  function hashNormalized(str) {
    const clean = String(str || "").replace(/\r\n/g, "\n").trim();
    let h = 2166136261;
    for (let i = 0; i < clean.length; i++) {
      h ^= clean.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16);
  }

  function getLiveSiteBaseUrl() {
    const Core = getCore();
    const cfg = Core ? Core.loadGhConfig() : {};
    const owner = String(cfg.owner || "parravicinigiacomo-code").trim();
    const repo = String(cfg.repo || "parravicinigiacomo-code.github.io").trim();

    if (repo.toLowerCase() === `${owner.toLowerCase()}.github.io`) {
      return `https://${owner}.github.io/`;
    }
    return `https://${owner}.github.io/${repo}/`;
  }

  function stopPolling() {
    if (activePollTimer) {
      clearTimeout(activePollTimer);
      activePollTimer = 0;
    }
    activePollToken++;
    updateStatusUI();
  }

  /**
   * Avvia il polling anti-cache sul file pubblico di GitHub Pages.
   * @param {Object} opts
   * @param {string} opts.filePath - Es. "data/archivio.js" o "data/viaggi.js"
   * @param {string} opts.expectedContent - Testo appena pushato su GitHub
   * @param {string} opts.label - Descrizione breve (es. titolo post o "Impostazioni Sito")
   * @param {string} [opts.hashRoute] - Route opzionale da aprire al click (es. "#item/xyz" o "#archivio")
   */
  function watchDeploy(opts = {}) {
    const Core = getCore();
    const filePath = String(opts.filePath || "data/archivio.js").replace(/^\/+/, "");
    const label = String(opts.label || "Aggiornamento sito").trim();
    const expectedHash = opts.expectedContent ? hashNormalized(opts.expectedContent) : "";
    const baseUrl = getLiveSiteBaseUrl();
    const targetFileUrl = `${baseUrl}${filePath}`;
    const openUrl = opts.openUrl || `${baseUrl}index.html${opts.hashRoute || "#archivio"}`;

    stopPolling();
    const myToken = ++activePollToken;
    let attempts = 0;

    updateStatusUI("Deploy in corso...");

    const tick = async () => {
      if (myToken !== activePollToken) return;
      attempts++;

      try {
        const res = await fetch(`${targetFileUrl}?_cb=${Date.now()}`, {
          cache: "no-store",
          mode: "cors"
        });

        if (res.ok) {
          const liveText = await res.text();
          const liveHash = hashNormalized(liveText);

          if (expectedHash && liveHash === expectedHash) {
            activePollTimer = 0;
            updateStatusUI();
            if (Core) Core.showToast(`Online su GitHub Pages: ${label}`, "ok");
            sendDesktopNotification(
              "GIP-ARC è online!",
              `"${label}" è stato pubblicato su GitHub Pages. Clicca per aprire il sito.`,
              { url: openUrl, tag: "giparc-deploy-done" }
            );
            return;
          }
        }
      } catch (_) {
        // Ignora errori temporanei di rete/CORS durante la propagazione
      }

      if (attempts >= MAX_POLL_ATTEMPTS) {
        activePollTimer = 0;
        updateStatusUI();
        if (Core) Core.showToast("Verifica live terminata: controlla GitHub Pages tra poco.");
        return;
      }

      activePollTimer = setTimeout(tick, POLL_INTERVAL_MS);
    };

    // Prima verifica dopo 8 secondi (tempo minimo di build GitHub Pages)
    activePollTimer = setTimeout(tick, 8000);
  }

  function init(btnId) {
    statusBtnEl = btnId ? document.getElementById(btnId) : null;
    if (statusBtnEl) {
      statusBtnEl.addEventListener("click", () => {
        togglePermission();
      });
    }
    updateStatusUI();
  }

  global.AdminNotify = {
    init,
    isSupported,
    getStatusInfo,
    togglePermission,
    sendDesktopNotification,
    watchDeploy,
    stopPolling
  };
})(window);
