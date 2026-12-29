/* ==========================================================================
   GIP-ARC - CLOUDFLARE WORKER (R2 Media + Live Content API + GDPR Stats)
   Deploy name: giparc-api
   Binding: BUCKET -> R2 bucket "giparc-media"
   Secret:  ADMIN_KEY -> Chiave segreta per Studio Admin (mai nel codice)
   ========================================================================== */

const ALLOWED_ORIGINS = [
  "https://giacomoparravicini.com",
  "https://www.giacomoparravicini.com",
  "https://parravicinigiacomo-code.github.io"
];

const FREE_TIER_LIMIT_BYTES = 10 * 1024 * 1024 * 1024; // 10 GB R2 free tier
const MAX_BACKUPS = 30;
const MAX_DATA_URI_LEN = 8000;

function isAllowedOrigin(origin) {
  if (!origin) return false;
  if (ALLOWED_ORIGINS.includes(origin)) return true;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return true;
  return false;
}

function corsHeaders(request, isPublicRead) {
  const origin = request.headers.get("Origin") || "";
  const h = new Headers();
  if (isPublicRead) {
    h.set("Access-Control-Allow-Origin", "*");
    h.set("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
    h.set("Access-Control-Allow-Headers", "Range, Content-Type, If-None-Match");
    h.set("Access-Control-Expose-Headers", "Content-Length, Content-Range, Accept-Ranges, ETag");
  } else {
    h.set("Access-Control-Allow-Origin", isAllowedOrigin(origin) ? origin : ALLOWED_ORIGINS[0]);
    h.set("Vary", "Origin");
    h.set("Access-Control-Allow-Methods", "GET, PUT, POST, DELETE, OPTIONS");
    h.set("Access-Control-Allow-Headers", "Authorization, Content-Type, X-Filename");
  }
  h.set("Access-Control-Max-Age", "86400");
  return h;
}

function jsonResp(request, data, status = 200, isPublicRead = false) {
  const h = corsHeaders(request, isPublicRead);
  h.set("Content-Type", "application/json; charset=utf-8");
  h.set("Cache-Control", "no-store, no-cache, must-revalidate");
  return new Response(JSON.stringify(data), { status, headers: h });
}

function constantTimeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  if (ab.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) diff |= ab[i] ^ bb[i];
  return diff === 0;
}

function isAuthorized(request, env) {
  const secret = env.ADMIN_KEY;
  if (!secret) return false;
  const auth = request.headers.get("Authorization") || "";
  const m = auth.match(/^Bearer\s+(.+)$/i);
  if (!m) return false;
  return constantTimeEqual(m[1].trim(), secret);
}

function sanitizeKey(raw) {
  let k = "";
  try { k = decodeURIComponent(String(raw || "")); } catch (_) { return ""; }
  k = k.replace(/^\/+/, "").replace(/\/{2,}/g, "/");
  if (!k || k.includes("..") || k.includes("\\") || /[\x00-\x1f]/.test(k)) return "";
  return k;
}

function guessContentType(key) {
  const ext = (key.split(".").pop() || "").toLowerCase();
  const map = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    gif: "image/gif",
    svg: "image/svg+xml",
    avif: "image/avif",
    mp4: "video/mp4",
    webm: "video/webm",
    mov: "video/quicktime",
    m4v: "video/x-m4v",
    pdf: "application/pdf",
    json: "application/json; charset=utf-8",
    js: "application/javascript; charset=utf-8"
  };
  return map[ext] || "application/octet-stream";
}

function findHugeDataUri(node, path = "") {
  if (typeof node === "string") {
    if (node.startsWith("data:") && node.length > MAX_DATA_URI_LEN) {
      return `${path || "root"} (${Math.round(node.length / 1024)} KB Base64)`;
    }
    return null;
  }
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i++) {
      const hit = findHugeDataUri(node[i], `${path}[${i}]`);
      if (hit) return hit;
    }
    return null;
  }
  if (node && typeof node === "object") {
    for (const [k, v] of Object.entries(node)) {
      const hit = findHugeDataUri(v, path ? `${path}.${k}` : k);
      if (hit) return hit;
    }
  }
  return null;
}

async function computeStorageStats(bucket, contentObj = null) {
  let cursor = undefined;
  let mediaBytes = 0;
  let mediaCount = 0;
  let backupBytes = 0;
  let backupCount = 0;
  let dataBytes = 0;
  let totalCount = 0;
  const mediaSizes = contentObj ? new Map() : null;

  for (let page = 0; page < 50; page++) {
    const listed = await bucket.list({ cursor, limit: 1000 });
    for (const obj of listed.objects) {
      totalCount++;
      if (obj.key.startsWith("media/")) {
        mediaBytes += obj.size;
        mediaCount++;
        if (mediaSizes) mediaSizes.set(obj.key, obj.size);
      } else if (obj.key.startsWith("backups/")) {
        backupBytes += obj.size;
        backupCount++;
      } else {
        dataBytes += obj.size;
      }
    }
    if (!listed.truncated) break;
    cursor = listed.cursor;
  }

  const totalBytes = mediaBytes + backupBytes + dataBytes;
  const result = {
    mediaBytes,
    mediaCount,
    backupBytes,
    backupCount,
    dataBytes,
    totalBytes,
    totalCount,
    limitBytes: FREE_TIER_LIMIT_BYTES
  };

  if (contentObj && mediaSizes) {
    const byPost = {};
    const sectionAcc = new Map();
    const assignedKeys = new Set();

    const addSection = (id, label, bytes, count) => {
      if (!sectionAcc.has(id)) sectionAcc.set(id, { id, label, bytes: 0, count: 0 });
      const s = sectionAcc.get(id);
      s.bytes += bytes;
      s.count += count;
    };

    const archivio = Array.isArray(contentObj.archivio) ? contentObj.archivio : [];
    archivio.forEach(post => {
      if (!post || !post.id) return;
      const keys = extractReferencedMediaKeys(post);
      let pBytes = 0;
      let pCount = 0;
      keys.forEach(k => {
        if (mediaSizes.has(k)) {
          pBytes += mediaSizes.get(k);
          pCount++;
          assignedKeys.add(k);
        }
      });
      const catLabel = String(post.categoria || "Altro").trim() || "Altro";
      const catId = catLabel.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "altro";
      byPost[post.id] = {
        id: post.id,
        title: post.titolo || post.id,
        categoria: catLabel,
        bytes: pBytes,
        count: pCount
      };
      addSection(catId, catLabel, pBytes, pCount);
    });

    // Portfolio media
    if (contentObj.siteConfig && contentObj.siteConfig.portfolio) {
      const pfKeys = extractReferencedMediaKeys(contentObj.siteConfig.portfolio);
      let pfBytes = 0, pfCount = 0;
      pfKeys.forEach(k => {
        if (mediaSizes.has(k) && !assignedKeys.has(k)) {
          pfBytes += mediaSizes.get(k);
          pfCount++;
          assignedKeys.add(k);
        }
      });
      if (pfCount > 0) addSection("portfolio", "Portfolio", pfBytes, pfCount);
    }

    // Font & altri asset di sito / pin manuali
    const otherSiteKeys = new Set([
      ...extractReferencedMediaKeys(contentObj.siteConfig || {}),
      ...extractReferencedMediaKeys(contentObj.cvData || {}),
      ...extractReferencedMediaKeys(contentObj.viaggiPins || [])
    ]);
    let siteBytes = 0, siteCount = 0;
    otherSiteKeys.forEach(k => {
      if (mediaSizes.has(k) && !assignedKeys.has(k)) {
        siteBytes += mediaSizes.get(k);
        siteCount++;
        assignedKeys.add(k);
      }
    });
    if (siteCount > 0) addSection("site-assets", "Font & Asset Sito", siteBytes, siteCount);

    // File orfani (in media/ ma non referenziati da nessun post o asset)
    let orphanBytes = 0, orphanCount = 0;
    mediaSizes.forEach((sz, k) => {
      if (!assignedKeys.has(k)) {
        orphanBytes += sz;
        orphanCount++;
      }
    });
    if (orphanCount > 0) addSection("orphans", "File orfani (pulibili)", orphanBytes, orphanCount);

    // Backup automatici
    if (backupCount > 0) addSection("backups", "Backup automatici", backupBytes, backupCount);

    const bySection = Array.from(sectionAcc.values())
      .sort((a, b) => b.bytes - a.bytes);

    result.breakdown = {
      bySection,
      byPost,
      orphanBytes,
      orphanCount
    };
  }

  return result;
}

const R2_CLASS_A_ACTIONS = new Set([
  "ListBuckets", "PutBucket", "ListObjects", "PutObject", "CopyObject",
  "CompleteMultipartUpload", "CreateMultipartUpload", "ListMultipartUploads",
  "UploadPart", "UploadPartCopy", "ListParts", "PutBucketEncryption",
  "PutBucketCors", "PutBucketLifecycleConfiguration", "PutBucketInventoryConfiguration"
]);
const R2_CLASS_B_ACTIONS = new Set([
  "HeadBucket", "HeadObject", "GetObject", "UsageSummary",
  "GetBucketEncryption", "GetBucketLocation", "GetBucketCors",
  "GetBucketLifecycleConfiguration", "GetBucketInventoryConfiguration"
]);

async function fetchCloudflareLimits(env) {
  const token = env.CF_API_TOKEN || "";
  const accountId = env.CF_ACCOUNT_ID || "";
  const bucketName = env.CF_R2_BUCKET_NAME || "giparc-media";
  const workerName = env.CF_WORKER_NAME || "giparc-api";

  const limits = {
    classALimit: 1000000,
    classBLimit: 10000000,
    workerDailyLimit: 100000
  };

  if (!token || !accountId) {
    return {
      configured: false,
      reason: "missing_token",
      message: 'Permesso "Account Analytics: Read" non ancora collegato al Worker (imposta CF_API_TOKEN e CF_ACCOUNT_ID).',
      ...limits
    };
  }

  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0)).toISOString();
  const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0)).toISOString();
  const nowIso = now.toISOString();

  const query = `
    query GiparcLimits($accountTag: string!, $bucketName: string!, $workerName: string!, $monthStart: Time!, $dayStart: Time!, $now: Time!) {
      viewer {
        accounts(filter: { accountTag: $accountTag }) {
          r2OperationsAdaptiveGroups(
            limit: 1000
            filter: { datetime_geq: $monthStart, datetime_leq: $now, bucketName: $bucketName }
          ) {
            dimensions { actionType }
            sum { requests }
          }
          workersInvocationsAdaptive(
            limit: 1000
            filter: { datetime_geq: $dayStart, datetime_leq: $now, scriptName: $workerName }
          ) {
            sum { requests }
          }
        }
      }
    }
  `;

  try {
    const res = await fetch("https://api.cloudflare.com/client/v4/graphql", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        query,
        variables: { accountTag: accountId, bucketName, workerName, monthStart, dayStart, now: nowIso }
      })
    });

    if (res.status === 401 || res.status === 403) {
      return {
        configured: false,
        reason: "missing_permission",
        message: 'Il token Cloudflare attuale non dispone ancora del permesso "Account Analytics: Read".',
        ...limits
      };
    }

    const json = await res.json();
    if (!res.ok || (Array.isArray(json.errors) && json.errors.length)) {
      const errMsg = (json.errors && json.errors[0] && json.errors[0].message) || `HTTP ${res.status}`;
      return {
        configured: false,
        reason: "missing_permission",
        message: `Analytics Cloudflare non ancora autorizzate ("Account Analytics: Read"): ${errMsg}`,
        ...limits
      };
    }

    const acct = json && json.data && json.data.viewer && json.data.viewer.accounts && json.data.viewer.accounts[0];
    if (!acct) {
      return {
        configured: false,
        reason: "no_account",
        message: 'Account Cloudflare non accessibile con il token attuale (verifica permesso "Account Analytics: Read").',
        ...limits
      };
    }

    let classAOps = 0;
    let classBOps = 0;
    (acct.r2OperationsAdaptiveGroups || []).forEach(g => {
      const act = g && g.dimensions && g.dimensions.actionType;
      const reqs = Number(g && g.sum && g.sum.requests) || 0;
      if (R2_CLASS_A_ACTIONS.has(act)) classAOps += reqs;
      else if (R2_CLASS_B_ACTIONS.has(act)) classBOps += reqs;
    });

    const workerDailyReqs = (acct.workersInvocationsAdaptive || [])
      .reduce((acc, row) => acc + (Number(row && row.sum && row.sum.requests) || 0), 0);

    return {
      configured: true,
      updatedAt: nowIso,
      classAOps,
      classBOps,
      workerDailyReqs,
      ...limits
    };
  } catch (err) {
    return {
      configured: false,
      reason: "network_error",
      message: `Impossibile leggere Analytics Cloudflare: ${err && err.message ? err.message : "errore rete"}`,
      ...limits
    };
  }
}

function extractReferencedMediaKeys(contentObj) {
  const keys = new Set();
  const walk = (node) => {
    if (typeof node === "string") {
      // Match full URLs containing /media/... or bare media/... keys
      const m = node.match(/(?:^|\/)(media\/[^\s"'?#<>]+)/);
      if (m && m[1]) {
        const clean = sanitizeKey(m[1]);
        if (clean.startsWith("media/")) keys.add(clean);
      }
      // Also inspect HTML img/video/a src/href inside descrizioneHtml
      const htmlRe = /\/(media\/[^\s"'?#<>]+)/g;
      let hm;
      while ((hm = htmlRe.exec(node)) !== null) {
        const clean = sanitizeKey(hm[1]);
        if (clean.startsWith("media/")) keys.add(clean);
      }
      return;
    }
    if (Array.isArray(node)) {
      node.forEach(walk);
    } else if (node && typeof node === "object") {
      Object.values(node).forEach(walk);
    }
  };
  walk(contentObj);
  return keys;
}

async function pruneOldBackups(bucket) {
  const listed = await bucket.list({ prefix: "backups/", limit: 200 });
  const items = listed.objects
    .slice()
    .sort((a, b) => b.key.localeCompare(a.key)); // newest first (ISO timestamp)
  if (items.length <= MAX_BACKUPS) return;
  const toDelete = items.slice(MAX_BACKUPS).map(o => o.key);
  await bucket.delete(toDelete);
}

async function deleteMediaKeys(bucket, keys) {
  const valid = [...new Set(
    (Array.isArray(keys) ? keys : [])
      .map(sanitizeKey)
      .filter(k => k.startsWith("media/"))
  )];
  if (!valid.length) return 0;
  for (let i = 0; i < valid.length; i += 500) {
    await bucket.delete(valid.slice(i, i + 500));
  }
  return valid.length;
}

async function handleMediaGet(request, env, key) {
  if (!key.startsWith("media/")) {
    return new Response("Not Found", { status: 404, headers: corsHeaders(request, true) });
  }

  const isHead = request.method === "HEAD";
  const rangeHeader = request.headers.get("Range");

  const obj = isHead
    ? await env.BUCKET.head(key)
    : await env.BUCKET.get(key, rangeHeader ? { range: request.headers } : undefined);

  if (!obj) {
    return new Response("Not Found", { status: 404, headers: corsHeaders(request, true) });
  }

  const h = corsHeaders(request, true);
  const ct = (obj.httpMetadata && obj.httpMetadata.contentType) || guessContentType(key);
  h.set("Content-Type", ct);
  h.set("Accept-Ranges", "bytes");
  h.set("Cache-Control", "public, max-age=31536000, immutable");
  if (obj.httpEtag) h.set("ETag", obj.httpEtag);

  if (isHead) {
    h.set("Content-Length", String(obj.size));
    return new Response(null, { status: 200, headers: h });
  }

  if (rangeHeader && obj.range) {
    const start = obj.range.offset ?? 0;
    const len = obj.range.length ?? (obj.size - start);
    const end = start + len - 1;
    h.set("Content-Range", `bytes ${start}-${end}/${obj.size}`);
    h.set("Content-Length", String(len));
    return new Response(obj.body, { status: 206, headers: h });
  }

  h.set("Content-Length", String(obj.size));
  return new Response(obj.body, { status: 200, headers: h });
}

async function handleDataGet(request, env, pathname) {
  const obj = await env.BUCKET.get("data/content.json");
  if (!obj) {
    return jsonResp(request, { ok: false, error: "Content not initialized" }, 404, true);
  }
  const raw = await obj.text();
  const h = corsHeaders(request, true);
  h.set("Cache-Control", "no-store, no-cache, must-revalidate");
  if (obj.httpEtag) h.set("ETag", obj.httpEtag);

  if (pathname === "/data/content.json") {
    h.set("Content-Type", "application/json; charset=utf-8");
    return new Response(raw, { status: 200, headers: h });
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (_) {
    return new Response("/* Invalid JSON in R2 */", { status: 500, headers: h });
  }

  if (pathname === "/data/archivio.js") {
    h.set("Content-Type", "application/javascript; charset=utf-8");
    const js = [
      "// GIP-ARC Live Data (Cloudflare R2)",
      `var SITE_CONFIG = ${JSON.stringify(parsed.siteConfig || {})};`,
      `var CV_DATA = ${JSON.stringify(parsed.cvData || {})};`,
      `var ARCHIVIO = ${JSON.stringify(parsed.archivio || [])};`,
      `window.__GIPARC_DATA_SOURCE = "r2";`,
      `window.__GIPARC_UPDATED_AT = ${JSON.stringify(parsed.updatedAt || "")};`
    ].join("\n");
    return new Response(js, { status: 200, headers: h });
  }

  if (pathname === "/data/viaggi.js") {
    h.set("Content-Type", "application/javascript; charset=utf-8");
    const js = [
      "// GIP-ARC Live Globe Pins (Cloudflare R2)",
      `var VIAGGI_PINS = ${JSON.stringify(parsed.viaggiPins || [])};`
    ].join("\n");
    return new Response(js, { status: 200, headers: h });
  }

  return new Response("Not Found", { status: 404, headers: h });
}

const STATS_KEY = "stats/summary.json";
const ACTIVITY_KEY = "stats/activity.json";
const MAX_ACTIVITY_ITEMS = 50;
const BOT_UA_RE = /(bot|crawl|spider|slurp|lighthouse|headless|facebookexternalhit|whatsapp|telegrambot|discordbot|preview)/i;

function emptyStatsSummary() {
  return {
    totalHits: 0,
    byDay: {},
    byPage: {},
    byDevice: { desktop: 0, mobile: 0 },
    byRef: {},
    updatedAt: ""
  };
}

async function readJsonFromBucket(bucket, key, fallback) {
  try {
    const obj = await bucket.get(key);
    if (!obj) return fallback;
    const parsed = JSON.parse(await obj.text());
    return parsed && typeof parsed === "object" ? parsed : fallback;
  } catch (_) {
    return fallback;
  }
}

function capTopMap(mapObj, maxKeys) {
  const entries = Object.entries(mapObj || {});
  if (entries.length <= maxKeys) return mapObj || {};
  entries.sort((a, b) => (Number(b[1]) || 0) - (Number(a[1]) || 0));
  return Object.fromEntries(entries.slice(0, maxKeys));
}

function pruneDaysMap(byDay, maxDays = 90) {
  const entries = Object.entries(byDay || {}).sort((a, b) => a[0].localeCompare(b[0]));
  if (entries.length <= maxDays) return Object.fromEntries(entries);
  return Object.fromEntries(entries.slice(entries.length - maxDays));
}

async function recordAnonymousHit(bucket, payload) {
  const summary = Object.assign(emptyStatsSummary(), await readJsonFromBucket(bucket, STATS_KEY, emptyStatsSummary()));
  const day = new Date().toISOString().slice(0, 10);
  const rawPage = String((payload && payload.page) || "/#archivio").trim().slice(0, 120) || "/#archivio";
  const page = rawPage.startsWith("/") ? rawPage : `/${rawPage}`;
  const device = payload && payload.device === "mobile" ? "mobile" : "desktop";
  const ref = String((payload && payload.ref) || "").trim().toLowerCase().replace(/[^a-z0-9.-]/g, "").slice(0, 80);

  summary.totalHits = (Number(summary.totalHits) || 0) + 1;
  summary.byDay = summary.byDay || {};
  summary.byDay[day] = (Number(summary.byDay[day]) || 0) + 1;
  summary.byDay = pruneDaysMap(summary.byDay, 90);

  summary.byPage = summary.byPage || {};
  summary.byPage[page] = (Number(summary.byPage[page]) || 0) + 1;
  summary.byPage = capTopMap(summary.byPage, 80);

  summary.byDevice = summary.byDevice || { desktop: 0, mobile: 0 };
  summary.byDevice[device] = (Number(summary.byDevice[device]) || 0) + 1;

  if (ref) {
    summary.byRef = summary.byRef || {};
    summary.byRef[ref] = (Number(summary.byRef[ref]) || 0) + 1;
    summary.byRef = capTopMap(summary.byRef, 40);
  }

  summary.updatedAt = new Date().toISOString();
  await bucket.put(STATS_KEY, JSON.stringify(summary), {
    httpMetadata: { contentType: "application/json; charset=utf-8" }
  });
}

async function appendActivityLog(bucket, entry) {
  if (!entry || !entry.label) return;
  const list = await readJsonFromBucket(bucket, ACTIVITY_KEY, []);
  const arr = Array.isArray(list) ? list : [];
  arr.unshift({
    id: `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    time: new Date().toISOString(),
    type: String(entry.type || "update").slice(0, 24),
    label: String(entry.label || "Aggiornamento").slice(0, 140),
    detail: String(entry.detail || "").slice(0, 180),
    status: String(entry.status || "ok").slice(0, 16)
  });
  const trimmed = arr.slice(0, MAX_ACTIVITY_ITEMS);
  await bucket.put(ACTIVITY_KEY, JSON.stringify(trimmed), {
    httpMetadata: { contentType: "application/json; charset=utf-8" }
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const pathname = url.pathname;
    const isHitEndpoint = pathname === "/data/hit";
    const isPublicRead = !isHitEndpoint &&
      (pathname.startsWith("/media/") || pathname.startsWith("/data/")) &&
      (request.method === "GET" || request.method === "HEAD" || request.method === "OPTIONS");

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request, isPublicRead) });
    }

    // 0. Public cookieless anonymous pageview hit (zero cookies, zero IP stored)
    if (isHitEndpoint && request.method === "POST") {
      const origin = request.headers.get("Origin") || "";
      const ua = request.headers.get("User-Agent") || "";
      const h = corsHeaders(request, false);
      if (isAllowedOrigin(origin) && !BOT_UA_RE.test(ua)) {
        let hitData = {};
        try { hitData = JSON.parse(await request.text()); } catch (_) {}
        const p = recordAnonymousHit(env.BUCKET, hitData).catch(() => {});
        if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(p);
        else await p;
      }
      return new Response(null, { status: 204, headers: h });
    }

    // 1. Public media delivery from R2
    if (pathname.startsWith("/media/") && (request.method === "GET" || request.method === "HEAD")) {
      const key = sanitizeKey(pathname.slice(1));
      return handleMediaGet(request, env, key);
    }

    // 2. Public live content (content.json / archivio.js / viaggi.js)
    if (pathname.startsWith("/data/") && request.method === "GET") {
      return handleDataGet(request, env, pathname);
    }

    // 3. Healthcheck root
    if (pathname === "/" && request.method === "GET") {
      return jsonResp(request, { service: "giparc-api", status: "ok" }, 200, true);
    }

    // 4. Protected Admin API (/api/*)
    if (pathname.startsWith("/api/")) {
      if (!isAuthorized(request, env)) {
        return jsonResp(request, { ok: false, error: "Chiave Studio Admin non valida o mancante" }, 401);
      }

      // GET /api/ping -> verifies key + returns storage metrics
      if (pathname === "/api/ping" && request.method === "GET") {
        const storage = await computeStorageStats(env.BUCKET);
        return jsonResp(request, { ok: true, storage });
      }

      // GET /api/dashboard -> returns storage + breakdown + cfLimits + GDPR traffic stats + activity log
      if ((pathname === "/api/dashboard" || pathname === "/api/stats") && request.method === "GET") {
        const [stats, activity, contentHead, cfLimits] = await Promise.all([
          readJsonFromBucket(env.BUCKET, STATS_KEY, emptyStatsSummary()),
          readJsonFromBucket(env.BUCKET, ACTIVITY_KEY, []),
          env.BUCKET.get("data/content.json"),
          fetchCloudflareLimits(env)
        ]);
        let contentUpdatedAt = "";
        let parsedContent = null;
        if (contentHead) {
          try {
            parsedContent = JSON.parse(await contentHead.text());
            contentUpdatedAt = parsedContent.updatedAt || "";
          } catch (_) {}
          if (!contentUpdatedAt && contentHead.uploaded) {
            contentUpdatedAt = contentHead.uploaded.toISOString();
          }
        }
        const storage = await computeStorageStats(env.BUCKET, parsedContent);
        return jsonResp(request, {
          ok: true,
          storage,
          storageBreakdown: storage.breakdown || null,
          cfLimits,
          stats: Object.assign(emptyStatsSummary(), stats),
          activity: Array.isArray(activity) ? activity : [],
          contentUpdatedAt
        });
      }

      // PUT /api/upload?key=media/... -> raw binary streaming upload to R2
      if (pathname === "/api/upload" && request.method === "PUT") {
        const key = sanitizeKey(url.searchParams.get("key") || "");
        if (!key.startsWith("media/")) {
          return jsonResp(request, { ok: false, error: "Chiave file non valida (deve iniziare con media/)" }, 400);
        }
        const ct = request.headers.get("Content-Type") || guessContentType(key);
        const putObj = await env.BUCKET.put(key, request.body, {
          httpMetadata: {
            contentType: ct,
            cacheControl: "public, max-age=31536000, immutable"
          }
        });
        const publicBase = (env.PUBLIC_BASE_URL || url.origin).replace(/\/+$/, "");
        return jsonResp(request, {
          ok: true,
          key,
          url: `${publicBase}/${key}`,
          size: putObj ? putObj.size : 0
        });
      }

      // POST /api/delete -> bulk delete media keys from R2
      if (pathname === "/api/delete" && request.method === "POST") {
        let body;
        try { body = await request.json(); } catch (_) {
          return jsonResp(request, { ok: false, error: "JSON non valido" }, 400);
        }
        const deletedCount = await deleteMediaKeys(env.BUCKET, body.keys);
        if (deletedCount > 0) {
          await appendActivityLog(env.BUCKET, {
            type: "delete",
            label: (body.actionMeta && body.actionMeta.label) || "Eliminazione file media",
            detail: `${deletedCount} file rimossi da Cloudflare R2`
          });
        }
        const storage = await computeStorageStats(env.BUCKET);
        return jsonResp(request, { ok: true, deletedCount, storage });
      }

      // PUT /api/content -> atomic content save + automatic backup + media cleanup
      if (pathname === "/api/content" && request.method === "PUT") {
        let body;
        try { body = await request.json(); } catch (_) {
          return jsonResp(request, { ok: false, error: "Payload JSON non valido" }, 400);
        }
        if (!body || typeof body !== "object" || !Array.isArray(body.archivio)) {
          return jsonResp(request, { ok: false, error: "Struttura dati incompleta (archivio mancante)" }, 400);
        }

        const payloadToSave = {
          siteConfig: body.siteConfig || {},
          cvData: body.cvData || {},
          archivio: body.archivio || [],
          viaggiPins: Array.isArray(body.viaggiPins) ? body.viaggiPins : [],
          updatedAt: new Date().toISOString()
        };

        // Hard server-side anti-Base64 bloat guard
        const bloatHit = findHugeDataUri(payloadToSave);
        if (bloatHit) {
          return jsonResp(request, {
            ok: false,
            error: `Bloccato per sicurezza: rilevato file Base64 incorporato nei dati (${bloatHit}). Ricarica il file su Cloudflare R2.`
          }, 400);
        }

        // Snapshot previous content.json as backup
        const prevObj = await env.BUCKET.get("data/content.json");
        if (prevObj) {
          const prevText = await prevObj.text();
          const stamp = new Date().toISOString().replace(/[:.]/g, "-");
          await env.BUCKET.put(`backups/content-${stamp}.json`, prevText, {
            httpMetadata: { contentType: "application/json; charset=utf-8" }
          });
          await pruneOldBackups(env.BUCKET);
        }

        // Save new content.json
        await env.BUCKET.put("data/content.json", JSON.stringify(payloadToSave), {
          httpMetadata: { contentType: "application/json; charset=utf-8" }
        });

        // Delete any explicitly removed media keys
        let deletedCount = 0;
        if (Array.isArray(body.deleteKeys) && body.deleteKeys.length) {
          // Safety: never delete a key still referenced in the newly saved payload!
          const stillReferenced = extractReferencedMediaKeys(payloadToSave);
          const safeToDelete = body.deleteKeys.filter(k => !stillReferenced.has(sanitizeKey(k)));
          deletedCount = await deleteMediaKeys(env.BUCKET, safeToDelete);
        }

        const meta = body.actionMeta && typeof body.actionMeta === "object" ? body.actionMeta : null;
        await appendActivityLog(env.BUCKET, {
          type: (meta && meta.type) || "publish",
          label: (meta && meta.label) || "Salvataggio database sito",
          detail: [meta && meta.detail, deletedCount ? `${deletedCount} file vecchi rimossi` : ""].filter(Boolean).join(" · ")
        });

        const storage = await computeStorageStats(env.BUCKET);
        return jsonResp(request, {
          ok: true,
          updatedAt: payloadToSave.updatedAt,
          deletedCount,
          storage
        });
      }

      // POST /api/cleanup-orphans -> removes any R2 media/* file not referenced in content.json
      if (pathname === "/api/cleanup-orphans" && request.method === "POST") {
        const contentObj = await env.BUCKET.get("data/content.json");
        if (!contentObj) {
          return jsonResp(request, { ok: false, error: "Nessun content.json trovato" }, 404);
        }
        const parsed = JSON.parse(await contentObj.text());
        const referenced = extractReferencedMediaKeys(parsed);
        const cutoff = Date.now() - 5 * 60 * 1000; // skip files uploaded < 5 min ago

        let cursor = undefined;
        const orphans = [];
        let freedBytes = 0;
        for (let page = 0; page < 50; page++) {
          const listed = await env.BUCKET.list({ prefix: "media/", cursor, limit: 1000 });
          for (const obj of listed.objects) {
            const ageOk = !obj.uploaded || obj.uploaded.getTime() < cutoff;
            if (ageOk && !referenced.has(obj.key)) {
              orphans.push(obj.key);
              freedBytes += obj.size;
            }
          }
          if (!listed.truncated) break;
          cursor = listed.cursor;
        }

        const deletedCount = await deleteMediaKeys(env.BUCKET, orphans);
        await appendActivityLog(env.BUCKET, {
          type: "cleanup",
          label: "Pulizia file orfani Cloudflare R2",
          detail: deletedCount > 0 ? `${deletedCount} file rimossi` : "Zero file orfani trovati"
        });
        const storage = await computeStorageStats(env.BUCKET);
        return jsonResp(request, { ok: true, deletedCount, freedBytes, storage });
      }

      // GET /api/backups -> list automatic snapshots
      if (pathname === "/api/backups" && request.method === "GET") {
        const listed = await env.BUCKET.list({ prefix: "backups/", limit: 50 });
        const backups = listed.objects
          .map(o => ({ key: o.key, size: o.size, uploaded: o.uploaded }))
          .sort((a, b) => b.key.localeCompare(a.key));
        return jsonResp(request, { ok: true, backups });
      }

      return jsonResp(request, { ok: false, error: "Endpoint non trovato" }, 404);
    }

    return new Response("Not Found", { status: 404 });
  }
};
