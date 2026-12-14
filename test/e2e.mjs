// End-to-End: server.mjs starten, Check über die Oberfläche auslösen, Bericht prüfen, Screenshots erstellen.
import http from "node:http";
import { spawn } from "node:child_process";
import { readFile, mkdir } from "node:fs/promises";
import { join, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "out");
await mkdir(out, { recursive: true });

const fx = http.createServer(async (req, res) => {
  const p = new URL(req.url, "http://x").pathname;
  try { const b = await readFile(join(here, "fixture", p === "/" ? "index.html" : p.slice(1))); res.writeHead(200, { "content-type": extname(p) === ".gif" ? "image/gif" : "text/html; charset=utf-8" }); res.end(b); }
  catch { res.writeHead(404); res.end("404"); }
});
await new Promise((r) => fx.listen(0, "127.0.0.1", r));
const target = `http://127.0.0.1:${fx.address().port}/`;

const PORT = 8765;
const srv = spawn(process.execPath, ["server.mjs"], { cwd: join(here, ".."), env: { ...process.env, PORT: String(PORT), DATA_DIR: join(out, "data"), UNSAFE_ALLOW_PRIVATE_TARGETS: "1", UNSAFE_STUB_THIRD_PARTY: "1", RATE_PER_HOUR: "50" }, stdio: ["ignore", "pipe", "pipe"] });
let log = "";
srv.stdout.on("data", (d) => (log += d)); srv.stderr.on("data", (d) => (log += d));
await new Promise((r) => setTimeout(r, 1200));
const base = `http://127.0.0.1:${PORT}`;

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--no-sandbox"] });
const problems = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, permissions: ["clipboard-read", "clipboard-write"] });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  const external = [];
  page.on("request", (r) => { const h = new URL(r.url()).hostname; if (h !== "127.0.0.1") external.push(r.url()); });

  await page.goto(base + "/");
  await page.screenshot({ path: join(out, "01-start.png"), fullPage: false });
  await page.fill("#u", target);
  await page.click("#go");
  await page.waitForSelector(".progress", { timeout: 10000 });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: join(out, "02-progress.png") });
  await page.waitForSelector(".report", { timeout: 120000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: join(out, "03-report-top.png") });
  await page.screenshot({ path: join(out, "04-report-full.png"), fullPage: true });

  const n = await page.locator("#bad .finding").count();
  if (n < 15) problems.push("zu wenige Befunde im UI: " + n);
  if (!(await page.locator(".stamp").textContent()).includes("F")) problems.push("Note fehlt");
  if (!(await page.locator(".log").isVisible())) problems.push("Messprotokoll fehlt");
  if (!/\?id=[a-z0-9]+/.test(page.url())) problems.push("Teilen-Link fehlt in URL");

  // Filter
  await page.click('[data-filter="legal"]');
  const visible = await page.locator("#bad .finding:visible").count();
  const legal = await page.locator('#bad .finding[data-cat="legal"]').count();
  if (visible !== legal) problems.push(`Filter: ${visible} sichtbar, ${legal} erwartet`);
  await page.click('[data-filter=""]');
  // Code-Tabs
  const det = page.locator('.finding[data-id="reject:meta-pixel"] details:has(summary:text("Code zum Beheben"))');
  await det.locator("summary").click();
  await det.locator('[data-tab="1"]').click();
  if (!(await det.locator(".variant").nth(1).isVisible())) problems.push("Code-Tab wechselt nicht");
  await det.scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(out, "05-code-tabs.png") });
  // Erledigt-Haken bleibt nach Neuladen
  await page.locator('.finding[data-id="pre:google-fonts"] [data-done]').check();
  await page.reload();
  await page.waitForSelector(".report", { timeout: 30000 });
  if (!(await page.locator('.finding[data-id="pre:google-fonts"]').getAttribute("class")).includes("done-mark")) problems.push("Erledigt-Haken geht verloren");
  // Screenshot-Bild lädt
  await page.locator(".shot img").scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  const imgOk = await page.locator(".shot img").evaluate((i) => i.complete && i.naturalWidth > 100).catch(() => false);
  if (!imgOk) problems.push("Screenshot im Bericht lädt nicht");

  // Zweiter Scan (fresh) → Vergleich mit Vorher
  await page.click('[data-act="again"]');
  await page.waitForSelector(".report", { timeout: 120000 });
  await page.waitForTimeout(500);
  const head = await page.locator(".head").textContent();
  if (!/Letzte Prüfung/.test(head)) problems.push("Vergleich mit letzter Prüfung fehlt");

  // Demo, mobil
  const m = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const mp = await m.newPage();
  mp.on("pageerror", (e) => errors.push("mobil: " + e.message));
  await mp.goto(base + "/?demo");
  await mp.waitForSelector(".report");
  await mp.waitForTimeout(700);
  await mp.screenshot({ path: join(out, "06-demo-mobile.png") });
  // Dark Mode
  const d = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: "dark" });
  const dp = await d.newPage();
  await dp.goto(base + "/?demo");
  await dp.waitForSelector(".report");
  await dp.waitForTimeout(700);
  await dp.screenshot({ path: join(out, "07-demo-dark.png") });
  // SEO-Seiten
  await page.goto(base + "/dienste/google-fonts");
  await page.screenshot({ path: join(out, "08-service.png"), fullPage: true });
  await page.goto(base + "/ratgeber/cookie-banner-pruefen");
  await page.screenshot({ path: join(out, "09-guide.png") });
  await page.goto(base + "/dienste/");
  await page.screenshot({ path: join(out, "10-hub.png") });
  const expectedFrom = errors.length; // ab hier sind 404/400 gewollt
  const s404 = await page.goto(base + "/gibt-es-nicht");
  if (s404.status() !== 404) problems.push("404 liefert Status " + s404.status());
  // Fehlerfall
  await page.goto(base + "/");
  await page.fill("#u", "kein gültiger host");
  await page.click("#go");
  await page.waitForSelector(".notice.err", { timeout: 10000 });
  await page.screenshot({ path: join(out, "11-error.png") });

  const unexpected = errors.slice(0, expectedFrom).concat(errors.slice(expectedFrom).filter((e) => !/status of (404|400)/.test(e)));
  if (unexpected.length) problems.push("Konsolenfehler: " + unexpected.slice(0, 5).join(" | "));
  if (external.length) problems.push("Externe Anfragen der eigenen Seite: " + external.slice(0, 3).join(", "));
} finally {
  await browser.close();
  srv.kill();
  fx.close();
}
if (problems.length) { console.error("✗ E2E:\n  " + problems.join("\n  ") + "\n--- Server-Log ---\n" + log.slice(-2000)); process.exit(1); }
console.log("✓ E2E bestanden. Screenshots in test/out/");
