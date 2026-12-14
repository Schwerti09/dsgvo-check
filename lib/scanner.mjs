// Beweise sammeln: echter Browser in zwei getrennten Sitzungen
//   Sitzung A: erster Aufruf (vor Einwilligung, inkl. Scrollen) → "Ablehnen" klicken → Barrierefreiheit → Rechtstexte lesen
//   Sitzung B: erster Aufruf → "Akzeptieren" klicken → Inventar aller Dienste nach Zustimmung
// Fallback ohne Browser: Quelltext-Analyse.
import { okHost, okUrl, safeFetch, ScanError, UA_BOT, normalizeInput, bareHost } from "./net.mjs";

const STUB = process.env.UNSAFE_STUB_THIRD_PARTY === "1"; // nur für Tests: Drittanbieter werden mit leeren Antworten bedient
const CHALLENGE = /^(just a moment|attention required|access denied|ddos-guard|checking your browser|one moment, please|bitte warten|security check|captcha)/i;
const MAX_REQS = 4000;

export const RX = {
  accept: /^(?!.*(ablehn|nur |notwendig|essenzi|essentiel|erforderlich|einstellung|auswahl|speichern|verweiger|reject|decline|only|necessary|settings|save)).*(akzeptier|zustimm|annehmen|einverstanden|erlauben|zulassen|accept|allow all|agree|i agree|ok, verstanden|alles klar)/i,
  reject: /(ablehnen|verweigern|nicht einverstanden|ohne (zustimmung|einwilligung)|weiter ohne|nur (technisch )?(notwendige|essenzielle|essentielle|erforderliche|funktionale)|nur notwendig|reject|decline|deny|refuse|only necessary|necessary only|continue without)/i,
  settings: /^(?!.*(akzeptier|ablehn|zustimm|accept|reject)).*(einstellung|anpassen|optionen|individuell|details|präferenz|verwalten|auswählen|setting|customi[sz]e|preference|manage|more options|options)/i,
  save: /(auswahl (speichern|bestätigen|übernehmen|erlauben|zustimmen)|einstellungen (speichern|übernehmen)|^speichern$|^bestätigen$|save|confirm (my )?choices)/i,
};

const short = (e) => String(e?.message || e).split("\n")[0].slice(0, 140);
const withTimeout = (p, ms, label = "Zeitüberschreitung") => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(label)), ms))]);

// ---------- Browser ----------
async function openBrowser() {
  const { chromium } = await import("playwright-core");
  const ws = process.env.BROWSER_WS;
  if (ws) return /\/playwright(\?|$)|\/(chromium|chrome)\/playwright/.test(ws) ? chromium.connect(ws, { timeout: 20000 }) : chromium.connectOverCDP(ws, { timeout: 20000 });
  const args = ["--disable-dev-shm-usage", "--disable-features=Translate,MediaRouter", "--no-first-run"];
  if (process.getuid?.() === 0 || process.env.CHROME_NO_SANDBOX === "1") args.push("--no-sandbox");
  return chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args, timeout: 20000 });
}

const isLoopback = (h) => /^(localhost|127\.|\[?::1\]?$)/.test(h);
function stubFor(req) {
  const t = req.resourceType();
  if (t === "image") return { status: 200, contentType: "image/gif", body: Buffer.from("R0lGODlhAQABAAAAACw=", "base64") };
  if (t === "script") return { status: 200, contentType: "application/javascript", body: "/* stub */" };
  if (t === "stylesheet") return { status: 200, contentType: "text/css", body: "/* stub */" };
  if (t === "document") return { status: 200, contentType: "text/html", body: "<!doctype html><title>stub</title>" };
  return { status: 204, body: "" };
}

async function record(ctx, ph, list) {
  const seen = new Map();
  await ctx.route("**/*", async (route) => {
    const req = route.request();
    let u;
    try { u = new URL(req.url()); } catch { return route.continue().catch(() => {}); }
    if (!/^https?:$/.test(u.protocol)) return route.continue().catch(() => {});
    if (!seen.has(u.hostname)) seen.set(u.hostname, okHost(u.hostname));
    const ok = await seen.get(u.hostname);
    if (list.length < MAX_REQS) list.push({ u: u.href.slice(0, 700), t: req.resourceType(), p: ph.p, ...(ok ? {} : { b: 1 }) });
    if (!ok) return route.abort("blockedbyclient").catch(() => {});
    if (STUB && !isLoopback(u.hostname)) return route.fulfill(stubFor(req)).catch(() => {});
    return route.continue().catch(() => {});
  });
}

async function settle(page, ms) {
  await page.waitForLoadState("load", { timeout: 8000 }).catch(() => {});
  await page.waitForLoadState("networkidle", { timeout: ms }).catch(() => {});
  await page.waitForTimeout(Math.min(1200, ms));
}

async function scrollThrough(page, onScroll) {
  try {
    for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, 900); await page.waitForTimeout(350); if (onScroll) await onScroll(i); }
    await page.waitForTimeout(900);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(400);
  } catch {}
}

async function snap(page, ctx) {
  const cookies = (await ctx.cookies().catch(() => [])).map((c) => ({ n: c.name, d: c.domain.replace(/^\./, ""), e: c.expires > 0 ? Math.round(c.expires) : -1 }));
  const storage = await withTimeout(page.evaluate(() => {
    const k = (s) => { try { return Object.keys(s).slice(0, 200); } catch { return []; } };
    return { local: k(window.localStorage), session: k(window.sessionStorage) };
  }), 3000).catch(() => ({ local: [], session: [] }));
  return { cookies, storage };
}

// Läuft im Browser: sichtbare Bedienelemente inkl. Shadow DOM sammeln, Banner-Kontext und vorausgewählte Schalter bestimmen
const FIND_BUTTONS = () => {
  const SEL = 'button,a,[role="button"],input[type="button"],input[type="submit"]';
  const HINT = /cookie|consent|cmp|privacy|gdpr|dsgvo|datenschutz|banner|usercentrics|cookiebot|borlabs|onetrust|optanon|klaro|ccm19|cmplz|didomi|sp_message|truste|cky-|cli-|moove|cc-window|cc_banner|cookiefirst|\buc-|cmpbox|iubenda|axeptio|termly|osano/i;
  const NEED = /notwendig|essenzi|essentiel|erforderlich|technisch|necessary|essential|required|strictly/i;
  const roots = [document];
  for (let i = 0; i < roots.length && i < 300; i++) for (const el of roots[i].querySelectorAll("*")) if (el.shadowRoot) roots.push(el.shadowRoot);
  const vis = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return null;
    const s = getComputedStyle(el);
    if (s.visibility === "hidden" || s.display === "none" || +s.opacity < 0.05) return null;
    if (r.bottom < 0 || r.right < 0 || r.top > innerHeight * 1.25 || r.left > innerWidth) return null;
    return r;
  };
  const up = (n) => n.parentElement || (n.getRootNode && n.getRootNode() !== document ? n.getRootNode().host : null);
  const ctxOf = (el) => {
    let n = el, d = 0, hint = false, root = null;
    while (n && n !== document.documentElement && d < 30) {
      if (n.nodeType === 1) {
        const s = getComputedStyle(n);
        const idc = (n.id || "") + " " + (typeof n.className === "string" ? n.className : "") + " " + (n.getAttribute("aria-label") || "");
        const dialog = /dialog/.test(n.getAttribute("role") || "") || n.getAttribute("aria-modal") === "true" || n.tagName === "DIALOG";
        if (HINT.test(idc)) hint = true;
        if (!root && (s.position === "fixed" || s.position === "sticky" || dialog)) root = n;
      }
      n = up(n); d++;
    }
    return { hint, root };
  };
  const cache = new Map();
  const prechecked = (scope) => {
    if (cache.has(scope)) return cache.get(scope);
    const res = { n: 0, labels: [] };
    const sr = scope.getBoundingClientRect();
    if (sr.height > innerHeight * 3) { cache.set(scope, res); return res; }
    for (const t of scope.querySelectorAll('input[type="checkbox"],[role="switch"],[role="checkbox"]')) {
      const on = t.tagName === "INPUT" ? t.checked : t.getAttribute("aria-checked") === "true";
      const off = t.disabled || t.getAttribute("aria-disabled") === "true";
      if (!on || off) continue;
      const box = t.closest("label") || t.parentElement || t;
      const r = box.getBoundingClientRect(), s = getComputedStyle(box);
      if (r.width < 2 || r.height < 2 || s.display === "none" || s.visibility === "hidden") continue;
      const label = ((t.closest("label")?.innerText) || t.getAttribute("aria-label") || (t.id && scope.querySelector('label[for="' + CSS.escape(t.id) + '"]')?.innerText) || box.innerText || "").replace(/\s+/g, " ").trim().slice(0, 50);
      if (NEED.test(label)) continue;
      res.n++; if (res.labels.length < 4) res.labels.push(label || "(ohne Beschriftung)");
    }
    cache.set(scope, res);
    return res;
  };
  let i = 0;
  const out = [];
  for (const r of roots) for (const el of r.querySelectorAll(SEL)) {
    if (out.length >= 250) break;
    const box = vis(el);
    if (!box) continue;
    const text = String(el.innerText || el.value || el.getAttribute("aria-label") || el.title || "").replace(/\s+/g, " ").trim();
    if (!text || text.length > 70) continue;
    const { hint, root } = ctxOf(el);
    const id = "b" + i++;
    el.setAttribute("data-dsc", id);
    const s = getComputedStyle(el);
    const pre = hint || root ? prechecked(root || el.closest("div,section,aside,form,dialog") || document.body) : null;
    const href = el.tagName === "A" ? el.getAttribute("href") || "" : "";
    out.push({ id, text, nav: !!href && !/^(#|javascript:)/i.test(href.trim()), tag: el.tagName.toLowerCase(), w: Math.round(box.width), h: Math.round(box.height), hint, inBanner: !!root,
      bg: s.backgroundColor, color: s.color, fs: parseFloat(s.fontSize) || 0, border: s.borderStyle !== "none" && parseFloat(s.borderWidth) > 0, pre });
  }
  return out;
};

async function findButtons(page) {
  const all = [];
  for (const frame of page.frames()) {
    if (frame.isDetached()) continue;
    const furl = frame.url();
    const fhint = frame !== page.mainFrame() && /consent|cmp|privacy|cookie|sourcepoint|privacy-mgmt|trustarc|onetrust|usercentrics|cookiebot/i.test(furl);
    let list = [];
    try { list = await withTimeout(frame.evaluate(FIND_BUTTONS), 5000); } catch { continue; }
    for (const b of list) all.push({ ...b, hint: b.hint || fhint, frame, frameUrl: frame === page.mainFrame() ? null : furl.slice(0, 200) });
  }
  const cand = all.filter((b) => (b.hint || b.inBanner) && !b.nav);
  const score = (b) => (b.hint ? 2 : 0) + (b.inBanner ? 2 : 0) + (b.tag === "button" ? 1 : 0);
  const pick = (re) => cand.filter((b) => re.test(b.text)).sort((a, b) => score(b) - score(a))[0] || null;
  const accept = pick(RX.accept);
  let reject = pick(RX.reject);
  if (reject && accept && reject.id === accept.id && reject.frame === accept.frame) reject = null;
  return { accept, reject, settings: pick(RX.settings), save: pick(RX.save), count: all.length };
}

async function clickBtn(b) {
  const loc = b.frame.locator(`[data-dsc="${b.id}"]`).first();
  for (const fn of [() => loc.click({ timeout: 3000 }), () => loc.click({ timeout: 2000, force: true }), () => loc.dispatchEvent("click")]) {
    try { await fn(); return true; } catch {}
  }
  return false;
}

const pub = (b) => b && { text: b.text, tag: b.tag, w: b.w, h: b.h, bg: b.bg, color: b.color, fs: b.fs, border: b.border, frame: b.frameUrl };

export function legalLinks(links, base) {
  const home = new URL(base);
  const parse = (h) => { try { const u = new URL(h, home); return /^https?:$/.test(u.protocol) ? u : null; } catch { return null; } };
  const BAD = /google\.|facebook\.|youtube\.|cloudflare\.|meta\.com|instagram\.|linkedin\.|twitter\.|x\.com|microsoft\.|apple\.com|usercentrics|cookiebot|onetrust|europa\.eu/;
  const find = (re, avoid) => {
    const m = links
      .filter(([h, t]) => { let d = h; try { d = decodeURIComponent(h); } catch {} return re.test(d.toLowerCase() + " " + t); })
      .map(([h, t]) => ({ u: parse(h), t }))
      .filter(({ u }) => u && (u.pathname !== home.pathname || u.search !== home.search));
    const good = m.filter(({ t }) => !(avoid && avoid.test(t)));
    const list = good.length ? good : m;
    return (list.find(({ u }) => bareHost(u.hostname) === bareHost(home.hostname)) || list.find(({ u }) => !BAD.test(u.hostname)))?.u.href || null;
  };
  return {
    // Rangfolge: eindeutiger Linktext vor URL-Treffer vor "legal notice" vor bloßem /legal/-Pfad. Datenschutz-/Kontakt-/Cookie-Links nur als letzter Ausweg.
    impressum: find(/ \s*(impressum|imprint|anbieterkennzeichnung|site notice)\s*$/, /datenschutz|privacy|cookie|kontakt|contact/)
      || find(/impressum|imprint|anbieterkennzeichnung/, /datenschutz|privacy|cookie/)
      || find(/ \s*(anbieter|herausgeber)\s*$/, /datenschutz|privacy|cookie|kontakt|contact/)
      || find(/legal[-_ ]?notice|rechtliche hinweise|corporate information|unternehmensangaben/, /datenschutz|privacy|cookie/)
      || find(/\/legal(\/|$|\.)/, /datenschutz|privacy|cookie|kontakt|contact/),
    datenschutz: find(/datenschutz|privacy|dsgvo|data[-_ ]?protection/, /einstellung|setting|präferenz|cookie|widerruf/),
    a11y: find(/barrierefrei|accessibility|zugänglichkeit|barrierearm/),
  };
}

const DOC_TEXT = () => {
  const b = document.body?.cloneNode(true);
  if (!b) return "";
  b.querySelectorAll("script,style,noscript,template,svg").forEach((e) => e.remove());
  // textContent klebt Zeilen zusammen ("Straße 14<br>60315 Ort" -> "1460315 Ort"): Umbrüche und Blockgrenzen als Leerzeichen erhalten
  b.querySelectorAll("br").forEach((e) => e.replaceWith(" "));
  b.querySelectorAll("p,div,li,dd,dt,td,th,tr,h1,h2,h3,h4,h5,h6,address,section,article,header,footer,main,aside,nav,blockquote,pre").forEach((e) => e.append(" "));
  const raw = (b.textContent || "").replace(/\s+/g, " ").trim();
  // innerText kennt das Layout (trennt auch Inline-Elemente in eigenen Zeilen); textContent erfasst zugeklappte Bereiche. Beides prüfen.
  const vis = (document.body.innerText || "").replace(/\s+/g, " ").trim();
  // E-Mail hinter Buttons wie "E-Mail senden" (mailto:) mitlesen
  const mails = [...document.querySelectorAll('a[href^="mailto:" i]')].map((a) => decodeURIComponent(a.getAttribute("href").slice(7).split("?")[0])).filter(Boolean);
  return (vis && vis !== raw ? vis + " \n " + raw : raw) + (mails.length ? " \n E-Mail: " + [...new Set(mails)].slice(0, 5).join(", ") : "");
};

let AXE_SRC = null;
async function runAxe(page) {
  if (!AXE_SRC) { const m = await import("axe-core"); AXE_SRC = (m.default || m).source; }
  await withTimeout(page.evaluate(AXE_SRC + "\n;void 0"), 10000, "axe laden");
  const violations = await withTimeout(page.evaluate(() => window.axe.run(document, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"], iframes: false,
  }).then((r) => r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, n: v.nodes.length, targets: v.nodes.slice(0, 3).map((n) => String(n.target?.[0] ?? "").slice(0, 140)) })))), 20000, "axe-Prüfung");
  return { violations };
}

// ---------- Live-Ansicht ("Agent in Aktion"): Screenshots, Klickziele und Textmarker ----------
// Screenshots lösen keine Netzwerkanfragen aus und verändern die Messung nicht.
const hostOf = (u) => { try { return bareHost(new URL(u).hostname); } catch { return ""; } };
const thirdHosts = (reqs, site) => new Set(reqs.map((r) => hostOf(r.u)).filter((h) => h && h !== site && !h.endsWith("." + site) && !site.endsWith("." + h))).size;
const TRACKER_URL = /google-analytics|googletagmanager|gtag\/js|doubleclick|facebook\.(com|net)|connect\.facebook|hotjar|clarity\.ms|tiktok|linkedin|pinterest|criteo|taboola|outbrain|bing\.com\/(bat|action)/i;
const MAX_FRAMES = 16;
function liveCam(onLive, lane, reqs, site) {
  if (!onLive) return async () => {};
  let n = 0;
  return async (page, cap, extra = {}) => {
    const { shot = true, ...rest } = extra;
    let img = null;
    if (shot) { if (n >= MAX_FRAMES) return; n++; img = await withTimeout(page.screenshot({ type: "jpeg", quality: 42, timeout: 4000 }), 5000).catch(() => null); }
    try { onLive({ lane, cap, url: page.url().slice(0, 300), reqs: reqs.length, third: thirdHosts(reqs, site.host), img, ...rest }); } catch {}
  };
}
async function boxOf(b, label) {
  if (!b) return null;
  const bb = await b.frame.locator(`[data-dsc="${b.id}"]`).first().boundingBox({ timeout: 1500 }).catch(() => null);
  return bb && bb.width > 0 ? { x: Math.round(bb.x), y: Math.round(bb.y), w: Math.round(bb.width), h: Math.round(bb.height), label } : null;
}
// Läuft im Browser: erste Fundstelle je Muster (Textknoten), optional vorher scrollen; liefert Viewport-Koordinaten
const MARK_TEXT = async ({ pats, y0 }) => {
  if (y0 != null) { window.scrollTo(0, y0); await new Promise((r) => setTimeout(r, 300)); }
  const found = new Map();
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node, seen = 0;
  while ((node = w.nextNode()) && found.size < pats.length && seen++ < 20000) {
    const t = node.nodeValue;
    if (!t || t.trim().length < 2 || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(node.parentElement?.tagName || "")) continue;
    for (const [label, src] of pats) {
      if (found.has(label)) continue;
      const m = new RegExp(src, "i").exec(t);
      if (!m) continue;
      const r = document.createRange(); r.setStart(node, m.index); r.setEnd(node, m.index + m[0].length);
      const b = r.getBoundingClientRect();
      if (b.width >= 2 && b.height >= 2) found.set(label, { label, x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height), dy: Math.round(b.top + scrollY) });
    }
  }
  return [...found.values()];
};
const MARKS = {
  impressum: [["Anschrift", "\\b\\d{5}\\s+[A-ZÄÖÜ][a-zäöüß]+"], ["E-Mail", "[\\w.+-]+@[\\w-]+\\.[\\w.]+"], ["Telefon", "(telefon|tel\\.|fon|phone)[:\\s]*[+\\d(][\\d\\s/()-]{5,}"], ["Vertretung", "(geschäftsführ|vertreten durch|inhaber)"], ["Register", "\\b(HRB|HRA|VR|PR|GnR)\\s?\\d+"], ["USt-IdNr.", "\\bDE\\s?\\d{9}\\b"]],
  datenschutz: [["Verantwortlicher", "verantwortlich"], ["Rechtsgrundlage", "Art\\.?\\s?6"], ["Cookies", "\\bcookies?\\b"], ["Speicherdauer", "(speicherdauer|gelöscht)"], ["Deine Rechte", "(auskunft|widerspruch|beschwerde)"]],
};
async function readMarked(p, kind, cam, title) {
  const pats = MARKS[kind];
  const all = (await withTimeout(p.evaluate(MARK_TEXT, { pats, y0: null }), 4000).catch(() => [])).sort((a, b) => a.dy - b.dy);
  await cam(p, `Ich öffne die ${title === "Impressum" ? "Seite „Impressum“" : title} und lese den Text.`, { gate: true });
  // höchstens zwei Ausschnitte, jeweils mit den Fundstellen im Bild
  let rest = all;
  for (let i = 0; i < 2 && rest.length; i++) {
    const y0 = Math.max(0, rest[0].dy - 160);
    const vis = (await withTimeout(p.evaluate(MARK_TEXT, { pats: pats.filter(([l]) => rest.some((m) => m.label === l)), y0 }), 4000).catch(() => [])).filter((m) => m.y >= 0 && m.y + m.h <= 860);
    if (!vis.length) break;
    await cam(p, `${title}: gefunden – ${vis.map((m) => m.label).join(", ")}`, { marks: vis.map(({ dy, ...m }) => m) });
    rest = rest.filter((m) => !vis.some((v) => v.label === m.label));
  }
}

async function sessionReject(browser, opts, url, onStep, onLive) {
  const ctx = await browser.newContext(opts);
  const reqs = [], ph = { p: "pre" };
  try {
    await record(ctx, ph, reqs);
    const site = { host: hostOf(url) };
    const cam = liveCam(onLive, "A", reqs, site);
    const page = await ctx.newPage();
    let resp;
    try { resp = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 25000 }); }
    catch (e) { throw new ScanError("Die Seite hat nicht rechtzeitig geantwortet (" + short(e) + ")."); }
    await settle(page, 3500);
    const status = resp?.status() ?? 0;
    const title = await page.title().catch(() => "");
    if (status >= 400 || CHALLENGE.test(title))
      throw new ScanError(`Die Seite hat den Scanner abgewiesen (Status ${status}${title ? ", „" + title.slice(0, 60) + "“" : ""}). Darum gibt es kein Ergebnis.`, { final: true, code: "rejected-by-site" });
    const finalUrl = page.url();
    if (!(await okUrl(new URL(finalUrl)))) throw new ScanError("Adresse nicht erlaubt.", { final: true, code: "blocked" });
    site.host = hostOf(finalUrl);

    onStep("banner");
    const shot = await page.screenshot({ type: "jpeg", quality: 55 }).catch(() => null);
    await cam(page, "Seite geladen – noch nichts angeklickt. Ich zähle jede Anfrage mit.");
    await scrollThrough(page, (i) => i === 2 && cam(page, "Ich scrolle durch die Seite – viele Dienste laden erst dabei."));
    const html = (await page.content().catch(() => "")).slice(0, 1_500_000);
    const meta = await page.evaluate(() => ({
      lang: document.documentElement.lang || "",
      links: [...document.querySelectorAll("a[href]")].slice(0, 2000).map((a) => [a.href, String(a.innerText || a.getAttribute("aria-label") || a.title || "").replace(/\s+/g, " ").trim().toLowerCase().slice(0, 120)]),
    })).catch(() => ({ lang: "", links: [] }));
    const pre = { reqs: reqs.slice(), ...(await snap(page, ctx)) };
    const btn = await findButtons(page);
    {
      const boxes = [await boxOf(btn.reject, "Ablehnen"), await boxOf(btn.accept, "Akzeptieren"), btn.reject ? null : await boxOf(btn.settings, "Einstellungen")].filter(Boolean);
      const names = [btn.reject && `„${btn.reject.text}“`, btn.accept && `„${btn.accept.text}“`, !btn.reject && btn.settings && `„${btn.settings.text}“`].filter(Boolean);
      await cam(page, names.length ? "Cookie-Banner gefunden: " + names.join(" und ") : "Kein Cookie-Banner mit Ablehnen oder Akzeptieren gefunden.", { boxes });
    }
    const banner = { accept: pub(btn.accept), reject: pub(btn.reject), settings: pub(btn.settings), prechecked: btn.accept?.pre?.n || btn.reject?.pre?.n || 0, precheckedLabels: btn.accept?.pre?.labels || btn.reject?.pre?.labels || [] };

    let reject = null;
    if (btn.reject || btn.settings) {
      onStep("reject");
      const n0 = reqs.length;
      const before = new Set(pre.cookies.map((c) => c.n + "@" + c.d));
      let layer = 0, clicked = false;
      ph.p = "reject";
      if (btn.reject) { const bx = await boxOf(btn.reject, "Ablehnen"); if (bx) await cam(page, `Ich klicke „${btn.reject.text}“.`, { shot: false, click: bx }); clicked = await clickBtn(btn.reject); layer = 1; }
      else {
        const bs = await boxOf(btn.settings, "Einstellungen");
        if (bs) await cam(page, `Kein Ablehnen-Button auf der ersten Ebene – ich öffne „${btn.settings.text}“.`, { shot: false, click: bs });
        if (await clickBtn(btn.settings)) {
          await page.waitForTimeout(1600);
          const b2 = await findButtons(page);
          const target = b2.reject || b2.save;
          const bt = await boxOf(target, b2.reject ? "Ablehnen" : "Speichern");
          await cam(page, target ? `Zweite Ebene offen. Hier steht „${target.text}“.` : "Zweite Ebene offen – aber kein Ablehnen- oder Speichern-Button.", { boxes: bt ? [bt] : [] });
          if (bt) await cam(page, `Ich klicke „${target.text}“.`, { shot: false, click: bt });
          if (target) { clicked = await clickBtn(target); layer = 2; reject = { via: target.text }; }
        }
      }
      if (clicked) {
        await settle(page, 3000);
        await scrollThrough(page);
        const s = await snap(page, ctx);
        const after = await findButtons(page);
        {
          const nr = reqs.slice(n0), tr = thirdHosts(nr.filter((r) => TRACKER_URL.test(r.u)), site.host);
          await cam(page, tr ? `Achtung: Nach dem Ablehnen laden trotzdem ${tr} Tracking-Dienst${tr === 1 ? "" : "e"}.` : `Nach dem Ablehnen: ${nr.length} weitere Anfragen, kein bekannter Tracker dabei.`, { bad: tr > 0 });
        }
        reject = { ...reject, layer, clicked, reqs: reqs.slice(n0), cookies: s.cookies, newCookies: s.cookies.filter((c) => !before.has(c.n + "@" + c.d)), storage: s.storage, bannerClosed: !(after.accept && after.reject) };
      } else reject = { ...reject, layer, clicked: false };
    }

    onStep("a11y");
    const axe = process.env.SKIP_AXE === "1" ? null : await runAxe(page).catch((e) => ({ error: short(e) }));
    if (axe?.violations) await cam(page, axe.violations.length ? `Barrierefreiheit: ${axe.violations.length} Regel${axe.violations.length === 1 ? "" : "n"} nach WCAG verletzt.` : "Barrierefreiheit: keine automatisch erkennbaren Verstöße.", { gate: true });

    onStep("legal");
    ph.p = "legal";
    const links = legalLinks(meta.links, finalUrl);
    const docs = {};
    await Promise.all(["impressum", "datenschutz"].map(async (k) => {
      const href = links[k];
      if (!href) return;
      if (!(await okUrl(new URL(href)))) { docs[k] = { href, status: 0, text: "", error: "nicht erlaubt" }; return; }
      const p = await ctx.newPage();
      try {
        const r = await p.goto(href, { waitUntil: "domcontentloaded", timeout: 15000 });
        await p.waitForTimeout(1300);
        // Langsame oder nachladende Seiten: bis zu 6 s warten, bis genug Text da ist
        // Nachladende Seiten: warten, bis der Text nicht mehr wächst (max. ca. 6 s)
        for (let w = 0, last = -1; w < 8; w++) { const n = await p.evaluate(() => (document.body?.innerText || "").length).catch(() => 0); if (n > 1200 && n === last) break; last = n; await p.waitForTimeout(750); }
        docs[k] = { href, status: r?.status() ?? 0, text: String(await withTimeout(p.evaluate(DOC_TEXT), 4000).catch(() => "")).slice(0, 400_000) };
        await readMarked(p, k, cam, k === "impressum" ? "Impressum" : "Datenschutzerklärung").catch(() => {});
      } catch (e) { docs[k] = { href, status: 0, text: "", error: short(e) }; }
      finally { await p.close().catch(() => {}); }
    }));

    await cam(page, links.impressum || links.datenschutz ? "Fertig gelesen. Jetzt gleiche ich das Gemessene mit den Texten ab." : "Impressum und Datenschutzerklärung habe ich nicht gefunden. Jetzt werte ich aus.", { shot: false, gate: true });
    return { finalUrl, status, title, lang: meta.lang, headers: resp?.headers() || {}, html, links: meta.links, legal: links, docs, pre, reject, banner, axe, shot: shot ? shot.toString("base64") : null };
  } finally { await ctx.close().catch(() => {}); }
}

async function sessionAccept(browser, opts, url, onLive) {
  const ctx = await browser.newContext(opts);
  const reqs = [], ph = { p: "pre" };
  try {
    await record(ctx, ph, reqs);
    const page = await ctx.newPage();
    const cam = liveCam(onLive, "B", reqs, { host: hostOf(url) });
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 25000 });
    await settle(page, 3000);
    const btn = await findButtons(page);
    if (!btn.accept) return { clicked: false };
    const n0 = reqs.length;
    ph.p = "accept";
    const ba = await boxOf(btn.accept, "Akzeptieren");
    await cam(page, `Zweiter Besucher, frische Sitzung: Hier teste ich „${btn.accept.text}“.`, { boxes: ba ? [ba] : [] });
    if (ba) await cam(page, `Ich klicke „${btn.accept.text}“.`, { shot: false, click: ba });
    if (!(await clickBtn(btn.accept))) return { clicked: false };
    await settle(page, 3500);
    { const nr = reqs.slice(n0); await cam(page, `Nach dem Akzeptieren: ${nr.length} Anfragen an ${thirdHosts(nr, hostOf(page.url()))} fremde Server – mit Zustimmung ist das in Ordnung.`); }
    await scrollThrough(page);
    const s = await snap(page, ctx);
    return { clicked: true, reqs: reqs.slice(n0), cookies: s.cookies, storage: s.storage };
  } finally { await ctx.close().catch(() => {}); }
}

async function collectBrowser(url, onStep, onLive) {
  onStep("open");
  const browser = await openBrowser();
  try {
    const major = (String(browser.version()).match(/(\d+)\./) || [])[1] || "140";
    const ua = process.env.SCAN_UA === "bot" ? UA_BOT : process.env.SCAN_UA || `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${major}.0.0.0 Safari/537.36`;
    const opts = { userAgent: ua, locale: "de-DE", timezoneId: "Europe/Berlin", viewport: { width: 1366, height: 860 }, serviceWorkers: "block" };
    const [a, b] = await Promise.all([
      sessionReject(browser, opts, url, onStep, onLive),
      sessionAccept(browser, opts, url, onLive).catch((e) => ({ clicked: false, error: short(e) })),
    ]);
    return { mode: "browser", measured: true, ua, ...a, accept: b };
  } finally { await browser.close().catch(() => {}); }
}

// ---------- Fallback: nur Quelltext ----------
const stripTags = (h) => h.replace(/<(script|style|noscript|template)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

async function collectStatic(url, onStep) {
  onStep("source");
  const { res, url: finalUrl } = await safeFetch(url, { timeout: 10000 });
  const html = (await res.text()).slice(0, 2_000_000);
  const title = (html.match(/<title[^>]*>([^<]*)/i)?.[1] || "").trim();
  if (res.status >= 400 || CHALLENGE.test(title))
    throw new ScanError(`Die Seite hat den Scanner abgewiesen (Status ${res.status}). Darum gibt es kein Ergebnis.`, { final: true, code: "rejected-by-site" });
  const abs = (s) => { try { return new URL(s.replace(/^\/\//, "https://"), finalUrl).href; } catch { return null; } };
  const reqs = [];
  for (const m of html.matchAll(/<(?:script|img|iframe|link|source|video|audio|embed)\b[^>]*?\s(?:src|href|data-src)=["']((?:https?:)?\/\/[^"']+)/gi)) { const u = abs(m[1]); if (u) reqs.push({ u, t: "quelltext", p: "pre" }); }
  for (const s of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))
    for (const m of s[1].matchAll(/["'`]((?:https?:)?\/\/[a-z0-9.-]+\.[a-z]{2,}(?:\/[^"'`\s]*)?)["'`]/gi)) { const u = abs(m[1]); if (u) reqs.push({ u, t: "inline", p: "pre" }); }
  const links = [...html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)].map((m) => [abs(m[1]) || m[1], stripTags(m[2]).toLowerCase().slice(0, 120)]);
  const cookies = (res.headers.getSetCookie?.() || []).map((c) => ({ n: c.split("=")[0].trim(), d: bareHost(new URL(finalUrl).hostname), e: -1 }));
  const legal = legalLinks(links, finalUrl);
  const docs = {};
  onStep("legal");
  await Promise.all(["impressum", "datenschutz"].map(async (k) => {
    const href = legal[k];
    if (!href) return;
    try { const r = await safeFetch(href, { timeout: 8000 }); docs[k] = { href, status: r.res.status, text: stripTags((await r.res.text()).slice(0, 1_000_000)).slice(0, 400_000) }; }
    catch (e) { docs[k] = { href, status: 0, text: "", error: short(e) }; }
  }));
  return { mode: "source", measured: false, finalUrl, status: res.status, title, lang: html.match(/<html[^>]*\slang=["']?([a-z-]+)/i)?.[1] || "", headers: Object.fromEntries(res.headers), html, links, legal, docs,
    pre: { reqs, cookies, storage: { local: [], session: [] } }, reject: null, accept: null, banner: null, axe: null, shot: null };
}

async function httpsCheck(host) {
  const u = new URL("http://" + host + "/");
  if (!(await okUrl(u))) return null;
  try {
    const r = await fetch(u, { redirect: "manual", signal: AbortSignal.timeout(5000), headers: { "user-agent": UA_BOT } });
    const loc = r.headers.get("location") || "";
    try { await r.body?.cancel(); } catch {}
    if (r.status >= 300 && r.status < 400) return { redirect: /^https:\/\//i.test(new URL(loc, u).href), status: r.status, location: loc.slice(0, 200) };
    return { redirect: false, status: r.status };
  } catch { return null; }
}

export async function collect(input, { onStep = () => {}, onLive = null, browser = true } = {}) {
  const start = normalizeInput(input);
  if (!(await okUrl(start))) throw new ScanError("Diese Adresse ist nicht erreichbar oder nicht erlaubt.", { final: true, code: "blocked" });
  const t0 = Date.now();
  let ev = null, note = null;
  if (browser && process.env.DISABLE_BROWSER !== "1") {
    try { ev = await collectBrowser(start.href, onStep, onLive); }
    catch (e) {
      if (e.final) throw e;
      note = "Browser-Messung nicht möglich, es wurde nur der Quelltext geprüft (" + short(e) + ").";
    }
  } else note = "Browser-Messung ist nicht eingerichtet, es wurde nur der Quelltext geprüft.";
  if (!ev) ev = await collectStatic(start.href, onStep);
  onStep("extras");
  ev.https = await httpsCheck(new URL(ev.finalUrl).hostname).catch(() => null);
  ev.input = start.href;
  ev.note = note;
  ev.durationMs = Date.now() - t0;
  return ev;
}
