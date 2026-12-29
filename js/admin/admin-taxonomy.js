/* ==========================================================================
   GIP-ARC - GESTORE CATEGORIE, VOCI NAVBAR, SOTTOTIPI & TAG (js/admin/admin-taxonomy.js)
   Permette di aggiungere, rimuovere, riordinare e rinominare le Categorie
   (che diventano automaticamente voci della barra di navigazione in alto +
   categorie dell'Editor Post), gestire sottotipi e tag suggeriti, e
   ripristinare i valori predefiniti.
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
  let navContainerEl = null;
  let onChangeCb = () => {};

  function getCore() {
    return global.AdminCore;
  }

  function ensureTaxonomyState() {
    const Core = getCore();
    const cfg = Core.state.siteConfig;
    cfg.categories = Core.getCategoriesConfig();
    if (!Array.isArray(cfg.suggestedTags)) {
      cfg.suggestedTags = [...DEFAULT_TAGS];
    }
  }

  function notify() {
    syncTagDatalist();
    try { onChangeCb(); } catch (_) {}
  }

  function addCategoryByName(rawName) {
    const Core = getCore();
    const label = String(rawName || "").trim();
    if (!label) return false;
    ensureTaxonomyState();
    const cats = Core.state.siteConfig.categories;
    const key = Core.slugifyCatKey(label);

    if (!key || (Core.RESERVED_NAV_KEYS && Core.RESERVED_NAV_KEYS.has(key))) {
      Core.showToast("Questo nome è riservato a una sezione fissa del sito.", "error");
      return false;
    }
    if (cats.some(c => c.key === key || c.label.toLowerCase() === label.toLowerCase())) {
      Core.showToast("Categoria / voce già presente.", "error");
      return false;
    }

    // Se ri-aggiunge una delle 4 categorie storiche (es. Making), ripristina i suoi sottotipi base
    const defMatch = Core.DEFAULT_CATEGORIES.find(d => d.key === key);
    const defaultSubs = defMatch ? [...defMatch.subtypes] : ["Personale", "Universitario", "Professionale"];

    cats.push({
      key,
      label,
      subtypes: defaultSubs
    });

    if (!Core.state.siteConfig.navLabels) Core.state.siteConfig.navLabels = {};
    Core.state.siteConfig.navLabels[key] = label;

    renderAll();
    notify();
    Core.showToast(`Voce "${label}" aggiunta alla barra in alto e all'Editor Post`, "ok");
    return true;
  }

  async function removeCategoryAt(idx) {
    const Core = getCore();
    ensureTaxonomyState();
    const cats = Core.state.siteConfig.categories;
    if (cats.length <= 1) {
      Core.showToast("Deve rimanere almeno una categoria attiva sul sito.", "error");
      return;
    }
    const cat = cats[idx];
    if (!cat) return;
    const usedCount = (Core.state.archivio || []).filter(p => Core.resolveTaxonomy(p).catKey === cat.key).length;
    const extraMsg = usedCount > 0
      ? `\n\nNota: ci sono ${usedCount} post salvati in "${cat.label}" (resteranno visibili in Archivio generale, ma la voce sparirà dalla barra in alto).`
      : "";
    const ok = await Core.confirmDialog(`Rimuovere la voce "${cat.label}" dalla barra di navigazione e dalle categorie?${extraMsg}`, {
      title: "Rimuovi categoria",
      confirmLabel: "Rimuovi",
      danger: true
    });
    if (!ok) {
      return;
    }
    cats.splice(idx, 1);
    renderAll();
    notify();
    Core.showToast(`Voce "${cat.label}" rimossa`, "ok");
  }

  function moveCategory(idx, dir) {
    const Core = getCore();
    ensureTaxonomyState();
    const cats = Core.state.siteConfig.categories;
    const target = idx + dir;
    if (target < 0 || target >= cats.length) return;
    [cats[idx], cats[target]] = [cats[target], cats[idx]];
    renderAll();
    notify();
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

  /* Pannello compatto in Sito -> Identità & Menu per aggiungere/togliere/riordinare voci barra */
  function renderNavbarCategoriesBox() {
    if (!navContainerEl) return;
    const Core = getCore();
    const { esc } = Core;
    ensureTaxonomyState();
    const cats = Core.state.siteConfig.categories;

    navContainerEl.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:8px;padding:12px;border:1px solid #e0e0dc;border-radius:12px;background:#fafaf8;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <strong style="font-size:0.82rem;">Voci Categorie nella barra in alto (${cats.length})</strong>
          <span class="adm-card-sub">Sincronizzate con l'Editor Post</span>
        </div>
        <div style="font-size:0.75rem;color:var(--muted);line-height:1.4;">
          Aggiungi, rinomina, riordina o rimuovi le categorie nella fascia di navigazione superiore.
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;">
          ${cats.map((cat, idx) => `
            <div style="display:grid;grid-template-columns:1fr auto auto auto;gap:6px;align-items:center;">
              <input type="text" class="adm-input" data-nav-cat-rename="${idx}" value="${esc(cat.label)}" autocomplete="off" data-lpignore="true" placeholder="Nome voce...">
              <button type="button" class="adm-btn is-sm" data-nav-cat-up="${idx}" ${idx === 0 ? "disabled" : ""} title="Sposta a sinistra nella barra">↑</button>
              <button type="button" class="adm-btn is-sm" data-nav-cat-dn="${idx}" ${idx === cats.length - 1 ? "disabled" : ""} title="Sposta a destra nella barra">↓</button>
              <button type="button" class="adm-btn is-sm is-danger" data-nav-cat-del="${idx}" ${cats.length <= 1 ? "disabled" : ""} title="Rimuovi voce dalla barra">✕</button>
            </div>
          `).join("")}
        </div>
        <div class="adm-url-row" style="margin-top:4px;">
          <input type="text" class="adm-input" id="nav-add-cat-input" autocomplete="off" data-lpignore="true" placeholder="Nuova voce / categoria (es. Fotografia, Making, Ricerca)...">
          <button type="button" class="adm-btn is-sm is-primary" id="nav-add-cat-btn">+ Aggiungi voce</button>
        </div>
      </div>
    `;

    navContainerEl.querySelectorAll("[data-nav-cat-rename]").forEach(inp => {
      inp.addEventListener("input", () => {
        const idx = Number(inp.dataset.navCatRename);
        const val = inp.value.trim();
        if (val && cats[idx]) {
          cats[idx].label = val;
          if (!Core.state.siteConfig.navLabels) Core.state.siteConfig.navLabels = {};
          Core.state.siteConfig.navLabels[cats[idx].key] = val;
          if (containerEl) render();
          notify();
        }
      });
    });

    navContainerEl.querySelectorAll("[data-nav-cat-up]").forEach(btn => {
      btn.addEventListener("click", () => moveCategory(Number(btn.dataset.navCatUp), -1));
    });
    navContainerEl.querySelectorAll("[data-nav-cat-dn]").forEach(btn => {
      btn.addEventListener("click", () => moveCategory(Number(btn.dataset.navCatDn), 1));
    });
    navContainerEl.querySelectorAll("[data-nav-cat-del]").forEach(btn => {
      btn.addEventListener("click", () => removeCategoryAt(Number(btn.dataset.navCatDel)));
    });

    const addInp = navContainerEl.querySelector("#nav-add-cat-input");
    const addBtn = navContainerEl.querySelector("#nav-add-cat-btn");
    const doAdd = () => {
      if (addCategoryByName(addInp?.value)) {
        if (addInp) addInp.value = "";
      }
    };
    if (addBtn) addBtn.addEventListener("click", doAdd);
    if (addInp) {
      addInp.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          doAdd();
        }
      });
    }
  }

  function render() {
    if (!containerEl) return;
    const Core = getCore();
    const { esc } = Core;
    ensureTaxonomyState();

    const cats = Core.state.siteConfig.categories;
    const tags = Core.state.siteConfig.suggestedTags;

    const addCatBarHTML = `
      <div style="border:1.5px solid #141414;border-radius:12px;padding:12px;background:#ffffff;display:flex;flex-direction:column;gap:8px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <strong style="font-size:0.84rem;">Aggiungi nuova categoria / voce nella barra in alto</strong>
          <span class="adm-card-sub">${cats.length} attive</span>
        </div>
        <div class="adm-url-row">
          <input type="text" class="adm-input" id="tax-new-cat-input" autocomplete="off" data-lpignore="true" placeholder="Es. Fotografia, Installazioni, Making, Ricerca...">
          <button type="button" class="adm-btn is-primary is-sm" id="tax-new-cat-btn">+ Nuova categoria</button>
        </div>
      </div>
    `;

    const catsHTML = cats.map((cat, cIdx) => `
      <div style="border:1px solid #e0e0dc;border-radius:12px;padding:12px;background:#fafaf8;display:flex;flex-direction:column;gap:10px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:8px;flex:1;min-width:180px;">
            <span class="adm-card-sub" style="background:#ecece8;padding:3px 7px;border-radius:6px;">#${esc(cat.key)}</span>
            <input type="text" class="adm-input" data-tax-cat-label="${cIdx}" value="${esc(cat.label)}" autocomplete="off" style="padding:6px 9px;font-weight:700;" placeholder="Nome categoria">
          </div>
          <div style="display:flex;align-items:center;gap:5px;">
            <span class="adm-card-sub" style="margin-right:4px;">${cat.subtypes.length} sottotipi</span>
            <button type="button" class="adm-btn is-sm" data-tax-cat-up="${cIdx}" ${cIdx === 0 ? "disabled" : ""} title="Sposta categoria su">↑</button>
            <button type="button" class="adm-btn is-sm" data-tax-cat-dn="${cIdx}" ${cIdx === cats.length - 1 ? "disabled" : ""} title="Sposta categoria giù">↓</button>
            <button type="button" class="adm-btn is-sm is-danger" data-tax-cat-del="${cIdx}" ${cats.length <= 1 ? "disabled" : ""} title="Rimuovi categoria">Rimuovi</button>
          </div>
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

        <div class="adm-url-row">
          <input type="text" class="adm-input" data-tax-add-input="${cIdx}" autocomplete="off" style="padding:6px 9px;font-size:0.8rem;" placeholder="Nuovo sottotipo per ${esc(cat.label)}...">
          <button type="button" class="adm-btn is-sm" data-tax-add-btn="${cIdx}">+ Sottotipo</button>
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

        <div class="adm-url-row">
          <input type="text" class="adm-input" id="tax-add-tag-input" autocomplete="off" style="padding:6px 9px;font-size:0.8rem;" placeholder="Aggiungi tag suggerito (es. Scissor Structure, ULB)...">
          <button type="button" class="adm-btn is-sm" id="tax-add-tag-btn">+ Tag</button>
        </div>
      </div>
    `;

    containerEl.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:10px;">
        ${addCatBarHTML}
        ${catsHTML}
        ${tagsHTML}
        <div style="display:flex;justify-content:flex-end;">
          <button type="button" class="adm-btn is-sm is-danger" id="tax-reset-defaults">↺ Ripristina categorie predefinite</button>
        </div>
      </div>
    `;

    bindEvents();
  }

  function renderAll() {
    render();
    renderNavbarCategoriesBox();
  }

  function bindEvents() {
    const Core = getCore();
    const cats = Core.state.siteConfig.categories;
    const tags = Core.state.siteConfig.suggestedTags;

    const newCatInp = containerEl.querySelector("#tax-new-cat-input");
    const newCatBtn = containerEl.querySelector("#tax-new-cat-btn");
    const doNewCat = () => {
      if (addCategoryByName(newCatInp?.value)) {
        if (newCatInp) newCatInp.value = "";
      }
    };
    if (newCatBtn) newCatBtn.addEventListener("click", doNewCat);
    if (newCatInp) {
      newCatInp.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          doNewCat();
        }
      });
    }

    containerEl.querySelectorAll("[data-tax-cat-up]").forEach(btn => {
      btn.addEventListener("click", () => moveCategory(Number(btn.dataset.taxCatUp), -1));
    });
    containerEl.querySelectorAll("[data-tax-cat-dn]").forEach(btn => {
      btn.addEventListener("click", () => moveCategory(Number(btn.dataset.taxCatDn), 1));
    });
    containerEl.querySelectorAll("[data-tax-cat-del]").forEach(btn => {
      btn.addEventListener("click", () => removeCategoryAt(Number(btn.dataset.taxCatDel)));
    });

    containerEl.querySelectorAll("[data-tax-cat-label]").forEach(inp => {
      inp.addEventListener("input", () => {
        const idx = Number(inp.dataset.taxCatLabel);
        const val = inp.value.trim();
        if (val && cats[idx]) {
          cats[idx].label = val;
          if (!Core.state.siteConfig.navLabels) Core.state.siteConfig.navLabels = {};
          Core.state.siteConfig.navLabels[cats[idx].key] = val;
          renderNavbarCategoriesBox();
          notify();
        }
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
      resetBtn.addEventListener("click", async () => {
        const ok = await Core.confirmDialog(
          "Ripristinare le 4 categorie predefinite (Progetti, Viaggi, Making, Coding), sottotipi e tag?",
          { title: "Ripristina predefiniti", confirmLabel: "Ripristina", danger: true }
        );
        if (!ok) return;
        Core.state.siteConfig.categories = JSON.parse(JSON.stringify(Core.DEFAULT_CATEGORIES));
        Core.state.siteConfig.suggestedTags = [...DEFAULT_TAGS];
        renderAll();
        notify();
        Core.showToast("Categorie e sottotipi ripristinati ai predefiniti", "ok");
      });
    }
  }

  function init(mountId, onChange, navMountId) {
    containerEl = document.getElementById(mountId);
    navContainerEl = navMountId ? document.getElementById(navMountId) : document.getElementById("navbar-categories-mount");
    onChangeCb = typeof onChange === "function" ? onChange : () => {};
    ensureTaxonomyState();
    renderAll();
    syncTagDatalist();
  }

  global.AdminTaxonomy = {
    DEFAULT_TAGS,
    init,
    render: renderAll,
    renderNavbarCategoriesBox,
    syncTagDatalist
  };
})(window);
