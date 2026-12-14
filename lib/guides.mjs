// Ratgeber-Seiten. Stand der Inhalte: Dezember 2026. Keine Rechtsberatung.
export const GUIDES = [
  {
    slug: "cookie-banner-pruefen", title: "Cookie-Banner prüfen: Was vor dem Klick passieren darf",
    desc: "Was ein Cookie-Banner 2026 können muss: Ablehnen auf der ersten Ebene, keine vorausgewählten Häkchen, kein Tracking vor der Entscheidung. Mit Selbsttest.",
    faq: [["Muss „Alles ablehnen“ auf der ersten Ebene stehen?", "Wenn es dort „Alle akzeptieren“ gibt: ja. Das VG Hannover hat das am 19.03.2025 (10 A 5385/22) bestätigt."], ["Darf Google Analytics schon vor dem Klick laden?", "Nein. Ohne Einwilligung dürfen keine einwilligungspflichtigen Skripte laden oder Cookies setzen (§ 25 TDDDG)."]],
    body: `<p>Nach § 25 TDDDG braucht jeder Zugriff auf das Endgerät, der nicht unbedingt erforderlich ist, vorher eine Einwilligung. Das gilt für Cookies, aber auch für localStorage, Fingerprinting und das Nachladen von Skripten, die Gerätedaten auslesen. Der Banner ist nur das Werkzeug, um diese Einwilligung sauber einzuholen.</p>
<h2>Die vier Punkte, an denen Banner meist scheitern</h2>
<ul><li><b>Es lädt schon vorher etwas.</b> Google Fonts, Tag Manager oder ein YouTube-Video starten, bevor jemand klickt. Dann ist der Banner Dekoration.</li>
<li><b>Ablehnen fehlt auf der ersten Ebene.</b> Wer „Alle akzeptieren“ anbietet, muss „Alles ablehnen“ gleichwertig daneben stellen. So hat es das VG Hannover am 19.03.2025 entschieden (Az. 10 A 5385/22), ein Verweis auf „Einstellungen“ reicht nicht.</li>
<li><b>Ablehnen ist versteckt.</b> Ein grauer Textlink neben einem großen grünen Button ist keine gleichwertige Wahl. Größe, Farbe und Position sollten vergleichbar sein.</li>
<li><b>Häkchen sind vorausgewählt.</b> Eine Einwilligung durch voreingestellte Kästchen ist unwirksam (EuGH, C-673/17 „Planet49“; BGH, I ZR 7/16).</li></ul>
<h2>Selbst testen in fünf Minuten</h2>
<ol><li>Seite in einem privaten Fenster öffnen, nichts anklicken.</li>
<li>Entwicklerwerkzeuge öffnen (F12), Reiter „Netzwerk“: Gibt es Anfragen an googletagmanager.com, facebook.net, fonts.googleapis.com, youtube.com?</li>
<li>Reiter „Anwendung“ bzw. „Speicher“: Stehen Cookies wie <code>_ga</code> oder <code>_fbp</code> schon da?</li>
<li>„Ablehnen“ klicken und Seite neu laden: Kommen weiterhin Tracker-Anfragen?</li>
<li>Neues privates Fenster, „Akzeptieren“: Erst jetzt dürfen die Dienste starten.</li></ol>
<p>Genau diese Schritte automatisiert der Schnellcheck und zeigt sie als Messprotokoll.</p>
<h2>Was sich gerade ändert</h2>
<p>Die EU-Kommission hat im November 2025 mit dem „Digital Omnibus“ vorgeschlagen, die Cookie-Regeln zu überarbeiten, unter anderem mit einer Pflicht zum Ablehnen per Klick und Regeln für Browsersignale. Stand Dezember 2026 ist das ein Vorschlag im Gesetzgebungsverfahren; es gilt weiterhin § 25 TDDDG.</p>` },

  {
    slug: "tracker-trotz-ablehnen", title: "Tracker laufen trotz „Ablehnen“ – Ursachen und Lösung",
    desc: "Warum Google, Meta & Co. nach dem Ablehnen weiter Daten bekommen, wer dafür haftet und wie du dein Consent-Tool richtig einstellst.",
    faq: [["Warum laden Tracker trotz Ablehnen?", "Meist blockiert das Consent-Tool die Skripte gar nicht, sondern zeigt nur den Banner. Oder Skripte sind fest im Theme eingebaut."]],
    body: `<p>Der häufigste und teuerste Fehler: Der Banner sieht korrekt aus, aber die Skripte sind fest im Theme, im Tag Manager oder in einem Plugin eingebunden und laden unabhängig von der Entscheidung. Für Besucher ist das unsichtbar – im Netzwerkprotokoll nicht.</p>
<h2>Typische Ursachen</h2>
<ul><li>Das Consent-Tool zeigt nur den Banner, das automatische Blockieren (Script-Blocking, Content-Blocker) ist nicht aktiv.</li>
<li>Der Tag Manager ist korrekt blockiert, aber ein Plugin bindet den Meta Pixel zusätzlich direkt ein.</li>
<li>Tags im Tag Manager haben keine Consent-Bedingung und feuern bei jedem Seitenaufruf.</li>
<li>Nach dem Ablehnen wird die Seite nicht neu geladen und schon gestartete Skripte laufen weiter.</li></ul>
<h2>Wer haftet?</h2>
<p>Zuerst der Websitebetreiber. Das OLG Frankfurt hat am 11.12.2025 (6 U 81/23) aber auch einen Analyseanbieter verurteilt, dessen Code auf fremden Seiten ohne Einwilligung Cookies setzte, und dem Kläger 100 € Schadensersatz zugesprochen. Der BGH hat den Fall am 08.10.2026 verhandelt (I ZR 5/26). Seit der BGH 2025 bestätigt hat, dass auch Mitbewerber DSGVO-Verstöße abmahnen dürfen, ist das Thema zusätzlich ein Wettbewerbsrisiko.</p>
<h2>So behebst du es</h2>
<ol><li>Im Schnellcheck nachsehen, welche Dienste nach „Ablehnen“ noch Anfragen senden.</li>
<li>Für jeden Dienst die Einbindung suchen: Theme, Plugin, Tag Manager, Footer-Code.</li>
<li>Skript auf das Consent-Tool umstellen (z. B. <code>type="text/plain"</code> mit dem Attribut deines Tools) oder im Tag Manager an die Einwilligung koppeln.</li>
<li>Erneut prüfen. Der Bericht zeigt dann „Seit der letzten Prüfung behoben“.</li></ol>` },

  {
    slug: "google-fonts-dsgvo", title: "Google Fonts DSGVO-konform einbinden",
    desc: "Warum Google Fonts vom Google-Server ein Datenschutzproblem sind, was das LG München entschieden hat und wie du Schriften in 15 Minuten lokal hostest.",
    faq: [["Sind Google Fonts verboten?", "Nein, die Schriften selbst sind frei nutzbar. Problematisch ist nur das Laden von Google-Servern, weil dabei die IP-Adresse übertragen wird."]],
    body: `<p>Lädt deine Seite Schriften direkt von fonts.googleapis.com oder fonts.gstatic.com, überträgt der Browser bei jedem Aufruf die IP-Adresse des Besuchers an Google. Das LG München I sprach einem Besucher deshalb 2022 Schadensersatz von 100 € zu (Az. 3 O 17493/20). Danach folgte eine Welle massenhafter Forderungsschreiben – die Rechtslage zum Laden von Google-Servern hat sich dadurch nicht verändert.</p>
<h2>So behebst du es</h2>
<ol><li>Benötigte Schriftschnitte als woff2 herunterladen (z. B. über google-webfonts-helper oder das npm-Paket von Fontsource).</li>
<li>Dateien auf deinem Server ablegen, z. B. unter <code>/fonts/</code>.</li>
<li>Per <code>@font-face</code> einbinden und jeden Verweis auf fonts.googleapis.com entfernen.</li>
<li>Theme, Page-Builder, Plugins und eingebettete Karten prüfen: Sie laden Google Fonts oft zusätzlich.</li></ol>
<p>Alternativen: Systemschriften (kein Download nötig) oder Bunny Fonts als EU-Dienst.</p>` },

  {
    slug: "youtube-dsgvo", title: "YouTube-Videos datenschutzfreundlich einbetten",
    desc: "Warum youtube-nocookie.com allein nicht reicht und wie die Zwei-Klick-Lösung funktioniert – mit Code zum Kopieren.",
    faq: [["Reicht youtube-nocookie.com?", "Nein. Auch der erweiterte Datenschutzmodus kontaktiert Google schon beim Laden des Players und überträgt die IP-Adresse."]],
    body: `<p>Ein normales YouTube-Embed kontaktiert Google schon beim Seitenaufruf, bevor jemand auf Play drückt. Die Domain youtube-nocookie.com reduziert Cookies, verhindert aber nicht, dass beim Laden Daten an Google gehen.</p>
<h2>Zwei-Klick-Lösung</h2>
<p>Zeige zuerst ein lokal gespeichertes Vorschaubild mit einem kurzen Hinweis. Erst nach dem Klick wird der YouTube-Player geladen. So entscheidet der Besucher selbst. Den passenden Code findest du im Prüfbericht unter „Code zum Beheben“.</p>
<h2>Oder ganz ohne YouTube</h2>
<p>Kurze Videos lassen sich als MP4 selbst hosten. Für längere Inhalte gibt es Video-Hoster mit Sitz in der EU.</p>` },

  {
    slug: "impressum-pflichtangaben", title: "Impressum: Pflichtangaben nach § 5 DDG",
    desc: "Was 2026 ins Impressum gehört, warum „§ 5 TMG“ veraltet ist und welcher Hinweis seit Juli 2025 raus muss.",
    faq: [["Gilt noch § 5 TMG?", "Nein. Seit dem 14. Mai 2024 steht die Impressumspflicht in § 5 Digitale-Dienste-Gesetz (DDG)."], ["Muss eine Telefonnummer ins Impressum?", "Nicht zwingend, aber neben der E-Mail ein zweiter schneller Kontaktweg – Telefon ist der übliche."]],
    body: `<p>Die Impressumspflicht steht seit dem 14. Mai 2024 in § 5 DDG. Inhaltlich hat sich wenig geändert, aber viele Impressen nennen noch das alte Telemediengesetz.</p>
<h2>Was hinein gehört</h2>
<ul><li>Name und ladungsfähige Anschrift (kein Postfach), bei juristischen Personen die Rechtsform</li>
<li>Vertretungsberechtigte Personen (z. B. Geschäftsführer, Vorstand)</li>
<li>E-Mail-Adresse und ein weiterer schneller Kontaktweg</li>
<li>Registergericht und Registernummer, falls eingetragen</li>
<li>Umsatzsteuer-Identifikationsnummer, falls vorhanden</li>
<li>Je nach Beruf: Aufsichtsbehörde, Kammer, Berufsbezeichnung</li>
<li>Bei journalistisch-redaktionellen Inhalten: Verantwortlicher nach § 18 Abs. 2 MStV</li></ul>
<h2>Was raus muss</h2>
<p>Der Link zur EU-Plattform zur Online-Streitbeilegung (ec.europa.eu/consumers/odr). Die Plattform wurde am 20. Juli 2025 abgeschaltet. Details im Ratgeber <a href="/ratgeber/os-plattform-link-entfernen">OS-Plattform-Link entfernen</a>.</p>
<h2>Auffindbarkeit</h2>
<p>Das Impressum muss leicht erkennbar und ständig verfügbar sein – üblich ist ein Link „Impressum“ im Footer jeder Seite.</p>` },

  {
    slug: "os-plattform-link-entfernen", title: "OS-Plattform abgeschaltet: Link aus Impressum und AGB entfernen",
    desc: "Seit dem 20. Juli 2025 gibt es die EU-Plattform zur Online-Streitbeilegung nicht mehr. Was du jetzt ändern musst und was bleibt.",
    faq: [["Muss der OS-Link weg?", "Ja. Die Pflicht ist mit der Verordnung (EU) 2024/3228 entfallen und die Plattform existiert nicht mehr. Ein toter Hinweis kann irreführend sein."], ["Bleibt der Hinweis zur Verbraucherschlichtung?", "Ja, die Angaben nach § 36 VSBG zur (Nicht-)Teilnahme an Schlichtungsverfahren bleiben bestehen."]],
    body: `<p>Seit 2016 mussten Online-Händler und Anbieter von Dienstleistungen für Verbraucher auf die OS-Plattform der EU-Kommission verlinken. Mit der Verordnung (EU) 2024/3228 wurde die ODR-Verordnung aufgehoben; die Plattform ist seit dem 20. Juli 2025 abgeschaltet. Damit ist auch die Linkpflicht entfallen.</p>
<h2>Wo der Hinweis typischerweise steht</h2>
<ul><li>Impressum der Website und des Shops</li><li>AGB und Widerrufsbelehrung</li><li>Impressen auf Marktplätzen und Social Media</li><li>E-Mail-Signaturen und Vorlagen für Rechnungen</li></ul>
<h2>Was bleibt</h2>
<p>Die Informationspflichten zur Verbraucherschlichtung nach § 36 VSBG gelten weiter. Der Satz, ob du an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilnimmst, bleibt also stehen.</p>
<p>Der Schnellcheck findet den alten Link sowohl im Footer der Startseite als auch im Impressumstext.</p>` },

  {
    slug: "tmg-ttdsg-veraltet", title: "TMG und TTDSG sind Geschichte: DDG und TDDDG richtig nennen",
    desc: "Seit dem 14. Mai 2024 heißen die Gesetze anders. Warum veraltete Bezeichnungen ein Warnsignal sind und was du anpassen solltest.",
    faq: [["Ist „§ 5 TMG“ im Impressum abmahnbar?", "Ein falscher Paragraf allein ist selten das Problem, aber er zeigt, dass Rechtstexte lange nicht gepflegt wurden – meist stimmen dann auch die beschriebenen Dienste nicht mehr."]],
    body: `<p>Mit dem Digitale-Dienste-Gesetz ist am 14. Mai 2024 das Telemediengesetz weggefallen. Gleichzeitig wurde das TTDSG in Telekommunikation-Digitale-Dienste-Datenschutz-Gesetz (TDDDG) umbenannt.</p>
<ul><li>Impressum: „§ 5 TMG“ wird zu „§ 5 DDG“.</li><li>Cookies und Endgerätezugriff: „§ 25 TTDSG“ wird zu „§ 25 TDDDG“.</li><li>Datenschutzerklärung: Verweise auf „§ 15 TMG“ sind überholt; Rechtsgrundlage ist die DSGVO.</li><li>Redaktionelle Inhalte: „§ 55 RStV“ heißt seit 2020 „§ 18 Abs. 2 MStV“.</li></ul>
<h2>Warum der Check das meldet</h2>
<p>Veraltete Bezeichnungen sind ein verlässlicher Hinweis, dass Rechtstexte seit Jahren nicht aktualisiert wurden. Gleichzeitig ändern sich die eingesetzten Dienste. Der Abgleich „gemessene Dienste gegen Datenschutzerklärung“ im Bericht zeigt, was konkret fehlt.</p>` },

  {
    slug: "google-consent-mode-v2", title: "Google Consent Mode v2: Basic oder Advanced?",
    desc: "Was der Consent Mode macht, warum im Advanced-Modus trotz Ablehnung Daten an Google gehen und welche Variante auf der sicheren Seite ist.",
    faq: [["Ersetzt der Consent Mode den Cookie-Banner?", "Nein. Er übermittelt nur den Einwilligungsstatus an Google-Tags. Die Einwilligung selbst holt weiterhin dein Consent-Tool ein."]],
    body: `<p>Der Consent Mode teilt Google-Tags mit, ob eine Einwilligung vorliegt (Parameter wie <code>analytics_storage</code> und <code>ad_storage</code>). Google bietet zwei Varianten an:</p>
<ul><li><b>Basic:</b> Google-Tags laden erst nach der Einwilligung. Vorher geht nichts an Google.</li>
<li><b>Advanced:</b> Die Tags laden sofort. Ohne Einwilligung setzen sie keine Cookies, senden aber sogenannte cookielose Pings, unter anderem mit IP-Adresse und Browserdaten.</li></ul>
<h2>Was der Schnellcheck misst</h2>
<p>Gehen vor der Entscheidung Anfragen an Google Analytics mit dem Parameter <code>gcs=G100</code>, ist der Advanced-Modus aktiv: Der Status lautet „abgelehnt“, trotzdem fließen Daten. Ob das ohne Einwilligung zulässig ist, ist umstritten. Wer auf Nummer sicher gehen will, nutzt Basic.</p>
<h2>Umstellen</h2>
<p>In den meisten Consent-Tools lässt sich einstellen, dass Google-Tags vor der Einwilligung blockiert werden. Im Tag Manager müssen die Google-Tags dann an eine Consent-Bedingung gekoppelt sein.</p>` },

  {
    slug: "vorausgewaehlte-checkboxen", title: "Vorausgewählte Häkchen im Cookie-Banner sind unwirksam",
    desc: "Planet49 und die Folgen: Warum aktivierte Schalter für Statistik oder Marketing eine Einwilligung ungültig machen.",
    faq: [["Darf „Notwendig“ vorausgewählt sein?", "Ja. Technisch notwendige Cookies brauchen keine Einwilligung; der Schalter ist meist ausgegraut."]],
    body: `<p>Der EuGH hat am 01.10.2019 entschieden (C-673/17, „Planet49“), dass ein voreingestelltes Ankreuzkästchen keine wirksame Einwilligung ist. Der BGH hat das am 28.05.2020 für Deutschland übernommen (I ZR 7/16, „Cookie-Einwilligung II“).</p>
<h2>Was das für deinen Banner heißt</h2>
<ul><li>Kategorien wie Statistik, Marketing oder Personalisierung müssen ausgeschaltet starten.</li><li>„Auswahl speichern“ ohne Änderung darf nur notwendige Cookies erlauben.</li><li>Ein ausgegrauter, aktivierter Schalter für „Notwendig“ ist in Ordnung.</li></ul>
<p>Der Schnellcheck zählt aktivierte, nicht gesperrte Schalter im sichtbaren Banner und nennt ihre Beschriftung.</p>` },

  {
    slug: "datenschutzerklaerung-pruefen", title: "Datenschutzerklärung prüfen: Die Pflichtbausteine nach Art. 13 DSGVO",
    desc: "Welche Angaben in jede Datenschutzerklärung gehören und wie du prüfst, ob sie zu den tatsächlich genutzten Diensten passt.",
    faq: [["Muss jeder Dienst einzeln genannt werden?", "Ja. Für jeden Dienst gehören Zweck, Rechtsgrundlage, Empfänger, Drittlandübermittlung und Speicherdauer in die Erklärung."]],
    body: `<p>Die Datenschutzerklärung erfüllt die Informationspflichten aus Art. 13 DSGVO. Sie ist nur so gut wie ihr Abgleich mit der Realität: Ein Generator-Text von 2021 beschreibt selten die Dienste, die heute laufen.</p>
<h2>Pflichtbausteine</h2>
<ul><li>Name und Kontaktdaten des Verantwortlichen, ggf. des Datenschutzbeauftragten</li><li>Zwecke und Rechtsgrundlagen (Art. 6 DSGVO) jeder Verarbeitung</li><li>Empfänger, insbesondere eingebundene Dienste</li><li>Übermittlung in Drittländer und deren Grundlage</li><li>Speicherdauer oder Kriterien dafür</li><li>Betroffenenrechte, Widerrufsrecht und Beschwerderecht bei der Aufsichtsbehörde</li></ul>
<h2>Abgleich mit der Messung</h2>
<p>Der Schnellcheck liest deine Erklärung, auch eingeklappte Abschnitte, und prüft für jeden gemessenen Dienst, ob er erwähnt wird. Fehlt etwas, steht es im Bericht unter „Rechtstexte“.</p>` },

  {
    slug: "us-dienste-data-privacy-framework", title: "US-Dienste und das Data Privacy Framework",
    desc: "Auf welcher Grundlage Daten an Google, Meta, Microsoft & Co. in die USA fließen dürfen, was das EuG 2025 entschieden hat und was in die Datenschutzerklärung gehört.",
    faq: [["Ist das Data Privacy Framework gültig?", "Ja. Das EuG hat die Klage dagegen am 03.09.2025 abgewiesen (T-553/23). Ein Rechtsmittel beim EuGH ist anhängig (C-703/25 P)."]],
    body: `<p>Seit Juli 2023 gilt der Angemessenheitsbeschluss zum EU-US Data Privacy Framework (DPF). US-Unternehmen, die sich dort zertifiziert haben, dürfen Daten ohne zusätzliche Standardvertragsklauseln empfangen. Ob ein Anbieter zertifiziert ist, steht auf dataprivacyframework.gov.</p>
<h2>Aktueller Stand</h2>
<p>Das Gericht der EU hat die Nichtigkeitsklage eines französischen Abgeordneten am 03.09.2025 abgewiesen (T-553/23). Dagegen läuft ein Rechtsmittel beim EuGH (C-703/25 P). Bis zu einer anderen Entscheidung bleibt das DPF wirksam. Das frühere „Privacy Shield“ ist seit 2020 ungültig.</p>
<h2>Was in die Datenschutzerklärung gehört</h2>
<p>Für jeden US-Dienst: dass Daten in die USA gehen und auf welcher Grundlage – DPF-Zertifizierung oder Standardvertragsklauseln. Wichtig: Das DPF ersetzt nicht die Einwilligung für Tracking. Es regelt nur den Transfer.</p>` },

  {
    slug: "barrierefreiheit-bfsg-check", title: "Barrierefreiheit nach BFSG: Was ein automatischer Check findet",
    desc: "Wer seit dem 28. Juni 2025 unter das Barrierefreiheitsstärkungsgesetz fällt, was die häufigsten Fehler sind und wo automatische Tests aufhören.",
    faq: [["Gilt das BFSG für meine Website?", "Für Online-Shops und andere Dienstleistungen im elektronischen Geschäftsverkehr mit Verbrauchern. Ausgenommen sind Kleinstunternehmen mit weniger als 10 Beschäftigten und höchstens 2 Mio. € Umsatz oder Bilanzsumme."]],
    body: `<p>Seit dem 28. Juni 2025 müssen viele digitale Angebote für Verbraucher barrierefrei sein, vor allem Online-Shops und Buchungsstrecken. Seit 2026 prüfen die Marktüberwachungsbehörden aktiv; parallel gibt es Abmahnungen.</p>
<h2>Die häufigsten Fehler</h2>
<ul><li>Bilder ohne Alternativtext</li><li>Zu geringer Farbkontrast bei Text</li><li>Formularfelder ohne Beschriftung</li><li>Buttons und Links ohne erkennbaren Namen (z. B. nur ein Icon)</li><li>Fehlende Seitensprache</li><li>Cookie-Banner, die sich nicht per Tastatur bedienen lassen</li></ul>
<h2>Was der Schnellcheck prüft – und was nicht</h2>
<p>Auf der Startseite läuft ein automatischer Test nach WCAG 2.2 AA (axe-core). Er findet zuverlässig technische Fehler, aber nur einen Teil der Anforderungen. Tastaturbedienung, sinnvolle Reihenfolge, verständliche Sprache und der Checkout brauchen eine manuelle Prüfung.</p>
<h2>Barrierefreiheitserklärung</h2>
<p>Betroffene Dienstleister müssen darüber informieren, wie ihr Angebot die Anforderungen erfüllt. Üblich ist eine eigene Seite, die im Footer verlinkt wird.</p>` },

  {
    slug: "ki-chatbot-kennzeichnen", title: "KI-Chatbot auf der Website: Kennzeichnung nach Art. 50 KI-VO",
    desc: "Seit dem 2. August 2026 müssen Menschen erkennen können, dass sie mit einer KI sprechen. Was das für Chat-Widgets bedeutet.",
    faq: [["Ab wann gilt die Kennzeichnungspflicht?", "Seit dem 2. August 2026. Der KI-Omnibus (Verordnung (EU) 2026/1744) hat diesen Termin nicht verschoben."]],
    body: `<p>Art. 50 Abs. 1 der KI-Verordnung verlangt, dass KI-Systeme, die direkt mit Menschen interagieren, so gestaltet sind, dass die Menschen das erkennen – es sei denn, es ist offensichtlich. Die Pflicht gilt seit dem 2. August 2026.</p>
<h2>Was du tun solltest</h2>
<ul><li>Im Chatfenster klar sagen, dass Antworten von einer KI kommen, z. B. „Du chattest mit unserem KI-Assistenten“.</li><li>Den Chat erst nach einem Klick laden – das löst gleichzeitig das Datenschutzproblem beim Seitenaufruf.</li><li>In der Datenschutzerklärung beschreiben, wohin Chatinhalte gehen, auch an welche KI-Anbieter.</li><li>Einen Weg zu einem Menschen anbieten.</li></ul>
<p>Der Schnellcheck erkennt gängige Chat- und Chatbot-Widgets und prüft, ob die Datenschutzerklärung dazu etwas sagt.</p>` },

  {
    slug: "abmahnung-dsgvo-mitbewerber", title: "Abmahnung wegen DSGVO-Verstoß durch Mitbewerber",
    desc: "Seit EuGH und BGH ist klar: Auch Konkurrenten und Verbände dürfen Datenschutzverstöße verfolgen. Was das für deine Website bedeutet.",
    faq: [["Dürfen Mitbewerber DSGVO-Verstöße abmahnen?", "Ja. Der EuGH hat das am 04.10.2024 erlaubt (C-21/23), der BGH hat es am 27.03.2025 bestätigt (I ZR 222/19)."]],
    body: `<p>Lange war umstritten, ob nur Aufsichtsbehörden Datenschutzverstöße verfolgen dürfen. Der EuGH hat am 04.10.2024 entschieden (C-21/23, „Lindenapotheke“), dass die DSGVO einer Klage durch Mitbewerber nicht entgegensteht. Der BGH hat am 27.03.2025 nachgezogen; auch Verbraucherverbände sind klagebefugt.</p>
<h2>Was das praktisch heißt</h2>
<p>Verstöße, die jeder von außen sehen kann, sind das größte Risiko: Tracking ohne Einwilligung, fehlende Ablehnen-Option, unvollständige Pflichtangaben, Dienste, die in der Datenschutzerklärung fehlen. Genau das misst der Schnellcheck.</p>
<h2>Wenn eine Abmahnung kommt</h2>
<p>Nicht vorschnell unterschreiben oder zahlen. Fristen notieren, Fund dokumentieren und beheben, und eine Anwältin oder einen Anwalt für IT-Recht einschalten.</p>` },
];
