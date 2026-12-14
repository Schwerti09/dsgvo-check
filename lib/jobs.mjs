// Scan-Jobs: anlegen (mit Rate-Limit und Cache), ausführen, Verlauf, Vergleich, Monitoring-Alarm, Aufräumen.
import { createHash, randomBytes } from "node:crypto";
import { collect } from "./scanner.mjs";
import { analyze } from "./analyze.mjs";
import { normalizeInput, bareHost, ScanError } from "./net.mjs";

const num = (v, d) => (Number.isFinite(+v) && +v > 0 ? +v : d);
const RATE_PER_HOUR = () => num(process.env.RATE_PER_HOUR, 10);
const MAX_PER_DAY = () => num(process.env.MAX_SCANS_PER_DAY, 400);
const CACHE_MIN = () => num(process.env.CACHE_MINUTES, 15);
const RETENTION_DAYS = () => num(process.env.RETENTION_DAYS, 30);
const STALE_MS = 6 * 60_000;
export const LIVE_DAYS = 2;

export const newId = () => Date.now().toString(36) + randomBytes(8).toString("hex");
export const validId = (id) => typeof id === "string" && /^[a-z0-9]{18,32}$/.test(id);
const idTime = (id) => parseInt(String(id).slice(0, 8), 36) || 0;
const hour = () => new Date().toISOString().slice(0, 13);
const day = () => new Date().toISOString().slice(0, 10);
const hash = (s) => createHash("sha256").update(s + (process.env.RL_SALT || "dsgvo-schnellcheck")).digest("hex").slice(0, 24);

async function rateLimit(store, ip) {
  const k = `rl/${hour()}/${hash(ip || "unknown")}`;
  const n = ((await store.getJSON(k))?.n || 0) + 1;
  if (n > RATE_PER_HOUR()) throw new ScanError("Zu viele Prüfungen von deinem Anschluss. Bitte in einer Stunde wieder versuchen.", { final: true, code: "rate" });
  await store.setJSON(k, { n });
  const dk = `day/${day()}`;
  const d = ((await store.getJSON(dk))?.n || 0) + 1;
  if (d > MAX_PER_DAY()) throw new ScanError("Das Tageskontingent ist erschöpft. Bitte morgen wieder versuchen.", { final: true, code: "rate" });
  await store.setJSON(dk, { n: d });
}

export async function startJob({ input, ip, fresh = false, watch = false, delayMs = 0 }, { store, trigger }) {
  const url = normalizeInput(input);
  const host = bareHost(url.hostname);
  if (!watch && !fresh) {
    const idx = await store.getJSON("host/" + host);
    if (idx?.lastId && Date.now() - (idx.lastAt || 0) < CACHE_MIN() * 60_000) {
      const last = await store.getJSON("job/" + idx.lastId);
      if (last && last.status !== "error" && Date.now() - (last.updatedAt || 0) < STALE_MS * 2) return { id: idx.lastId, cached: true };
    }
  }
  if (!watch) await rateLimit(store, ip);
  const id = newId();
  const now = Date.now();
  await store.setJSON("job/" + id, { id, input: url.href, host, status: "queued", step: "queued", createdAt: now, updatedAt: now, watch: !!watch, delayMs: Math.min(delayMs, 12 * 60_000) });
  try { await trigger(id); }
  catch (e) {
    await store.setJSON("job/" + id, { id, input: url.href, host, status: "error", step: "error", error: "Der Scan konnte nicht gestartet werden.", createdAt: now, updatedAt: Date.now() });
    throw new ScanError("Der Scan konnte nicht gestartet werden (" + String(e.message).slice(0, 80) + ").", { code: "trigger" });
  }
  return { id, cached: false };
}

function diff(cur, prev) {
  const sig = (x) => x.severity !== "ok";
  const prevIds = new Set(prev.findings.filter(sig).map((x) => x.id));
  const curIds = new Set(cur.findings.filter(sig).map((x) => x.id));
  for (const x of cur.findings) if (sig(x) && !prevIds.has(x.id)) x.isNew = true;
  cur.fixed = prev.findings.filter((x) => ["critical", "warn"].includes(x.severity) && !curIds.has(x.id)).map((x) => ({ id: x.id, title: x.title, severity: x.severity }));
  cur.prev = { id: prev.id, at: prev.scannedAt, score: prev.score, grade: prev.grade };
}

async function alert(cur) {
  const hook = process.env.ALERT_WEBHOOK;
  if (!hook) return;
  const news = cur.findings.filter((x) => x.isNew && ["critical", "warn"].includes(x.severity));
  const drop = cur.prev && cur.score < cur.prev.score;
  if (!news.length && !drop && process.env.ALERT_ALWAYS !== "1") return;
  const site = (process.env.SITE_URL || process.env.URL || "").replace(/\/$/, "");
  const text = [
    `DSGVO-Schnellcheck: ${cur.host} – Note ${cur.grade} (${cur.score}/100)` + (cur.prev ? `, vorher ${cur.prev.grade} (${cur.prev.score})` : ""),
    ...news.slice(0, 8).map((x) => `• NEU: ${x.title}`),
    ...(cur.fixed || []).slice(0, 5).map((x) => `• behoben: ${x.title}`),
    site ? `${site}/?id=${cur.id}` : "",
  ].filter(Boolean).join("\n");
  await fetch(hook, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, content: text }), signal: AbortSignal.timeout(8000) }).catch((e) => console.error("[alert]", e.message));
}

export async function runJob(id, { store }) {
  if (!validId(id)) return;
  const job = await store.getJSON("job/" + id);
  if (!job || job.status !== "queued") return; // idempotent: nur wartende Jobs starten
  if (job.delayMs) await new Promise((r) => setTimeout(r, job.delayMs));
  Object.assign(job, { status: "running", step: "open", startedAt: Date.now(), updatedAt: Date.now(), live: [] });
  // Alle Schreibvorgänge nacheinander: ein langsamer älterer Stand darf keinen neueren überschreiben
  let chain = Promise.resolve();
  const save = () => (chain = chain.then(() => store.setJSON("job/" + id, job)).catch(() => {}));
  await save();
  let last = "open";
  const onStep = async (step) => {
    if (step === last) return;
    last = step;
    job.step = step; job.updatedAt = Date.now();
    await save();
  };
  // Live-Ansicht: Bild zuerst speichern, dann den Eintrag, der darauf verweist
  const t0 = Date.now();
  const onLive = ({ img, ...f }) => {
    if (job.live.length >= 40) return;
    const n = job.live.length;
    const entry = { n, t: Date.now() - t0, img: !!img, ...f };
    if (img) chain = chain.then(() => store.setBin(`live/${id}/${n}`, img)).catch(() => { entry.img = false; });
    job.live.push(entry);
    job.updatedAt = Date.now();
    save();
  };
  try {
    const ev = await collect(job.input, { onStep, onLive });
    await onStep("analyze");
    const r = analyze(ev);
    r.id = id;
    r.scannedAt = new Date().toISOString();
    r.input = job.input;
    if (ev.shot) { await store.setBin("shot/" + id, Buffer.from(ev.shot, "base64")); r.shot = `/api/shot/${id}`; }
    const idx = (await store.getJSON("host/" + r.host)) || { host: r.host, runs: [] };
    const prevRun = idx.runs.find((x) => x.mode === r.mode && x.id !== id);
    if (prevRun) { const pj = await store.getJSON("job/" + prevRun.id); if (pj?.result) diff(r, pj.result); }
    idx.runs.unshift({ id, at: r.scannedAt, score: r.score, grade: r.grade, mode: r.mode, critical: r.counts.critical });
    idx.runs = idx.runs.slice(0, 25);
    idx.lastId = id; idx.lastAt = Date.now();
    r.history = idx.runs.filter((x) => x.mode === r.mode).slice(0, 10).map(({ at, score, grade }) => ({ at, score, grade }));
    await store.setJSON("host/" + r.host, idx);
    Object.assign(job, { status: "done", step: "done", result: r, finishedAt: Date.now(), updatedAt: Date.now() });
    await save();
    if (job.watch) await alert(r);
  } catch (e) {
    console.error("[scan]", job.input, e?.stack || e);
    Object.assign(job, { status: "error", step: "error", error: e?.final ? e.message : "Abruf fehlgeschlagen: " + String(e?.message || e).split("\n")[0].slice(0, 160), updatedAt: Date.now() });
    await save();
  }
}

export async function getJob(id, { store }) {
  if (!validId(id)) return null;
  const job = await store.getJSON("job/" + id);
  if (!job) return null;
  if ((job.status === "running" || job.status === "queued") && Date.now() - (job.updatedAt || job.createdAt) > STALE_MS + (job.delayMs || 0))
    return { id, status: "error", step: "error", error: "Der Scan hat zu lange gedauert. Bitte noch einmal versuchen." };
  const { id: _id, status, step, error, result, createdAt, host, live } = job;
  return { id, status, step, error, result, createdAt, host, live: Date.now() - (createdAt || 0) < LIVE_DAYS * 86_400_000 ? live || [] : [] };
}

export async function cleanup(store, { budgetMs = 20_000 } = {}) {
  const t0 = Date.now();
  const maxAge = RETENTION_DAYS() * 86_400_000;
  let deleted = 0;
  // Live-Bilder nur 2 Tage (zum erneuten Abspielen), Berichte und Startseiten-Screenshot so lange wie eingestellt
  for (const [prefix, age] of [["live/", Math.min(maxAge, LIVE_DAYS * 86_400_000)], ["job/", maxAge], ["shot/", maxAge], ["lead/", 365 * 86_400_000], ["msg/", 180 * 86_400_000]]) {
    for (const key of await store.list(prefix)) {
      if (Date.now() - t0 > budgetMs) return deleted;
      const id = key.slice(prefix.length);
      if (Date.now() - idTime(id) > age) { await store.del(key); deleted++; }
    }
  }
  const h = hour();
  for (const pre of ["rl/", "lrl/"]) for (const key of await store.list(pre)) {
    if (Date.now() - t0 > budgetMs) break;
    if (!key.startsWith(pre + h)) { await store.del(key); deleted++; }
  }
  return deleted;
}

export async function startWatch({ store, trigger }) {
  const domains = (process.env.WATCH_DOMAINS || "").split(/[\s,;]+/).filter(Boolean).slice(0, 20);
  const gap = num(process.env.WATCH_GAP_SECONDS, 35) * 1000;
  const out = [];
  for (const [i, d] of domains.entries()) {
    try { out.push(await startJob({ input: d, watch: true, fresh: true, delayMs: i * gap }, { store, trigger })); }
    catch (e) { console.error("[watch]", d, e.message); }
  }
  return out;
}
