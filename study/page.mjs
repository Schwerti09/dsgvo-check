// Studienseite aus study/results.json erzeugen (wird von build.mjs aufgerufen).
const fmtP = (v) => (v == null ? "–" : String(v).replace(".", ",") + " %");
const dDE = (iso) => (iso ? new Date(iso + "T12:00:00Z").toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" }) : "");

// Zeilen für Vergleichstabelle und CSV: [Schlüssel, Bezeichnung, Bereich]
export const ROWS = [
  ["preConsentCritical", "Einwilligungspflichtige Dienste oder Tracking-Cookies vor der Einwilligung", "Einwilligung"],
  ["preConsentAny", "Mindestens ein Drittdienst mit Einwilligungsfrage vor der Einwilligung", "Einwilligung"],
  ["googleFontsPre", "Google Fonts vom Google-Server geladen", "Einwilligung"],
  ["trackingCookiesPre", "Tracking-Cookies vor der Einwilligung", "Einwilligung"],
  ["consentModeAdvanced", "Google Consent Mode sendet vor der Einwilligung", "Einwilligung"],
  ["bannerFound", "Cookie-Banner erkannt", "Banner"],
  ["rejectFirstLayer", "„Ablehnen“ auf der ersten Ebene (von Seiten mit Banner)", "Banner"],
  ["rejectOnlyLayer2", "Ablehnen nur über „Einstellungen“ (von Seiten mit Banner)", "Banner"],
  ["rejectNudge", "„Ablehnen“ deutlich unauffälliger gestaltet (von Seiten mit Banner)", "Banner"],
  ["prechecked", "Vorausgewählte Häkchen (von Seiten mit Banner)", "Banner"],
  ["trackersAfterReject", "Tracker laufen nach „Ablehnen“ weiter (von getesteten Seiten)", "Banner"],
  ["impOk", "Impressum mit E-Mail und Anschrift gefunden", "Rechtstexte"],
  ["impIncomplete", "Impressum möglicherweise unvollständig", "Rechtstexte"],
  ["dseServicesMissing", "Gemessener Dienst fehlt in der Datenschutzerklärung (von erkannten Erklärungen)", "Rechtstexte"],
  ["legalUnread", "Rechtstext durch Bot-Schutz nicht lesbar", "Rechtstexte"],
  ["dseTransfer", "Drittlandübermittlung nicht erläutert (von erkannten Erklärungen)", "Rechtstexte"],
  ["outdatedLaw", "Veraltete Gesetzesnamen (TMG, TTDSG, RStV, Privacy Shield)", "Rechtstexte"],
  ["odrLink", "Hinweis auf die abgeschaltete OS-Plattform", "Rechtstexte"],
  ["a11ySerious", "Schwere Barrieren auf der Startseite (automatischer WCAG-2.2-Test)", "Barrierefreiheit"],
  ["noCsp", "Keine Content-Security-Policy", "Sicherheit"],
];

export function studyCsv(R) {
  const segs = Object.entries(R.segments);
  const head = ["kennzahl", "bereich", ...segs.flatMap(([k]) => [`${k}_anteil_prozent`, `${k}_anzahl`, `${k}_basis`]), "gesamt_anteil_prozent", "gesamt_anzahl", "gesamt_basis"];
  const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
  const lines = ROWS.map(([key, label, area]) => [q(label), q(area), ...segs.flatMap(([, s]) => [s[key]?.pct ?? "", s[key]?.n ?? "", s[key]?.of ?? ""]), R.all[key]?.pct ?? "", R.all[key]?.n ?? "", R.all[key]?.of ?? ""].join(","));
  const svc = R.all.topPre.map((x) => [q("Vor Einwilligung geladen: " + x.name), q("Dienste"), ...segs.flatMap(([, s]) => { const y = s.topPre.find((z) => z.id === x.id); return [y?.pct ?? 0, y?.n ?? 0, s.measured]; }), x.pct, x.n, R.all.measured].join(","));
  return "﻿" + [head.join(","), ...lines, ...svc].join("\n") + "\n";
}

export function studyPage({ R, esc, cta, SITE, publisher }) {
  const A = R.all, segs = Object.entries(R.segments);
  const period = R.measuredFrom === R.measuredTo ? dDE(R.measuredTo) : `${dDE(R.measuredFrom)} bis ${dDE(R.measuredTo)}`;
  const month = new Date(R.measuredTo + "T12:00:00Z").toLocaleDateString("de-DE", { month: "long", year: "numeric" });
  const bars = (items) => `<div class="bars">${items.map(({ label, pct, n, of, note }) =>
    `<div class="bar-row" tabindex="0" title="${esc(label)}: ${fmtP(pct)} (${n} von ${of})"><span class="bl">${esc(label)}${note ? ` <small>${esc(note)}</small>` : ""}</span><span class="bt"><i style="width:${Math.max(pct || 0, 0.6)}%"></i></span><b>${fmtP(pct)}</b></div>`).join("")}</div>`;
  const m = (key, label, note) => ({ label, note, ...A[key] });
  const tiles = [
    [A.preConsentCritical.pct, "laden einwilligungspflichtige Dienste oder Tracking-Cookies, bevor jemand zustimmt"],
    [A.trackersAfterReject.pct, "der getesteten Seiten senden nach „Ablehnen“ weiter Daten an Tracker"],
    [A.dseServicesMissing.pct, "der erkannten Datenschutzerklärungen fehlt mindestens ein gemessener Dienst"],
    [A.a11ySerious.pct, "haben schwere, automatisch erkennbare Barrieren auf der Startseite"],
  ];
  const key = [
    `${fmtP(A.preConsentCritical.pct)} der ${A.measured} gemessenen Websites laden einwilligungspflichtige Dienste oder setzen Tracking-Cookies, bevor Besucher im Cookie-Banner entschieden haben.`,
    `Bei ${fmtP(A.trackersAfterReject.pct)} der Seiten, auf denen sich „Ablehnen“ automatisch klicken ließ, liefen danach weiter Tracker (${A.trackersAfterReject.n} von ${A.trackersAfterReject.of}).`,
    `${fmtP(A.rejectFirstLayer.pct)} der Seiten mit Cookie-Banner bieten „Ablehnen“ direkt auf der ersten Ebene an; bei ${fmtP(A.rejectOnlyLayer2.pct)} geht Ablehnen nur über die Einstellungen.`,
    A.topPre[0] ? `Häufigster Dienst vor der Einwilligung ist ${A.topPre[0].name} (${fmtP(A.topPre[0].pct)} der Seiten)${A.topPre[1] ? `, gefolgt von ${A.topPre[1].name} (${fmtP(A.topPre[1].pct)})` : ""}.` : "",
    `${fmtP(A.dseServicesMissing.pct)} der ausgewerteten Datenschutzerklärungen erwähnen mindestens einen tatsächlich gemessenen Dienst nicht (${A.dseServicesMissing.n} von ${A.dseServicesMissing.of}).`,
    `${fmtP(A.a11ySerious.pct)} der Startseiten zeigen im automatischen Test nach WCAG 2.2 schwere Barrieren (Median: ${A.a11yMedianViolations ?? "–"} Regelverstöße je Seite).`,
  ].filter(Boolean);
  const cite = `DSGVO-Schnellcheck (${month}): ${R.title}. ${SITE}/studie/`;

  const body = `<p class="crumbs"><a href="/">Start</a> / Studie</p>
<article class="article study">
<p class="pill"><span class="dot" aria-hidden="true"></span>Eigene Messung · ${A.measured} Websites · ${esc(month)}</p>
<h1>${esc(R.title)}</h1>
<p class="lede">Wir haben die Websites ${segs.map(([, s]) => `der ${esc(s.short)}`).join(" und ")} mit unserem Schnellcheck im echten Browser geöffnet, „Ablehnen“ und „Akzeptieren“ geklickt und jede Anfrage protokolliert. Ergebnis: Selbst große Organisationen mit Datenschutz-Abteilung bekommen die Einwilligung oft nicht sauber hin.</p>

<ul class="stats study-tiles" aria-label="Kernergebnisse">${tiles.map(([v, t]) => `<li class="stat"><b>${fmtP(v)}</b><span>${esc(t)}</span></li>`).join("")}</ul>

<h2 id="kernergebnisse">Die Ergebnisse in Kürze</h2>
<ul class="keyfacts">${key.map((k) => `<li>${esc(k)}</li>`).join("")}</ul>

<h2 id="vor-einwilligung">Was vor der Einwilligung lädt</h2>
<p>Anteil der ${A.measured} gemessenen Websites, die den Dienst beim ersten Aufruf – vor jeder Entscheidung im Banner – kontaktieren. Datenschutzfreundliche Dienste ohne Einwilligungsfrage sind nicht mitgezählt.</p>
${A.topPre.length ? bars(A.topPre.map((x) => ({ label: x.name, pct: x.pct, n: x.n, of: A.measured }))) : "<p>Keine.</p>"}
<p>Im Median kontaktiert eine Startseite vor der Einwilligung <b>${A.medianThirdHostsPre ?? "–"} fremde Domains</b>. Jede davon erhält mindestens die IP-Adresse der Besucher. Zu jedem Dienst gibt es eine Seite mit Datenfluss und Lösung, etwa <a href="/dienste/google-fonts">Google Fonts</a> oder <a href="/dienste/youtube">YouTube</a>.</p>

<h2 id="banner">Cookie-Banner im Praxistest</h2>
${bars([m("bannerFound", "Cookie-Banner erkannt"), m("rejectFirstLayer", "„Ablehnen“ auf erster Ebene", "von Seiten mit Banner"), m("rejectOnlyLayer2", "Ablehnen nur über Einstellungen", "von Seiten mit Banner"), m("rejectNudge", "„Ablehnen“ deutlich unauffälliger", "von Seiten mit Banner"), m("prechecked", "Vorausgewählte Häkchen", "von Seiten mit Banner"), m("trackersAfterReject", "Tracker laufen nach „Ablehnen“ weiter", "von getesteten Seiten")])}
<p>Seit dem Urteil des VG Hannover vom 19.03.2025 (Az. 10 A 5385/22) ist klar: Wer „Alle akzeptieren“ anbietet, muss „Ablehnen“ gleichwertig daneben stellen. Mehr dazu im Ratgeber <a href="/ratgeber/cookie-banner-pruefen">Cookie-Banner prüfen</a> und <a href="/ratgeber/tracker-trotz-ablehnen">Tracker trotz „Ablehnen“</a>.</p>

<h2 id="rechtstexte">Impressum und Datenschutzerklärung</h2>
${bars([m("impOk", "Impressum mit E-Mail und Anschrift"), m("dseServicesMissing", "Gemessener Dienst fehlt in der Datenschutzerklärung", "von erkannten Erklärungen"), m("dseTransfer", "Drittlandübermittlung nicht erläutert", "von erkannten Erklärungen"), m("outdatedLaw", "Veraltete Gesetzesnamen", "TMG, TTDSG, RStV, Privacy Shield"), m("odrLink", "Link zur abgeschalteten OS-Plattform")])}
<p>Das TMG gilt seit dem 14. Mai 2024 nicht mehr, die EU-Plattform zur Online-Streitbeilegung ist seit dem 20. Juli 2025 abgeschaltet. Siehe <a href="/ratgeber/tmg-ttdsg-veraltet">TMG und TTDSG sind Geschichte</a> und <a href="/ratgeber/os-plattform-link-entfernen">OS-Plattform-Link entfernen</a>.</p>

<h2 id="barrierefreiheit">Barrierefreiheit und Sicherheit</h2>
${bars([m("a11ySerious", "Schwere Barrieren (WCAG 2.2, automatisch)"), m("noCsp", "Keine Content-Security-Policy"), m("httpsRedirectIssue", "http:// leitet nicht sauber auf https:// um")])}

<h2 id="vergleich">Vergleich der Stichproben</h2>
<div class="scroll"><table class="cmp"><caption>Anteil der gemessenen Websites in Prozent (Anzahl / Basis)</caption>
<thead><tr><th scope="col">Kennzahl</th>${segs.map(([, s]) => `<th scope="col">${esc(s.short)} <small>n = ${s.measured}</small></th>`).join("")}<th scope="col">Gesamt <small>n = ${A.measured}</small></th></tr></thead>
<tbody><tr><th scope="row">Durchschnittliche Punktzahl (0–100)</th>${segs.map(([, s]) => `<td>${s.avgScore ?? "–"}</td>`).join("")}<td>${A.avgScore ?? "–"}</td></tr>
<tr><th scope="row">Notenverteilung A / B / C / D / F</th>${[...segs.map(([, s]) => s), A].map((s) => `<td>${Object.values(s.grades).join(" / ")}</td>`).join("")}</tr>
${ROWS.map(([k, label]) => `<tr><th scope="row">${esc(label)}</th>${[...segs.map(([, s]) => s), A].map((s) => `<td>${fmtP(s[k]?.pct)} <small>(${s[k]?.n ?? 0}/${s[k]?.of ?? 0})</small></td>`).join("")}</tr>`).join("")}
</tbody></table></div>
${A.cmps.length ? `<p>Erkannte Consent-Tools: ${A.cmps.slice(0, 8).map((c) => `${esc(c.name)} (${c.n})`).join(", ")}.</p>` : ""}

<h2 id="methodik">Methodik</h2>
<p>${esc(R.method)} Messzeitraum: ${esc(period)}.</p>
<ul>${segs.map(([, s]) => `<li><b>${esc(s.label)}:</b> ${s.attempted} Domains, davon ${s.measured} erfolgreich gemessen${s.failed ? `, ${s.failed} nicht erreichbar oder abgebrochen` : ""}.</li>`).join("")}</ul>
<p>Erkannt werden ${"{{SERVICE_COUNT}}"} verbreitete Dienste anhand ihrer Server-Adressen und Cookie-Namen; die Liste steht unter <a href="/dienste/">Dienste</a>. Rechtstexte werden auf typische Pflichtangaben durchsucht. Die Barrierefreiheit prüft axe-core nach WCAG 2.2 AA.</p>
<h3>Grenzen</h3>
<p>Gemessen wurde jeweils nur die Startseite aus einem Rechenzentrum in Deutschland. Unterseiten, Formulare und Checkout können weitere Dienste laden. Exotische Cookie-Banner können der Erkennung entgehen; „Ablehnen“ ließ sich nicht auf jeder Seite automatisch klicken, deshalb ist die Basis dort kleiner. Rechtstexte werden auf deutsche Schlüsselbegriffe durchsucht; den Dienste-Abgleich werten wir nur für Datenschutzerklärungen aus, die als solche erkannt wurden (höchstens zwei von sechs Pflichtbausteinen nicht gefunden). Viele Konzerne listen eingesetzte Dienste zusätzlich im Cookie-Tool. Ein Fund ist ein technisches Indiz, keine rechtliche Bewertung im Einzelfall. Ergebnisse einzelner Websites veröffentlichen wir nicht.</p>

<h2 id="daten">Daten und Zitieren</h2>
<p>Die aggregierten Daten stehen frei zur Verfügung (CC BY 4.0): <a href="/studie/daten.csv" download>CSV herunterladen</a> · <a href="/studie/ergebnisse.json">JSON</a>.</p>
<div class="codebox"><pre id="cite">${esc(cite)}</pre><button class="copy" type="button" data-copy="#cite">Zitat kopieren</button></div>

${cta("Wie schneidet deine Website ab?")}
<p class="updated">Stand: ${esc(dDE(R.measuredTo))}. Technische Messung, keine Rechtsberatung.</p>
</article>`;

  const faq = [
    ["Wie viele deutsche Websites laden Tracker vor der Einwilligung?", key[0]],
    ["Funktioniert der Ablehnen-Button in Cookie-Bannern?", key[1]],
    ["Wie wurde gemessen?", R.method],
  ];
  const schema = [
    { "@context": "https://schema.org", "@type": "Dataset", name: R.title, description: key.slice(0, 3).join(" "), url: SITE + "/studie/", inLanguage: "de", license: "https://creativecommons.org/licenses/by/4.0/",
      temporalCoverage: `${R.measuredFrom}/${R.measuredTo}`, spatialCoverage: "Deutschland", isAccessibleForFree: true, measurementTechnique: R.method,
      variableMeasured: ROWS.map(([, l]) => l), creator: publisher, publisher,
      distribution: [{ "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: SITE + "/studie/daten.csv" }, { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: SITE + "/studie/ergebnisse.json" }] },
    { "@context": "https://schema.org", "@type": "Article", headline: R.title, datePublished: R.measuredTo, dateModified: R.measuredTo, inLanguage: "de", author: publisher, publisher, mainEntityOfPage: SITE + "/studie/" },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
  ];
  const desc = `Eigene Messung von ${A.measured} Websites (${segs.map(([, s]) => s.short).join(", ")}): ${fmtP(A.preConsentCritical.pct)} laden Tracker vor der Einwilligung, ${fmtP(A.trackersAfterReject.pct)} tracken trotz „Ablehnen“. Mit Methodik und Daten.`;
  return { body, schema, desc, key };
}
