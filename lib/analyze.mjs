// Aus den Beweisen werden Befunde, Teilnoten und eine Gesamtnote.
import { SERVICES, matchService, matchCookie, matchStorage, detectCmp, CMP_HOSTS, TRACK_COOKIE, TRACK_STORAGE } from "./catalog.mjs";
import { snippetsFor, gateSnippets } from "./fixes.mjs";
import { bareHost, siteOf } from "./net.mjs";

export const CAT_LABEL = { consent: "Einwilligung & Tracking", legal: "Rechtstexte", security: "Sicherheit", a11y: "Barrierefreiheit" };
const KEEP = { critical: 0.72, warn: 0.9, info: 0.985, ok: 1 };
const ORDER = { critical: 0, warn: 1, info: 2, ok: 3 };
export const gradeOf = (s) => (s >= 90 ? "A" : s >= 75 ? "B" : s >= 60 ? "C" : s >= 40 ? "D" : "F");

const AXE_DE = {
  "image-alt": "Bilder ohne Alternativtext", "color-contrast": "Zu geringer Farbkontrast", "link-name": "Links ohne erkennbaren Namen",
  "button-name": "Buttons ohne erkennbaren Namen", label: "Formularfelder ohne Beschriftung", "html-has-lang": "Seitensprache fehlt (lang-Attribut)",
  "html-lang-valid": "Ungültige Seitensprache", "document-title": "Seitentitel fehlt", "frame-title": "iFrames ohne Titel",
  "input-image-alt": "Bild-Buttons ohne Alternativtext", "select-name": "Auswahlfelder ohne Beschriftung", "meta-viewport": "Zoomen ist gesperrt",
  list: "Fehlerhafte Listenstruktur", listitem: "Listenpunkte außerhalb einer Liste", "svg-img-alt": "Grafiken ohne Textalternative",
  "nested-interactive": "Verschachtelte Bedienelemente", "link-in-text-block": "Links im Fließtext nur farblich erkennbar", "target-size": "Zu kleine Klickflächen",
  "autocomplete-valid": "Ungültige autocomplete-Werte", "aria-allowed-attr": "Unzulässige ARIA-Attribute", "aria-required-attr": "Fehlende ARIA-Pflichtattribute",
  "aria-valid-attr-value": "Ungültige ARIA-Werte", "aria-hidden-focus": "Fokussierbare Elemente sind versteckt", "duplicate-id-aria": "Doppelte IDs bei ARIA-Bezügen",
  "role-img-alt": "Grafiken ohne Textalternative", "scrollable-region-focusable": "Scrollbereiche nicht per Tastatur erreichbar", "bypass": "Kein Sprunglink zum Inhalt",
  "aria-command-name": "Bedienelemente ohne Namen", "aria-input-field-name": "Eingabefelder ohne Namen", "empty-table-header": "Leere Tabellenüberschriften",
};

const host = (u) => { try { return new URL(u).hostname.toLowerCase(); } catch { return ""; } };
const uniq = (a) => [...new Set(a)];
const cut = (u, n = 160) => (u.length > n ? u.slice(0, n) + "…" : u);
const pl = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const list = (a, n = 6) => (a.length > n ? a.slice(0, n).join(", ") + ` und ${a.length - n} weitere` : a.join(", "));

function groupServices(reqs) {
  const m = new Map();
  for (const r of reqs || []) {
    if (r.b) continue;
    const s = matchService(r.u);
    if (!s) continue;
    if (!m.has(s.id)) m.set(s.id, { s, urls: [], inlineOnly: true });
    const g = m.get(s.id);
    g.urls.push(r.u);
    if (r.t !== "inline") g.inlineOnly = false;
  }
  return m;
}

function networkSummary(reqs, site) {
  const m = new Map();
  for (const r of reqs || []) {
    const h = host(r.u);
    if (!h) continue;
    const svc = matchService(r.u);
    const x = m.get(h) || { host: h, n: 0, first: siteOf(h) === site, service: svc?.name || (CMP_HOSTS.test(h) ? "Consent-Tool" : null), lvl: svc?.level || null, blocked: !!r.b };
    if (!x.lvl && svc) { x.lvl = svc.level; x.service = svc.name; }
    x.n++;
    m.set(h, x);
  }
  return [...m.values()].sort((a, b) => a.first - b.first || b.n - a.n).slice(0, 80);
}

// Google Consent Mode aus GA-Requests lesen (gcs=G1xy: x = ad_storage, y = analytics_storage)
function consentMode(reqs) {
  for (const r of reqs || []) {
    const m = r.u.match(/[?&]gcs=(G1[0-9-]{2})/);
    if (m) return m[1];
  }
  return null;
}

const BOT_HOME = /sicherheitsüberprüfung wird durchgeführt|checking your browser|just a moment\.\.\.|verify you are human|cf-challenge|challenge-platform\/h\/[a-z]\/orchestrate/;
export function analyze(ev, { cmpOverride } = {}) {
  const f = [];
  const measured = ev.mode === "browser";
  const proofDefault = measured ? "browser" : "source";
  const add = (x) => { f.push({ proof: proofDefault, weight: 1, ...x }); return f[f.length - 1]; };
  const finalHost = host(ev.finalUrl);
  const site = siteOf(finalHost);
  const html = ev.html || "";
  const lhtml = html.toLowerCase();
  const cmp = cmpOverride || detectCmp([html.slice(0, 600_000), ...(ev.pre?.reqs || []).map((r) => r.u)].join("\n"));
  const pre = groupServices(ev.pre?.reqs);
  const rej = ev.reject?.clicked ? groupServices(ev.reject.reqs) : new Map();
  const acc = ev.accept?.clicked ? groupServices(ev.accept.reqs) : new Map();
  const used = new Map([...pre, ...rej, ...acc]);

  // ---------- Sicherheit ----------
  if (ev.finalUrl.startsWith("https://")) add({ id: "https", cat: "security", severity: "ok", title: "HTTPS aktiv", detail: "Die Seite wird verschlüsselt ausgeliefert.", proof: "browser" });
  else add({ id: "https", cat: "security", severity: "critical", title: "Keine HTTPS-Verschlüsselung", detail: "Die Seite wird unverschlüsselt über HTTP ausgeliefert. Formulardaten und Cookies sind mitlesbar.", law: "Art. 32 DSGVO", fix: "TLS-Zertifikat einrichten (z. B. Let's Encrypt) und alle Aufrufe auf HTTPS umleiten.", code: snippetsFor("https-redirect") });
  if (ev.https && ev.https.redirect === false && ev.finalUrl.startsWith("https://"))
    add({ id: "https-redirect", cat: "security", severity: "warn", title: "HTTP leitet nicht auf HTTPS um", detail: `http://${finalHost}/ antwortet mit Status ${ev.https.status} statt einer Umleitung auf HTTPS.`, fix: "Dauerhafte Umleitung (301) von HTTP auf HTTPS einrichten.", code: snippetsFor("https-redirect") });
  const hd = Object.fromEntries(Object.entries(ev.headers || {}).map(([k, v]) => [k.toLowerCase(), v]));
  const missing = [["strict-transport-security", "HSTS"], ["content-security-policy", "Content-Security-Policy"], ["referrer-policy", "Referrer-Policy"], ["x-content-type-options", "X-Content-Type-Options"]].filter(([h]) => !hd[h]).map((x) => x[1]);
  if (missing.length) add({ id: "headers", cat: "security", severity: "info", title: "Sicherheits-Header fehlen: " + missing.join(", "), detail: "Diese HTTP-Header härten die Seite gegen gängige Angriffe. Sie sind Teil der technischen Schutzmaßnahmen.", law: "Art. 32 DSGVO", fix: "Header im Webserver oder Hosting setzen. CSP zuerst im Report-Only-Modus testen.", code: snippetsFor("security-headers"), weight: Math.min(missing.length, 2) });
  const mixed = uniq((ev.pre?.reqs || []).filter((r) => r.u.startsWith("http://")).map((r) => r.u));
  if (ev.finalUrl.startsWith("https://") && mixed.length) add({ id: "mixed", cat: "security", severity: "warn", title: "Unverschlüsselte Inhalte auf HTTPS-Seite", detail: `${pl(mixed.length, "Ressource wird", "Ressourcen werden")} über HTTP geladen.`, evidence: mixed.slice(0, 3).map((u) => cut(u)), fix: "Alle Einbindungen auf https:// umstellen." });

  // ---------- Einwilligung & Tracking: vor jeder Entscheidung ----------
  const gcs = consentMode(ev.pre?.reqs);
  const preCookies = ev.pre?.cookies || [];
  const preStore = ev.pre?.storage?.local || [];
  const svcFinding = new Map();
  for (const [id, { s, urls, inlineOnly }] of pre) {
    const sev = measured ? s.level : s.level === "info" ? "info" : cmp || inlineOnly ? "warn" : s.level;
    const cookies = uniq(preCookies.filter((c) => s.cookie?.test(c.n)).map((c) => c.n));
    const store = uniq(preStore.filter((k) => s.storage?.test(k)));
    let detail = measured
      ? `Beim ersten Aufruf ${urls.length === 1 ? "ging 1 Anfrage" : `gingen ${urls.length} Anfragen`} an ${s.name}, bevor der Besucher etwas entscheiden konnte.`
      : inlineOnly ? `Im Skriptcode der Seite gefunden. Ob ${s.name} vor oder erst nach der Einwilligung lädt, zeigt nur die Browser-Messung.`
      : cmp ? `Im Quelltext eingebunden. Ein Consent-Tool (${cmp}) ist vorhanden – prüfen, ob ${s.name} wirklich erst nach Einwilligung lädt.` : `Im Quelltext eingebunden, aber kein Consent-Tool erkannt.`;
    if (s.id === "google-analytics" && gcs) detail += ` Google Consent Mode ist aktiv (Status ${gcs}): Im Advanced-Modus gehen trotz fehlender Einwilligung cookielose Pings mit IP-Adresse an Google. Sicher ist der Basic-Modus.`;
    if (/USA|Drittland/.test(s.region)) detail += ` Datenübermittlung: ${s.region}.`;
    if (s.level === "info") detail = `${s.name} wurde erkannt. Der Dienst gilt als datenschutzfreundlich, gehört aber in die Datenschutzerklärung.`;
    const code = s.code ? snippetsFor(s.code) : ["Analyse", "Marketing"].includes(s.cat) ? gateSnippets(s, urls.find((u) => /\.js(\?|$)/.test(u)) || urls[0], cmp) : null;
    const x = add({ id: "pre:" + id, cat: "consent", severity: sev, title: s.level === "info" ? `${s.name} erkannt` : `${s.name} ${measured ? "lädt vor der Einwilligung" : "im Quelltext"}`, detail,
      law: s.level === "info" ? "Art. 13 DSGVO" : "§ 25 Abs. 1 TDDDG, Art. 6 Abs. 1 DSGVO", fix: s.fix, service: s.id, code,
      evidence: [...uniq(urls).slice(0, 3).map((u) => cut(u)), ...(cookies.length ? ["Cookies: " + cookies.join(", ")] : []), ...(store.length ? ["Lokaler Speicher: " + store.join(", ")] : [])] });
    svcFinding.set(id, x);
  }
  // Tracking-Cookies / Speicher ohne passenden Netzwerk-Fund
  const orphanCookies = uniq(preCookies.filter((c) => TRACK_COOKIE.test(c.n) && !(matchCookie(c.n) && svcFinding.has(matchCookie(c.n).id))).map((c) => c.n));
  if (orphanCookies.length) add({ id: "cookies-pre", cat: "consent", severity: measured ? "critical" : cmp ? "warn" : "critical", title: (measured ? "Tracking-Cookies vor Einwilligung: " : "Tracking-Cookies vom Server: ") + list(orphanCookies, 5), detail: "Nicht notwendige Cookies dürfen erst nach Einwilligung gesetzt werden.", law: "§ 25 Abs. 1 TDDDG", fix: "Skripte, die diese Cookies setzen, erst nach Opt-in laden." });
  const orphanStore = uniq(preStore.filter((k) => TRACK_STORAGE.test(k) && !(matchStorage(k) && svcFinding.has(matchStorage(k).id))));
  if (orphanStore.length) add({ id: "storage-pre", cat: "consent", severity: "critical", title: "Tracker schreiben vor Einwilligung in den lokalen Speicher: " + list(orphanStore, 5), detail: "§ 25 TDDDG gilt nicht nur für Cookies, sondern für jeden Zugriff auf das Endgerät, auch localStorage.", law: "§ 25 Abs. 1 TDDDG", fix: "Betreffende Skripte erst nach Opt-in laden." });
  const otherCookies = uniq(preCookies.filter((c) => !TRACK_COOKIE.test(c.n) && !matchCookie(c.n)).map((c) => c.n + (siteOf(c.d) === site ? "" : ` (${c.d})`)));
  if (otherCookies.length) add({ id: "cookies-other", cat: "consent", severity: "info", title: `${pl(otherCookies.length, "weiteres Cookie", "weitere Cookies")} beim ersten Aufruf`, detail: list(otherCookies, 12), fix: "Prüfen, ob jedes Cookie technisch unbedingt erforderlich ist (z. B. Sitzung, Warenkorb, Consent-Speicherung)." });

  // unbekannte Drittanbieter vor Einwilligung
  const thirdHosts = uniq((ev.pre?.reqs || []).filter((r) => !r.b && !matchService(r.u)).map((r) => host(r.u)).filter((h) => h && siteOf(h) !== site && !CMP_HOSTS.test(h)));
  if (thirdHosts.length) add({ id: "third-hosts", cat: "consent", severity: "info", title: `${pl(thirdHosts.length, "weitere Drittanbieter-Domain", "weitere Drittanbieter-Domains")} vor der Einwilligung kontaktiert`, detail: list(thirdHosts, 10), fix: "Für jede Domain klären: Wer steckt dahinter, ist sie technisch nötig, steht sie in der Datenschutzerklärung, gibt es einen AV-Vertrag?" });

  // ---------- Banner ----------
  const b = ev.banner;
  const consentNeeded = [...used.values()].some(({ s }) => s.level !== "info");
  if (measured) {
    if (b?.accept || b?.reject) {
      add({ id: "banner", cat: "consent", severity: "ok", title: "Consent-Banner gefunden" + (cmp ? ` (${cmp})` : ""), detail: [b.accept && `„${b.accept.text}“`, b.reject && `„${b.reject.text}“`, b.settings && `„${b.settings.text}“`].filter(Boolean).join(" · ") });
      if (b.accept && !b.reject && b.settings) add({ id: "banner-layer2", cat: "consent", severity: "warn", title: "„Ablehnen“ nicht auf der ersten Ebene", detail: `Auf der ersten Ebene gibt es „${b.accept.text}“, ablehnen geht erst über „${b.settings.text}“. Das VG Hannover hat 2025 entschieden: Gibt es „Alle akzeptieren“, muss „Alles ablehnen“ gleichwertig daneben stehen.`, law: "§ 25 TDDDG, Art. 4 Nr. 11, Art. 7 DSGVO; VG Hannover, 19.03.2025, 10 A 5385/22", fix: "Button „Alle ablehnen“ gleichwertig neben „Alle akzeptieren“ in die erste Ebene setzen.", code: snippetsFor("consent-banner"), guide: "cookie-banner-pruefen" });
      if (b.accept && !b.reject && !b.settings) add({ id: "banner-noreject", cat: "consent", severity: "critical", title: "Keine Möglichkeit zum Ablehnen erkennbar", detail: `Der Banner bietet „${b.accept.text}“, aber weder „Ablehnen“ noch Einstellungen.`, law: "§ 25 TDDDG, Art. 7 Abs. 3 DSGVO", fix: "Gleichwertigen „Alle ablehnen“-Button ergänzen.", code: snippetsFor("consent-banner"), guide: "cookie-banner-pruefen" });
      if (b.accept && b.reject) {
        const aa = b.accept.w * b.accept.h, ra = b.reject.w * b.reject.h;
        const linkStyle = b.reject.tag === "a" && /rgba\(0, 0, 0, 0\)|transparent/.test(b.reject.bg) && !/rgba\(0, 0, 0, 0\)|transparent/.test(b.accept.bg);
        const tiny = ra > 0 && aa / ra >= 2.2;
        if (linkStyle || tiny) add({ id: "banner-nudge", cat: "consent", severity: "warn", title: "„Ablehnen“ ist deutlich unauffälliger als „Akzeptieren“", detail: `Gemessen: „${b.accept.text}“ ${b.accept.w}×${b.accept.h} px, „${b.reject.text}“ ${b.reject.w}×${b.reject.h} px${linkStyle ? ", Ablehnen nur als Textlink ohne Hintergrund" : ""}. Gerichte verlangen gleichwertige Optionen.`, law: "VG Hannover, 19.03.2025, 10 A 5385/22; DSK Orientierungshilfe Digitale Dienste", fix: "Beide Buttons in gleicher Größe, Form und Farbintensität gestalten.", code: snippetsFor("consent-banner"), guide: "cookie-banner-pruefen" });
      }
      if (b.prechecked > 0) add({ id: "banner-prechecked", cat: "consent", severity: "critical", title: `Vorausgewählte Einwilligungen im Banner (${b.prechecked})`, detail: "Bereits aktivierte Schalter: " + b.precheckedLabels.join(", ") + ". Eine Einwilligung durch voreingestellte Häkchen ist unwirksam.", law: "EuGH, 01.10.2019, C-673/17 (Planet49); BGH, 28.05.2020, I ZR 7/16", fix: "Alle nicht notwendigen Kategorien standardmäßig deaktivieren.", guide: "vorausgewaehlte-checkboxen" });
    } else if (consentNeeded) {
      add({ id: "banner-none", cat: "consent", severity: "warn", title: "Kein Consent-Banner erkannt", detail: "Die Seite nutzt einwilligungspflichtige Dienste, ein Banner mit Zustimmen/Ablehnen wurde aber nicht gefunden. Exotische Banner können der Erkennung entgehen.", law: "§ 25 TDDDG", fix: "Consent-Tool einsetzen, das Skripte bis zur Einwilligung blockiert.", guide: "cookie-banner-pruefen" });
    } else {
      add({ id: "banner-notneeded", cat: "consent", severity: "ok", title: "Keine einwilligungspflichtigen Dienste gemessen", detail: "Ohne solche Dienste braucht es auch keinen Cookie-Banner." });
    }
    // Nach "Ablehnen"
    const r = ev.reject;
    if (r && !r.clicked && (b?.reject || b?.settings)) add({ id: "reject-noclick", cat: "consent", severity: "info", title: "Ablehnen ließ sich nicht automatisch auslösen", detail: "Der Test nach dem Ablehnen fehlt deshalb. Bitte manuell im privaten Fenster prüfen.", proof: "browser" });
    if (r?.clicked) {
      if (r.layer === 2) add({ id: "reject-layer2", cat: "consent", severity: "info", title: "Ablehnen über die zweite Ebene getestet", detail: `Geklickt: „${b?.settings?.text || "Einstellungen"}“ → „${r.via || "Speichern"}“.` });
      for (const [id, { s, urls }] of rej) {
        if (s.level === "info") continue;
        add({ id: "reject:" + id, cat: "consent", severity: s.level === "critical" ? "critical" : "warn", title: `${s.name} aktiv trotz „Ablehnen“`, detail: `Nach dem Klick auf „${b?.reject?.text || r.via || "Ablehnen"}“ ${urls.length === 1 ? "ging weiter 1 Anfrage" : `gingen weiter ${urls.length} Anfragen`} an ${s.name}.`, law: "§ 25 Abs. 1 TDDDG; OLG Frankfurt, 11.12.2025, 6 U 81/23", fix: "Consent-Tool so konfigurieren, dass das Skript bei Ablehnung blockiert bleibt (Script-Blocking statt nur Banner).", service: s.id, evidence: uniq(urls).slice(0, 3).map((u) => cut(u)), code: s.code ? snippetsFor(s.code) : gateSnippets(s, urls[0], cmp), guide: "tracker-trotz-ablehnen" });
      }
      const nc = uniq((r.newCookies || []).filter((c) => TRACK_COOKIE.test(c.n) || matchCookie(c.n)?.level === "critical").map((c) => c.n));
      if (nc.length) add({ id: "reject-cookies", cat: "consent", severity: "critical", title: "Tracking-Cookies trotz „Ablehnen“: " + list(nc, 5), detail: "Diese Cookies wurden erst nach dem Ablehnen gesetzt.", law: "§ 25 Abs. 1 TDDDG", fix: "Script-Blocking des Consent-Tools prüfen.", guide: "tracker-trotz-ablehnen" });
      if (![...rej.values()].some(({ s }) => s.level !== "info") && !nc.length) add({ id: "reject-clean", cat: "consent", severity: "ok", title: "Nach „Ablehnen“ bleibt es ruhig", detail: "Nach dem Ablehnen wurden keine bekannten Tracker oder Tracking-Cookies gemessen." });
    }
    // Nach "Akzeptieren"
    if (ev.accept?.clicked) {
      const only = [...acc.values()].filter(({ s }) => !pre.has(s.id)).map(({ s }) => s.name);
      if (only.length) add({ id: "accept-gated", cat: "consent", severity: "ok", title: "Erst nach Zustimmung geladen: " + list(only, 6), detail: "Diese Dienste starten korrekt erst nach dem Klick auf „Akzeptieren“." });
    }
  } else if (cmp) add({ id: "banner", cat: "consent", severity: "ok", title: `Consent-Tool erkannt (${cmp})`, detail: "Im Quelltext gibt es Hinweise auf ein Consent-Tool. Ob es Skripte wirklich blockiert, zeigt nur die Browser-Messung." });

  if (/consenter/i.test(cmp || "")) add({ id: "pims", cat: "consent", severity: "ok", title: "Anerkannter Dienst zur Einwilligungsverwaltung eingebunden", detail: "Die Seite kann Einwilligungen über einen nach § 26 TDDDG anerkannten Dienst (Consenter) übernehmen." });

  // ---------- Rechtstexte ----------
  const imp = ev.docs?.impressum, dse = ev.docs?.datenschutz;
  const it = (imp?.text || "").toLowerCase(), dt = (dse?.text || "").toLowerCase();
  const broken = (d) => d && [404, 410].includes(d.status);
  // Bot-Schutz (Cloudflare & Co.) zeigt statt des Textes eine Prüfseite: nicht als "unvollständig" werten
  const BOT = /sicherheitsüberprüfung wird durchgeführt|checking your browser|just a moment\.\.\.|verify you are human|überprüfen, ob sie ein mensch sind|attention required|ddos protection by|enable javascript and cookies to continue|access denied|you don't have permission to access|request blocked|zugriff verweigert/;
  const walled = (d, t) => [401, 403, 429, 503].includes(d?.status) || (t.length < 4000 && BOT.test(t));
  const botNote = (what) => add({ id: what === "Impressum" ? "imp-unread" : "dse-unread", cat: "legal", severity: "info", title: what + " durch Bot-Schutz verdeckt", detail: "Die Seite zeigte unserem Prüf-Browser nur eine Sicherheitsüberprüfung oder eine Zugriffssperre (z. B. Cloudflare, Akamai). Der Text konnte deshalb nicht gelesen werden – bitte manuell prüfen.", proof: "read" });

  if (!ev.legal?.impressum) add({ id: "imp-missing", cat: "legal", severity: "critical", title: "Kein Impressum-Link gefunden", detail: "Auf der Startseite wurde kein Link zu einem Impressum gefunden.", law: "§ 5 DDG", fix: "Impressum von jeder Seite mit höchstens zwei Klicks erreichbar verlinken, z. B. im Footer.", proof: "read", guide: "impressum-pflichtangaben" });
  else if (broken(imp)) add({ id: "imp-missing", cat: "legal", severity: "critical", title: "Impressum-Link führt ins Leere", detail: `${imp.href} antwortet mit Status ${imp.status}.`, law: "§ 5 DDG", fix: "Link oder Seite reparieren.", proof: "read" });
  else if (walled(imp, it)) botNote("Impressum");
  else if (it.length > 200) {
    // Rechtsform nur im Anbieter-Teil suchen: Dienstleister weiter unten ("Technik: XY GmbH") machen den Betreiber nicht zur Firma.
    // Behörden, Kommunen und andere Körperschaften des öffentlichen Rechts haben keine Registernummer.
    const head = it.slice(Math.max(0, it.search(/angaben gemäß|anbieter|herausgeber|betreiber|verantwortlich|impressum/)), it.search(/angaben gemäß|anbieter|herausgeber|betreiber|verantwortlich|impressum/) + 700);
    const publicBody = /körperschaft des öffentlichen rechts|anstalt des öffentlichen rechts|stiftung des öffentlichen rechts|oberbürgermeister|bürgermeister|landeshauptstadt|stadtverwaltung|gemeindeverwaltung|landratsamt|kreisverwaltung|\bministerium|senatskanzlei|bezirksamt/.test(it);
    const corp = !publicBody && /\b(gmbh|ug \(haftungsbeschränkt\)|ag|kg|ohg|e\. ?v\.|eg|partg|kgaa)(?=[\s,.;)]|$)/.test(head);
    const need = [
      [/[a-z0-9._%+-]+\s*(@|\(at\)|\[at\]|\s+at\s+)\s*[a-z0-9.-]+\.[a-z]{2,}|e-?mail\s*:|protected\]/, "E-Mail-Adresse"],
      [/\b\d{5}\s+[a-zäöüß]/, "Anschrift mit PLZ und Ort"],
    ];
    if (corp) {
      need.push([/geschäftsführ|vertreten durch|vertretungsberechtigt|vorstand|inhaber|komplementär|gesellschafter/, "Vertretungsberechtigte Person"]);
      need.push([/\b(hrb|hra|vr|gnr|pr)\s*\d|registergericht|amtsgericht|handelsregister|vereinsregister|genossenschaftsregister|partnerschaftsregister/, "Registergericht und Registernummer"]);
    }
    const miss = need.filter(([re]) => !re.test(it)).map((x) => x[1]);
    if (miss.length) add({ id: "imp-incomplete", cat: "legal", severity: "warn", title: "Impressum möglicherweise unvollständig", detail: "Nicht gefunden: " + miss.join(", ") + ".", law: "§ 5 DDG", fix: "Fehlende Pflichtangaben ergänzen. Bei Bild-E-Mails zusätzlich als Text angeben.", proof: "read", guide: "impressum-pflichtangaben" });
    else add({ id: "imp-ok", cat: "legal", severity: "ok", title: "Impressum gelesen", detail: "E-Mail, Anschrift" + (need.length > 2 ? ", Vertretung und Register" : "") + " sind vorhanden.", proof: "read" });
    if (!/(telefon|tel\.?|fon|phone|mobil|kontaktformular|whatsapp)\s*[:.]?/.test(it)) add({ id: "imp-contact", cat: "legal", severity: "info", title: "Kein zweiter schneller Kontaktweg im Impressum gefunden", detail: "Neben der E-Mail verlangt § 5 DDG eine schnelle, unmittelbare Kontaktmöglichkeit (z. B. Telefon oder Kontaktformular).", law: "§ 5 Abs. 1 Nr. 2 DDG", proof: "read" });
    if (/\btmg\b|telemediengesetz/.test(it)) add({ id: "imp-tmg", cat: "legal", severity: "warn", title: "Impressum verweist noch auf das TMG", detail: "Das Telemediengesetz gilt seit dem 14. Mai 2024 nicht mehr. Die Impressumspflicht steht jetzt in § 5 DDG.", law: "§ 5 DDG", fix: "„§ 5 TMG“ durch „§ 5 DDG“ ersetzen und den Text insgesamt prüfen.", proof: "read", guide: "tmg-ttdsg-veraltet" });
    if (/§\s*55\s*(abs\.?\s*2\s*)?rstv|rundfunkstaatsvertrag/.test(it)) add({ id: "imp-rstv", cat: "legal", severity: "info", title: "Impressum nennt noch den Rundfunkstaatsvertrag", detail: "Seit November 2020 gilt der Medienstaatsvertrag; die Angabe heißt heute „Verantwortlich nach § 18 Abs. 2 MStV“.", law: "§ 18 Abs. 2 MStV", fix: "Bezeichnung aktualisieren.", proof: "read" });
  } else if (imp) add({ id: "imp-unread", cat: "legal", severity: "info", title: "Impressum-Link gefunden, Seite aber nicht lesbar", detail: imp.error ? "Fehler: " + imp.error : "Die Seite enthielt kaum Text (evtl. als Bild oder per Skript nachgeladen).", proof: "read" });
  const odrLink = (ev.links || []).some(([h]) => /ec\.europa\.eu\/consumers\/odr/i.test(h));
  if (odrLink || /ec\.europa\.eu\/consumers\/odr|os-plattform|plattform zur (online-)?streitbeilegung|online-streitbeilegungsplattform/.test(it))
    add({ id: "imp-odr", cat: "legal", severity: "warn", title: "Veralteter Hinweis auf die OS-Plattform", detail: "Die EU-Plattform zur Online-Streitbeilegung wurde am 20. Juli 2025 abgeschaltet. Hinweise und Link darauf sollen entfernt werden – sonst drohen Abmahnungen wegen irreführender Angaben.", law: "Verordnung (EU) 2024/3228", fix: "Link und Hinweis zur OS-Plattform aus Impressum, AGB und E-Mail-Signaturen entfernen. Angaben zur Verbraucherschlichtung (§ 36 VSBG) bleiben.", proof: "read", guide: "os-plattform-link-entfernen" });

  if (!ev.legal?.datenschutz) add({ id: "dse-missing", cat: "legal", severity: "critical", title: "Kein Link zur Datenschutzerklärung gefunden", detail: "Auf der Startseite wurde keine Datenschutzerklärung verlinkt.", law: "Art. 13 DSGVO", fix: "Datenschutzerklärung von jeder Seite aus verlinken.", proof: "read", guide: "datenschutzerklaerung-pruefen" });
  else if (broken(dse)) add({ id: "dse-missing", cat: "legal", severity: "critical", title: "Datenschutz-Link führt ins Leere", detail: `${dse.href} antwortet mit Status ${dse.status}.`, law: "Art. 13 DSGVO", fix: "Link oder Seite reparieren.", proof: "read" });
  else if (walled(dse, dt)) botNote("Datenschutzerklärung");
  else if (dt.length > 500) {
    const miss = [[/verantwortlich|verantwortliche stelle/, "Verantwortlicher"], [/auskunft|berichtigung|löschung|einschränkung|widerspruch/, "Betroffenenrechte"], [/widerruf/, "Widerrufsrecht"], [/aufsichtsbehörde|beschwerderecht|beschwerde bei/, "Beschwerderecht"], [/art\.?\s*6|rechtsgrundlage/, "Rechtsgrundlagen"], [/speicherdauer|dauer der speicherung|gelöscht|löschfrist|aufbewahr/, "Speicherdauer"]].filter(([re]) => !re.test(dt)).map((x) => x[1]);
    if (miss.length) add({ id: "dse-incomplete", cat: "legal", severity: "warn", title: "Datenschutzerklärung unvollständig", detail: "Nicht gefunden: " + miss.join(", ") + ".", law: "Art. 13 DSGVO", fix: "Fehlende Pflichtangaben ergänzen.", proof: "read", guide: "datenschutzerklaerung-pruefen" });
    else add({ id: "dse-ok", cat: "legal", severity: "ok", title: "Datenschutzerklärung gelesen", detail: "Die Pflichtbausteine sind vorhanden.", proof: "read" });
    const notIn = [...used.values()].filter(({ s }) => s.dse && !s.dse.test(dt)).map(({ s }) => s);
    if (notIn.length) add({ id: "dse-services", cat: "legal", severity: "critical", title: notIn.length === 1 ? `${notIn[0].name} fehlt in der Datenschutzerklärung` : `${notIn.length} genutzte Dienste fehlen in der Datenschutzerklärung`, detail: (measured ? "Gemessen" : "Im Quelltext gefunden") + ", aber nicht erwähnt: " + notIn.map((s) => s.name).join(", ") + ".", law: "Art. 13 Abs. 1 DSGVO", fix: "Für jeden Dienst einen Abschnitt ergänzen: Zweck, Rechtsgrundlage, Empfänger, Drittlandübermittlung, Speicherdauer.", proof: measured ? "browser" : "source", weight: Math.min(notIn.length, 3) });
    const usUsed = [...used.values()].filter(({ s }) => /USA|Drittland/.test(s.region) && s.level !== "info");
    if (usUsed.length && !/data privacy framework|\bdpf\b|standardvertragsklauseln|standarddatenschutzklauseln|\bscc\b|angemessenheitsbeschluss|drittland/.test(dt))
      add({ id: "dse-transfer", cat: "legal", severity: "warn", title: "Datenübermittlung in Drittländer nicht erläutert", detail: `Genutzt werden u. a. ${list(usUsed.map(({ s }) => s.name), 4)}. Die Datenschutzerklärung erwähnt weder Drittland, Data Privacy Framework noch Standardvertragsklauseln.`, law: "Art. 13 Abs. 1 lit. f, Art. 44 ff. DSGVO", fix: "Pro Dienst die Grundlage der Übermittlung nennen (z. B. DPF-Zertifizierung oder Standardvertragsklauseln).", proof: "read", guide: "us-dienste-data-privacy-framework" });
    if (/privacy shield/.test(dt)) add({ id: "dse-ps", cat: "legal", severity: "warn", title: "Datenschutzerklärung beruft sich auf das „Privacy Shield“", detail: "Das Privacy Shield ist seit dem EuGH-Urteil vom 16.07.2020 (C-311/18) ungültig. Seit Juli 2023 gilt das EU-US Data Privacy Framework.", law: "Art. 13 Abs. 1 lit. f DSGVO", fix: "Passagen zu US-Diensten aktualisieren.", proof: "read", guide: "us-dienste-data-privacy-framework" });
    if (/\bttdsg\b|\btmg\b|telemediengesetz/.test(dt)) add({ id: "dse-old-law", cat: "legal", severity: "info", title: "Veraltete Gesetzesnamen in der Datenschutzerklärung", detail: "TTDSG heißt seit 14.05.2024 TDDDG, das TMG wurde durch das DDG ersetzt. Ein Hinweis darauf, dass der Text länger nicht gepflegt wurde.", fix: "Bezeichnungen aktualisieren und den Text gegen die eingesetzten Dienste prüfen.", proof: "read", guide: "tmg-ttdsg-veraltet" });
    const stand = String(dse.text).match(/stand:?\s*(?:vom\s*)?(\d{1,2}\.\s*\d{1,2}\.\s*(\d{4})|(januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember)\s+(\d{4}))/i);
    const year = stand ? +(stand[2] || stand[4]) : 0;
    if (year && year <= new Date().getFullYear() - 2) add({ id: "dse-old", cat: "legal", severity: "info", title: `Datenschutzerklärung mit Stand ${stand[1]}`, detail: "Seitdem haben sich Gesetze (DDG, TDDDG, KI-VO) und vermutlich auch die eingesetzten Dienste geändert.", fix: "Text gegen die gemessenen Dienste abgleichen und neu erstellen lassen.", proof: "read" });
  } else if (dse) add({ id: "dse-unread", cat: "legal", severity: "info", title: "Datenschutz-Link gefunden, Seite aber nicht lesbar", detail: dse.error ? "Fehler: " + dse.error : "Die Seite enthielt kaum Text.", proof: "read" });

  // KI / Chat
  const ai = [...used.values()].filter(({ s }) => s.ai).map(({ s }) => s);
  if (ai.length) add({ id: "ai-chat", cat: "legal", severity: dt && !/chat|künstliche intelligenz|\bki\b|chatbot/.test(dt) ? "warn" : "info", title: "Chat-Widget erkannt: " + ai.map((s) => s.name).join(", "), detail: "Wenn Antworten von einer KI kommen, müssen Nutzer das seit dem 2. August 2026 klar erkennen können. Der Chat und seine Datenflüsse gehören außerdem in die Datenschutzerklärung." + (dt && !/chat|künstliche intelligenz|\bki\b|chatbot/.test(dt) ? " In der Datenschutzerklärung wurde dazu nichts gefunden." : ""), law: "Art. 50 Abs. 1 KI-VO (EU) 2024/1689; Art. 13 DSGVO", fix: "Hinweis „Antworten kommen von einer KI“ im Widget, Chat erst nach Klick laden, Abschnitt in der Datenschutzerklärung.", code: snippetsFor("chat-gate"), guide: "ki-chatbot-kennzeichnen" });

  // Formulare
  const forms = [...html.matchAll(/<form\b[\s\S]*?<\/form>/gi)].map((m) => m[0]);
  const noHint = forms.filter((m) => /type=["']?(email|tel)|<textarea/i.test(m) && !/datenschutz|privacy|dsgvo|personenbezogen/i.test(m));
  if (noHint.length) add({ id: "forms-privacy", cat: "legal", severity: "warn", title: noHint.length === 1 ? "Formular ohne Datenschutzhinweis" : `${noHint.length} Formulare ohne Datenschutzhinweis`, detail: "Formulare mit E-Mail-, Telefon- oder Textfeld verweisen nicht auf die Datenschutzerklärung.", law: "Art. 13 DSGVO", fix: "Kurzen Hinweis mit Link direkt am Formular ergänzen. Eine Pflicht-Checkbox ist meist nicht nötig.", code: snippetsFor("form-privacy") });
  if (ev.finalUrl.startsWith("https://") && forms.some((m) => /<form[^>]+action=["']http:\/\//i.test(m))) add({ id: "forms-http", cat: "security", severity: "critical", title: "Formular sendet unverschlüsselt", detail: "Mindestens ein Formular überträgt Daten an eine http://-Adresse.", law: "Art. 32 DSGVO", fix: "Formular-Ziel auf https:// umstellen." });

  // ---------- Barrierefreiheit ----------
  const shop = /warenkorb|in den korb|zur kasse|add to cart|woocommerce|shopify|shopware|jtl-shop|gambio|oxid|plentymarkets|magento|\/checkout/.test(lhtml);
  if (shop && !ev.legal?.a11y) add({ id: "bfsg-statement", cat: "a11y", severity: "warn", title: "Shop erkannt, aber keine Erklärung zur Barrierefreiheit verlinkt", detail: "Seit dem 28. Juni 2025 müssen B2C-Shops barrierefrei sein und informieren, wie sie die Anforderungen erfüllen. Ausgenommen sind Kleinstunternehmen (unter 10 Beschäftigte und höchstens 2 Mio. € Umsatz oder Bilanzsumme).", law: "Barrierefreiheitsstärkungsgesetz (BFSG)", fix: "Barrierefreiheitserklärung erstellen und im Footer verlinken – oder dokumentieren, warum die Kleinstunternehmen-Ausnahme greift.", guide: "barrierefreiheit-bfsg-check" });
  if (ev.axe?.violations) {
    const v = ev.axe.violations;
    const hard = v.filter((x) => ["critical", "serious"].includes(x.impact));
    const soft = v.filter((x) => !["critical", "serious"].includes(x.impact));
    const fmt = (x) => `${AXE_DE[x.id] || x.help} (${x.n}×)`;
    if (hard.length) add({ id: "a11y-serious", cat: "a11y", severity: "warn", title: `${pl(hard.length, "schwere Barriere", "schwere Barrieren")} automatisch gefunden`, detail: hard.map(fmt).join(" · "), law: "WCAG 2.2 AA / EN 301 549", fix: "Mit den Fundstellen beginnen; automatische Tests decken nur einen Teil der Anforderungen ab.", evidence: hard.flatMap((x) => x.targets.map((t) => `${x.id}: ${t}`)).slice(0, 6), weight: Math.min(hard.length, 3), guide: "barrierefreiheit-bfsg-check" });
    if (soft.length) add({ id: "a11y-moderate", cat: "a11y", severity: "info", title: `${pl(soft.length, "weitere Barriere", "weitere Barrieren")} automatisch gefunden`, detail: soft.map(fmt).join(" · "), evidence: soft.flatMap((x) => x.targets.map((t) => `${x.id}: ${t}`)).slice(0, 4) });
    if (!v.length) add({ id: "a11y-ok", cat: "a11y", severity: "ok", title: "Keine automatisch erkennbaren Barrieren auf der Startseite", detail: "Automatische Tests ersetzen keine manuelle Prüfung (Tastatur, Screenreader)." });
  } else if (measured && ev.axe?.error) add({ id: "a11y-error", cat: "a11y", severity: "info", title: "Barrierefreiheits-Test konnte nicht laufen", detail: ev.axe.error });
  if (measured && !ev.lang && !ev.axe?.violations) add({ id: "a11y-lang", cat: "a11y", severity: "info", title: "Seitensprache nicht angegeben", detail: "Ohne lang-Attribut lesen Screenreader die Seite womöglich mit falscher Aussprache.", fix: '<html lang="de"> setzen.' });

  // ---------- Noten ----------
  const CORD = { consent: 0, legal: 1, security: 2, a11y: 3 };
  f.sort((a, b) => ORDER[a.severity] - ORDER[b.severity] || CORD[a.cat] - CORD[b.cat]);
  const catScore = (cat) => Math.round(f.filter((x) => x.cat === cat).reduce((s, x) => s * Math.pow(KEEP[x.severity], x.weight || 1), 100));
  const scores = { consent: catScore("consent"), legal: catScore("legal"), security: catScore("security"), a11y: measured && ev.axe ? catScore("a11y") : null };
  let score = Math.round(scores.consent * 0.6 + scores.legal * 0.4);
  const crit = f.filter((x) => x.severity === "critical" && (x.cat === "consent" || x.cat === "legal")).length;
  if (crit >= 3) score = Math.min(score, 59); else if (crit >= 1) score = Math.min(score, 74);
  const grade = measured ? gradeOf(score) : "?";

  return {
    finalUrl: ev.finalUrl, host: bareHost(finalHost), mode: ev.mode, score, grade, scores, cmp,
    findings: f,
    counts: { critical: f.filter((x) => x.severity === "critical").length, warn: f.filter((x) => x.severity === "warn").length, info: f.filter((x) => x.severity === "info").length, ok: f.filter((x) => x.severity === "ok").length },
    network: { pre: networkSummary(ev.pre?.reqs, site), reject: ev.reject?.clicked ? networkSummary(ev.reject.reqs, site) : null, accept: ev.accept?.clicked ? networkSummary(ev.accept.reqs, site) : null },
    cookies: { pre: preCookies.map((c) => ({ ...c, third: siteOf(c.d) !== site, tracker: TRACK_COOKIE.test(c.n) || !!matchCookie(c.n) })), afterReject: ev.reject?.newCookies || null, afterAccept: ev.accept?.cookies?.length ?? null },
    storage: ev.pre?.storage || null,
    banner: ev.banner, consentMode: gcs, rejectTest: ev.reject ? { clicked: !!ev.reject.clicked, layer: ev.reject.layer, bannerClosed: ev.reject.bannerClosed } : null, acceptTest: ev.accept ? { clicked: !!ev.accept.clicked } : null,
    docs: { impressum: ev.legal?.impressum || null, datenschutz: ev.legal?.datenschutz || null, barrierefreiheit: ev.legal?.a11y || null },
    services: [...used.values()].map(({ s }) => ({ id: s.id, name: s.name, cat: s.cat, region: s.region, phases: [pre.has(s.id) && "pre", rej.has(s.id) && "reject", acc.has(s.id) && "accept"].filter(Boolean) })),
    a11y: ev.axe?.violations ? { violations: ev.axe.violations.length, nodes: ev.axe.violations.reduce((s, v) => s + v.n, 0) } : null,
    note: ev.note || null, blocked: BOT_HOME.test(lhtml.slice(0, 200_000)) && lhtml.length < 80_000, durationMs: ev.durationMs, ua: ev.ua || null,
  };
}

export const SERVICE_COUNT = SERVICES.length;
