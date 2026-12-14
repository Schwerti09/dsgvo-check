// Netlify-Adapter testen: start → Hintergrund-Lauf → Status → Screenshot, mit Dateispeicher statt Blobs.
import http from "node:http";
import { readFile, rm } from "node:fs/promises";
import { join, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
Object.assign(process.env, { STORE: "file", DATA_DIR: join(here, "out", "nf-data"), UNSAFE_ALLOW_PRIVATE_TARGETS: "1", UNSAFE_STUB_THIRD_PARTY: "1" });
await rm(process.env.DATA_DIR, { recursive: true, force: true });

const fx = http.createServer(async (req, res) => {
  const p = new URL(req.url, "http://x").pathname;
  try { const b = await readFile(join(here, "fixture", p === "/" ? "index.html" : p.slice(1))); res.writeHead(200, { "content-type": extname(p) === ".gif" ? "image/gif" : "text/html" }); res.end(b); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => fx.listen(0, "127.0.0.1", r));
const target = `http://127.0.0.1:${fx.address().port}/`;

const start = (await import("../netlify/functions/scan-start.mjs")).default;
const run = (await import("../netlify/functions/scan-run.mjs")).default;
const status = (await import("../netlify/functions/scan-status.mjs")).default;
const runConfig = (await import("../netlify/functions/scan-run.mjs")).config;

// Background-Aufruf simulieren: fetch auf /api/_run → 202 sofort, Lauf im Hintergrund
const realFetch = globalThis.fetch;
let bg = null;
globalThis.fetch = async (url, init) => {
  if (String(url).endsWith("/api/_run")) { bg = run(new Request(String(url), init)); return new Response(null, { status: 202 }); }
  return realFetch(url, init);
};

const problems = [];
if (!runConfig.background) problems.push("scan-run ist nicht als Background Function konfiguriert");
const r1 = await start(new Request("https://site.example/api/scan", { method: "POST", body: JSON.stringify({ url: target }) }), { ip: "203.0.113.9" });
const j1 = await r1.json();
if (r1.status !== 202 || !j1.id) problems.push("Start: " + r1.status + " " + JSON.stringify(j1));
const s0 = await (await status(new Request("https://site.example/api/scan/" + j1.id), { params: { id: j1.id } })).json();
if (!["queued", "running", "done"].includes(s0.status)) problems.push("Status direkt nach Start: " + s0.status);
await bg;
const s1 = await (await status(new Request("https://site.example/api/scan/" + j1.id), { params: { id: j1.id } })).json();
if (s1.status !== "done" || !s1.result?.findings?.length) problems.push("Ergebnis fehlt: " + JSON.stringify(s1).slice(0, 200));
const img = await status(new Request("https://site.example/api/shot/" + j1.id), { params: { id: j1.id } });
if (img.status !== 200 || img.headers.get("content-type") !== "image/jpeg") problems.push("Screenshot: " + img.status);
// Cache: gleiche Domain innerhalb von 15 Minuten → gleiche ID, kein neuer Lauf
bg = null;
const j2 = await (await start(new Request("https://site.example/api/scan", { method: "POST", body: JSON.stringify({ url: target }) }), { ip: "203.0.113.9" })).json();
if (j2.id !== j1.id || !j2.cached || bg) problems.push("Cache greift nicht");
// Erneuter Aufruf des Laufs mit fertiger ID darf nichts tun
await run(new Request("https://site.example/api/_run", { method: "POST", body: JSON.stringify({ id: j1.id }) }));
// Rate-Limit
process.env.RATE_PER_HOUR = "2";
const r3 = await start(new Request("https://site.example/api/scan", { method: "POST", body: JSON.stringify({ url: target, fresh: true }) }), { ip: "203.0.113.9" });
const r4 = await start(new Request("https://site.example/api/scan", { method: "POST", body: JSON.stringify({ url: target, fresh: true }) }), { ip: "203.0.113.9" });
await bg;
if (r3.status !== 202 || r4.status !== 429) problems.push(`Rate-Limit: ${r3.status}/${r4.status}`);
// Eingabefehler
const r5 = await start(new Request("https://site.example/api/scan", { method: "POST", body: JSON.stringify({ url: "" }) }), { ip: "198.51.100.1" });
if (r5.status !== 400) problems.push("Leere Eingabe: " + r5.status);
const bad = await status(new Request("https://site.example/api/scan/../../etc"), { params: { id: "../../etc" } });
if (bad.status !== 400) problems.push("ID-Prüfung: " + bad.status);

fx.close();
globalThis.fetch = realFetch;
if (problems.length) { console.error("✗ Netlify-Adapter:\n  " + problems.join("\n  ")); process.exit(1); }
console.log("✓ Netlify-Adapter: Start, Hintergrund-Lauf, Status, Screenshot, Cache, Idempotenz, Rate-Limit, Eingabeprüfung");
