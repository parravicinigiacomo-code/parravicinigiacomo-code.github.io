/* ==========================================================================
   GIP-ARC - NOTIFICHE DESKTOP PC + SUONO ACUSTICO (CLOUDFLARE R2 ISTANTANEO)
   File: js/admin/admin-notify.js
   - Suono pulito generato via Web Audio API (chime discreto stile Apple)
   - Notifica desktop nativa del computer (cliccabile per aprire il sito)
   - Con Cloudflare R2 le modifiche sono online all'istante: nessun attesa build!
   ========================================================================== */

(function (global) {
  "use strict";

  const STORAGE_KEY = "giparc_notify_enabled";
  const SOUND_STORAGE_KEY = "giparc_sound_enabled";

  let statusBtnEl = null;
  let soundBtnEl = null;
  let audioCtx = null;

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
    try { localStorage.setItem(STORAGE_KEY, on ? "1" : "0"); } catch (_) {}
    updateStatusUI();
  }

  function isSoundEnabled() {
    try {
      const val = localStorage.getItem(SOUND_STORAGE_KEY);
      return val === null ? true : val === "1";
    } catch (_) {
      return true;
    }
  }

  function setSoundEnabled(on) {
    try { localStorage.setItem(SOUND_STORAGE_KEY, on ? "1" : "0"); } catch (_) {}
    updateSoundUI();
  }

  /* Sblocca Web Audio al primo clic dell'utente */
  function ensureAudioContext() {
    const Ctx = global.AudioContext || global.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) {
      try { audioCtx = new Ctx(); } catch (_) { return null; }
    }
    if (audioCtx.state === "suspended") {
      try { audioCtx.resume(); } catch (_) {}
    }
    return audioCtx;
  }

  function playNotificationSound(kind = "ok") {
    if (!isSoundEnabled()) return;
    const ctx = ensureAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime + 0.01;
      const playTone = (freq, start, dur, gainPeak, type = "sine") => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + dur + 0.02);
      };

      if (kind === "error") {
        // Doppio tono basso discreto per errore
        playTone(330, now, 0.16, 0.12, "triangle");
        playTone(262, now + 0.14, 0.24, 0.12, "triangle");
      } else {
        // Chime nitido stile notifica macOS/iOS (G5 -> C6 + armonica morbida)
        playTone(783.99, now, 0.18, 0.13, "sine");
        playTone(1567.98, now, 0.14, 0.035, "sine");
        playTone(1046.50, now + 0.11, 0.34, 0.15, "sine");
        playTone(2093.00, now + 0.11, 0.24, 0.035, "sine");
      }
    } catch (_) {}
  }

  function getStatusInfo() {
    if (!isSupported()) {
      return { state: "unsupported", label: "Notifiche N/D", active: false };
    }
    if (Notification.permission === "denied") {
      return { state: "denied", label: "Notifiche bloccate", active: false };
    }
    if (Notification.permission === "granted" && isUserEnabled()) {
      return { state: "on", label: "Notifiche · ON", active: true };
    }
    return { state: "off", label: "Attiva notifiche", active: false };
  }

  function updateStatusUI(customText) {
    if (!statusBtnEl) return;
    const info = getStatusInfo();
    const dot = statusBtnEl.querySelector(".notify-dot");
    const txt = statusBtnEl.querySelector(".notify-text");
    if (dot) {
      dot.classList.toggle("is-on", info.active);
      dot.classList.remove("is-polling");
    }
    if (txt) {
      txt.textContent = customText || info.label;
    }
  }

  function updateSoundUI() {
    if (!soundBtnEl) return;
    const on = isSoundEnabled();
    soundBtnEl.classList.toggle("is-muted", !on);
    soundBtnEl.setAttribute("aria-pressed", on ? "true" : "false");
    soundBtnEl.title = on ? "Suono notifica attivo (clicca per silenziare)" : "Suono notifica silenziato (clicca per attivare)";
    soundBtnEl.innerHTML = on
      ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`
      : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`;
  }

  async function togglePermission() {
    const Core = getCore();
    ensureAudioContext();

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
        playNotificationSound("ok");
        sendDesktopNotification("GIP-ARC Studio Admin", "Notifiche PC e suono attivi: ti avviserò subito appena ogni modifica è online.");
      }
      return next;
    }

    try {
      const res = await Notification.requestPermission();
      if (res === "granted") {
        setUserEnabled(true);
        playNotificationSound("ok");
        if (Core) Core.showToast("Notifiche desktop attivate!", "ok");
        sendDesktopNotification("GIP-ARC Studio Admin", "Perfetto! Riceverai notifica e suono appena ogni modifica va online.");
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

  function getLiveSiteBaseUrl() {
    const Core = getCore();
    return (Core && Core.SITE_PUBLIC_URL) || "https://giacomoparravicini.com/";
  }

  /**
   * Notifica istantanea (suono + notifica desktop PC) appena Cloudflare R2 conferma il salvataggio.
   * Mantiene anche il nome watchDeploy per retrocompatibilità.
   */
  function notifyLiveSuccess(opts = {}) {
    const label = String(opts.label || "Aggiornamento sito").trim();
    const baseUrl = getLiveSiteBaseUrl();
    const hash = opts.hashRoute || "#archivio";
    const openUrl = opts.openUrl || `${baseUrl}${hash}`;

    playNotificationSound("ok");
    sendDesktopNotification(
      "GIP-ARC è online!",
      `"${label}" è già pubblicato su Cloudflare. Puoi chiudere la scheda o cliccare per aprire il sito.`,
      { url: openUrl, tag: "giparc-deploy-done" }
    );
  }

  function watchDeploy(opts = {}) {
    notifyLiveSuccess(opts);
  }

  function stopPolling() {
    updateStatusUI();
  }

  function init(btnId, soundBtnId) {
    statusBtnEl = btnId ? document.getElementById(btnId) : null;
    soundBtnEl = soundBtnId ? document.getElementById(soundBtnId) : null;

    if (statusBtnEl) {
      statusBtnEl.addEventListener("click", () => {
        togglePermission();
      });
    }
    if (soundBtnEl) {
      soundBtnEl.addEventListener("click", () => {
        const next = !isSoundEnabled();
        setSoundEnabled(next);
        if (next) playNotificationSound("ok");
        const Core = getCore();
        if (Core) Core.showToast(next ? "Suono notifiche attivato" : "Suono notifiche silenziato", next ? "ok" : "");
      });
    }

    // Sblocca AudioContext silenziosamente alla prima interazione utente
    const unlock = () => {
      ensureAudioContext();
      document.removeEventListener("pointerdown", unlock);
      document.removeEventListener("keydown", unlock);
    };
    document.addEventListener("pointerdown", unlock, { passive: true });
    document.addEventListener("keydown", unlock, { passive: true });

    updateStatusUI();
    updateSoundUI();
  }

  global.AdminNotify = {
    init,
    isSupported,
    isSoundEnabled,
    setSoundEnabled,
    playNotificationSound,
    getStatusInfo,
    togglePermission,
    sendDesktopNotification,
    notifyLiveSuccess,
    watchDeploy,
    stopPolling
  };
})(window);
