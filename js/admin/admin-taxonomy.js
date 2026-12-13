/* ==========================================================================
   GIP-ARC — GESTORE TASSONOMIA PERSONALIZZABILE (js/admin/admin-taxonomy.js)
   Permette di rinominare categorie, aggiungere/rinominare/riordinare/rimuovere
   sottotipi e tag suggeriti, e ripristinare i valori predefiniti.
   ========================================================================== */

(function (global) {
  "use strict";

  const DEFAULT_TAGS = [
    "Architettura",
    "ULB",
    "PoliMi",
    "Erasmus",
    "BIM",
    "Parametrico",
    "FabLab",
    "Python"
  ];

  let containerEl = null;
  let onChangeCb = () => {};

  function getCore() {
    return global.AdminCore;
  }

  function ensureTaxonomyState() {
    const Core = getCore();
    const cfg = Core.state.siteConfig;

    if (!Array.isArray(cfg.categories) || !cfg.categories.length) {
      cfg.categories = Core.getCategoriesConfig();
    } else {
      cfg.categories = Core.getCategoriesConfig();
    }

    if (!Array.isArray(cfg.suggestedTags)) {
      cfg.suggestedTags = [...DEFAULT_TAGS];
    }
  }

  function notify() {
    syncTagDatalist();
    try { onChangeCb(); } catch (_) {}
  }

  function syncTagDatalist() {
    const Core = getCore();
    const dl = document.getElementById("p-tema-list");
    if (!dl) return;
    const cfgTags = Array.isArray(Core.state.siteConfig.suggestedTags)
      ? Core.state.siteConfig.suggestedTags
      : DEFAULT_TAGS;
    const postTags = (Core.state.archivio || [])
      .map(p => String(p.tema || "").trim())
      .filter(Boolean);
    const merged = [...new Set([...cfgTags, ...postTags])].filter(Boolean);
    dl.innerHTML = merged.map(t => `<option value="${Core.esc(t)}"></option>`).join("");
  }

  function render() {
    if (!containerEl) return;
    const Core = getCore();
    const { esc } = Core;
    ensureTaxonomyState();

    const cats = Core.state.siteConfig.categories;
    const tags = Core.state.siteConfig.suggestedTags;

    const catsHTML = cats.map((cat, cIdx) => `
      <div style="border:1px solid #e0e0dc;border-radius:12px;padding:12px;background:#fafaf8;display:flex;flex-direction:column;gap:10px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <div style="display:flex;align-items:center;gap:8px;flex:1;min-width:0;">
            <span class="adm-card-sub" style="background:#ecece8;padding:3px 7px;border-radius:6px;">#${esc(cat.key)}</span>
            <input type="text" class="adm-input" data-tax-cat-label="${cIdx}" value="${esc(cat.label)}" autocomplete="off" style="padding:6px 9px;font-weight:700;max-width:220px;" placeholder="Nome categoria">
          </div>
          <span class="adm-card-sub">${cat.subtypes.length} sottotipi</span>
        </div>

        <div style="display:flex;flex-direction:column;gap:6px;">
          ${cat.subtypes.map((sub, sIdx) => `
            <div style="display:grid;grid-template-columns:1fr auto auto auto;gap:5px;align-items:center;">
              <input type="text" class="adm-input" data-tax-sub="${cIdx}:${sIdx}" value="${esc(sub)}" autocomplete="off" style="padding:5px 8px;font-size:0.8rem;" placeholder="Nome sottotipo">
              <button type="button" class="adm-btn is-sm" data-tax-up="${cIdx}:${sIdx}" ${sIdx === 0 ? "disabled" : ""} title="Sposta su">↑</button>
              <button type="button" class="adm-btn is-sm" data-tax-dn="${cIdx}:${sIdx}" ${sIdx === cat.subtypes.length - 1 ? "disabled" : ""} title="Sposta giù">↓</button>
              <button type="button" class="adm-btn is-sm is-danger" data-tax-del="${cIdx}:${sIdx}" title="Rimuovi sottotipo">✕</button>
            </div>
          `).join("")}
        </div>

        <div style="display:flex;gap:6px;">
          <input type="text" class="adm-input" data-tax-add-input="${cIdx}" autocomplete="off" style="padding:6px 9px;font-size:0.8rem;" placeholder="Nuovo sottotipo per ${esc(cat.label)}...">
          <button type="button" class="adm-btn is-sm" data-tax-add-btn="${cIdx}">+ Aggiungi</button>
        </div>
      </div>
    `).join("");

    const tagsHTML = `
      <div style="border:1px solid #e0e0dc;border-radius:12px;padding:12px;background:#fafaf8;display:flex;flex-direction:column;gap:10px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <strong style="font-size:0.82rem;">Tag / Temi suggeriti (autocompletamento)</strong>
          <span class="adm-card-sub">${tags.length} tag</span>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${tags.length ? tags.map((t, tIdx) => `
            <span style="display:inline-flex;align-items:center;gap:5px;padding:4px 8px;background:#ffffff;border:1px solid #d4d4cf;border-radius:8px;font-size:0.78rem;font-weight:600;">
              <span>${esc(t)}</span>
              <button type="button" data-tax-tag-del="${tIdx}" style="border:none;background:transparent;color:#c7413d;cursor:pointer;font-weight:700;padding:0 2px;line-height:1;" title="Rimuovi tag">✕</button>
            </span>
          `).join("") : `<span style="font-size:0.78rem;color:var(--muted);">Nessun tag suggerito.</span>`}
        </div>

        <div style="display:flex;gap:6px;">
          <input type="text" class="adm-input" id="tax-add-tag-input" autocomplete="off" style="padding:6px 9px;font-size:0.8rem;" placeholder="Aggiungi tag suggerito (es. Scissor Structure, ULB)...">
          <button type="button" class="adm-btn is-sm" id="tax-add-tag-btn">+ Tag</button>
        </div>
      </div>
    `;

    containerEl.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:10px;">
        ${catsHTML}
        ${tagsHTML}
        <div style="display:flex;justify-content:flex-end;">
          <button type="button" class="adm-btn is-sm is-danger" id="tax-reset-defaults">↺ Ripristina tassonomia predefinita</button>
        </div>
      </div>
    `;

    bindEvents();
  }

  function bindEvents() {
    const Core = getCore();
    const cats = Core.state.siteConfig.categories;
    const tags = Core.state.siteConfig.suggestedTags;

    containerEl.querySelectorAll("[data-tax-cat-label]").forEach(inp => {
      inp.addEventListener("input", () => {
        const idx = Number(inp.dataset.taxCatLabel);
        const val = inp.value.trim();
        if (val) cats[idx].label = val;
        notify();
      });
    });

    containerEl.querySelectorAll("[data-tax-sub]").forEach(inp => {
      inp.addEventListener("input", () => {
        const [cIdx, sIdx] = inp.dataset.taxSub.split(":").map(Number);
        cats[cIdx].subtypes[sIdx] = inp.value.trim();
        notify();
      });
    });

    containerEl.querySelectorAll("[data-tax-up]").forEach(btn => {
      btn.addEventListener("click", () => {
        const [cIdx, sIdx] = btn.dataset.taxUp.split(":").map(Number);
        if (sIdx <= 0) return;
        const arr = cats[cIdx].subtypes;
        [arr[sIdx - 1], arr[sIdx]] = [arr[sIdx], arr[sIdx - 1]];
        render();
        notify();
      });
    });

    containerEl.querySelectorAll("[data-tax-dn]").forEach(btn => {
      btn.addEventListener("click", () => {
        const [cIdx, sIdx] = btn.dataset.taxDn.split(":").map(Number);
        const arr = cats[cIdx].subtypes;
        if (sIdx >= arr.length - 1) return;
        [arr[sIdx], arr[sIdx + 1]] = [arr[sIdx + 1], arr[sIdx]];
        render();
        notify();
      });
    });

    containerEl.querySelectorAll("[data-tax-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        const [cIdx, sIdx] = btn.dataset.taxDel.split(":").map(Number);
        cats[cIdx].subtypes.splice(sIdx, 1);
        render();
        notify();
      });
    });

    containerEl.querySelectorAll("[data-tax-add-btn]").forEach(btn => {
      const cIdx = Number(btn.dataset.taxAddBtn);
      const inp = containerEl.querySelector(`[data-tax-add-input="${cIdx}"]`);
      const doAdd = () => {
        const val = (inp?.value || "").trim();
        if (!val) return;
        if (cats[cIdx].subtypes.some(x => x.toLowerCase() === val.toLowerCase())) {
          Core.showToast("Sottotipo già presente in questa categoria", "error");
          return;
        }
        cats[cIdx].subtypes.push(val);
        render();
        notify();
      };
      btn.addEventListener("click", doAdd);
      if (inp) {
        inp.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            doAdd();
          }
        });
      }
    });

    containerEl.querySelectorAll("[data-tax-tag-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        tags.splice(Number(btn.dataset.taxTagDel), 1);
        render();
        notify();
      });
    });

    const addTagBtn = containerEl.querySelector("#tax-add-tag-btn");
    const addTagInp = containerEl.querySelector("#tax-add-tag-input");
    const doAddTag = () => {
      const val = (addTagInp?.value || "").trim();
      if (!val) return;
      if (!tags.some(x => x.toLowerCase() === val.toLowerCase())) {
        tags.push(val);
      }
      render();
      notify();
    };
    if (addTagBtn) addTagBtn.addEventListener("click", doAddTag);
    if (addTagInp) {
      addTagInp.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          doAddTag();
        }
      });
    }

    const resetBtn = containerEl.querySelector("#tax-reset-defaults");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        if (!confirm("Ripristinare le 4 categorie, tutti i sottotipi e i tag predefiniti?")) return;
        Core.state.siteConfig.categories = JSON.parse(JSON.stringify(Core.DEFAULT_CATEGORIES));
        Core.state.siteConfig.suggestedTags = [...DEFAULT_TAGS];
        render();
        notify();
        Core.showToast("Tassonomia ripristinata ai valori predefiniti", "ok");
      });
    }
  }

  function init(mountId, onChange) {
    containerEl = document.getElementById(mountId);
    onChangeCb = typeof onChange === "function" ? onChange : () => {};
    ensureTaxonomyState();
    render();
    syncTagDatalist();
  }

  global.AdminTaxonomy = {
    DEFAULT_TAGS,
    init,
    render,
    syncTagDatalist
  };
})(window);
