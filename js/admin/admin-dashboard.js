/* ==========================================================================
   GIP-ARC STUDIO ADMIN - DASHBOARD, STATISTICHE GDPR & MONITOR DEPLOY LIVE
   File: js/admin/admin-dashboard.js
   ========================================================================== */

(function (global) {
  "use strict";

  const GH_REPO = "parravicinigiacomo-code/parravicinigiacomo-code.github.io";
  const GH_API_BASE = `https://api.github.com/repos/${GH_REPO}`;

  let ghPollTimer = 0;
  let lastDashboardData = null;
  let lastGhState = {
    status: "checking", // "online" | "queued" | "building" | "failed" | "checking"
    label: "Verifica in corso...",
    updatedAt: "",
    commitTitle: "",
    repoSizeKb: 0,
    runUrl: ""
  };
  let lastR2LiveState = {
    status: "checking", // "online" | "offline" | "checking"
    label: "Verifica in corso...",
    updatedAt: ""
  };

  function getCore() {
    return global.AdminCore;
  }

  function esc(str) {
    const Core = getCore();
    if (Core && Core.esc) return Core.esc(str);
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatDateTimeIt(isoStr) {
    if (!isoStr) return "N/D";
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return "N/D";
    return d.toLocaleString("it-IT", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function formatShortDayIt(yyyyMmDd) {
    if (!yyyyMmDd) return "";
    const parts = yyyyMmDd.split("-");
    if (parts.length !== 3) return yyyyMmDd;
    return `${parts[2]}/${parts[1]}`;
  }

  function humanizePagePath(rawPath) {
    const Core = getCore();
    const p = String(rawPath || "/#archivio").trim();
    if (p === "/" || p === "/#archivio" || p === "#archivio") return "Home · Archivio";
    if (p.includes("#portfolio")) return "Portfolio Book";
    if (p.includes("#cv")) return "CV / Info";
    if (p.includes("#viaggi-foto")) return "Viaggi · Tutte le foto";
    if (p.includes("#viaggi")) return "Viaggi · Diari";
    if (p.includes("#progetti")) return "Categoria · Progetti";
    if (p.includes("#making")) return "Categoria · Making";
    if (p.includes("#coding")) return "Categoria · Coding";
    if (p.includes("#wip")) return "Sezione · WIP";
    if (p.startsWith("/mappamondo")) return "Mappamondo 3D";
    const itemMatch = p.match(/#item\/([a-z0-9_-]+)/i);
    if (itemMatch && itemMatch[1]) {
      const id = itemMatch[1];
      const list = (Core && Core.state && Core.state.archivio) || [];
      const found = list.find(x => x.id === id);
      return found ? `Post · ${found.titolo}` : `Post · ${id}`;
    }
    return p;
  }

  function humanizeActivityType(type) {
    const map = {
      publish: { label: "Pubblicato", cls: "is-pub" },
      edit: { label: "Modifica", cls: "is-edit" },
      delete: { label: "Eliminato", cls: "is-del" },
      portfolio: { label: "Portfolio", cls: "is-pf" },
      site: { label: "Sito / CV", cls: "is-edit" },
      pins: { label: "Mappamondo", cls: "is-edit" },
      order: { label: "Ordine post", cls: "is-edit" },
      cleanup: { label: "Pulizia R2", cls: "is-clean" },
      error: { label: "Errore", cls: "is-err" }
    };
    return map[type] || { label: "Aggiornamento", cls: "is-edit" };
  }

  /* ================= 1. SYNC BARRA OPERAZIONE LIVE IN DASHBOARD ================= */
  function syncDashboardOperationCard(op) {
    const card = document.getElementById("dash-op-card");
    if (!card || !op) return;

    const badge = document.getElementById("dash-op-badge");
    const title = document.getElementById("dash-op-title");
    const detail = document.getElementById("dash-op-detail");
    const pct = document.getElementById("dash-op-pct");
    const fill = document.getElementById("dash-op-fill");
    const link = document.getElementById("dash-op-open-link");

    card.classList.toggle("is-running", op.status === "running");
    card.classList.toggle("is-online", op.status === "online");
    card.classList.toggle("is-error", op.status === "error");

    if (badge) {
      if (op.status === "running") {
        badge.textContent = "In esecuzione";
        badge.className = "dash-status-pill is-building";
      } else if (op.status === "online") {
        badge.textContent = "Ufficialmente Online";
        badge.className = "dash-status-pill is-online";
      } else if (op.status === "error") {
        badge.textContent = "Attenzione";
        badge.className = "dash-status-pill is-failed";
      } else {
        badge.textContent = "Pronto · Sincronizzato";
        badge.className = "dash-status-pill is-online";
      }
    }

    if (title) {
      title.textContent = op.status === "idle"
        ? "Nessun caricamento in coda: tutto sincronizzato"
        : (op.title || "Operazione in corso...");
    }
    if (detail) {
      detail.textContent = op.status === "idle"
        ? "Quando carichi foto, pubblichi, modifichi o elimini un contenuto vedrai qui l'avanzamento passo per passo fino alla messa online."
        : (op.detail || "");
    }
    const displayPct = op.status === "idle" ? 100 : Math.max(0, Math.min(100, Math.round(op.percent || 0)));
    if (pct) pct.textContent = `${displayPct}%`;
    if (fill) fill.style.width = `${displayPct}%`;

    if (link) {
      if (op.status === "online" && op.openUrl) {
        link.href = op.openUrl;
        link.classList.remove("is-hidden");
      } else {
        link.classList.add("is-hidden");
      }
    }

    card.querySelectorAll("[data-dash-step]").forEach(el => {
      const s = Number(el.getAttribute("data-dash-step")) || 0;
      const done = op.status === "idle" || op.status === "online" || s < op.step;
      const active = op.status === "running" && s === op.step;
      el.classList.toggle("is-done", done);
      el.classList.toggle("is-current", active);
    });
  }

  /* ================= 2. MONITOR STATO CLOUDFLARE R2 & GITHUB PAGES ================= */
  async function checkR2PublicFeed() {
    const Core = getCore();
    const cfg = Core ? Core.loadCloudConfig() : { apiUrl: "https://media.giacomoparravicini.com" };
    const base = cfg.apiUrl || "https://media.giacomoparravicini.com";
    try {
      const res = await fetch(`${base}/data/content.json?_cb=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      lastR2LiveState = {
        status: "online",
        label: "Ufficialmente Online",
        updatedAt: json.updatedAt || ""
      };
    } catch (_) {
      lastR2LiveState = {
        status: "offline",
        label: "Verifica non riuscita",
        updatedAt: ""
      };
    }
    renderDeployStatusCards();
  }

  async function checkGitHubPagesStatus() {
    clearTimeout(ghPollTimer);
    try {
      const [repoRes, runsRes] = await Promise.all([
        fetch(GH_API_BASE, { cache: "no-store" }),
        fetch(`${GH_API_BASE}/actions/runs?per_page=5`, { cache: "no-store" })
      ]);

      let repoSizeKb = lastGhState.repoSizeKb || 0;
      let pushedAt = "";
      if (repoRes.ok) {
        const repoJson = await repoRes.json();
        repoSizeKb = Number(repoJson.size) || 0;
        pushedAt = repoJson.pushed_at || "";
      }

      if (runsRes.ok) {
        const runsJson = await runsRes.json();
        const runs = Array.isArray(runsJson.workflow_runs) ? runsJson.workflow_runs : [];
        const latest = runs[0] || null;

        if (latest) {
          const st = latest.status; // "queued" | "in_progress" | "completed"
          const concl = latest.conclusion; // "success" | "failure" | "cancelled"
          const commitMsg = (latest.display_title || (latest.head_commit && latest.head_commit.message) || "").split("\n")[0];

          if (st === "queued" || st === "waiting" || st === "requested") {
            lastGhState = {
              status: "queued",
              label: "In coda su GitHub Pages",
              updatedAt: latest.created_at || pushedAt,
              commitTitle: commitMsg,
              repoSizeKb,
              runUrl: latest.html_url || ""
            };
            ghPollTimer = setTimeout(checkGitHubPagesStatus, 6000);
          } else if (st === "in_progress" || st === "pending") {
            lastGhState = {
              status: "building",
              label: "Deploy in corso...",
              updatedAt: latest.updated_at || latest.created_at || pushedAt,
              commitTitle: commitMsg,
              repoSizeKb,
              runUrl: latest.html_url || ""
            };
            ghPollTimer = setTimeout(checkGitHubPagesStatus, 6000);
          } else if (concl === "failure" || concl === "timed_out") {
            lastGhState = {
              status: "failed",
              label: "Ultimo deploy fallito",
              updatedAt: latest.updated_at || pushedAt,
              commitTitle: commitMsg,
              repoSizeKb,
              runUrl: latest.html_url || ""
            };
          } else {
            lastGhState = {
              status: "online",
              label: "Ufficialmente Online",
              updatedAt: latest.updated_at || pushedAt,
              commitTitle: commitMsg,
              repoSizeKb,
              runUrl: latest.html_url || ""
            };
          }
        } else {
          lastGhState = {
            status: "online",
            label: "Ufficialmente Online",
            updatedAt: pushedAt,
            commitTitle: "Sito statico attivo",
            repoSizeKb,
            runUrl: ""
          };
        }
      }
    } catch (_) {
      lastGhState = {
        ...lastGhState,
        status: lastGhState.updatedAt ? lastGhState.status : "online",
        label: lastGhState.updatedAt ? lastGhState.label : "Attivo su giacomoparravicini.com"
      };
    }
    renderDeployStatusCards();
    renderSystemSummary();
  }

  function renderDeployStatusCards() {
    const r2Badge = document.getElementById("dash-r2-status-pill");
    const r2Meta = document.getElementById("dash-r2-updated-at");
    if (r2Badge) {
      const cls = lastR2LiveState.status === "online"
        ? "is-online"
        : (lastR2LiveState.status === "offline" ? "is-failed" : "is-building");
      r2Badge.className = `dash-status-pill ${cls}`;
      r2Badge.textContent = lastR2LiveState.label;
    }
    if (r2Meta) {
      r2Meta.textContent = lastR2LiveState.updatedAt
        ? `Ultimo contenuto pubblicato: ${formatDateTimeIt(lastR2LiveState.updatedAt)}`
        : "Connesso a media.giacomoparravicini.com";
    }

    const ghBadge = document.getElementById("dash-gh-status-pill");
    const ghMeta = document.getElementById("dash-gh-updated-at");
    const ghCommit = document.getElementById("dash-gh-commit");
    if (ghBadge) {
      const mapCls = {
        online: "is-online",
        queued: "is-queued",
        building: "is-building",
        failed: "is-failed",
        checking: "is-queued"
      };
      ghBadge.className = `dash-status-pill ${mapCls[lastGhState.status] || "is-online"}`;
      ghBadge.textContent = lastGhState.label;
    }
    if (ghMeta) {
      ghMeta.textContent = lastGhState.updatedAt
        ? `Ultimo deploy completato: ${formatDateTimeIt(lastGhState.updatedAt)}`
        : "Dominio: giacomoparravicini.com";
    }
    if (ghCommit) {
      ghCommit.textContent = lastGhState.commitTitle
        ? `Versione codice: ${lastGhState.commitTitle}`
        : "Hosting: GitHub Pages + HTTPS Cloudflare";
    }
  }

  /* ================= 3. STATISTICHE VISITE GDPR (ZERO COOKIE) ================= */
  function getLastNDaysKeys(n) {
    const out = [];
    const now = new Date();
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setUTCDate(now.getUTCDate() - i);
      out.push(d.toISOString().slice(0, 10));
    }
    return out;
  }

  function renderTrafficAnalytics(stats, isConnected) {
    const wrap = document.getElementById("dash-analytics-body");
    if (!wrap) return;

    if (!isConnected) {
      wrap.innerHTML = `
        <div class="dash-connect-prompt">
          <div>
            <strong>Connetti la tua chiave Studio Admin per leggere le statistiche</strong>
            <div style="font-size:0.8rem;color:var(--muted);margin-top:3px;">Le visite vengono contate in modo 100% anonimo e senza cookie direttamente sul tuo Cloudflare R2.</div>
          </div>
          <button type="button" class="adm-btn is-primary" id="btn-dash-open-connect">Connetti Cloudflare</button>
        </div>
      `;
      document.getElementById("btn-dash-open-connect")?.addEventListener("click", () => {
        document.getElementById("btn-gh-config")?.click();
      });
      return;
    }

    const s = stats || { totalHits: 0, byDay: {}, byPage: {}, byDevice: { desktop: 0, mobile: 0 }, byRef: {} };
    const byDay = s.byDay || {};
    const todayKey = new Date().toISOString().slice(0, 10);
    const todayHits = Number(byDay[todayKey]) || 0;
    const days7 = getLastNDaysKeys(7).reduce((acc, k) => acc + (Number(byDay[k]) || 0), 0);
    const days30 = getLastNDaysKeys(30).reduce((acc, k) => acc + (Number(byDay[k]) || 0), 0);
    const totalHits = Math.max(Number(s.totalHits) || 0, days30);

    const desk = Number(s.byDevice && s.byDevice.desktop) || 0;
    const mob = Number(s.byDevice && s.byDevice.mobile) || 0;
    const devSum = desk + mob;
    const mobPct = devSum > 0 ? Math.round((mob / devSum) * 100) : 0;
    const deskPct = devSum > 0 ? (100 - mobPct) : 0;

    // Grafico 14 giorni
    const chartKeys = getLastNDaysKeys(14);
    const chartVals = chartKeys.map(k => Number(byDay[k]) || 0);
    const maxVal = Math.max(1, ...chartVals);

    const topPages = Object.entries(s.byPage || {})
      .sort((a, b) => (Number(b[1]) || 0) - (Number(a[1]) || 0))
      .slice(0, 7);

    const topRefs = Object.entries(s.byRef || {})
      .sort((a, b) => (Number(b[1]) || 0) - (Number(a[1]) || 0))
      .slice(0, 5);

    wrap.innerHTML = `
      <div class="dash-kpi-grid">
        <div class="dash-kpi-box">
          <span class="dash-kpi-label">Visite totali</span>
          <strong class="dash-kpi-val">${totalHits.toLocaleString("it-IT")}</strong>
          <span class="dash-kpi-sub">Conteggio GDPR zero-cookie</span>
        </div>
        <div class="dash-kpi-box">
          <span class="dash-kpi-label">Oggi</span>
          <strong class="dash-kpi-val">${todayHits.toLocaleString("it-IT")}</strong>
          <span class="dash-kpi-sub">${formatShortDayIt(todayKey)}</span>
        </div>
        <div class="dash-kpi-box">
          <span class="dash-kpi-label">Ultimi 7 giorni</span>
          <strong class="dash-kpi-val">${days7.toLocaleString("it-IT")}</strong>
          <span class="dash-kpi-sub">Ultimi 30 gg: ${days30.toLocaleString("it-IT")}</span>
        </div>
        <div class="dash-kpi-box">
          <span class="dash-kpi-label">Dispositivi</span>
          <strong class="dash-kpi-val" style="font-size:1.18rem;">${devSum > 0 ? `${mobPct}% Mobile` : "In attesa"}</strong>
          <span class="dash-kpi-sub">${devSum > 0 ? `${deskPct}% Computer · ${mobPct}% Telefono` : "Nessun dato dispositivo"}</span>
        </div>
      </div>

      <div class="dash-chart-box">
        <div class="dash-subhead">
          <strong>Andamento visite (ultimi 14 giorni)</strong>
          <span>${s.updatedAt ? `Ultimo ingresso: ${formatDateTimeIt(s.updatedAt)}` : "In ascolto su giacomoparravicini.com"}</span>
        </div>
        <div class="dash-bars-row">
          ${chartKeys.map((k, idx) => {
            const v = chartVals[idx];
            const hPct = v > 0 ? Math.max(10, Math.round((v / maxVal) * 100)) : 4;
            const isToday = k === todayKey;
            return `
              <div class="dash-bar-col ${isToday ? "is-today" : ""}" title="${formatShortDayIt(k)}: ${v} visite">
                <span class="dash-bar-num">${v > 0 ? v : ""}</span>
                <div class="dash-bar-track">
                  <div class="dash-bar-fill ${v === 0 ? "is-zero" : ""}" style="height:${hPct}%"></div>
                </div>
                <span class="dash-bar-day">${formatShortDayIt(k)}</span>
              </div>
            `;
          }).join("")}
        </div>
      </div>

      <div class="dash-two-cols">
        <div class="dash-list-box">
          <div class="dash-subhead">
            <strong>Pagine e Progetti più visti</strong>
            <span>Visite</span>
          </div>
          ${topPages.length ? `
            <div class="dash-rank-list">
              ${topPages.map(([path, count]) => {
                const maxP = Math.max(1, Number(topPages[0][1]) || 1);
                const w = Math.max(6, Math.round(((Number(count) || 0) / maxP) * 100));
                return `
                  <div class="dash-rank-row">
                    <div class="dash-rank-bar" style="width:${w}%"></div>
                    <span class="dash-rank-title">${esc(humanizePagePath(path))}</span>
                    <strong class="dash-rank-val">${Number(count).toLocaleString("it-IT")}</strong>
                  </div>
                `;
              }).join("")}
            </div>
          ` : `<div class="dash-empty-note">Le pagine più visitate compariranno qui non appena arrivano nuove visite sul sito pubblico.</div>`}
        </div>

        <div class="dash-list-box">
          <div class="dash-subhead">
            <strong>Provenienza visitatori</strong>
            <span>Sorgente</span>
          </div>
          ${topRefs.length ? `
            <div class="dash-rank-list">
              ${topRefs.map(([ref, count]) => `
                <div class="dash-rank-row">
                  <span class="dash-rank-title">${esc(ref)}</span>
                  <strong class="dash-rank-val">${Number(count).toLocaleString("it-IT")}</strong>
                </div>
              `).join("")}
            </div>
          ` : `<div class="dash-empty-note">Traffico diretto (link condivisi, QR/CV o digitazione diretta di giacomoparravicini.com).</div>`}
        </div>
      </div>
    `;
  }

  /* ================= 4. RIEPILOGO SISTEMA, LIMITI CF, PESO SEZIONI & LOG ================= */
  let startupAlertShown = false;

  function pctColor(pct) {
    if (pct >= 90) return "#c7413d";
    if (pct >= 80) return "#d97706";
    return "#0f0f0f";
  }

  function renderSystemSummary() {
    const Core = getCore();
    const mount = document.getElementById("dash-system-summary");
    if (!mount || !Core) return;

    const allPosts = Array.isArray(Core.state.archivio) ? Core.state.archivio : [];
    const pubPosts = allPosts.filter(p => !p.bozza).length;
    const draftPosts = allPosts.filter(p => p.bozza).length;
    const realPins = Core.getRealMappedPlaces ? Core.getRealMappedPlaces() : (Core.state.viaggiPins || []);
    const pinsCount = realPins.length;
    const cats = Core.getCategoriesConfig ? Core.getCategoriesConfig() : [];
    const pfSecState = (global.GiparcCantiere && global.GiparcCantiere.getSectionStatus)
      ? global.GiparcCantiere.getSectionStatus("portfolio", Core.state.siteConfig)
      : "active";
    const pfLabel = pfSecState === "active" ? "Portfolio ON" : (pfSecState === "cantiere" ? "Portfolio Cantiere" : "Portfolio Nascosto");
    const cvOn = Boolean(Core.state.siteConfig && Core.state.siteConfig.cvAttivo);
    const cantiere = Core.getCantiereConfig ? Core.getCantiereConfig() : { global: false };

    const st = Core.state.r2Storage || (lastDashboardData && lastDashboardData.storage) || null;
    const r2Limit = (st && st.limitBytes) || (10 * 1024 * 1024 * 1024);
    const r2Used = st ? Core.formatBytes(st.totalBytes || 0) : "Connetti per leggere";
    const r2Pct = st ? Math.min(100, ((st.totalBytes || 0) / r2Limit) * 100) : 0;
    const mediaFilesCount = st ? (Number(st.mediaCount) || 0) : 0;
    const backupsCount = st ? (Number(st.backupCount) || 0) : 0;

    // Repository GitHub: barra identica a R2 su limite 1 GB (1024 MB)
    const ghLimitMb = 1024;
    const ghMbVal = lastGhState.repoSizeKb > 0 ? (lastGhState.repoSizeKb / 1024) : 0;
    const ghPct = ghMbVal > 0 ? Math.min(100, (ghMbVal / ghLimitMb) * 100) : 0;
    const ghLabel = ghMbVal > 0 ? `${ghMbVal.toFixed(1)} MB / 1 GB (${ghPct.toFixed(1)}%)` : "Verifica dimensione...";

    // Limiti Cloudflare Free (R2 Class A/B + Worker)
    const cfLimits = (lastDashboardData && lastDashboardData.cfLimits) || null;
    let cfLimitsHtml = "";
    if (cfLimits && cfLimits.configured) {
      const aPct = Math.min(100, ((cfLimits.classAOps || 0) / (cfLimits.classALimit || 1000000)) * 100);
      const bPct = Math.min(100, ((cfLimits.classBOps || 0) / (cfLimits.classBLimit || 10000000)) * 100);
      const wPct = Math.min(100, ((cfLimits.workerDailyReqs || 0) / (cfLimits.workerDailyLimit || 100000)) * 100);
      cfLimitsHtml = `
        <div class="dash-storage-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
            <strong>Limiti Piano Cloudflare Free</strong>
            <span class="dash-mono-small">Live GraphQL Analytics</span>
          </div>
          <div class="dash-limits-grid">
            <div class="dash-limit-item">
              <div class="dash-limit-head">
                <span>R2 Classe A (scritture/mese)</span>
                <span class="dash-mono-small">${Number(cfLimits.classAOps || 0).toLocaleString("it-IT")} / 1.000.000 (${aPct.toFixed(1)}%)</span>
              </div>
              <div class="r2-storage-track"><div class="r2-storage-fill" style="width:${Math.max(1, aPct).toFixed(1)}%;background:${pctColor(aPct)};"></div></div>
            </div>
            <div class="dash-limit-item">
              <div class="dash-limit-head">
                <span>R2 Classe B (letture/mese)</span>
                <span class="dash-mono-small">${Number(cfLimits.classBOps || 0).toLocaleString("it-IT")} / 10.000.000 (${bPct.toFixed(1)}%)</span>
              </div>
              <div class="r2-storage-track"><div class="r2-storage-fill" style="width:${Math.max(1, bPct).toFixed(1)}%;background:${pctColor(bPct)};"></div></div>
            </div>
            <div class="dash-limit-item">
              <div class="dash-limit-head">
                <span>Richieste Worker (oggi)</span>
                <span class="dash-mono-small">${Number(cfLimits.workerDailyReqs || 0).toLocaleString("it-IT")} / 100.000 (${wPct.toFixed(1)}%)</span>
              </div>
              <div class="r2-storage-track"><div class="r2-storage-fill" style="width:${Math.max(1, wPct).toFixed(1)}%;background:${pctColor(wPct)};"></div></div>
            </div>
          </div>
        </div>
      `;
    } else {
      const noteMsg = (cfLimits && cfLimits.message)
        ? cfLimits.message
        : 'Per vedere live le operazioni R2 Classe A (1M/mese), Classe B (10M/mese) e Worker (100k/giorno), aggiungi il permesso "Account Analytics: Read" sul token Cloudflare collegato al Worker.';
      cfLimitsHtml = `
        <div class="dash-storage-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
            <strong>Limiti Piano Cloudflare Free (R2 &amp; Worker)</strong>
            <span class="dash-mono-small">In attesa permesso</span>
          </div>
          <div style="font-size:0.75rem;color:var(--muted);line-height:1.45;">
            ${esc(noteMsg)}
          </div>
        </div>
      `;
    }

    // Peso per Sezione (Cloudflare R2)
    const breakdown = Core.state.r2Breakdown || (lastDashboardData && lastDashboardData.storageBreakdown) || null;
    const sections = breakdown && Array.isArray(breakdown.bySection) ? breakdown.bySection : [];
    const totalBreakBytes = Math.max(1, (st && st.totalBytes) || sections.reduce((acc, s) => acc + (s.bytes || 0), 0));
    let sectionWeightsHtml = "";
    if (sections.length) {
      sectionWeightsHtml = `
        <div class="dash-storage-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
            <strong>Peso per Sezione (Cloudflare R2)</strong>
            <button type="button" class="adm-btn is-sm" id="btn-dash-open-heaviest">Vedi post più pesanti</button>
          </div>
          <div class="dash-sec-weights">
            ${sections.map(sec => {
              const sPct = Math.min(100, ((sec.bytes || 0) / totalBreakBytes) * 100);
              const isOrphan = sec.id === "orphans";
              return `
                <div class="dash-sec-row ${isOrphan ? "is-orphan" : ""}">
                  <div class="dash-sec-head">
                    <span><strong>${esc(sec.label)}</strong> <span style="color:var(--muted);font-size:0.72rem;">(${sec.count} file)</span></span>
                    <span class="dash-mono-small">${esc(Core.formatBytes(sec.bytes || 0))} · ${sPct.toFixed(1)}%</span>
                  </div>
                  <div class="r2-storage-track"><div class="r2-storage-fill" style="width:${Math.max(1.5, sPct).toFixed(1)}%;background:${isOrphan ? "#d97706" : "#0f0f0f"};"></div></div>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;
    }

    mount.innerHTML = `
      <div class="dash-sys-metrics">
        <div class="dash-sys-item">
          <span>Post pubblicati</span>
          <strong>${pubPosts}</strong>
        </div>
        <div class="dash-sys-item">
          <span>Bozze private</span>
          <strong>${draftPosts}</strong>
        </div>
        <div class="dash-sys-item">
          <span>Categorie barra</span>
          <strong>${cats.length}</strong>
        </div>
        <div class="dash-sys-item">
          <span>Pin Mappamondo 3D</span>
          <strong>${pinsCount}</strong>
        </div>
        <div class="dash-sys-item">
          <span>Stato Portfolio / CV</span>
          <strong>${esc(pfLabel)} · ${cvOn ? "CV ON" : "CV WIP"}</strong>
        </div>
        <div class="dash-sys-item">
          <span>Stato Sito Pubblico</span>
          <strong style="color:${cantiere.global ? "#b91c1c" : "#15803d"};">${cantiere.global ? "In Cantiere" : "Aperto al pubblico"}</strong>
        </div>
      </div>

      <div class="dash-storage-cards">
        <div class="dash-storage-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <strong>Spazio Media Cloudflare R2</strong>
            <span class="dash-mono-small">${st ? `${r2Used} / 10 GB (${r2Pct.toFixed(1)}%)` : r2Used}</span>
          </div>
          <div class="r2-storage-track" style="margin:6px 0;">
            <div class="r2-storage-fill" style="width:${st ? Math.max(1.5, r2Pct).toFixed(1) : 0}%;background:${pctColor(r2Pct)};"></div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <span style="font-size:0.74rem;color:var(--muted);">${st ? `${mediaFilesCount} file media attivi · ${backupsCount} backup automatici` : "Tutti i file foto, video e PDF risiedono su R2"}</span>
            <button type="button" class="adm-btn is-sm" id="btn-dash-cleanup-r2">Pulisci file orfani</button>
          </div>
        </div>

        <div class="dash-storage-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <strong>Repository Codice GitHub</strong>
            <span class="dash-mono-small">${esc(ghLabel)}</span>
          </div>
          <div class="r2-storage-track" style="margin:6px 0;">
            <div class="r2-storage-fill" style="width:${ghMbVal > 0 ? Math.max(1.5, ghPct).toFixed(1) : 0}%;background:${pctColor(ghPct)};"></div>
          </div>
          <div style="font-size:0.74rem;color:var(--muted);line-height:1.45;">
            Ospita esclusivamente codice HTML/CSS/JS, font locali e librerie self-hosted (limite consigliato GitHub Pages: 1 GB).
          </div>
        </div>

        ${cfLimitsHtml}
        ${sectionWeightsHtml}
      </div>
    `;

    document.getElementById("btn-dash-cleanup-r2")?.addEventListener("click", () => {
      document.getElementById("btn-r2-cleanup")?.click();
    });
    document.getElementById("btn-dash-open-heaviest")?.addEventListener("click", () => {
      if (global.AdminUI && global.AdminUI.openHeaviestPosts) {
        global.AdminUI.openHeaviestPosts();
      }
    });
  }

  /* ================= 4B. POP-UP ALLERTA INTELLIGENTE (80% AVVISO / 90% CRITICO) ================= */
  function collectThresholdAlerts() {
    const Core = getCore();
    if (!Core) return [];
    const alerts = [];

    const st = Core.state.r2Storage || (lastDashboardData && lastDashboardData.storage) || null;
    if (st && st.limitBytes) {
      const pct = ((st.totalBytes || 0) / st.limitBytes) * 100;
      if (pct >= 80) {
        alerts.push({
          kind: "space",
          severity: pct >= 90 ? "critical" : "warning",
          title: "Spazio Media Cloudflare R2",
          current: `${Core.formatBytes(st.totalBytes || 0)} / 10 GB`,
          pct
        });
      }
    }

    if (lastGhState.repoSizeKb > 0) {
      const ghMb = lastGhState.repoSizeKb / 1024;
      const pct = (ghMb / 1024) * 100;
      if (pct >= 80) {
        alerts.push({
          kind: "space",
          severity: pct >= 90 ? "critical" : "warning",
          title: "Repository Codice GitHub",
          current: `${ghMb.toFixed(1)} MB / 1 GB`,
          pct
        });
      }
    }

    const cf = (lastDashboardData && lastDashboardData.cfLimits) || null;
    if (cf && cf.configured) {
      const aPct = ((cf.classAOps || 0) / (cf.classALimit || 1000000)) * 100;
      if (aPct >= 80) {
        alerts.push({
          kind: "writes",
          severity: aPct >= 90 ? "critical" : "warning",
          title: "Operazioni R2 Classe A (scritture/mese)",
          current: `${Number(cf.classAOps || 0).toLocaleString("it-IT")} / 1.000.000`,
          pct: aPct
        });
      }
      const bPct = ((cf.classBOps || 0) / (cf.classBLimit || 10000000)) * 100;
      if (bPct >= 80) {
        alerts.push({
          kind: "traffic",
          severity: bPct >= 90 ? "critical" : "warning",
          title: "Operazioni R2 Classe B (letture/mese)",
          current: `${Number(cf.classBOps || 0).toLocaleString("it-IT")} / 10.000.000`,
          pct: bPct
        });
      }
      const wPct = ((cf.workerDailyReqs || 0) / (cf.workerDailyLimit || 100000)) * 100;
      if (wPct >= 80) {
        alerts.push({
          kind: "traffic",
          severity: wPct >= 90 ? "critical" : "warning",
          title: "Richieste Worker giornaliere",
          current: `${Number(cf.workerDailyReqs || 0).toLocaleString("it-IT")} / 100.000`,
          pct: wPct
        });
      }
    }

    return alerts.sort((a, b) => b.pct - a.pct);
  }

  function showStartupAlertModal(alerts) {
    const Core = getCore();
    if (!Core || !alerts || !alerts.length) return;
    const existing = document.getElementById("giparc-startup-alert-modal");
    if (existing) existing.remove();

    const breakdown = Core.state.r2Breakdown || (lastDashboardData && lastDashboardData.storageBreakdown) || null;
    const sections = breakdown && Array.isArray(breakdown.bySection)
      ? breakdown.bySection.filter(s => s.id !== "orphans" && s.id !== "backups")
      : [];
    const topSection = sections[0] || null;
    const topPosts = breakdown && breakdown.byPost
      ? Object.values(breakdown.byPost).sort((a, b) => (b.bytes || 0) - (a.bytes || 0)).slice(0, 3)
      : [];
    const hasSpaceIssue = alerts.some(a => a.kind === "space");
    const hasTrafficIssue = alerts.some(a => a.kind === "traffic" || a.kind === "writes");
    const isCritical = alerts.some(a => a.severity === "critical");

    const adviceParts = [];
    if (hasSpaceIssue) {
      const orphanNote = breakdown && breakdown.orphanCount > 0
        ? `Ci sono <strong>${breakdown.orphanCount} file orfani (${esc(Core.formatBytes(breakdown.orphanBytes || 0))})</strong> che puoi liberare subito.`
        : "Esegui prima una scansione dei file orfani su R2.";
      const heavyNote = topSection
        ? ` La sezione più pesante è <strong>${esc(topSection.label)} (${esc(Core.formatBytes(topSection.bytes || 0))})</strong>.`
        : "";
      const postsList = topPosts.length
        ? `<div style="margin-top:5px;font-size:0.76rem;color:#444440;">Post più pesanti: ${topPosts.map(p => `<strong>${esc(p.title)}</strong> (${esc(Core.formatBytes(p.bytes || 0))})`).join(" · ")}</div>`
        : "";
      adviceParts.push(`<div class="dash-alert-advice"><strong>Consiglio spazio:</strong> ${orphanNote}${heavyNote}${postsList}</div>`);
    }
    if (hasTrafficIssue) {
      const secTxt = topSection
        ? `La sezione con più media è <strong>${esc(topSection.label)}</strong>: `
        : "";
      adviceParts.push(`<div class="dash-alert-advice"><strong>Consiglio traffico:</strong> ${secTxt}se le letture stanno salendo troppo, puoi mettere temporaneamente quella sezione in <strong>Cantiere</strong> per frenare le richieste pubbliche.</div>`);
    }

    const wrap = document.createElement("div");
    wrap.id = "giparc-startup-alert-modal";
    wrap.className = "adm-modal-backdrop is-open";
    wrap.innerHTML = `
      <div class="adm-modal-box" role="dialog" aria-modal="true" aria-labelledby="sa-title" style="max-width:520px;">
        <div class="adm-modal-kicker">${isCritical ? "Allerta Critica Risorse (>= 90%)" : "Avviso Soglia Risorse (>= 80%)"}</div>
        <h3 id="sa-title" style="margin:4px 0 10px;font-size:1.05rem;">Controlla i limiti del tuo piano</h3>
        <div class="dash-alert-list">
          ${alerts.map(a => `
            <div class="dash-alert-card ${a.severity === "critical" ? "is-critical" : "is-warning"}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <strong>${esc(a.title)}</strong>
                <span class="dash-alert-pill ${a.severity === "critical" ? "is-critical" : "is-warning"}">${a.pct.toFixed(1)}% · ${a.severity === "critical" ? "Critico" : "Avviso"}</span>
              </div>
              <div class="dash-mono-small" style="margin-top:3px;">${esc(a.current)}</div>
            </div>
          `).join("")}
        </div>
        ${adviceParts.join("")}
        <div class="adm-modal-actions" style="flex-wrap:wrap;justify-content:flex-start;margin-top:14px;">
          ${hasSpaceIssue ? `<button type="button" class="adm-btn is-sm is-primary" id="sa-go-orphans">Vai a Pulisci file orfani</button>` : ""}
          ${hasSpaceIssue ? `<button type="button" class="adm-btn is-sm" id="sa-go-heaviest">Vedi post più pesanti</button>` : ""}
          ${hasTrafficIssue ? `<button type="button" class="adm-btn is-sm is-primary" id="sa-go-cantiere">Apri gestione Cantiere</button>` : ""}
          <button type="button" class="adm-btn is-sm" id="sa-close" style="margin-left:auto;">Chiudi</button>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);
    if (global.GiparcSheet) global.GiparcSheet.lockBody();

    let closed = false;
    const close = (fromPop = false) => {
      if (closed) return;
      closed = true;
      wrap.remove();
      if (global.GiparcSheet) {
        global.GiparcSheet.unlockBody();
        global.GiparcSheet.popOverlay("startup-alert-modal", fromPop);
      }
    };
    wrap.querySelector("#sa-close")?.addEventListener("click", () => close(false));
    wrap.addEventListener("click", (e) => { if (e.target === wrap) close(false); });
    if (global.GiparcSheet) {
      global.GiparcSheet.pushOverlay("startup-alert-modal", (fromPop) => close(fromPop));
    }
    wrap.querySelector("#sa-go-orphans")?.addEventListener("click", () => {
      close();
      if (global.AdminUI && global.AdminUI.switchTab) global.AdminUI.switchTab("dashboard");
      setTimeout(() => document.getElementById("btn-r2-cleanup")?.click(), 120);
    });
    wrap.querySelector("#sa-go-heaviest")?.addEventListener("click", () => {
      close();
      if (global.AdminUI && global.AdminUI.openHeaviestPosts) global.AdminUI.openHeaviestPosts();
    });
    wrap.querySelector("#sa-go-cantiere")?.addEventListener("click", () => {
      close();
      if (global.AdminUI && global.AdminUI.openCantiereSettings) global.AdminUI.openCantiereSettings();
    });
  }

  function checkAndShowStartupAlerts() {
    if (startupAlertShown) return;
    const alerts = collectThresholdAlerts();
    if (!alerts.length) return;
    startupAlertShown = true;
    showStartupAlertModal(alerts);
  }

  function renderActivityLog(remoteActivity) {
    const Core = getCore();
    const mount = document.getElementById("dash-activity-list");
    if (!mount) return;

    const remote = Array.isArray(remoteActivity) ? remoteActivity : [];
    const local = Core && Core.getLocalActivityCache ? Core.getLocalActivityCache() : [];

    // Combina evitando duplicati ravvicinati (stesso titolo nello stesso minuto)
    const seen = new Set();
    const merged = [];
    [...remote, ...local]
      .sort((a, b) => String(b.time || "").localeCompare(String(a.time || "")))
      .forEach(item => {
        if (!item || !item.label) return;
        const minuteBucket = String(item.time || "").slice(0, 16);
        const sig = `${item.label}|${minuteBucket}`;
        if (seen.has(sig)) return;
        seen.add(sig);
        merged.push(item);
      });

    const topItems = merged.slice(0, 18);
    if (!topItems.length) {
      mount.innerHTML = `<div class="dash-empty-note">Nessuna azione registrata di recente. Le tue prossime pubblicazioni, modifiche ed eliminazioni appariranno qui con data, ora ed esito.</div>`;
      return;
    }

    mount.innerHTML = topItems.map(act => {
      const badge = humanizeActivityType(act.status === "error" ? "error" : act.type);
      const isOk = act.status !== "error";
      return `
        <div class="dash-act-row">
          <span class="dash-act-type ${badge.cls}">${esc(badge.label)}</span>
          <div class="dash-act-main">
            <div class="dash-act-title">${esc(act.label)}</div>
            ${act.detail ? `<div class="dash-act-detail">${esc(act.detail)}</div>` : ""}
          </div>
          <div class="dash-act-right">
            <span class="dash-act-state ${isOk ? "is-ok" : "is-err"}">${isOk ? "Online" : "Errore"}</span>
            <span class="dash-act-time">${esc(formatDateTimeIt(act.time))}</span>
          </div>
        </div>
      `;
    }).join("");
  }

  /* ================= 5. REFRESH COMPLETO DASHBOARD ================= */
  async function refreshAll(showFeedback = false) {
    const Core = getCore();
    if (!Core) return;

    const refreshBtn = document.getElementById("btn-dash-refresh");
    if (refreshBtn && showFeedback) {
      refreshBtn.disabled = true;
      refreshBtn.textContent = "Aggiornamento...";
    }

    renderSystemSummary();
    const cfg = Core.loadCloudConfig();
    const hasKey = Boolean(cfg.key);

    const tasks = [
      checkR2PublicFeed(),
      checkGitHubPagesStatus()
    ];

    if (hasKey) {
      tasks.push(
        Core.r2GetDashboard()
          .then(data => {
            lastDashboardData = data;
            if (data.contentUpdatedAt) {
              lastR2LiveState = {
                status: "online",
                label: "Ufficialmente Online",
                updatedAt: data.contentUpdatedAt
              };
            }
            renderDeployStatusCards();
            renderTrafficAnalytics(data.stats, true);
            renderSystemSummary();
            renderActivityLog(data.activity);
            if (global.AdminUI && global.AdminUI.renderPostsList) {
              global.AdminUI.renderPostsList();
            }
          })
          .catch(err => {
            renderTrafficAnalytics(null, false);
            renderActivityLog([]);
            if (showFeedback) Core.showToast(err.message || "Impossibile caricare statistiche R2", "error");
          })
      );
    } else {
      renderTrafficAnalytics(null, false);
      renderActivityLog([]);
    }

    await Promise.allSettled(tasks);
    checkAndShowStartupAlerts();

    if (refreshBtn && showFeedback) {
      refreshBtn.disabled = false;
      refreshBtn.textContent = "Aggiorna tutto";
      Core.showToast("Dashboard aggiornata in tempo reale", "ok");
    }
  }

  function refreshQuiet() {
    refreshAll(false).catch(() => {});
  }

  function onTabOpen() {
    refreshAll(false).catch(() => {});
  }

  function init() {
    const Core = getCore();
    if (!Core) return;

    Core.onOperationChange(syncDashboardOperationCard);

    document.getElementById("btn-dash-refresh")?.addEventListener("click", () => refreshAll(true));
    document.getElementById("btn-dash-verify-r2")?.addEventListener("click", async () => {
      await checkR2PublicFeed();
      Core.showToast("Stato contenuti Cloudflare verificato", "ok");
    });
    document.getElementById("btn-dash-verify-gh")?.addEventListener("click", async () => {
      await checkGitHubPagesStatus();
      Core.showToast("Stato deploy GitHub Pages verificato", "ok");
    });
    document.getElementById("admin-upload-close")?.addEventListener("click", () => {
      Core.dismissOperationBar();
    });

    renderSystemSummary();
    renderActivityLog([]);
    renderTrafficAnalytics(null, Boolean(Core.loadCloudConfig().key));

    // Carica dati silenziosamente all'avvio
    setTimeout(() => refreshQuiet(), 250);
  }

  global.AdminDashboard = {
    init,
    refresh: refreshAll,
    refreshQuiet,
    onTabOpen,
    checkGitHubPagesStatus,
    collectThresholdAlerts,
    showStartupAlertModal
  };
})(window);
