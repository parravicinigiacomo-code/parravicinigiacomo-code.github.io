/* ==========================================================================
   GIP-ARC - MOTORE TENDINE PERSONALIZZATE (js/custom-select.js)
   Sostituisce in modo progressivo e 100% retrocompatibile tutti i <select>
   su Sito Pubblico e Studio Admin (con supporto <optgroup>, ricerca rapida,
   tastiera, MutationObserver e Bottom Sheet su mobile <= 780px).
   ========================================================================== */

(function (global) {
  "use strict";

  const instances = new WeakMap();
  const allSelects = new Set();

  let layerEl = null;
  let panelEl = null;
  let sheetTitleEl = null;
  let searchWrapEl = null;
  let searchInputEl = null;
  let optionsEl = null;
  let activeInstance = null;
  let rootObserver = null;

  const nativeValueDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value");
  const nativeIdxDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "selectedIndex");

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function isMobileSheet() {
    return global.innerWidth <= 780;
  }

  function inferTitle(selectEl) {
    if (selectEl.dataset.selectTitle) return selectEl.dataset.selectTitle;
    if (selectEl.getAttribute("aria-label")) return selectEl.getAttribute("aria-label");
    if (selectEl.id) {
      const lbl = document.querySelector(`label[for="${CSS.escape(selectEl.id)}"]`);
      if (lbl) {
        const clone = lbl.cloneNode(true);
        clone.querySelectorAll(".val-badge").forEach(b => b.remove());
        const t = clone.textContent.trim();
        if (t) return t;
      }
    }
    const parentField = selectEl.closest(".field");
    if (parentField) {
      const lbl = parentField.querySelector("label");
      if (lbl) {
        const t = lbl.textContent.trim();
        if (t) return t;
      }
    }
    return "Seleziona opzione";
  }

  function ensureLayer() {
    if (layerEl && document.body.contains(layerEl)) return layerEl;
    layerEl = document.createElement("div");
    layerEl.className = "gsel-layer";
    layerEl.innerHTML = `
      <div class="gsel-backdrop" data-gsel-close></div>
      <div class="gsel-panel" role="listbox">
        <div class="gsel-sheet-head">
          <div class="gsel-sheet-handle" aria-hidden="true"></div>
          <div class="gsel-sheet-title-row">
            <span class="gsel-sheet-title">Seleziona</span>
            <button type="button" class="gsel-sheet-close" data-gsel-close>Chiudi</button>
          </div>
        </div>
        <div class="gsel-search-wrap" style="display:none;">
          <input type="search" class="gsel-search-input" placeholder="Filtra opzioni..." autocomplete="off">
        </div>
        <div class="gsel-options"></div>
      </div>
    `;
    document.body.appendChild(layerEl);

    panelEl = layerEl.querySelector(".gsel-panel");
    sheetTitleEl = layerEl.querySelector(".gsel-sheet-title");
    searchWrapEl = layerEl.querySelector(".gsel-search-wrap");
    searchInputEl = layerEl.querySelector(".gsel-search-input");
    optionsEl = layerEl.querySelector(".gsel-options");

    layerEl.querySelectorAll("[data-gsel-close]").forEach(el => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        closeMenu(true);
      });
    });

    searchInputEl.addEventListener("input", () => {
      if (activeInstance) renderOptionsList(activeInstance, searchInputEl.value);
    });

    searchInputEl.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeMenu(true);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        focusFirstOption();
      }
    });

    optionsEl.addEventListener("keydown", (e) => {
      const btns = Array.from(optionsEl.querySelectorAll(".gsel-opt:not(:disabled)"));
      if (!btns.length) return;
      const curIdx = btns.indexOf(document.activeElement);
      if (e.key === "ArrowDown") {
        e.preventDefault();
        const next = btns[(curIdx + 1) % btns.length];
        if (next) next.focus();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const prev = btns[(curIdx - 1 + btns.length) % btns.length];
        if (prev) prev.focus();
      } else if (e.key === "Escape") {
        e.preventDefault();
        closeMenu(true);
      }
    });

    global.addEventListener("resize", () => {
      if (activeInstance) positionPanel(activeInstance);
    });

    global.addEventListener("scroll", (e) => {
      if (!activeInstance || isMobileSheet()) return;
      if (panelEl && panelEl.contains(e.target)) return;
      positionPanel(activeInstance);
    }, true);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && activeInstance) {
        closeMenu(true);
      }
    });

    bindBottomSheetSwipe();

    return layerEl;
  }

  function resetSheetDragStyles() {
    if (!layerEl || !panelEl) return;
    layerEl.classList.remove("is-dragging");
    panelEl.style.transform = "";
    const backdrop = layerEl.querySelector(".gsel-backdrop");
    if (backdrop) backdrop.style.opacity = "";
  }

  function bindBottomSheetSwipe() {
    if (!panelEl || !layerEl) return;
    const backdropEl = layerEl.querySelector(".gsel-backdrop");
    const headEl = layerEl.querySelector(".gsel-sheet-head");

    let tracking = false;
    let dragging = false;
    let startY = 0;
    let startX = 0;
    let lastY = 0;
    let startTime = 0;
    let startedOnHead = false;

    panelEl.addEventListener("touchstart", (e) => {
      if (!activeInstance || !isMobileSheet() || e.touches.length !== 1) return;
      if (e.target.closest(".gsel-sheet-close")) return;
      const t = e.touches[0];
      startedOnHead = Boolean(headEl && headEl.contains(e.target));
      // Avvia swipe dall'header oppure dalla lista opzioni solo se siamo gia in cima allo scroll
      if (!startedOnHead && optionsEl && optionsEl.contains(e.target) && optionsEl.scrollTop > 2) {
        tracking = false;
        return;
      }
      tracking = true;
      dragging = false;
      startY = t.clientY;
      startX = t.clientX;
      lastY = t.clientY;
      startTime = performance.now();
    }, { passive: true });

    panelEl.addEventListener("touchmove", (e) => {
      if (!tracking || !activeInstance || !isMobileSheet() || e.touches.length !== 1) return;
      const t = e.touches[0];
      const dy = t.clientY - startY;
      const dx = t.clientX - startX;

      if (!dragging) {
        if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 10) {
          tracking = false;
          return;
        }
        if (dy <= 6) {
          if (dy < -6 && !startedOnHead) tracking = false;
          return;
        }
        if (!startedOnHead && optionsEl && optionsEl.scrollTop > 2) {
          tracking = false;
          return;
        }
        dragging = true;
        layerEl.classList.add("is-dragging");
      }

      if (e.cancelable) e.preventDefault();
      lastY = t.clientY;
      const clampedY = Math.max(0, dy);
      panelEl.style.transform = `translateY(${clampedY.toFixed(1)}px)`;
      if (backdropEl) {
        const panelH = Math.max(220, panelEl.offsetHeight || 320);
        const fade = Math.max(0.15, 1 - clampedY / (panelH * 0.95));
        backdropEl.style.opacity = fade.toFixed(3);
      }
    }, { passive: false });

    const finishSwipe = () => {
      if (!tracking) return;
      const wasDragging = dragging;
      tracking = false;
      dragging = false;
      if (!wasDragging) return;

      const dy = Math.max(0, lastY - startY);
      const elapsed = Math.max(16, performance.now() - startTime);
      const velocity = dy / elapsed; // px/ms
      const threshold = Math.min(96, Math.max(64, (panelEl.offsetHeight || 300) * 0.22));

      layerEl.classList.remove("is-dragging");
      if (backdropEl) backdropEl.style.opacity = "";

      if (dy >= threshold || (dy > 28 && velocity > 0.55)) {
        panelEl.style.transform = "";
        closeMenu(true);
      } else {
        panelEl.style.transform = "";
      }
    };

    panelEl.addEventListener("touchend", finishSwipe, { passive: true });
    panelEl.addEventListener("touchcancel", () => {
      tracking = false;
      dragging = false;
      resetSheetDragStyles();
    }, { passive: true });
  }

  function focusFirstOption() {
    if (!optionsEl) return;
    const sel = optionsEl.querySelector(".gsel-opt.is-selected:not(:disabled)")
      || optionsEl.querySelector(".gsel-opt:not(:disabled)");
    if (sel) sel.focus();
  }

  function collectItems(selectEl) {
    const out = [];
    Array.from(selectEl.children).forEach(child => {
      if (child.tagName === "OPTGROUP") {
        const groupLabel = child.label || "";
        const opts = Array.from(child.children).filter(c => c.tagName === "OPTION");
        if (opts.length) {
          out.push({ type: "group", label: groupLabel });
          opts.forEach(opt => {
            out.push({
              type: "option",
              value: opt.value,
              label: opt.textContent,
              disabled: opt.disabled,
              selected: opt.selected,
              optionEl: opt
            });
          });
        }
      } else if (child.tagName === "OPTION") {
        out.push({
          type: "option",
          value: child.value,
          label: child.textContent,
          disabled: child.disabled,
          selected: child.selected,
          optionEl: child
        });
      }
    });
    return out;
  }

  function renderOptionsList(inst, filterQuery = "") {
    const q = String(filterQuery || "").trim().toLowerCase();
    const rawItems = collectItems(inst.selectEl);
    optionsEl.innerHTML = "";

    let pendingGroup = null;
    let renderedCount = 0;

    rawItems.forEach((item) => {
      if (item.type === "group") {
        pendingGroup = item.label;
        return;
      }
      if (q && !item.label.toLowerCase().includes(q)) {
        return;
      }
      if (pendingGroup !== null) {
        const gEl = document.createElement("div");
        gEl.className = "gsel-group-title";
        gEl.textContent = pendingGroup;
        optionsEl.appendChild(gEl);
        pendingGroup = null;
      }

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `gsel-opt${item.selected ? " is-selected" : ""}`;
      btn.setAttribute("role", "option");
      btn.setAttribute("aria-selected", String(Boolean(item.selected)));
      if (item.disabled) btn.disabled = true;

      btn.innerHTML = `
        <span class="gsel-opt-text">${esc(item.label)}</span>
        <svg class="gsel-opt-check" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polyline points="4 10.5 8.2 14.5 16 6"></polyline>
        </svg>
      `;

      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (item.disabled) return;
        selectOption(inst, item.optionEl);
      });

      optionsEl.appendChild(btn);
      renderedCount++;
    });

    if (renderedCount === 0) {
      const empty = document.createElement("div");
      empty.className = "gsel-empty";
      empty.textContent = "Nessuna opzione trovata.";
      optionsEl.appendChild(empty);
    }
  }

  function selectOption(inst, optionEl) {
    const sel = inst.selectEl;
    const prevVal = sel.value;
    const prevIdx = sel.selectedIndex;
    optionEl.selected = true;
    syncInstanceUI(inst);
    closeMenu(true);

    if (sel.value !== prevVal || sel.selectedIndex !== prevIdx) {
      sel.dispatchEvent(new Event("input", { bubbles: true }));
      sel.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }

  function positionPanel(inst) {
    if (!layerEl || !panelEl) return;
    const sheet = isMobileSheet();
    layerEl.classList.toggle("is-sheet", sheet);
    if (sheet) {
      panelEl.style.left = "";
      panelEl.style.top = "";
      panelEl.style.width = "";
      return;
    }

    const rect = inst.triggerEl.getBoundingClientRect();
    const vw = global.innerWidth;
    const vh = global.innerHeight;
    const minW = Math.max(rect.width, 200);
    const width = Math.min(Math.max(minW, 210), Math.min(360, vw - 24));
    let left = rect.left;
    if (left + width > vw - 12) left = Math.max(12, vw - width - 12);

    panelEl.style.width = `${Math.round(width)}px`;
    panelEl.style.left = `${Math.round(left)}px`;

    const panelH = Math.min(panelEl.offsetHeight || 280, 380);
    const spaceBelow = vh - rect.bottom - 14;
    const spaceAbove = rect.top - 14;

    if (spaceBelow < panelH && spaceAbove > spaceBelow) {
      const top = Math.max(12, rect.top - panelH - 6);
      panelEl.style.top = `${Math.round(top)}px`;
    } else {
      panelEl.style.top = `${Math.round(rect.bottom + 6)}px`;
    }
  }

  function openMenu(inst) {
    if (inst.selectEl.disabled) return;
    if (activeInstance === inst) {
      closeMenu(true);
      return;
    }
    if (activeInstance) closeMenu(false);

    ensureLayer();
    activeInstance = inst;
    inst.hostEl.classList.add("is-open");
    inst.triggerEl.setAttribute("aria-expanded", "true");

    const title = inferTitle(inst.selectEl);
    sheetTitleEl.textContent = title;

    const totalOpts = inst.selectEl.querySelectorAll("option").length;
    const showSearch = totalOpts >= 12;
    searchWrapEl.style.display = showSearch ? "block" : "none";
    searchInputEl.value = "";

    renderOptionsList(inst, "");
    layerEl.classList.toggle("is-sheet", isMobileSheet());
    positionPanel(inst);

    requestAnimationFrame(() => {
      if (!layerEl) return;
      layerEl.classList.add("is-open");
      positionPanel(inst);

      const selectedBtn = optionsEl.querySelector(".gsel-opt.is-selected");
      if (selectedBtn && selectedBtn.scrollIntoView) {
        selectedBtn.scrollIntoView({ block: "nearest" });
      }
      if (showSearch && !isMobileSheet()) {
        searchInputEl.focus();
      } else {
        focusFirstOption();
      }
    });
  }

  function closeMenu(restoreFocus = false) {
    resetSheetDragStyles();
    if (!activeInstance) return;
    const prev = activeInstance;
    activeInstance = null;
    prev.hostEl.classList.remove("is-open");
    prev.triggerEl.setAttribute("aria-expanded", "false");
    if (layerEl) {
      layerEl.classList.remove("is-open");
    }
    if (restoreFocus && prev.triggerEl && document.body.contains(prev.triggerEl)) {
      try { prev.triggerEl.focus({ preventScroll: true }); } catch (_) {}
    }
  }

  function syncInstanceUI(inst) {
    if (!inst || !inst.selectEl) return;
    const sel = inst.selectEl;
    const opt = sel.options[sel.selectedIndex] || sel.options[0];
    inst.labelEl.textContent = opt ? opt.textContent : "-";
    inst.triggerEl.disabled = Boolean(sel.disabled);
    inst.hostEl.classList.toggle("is-hidden", sel.classList.contains("is-hidden") || sel.style.display === "none");
  }

  function hookPropertySync(selectEl, inst) {
    if (selectEl.__gselHooked) return;
    selectEl.__gselHooked = true;

    if (nativeValueDesc && nativeValueDesc.get && nativeValueDesc.set) {
      Object.defineProperty(selectEl, "value", {
        configurable: true,
        enumerable: true,
        get() {
          return nativeValueDesc.get.call(this);
        },
        set(val) {
          nativeValueDesc.set.call(this, val);
          syncInstanceUI(inst);
        }
      });
    }

    if (nativeIdxDesc && nativeIdxDesc.get && nativeIdxDesc.set) {
      Object.defineProperty(selectEl, "selectedIndex", {
        configurable: true,
        enumerable: true,
        get() {
          return nativeIdxDesc.get.call(this);
        },
        set(idx) {
          nativeIdxDesc.set.call(this, idx);
          syncInstanceUI(inst);
        }
      });
    }
  }

  function upgradeSelect(selectEl) {
    if (!selectEl || selectEl.tagName !== "SELECT") return;
    if (selectEl.dataset.nativeSelect === "true" || selectEl.classList.contains("goog-te-combo") || selectEl.multiple) {
      return;
    }
    if (instances.has(selectEl)) {
      syncInstanceUI(instances.get(selectEl));
      return;
    }
    if (!selectEl.parentNode) return;

    const isFilter = selectEl.classList.contains("filter-select");
    const isCompact = selectEl.classList.contains("cantiere-sec-select")
      || (selectEl.getAttribute("style") || "").includes("font-size:0.74rem");
    const isFull = !isFilter && !selectEl.classList.contains("cantiere-sec-select");

    const hostEl = document.createElement("div");
    hostEl.className = [
      "gsel-host",
      isFull ? "is-full" : "",
      isFilter ? "is-filter-select" : "",
      isCompact ? "is-compact" : ""
    ].filter(Boolean).join(" ");

    // Copia eventuali larghezze/margin inline significativi sul wrapper (es. max-width:190px)
    if (selectEl.style.maxWidth) hostEl.style.maxWidth = selectEl.style.maxWidth;
    if (selectEl.style.flex) hostEl.style.flex = selectEl.style.flex;

    const triggerEl = document.createElement("button");
    triggerEl.type = "button";
    triggerEl.className = "gsel-trigger";
    triggerEl.setAttribute("aria-haspopup", "listbox");
    triggerEl.setAttribute("aria-expanded", "false");
    const ariaLbl = inferTitle(selectEl);
    if (ariaLbl) triggerEl.setAttribute("aria-label", ariaLbl);

    triggerEl.innerHTML = `
      <span class="gsel-label"></span>
      <svg class="gsel-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polyline points="6 9 12 15 18 9"></polyline>
      </svg>
    `;

    const labelEl = triggerEl.querySelector(".gsel-label");

    selectEl.parentNode.insertBefore(hostEl, selectEl);
    hostEl.appendChild(triggerEl);
    hostEl.appendChild(selectEl);

    selectEl.classList.add("gsel-native-sr");
    selectEl.tabIndex = -1;
    selectEl.setAttribute("aria-hidden", "true");

    const inst = { selectEl, hostEl, triggerEl, labelEl };
    instances.set(selectEl, inst);
    allSelects.add(selectEl);

    hookPropertySync(selectEl, inst);
    syncInstanceUI(inst);

    triggerEl.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      openMenu(inst);
    });

    triggerEl.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openMenu(inst);
      }
    });

    selectEl.addEventListener("change", () => syncInstanceUI(inst));

    // Osserva aggiornamenti dinamici delle <option> o attributi disabled/class
    const mo = new MutationObserver(() => {
      syncInstanceUI(inst);
      if (activeInstance === inst) {
        renderOptionsList(inst, searchInputEl ? searchInputEl.value : "");
      }
    });
    mo.observe(selectEl, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["disabled", "class", "selected"]
    });
    inst.observer = mo;
  }

  function scan(root) {
    const scope = root || document;
    if (!scope.querySelectorAll) return;
    if (scope.tagName === "SELECT") upgradeSelect(scope);
    scope.querySelectorAll("select").forEach(upgradeSelect);
  }

  function refresh(root) {
    scan(root);
    allSelects.forEach(sel => {
      if (!document.body.contains(sel)) {
        const inst = instances.get(sel);
        if (inst && inst.observer) inst.observer.disconnect();
        allSelects.delete(sel);
        return;
      }
      if (!root || root.contains(sel)) {
        syncInstanceUI(instances.get(sel));
      }
    });
  }

  function init() {
    scan(document.body);
    if (!rootObserver && typeof MutationObserver !== "undefined") {
      rootObserver = new MutationObserver((mutations) => {
        for (const m of mutations) {
          m.addedNodes.forEach(node => {
            if (node.nodeType === 1) scan(node);
          });
        }
      });
      rootObserver.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  global.GiparcSelect = {
    init,
    scan,
    refresh,
    close: () => closeMenu(false)
  };
})(window);
