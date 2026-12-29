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

  /* ================= MOTORE CONDIVISO BOTTOM SHEET 60FPS + OVERLAY HISTORY ================= */
  let bodyLockCount = 0;
  function lockBody() {
    bodyLockCount++;
    if (bodyLockCount === 1) {
      document.documentElement.classList.add("giparc-sheet-locked");
      document.body.classList.add("giparc-sheet-locked");
    }
  }
  function unlockBody() {
    bodyLockCount = Math.max(0, bodyLockCount - 1);
    if (bodyLockCount === 0) {
      document.documentElement.classList.remove("giparc-sheet-locked");
      document.body.classList.remove("giparc-sheet-locked");
    }
  }

  const overlayStack = [];
  let ignoringPop = false;

  function pushOverlay(id, closeFn) {
    if (!id || typeof closeFn !== "function") return;
    const existingIdx = overlayStack.findIndex(o => o.id === id);
    if (existingIdx >= 0) overlayStack.splice(existingIdx, 1);

    const entry = { id, closeFn, pushedHistory: false };
    overlayStack.push(entry);

    if (global.AdminHistory && typeof global.AdminHistory.pushOverlay === "function") {
      global.AdminHistory.pushOverlay(id, closeFn);
      return;
    }
    try {
      history.pushState({ ...(history.state || {}), giparcOverlay: id }, "", location.href);
      entry.pushedHistory = true;
    } catch (_) {}
  }

  function popOverlay(id, fromPopstate = false) {
    const idx = overlayStack.findIndex(o => o.id === id);
    if (idx < 0) return;
    const [entry] = overlayStack.splice(idx, 1);

    if (global.AdminHistory && typeof global.AdminHistory.popOverlay === "function") {
      global.AdminHistory.popOverlay(id, fromPopstate);
      return;
    }
    if (!fromPopstate && entry.pushedHistory && history.state && history.state.giparcOverlay === id) {
      ignoringPop = true;
      try { history.back(); } catch (_) { ignoringPop = false; }
      setTimeout(() => { ignoringPop = false; }, 120);
    }
  }

  function closeTopOverlay(fromPopstate = false) {
    if (!overlayStack.length) return false;
    const top = overlayStack[overlayStack.length - 1];
    overlayStack.pop();
    try { top.closeFn(fromPopstate); } catch (_) {}
    return true;
  }

  global.addEventListener("popstate", () => {
    if (ignoringPop) {
      ignoringPop = false;
      return;
    }
    if (global.AdminHistory && global.AdminHistory.active) return;
    if (overlayStack.length) {
      closeTopOverlay(true);
    }
  });

  function attachDrag(opts) {
    const {
      panel,
      backdrop = null,
      scrollEl = null,
      headerSelector = "",
      ignoreSelector = "button, input, textarea, a, [data-no-sheet-drag]",
      isMobileFn = isMobileSheet,
      onClose
    } = opts || {};
    if (!panel || panel.__giparcDragBound) return;
    panel.__giparcDragBound = true;

    let tracking = false;
    let dragging = false;
    let startY = 0;
    let startX = 0;
    let curY = 0;
    let prevY = 0;
    let prevTs = 0;
    let velocityY = 0; // px/ms istantanea sugli ultimi frame
    let startedOnHead = false;
    let dragOffset = 0;

    const getScrollable = () => {
      if (typeof scrollEl === "function") return scrollEl();
      if (scrollEl) return scrollEl;
      return null;
    };

    const setDraggingStyles = (y) => {
      panel.style.transition = "none";
      panel.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
      if (backdrop) {
        const h = Math.max(240, panel.offsetHeight || 340);
        const fade = Math.max(0.12, 1 - y / (h * 0.92));
        backdrop.style.transition = "none";
        backdrop.style.opacity = fade.toFixed(3);
      }
    };

    const clearInlineStyles = () => {
      panel.style.transition = "";
      panel.style.transform = "";
      if (backdrop) {
        backdrop.style.transition = "";
        backdrop.style.opacity = "";
      }
    };

    panel.addEventListener("touchstart", (e) => {
      if (!isMobileFn() || e.touches.length !== 1) return;
      const target = e.target;
      const headEl = headerSelector ? panel.querySelector(headerSelector) : null;
      startedOnHead = Boolean(headEl && (headEl === target || headEl.contains(target)));

      if (target && target.closest && target.closest(ignoreSelector)) {
        // Consenti comunque il drag se si tocca l'intestazione fuori da un bottone/input
        if (!startedOnHead || target.closest("button, input, textarea, a")) {
          tracking = false;
          return;
        }
      }

      const sc = getScrollable();
      if (!startedOnHead && sc && sc.contains(target) && sc.scrollTop > 1) {
        tracking = false;
        return;
      }

      const t = e.touches[0];
      tracking = true;
      dragging = false;
      startY = t.clientY;
      startX = t.clientX;
      curY = t.clientY;
      prevY = t.clientY;
      prevTs = performance.now();
      velocityY = 0;
      dragOffset = 0;
    }, { passive: true });

    panel.addEventListener("touchmove", (e) => {
      if (!tracking || !isMobileFn() || e.touches.length !== 1) return;
      const t = e.touches[0];
      const dy = t.clientY - startY;
      const dx = t.clientX - startX;

      if (!dragging) {
        if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 8) {
          tracking = false;
          return;
        }
        if (dy <= 5) {
          if (dy < -5 && !startedOnHead) tracking = false;
          return;
        }
        const sc = getScrollable();
        if (!startedOnHead && sc && sc.scrollTop > 1) {
          tracking = false;
          return;
        }
        dragging = true;
        dragOffset = dy;
        if (panel.parentElement) panel.parentElement.classList.add("is-dragging");
      }

      if (e.cancelable) e.preventDefault();
      const now = performance.now();
      const dt = Math.max(4, now - prevTs);
      const instVy = (t.clientY - prevY) / dt;
      velocityY = velocityY * 0.35 + instVy * 0.65;
      prevY = t.clientY;
      prevTs = now;
      curY = t.clientY;

      const visualY = Math.max(0, curY - startY - dragOffset * 0.35);
      setDraggingStyles(visualY);
    }, { passive: false });

    const finish = () => {
      if (!tracking) return;
      const wasDragging = dragging;
      tracking = false;
      dragging = false;
      if (panel.parentElement) panel.parentElement.classList.remove("is-dragging");
      if (!wasDragging) return;

      const movedY = Math.max(0, curY - startY);
      const panelH = Math.max(240, panel.offsetHeight || 340);
      const distThreshold = Math.min(130, Math.max(70, panelH * 0.27));
      const isQuickFlick = movedY > 22 && velocityY > 0.45;

      if (movedY >= distThreshold || isQuickFlick) {
        panel.style.transition = "transform 0.2s cubic-bezier(0.22, 1, 0.36, 1)";
        panel.style.transform = `translate3d(0, ${Math.round(panelH + 36)}px, 0)`;
        if (backdrop) {
          backdrop.style.transition = "opacity 0.18s ease";
          backdrop.style.opacity = "0";
        }
        setTimeout(() => {
          clearInlineStyles();
          if (typeof onClose === "function") onClose();
        }, 185);
      } else {
        panel.style.transition = "transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)";
        panel.style.transform = "translate3d(0, 0, 0)";
        if (backdrop) {
          backdrop.style.transition = "opacity 0.2s ease";
          backdrop.style.opacity = "";
        }
        setTimeout(() => {
          clearInlineStyles();
        }, 250);
      }
    };

    panel.addEventListener("touchend", finish, { passive: true });
    panel.addEventListener("touchcancel", () => {
      tracking = false;
      dragging = false;
      if (panel.parentElement) panel.parentElement.classList.remove("is-dragging");
      clearInlineStyles();
    }, { passive: true });
  }

  global.GiparcSheet = {
    lockBody,
    unlockBody,
    attachDrag,
    pushOverlay,
    popOverlay,
    closeTopOverlay,
    hasOverlay: () => overlayStack.length > 0
  };

  function resetSheetDragStyles() {
    if (!layerEl || !panelEl) return;
    layerEl.classList.remove("is-dragging");
    panelEl.style.transition = "";
    panelEl.style.transform = "";
    const backdrop = layerEl.querySelector(".gsel-backdrop");
    if (backdrop) {
      backdrop.style.transition = "";
      backdrop.style.opacity = "";
    }
  }

  function bindBottomSheetSwipe() {
    if (!panelEl || !layerEl) return;
    attachDrag({
      panel: panelEl,
      backdrop: layerEl.querySelector(".gsel-backdrop"),
      scrollEl: () => optionsEl,
      headerSelector: ".gsel-sheet-head",
      isMobileFn: () => Boolean(activeInstance && isMobileSheet()),
      onClose: () => closeMenu(true)
    });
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

  let menuLockedBody = false;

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
    const mobile = isMobileSheet();
    layerEl.classList.toggle("is-sheet", mobile);
    positionPanel(inst);

    if (mobile && !menuLockedBody) {
      lockBody();
      menuLockedBody = true;
    }
    pushOverlay("custom-select", (fromPop) => closeMenu(false, fromPop));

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

  function closeMenu(restoreFocus = false, fromPopstate = false) {
    resetSheetDragStyles();
    if (!activeInstance) return;
    const prev = activeInstance;
    activeInstance = null;
    prev.hostEl.classList.remove("is-open");
    prev.triggerEl.setAttribute("aria-expanded", "false");
    if (layerEl) {
      layerEl.classList.remove("is-open");
    }
    if (menuLockedBody) {
      unlockBody();
      menuLockedBody = false;
    }
    popOverlay("custom-select", fromPopstate);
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
