/* ==========================================================================
   GIP-ARC — GESTORE GEKO NPC v2 & FUMETTI IN STUDIO ADMIN (js/admin/admin-geko.js)
   Permette di attivare/disattivare il Geko in Archivio, scegliere l'umore
   iniziale al risveglio (Auto o uno dei 4 mood), gestire frasi/emoji/vettori
   e vedere in anteprima la sagoma procedurale v2.
   ========================================================================== */

(function (global) {
  "use strict";

  let containerEl = null;
  let onChangeCb = () => {};
  let previewIdx = 0;

  function getCore() { return global.AdminCore; }
  function getGeko() { return global.GiparcGeko; }

  function ensureGekoState() {
    const Core = getCore();
    const Geko = getGeko();
    const cfg = Core.state.siteConfig;
    const normalized = Geko
      ? Geko.getConfig(cfg)
      : { enabled: true, thoughtsEnabled: true, defaultMood: "auto", thoughts: [] };

    const validMoods = (Geko && Geko.VALID_MOODS) || ["auto", "quieto", "curioso", "giocoso", "scatenato"];

    if (!cfg.geko || typeof cfg.geko !== "object") {
      cfg.geko = {
        enabled: normalized.enabled,
        thoughtsEnabled: normalized.thoughtsEnabled,
        defaultMood: normalized.defaultMood || "auto",
        thoughts: normalized.thoughts.map(t => ({ ...t }))
      };
    } else {
      cfg.geko.enabled = cfg.geko.enabled !== false;
      cfg.geko.thoughtsEnabled = cfg.geko.thoughtsEnabled !== false;
      cfg.geko.defaultMood = validMoods.includes(cfg.geko.defaultMood) ? cfg.geko.defaultMood : "auto";
      if (!Array.isArray(cfg.geko.thoughts)) {
        cfg.geko.thoughts = normalized.thoughts.map(t => ({ ...t }));
      }
    }
    return cfg.geko;
  }

  function notify() {
    try { onChangeCb(); } catch (_) {}
  }

  function renderMiniPreview() {
    const stage = containerEl && containerEl.querySelector("#geko-admin-preview-box");
    if (!stage) return;
    const Geko = getGeko();
    const gCfg = ensureGekoState();
    const list = gCfg.thoughts || [];
    const activeThought = list.length ? list[previewIdx % list.length] : null;
    const moodDefs = (Geko && Geko.MOOD_DEFS) || {};
    const mDef = moodDefs[gCfg.defaultMood] || { label: "Auto", desc: "Emozioni dinamiche" };

    stage.innerHTML = `
      <div style="display:flex;align-items:center;gap:14px;justify-content:space-between;flex-wrap:wrap;">
        <div style="display:flex;align-items:center;gap:14px;">
          <div style="width:54px;height:66px;display:flex;align-items:center;justify-content:center;background:#fff;border:1px solid #e0e0dc;border-radius:12px;padding:5px;opacity:${gCfg.enabled ? "1" : "0.35"};">
            ${Geko ? Geko.buildGekoSVG() : "🦎"}
          </div>
          <div style="display:flex;flex-direction:column;gap:4px;">
            <div style="font-size:0.74rem;font-family:'IBM Plex Mono',monospace;color:var(--muted);">
              ${gCfg.enabled ? `Attivo sotto la "C" · Umore risveglio: ${mDef.label}` : "Disattivato sul sito pubblico"}
            </div>
            ${gCfg.thoughtsEnabled && activeThought && Geko
              ? `<div style="display:inline-flex;align-items:center;gap:8px;">${Geko.renderThoughtContentHTML(activeThought)}</div>`
              : `<div style="font-size:0.76rem;color:var(--muted);">Fumetti ed emote disattivati (solo animazione corpo)</div>`}
          </div>
        </div>
        ${list.length > 1 ? `<button type="button" class="adm-btn is-sm" id="geko-next-preview">Prossimo fumetto →</button>` : ""}
      </div>
    `;

    const nextBtn = stage.querySelector("#geko-next-preview");
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        previewIdx = (previewIdx + 1) % list.length;
        renderMiniPreview();
      });
    }
  }

  function render() {
    if (!containerEl) return;
    const Core = getCore();
    const Geko = getGeko();
    const { esc } = Core;
    const gCfg = ensureGekoState();
    const vectors = (Geko && Geko.VECTOR_CATALOG) || [];
    const moodDefs = (Geko && Geko.MOOD_DEFS) || {
      auto:      { label: "Auto", desc: "Emozioni dinamiche (con riordino autonomo)" },
      quieto:    { label: "Quieto", desc: "Calmo, non sposta nulla" },
      curioso:   { label: "Curioso", desc: "Esplora e annusa senza disordine" },
      giocoso:   { label: "Giocoso", desc: "Scatti agili e insegue il cursore" },
      scatenato: { label: "Scatenato", desc: "Scompiglia titoli e card" }
    };

    const moodOptionsHTML = Object.keys(moodDefs).map(k => {
      const m = moodDefs[k];
      return `<option value="${esc(k)}" ${gCfg.defaultMood === k ? "selected" : ""}>${esc(m.label)} — ${esc(m.desc)}</option>`;
    }).join("");

    const rowsHTML = gCfg.thoughts.length
      ? gCfg.thoughts.map((t, idx) => {
          const valInput = t.type === "vector"
            ? `<select class="adm-select" data-geko-val="${idx}" style="padding:5px 8px;font-size:0.78rem;">
                ${vectors.map(v => `<option value="${esc(v.id)}" ${t.value === v.id ? "selected" : ""}>${esc(v.label)}</option>`).join("")}
               </select>`
            : `<input type="text" class="adm-input" data-geko-val="${idx}" autocomplete="off" data-lpignore="true" style="padding:5px 8px;font-size:0.78rem;" value="${esc(t.value)}" placeholder="${t.type === "emoji" ? "Es. ☀️ 📐 🦎" : "Scrivi una frase del Geko..."}">`;

          return `
            <div style="display:grid;grid-template-columns:112px 1fr auto auto auto;gap:6px;align-items:center;padding:6px 8px;border:1px solid #e4e4e0;border-radius:10px;background:#fff;">
              <select class="adm-select" data-geko-type="${idx}" style="padding:5px 7px;font-size:0.74rem;">
                <option value="text" ${t.type === "text" ? "selected" : ""}>Testo</option>
                <option value="emoji" ${t.type === "emoji" ? "selected" : ""}>Emoji</option>
                <option value="vector" ${t.type === "vector" ? "selected" : ""}>Vettore</option>
              </select>
              ${valInput}
              <button type="button" class="adm-btn is-sm" data-geko-up="${idx}" ${idx === 0 ? "disabled" : ""} title="Sposta su">↑</button>
              <button type="button" class="adm-btn is-sm" data-geko-dn="${idx}" ${idx === gCfg.thoughts.length - 1 ? "disabled" : ""} title="Sposta giù">↓</button>
              <button type="button" class="adm-btn is-sm is-danger" data-geko-del="${idx}" title="Rimuovi">✕</button>
            </div>
          `;
        }).join("")
      : `<div style="font-size:0.78rem;color:var(--muted);padding:6px 0;">Nessuna voce personalizzata. Aggiungine una qui sotto.</div>`;

    containerEl.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;flex-direction:column;gap:8px;">
          <label class="switch-label" style="padding:9px 12px;background:#fafaf8;border:1px solid #e2e2dc;border-radius:10px;">
            <input type="checkbox" id="geko-enabled-chk" ${gCfg.enabled ? "checked" : ""}>
            <span>Attiva Geko NPC in Archivio (esce silenzioso da sotto la "C" · doppio clic/tap per svegliarlo)</span>
          </label>
          <label class="switch-label" style="padding:9px 12px;background:#fafaf8;border:1px solid #e2e2dc;border-radius:10px;">
            <input type="checkbox" id="geko-thoughts-chk" ${gCfg.thoughtsEnabled ? "checked" : ""}>
            <span>Mostra fumetti ed emoji/vettori volanti (solo quando l'Easter Egg è sveglio)</span>
          </label>
          <div style="display:flex;flex-direction:column;gap:5px;padding:9px 12px;background:#fafaf8;border:1px solid #e2e2dc;border-radius:10px;">
            <label for="geko-default-mood" style="font-size:0.76rem;font-weight:700;color:#222;">Umore iniziale al risveglio (cambiabile anche dal visitatore nell'HUD)</label>
            <select class="adm-select" id="geko-default-mood" style="padding:6px 9px;font-size:0.8rem;">
              ${moodOptionsHTML}
            </select>
          </div>
        </div>

        <div id="geko-admin-preview-box" style="padding:12px;border:1px dashed #d5d5cf;border-radius:12px;background:#fbfbf9;"></div>

        <div style="display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span style="font-size:0.78rem;font-weight:700;">Frasi fumetto & Emote volanti (${gCfg.thoughts.length})</span>
            <button type="button" class="adm-btn is-sm" id="geko-reset-btn">Ripristina predefiniti</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;max-height:290px;overflow-y:auto;padding-right:2px;">
            ${rowsHTML}
          </div>
        </div>

        <div style="display:grid;grid-template-columns:112px 1fr auto;gap:6px;align-items:center;padding-top:4px;border-top:1px solid #ecece8;">
          <select class="adm-select" id="geko-add-type" style="padding:6px 8px;font-size:0.78rem;">
            <option value="text">Testo</option>
            <option value="emoji">Emoji</option>
            <option value="vector">Vettore</option>
          </select>
          <div id="geko-add-val-slot">
            <input type="text" class="adm-input" id="geko-add-val" autocomplete="off" data-lpignore="true" style="padding:6px 9px;font-size:0.8rem;" placeholder="Nuova frase per il fumetto...">
          </div>
          <button type="button" class="adm-btn is-sm is-primary" id="geko-add-btn">+ Aggiungi</button>
        </div>
      </div>
    `;

    renderMiniPreview();

    containerEl.querySelector("#geko-enabled-chk").addEventListener("change", (e) => {
      gCfg.enabled = e.target.checked;
      renderMiniPreview();
      notify();
    });

    containerEl.querySelector("#geko-thoughts-chk").addEventListener("change", (e) => {
      gCfg.thoughtsEnabled = e.target.checked;
      renderMiniPreview();
      notify();
    });

    containerEl.querySelector("#geko-default-mood").addEventListener("change", (e) => {
      gCfg.defaultMood = e.target.value || "auto";
      renderMiniPreview();
      notify();
    });

    containerEl.querySelectorAll("[data-geko-type]").forEach(sel => {
      sel.addEventListener("change", () => {
        const i = Number(sel.dataset.gekoType);
        const nextType = sel.value;
        gCfg.thoughts[i].type = nextType;
        if (nextType === "vector") {
          gCfg.thoughts[i].value = (vectors[0] && vectors[0].id) || "sun";
        } else if (nextType === "emoji") {
          gCfg.thoughts[i].value = "🦎";
        } else if (vectors.some(v => v.id === gCfg.thoughts[i].value)) {
          gCfg.thoughts[i].value = "Nuovo pensiero...";
        }
        render();
        notify();
      });
    });

    containerEl.querySelectorAll("[data-geko-val]").forEach(el => {
      const evt = el.tagName === "SELECT" ? "change" : "input";
      el.addEventListener(evt, () => {
        const i = Number(el.dataset.gekoVal);
        gCfg.thoughts[i].value = el.value;
        previewIdx = i;
        renderMiniPreview();
        notify();
      });
    });

    containerEl.querySelectorAll("[data-geko-up]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.gekoUp);
        if (i <= 0) return;
        [gCfg.thoughts[i - 1], gCfg.thoughts[i]] = [gCfg.thoughts[i], gCfg.thoughts[i - 1]];
        render();
        notify();
      });
    });

    containerEl.querySelectorAll("[data-geko-dn]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.gekoDn);
        if (i >= gCfg.thoughts.length - 1) return;
        [gCfg.thoughts[i], gCfg.thoughts[i + 1]] = [gCfg.thoughts[i + 1], gCfg.thoughts[i]];
        render();
        notify();
      });
    });

    containerEl.querySelectorAll("[data-geko-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        gCfg.thoughts.splice(Number(btn.dataset.gekoDel), 1);
        render();
        notify();
      });
    });

    const addTypeSel = containerEl.querySelector("#geko-add-type");
    const addValSlot = containerEl.querySelector("#geko-add-val-slot");
    const syncAddInput = () => {
      const t = addTypeSel.value;
      if (t === "vector") {
        addValSlot.innerHTML = `<select class="adm-select" id="geko-add-val" style="padding:6px 9px;font-size:0.8rem;">
          ${vectors.map(v => `<option value="${esc(v.id)}">${esc(v.label)}</option>`).join("")}
        </select>`;
      } else {
        addValSlot.innerHTML = `<input type="text" class="adm-input" id="geko-add-val" autocomplete="off" data-lpignore="true" style="padding:6px 9px;font-size:0.8rem;" placeholder="${t === "emoji" ? "Incolla emoji o simboli (es. ☀️)" : "Nuova frase per il fumetto..."}">`;
      }
    };
    addTypeSel.addEventListener("change", syncAddInput);

    containerEl.querySelector("#geko-add-btn").addEventListener("click", () => {
      const type = addTypeSel.value;
      const valEl = containerEl.querySelector("#geko-add-val");
      const val = String((valEl && valEl.value) || "").trim();
      if (!val) return;
      gCfg.thoughts.push({ type, value: val });
      previewIdx = gCfg.thoughts.length - 1;
      render();
      notify();
    });

    containerEl.querySelector("#geko-reset-btn").addEventListener("click", () => {
      if (!confirm("Ripristinare i pensieri predefiniti del Geko?")) return;
      gCfg.thoughts = ((Geko && Geko.DEFAULT_THOUGHTS) || []).map(t => ({ ...t }));
      previewIdx = 0;
      render();
      notify();
    });
  }

  function init(mountId, onChange) {
    containerEl = typeof mountId === "string" ? document.getElementById(mountId) : mountId;
    onChangeCb = typeof onChange === "function" ? onChange : () => {};
    if (!containerEl) return;
    render();
  }

  global.AdminGeko = {
    init,
    render
  };
})(window);
