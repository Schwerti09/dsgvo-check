// Statische Seiten erzeugen: App, Dienste-Seiten aus dem Katalog, Ratgeber, Übersichten, Rechtstext-Vorlagen, Sitemap.
import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync, rmSync } from "node:fs";
import { SERVICES, CATS } from "./lib/catalog.mjs";
import { GUIDES } from "./lib/guides.mjs";
import { snippetsFor, gateSnippets } from "./lib/fixes.mjs";
import { studyPage, studyCsv } from "./study/page.mjs";
import { LAWS, RULINGS } from "./lib/sources.mjs";
import { WISSEN } from "./lib/wissen.mjs";
import { MODULES, BRANCHES, EFFORT_MIN } from "./lib/checklist.mjs";
import { PLANS, PRICING_FAQ } from "./lib/pricing.mjs";
import { leadsEnabled, TOPICS } from "./lib/leads.mjs";

const SITE = (process.env.SITE_URL || process.env.URL || "http://localhost:8888").replace(/\/$/, "");
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const VERSION = pkg.version + "-" + Date.now().toString(36);
const TODAY = new Date().toISOString().slice(0, 10);
const STAND = new Date().toLocaleDateString("de-DE", { month: "long", year: "numeric" });
const cfg = JSON.parse(readFileSync(process.env.DSC_CONFIG || "src/config.json", "utf8")); // DSC_CONFIG: andere Konfiguration, z. B. für Tests
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const OUT = "public";
const HAS_STUDY = existsSync("study/results.json");
// Preise, Agenturseite und Vormerken gehen erst live, wenn Betreiberdaten (Impressum) eingetragen sind
const LEADS = leadsEnabled(cfg);
const op0 = cfg.operator || {};

if (existsSync(OUT)) rmSync(OUT, { recursive: true });
mkdirSync(OUT + "/dienste", { recursive: true });
mkdirSync(OUT + "/ratgeber", { recursive: true });
cpSync("src/fonts", OUT + "/fonts", { recursive: true });
for (const f of ["style.css", "app.js", "fx.js", "checklist.js", "lead.js", "admin.js", "demo.json", "demo-shot.jpg"]) if (existsSync("src/" + f)) cpSync("src/" + f, OUT + "/" + f);

const LOGO = `<svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.4" transform="rotate(-8 16 16)"><circle cx="16" cy="16" r="13.5"/><circle cx="16" cy="16" r="10" stroke-width="1.4"/><path d="M11 16.5l3.4 3.4 6.8-7.4" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;
writeFileSync(OUT + "/favicon.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><style>g{stroke:#1b2a4a}@media(prefers-color-scheme:dark){g{stroke:#e8eef8}}</style>${LOGO.replace(/<svg[^>]*>|<\/svg>/g, "").replace("currentColor", "#1b2a4a")}</svg>`);

const header = (active) => `<header class="top"><div class="in"><a class="brand" href="/">${LOGO}DSGVO-Schnellcheck</a><nav aria-label="Hauptnavigation">
  <a href="/"${active === "home" ? ' aria-current="page"' : ""}>Website prüfen</a><a href="/ratgeber/"${active === "guides" ? ' aria-current="page"' : ""}>Ratgeber</a><a href="/checkliste/"${active === "checklist" ? ' aria-current="page"' : ""}>Checkliste</a><a href="/wissen/"${active === "wissen" ? ' aria-current="page"' : ""}>Wissen</a><a href="/dienste/"${active === "services" ? ' aria-current="page"' : ""}>Dienste</a>${HAS_STUDY ? `<a href="/studie/"${active === "study" ? ' aria-current="page"' : ""}>Studie</a>${LEADS ? `<a href="/preise/"${active === "pricing" ? ' aria-current="page"' : ""}>Preise</a>` : ""}` : ""}</nav></div></header>`;
const footer = `<footer class="foot"><div class="in"><nav aria-label="Fußzeile"><a href="/impressum">Impressum</a><a href="/datenschutz">Datenschutz</a>${LEADS ? '<a href="/kontakt/">Kontakt</a><a href="/preise/">Preise</a><a href="/agenturen/">Für Agenturen</a>' : ""}<a href="/ratgeber/">Ratgeber</a><a href="/checkliste/">DSGVO-Checkliste</a><a href="/wissen/">DSGVO verstehen</a><a href="/dienste/">Dienste</a>${HAS_STUDY ? '<a href="/studie/">Studie</a>' : ""}<a href="/quellen/">Gesetze &amp; Urteile</a><a href="/?demo">Beispielbericht</a></nav>
  <p>Technischer Check ohne Tracking, ohne Cookies, ohne externe Schriften. Keine Rechtsberatung.</p></div></footer>`;
const cta = (label = "Deine Website messen") => `<section class="cta"><h2>${label}</h2><p>Der Schnellcheck öffnet deine Seite im echten Browser und zeigt, was vor der Einwilligung lädt.</p>
  <form class="check" action="/" method="get"><label class="skip" for="cta-u">Domain</label><input type="text" id="cta-u" name="url" placeholder="deine-domain.de" required><button class="btn">Website prüfen</button></form></section>`;

function page({ path, title, desc, body, active, schema = [], noindex = false, scripts = [] }) {
  const url = SITE + path;
  return `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">${noindex ? '<meta name="robots" content="noindex">' : ""}
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:type" content="article"><meta property="og:locale" content="de_DE">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/style.css?v=${VERSION}"><script src="/fx.js?v=${VERSION}" defer></script>${scripts.map((s) => `<script src="/${s}?v=${VERSION}" defer></script>`).join("")}
${schema.map((s) => `<script type="application/ld+json">${JSON.stringify(s)}</script>`).join("")}
</head><body><a class="skip" href="#inhalt">Zum Inhalt springen</a>
${header(active)}
<main class="in" id="inhalt">${body}</main>
${footer}</body></html>`;
}
const crumbs = (items) => ({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE + path })) });
const faq = (qa) => ({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: qa.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });
const codeBox = (variants) => variants?.length ? `<div class="codebox"><pre>${esc(variants[0].code)}</pre></div>${variants.length > 1 ? `<p class="muted">Im Prüfbericht gibt es weitere Varianten: ${variants.slice(1).map((v) => esc(v.label)).join(", ")}.</p>` : ""}` : "";

const LEVEL = {
  critical: ["Nein, nur nach Einwilligung", (s) => `${s.name} überträgt beim Laden personenbezogene Daten wie die IP-Adresse an ${s.vendor} und greift je nach Einbindung auf das Endgerät zu. Für den Betrieb deiner Website ist das nicht unbedingt erforderlich. Nach § 25 TDDDG und Art. 6 DSGVO darf der Dienst deshalb erst nach einer Einwilligung laden.`],
  warn: ["Nur gut begründet, meist mit Einwilligung", (s) => `Ob ${s.name} ohne Einwilligung laden darf, hängt vom Einzelfall ab: Ist der Dienst technisch unbedingt nötig, und gibt es keine gleichwertige Lösung ohne Datenübertragung an ${s.vendor}? Aufsichtsbehörden legen das eng aus. Ohne gute, dokumentierte Begründung solltest du eine Einwilligung einholen oder auf eine lokale Lösung wechseln.`],
  info: ["In der Regel ja, aber dokumentieren", (s) => `${s.name} gilt als datenschutzfreundlich. Ob trotzdem eine Einwilligung nötig ist, hängt von der Konfiguration ab, etwa ob Cookies oder Gerätedaten genutzt werden. In die Datenschutzerklärung gehört der Dienst in jedem Fall.`],
};

// ---------- Dienste ----------
for (const s of SERVICES) {
  const related = SERVICES.filter((x) => x.cat === s.cat && x.id !== s.id).slice(0, 8);
  const code = s.code ? snippetsFor(s.code) : ["Analyse", "Marketing"].includes(s.cat) ? gateSnippets(s, "https://" + (s.re[0].hosts?.[0] || "dienst.example") + "/script.js") : null;
  const hosts = s.re.flatMap((r) => r.hosts || []);
  const us = /USA|Drittland/.test(s.region);
  const path = `/dienste/${s.id}`;
  const body = `<p class="crumbs"><a href="/">Start</a> / <a href="/dienste/">Dienste</a> / ${esc(s.name)}</p>
<article class="article">
<h1>${esc(s.name)} datenschutzkonform einbinden</h1>
<p class="lede">${esc(s.what)}</p>
<dl class="facts"><dt>Anbieter</dt><dd>${esc(s.vendor)}</dd><dt>Datenfluss</dt><dd>${esc(s.region)}</dd><dt>Bereich</dt><dd>${esc(s.cat)}</dd><dt>Ohne Einwilligung laden?</dt><dd class="level ${s.level}">${LEVEL[s.level][0]}</dd></dl>
<h2>Welche Daten fließen</h2><p>${esc(s.data)}</p>
<h2>Brauche ich eine Einwilligung?</h2><p>${esc(LEVEL[s.level][1](s))}</p>
${us ? `<p>Die Daten können außerhalb der EU landen (${esc(s.region)}). Prüfe auf dataprivacyframework.gov, ob der Anbieter nach dem EU-US Data Privacy Framework zertifiziert ist, und nenne die Grundlage in deiner Datenschutzerklärung. Mehr dazu: <a href="/ratgeber/us-dienste-data-privacy-framework">US-Dienste und das Data Privacy Framework</a>.</p>` : ""}
<h2>So behebst du es</h2><p>${esc(s.fix)}</p>${codeBox(code)}
${s.alt?.length ? `<h2>Alternativen</h2><ul>${s.alt.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>` : ""}
<h2>So erkennt der Schnellcheck ${esc(s.name)}</h2>
<p>Der Check protokolliert im Browser jede Anfrage – vor der Entscheidung im Cookie-Banner, nach „Ablehnen“ und nach „Akzeptieren“. ${esc(s.name)} wird an Anfragen zu diesen Adressen erkannt:</p>
<ul>${hosts.map((h) => `<li><code>${esc(h)}</code></li>`).join("")}</ul>
<p>Zusätzlich prüft der Check, ob ${esc(s.name)} in deiner Datenschutzerklärung erwähnt wird.</p>
${cta(`Lädt ${esc(s.name)} bei dir vor der Einwilligung?`)}
${related.length ? `<h2>Weitere Dienste: ${esc(s.cat)}</h2><ul class="cols">${related.map((x) => `<li><a href="/dienste/${x.id}">${esc(x.name)}</a></li>`).join("")}</ul>` : ""}
<p class="updated">Stand: ${STAND}. Allgemeine Information, keine Rechtsberatung.</p>
</article>`;
  writeFileSync(`${OUT}/dienste/${s.id}.html`, page({ path, title: `${s.name} und DSGVO: Einwilligung, Datenfluss, Lösung`, desc: `${s.name} DSGVO-konform nutzen: welche Daten an ${s.vendor} gehen, ob eine Einwilligung nötig ist, Alternativen und Code zum Beheben.`, body, active: "services",
    schema: [crumbs([["Start", "/"], ["Dienste", "/dienste/"], [s.name, path]]), faq([[`Braucht ${s.name} eine Einwilligung?`, LEVEL[s.level][1](s)], [`Welche Daten überträgt ${s.name}?`, s.data]])] }));
}
writeFileSync(`${OUT}/dienste/index.html`, page({ path: "/dienste/", title: `${SERVICES.length} Dienste im DSGVO-Check: Tracker, Embeds, Schriften, Chatbots`, desc: "Welche Dienste der Schnellcheck erkennt, ob sie eine Einwilligung brauchen und wie du sie sauber einbindest.", active: "services",
  body: `<div class="hub article"><h1>Erkannte Dienste</h1><p class="lede">Der Schnellcheck erkennt ${SERVICES.length} verbreitete Dienste. Zu jedem gibt es eine Seite mit Datenfluss, Einwilligungsfrage, Alternativen und Code.</p>
  <p>Markierung: <span class="level critical">nur nach Einwilligung</span>, <span class="level warn">meist Einwilligung</span>, <span class="level info">datenschutzfreundlich</span>.</p>
  ${CATS.map((c) => { const l = SERVICES.filter((s) => s.cat === c); return l.length ? `<h2>${esc(c)}</h2><ul class="cols">${l.map((s) => `<li><a href="/dienste/${s.id}">${esc(s.name)}</a> <span class="level ${s.level}" aria-label="${LEVEL[s.level][0]}">${s.level === "critical" ? "●" : s.level === "warn" ? "◐" : "○"}</span></li>`).join("")}</ul>` : ""; }).join("")}
  ${cta()}</div>` }));

// ---------- Ratgeber ----------
for (const g of GUIDES) {
  const path = `/ratgeber/${g.slug}`;
  const others = GUIDES.filter((x) => x.slug !== g.slug).slice(0, 6);
  const body = `<p class="crumbs"><a href="/">Start</a> / <a href="/ratgeber/">Ratgeber</a></p>
<article class="article"><h1>${esc(g.title)}</h1><p class="lede">${esc(g.desc)}</p>${g.body}
${g.faq?.length ? `<h2>Kurz beantwortet</h2>${g.faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join("")}` : ""}
${cta()}
<h2>Weiterlesen</h2><ul>${others.map((x) => `<li><a href="/ratgeber/${x.slug}">${esc(x.title)}</a></li>`).join("")}</ul>
<p class="updated">Stand: ${STAND}. Allgemeine Information, keine Rechtsberatung.</p></article>`;
  writeFileSync(`${OUT}/ratgeber/${g.slug}.html`, page({ path, title: g.title, desc: g.desc, body, active: "guides", schema: [crumbs([["Start", "/"], ["Ratgeber", "/ratgeber/"], [g.title, path]]), ...(g.faq?.length ? [faq(g.faq)] : [])] }));
}
writeFileSync(`${OUT}/ratgeber/index.html`, page({ path: "/ratgeber/", title: "Ratgeber: Cookie-Banner, Tracking, Impressum, Barrierefreiheit", desc: "Kurze, aktuelle Anleitungen zu den häufigsten Funden im DSGVO-Check.", active: "guides",
  body: `<div class="hub article"><h1>Ratgeber</h1><p class="lede">Zu jedem häufigen Fund eine kurze Anleitung: was das Problem ist, was die Rechtslage sagt und wie du es behebst.</p>${GUIDES.map((g) => `<h2><a href="/ratgeber/${g.slug}">${esc(g.title)}</a></h2><p>${esc(g.desc)}</p>`).join("")}${cta()}</div>` }));

// ---------- Wissen: DSGVO verstehen ----------
mkdirSync(OUT + "/wissen", { recursive: true });
for (const [i, w] of WISSEN.entries()) {
  const path = `/wissen/${w.slug}`, prev = WISSEN[i - 1], next = WISSEN[i + 1];
  writeFileSync(`${OUT}/wissen/${w.slug}.html`, page({ path, title: w.title, desc: w.desc, active: "wissen",
    body: `<p class="crumbs"><a href="/">Start</a> / <a href="/wissen/">DSGVO verstehen</a> / ${esc(w.short)}</p>
<article class="article wissen"><p class="pill"><span class="dot" aria-hidden="true"></span>DSGVO verstehen · Teil ${i + 1} von ${WISSEN.length}</p><h1>${esc(w.title)}</h1>${w.body}
${w.faq?.length ? `<h2>Kurz beantwortet</h2>${w.faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join("")}` : ""}
<nav class="pager" aria-label="Weitere Teile">${prev ? `<a href="/wissen/${prev.slug}">← ${esc(prev.short)}</a>` : "<span></span>"}${next ? `<a href="/wissen/${next.slug}">${esc(next.short)} →</a>` : `<a href="/checkliste/">Zur DSGVO-Checkliste →</a>`}</nav>
<section class="cta"><h2>Was heißt das für dich konkret?</h2><p>Gib deine Branche ein und erhalte eine Checkliste zum Abhaken.</p><p><a class="btn" href="/checkliste/">DSGVO-Checkliste erstellen</a></p></section>
<p class="updated">Stand: Dezember 2026. Weiterbildung und allgemeine Information, keine Rechtsberatung.</p></article>`,
    schema: [crumbs([["Start", "/"], ["DSGVO verstehen", "/wissen/"], [w.short, path]]), { "@context": "https://schema.org", "@type": "Article", headline: w.title, description: w.desc, inLanguage: "de", dateModified: TODAY, isPartOf: { "@type": "Course", name: "DSGVO verstehen – Datenschutz im Zeitalter der KI", url: SITE + "/wissen/" }, publisher: { "@type": "Organization", name: "DSGVO-Schnellcheck", url: SITE + "/" } }, ...(w.faq?.length ? [faq(w.faq)] : [])] }));
}
writeFileSync(OUT + "/wissen/index.html", page({ path: "/wissen/", title: "DSGVO verstehen: Datenschutz im Zeitalter der KI – kostenloser Grundkurs", active: "wissen",
  desc: "Die DSGVO von null an erklärt: personenbezogene Daten, Rollen, Geschichte, Grundsätze, Rechte, Pflichten, Bußgelder, KI und Datenpannen – in 11 kurzen Kapiteln.",
  body: `<p class="crumbs"><a href="/">Start</a> / DSGVO verstehen</p><div class="hub article"><h1>DSGVO verstehen</h1>
<p class="lede">Datenschutz im Zeitalter der KI – von null an, ohne juristisches Vorwissen, mit Alltagsbeispielen. Elf kurze Kapitel, danach erstellst du deine eigene <a href="/checkliste/">DSGVO-Checkliste</a>.</p>
<h2>Das lernst du</h2><ul class="cols"><li><b>Verstehen:</b> was die DSGVO ist und was personenbezogene Daten sind</li><li><b>Einordnen:</b> Entstehung, Geltungsbereich und Geltungsbeginn</li><li><b>Verbinden:</b> was die DSGVO für den Einsatz von KI bedeutet</li><li><b>Bewerten:</b> Vor- und Nachteile, Praxis in Unternehmen</li><li><b>Anwenden:</b> mit deiner Checkliste prüfen, was für dich zu tun ist</li></ul>
<ol class="wissen-list">${WISSEN.map((w) => `<li><a href="/wissen/${w.slug}"><b>${esc(w.title)}</b></a><span>${esc(w.desc)}</span></li>`).join("")}</ol>
<section class="cta"><h2>Und jetzt du</h2><p>Gib deine Branche ein – Maschinenbau, Arztpraxis, Online-Shop – und arbeite deine Checkliste Schritt für Schritt ab.</p><p><a class="btn" href="/checkliste/">DSGVO-Checkliste erstellen</a></p></section></div>`,
  schema: [crumbs([["Start", "/"], ["DSGVO verstehen", "/wissen/"]]), { "@context": "https://schema.org", "@type": "Course", name: "DSGVO verstehen – Datenschutz im Zeitalter der KI", description: "Kostenloser Grundkurs zur DSGVO in elf Kapiteln, mit Checkliste zum Abschluss.", inLanguage: "de", isAccessibleForFree: true, provider: { "@type": "Organization", name: "DSGVO-Schnellcheck", url: SITE + "/" }, hasCourseInstance: { "@type": "CourseInstance", courseMode: "online", courseWorkload: "PT1H" }, offers: { "@type": "Offer", price: "0", priceCurrency: "EUR", category: "Free" } }] }));

// ---------- DSGVO-Checklisten-Generator ----------
mkdirSync(OUT + "/checkliste", { recursive: true });
const ckData = `<script type="application/json" id="ck-data">${JSON.stringify({ modules: MODULES, branches: BRANCHES.map(({ slug, name, kw, modules }) => ({ slug, name, kw, modules })) }).replace(/</g, "\\u003c")}</script>`;
const PRIO_L = { 1: "Sofort", 2: "Wichtig", 3: "Später" };
const ckItem = (i) => `<li class="ck-item"><label><input type="checkbox" disabled><span class="ck-t">${esc(i.t)}</span></label><span class="ck-tags"><span class="prio p${i.p}">${PRIO_L[i.p]}</span><span class="eff">⏱ ${esc(i.e)}</span></span>${i.d || i.law ? `<details class="ck-how"><summary>Wie geht das?</summary><p>${i.d ? esc(i.d) + " " : ""}${i.law ? `<span class="law">${esc(i.law)}</span>` : ""}</p></details>` : ""}</li>`;
const ckStatic = (mods) => {
  const next = mods.flatMap((m) => m.items).sort((a, b) => a.p - b.p || EFFORT_MIN[a.e] - EFFORT_MIN[b.e]).slice(0, 3);
  return `<section class="ck-next"><h2>Deine nächsten 3 Schritte</h2><ol class="ck-list">${next.map(ckItem).join("")}</ol></section>
<div class="ck-allhead"><h2>Alle Themen</h2></div>${mods.map((m) => `<details class="ck-mod" id="m-${m.id}"><summary><span class="ck-ic" aria-hidden="true">${esc(m.icon)}</span><span class="ck-mt">${esc(m.title)}</span><small>${m.items.length} Aufgaben</small></summary>${m.intro ? `<p class="ck-intro">${esc(m.intro)}</p>` : ""}<ul class="ck-list">${[...m.items].sort((a, b) => a.p - b.p).map(ckItem).join("")}</ul></details>`).join("")}`;
};
const ckForm = (val = "") => `<form class="check ck-form" id="ck-form"><label class="skip" for="ck-q">Branche oder Situation</label><input type="text" id="ck-q" list="ck-branches" placeholder="z. B. Maschinenbau, Arztpraxis, Online-Shop, Website" value="${esc(val)}" autocomplete="off"><button class="btn">Checkliste erstellen</button></form>
<datalist id="ck-branches">${BRANCHES.map((b) => `<option value="${esc(b.name)}">`).join("")}</datalist><p class="ck-result" id="ck-result" aria-live="polite"></p>`;
const branchGrid = `<ul class="ck-branches">${BRANCHES.map((b) => `<li><a href="/checkliste/${b.slug}" data-pick="${b.slug}">${esc(b.name)}</a></li>`).join("")}</ul>`;
const ckCount = (mods) => mods.reduce((s, m) => s + m.items.length, 0);
writeFileSync(OUT + "/checkliste/index.html", page({ path: "/checkliste/", title: "DSGVO-Checkliste erstellen: kostenlos für deine Branche, zum Abhaken", active: "checklist", scripts: ["checklist.js"],
  desc: `Branche eingeben, DSGVO-Checkliste erhalten: ${BRANCHES.length} Branchen von Maschinenbau bis Arztpraxis, ${ckCount(MODULES)} konkrete Aufgaben mit Gesetzesangabe. Fortschritt speichern, drucken, teilen.`,
  body: `<p class="crumbs"><a href="/">Start</a> / DSGVO-Checkliste</p><div class="article ck-page" id="ck" data-branch="">
<p class="pill"><span class="dot" aria-hidden="true"></span>Generator · ${BRANCHES.length} Branchen · ${ckCount(MODULES)} Aufgaben</p>
<h1>Deine DSGVO-Checkliste</h1><p class="lede">Gib ein, was du machst – „Maschinenbau“, „Physiotherapie-Praxis“, „Online-Shop“ oder „ich habe eine Website“. Du bekommst sofort eine Checkliste zum Abhaken, mit Gesetzesangabe und Erklärung zu jedem Punkt.</p>
${ckForm()}<h2 class="ck-or">Oder direkt eine Branche wählen</h2>${branchGrid}
<div id="ck-out" class="ck-out"></div>
<p class="muted">Die Grundpflichten gelten für jeden Betrieb. Danach siehst du zuerst deine nächsten 3 Schritte – alle weiteren Themen sind ordentlich zugeklappt. Lieber erst verstehen? <a href="/wissen/">DSGVO verstehen in 11 Kapiteln</a>.</p></div>${ckData}`,
  schema: [crumbs([["Start", "/"], ["DSGVO-Checkliste", "/checkliste/"]]), { "@context": "https://schema.org", "@type": "WebApplication", name: "DSGVO-Checklisten-Generator", url: SITE + "/checkliste/", applicationCategory: "BusinessApplication", operatingSystem: "Web", inLanguage: "de", offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" } }] }));
for (const br of BRANCHES) {
  const mods = MODULES.filter((m) => m.always || br.modules.includes(m.id));
  const path = `/checkliste/${br.slug}`;
  writeFileSync(`${OUT}/checkliste/${br.slug}.html`, page({ path, title: `DSGVO-Checkliste ${br.name}: ${ckCount(mods)} Punkte zum Abhaken (${STAND})`, active: "checklist", scripts: ["checklist.js"],
    desc: `DSGVO für ${br.name}: ${ckCount(mods)} konkrete Aufgaben in ${mods.length} Bereichen – von ${mods.slice(1, 4).map((m) => m.title).join(", ")} – mit Gesetzesangaben. Kostenlos abhaken, drucken, teilen.`,
    body: `<p class="crumbs"><a href="/">Start</a> / <a href="/checkliste/">DSGVO-Checkliste</a> / ${esc(br.name)}</p><div class="article ck-page" id="ck" data-branch="${br.slug}">
<h1>DSGVO-Checkliste: ${esc(br.name)}</h1>
<p class="lede">${ckCount(mods)} Aufgaben in ${mods.length} Bereichen, zugeschnitten auf ${esc(br.name)}. Starte mit den 3 dringendsten Schritten, hake ab, was erledigt ist – dein Fortschritt bleibt in deinem Browser gespeichert.</p>
<div id="ck-out" class="ck-out">${ckStatic(mods)}</div>
<h2>Andere Branche?</h2>${ckForm()}${branchGrid}
<p class="updated">Stand: ${STAND}. Orientierungshilfe, keine Rechtsberatung.</p></div>${ckData}`,
    schema: [crumbs([["Start", "/"], ["DSGVO-Checkliste", "/checkliste/"], [br.name, path]]),
      { "@context": "https://schema.org", "@type": "HowTo", name: `DSGVO umsetzen: ${br.name}`, inLanguage: "de", step: mods.flatMap((m) => m.items).map((i, n) => ({ "@type": "HowToStep", position: n + 1, name: i.t, text: [i.d, i.law].filter(Boolean).join(" ") || i.t })) }] }));
}

// ---------- Quellen: Gesetze und Urteile ----------
{
  const gl = (slugs) => slugs.map((sl) => GUIDES.find((g) => g.slug === sl)).filter(Boolean).map((g) => `<a href="/ratgeber/${g.slug}">${esc(g.title)}</a>`).join(" · ");
  const ext = (url, t) => (url ? `<a href="${url}" rel="noopener" target="_blank">${t}</a>` : t);
  mkdirSync(OUT + "/quellen", { recursive: true });
  writeFileSync(OUT + "/quellen/index.html", page({ path: "/quellen/", title: "Gesetze und Urteile zu Cookies, Tracking und Impressum (Stand " + STAND + ")", active: "sources",
    desc: "Die Rechtsgrundlagen hinter dem DSGVO-Check: § 25 TDDDG, Art. 13 DSGVO, § 5 DDG, KI-VO, BFSG und die wichtigsten Urteile von Planet49 bis VG Hannover – mit Links zur amtlichen Quelle.",
    body: `<p class="crumbs"><a href="/">Start</a> / Quellen</p><article class="article"><h1>Gesetze und Urteile hinter dem Check</h1>
<p class="lede">Jede Prüfung im Schnellcheck beruht auf einer konkreten Vorschrift oder Entscheidung. Hier steht, was sie sagt, welche Prüfung darauf aufbaut, und wo du den Originaltext findest.</p>
<h2 id="gesetze">Gesetze und Verordnungen</h2>
${LAWS.map((l) => `<section class="src" id="${l.id}"><h3>${ext(l.url, esc(l.name))} <small>${esc(l.full)}</small></h3><p>${esc(l.says)}</p><p class="muted"><b>Im Check:</b> ${esc(l.check)}${l.guides?.length ? " Ratgeber: " + gl(l.guides) : ""}</p></section>`).join("")}
<h2 id="urteile">Urteile</h2>
<div class="scroll"><table><thead><tr><th scope="col">Gericht, Datum</th><th scope="col">Aktenzeichen</th><th scope="col">Kernaussage</th></tr></thead><tbody>
${RULINGS.map((r) => `<tr id="${r.id}"><td>${esc(r.court)}, ${esc(r.date)}<br><small>„${esc(r.name)}“</small></td><td>${ext(r.url, esc(r.az))}</td><td>${esc(r.says)}${r.guides?.length ? "<br><small>" + gl(r.guides) + "</small>" : ""}</td></tr>`).join("")}
</tbody></table></div>
<p>Wie oft diese Regeln in der Praxis verletzt werden, zeigt unsere ${HAS_STUDY ? '<a href="/studie/">Studie mit eigenen Messdaten</a>' : "Studie"}.</p>
${cta()}<p class="updated">Stand: ${STAND}. Allgemeine Information, keine Rechtsberatung.</p></article>`,
    schema: [crumbs([["Start", "/"], ["Quellen", "/quellen/"]]), { "@context": "https://schema.org", "@type": "ItemList", name: "Rechtsgrundlagen und Urteile zum Website-Datenschutz", itemListElement: [...LAWS.map((l) => ({ "@type": "Legislation", name: l.name, alternateName: l.full, url: l.url, abstract: l.says })), ...RULINGS.map((r) => ({ "@type": "Legislation", name: `${r.court}, ${r.date}, ${r.az}`, alternateName: r.name, abstract: r.says, ...(r.url ? { url: r.url } : {}) }))].map((item, i) => ({ "@type": "ListItem", position: i + 1, item })) }] }));
}

// ---------- Studie (eigene Messdaten) ----------
const PUBLISHER = cfg.operator?.name ? { "@type": "Organization", name: "DSGVO-Schnellcheck", url: SITE + "/", founder: { "@type": "Person", name: cfg.operator.name } } : { "@type": "Organization", name: "DSGVO-Schnellcheck", url: SITE + "/" };
let study = null;
if (existsSync("study/results.json")) {
  const R = JSON.parse(readFileSync("study/results.json", "utf8"));
  study = { R, ...studyPage({ R, esc, cta, SITE, publisher: PUBLISHER }) };
  mkdirSync(OUT + "/studie", { recursive: true });
  writeFileSync(OUT + "/studie/index.html", page({ path: "/studie/", title: "DSGVO-Studie " + new Date(R.measuredTo).getFullYear() + ": Tracker vor der Einwilligung auf deutschen Websites", desc: study.desc, active: "study",
    body: study.body.replaceAll("{{SERVICE_COUNT}}", String(SERVICES.length)), schema: [crumbs([["Start", "/"], ["Studie", "/studie/"]]), ...study.schema] }));
  writeFileSync(OUT + "/studie/daten.csv", studyCsv(R));
  writeFileSync(OUT + "/studie/ergebnisse.json", JSON.stringify({ ...R, license: "CC BY 4.0", source: SITE + "/studie/" }, null, 1));
}

// ---------- Startseite ----------
const navGuides = GUIDES.map((g) => `<li><a href="/ratgeber/${g.slug}">${esc(g.title)}</a></li>`).join("");
const clientCfg = { offer: cfg.offer, partners: cfg.partners, leads: LEADS };
writeFileSync(`${OUT}/index.html`, readFileSync("src/index.html", "utf8")
  .replaceAll("{{SITE}}", SITE).replaceAll("{{VERSION}}", VERSION).replaceAll("{{SERVICE_COUNT}}", String(SERVICES.length))
  .replace("{{NAV_GUIDES}}", navGuides).replace("{{STUDY}}", study ? `<section class="teaser"><p class="pill"><span class="dot" aria-hidden="true"></span>Eigene Studie · ${study.R.all.measured} Websites gemessen</p><h2>Was wir auf deutschen Websites gemessen haben</h2><ul class="keyfacts">${study.key.slice(0, 3).map((k) => `<li>${esc(k)}</li>`).join("")}</ul><p><a class="btn quiet" href="/studie/">Zur Studie mit Methodik und Daten</a></p></section>` : "")
  .replace("{{ORG_SCHEMA}}", JSON.stringify([{ "@context": "https://schema.org", ...PUBLISHER, logo: SITE + "/favicon.svg" }, { "@context": "https://schema.org", "@type": "WebSite", name: "DSGVO-Schnellcheck", url: SITE + "/", inLanguage: "de" }]).replace(/</g, "\\u003c")).replace("{{HEADER}}", header("home")).replace("{{FOOTER}}", footer)
  .replace("{{CONFIG}}", JSON.stringify(clientCfg).replace(/</g, "\\u003c")));

// ---------- Preise, Agenturen, Vormerken ----------
{
  const soon = PLANS.filter((p) => p.status === "soon");
  const leadForm = (preset = "monitoring") => `<section class="lead" id="vormerken" aria-labelledby="lf-h"><h2 id="lf-h">Jetzt vormerken</h2>
<p>Die Pakete starten in Kürze. Trag dich ein – wir schreiben dir genau einmal, sobald dein Paket buchbar ist. Kein Newsletter, keine Weitergabe.</p>
<form class="lead-form" id="lead-form" data-preset="${preset}" novalidate><fieldset${LEADS ? "" : " disabled"}><legend class="skip">Vormerken</legend>
<div class="lf-row"><label for="lf-plan">Paket</label><select id="lf-plan" name="plan">${soon.map((p) => `<option value="${p.id}"${p.id === preset ? " selected" : ""}>${esc(p.name)} – ${esc(p.price)} ${esc(p.unit)}</option>`).join("")}</select></div>
<div class="lf-row"><label for="lf-email">E-Mail</label><input type="email" id="lf-email" name="email" required autocomplete="email" maxlength="254"></div>
<div class="lf-row"><label for="lf-site">Deine Domain <small>(optional)</small></label><input type="text" id="lf-site" name="site" placeholder="deine-domain.de" maxlength="200" autocomplete="url" spellcheck="false"></div>
<div class="lf-row" id="lf-dom"${preset === "agentur" ? "" : " hidden"}><label for="lf-domains">Wie viele Kunden-Domains betreust du? <small>(optional)</small></label><input type="number" id="lf-domains" name="domains" min="1" max="10000" inputmode="numeric"></div>
<div class="hp" aria-hidden="true"><label for="lf-hp">Bitte leer lassen</label><input type="text" id="lf-hp" name="website_url" tabindex="-1" autocomplete="off"></div>
<label class="lf-consent"><input type="checkbox" id="lf-consent" required> <span>Ihr dürft mir einmalig per E-Mail Bescheid geben, wenn das Paket startet. Danach wird mein Eintrag gelöscht. Mehr dazu in der <a href="/datenschutz#vormerken">Datenschutzerklärung</a>.</span></label>
<button class="btn" type="submit">Vormerken</button></fieldset>
<p class="lf-msg" id="lf-msg" role="status" aria-live="polite">${LEADS ? "" : "Vormerken wird in Kürze freigeschaltet."}</p></form></section>`;
  const card = (p) => `<article class="plan${p.featured ? " featured" : ""}" id="paket-${p.id}">${p.featured ? '<p class="plan-tag">Empfohlen</p>' : ""}<h3>${esc(p.name)}</h3><p class="plan-for">${esc(p.for)}</p>
<p class="plan-price"><b>${esc(p.price)}</b> <span>${esc(p.unit)}</span></p><ul>${p.features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
${p.status === "now" ? `<a class="btn quiet" href="${p.cta[1]}">${esc(p.cta[0])}</a>` : `<a class="btn${p.featured ? "" : " quiet"}" href="?paket=${p.id}#vormerken" data-plan="${p.id}">Vormerken</a><p class="plan-soon">Start in Kürze</p>`}</article>`;
  const ALERTS = [
    ["Plugin-Update", "Ein Update deines Shop- oder Seitenbaukastens lädt plötzlich Google Fonts wieder von Google-Servern."],
    ["Neues Marketing-Tool", "Jemand im Team bindet den Meta-Pixel ein – und er feuert schon vor der Einwilligung."],
    ["Cookie-Banner kaputt", "Nach einem Update des Consent-Tools funktioniert „Ablehnen“ nicht mehr, Tracker laden trotzdem."],
    ["Rechtstexte veraltet", "Ein neuer Dienst lädt, steht aber nicht in der Datenschutzerklärung."],
  ];
  mkdirSync(OUT + "/preise", { recursive: true });
  writeFileSync(OUT + "/preise/index.html", page({ path: "/preise/", title: "Preise: DSGVO-Monitoring für deine Website ab 24 € im Monat", noindex: !LEADS, active: "pricing", scripts: ["lead.js"],
    desc: "Kostenloser Schnellcheck, ausführlicher Check mit PDF-Bericht und wöchentliches DSGVO-Monitoring im echten Browser – für Unternehmen und Agenturen. Jetzt vormerken.",
    body: `<p class="crumbs"><a href="/">Start</a> / Preise</p><div class="hub pricing">
<h1>Datenschutz auf deiner Website – dauerhaft im Blick</h1>
<p class="lede">Websites ändern sich jede Woche: Updates, neue Plugins, neue Marketing-Tools. Der Schnellcheck misst, was deine Seite wirklich lädt – einmal kostenlos oder jede Woche automatisch, mit Alarm, wenn etwas kippt.</p>
<div class="plans">${PLANS.map(card).join("")}</div>
<p class="muted">Angebot für Unternehmen, Selbstständige und Agenturen. Alle Preise netto zuzüglich Umsatzsteuer. Technische Prüfung, keine Rechtsberatung.</p>
<h2>Wofür das Monitoring Alarm schlägt</h2><p>Typische Fälle aus unseren Messungen – alle passieren, ohne dass es jemand merkt:</p>
<ul class="alerts">${ALERTS.map(([t, d]) => `<li><b>${esc(t)}</b><span>${esc(d)}</span></li>`).join("")}</ul>
${HAS_STUDY ? `<p>Wie oft das vorkommt, zeigt unsere <a href="/studie/">Studie mit über 100 gemessenen Websites</a>.</p>` : ""}
${leadForm("monitoring")}
<h2>Häufige Fragen</h2>${PRICING_FAQ.map(([q, a]) => `<details class="faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}
<p>Du betreust viele Websites? <a href="/agenturen/">So funktioniert das Agenturpaket</a>.</p></div>`,
    schema: [crumbs([["Start", "/"], ["Preise", "/preise/"]]), faq(PRICING_FAQ),
      { "@context": "https://schema.org", "@type": "Service", name: "DSGVO-Monitoring für Websites", serviceType: "Technische Datenschutzprüfung von Websites", areaServed: "DE", provider: { "@type": "Organization", name: "DSGVO-Schnellcheck", url: SITE + "/" },
        hasOfferCatalog: { "@type": "OfferCatalog", name: "Pakete", itemListElement: PLANS.map((p) => ({ "@type": "Offer", name: p.name, description: p.features.join("; "), price: (p.price.match(/\d+/) || ["0"])[0], priceCurrency: "EUR", availability: p.status === "now" ? "https://schema.org/InStock" : "https://schema.org/PreOrder" })) } }] }));

  const AG_FAQ = [
    ["Sehen meine Kunden, dass der Bericht von euch kommt?", "Im Agenturpaket nicht: Die PDF-Berichte tragen dein Logo und deinen Namen. Schon heute kannst du im kostenlosen Bericht unter „Bericht für“ den Kundennamen eintragen und ihn als PDF speichern."],
    ["Wie viele Domains sind enthalten?", "Bis zu 25 Kunden-Domains. Betreust du mehr, sag uns beim Vormerken die Anzahl – wir machen dir ein Angebot."],
    ["Wie oft wird gemessen?", "Jede Domain einmal pro Woche im echten Browser, mit Ablehnen- und Akzeptieren-Test. Zusätzlich jederzeit von Hand, zum Beispiel direkt nach einem Update."],
    ["Ersetzt das den Datenschutzbeauftragten oder Anwalt?", "Nein. Es ist eine technische Messung mit Beweisen. Sie zeigt dir und deinen Kunden, wo es hakt – die rechtliche Bewertung bleibt bei Fachleuten."],
  ];
  mkdirSync(OUT + "/agenturen", { recursive: true });
  writeFileSync(OUT + "/agenturen/index.html", page({ path: "/agenturen/", title: "DSGVO-Monitoring für Webagenturen: alle Kundenseiten im Blick", noindex: !LEADS, active: "pricing", scripts: ["lead.js"],
    desc: "Für Webagenturen: Alle Kunden-Websites wöchentlich im echten Browser auf Tracker, Cookie-Banner und Rechtstexte prüfen. Ampel-Übersicht, Alarm pro Kunde, PDF-Berichte mit deinem Logo.",
    body: `<p class="crumbs"><a href="/">Start</a> / <a href="/preise/">Preise</a> / Für Agenturen</p><div class="hub pricing">
<h1>Alle Kundenseiten im Blick – bevor der Kunde anruft</h1>
<p class="lede">Ein Plugin-Update beim Kunden, und plötzlich lädt der Meta-Pixel vor der Einwilligung. Mit dem Agenturpaket misst der Schnellcheck jede Kundenseite jede Woche im echten Browser und meldet dir, was sich verschlechtert hat.</p>
<div class="ag-grid">
<section><h2>Was du bekommst</h2><ul class="checks">${PLANS.find((p) => p.id === "agentur").features.map((f) => `<li>${esc(f)}</li>`).join("")}<li>Live-Aufzeichnung jedes Laufs – ideal, um Kunden zu zeigen, was passiert</li></ul>
<p class="plan-price"><b>${esc(PLANS.find((p) => p.id === "agentur").price)}</b> <span>pro Monat, netto</span></p><p><a class="btn" href="#vormerken" data-plan="agentur">Agenturpaket vormerken</a></p></section>
<section><h2>So läuft es ab</h2><ol class="steps"><li><b>Domains hinterlegen</b> – einmal alle Kundenseiten eintragen.</li><li><b>Jede Woche messen</b> – im echten Browser, mit Ablehnen- und Akzeptieren-Test.</li><li><b>Ampel prüfen</b> – eine Übersicht, alle Kunden, sortiert nach Handlungsbedarf.</li><li><b>Alarm bekommen</b> – sobald ein neuer Tracker auftaucht oder die Note fällt.</li><li><b>Bericht schicken</b> – PDF mit deinem Logo, als Nachweis für deine Arbeit.</li></ol></section>
</div>
<h2>Heute schon kostenlos nutzbar</h2>
<ul class="checks"><li><a href="/">Jede Kundenseite prüfen</a> und den Link zum Bericht weitergeben</li><li>Unter „Bericht für“ den Kundennamen eintragen und als PDF speichern</li><li>Die Aufzeichnung „Agent in Aktion“ im Kundengespräch zeigen</li><li>Für jede Branche eine <a href="/checkliste/">DSGVO-Checkliste</a> zum Abarbeiten mitgeben</li></ul>
${leadForm("agentur")}
<h2>Häufige Fragen</h2>${AG_FAQ.map(([q, a]) => `<details class="faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}
</div>`,
    schema: [crumbs([["Start", "/"], ["Preise", "/preise/"], ["Für Agenturen", "/agenturen/"]]), faq(AG_FAQ)] }));
}

// ---------- Kontakt und Admin ----------
{
  mkdirSync(OUT + "/kontakt", { recursive: true });
  writeFileSync(OUT + "/kontakt/index.html", page({ path: "/kontakt/", title: "Kontakt: Fragen zum DSGVO-Schnellcheck", noindex: !LEADS, scripts: ["lead.js"],
    desc: "Frage zum Check, Fehler im Bericht oder Interesse an Monitoring und Agenturpaket? Schreib uns über das Kontaktformular.",
    body: `<p class="crumbs"><a href="/">Start</a> / Kontakt</p><div class="article">
<h1>Kontakt</h1><p class="lede">Frage zum Check, ein Fund, der nicht stimmt, oder Interesse an einem Paket? Schreib uns – wir antworten per E-Mail, in der Regel innerhalb von zwei Werktagen.</p>
<section class="lead"><form class="lead-form" id="contact-form" novalidate><fieldset${LEADS ? "" : " disabled"}><legend class="skip">Kontaktformular</legend>
<div class="lf-row"><label for="cf-topic">Worum geht es?</label><select id="cf-topic" name="topic">${TOPICS.map((t) => `<option>${esc(t)}</option>`).join("")}</select></div>
<div class="lf-row"><label for="cf-name">Name <small>(optional)</small></label><input type="text" id="cf-name" name="name" maxlength="100" autocomplete="name"></div>
<div class="lf-row"><label for="cf-email">E-Mail für die Antwort</label><input type="email" id="cf-email" name="email" required maxlength="254" autocomplete="email"></div>
<div class="lf-row"><label for="cf-text">Nachricht</label><textarea id="cf-text" name="text" required minlength="10" maxlength="4000" rows="7"></textarea><small class="lf-count" id="cf-count" aria-live="off">0 / 4000</small></div>
<div class="hp" aria-hidden="true"><label for="cf-hp">Bitte leer lassen</label><input type="text" id="cf-hp" name="website_url" tabindex="-1" autocomplete="off"></div>
<p class="muted">Wir nutzen deine Angaben nur, um deine Anfrage zu beantworten, und löschen sie nach spätestens 6 Monaten. Mehr in der <a href="/datenschutz#kontakt">Datenschutzerklärung</a>.</p>
<button class="btn" type="submit">Nachricht senden</button></fieldset>
<p class="lf-msg" id="cf-msg" role="status" aria-live="polite"></p></form></section>
<p>Lieber per E-Mail? ${op0.email ? `<a href="mailto:${esc(op0.email)}">${esc(op0.email)}</a>` : "Die Adresse steht im <a href=\"/impressum\">Impressum</a>"}.</p></div>`,
    schema: [crumbs([["Start", "/"], ["Kontakt", "/kontakt/"]])] }));
  mkdirSync(OUT + "/admin", { recursive: true });
  writeFileSync(OUT + "/admin/index.html", page({ path: "/admin/", title: "Verwaltung", desc: "Vormerkungen und Kontaktanfragen.", noindex: true, scripts: ["admin.js"],
    body: `<div class="article admin"><h1>Verwaltung</h1><p class="lede">Vormerkungen und Kontaktanfragen. Der Schlüssel bleibt nur in diesem Browser-Tab gespeichert.</p>
<form class="lead-form admin-login" id="admin-login"><div class="lf-row"><label for="ad-key">Admin-Schlüssel</label><input type="password" id="ad-key" autocomplete="current-password" required></div><button class="btn" type="submit">Anzeigen</button><p class="lf-msg" id="ad-msg" role="status" aria-live="polite"></p></form>
<div id="ad-out"></div></div>` }));
}

// ---------- Eigene Rechtstexte (Vorlagen) ----------
const op = cfg.operator || {};
const filled = op.name && op.address && op.email;
const ph = (v, label) => (v ? esc(v) : `<mark>[${label} eintragen]</mark>`);
writeFileSync(`${OUT}/impressum.html`, page({ path: "/impressum", title: "Impressum", desc: "Impressum des DSGVO-Schnellchecks.", noindex: !filled, body: `<article class="article"><h1>Impressum</h1>
<p>Angaben gemäß § 5 DDG</p><p>${ph(op.name, "Name")}<br>${ph(op.address, "Straße, PLZ Ort").replaceAll(", ", "<br>")}</p>
<p>E-Mail: ${ph(op.email, "E-Mail")}${op.phone ? `<br>Telefon: ${esc(op.phone)}` : ""}</p>${op.vat ? `<p>Umsatzsteuer-ID: ${esc(op.vat)}</p>` : ""}
${filled ? `<p>Kontaktformular: <a href="/kontakt/">${esc(SITE.replace(/^https?:\/\//, ""))}/kontakt/</a></p>` : ""}
<p>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV: ${ph(op.name, "Name")}</p></article>` }));
writeFileSync(`${OUT}/datenschutz.html`, page({ path: "/datenschutz", title: "Datenschutzerklärung", desc: "Wie der DSGVO-Schnellcheck mit Daten umgeht.", noindex: !filled, body: `<article class="article"><h1>Datenschutzerklärung</h1>
${filled ? "" : `<p class="notice">Vorlage – bitte vor dem Livegang prüfen und an deine tatsächliche Einrichtung anpassen.</p>`}
<h2>Verantwortlicher</h2><p>${ph(op.name, "Name")}, ${ph(op.address, "Anschrift")}, ${ph(op.email, "E-Mail")}</p>
<h2>Kein Tracking</h2><p>Diese Website setzt keine Cookies, nutzt keine Analyse- oder Werbedienste und lädt keine Inhalte von Drittanbietern. Schriften liegen auf unserem Server. Im lokalen Speicher deines Browsers merken wir uns nur, welche Befunde du als erledigt markiert hast und welchen Namen du für „Bericht für“ eingegeben hast; diese Daten verlassen deinen Browser nicht.</p>
<h2>Hosting und Server-Logs</h2><p>Die Website wird bei ${ph(op.hoster, "Hoster, z. B. Netlify, Inc., USA")} betrieben. Beim Aufruf verarbeitet der Hoster technisch notwendige Daten wie IP-Adresse, Zeitpunkt und aufgerufene Adresse, um die Seite auszuliefern und abzusichern (Art. 6 Abs. 1 lit. f DSGVO). ${ph(op.hosterTransfer, "Grundlage der Drittlandübermittlung, z. B. DPF-Zertifizierung oder Standardvertragsklauseln")}.</p>
<h2>Durchführung des Checks</h2><p>Wenn du eine Domain prüfen lässt, öffnet ein Browser-Dienst (${ph(op.browserService, "z. B. Browserless, Region Amsterdam, oder eigener Server")}) die angegebene Website. Gespeichert werden die geprüfte Adresse, das Prüfergebnis und ein Screenshot der Startseite – für ${ph(op.retentionDays || "30", "Anzahl")} Tage, damit du den Bericht per Link abrufen kannst. Für die Live-Ansicht „Agent in Aktion“ speichern wir außerdem bis zu 32 Bildschirmfotos der geprüften Seiten (Startseite, Cookie-Banner, Impressum, Datenschutzerklärung) für 2 Tage; sie zeigen nur, was jeder Besucher öffentlich sieht. Speicherort: ${ph(op.storage, "z. B. Netlify Blobs, Region Frankfurt")}.</p>
<p>Zur Missbrauchsabwehr zählen wir Prüfungen pro Anschluss und Stunde. Dafür wird deine IP-Adresse zusammen mit einem geheimen Wert gehasht; der Hash wird nach spätestens einem Tag gelöscht, die IP-Adresse selbst wird nicht gespeichert (Art. 6 Abs. 1 lit. f DSGVO).</p>
<h2 id="kontakt">Kontaktformular</h2><p>Wenn du uns über das Kontaktformular schreibst, speichern wir dein Anliegen, deine E-Mail-Adresse, optional deinen Namen, deine Nachricht und den Zeitpunkt, um deine Anfrage zu beantworten. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO, wenn deine Anfrage auf einen Vertrag zielt, sonst unser berechtigtes Interesse, Anfragen zu beantworten (Art. 6 Abs. 1 lit. f DSGVO). Speicherort: ${ph(op.storage, "z. B. Netlify Blobs, Region Frankfurt")}. Wir löschen Anfragen nach spätestens 6 Monaten, sofern keine gesetzliche Aufbewahrungspflicht besteht. Gegen Missbrauch gilt dieselbe Begrenzung pro Anschluss wie beim Vormerken.</p>
<h2 id="vormerken">Vormerken für Pakete</h2><p>Wenn du dich für ein Paket vormerkst, speichern wir deine E-Mail-Adresse, das gewünschte Paket und – falls angegeben – deine Domain und die Zahl deiner Kunden-Domains, zusammen mit dem Zeitpunkt. Zweck: dich einmalig zu informieren, wenn das Paket buchbar ist. Rechtsgrundlage ist deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO), die du jederzeit per E-Mail an ${ph(op.email, "E-Mail")} widerrufen kannst. Speicherort: ${ph(op.storage, "z. B. Netlify Blobs, Region Frankfurt")}. Wir löschen den Eintrag nach der Startnachricht, spätestens nach 12 Monaten. Zum Schutz vor Missbrauch zählen wir Anfragen pro Anschluss und Stunde über einen Hash der IP-Adresse, der nach spätestens einem Tag gelöscht wird.</p>
<h2>Deine Rechte</h2><p>Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch (Art. 15–21 DSGVO) sowie das Recht auf Beschwerde bei einer Datenschutz-Aufsichtsbehörde (Art. 77 DSGVO). Speicherdauer: siehe oben.</p>
<p class="updated">Stand: ${STAND}</p></article>` }));
if (!filled) console.warn("⚠  src/config.json → operator ist leer: Impressum und Datenschutzerklärung sind Vorlagen (noindex). Vor dem Livegang ausfüllen!");

writeFileSync(`${OUT}/404.html`, page({ path: "/404", title: "Seite nicht gefunden", desc: "Diese Seite gibt es nicht.", noindex: true, body: `<h1>Diese Seite gibt es nicht</h1><p>Vielleicht hilft die Startseite weiter – oder prüf direkt deine Website:</p>${cta("Website prüfen")}` }));

// ---------- Sitemap & robots ----------
const urls = ["/", ...(LEADS ? ["/preise/", "/agenturen/", "/kontakt/"] : []), "/checkliste/", ...BRANCHES.map((x) => `/checkliste/${x.slug}`), "/wissen/", ...WISSEN.map((w) => `/wissen/${w.slug}`), ...(study ? ["/studie/"] : []), "/quellen/", "/ratgeber/", "/dienste/", ...GUIDES.map((g) => `/ratgeber/${g.slug}`), ...SERVICES.map((s) => `/dienste/${s.id}`)];
writeFileSync(`${OUT}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${SITE}${u}</loc><lastmod>${TODAY}</lastmod></url>`).join("")}</urlset>\n`);
// llms.txt: kompakte Übersicht für KI-Assistenten (https://llmstxt.org)
writeFileSync(`${OUT}/llms.txt`, `# DSGVO-Schnellcheck

> Kostenloser technischer DSGVO-Check für Websites im echten Browser: misst, welche Dienste vor der Einwilligung laden, testet „Ablehnen“ und „Akzeptieren“ im Cookie-Banner, liest Impressum und Datenschutzerklärung und prüft Barrierefreiheit nach WCAG 2.2. Keine Cookies, kein Tracking. Keine Rechtsberatung.
${study ? `
## Eigene Studie (${study.R.measuredTo})

${study.key.map((k) => "- " + k).join("\n")}
- Methodik, Grenzen und Daten (CSV, JSON, CC BY 4.0): ${SITE}/studie/
` : ""}
## DSGVO-Checkliste nach Branche

- [Checklisten-Generator](${SITE}/checkliste/): Branche eingeben, Checkliste zum Abhaken erhalten.
${BRANCHES.map((x) => `- [DSGVO-Checkliste ${x.name}](${SITE}/checkliste/${x.slug})`).join("\n")}

## DSGVO verstehen (Grundkurs)

${WISSEN.map((w) => `- [${w.title}](${SITE}/wissen/${w.slug}): ${w.desc}`).join("\n")}

## Rechtsgrundlagen

- [Gesetze und Urteile hinter dem Check](${SITE}/quellen/): ${LAWS.map((l) => l.name).join(", ")}; ${RULINGS.map((r) => `${r.court} ${r.az}`).join(", ")}

## Werkzeug

- [Website prüfen](${SITE}/): Domain eingeben, Bericht mit Note, Beweisen aus der Messung und Code zum Beheben.
- [Beispielbericht](${SITE}/?demo)

## Ratgeber

${GUIDES.map((g) => `- [${g.title}](${SITE}/ratgeber/${g.slug}): ${g.desc}`).join("\n")}

## Dienste (${SERVICES.length})

${SERVICES.map((s) => `- [${s.name}](${SITE}/dienste/${s.id}): ${s.vendor}, ${s.region}, Einwilligung: ${LEVEL[s.level][0]}`).join("\n")}
`);
writeFileSync(`${OUT}/robots.txt`, `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin/\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`✓ Build: ${urls.length} Seiten in der Sitemap (${SERVICES.length} Dienste, ${GUIDES.length} Ratgeber), Basis-URL ${SITE}`);
