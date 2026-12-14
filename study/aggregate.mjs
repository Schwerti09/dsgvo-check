// Rohdaten (study/raw, nur lokal) zu anonymen Kennzahlen verdichten -> study/results.json (im Repo, Grundlage der Studienseite).
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { SERVICES } from "../lib/catalog.mjs";
const S = JSON.parse(readFileSync(new URL("./samples.json", import.meta.url)));
const dir = new URL("./raw/", import.meta.url);
const rows = readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(new URL(f, dir))));
const NAME = Object.fromEntries(SERVICES.map((s) => [s.id, s.name]));
const LEVEL = Object.fromEntries(SERVICES.map((s) => [s.id, s.level]));
const CAT = Object.fromEntries(SERVICES.map((s) => [s.id, s.cat]));
const TRACK_CATS = new Set(["Analyse", "Marketing"]);

const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : null);

function metrics(list) {
  const ok = list.filter((x) => x.r?.mode === "browser" && !x.r.blocked);
  const n = ok.length;
  const has = (r, re) => r.findings.some((f) => (typeof re === "string" ? f.id === re : re.test(f.id)));
  const count = (fn) => ok.filter((x) => fn(x.r)).length;
  const M = (fn, base = ok) => { const c = base.filter((x) => fn(x.r)).length; return { n: c, of: base.length, pct: pct(c, base.length) }; };

  const preCrit = (r) => r.findings.some((f) => (f.id.startsWith("pre:") && f.severity === "critical") || f.id === "cookies-pre" || f.id === "storage-pre");
  const preAny = (r) => r.findings.some((f) => f.id.startsWith("pre:") && f.severity !== "info");
  const banner = (r) => !!(r.banner?.accept || r.banner?.reject || r.banner?.settings);
  const withBanner = ok.filter((x) => banner(x.r));
  const rejectTested = ok.filter((x) => x.r.rejectTest?.clicked);
  // Nur Datenschutzerklärungen, die als solche erkannt wurden (höchstens 2 von 6 Bausteinen fehlen) – sonst wurde vermutlich eine Übersichts- oder fremdsprachige Seite gelesen
  const dseReal = ok.filter((x) => x.r.findings.some((f) => f.id === "dse-ok") || x.r.findings.some((f) => f.id === "dse-incomplete" && f.detail.split(",").length <= 2));

  // Dienste vor Einwilligung
  const svc = {};
  for (const x of ok) for (const s of x.r.services || []) if (s.phases.includes("pre") && LEVEL[s.id] !== "info") svc[s.id] = (svc[s.id] || 0) + 1;
  const topPre = Object.entries(svc).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([id, c]) => ({ id, name: NAME[id] || id, n: c, pct: pct(c, n) }));
  const cmps = {};
  for (const x of ok) if (x.r.cmp) cmps[x.r.cmp] = (cmps[x.r.cmp] || 0) + 1;

  const grades = Object.fromEntries(["A", "B", "C", "D", "F"].map((g) => [g, count((r) => r.grade === g)]));
  const thirdPre = ok.map((x) => (Array.isArray(x.r.network?.pre) ? x.r.network.pre.filter((h) => !h.first).length : null)).filter((v) => typeof v === "number");
  const a11yV = ok.map((x) => x.r.a11y?.violations).filter((v) => typeof v === "number");
  const median = (a) => { if (!a.length) return null; const s = [...a].sort((p, q) => p - q); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };

  return {
    attempted: list.length, measured: n, failed: list.length - n,
    avgScore: n ? Math.round(ok.reduce((s, x) => s + x.r.score, 0) / n) : null,
    grades,
    preConsentCritical: M(preCrit),
    preConsentAny: M(preAny),
    googleFontsPre: M((r) => r.services?.some((s) => s.id === "google-fonts" && s.phases.includes("pre"))),
    trackingCookiesPre: M((r) => has(r, "cookies-pre")),
    bannerFound: M(banner),
    rejectFirstLayer: M((r) => !!r.banner?.reject, withBanner),
    rejectOnlyLayer2: M((r) => has(r, "banner-layer2"), withBanner),
    noReject: M((r) => has(r, "banner-noreject"), withBanner),
    rejectNudge: M((r) => has(r, "banner-nudge"), withBanner),
    prechecked: M((r) => has(r, "banner-prechecked"), withBanner),
    // nur Analyse-/Marketing-Dienste (kein Bot-Schutz, keine Widgets) und Tracking-Cookies
    trackersAfterReject: M((r) => r.findings.some((f) => f.id === "reject-cookies" || (f.id.startsWith("reject:") && TRACK_CATS.has(CAT[f.id.slice(7)]))), rejectTested),
    consentModeAdvanced: M((r) => !!r.consentMode),
    impMissing: M((r) => has(r, "imp-missing")),
    impIncomplete: M((r) => has(r, "imp-incomplete")),
    legalUnread: M((r) => has(r, /^(imp|dse)-unread$/)),
    impOk: M((r) => has(r, "imp-ok")),
    dseMissing: M((r) => has(r, "dse-missing")),
    dseIncomplete: M((r) => has(r, "dse-incomplete")),
    dseServicesMissing: M((r) => has(r, "dse-services"), dseReal),
    dseTransfer: M((r) => has(r, "dse-transfer"), dseReal),
    outdatedLaw: M((r) => has(r, /^(imp-tmg|dse-old-law|dse-ps|imp-rstv)$/)),
    privacyShield: M((r) => has(r, "dse-ps")),
    odrLink: M((r) => has(r, "imp-odr")),
    a11ySerious: M((r) => has(r, "a11y-serious")),
    a11yMedianViolations: median(a11yV),
    noCsp: M((r) => r.findings.some((f) => f.id === "headers" && /Content-Security-Policy/.test(f.title))),
    httpsRedirectIssue: M((r) => has(r, "https-redirect")),
    medianThirdHostsPre: median(thirdPre),
    topPre, cmps: Object.entries(cmps).sort((a, b) => b[1] - a[1]).map(([name, c]) => ({ name, n: c, pct: pct(c, n) })),
  };
}

const at = rows.map((x) => x.at).sort();
const out = {
  title: "DSGVO-Studie: Was deutsche Websites vor der Einwilligung laden",
  measuredFrom: at[0]?.slice(0, 10), measuredTo: at[at.length - 1]?.slice(0, 10),
  method: "Automatisierte Messung mit dem DSGVO-Schnellcheck (Chromium, frisches Profil ohne Cookies, Fenster 1366×860, deutscher Locale). Pro Domain drei Sitzungen: erster Aufruf inklusive Scrollen, Klick auf „Ablehnen“, getrennte Sitzung mit „Akzeptieren“. Geprüft wurden jeweils Startseite, Impressum und Datenschutzerklärung.",
  segments: Object.fromEntries(Object.entries(S).map(([k, v]) => [k, { label: v.label, short: v.short, ...metrics(rows.filter((x) => x.seg === k)) }])),
  all: metrics(rows),
};
writeFileSync(new URL("./results.json", import.meta.url), JSON.stringify(out, null, 1));
const a = out.all;
console.log(`gemessen ${a.measured}/${a.attempted}, Ø ${a.avgScore}, vor Einwilligung kritisch ${a.preConsentCritical.pct}%, Google Fonts ${a.googleFontsPre.pct}%, Tracker trotz Ablehnen ${a.trackersAfterReject.pct}% von ${a.trackersAfterReject.of}`);
