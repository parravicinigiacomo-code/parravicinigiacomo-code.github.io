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

  /* ================= 4. RIEPILOGO SISTEMA & REGISTRO ATTIVITA ================= */
  function renderSystemSummary() {
    const Core = getCore();
    const mount = document.getElementById("dash-system-summary");
    if (!mount || !Core) return;

    const allPosts = Array.isArray(Core.state.archivio) ? Core.state.archivio : [];
    const pubPosts = allPosts.filter(p => !p.bozza).length;
    const draftPosts = allPosts.filter(p => p.bozza).length;
    const pinsCount = Array.isArray(Core.state.viaggiPins) ? Core.state.viaggiPins.length : 0;
    const cats = Core.getCategoriesConfig ? Core.getCategoriesConfig() : [];
    const pf = Core.getPortfolioConfig ? Core.getPortfolioConfig() : { attivo: false };
    const cvOn = Boolean(Core.state.siteConfig && Core.state.siteConfig.cvAttivo);
    const cantiere = Core.getCantiereConfig ? Core.getCantiereConfig() : { global: false };

    const st = Core.state.r2Storage || (lastDashboardData && lastDashboardData.storage) || null;
    const r2Used = st ? Core.formatBytes(st.totalBytes || 0) : "Connetti per leggere";
    const r2Pct = st ? Math.min(100, ((st.totalBytes || 0) / (st.limitBytes || (10 * 1024 * 1024 * 1024))) * 100) : 0;
    const mediaFilesCount = st ? (Number(st.mediaCount) || 0) : 0;
    const backupsCount = st ? (Number(st.backupCount) || 0) : 0;
    const ghMb = lastGhState.repoSizeKb > 0 ? `${(lastGhState.repoSizeKb / 1024).toFixed(1)} MB` : "Leggero (solo codice)";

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
          <strong>${pf.attivo ? "Portfolio ON" : "Portfolio WIP"} · ${cvOn ? "CV ON" : "CV WIP"}</strong>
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
            <div class="r2-storage-fill" style="width:${st ? Math.max(1.5, r2Pct).toFixed(1) : 0}%;"></div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <span style="font-size:0.74rem;color:var(--muted);">${st ? `${mediaFilesCount} file media attivi · ${backupsCount} backup automatici` : "Tutti i file foto, video e PDF risiedono su R2"}</span>
            <button type="button" class="adm-btn is-sm" id="btn-dash-cleanup-r2">Pulisci file orfani</button>
          </div>
        </div>

        <div class="dash-storage-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <strong>Repository Codice GitHub</strong>
            <span class="dash-mono-small">${esc(ghMb)}</span>
          </div>
          <div style="font-size:0.76rem;color:var(--muted);line-height:1.45;margin-top:4px;">
            Ospita esclusivamente il codice HTML/CSS/JS, i font locali e le librerie self-hosted (zero foto pesanti su GitHub).
          </div>
        </div>
      </div>
    `;

    document.getElementById("btn-dash-cleanup-r2")?.addEventListener("click", () => {
      document.getElementById("btn-r2-cleanup")?.click();
    });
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
    checkGitHubPagesStatus
  };
})(window);
