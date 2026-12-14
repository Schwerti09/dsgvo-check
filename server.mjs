// Eigenständiger Server: dieselbe Logik wie auf Netlify, aber mit lokalem Chrome und Dateispeicher.
// Ideal auf einem Server in Deutschland (z. B. Hetzner) – dann misst der Check aus einer deutschen IP.
//   node build.mjs && node server.mjs
import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, extname, normalize } from "node:path";
import { getStoreAuto } from "./lib/store.mjs";
import { startJob, runJob, getJob, validId, cleanup, startWatch } from "./lib/jobs.mjs";
import { addLead, addMessage, leadsEnabled, adminOk, adminData, leadsCsv, messagesCsv, webhookNotify } from "./lib/leads.mjs";
import { readFileSync } from "node:fs";

process.env.STORE ||= "file";
const PORT = +process.env.PORT || 8080;
const MAX_PARALLEL = Math.max(1, +process.env.MAX_PARALLEL || 2);
const PUB = join(process.cwd(), "public");
const store = await getStoreAuto();

// ---------- Warteschlange ----------
const queue = [];
let active = 0;
function enqueue(id) {
  queue.push(id);
  pump();
}
function pump() {
  while (active < MAX_PARALLEL && queue.length) {
    const id = queue.shift();
    active++;
    runJob(id, { store }).catch((e) => console.error("[run]", e)).finally(() => { active--; pump(); });
  }
}

// ---------- Statische Dateien ----------
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".jpg": "image/jpeg", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8" };
const SEC = {
  "strict-transport-security": "max-age=31536000; includeSubDomains",
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-content-type-options": "nosniff",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
  "content-security-policy": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
};
async function serveStatic(res, pathname) {
  const clean = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, "");
  const cands = clean.endsWith("/") ? [clean + "index.html"] : [clean, clean + ".html", clean + "/index.html"];
  for (const c of cands) {
    const file = join(PUB, c);
    if (!file.startsWith(PUB)) break;
    try {
      const s = await stat(file);
      if (!s.isFile()) continue;
      const cache = /\/fonts\//.test(c) ? "public, max-age=31536000, immutable" : /\.(css|js)$/.test(c) ? "public, max-age=3600" : "public, max-age=300";
      res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream", "cache-control": cache, ...SEC });
      return res.end(await readFile(file));
    } catch {}
  }
  res.writeHead(404, { "content-type": "text/html; charset=utf-8", ...SEC });
  res.end(await readFile(join(PUB, "404.html")).catch(() => "Nicht gefunden"));
}

const json = (res, code, obj) => { res.writeHead(code, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...SEC }); res.end(JSON.stringify(obj)); };
async function body(req) {
  let s = "";
  for await (const c of req) { s += c; if (s.length > 10_000) break; }
  try { return JSON.parse(s); } catch { return {}; }
}
const clientIp = (req) => (process.env.TRUST_PROXY === "1" && String(req.headers["x-forwarded-for"] || "").split(",")[0].trim()) || req.socket.remoteAddress || "unknown";

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    const p = url.pathname;
    if (p === "/api/scan" && (req.method === "POST" || req.method === "GET")) {
      const b = req.method === "POST" ? await body(req) : { url: url.searchParams.get("url"), fresh: url.searchParams.get("fresh") === "1" };
      try { return json(res, 202, await startJob({ input: b.url, ip: clientIp(req), fresh: !!b.fresh }, { store, trigger: enqueue })); }
      catch (e) { return json(res, e.code === "rate" ? 429 : 400, { error: e.message, code: e.code || "error" }); }
    }
    let m;
    if ((m = p.match(/^\/api\/scan\/([a-z0-9]+)$/)) && req.method === "GET") {
      const job = validId(m[1]) ? await getJob(m[1], { store }) : null;
      if (job && job.status === "queued") job.queuePosition = queue.indexOf(m[1]) + 1;
      return job ? json(res, 200, job) : json(res, 404, { error: "Nicht gefunden." });
    }
    if ((m = p.match(/^\/api\/shot\/([a-z0-9]+)$/)) && req.method === "GET") {
      const img = validId(m[1]) ? await store.getBin("shot/" + m[1]) : null;
      if (!img) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { "content-type": "image/jpeg", "cache-control": "public, max-age=604800, immutable", ...SEC });
      return res.end(img);
    }
    if ((p === "/api/lead" || p === "/api/contact") && req.method === "POST") {
      const cfg = JSON.parse(readFileSync(process.env.DSC_CONFIG || "src/config.json", "utf8"));
      const opts = { store, ip: clientIp(req), enabled: leadsEnabled(cfg), notify: webhookNotify() };
      try { const b = await body(req); return json(res, 200, p === "/api/contact" ? await addMessage(b, opts) : await addLead(b, opts)); }
      catch (e) { return json(res, e.status || 500, { error: e.status ? e.message : "Speichern fehlgeschlagen." }); }
    }
    if ((p === "/api/leads" || p === "/api/admin") && req.method === "GET") {
      if (!adminOk(req.headers["x-admin-key"] || url.searchParams.get("key"))) return json(res, 403, { error: "Schlüssel falsch." });
      if (p === "/api/admin") return json(res, 200, await adminData(store));
      res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "cache-control": "no-store", ...SEC });
      return res.end(url.searchParams.get("type") === "messages" ? await messagesCsv(store) : await leadsCsv(store));
    }
    if ((m = p.match(/^\/api\/live\/([a-z0-9]+)\/(\d{1,2})$/)) && req.method === "GET") {
      const img = validId(m[1]) ? await store.getBin(`live/${m[1]}/${+m[2]}`) : null;
      if (!img) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { "content-type": "image/jpeg", "cache-control": "private, max-age=172800, immutable", ...SEC });
      return res.end(img);
    }
    if (p.startsWith("/api/")) return json(res, 404, { error: "Unbekannter Endpunkt." });
    if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405); return res.end(); }
    return serveStatic(res, p);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) json(res, 500, { error: "Interner Fehler." });
  }
}).listen(PORT, () => console.log(`DSGVO-Schnellcheck läuft auf http://localhost:${PORT} (parallel: ${MAX_PARALLEL}, Speicher: ${store.kind})`));

// ---------- Wartung und Monitoring ----------
setInterval(() => cleanup(store).then((n) => n && console.log(`[cleanup] ${n} gelöscht`)).catch(() => {}), 6 * 3600_000).unref();
const watchHours = +process.env.WATCH_INTERVAL_HOURS || 168;
if (process.env.WATCH_DOMAINS) setInterval(() => startWatch({ store, trigger: enqueue }).catch((e) => console.error("[watch]", e)), watchHours * 3600_000).unref();
