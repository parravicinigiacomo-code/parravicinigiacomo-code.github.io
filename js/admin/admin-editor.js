/* ==========================================================================
   GIP-ARC - MODULO DEDICATO EDITOR TESTO PRO (js/admin/admin-editor.js)
   Toolbar 1 riga sticky · Menu unificati (Stile, Evidenziatore + Rimuovi,
   Allineamento + Giustificato sillabato, Liste multi-simbolo) · Focus WYSIWYG
   ========================================================================== */

(function (global) {
  "use strict";

  let editorEl = null;
  let wrapEl = null;
  let toolbarEl = null;
  let savedRange = null;
  let onChangeCb = () => {};
  let lastHlColor = "giallo";

  function notifyChange() {
    try { onChangeCb(); } catch (_) {}
  }

  /* ================= GESTIONE SELEZIONE ROBUSTA PER MENU POPOVER ================= */
  function saveSelection() {
    if (!editorEl) return;
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return;
    const range = sel.getRangeAt(0);
    if (editorEl.contains(range.commonAncestorContainer)) {
      savedRange = range.cloneRange();
    }
  }

  function restoreSelection() {
    if (!editorEl) return false;
    editorEl.focus();
    if (!savedRange) return false;
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(savedRange);
    return true;
  }

  function closeAllMenus() {
    if (!toolbarEl) return;
    toolbarEl.querySelectorAll(".rte-menu.is-open").forEach(m => m.classList.remove("is-open"));
    toolbarEl.querySelectorAll(".rte-btn.is-open").forEach(b => b.classList.remove("is-open"));
  }

  function toggleMenu(btn, menu) {
    const willOpen = !menu.classList.contains("is-open");
    closeAllMenus();
    if (willOpen) {
      saveSelection();
      menu.classList.add("is-open");
      btn.classList.add("is-open");
    }
  }

  /* ================= EVIDENZIATORE UNIFICATO (APPLICA / CAMBIA / RIMUOVI) ================= */
  function unwrapElement(el) {
    const parent = el.parentNode;
    if (!parent) return;
    while (el.firstChild) parent.insertBefore(el.firstChild, el);
    parent.removeChild(el);
    parent.normalize();
  }

  function findHlAncestor(node) {
    let cur = node && node.nodeType === 3 ? node.parentElement : node;
    while (cur && cur !== editorEl) {
      if (cur.classList && cur.classList.contains("hl")) return cur;
      cur = cur.parentElement;
    }
    return null;
  }

  function clearHighlight() {
    restoreSelection();
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || !editorEl.contains(sel.anchorNode)) {
      global.AdminCore.showToast("Metti il cursore o seleziona un testo evidenziato");
      return;
    }

    const range = sel.getRangeAt(0);
    const ancStart = findHlAncestor(range.startContainer);
    const ancEnd = findHlAncestor(range.endContainer);

    if (range.collapsed) {
      if (ancStart) {
        unwrapElement(ancStart);
        saveSelection();
        notifyChange();
      } else {
        global.AdminCore.showToast("Nessuna evidenziazione nel punto selezionato");
      }
      return;
    }

    if (ancStart && ancStart === ancEnd) {
      unwrapElement(ancStart);
      saveSelection();
      notifyChange();
      return;
    }

    const frag = range.extractContents();
    frag.querySelectorAll("span.hl").forEach(unwrapElement);
    range.insertNode(frag);
    if (ancStart && !ancStart.textContent.trim()) ancStart.remove();
    if (ancEnd && !ancEnd.textContent.trim()) ancEnd.remove();
    editorEl.normalize();
    sel.removeAllRanges();
    savedRange = null;
    notifyChange();
  }

  function applyHighlight(colorId) {
    restoreSelection();
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || !editorEl.contains(sel.anchorNode)) {
      global.AdminCore.showToast("Seleziona prima una parola o frase nel testo", "error");
      return;
    }

    const range = sel.getRangeAt(0);
    const existing = findHlAncestor(range.commonAncestorContainer);

    const colObj = global.AdminCore.KANAL_COLORS.find(c => c.id === colorId);
    if (colObj) {
      lastHlColor = colorId;
      const ind = document.getElementById("rte-hl-indicator");
      if (ind) ind.style.background = colObj.hex;
    }

    if (existing) {
      if (existing.classList.contains(`hl-${colorId}`)) {
        unwrapElement(existing);
      } else {
        existing.className = `hl hl-${colorId}`;
      }
      saveSelection();
      notifyChange();
      return;
    }

    if (range.collapsed) {
      global.AdminCore.showToast("Seleziona prima il testo da evidenziare");
      return;
    }

    const frag = range.extractContents();
    frag.querySelectorAll("span.hl").forEach(unwrapElement);

    const span = document.createElement("span");
    span.className = `hl hl-${colorId}`;
    span.appendChild(frag);
    range.insertNode(span);

    sel.removeAllRanges();
    const newRange = document.createRange();
    newRange.selectNodeContents(span);
    sel.addRange(newRange);
    saveSelection();
    notifyChange();
  }

  /* ================= LISTE UNIFICATE (NUMERATA + 4 SIMBOLI EDITORIALI) ================= */
  const LIST_STYLE_CLASSES = ["list-dash", "list-square", "list-arrow"];

  function findClosestBlock(tagNames) {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return null;
    let cur = sel.anchorNode;
    if (cur && cur.nodeType === 3) cur = cur.parentElement;
    while (cur && cur !== editorEl) {
      if (tagNames.includes(cur.tagName)) return cur;
      cur = cur.parentElement;
    }
    return null;
  }

  function applyListStyle(kind) {
    restoreSelection();
    if (kind === "ordered") {
      document.execCommand("insertOrderedList", false, null);
      saveSelection();
      notifyChange();
      return;
    }

    const classMap = {
      disc: "",
      dash: "list-dash",
      square: "list-square",
      arrow: "list-arrow"
    };
    const targetCls = classMap[kind] || "";
    let ul = findClosestBlock(["UL"]);

    if (ul) {
      const hadSame = targetCls
        ? ul.classList.contains(targetCls)
        : !LIST_STYLE_CLASSES.some(c => ul.classList.contains(c));

      if (hadSame) {
        // Ricliccare lo stesso stile toglie la lista
        document.execCommand("insertUnorderedList", false, null);
      } else {
        ul.classList.remove(...LIST_STYLE_CLASSES);
        if (targetCls) ul.classList.add(targetCls);
      }
    } else {
      document.execCommand("insertUnorderedList", false, null);
      ul = findClosestBlock(["UL"]);
      if (ul) {
        ul.classList.remove(...LIST_STYLE_CLASSES);
        if (targetCls) ul.classList.add(targetCls);
      }
    }

    saveSelection();
    notifyChange();
  }

  /* ================= ALLINEAMENTO + GIUSTIFICATO EDITORIALE (SILLABATO) ================= */
  function applyAlignment(align) {
    restoreSelection();
    const cmdMap = {
      left: "justifyLeft",
      center: "justifyCenter",
      right: "justifyRight",
      justify: "justifyFull"
    };
    document.execCommand(cmdMap[align] || "justifyLeft", false, null);

    const block = findClosestBlock(["P", "DIV", "LI", "BLOCKQUOTE", "H2", "H3"]);
    if (block && block !== editorEl) {
      if (align === "justify") {
        block.classList.add("align-justify");
        block.style.textAlign = "justify";
      } else {
        block.classList.remove("align-justify");
      }
    }

    saveSelection();
    notifyChange();
  }

  /* ================= COSTRUZIONE TOOLBAR 1 RIGA ================= */
  function buildToolbarHTML() {
    const hlSwatches = global.AdminCore.KANAL_COLORS
      .filter(c => c.id !== "bianco")
      .map(c => `<button type="button" class="rte-hl-swatch" data-hl="${c.id}" title="${c.label}" style="background:${c.hex};"></button>`)
      .join("");

    return `
      <div class="rte-dropdown">
        <button type="button" class="rte-btn" data-menu-btn="rte-menu-block" title="Stile paragrafo">
          Testo <span class="rte-caret">▾</span>
        </button>
        <div class="rte-menu" id="rte-menu-block">
          <button type="button" class="rte-menu-item" data-block="p"><span class="rte-mi-icon">P</span> Paragrafo normale</button>
          <button type="button" class="rte-menu-item" data-block="h2"><span class="rte-mi-icon">H2</span> Titolo sezione</button>
          <button type="button" class="rte-menu-item" data-block="h3"><span class="rte-mi-icon">H3</span> Sottotitolo</button>
          <button type="button" class="rte-menu-item" data-block="blockquote"><span class="rte-mi-icon">“ ”</span> Citazione</button>
        </div>
      </div>

      <span class="rte-sep"></span>

      <button type="button" class="rte-btn" data-cmd="bold" title="Grassetto (Ctrl+B)"><b>B</b></button>
      <button type="button" class="rte-btn" data-cmd="italic" title="Corsivo (Ctrl+I)"><i>I</i></button>
      <button type="button" class="rte-btn" data-cmd="underline" title="Sottolineato (Ctrl+U)"><u>U</u></button>

      <span class="rte-sep"></span>

      <!-- Evidenziatore unificato (colori + Rimuovi dentro lo stesso menu) -->
      <div class="rte-dropdown">
        <button type="button" class="rte-btn" data-menu-btn="rte-menu-hl" title="Evidenziatore Kanal">
          <span class="rte-hl-indicator" id="rte-hl-indicator"></span>
          Evidenzia <span class="rte-caret">▾</span>
        </button>
        <div class="rte-menu" id="rte-menu-hl">
          <div class="rte-hl-grid">${hlSwatches}</div>
          <div class="rte-menu-divider"></div>
          <button type="button" class="rte-menu-item is-danger" id="rte-clear-hl">
            <span class="rte-mi-icon">✕</span> Nessuno / Rimuovi evidenziazione
          </button>
        </div>
      </div>

      <!-- Liste unificate (numerata + 4 simboli editoriali) -->
      <div class="rte-dropdown">
        <button type="button" class="rte-btn" data-menu-btn="rte-menu-list" title="Elenchi e simboli">
          Lista <span class="rte-caret">▾</span>
        </button>
        <div class="rte-menu" id="rte-menu-list">
          <button type="button" class="rte-menu-item" data-list="ordered"><span class="rte-mi-icon">1.</span> Elenco numerato</button>
          <div class="rte-menu-divider"></div>
          <button type="button" class="rte-menu-item" data-list="disc"><span class="rte-mi-icon">•</span> Pallino classico</button>
          <button type="button" class="rte-menu-item" data-list="dash"><span class="rte-mi-icon">-</span> Elenco con trattino</button>
          <button type="button" class="rte-menu-item" data-list="square"><span class="rte-mi-icon">▪</span> Quadratino</button>
          <button type="button" class="rte-menu-item" data-list="arrow"><span class="rte-mi-icon">→</span> Freccia tecnica</button>
        </div>
      </div>

      <!-- Allineamento + Giustificato curato stile InDesign -->
      <div class="rte-dropdown">
        <button type="button" class="rte-btn" data-menu-btn="rte-menu-align" title="Allineamento paragrafo">
          Allinea <span class="rte-caret">▾</span>
        </button>
        <div class="rte-menu" id="rte-menu-align">
          <button type="button" class="rte-menu-item" data-align="left"><span class="rte-mi-icon">⫷</span> Sinistra</button>
          <button type="button" class="rte-menu-item" data-align="center"><span class="rte-mi-icon">☰</span> Centrato</button>
          <button type="button" class="rte-menu-item" data-align="right"><span class="rte-mi-icon">⫸</span> Destra</button>
          <button type="button" class="rte-menu-item" data-align="justify"><span class="rte-mi-icon">≡</span> Giustificato (sillabato)</button>
        </div>
      </div>

      <span class="rte-sep"></span>

      <button type="button" class="rte-btn" id="rte-link-btn" title="Inserisci link">Link</button>
      <button type="button" class="rte-btn" id="rte-img-btn" title="Inserisci immagine nel testo">Img</button>
      <button type="button" class="rte-btn" id="rte-hr-btn" title="Inserisci linea divisoria orizzontale">- Divisore</button>

      <span class="rte-sep"></span>

      <button type="button" class="rte-btn" data-cmd="undo" title="Annulla (Ctrl+Z)">↶</button>
      <button type="button" class="rte-btn" data-cmd="redo" title="Ripeti (Ctrl+Y)">↷</button>
      <button type="button" class="rte-btn" id="rte-clear-all" title="Pulisci tutta la formattazione della selezione">× Stile</button>

      <button type="button" class="rte-btn is-hidden" id="rte-exit-focus" style="margin-left:auto;background:#111;color:#fff;padding:0 11px;">Esci focus ✕</button>
    `;
  }

  function init(onChange) {
    onChangeCb = typeof onChange === "function" ? onChange : () => {};
    wrapEl = document.getElementById("rte-wrap");
    toolbarEl = document.getElementById("rte-toolbar");
    editorEl = document.getElementById("p-editor");
    if (!wrapEl || !toolbarEl || !editorEl) return;

    toolbarEl.innerHTML = buildToolbarHTML();

    // Salva selezione ogni volta che l'utente seleziona o si muove nell'editor
    ["mouseup", "keyup", "focus"].forEach(evt => {
      editorEl.addEventListener(evt, saveSelection);
    });

    // Apertura/chiusura dropdown
    toolbarEl.querySelectorAll("[data-menu-btn]").forEach(btn => {
      btn.addEventListener("mousedown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const menu = document.getElementById(btn.dataset.menuBtn);
        if (menu) toggleMenu(btn, menu);
      });
    });

    document.addEventListener("mousedown", (e) => {
      if (!e.target.closest(".rte-dropdown")) closeAllMenus();
    });

    // Comandi diretti (B, I, U, Undo, Redo)
    toolbarEl.querySelectorAll("[data-cmd]").forEach(btn => {
      btn.addEventListener("mousedown", (e) => {
        e.preventDefault();
        closeAllMenus();
        restoreSelection();
        document.execCommand(btn.dataset.cmd, false, null);
        saveSelection();
        notifyChange();
      });
    });

    // Stile blocco (P, H2, H3, Citazione)
    toolbarEl.querySelectorAll("[data-block]").forEach(btn => {
      btn.addEventListener("mousedown", (e) => {
        e.preventDefault();
        closeAllMenus();
        restoreSelection();
        document.execCommand("formatBlock", false, `<${btn.dataset.block}>`);
        saveSelection();
        notifyChange();
      });
    });

    // Evidenziatore colori
    toolbarEl.querySelectorAll("[data-hl]").forEach(btn => {
      btn.addEventListener("mousedown", (e) => {
        e.preventDefault();
        closeAllMenus();
        applyHighlight(btn.dataset.hl);
      });
    });

    // Rimuovi evidenziatore
    document.getElementById("rte-clear-hl").addEventListener("mousedown", (e) => {
      e.preventDefault();
      closeAllMenus();
      clearHighlight();
    });

    // Liste multi-simbolo
    toolbarEl.querySelectorAll("[data-list]").forEach(btn => {
      btn.addEventListener("mousedown", (e) => {
        e.preventDefault();
        closeAllMenus();
        applyListStyle(btn.dataset.list);
      });
    });

    // Allineamento + giustificato sillabato
    toolbarEl.querySelectorAll("[data-align]").forEach(btn => {
      btn.addEventListener("mousedown", (e) => {
        e.preventDefault();
        closeAllMenus();
        applyAlignment(btn.dataset.align);
      });
    });

    // Link, Immagine, Divisore, Pulisci stile
    document.getElementById("rte-link-btn").addEventListener("mousedown", async (e) => {
      e.preventDefault();
      closeAllMenus();
      saveSelection();
      const url = await global.AdminCore.promptDialog("Incolla l'URL del link da inserire:", "", {
        title: "Inserisci link",
        placeholder: "https://..."
      });
      if (url && url.trim()) {
        restoreSelection();
        document.execCommand("createLink", false, url.trim());
        saveSelection();
        notifyChange();
      }
    });

    document.getElementById("rte-img-btn").addEventListener("mousedown", async (e) => {
      e.preventDefault();
      closeAllMenus();
      saveSelection();
      const url = await global.AdminCore.promptDialog("Incolla l'URL dell'immagine da inserire nel testo:", "", {
        title: "Inserisci immagine",
        placeholder: "https://..."
      });
      if (url && url.trim()) {
        restoreSelection();
        document.execCommand("insertHTML", false, `<p><img src="${global.AdminCore.esc(url.trim())}" alt=""></p><p><br></p>`);
        saveSelection();
        notifyChange();
      }
    });

    document.getElementById("rte-hr-btn").addEventListener("mousedown", (e) => {
      e.preventDefault();
      closeAllMenus();
      restoreSelection();
      document.execCommand("insertHTML", false, `<hr><p><br></p>`);
      saveSelection();
      notifyChange();
    });

    document.getElementById("rte-clear-all").addEventListener("mousedown", (e) => {
      e.preventDefault();
      closeAllMenus();
      restoreSelection();
      clearHighlight();
      document.execCommand("removeFormat", false, null);
      saveSelection();
      notifyChange();
    });

    // Incolla testo pulito (da Word / Docs / Notion)
    editorEl.addEventListener("paste", (e) => {
      e.preventDefault();
      const plain = (e.clipboardData || window.clipboardData).getData("text/plain");
      if (!plain) return;
      const lines = plain.replace(/\r\n/g, "\n").split(/\n{2,}/);
      if (lines.length === 1) {
        document.execCommand("insertText", false, plain);
      } else {
        const html = lines
          .map(p => `<p>${global.AdminCore.esc(p.trim()).replace(/\n/g, "<br>")}</p>`)
          .join("");
        document.execCommand("insertHTML", false, html);
      }
      saveSelection();
      notifyChange();
    });

    editorEl.addEventListener("input", () => {
      saveSelection();
      notifyChange();
    });

    // Focus scrittura WYSIWYG reale
    const toggleFocus = (on) => {
      closeAllMenus();
      wrapEl.classList.toggle("is-fullscreen", on);
      document.getElementById("rte-exit-focus").classList.toggle("is-hidden", !on);
      if (on) editorEl.focus();
    };
    const focusBtn = document.getElementById("btn-rte-focus");
    if (focusBtn) focusBtn.addEventListener("click", () => toggleFocus(true));
    document.getElementById("rte-exit-focus").addEventListener("click", () => toggleFocus(false));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && wrapEl.classList.contains("is-fullscreen")) {
        toggleFocus(false);
      }
    });
  }

  function cleanHtml(raw) {
    let html = String(raw || "").trim();
    if (!html) return "";
    // Rimuove paragrafi completamente vuoti generati da contenteditable (es. attorno alle liste)
    html = html.replace(/<p(?:\s[^>]*)?>\s*<\/p>/gi, "");
    // Rimuove paragrafi o div vuoti (solo spazi, &nbsp; o <br>) in testa e in coda
    html = html
      .replace(/^(?:\s*<(?:p|div)(?:\s[^>]*)?>(?:\s|&nbsp;|\u00a0|<br\s*\/?>)*<\/(?:p|div)>\s*)+/i, "")
      .replace(/(?:\s*<(?:p|div)(?:\s[^>]*)?>(?:\s|&nbsp;|\u00a0|<br\s*\/?>)*<\/(?:p|div)>\s*)+$/i, "")
      .trim();

    const plain = html
      .replace(/<br\s*\/?>/gi, "")
      .replace(/&nbsp;|\u00a0/gi, "")
      .replace(/<[^>]+>/g, "")
      .trim();

    if (!plain && !/<img\b/i.test(html)) return "";
    return html;
  }

  function getHtml() {
    return editorEl ? cleanHtml(editorEl.innerHTML) : "";
  }

  function setHtml(html) {
    if (!editorEl) return;
    editorEl.innerHTML = html || "";
    savedRange = null;
  }

  global.AdminEditor = {
    init,
    getHtml,
    setHtml,
    clearHighlight,
    applyHighlight
  };
})(window);
