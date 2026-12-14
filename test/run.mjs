// Integrationstest: echte Browser-Messung gegen eine lokale Testseite mit bekannten Verstößen.
// Start: CHROME_PATH=/pfad/zu/chrome node test/run.mjs   (Drittanbieter werden lokal gestubbt, kein Internet nötig)
import http from "node:http";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { join, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";

process.env.UNSAFE_ALLOW_PRIVATE_TARGETS = "1";
process.env.UNSAFE_STUB_THIRD_PARTY = "1";
const here = dirname(fileURLToPath(import.meta.url));
const { collect } = await import("../lib/scanner.mjs");
const { analyze } = await import("../lib/analyze.mjs");

const TYPES = { ".html": "text/html; charset=utf-8", ".gif": "image/gif" };
const srv = http.createServer(async (req, res) => {
  const p = new URL(req.url, "http://x").pathname;
  const file = join(here, "fixture", p === "/" ? "index.html" : p.replace(/^\/+/, ""));
  try { const b = await readFile(file); res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" }); res.end(b); }
  catch { res.writeHead(404, { "content-type": "text/html" }); res.end("<h1>404</h1>"); }
});
await new Promise((r) => srv.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${srv.address().port}/`;

const steps = [];
const t0 = Date.now();
const ev = await collect(base, { onStep: (s) => steps.push(s) });
const r = analyze(ev);
srv.close();

console.log(`\nModus: ${r.mode}  Note: ${r.grade}  Score: ${r.score}  Teilnoten: ${JSON.stringify(r.scores)}  Dauer: ${Date.now() - t0} ms`);
console.log("Schritte:", steps.join(" → "));
console.log("CMP:", r.cmp, " Banner:", JSON.stringify(r.banner));
for (const x of r.findings) console.log(`  [${x.severity.padEnd(8)}] ${x.cat.padEnd(8)} ${x.id.padEnd(22)} ${x.title}`);

const expect = [
  "pre:google-analytics", "pre:google-fonts", "pre:youtube", "storage-pre", "banner", "banner-nudge", "banner-prechecked",
  "reject:meta-pixel", "reject-cookies", "accept-gated", "imp-incomplete", "imp-tmg", "imp-odr", "dse-incomplete", "dse-services",
  "dse-ps", "dse-old", "dse-old-law", "ai-chat", "forms-privacy", "bfsg-statement", "a11y-serious", "headers",
];
const ids = new Set(r.findings.map((x) => x.id));
const missing = expect.filter((e) => !ids.has(e));
const ga = r.findings.find((x) => x.id === "pre:google-analytics");
const problems = [...missing.map((m) => "fehlt: " + m)];
if (!/G100/.test(ga?.detail || "")) problems.push("Consent Mode nicht erkannt");
if (!ga?.evidence?.some((e) => e.includes("_ga"))) problems.push("_ga-Cookie nicht dem GA-Fund zugeordnet");
if (!/Marketing/.test(r.findings.find((x) => x.id === "banner-prechecked")?.detail || "")) problems.push("Vorausgewählte Kategorie nicht benannt");
if (/Notwendig/.test(r.findings.find((x) => x.id === "banner-prechecked")?.detail || "")) problems.push("Notwendig fälschlich als vorausgewählt gezählt");
const dseSvc = r.findings.find((x) => x.id === "dse-services")?.detail || "";
for (const n of ["Google Fonts", "Hotjar", "Meta Pixel", "Tidio"]) if (!dseSvc.includes(n)) problems.push("DSE-Abgleich ohne " + n);
if (dseSvc.includes("Google Analytics") || dseSvc.includes("YouTube")) problems.push("DSE-Abgleich meldet erwähnte Dienste");
if (!r.shot && !ev.shot) problems.push("kein Screenshot");

await mkdir(join(here, "out"), { recursive: true });
await writeFile(join(here, "out", "result.json"), JSON.stringify(r, null, 2));
if (ev.shot) await writeFile(join(here, "out", "shot.jpg"), Buffer.from(ev.shot, "base64"));

// Demo-Ergebnis für die Website (?demo) aus derselben Messung, mit realistischer Domain
if (process.argv.includes("--demo")) {
  const fake = JSON.parse(JSON.stringify(ev).replaceAll(base.replace(/\/$/, ""), "https://www.tischlerei-muster.de").replaceAll("127.0.0.1", "www.tischlerei-muster.de"));
  fake.headers = { ...fake.headers, "strict-transport-security": "max-age=31536000" };
  fake.https = { redirect: true, status: 301 };
  const demo = analyze(fake);
  Object.assign(demo, { id: "demo", scannedAt: new Date().toISOString(), input: "https://www.tischlerei-muster.de/", shot: "/demo-shot.jpg", history: [{ at: new Date(Date.now() - 864e5 * 14).toISOString(), score: 6, grade: "F" }, { at: new Date().toISOString(), score: demo.score, grade: demo.grade }] });
  demo.prev = { at: new Date(Date.now() - 864e5 * 14).toISOString(), score: 6, grade: "F" };
  demo.fixed = [{ id: "pre:google-maps", title: "Google Maps lädt vor der Einwilligung", severity: "critical" }];
  for (const x of demo.findings) if (["banner-prechecked", "reject:meta-pixel"].includes(x.id)) x.isNew = true;
  await writeFile(join(here, "..", "src", "demo.json"), JSON.stringify(demo));
  if (ev.shot) await writeFile(join(here, "..", "src", "demo-shot.jpg"), Buffer.from(ev.shot, "base64"));
  console.log("Demo-Daten geschrieben: src/demo.json");
}

if (problems.length) { console.error("\n✗ Test fehlgeschlagen:\n  " + problems.join("\n  ")); process.exit(1); }
console.log(`\n✓ Alle ${expect.length} erwarteten Befunde gefunden, Zuordnungen stimmen.`);
