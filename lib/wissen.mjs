// Wissensbereich "DSGVO verstehen" (auf Grundlage des Kursmoduls "DSGVO verstehen – Datenschutz im Zeitalter der KI"). Stand: Dezember 2026. Keine Rechtsberatung.
const EURLEX = "https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX:32016R0679";
const src = (items) => `<h2>Quellen</h2><ul class="sources">${items.map(([t, u]) => `<li>${u ? `<a href="${u}" rel="noopener" target="_blank">${t}</a>` : t}</li>`).join("")}</ul>`;
const merk = (t) => `<p class="merksatz"><b>Merksatz:</b> ${t}</p>`;

export const WISSEN = [
  {
    slug: "was-ist-die-dsgvo", title: "Was ist die DSGVO? Einfach erklärt", short: "Grundlagen",
    desc: "Die DSGVO in einem Satz, in Zahlen und mit Alltagsbeispielen: was die Datenschutz-Grundverordnung regelt, für wen sie gilt und warum sie dich betrifft.",
    faq: [["Was regelt die DSGVO?", "Die Datenschutz-Grundverordnung regelt, wer personenbezogene Daten wann, wofür und wie verarbeiten darf – und welche Rechte die Menschen dabei haben."], ["Muss Deutschland die DSGVO erst umsetzen?", "Nein. Als EU-Verordnung gilt sie seit dem 25. Mai 2018 unmittelbar in allen Mitgliedstaaten. Das deutsche BDSG ergänzt sie nur dort, wo die DSGVO Spielräume lässt."]],
    body: `<p class="lede">Die Datenschutz-Grundverordnung regelt, wer personenbezogene Daten wann, wofür und wie verarbeiten darf – und welche Rechte die Menschen dabei haben.</p>
<h2>Ein ganz normaler Tag voller Daten</h2>
<p>Die Fitness-App zählt um 7 Uhr Schritte und Schlaf, die Navigation kennt um 8:15 Uhr den Arbeitsweg, mittags wird in der Kantine mit Karte bezahlt, am Nachmittag geht eine Online-Bewerbung raus, abends ein Termin in der Arztpraxis, um 21 Uhr eine Frage an einen KI-Chatbot. Bei jedem dieser Schritte entstehen Daten über dich. Die DSGVO beantwortet die Frage: Wer darf damit was tun – und wer entscheidet darüber?</p>
<h2>Die DSGVO in Zahlen</h2>
<ul class="stats wissen-stats"><li class="stat"><b>2016/679</b><span>offizielle Bezeichnung: Verordnung (EU)</span></li><li class="stat"><b>99</b><span>Artikel – das eigentliche Gesetz</span></li><li class="stat"><b>173</b><span>Erwägungsgründe zur Auslegung</span></li><li class="stat"><b>11</b><span>Kapitel, von Grundsätzen bis Sanktionen</span></li></ul>
<p>Eine EU-Verordnung gilt direkt in allen Mitgliedstaaten, ohne dass jedes Land erst ein eigenes Gesetz beschließen muss. In Deutschland ergänzt das Bundesdatenschutzgesetz (BDSG) die DSGVO, etwa beim Beschäftigtendatenschutz und bei der Pflicht zum Datenschutzbeauftragten.</p>
<h2>Warum dich das betrifft</h2>
<ul><li><b>Als Privatperson</b> behältst du die Kontrolle über deine Daten und kannst Rechte wie Auskunft oder Löschung gezielt nutzen.</li>
<li><b>Als Beschäftigte oder Beschäftigter</b> arbeitest du täglich mit Kunden-, Patienten- oder Kollegendaten. Die meisten Datenpannen entstehen im ganz normalen Arbeitsalltag.</li>
<li><b>Als Selbstständige oder Selbstständiger</b> bist du selbst verantwortlich: Pflichten erfüllen, Bußgelder vermeiden und mit gutem Datenschutz Vertrauen gewinnen.</li></ul>
<p>Seit 2018 summieren sich die öffentlich bekannten DSGVO-Bußgelder in Europa auf rund 7 Milliarden Euro (CMS Enforcement Tracker, Jahresbilanz 12/2025).</p>
${merk("Datenschutz ist kein Thema nur für IT oder Rechtsabteilung – er betrifft jeden, der mit Informationen über Menschen arbeitet.")}
${src([["Verordnung (EU) 2016/679 (DSGVO) auf EUR-Lex", EURLEX], ["CMS Enforcement Tracker", "https://www.enforcementtracker.com/"]])}`,
  },
  {
    slug: "personenbezogene-daten", title: "Personenbezogene Daten: Was zählt dazu? (Art. 4 DSGVO)", short: "Personenbezogene Daten",
    desc: "Name, E-Mail, IP-Adresse, Standort: welche Informationen personenbezogen sind, welche besonders geschützt sind (Art. 9) und die Faustregel zum Erkennen.",
    faq: [["Ist die IP-Adresse ein personenbezogenes Datum?", "Ja, in aller Regel. Zusammen mit Informationen des Providers lässt sich über sie eine Person bestimmen. Deshalb ist jede Übertragung der IP-Adresse an Drittanbieter wie Google Fonts datenschutzrelevant."], ["Fallen Firmendaten unter die DSGVO?", "Nein, Daten über Unternehmen als solche nicht. Die Kontaktdaten der Ansprechperson in einer Firma sind aber personenbezogen."]],
    body: `<p class="lede">Personenbezogen sind alle Informationen, die sich auf eine identifizierte oder identifizierbare natürliche Person beziehen (Art. 4 Nr. 1 DSGVO).</p>
<h2>Typische Beispiele</h2>
<ul class="cols"><li>Name</li><li>E-Mail-Adresse</li><li>Telefonnummer</li><li>Anschrift</li><li>IP-Adresse</li><li>Standortdaten</li><li>Foto und Stimme</li><li>Kundennummer</li></ul>
<p><b>Nicht erfasst</b> sind wirklich anonymisierte Daten, etwa Statistiken ohne Personenbezug, und Daten über Unternehmen als solche.</p>
<h2>Besonders geschützt: Art. 9 DSGVO</h2>
<p>Für einige Datenarten gelten strengere Regeln. Ihre Verarbeitung ist grundsätzlich verboten, es sei denn, eine der Ausnahmen in Art. 9 Abs. 2 greift, etwa eine ausdrückliche Einwilligung:</p>
<ul><li>Gesundheitsdaten</li><li>Herkunft und ethnische Zugehörigkeit</li><li>Religion und Weltanschauung</li><li>Politische Meinung</li><li>Gewerkschaftszugehörigkeit</li><li>Genetische und biometrische Daten</li><li>Sexualleben und sexuelle Orientierung</li></ul>
<h2>Warum das für Websites wichtig ist</h2>
<p>Schon beim Aufruf einer Website wird die IP-Adresse übertragen – an deinen Server, aber auch an jeden eingebundenen Drittanbieter wie Google Fonts, YouTube oder ein Analyse-Tool. Genau das misst der <a href="/">Schnellcheck</a>.</p>
${merk("Kann man mit der Information – allein oder zusammen mit anderen – herausfinden, um welchen Menschen es geht? Dann ist es ein personenbezogenes Datum.")}
${src([["Art. 4 und Art. 9 DSGVO", EURLEX]])}`,
  },
  {
    slug: "rollen-verantwortlicher-auftragsverarbeiter", title: "Verantwortlicher, Auftragsverarbeiter, Betroffene: Wer ist wer?", short: "Rollen",
    desc: "Die wichtigsten Rollen der DSGVO an einem Beispiel erklärt: betroffene Person, Verantwortlicher, Auftragsverarbeiter und Aufsichtsbehörde.",
    faq: [["Wer ist Verantwortlicher im Sinne der DSGVO?", "Wer über Zweck und Mittel der Verarbeitung entscheidet – zum Beispiel der Online-Shop, der Bestelldaten erhebt. Er trägt die Pflichten der DSGVO."], ["Brauche ich mit jedem Dienstleister einen AV-Vertrag?", "Mit jedem, der personenbezogene Daten in deinem Auftrag verarbeitet – etwa Newsletter-Dienst, Hoster oder Cloud-Anbieter (Art. 28 DSGVO)."]],
    body: `<p class="lede">Wer über das „Wozu“ und „Wie“ entscheidet, ist verantwortlich – und trägt die Pflichten der DSGVO.</p>
<h2>Die drei Hauptrollen</h2>
<dl class="facts"><dt>Betroffene Person</dt><dd>Der Mensch, um dessen Daten es geht – zum Beispiel die Kundin.</dd>
<dt>Verantwortlicher</dt><dd>Entscheidet über Zweck und Mittel der Verarbeitung – zum Beispiel der Online-Shop (Art. 4 Nr. 7).</dd>
<dt>Auftragsverarbeiter</dt><dd>Verarbeitet Daten im Auftrag und nach Weisung des Verantwortlichen – zum Beispiel der Newsletter-Dienst (Art. 4 Nr. 8, Art. 28).</dd></dl>
<p>Die Kundin gibt dem Shop ihre Daten, der Shop beauftragt den Newsletter-Dienst. Für den Dienstleister braucht der Shop einen Auftragsverarbeitungsvertrag (AV-Vertrag).</p>
<h2>Aufsichtsbehörden</h2>
<p>Sie kontrollieren, beraten und verhängen Bußgelder. In Deutschland sind das die Landesdatenschutzbeauftragten und für Bundesbehörden sowie Telekommunikation der oder die Bundesbeauftragte für den Datenschutz (BfDI). Sie beraten auch kleine Betriebe.</p>
<h2>Was „Verarbeitung“ bedeutet</h2>
<p>Jeder Umgang mit Daten: erheben, speichern, nutzen, weitergeben, löschen (Art. 4 Nr. 2). Auch das bloße Einbinden eines fremden Skripts, das die IP-Adresse deiner Besucher erhält, ist eine Verarbeitung – für die du nach dem EuGH-Urteil „Fashion ID“ mitverantwortlich bist (siehe <a href="/quellen/#fashionid">Quellen</a>).</p>
${merk("Verantwortlich bleibt immer die Unternehmensleitung. Wer Dienstleister einsetzt, gibt die Verantwortung nicht ab.")}
${src([["Art. 4, Art. 28 DSGVO", EURLEX], ["BfDI", "https://www.bfdi.bund.de/"]])}`,
  },
  {
    slug: "geschichte-und-geltung", title: "Geschichte der DSGVO: Von Hessen 1970 bis heute", short: "Geschichte & Geltung",
    desc: "Warum Europa Datenschutz so ernst nimmt: Meilensteine von 1970 bis 2026, seit wann die DSGVO gilt, wo sie gilt (Marktortprinzip) und was sich seit 2018 geändert hat.",
    faq: [["Seit wann gilt die DSGVO?", "Beschlossen am 27. April 2016, in Kraft getreten am 24. Mai 2016, verbindlich anwendbar seit dem 25. Mai 2018."], ["Gilt die DSGVO auch für Unternehmen außerhalb der EU?", "Ja, wenn sie Menschen in der EU Waren oder Dienste anbieten oder ihr Verhalten beobachten, etwa durch Tracking (Marktortprinzip, Art. 3 Abs. 2)."]],
    body: `<p class="lede">Wer Daten über Menschen hat, hat Macht über sie. Datenschutz schützt deshalb nicht Daten, sondern Menschen.</p>
<h2>Warum Europa Datenschutz so ernst nimmt</h2>
<ul><li><b>Lehren aus der Geschichte:</b> Im Nationalsozialismus und in der DDR wurden Daten und Akten genutzt, um Menschen zu verfolgen und zu überwachen.</li>
<li><b>Volkszählungsurteil 1983:</b> Das Bundesverfassungsgericht erkennt das Recht auf informationelle Selbstbestimmung an – jeder soll selbst über seine Daten bestimmen.</li>
<li><b>Ein europäisches Grundrecht:</b> Die Charta der Grundrechte der EU schützt personenbezogene Daten ausdrücklich in Art. 8.</li></ul>
<h2>Meilensteine</h2>
<ol class="timeline">
<li><b>1970</b> Hessen verabschiedet das weltweit erste Datenschutzgesetz.</li>
<li><b>1977</b> Erstes Bundesdatenschutzgesetz für ganz Deutschland.</li>
<li><b>1983</b> Volkszählungsurteil des Bundesverfassungsgerichts.</li>
<li><b>1995</b> EU-Datenschutz-Richtlinie 95/46/EG.</li>
<li><b>2000</b> EU-Grundrechtecharta mit Art. 8.</li>
<li><b>2012</b> Die EU-Kommission schlägt die DSGVO vor.</li>
<li><b>2013</b> Snowden-Enthüllungen.</li>
<li><b>2014</b> EuGH: Recht auf Vergessenwerden.</li>
<li><b>27.04.2016</b> DSGVO beschlossen, in Kraft am 24.05.2016.</li>
<li><b>25.05.2018</b> DSGVO verbindlich anwendbar in der ganzen EU.</li></ol>
<p>„In Kraft“ heißt: Das Gesetz existiert. „Anwendbar“ heißt: Man muss sich daran halten. Bei der DSGVO lagen zwei Jahre Übergangszeit dazwischen.</p>
<h2>Entwicklungen seit 2018</h2>
<ul><li><b>2020:</b> EuGH „Schrems II“ – das Privacy Shield für USA-Transfers ist ungültig.</li>
<li><b>2023:</b> Rekordbußgeld von 1,2 Mrd. € gegen Meta wegen Datentransfers in die USA; neues EU-US Data Privacy Framework.</li>
<li><b>2024:</b> Der AI Act tritt in Kraft und ergänzt die DSGVO für KI-Systeme.</li>
<li><b>2025:</b> Die EU-Kommission schlägt mit dem „Digital Omnibus“ Änderungen auch an der DSGVO vor.</li>
<li><b>2026:</b> Der Rat legt seine Position fest; das Bundeskabinett will die nationale Pflicht zum Datenschutzbeauftragten nach § 38 BDSG streichen. Beides ist noch nicht beschlossen.</li></ul>
<h2>Wo die DSGVO gilt</h2>
<ul><li><b>Niederlassung in der EU:</b> Unternehmen mit Sitz in der EU – egal, wo die Daten verarbeitet werden (Art. 3 Abs. 1).</li>
<li><b>Angebot an Menschen in der EU:</b> auch Anbieter aus den USA oder Asien (Art. 3 Abs. 2 lit. a).</li>
<li><b>Beobachtung von Verhalten:</b> etwa Tracking und Profilbildung von Menschen in der EU (Art. 3 Abs. 2 lit. b).</li>
<li><b>Geografisch:</b> alle 27 EU-Staaten plus Norwegen, Island und Liechtenstein (EWR).</li>
<li><b>Ausnahme:</b> rein private und familiäre Tätigkeiten.</li></ul>
${merk("Reformen werden diskutiert, sind aber noch nicht beschlossen. Bis dahin ist die DSGVO unverändert verbindlich (Stand: Dezember 2026).")}
${src([["DSGVO, Art. 3", EURLEX], ["Charta der Grundrechte der EU, Art. 8", "https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX:12012P/TXT"]])}`,
  },
  {
    slug: "grundsaetze-und-rechtsgrundlagen", title: "Die 7 Grundsätze (Art. 5) und 6 Rechtsgrundlagen (Art. 6) der DSGVO", short: "Grundsätze & Rechtsgrundlagen",
    desc: "Rechtmäßigkeit, Zweckbindung, Datenminimierung & Co. sowie die sechs Erlaubnisse für Datenverarbeitung – mit Beispielen und Merkhilfe.",
    faq: [["Ist Datenverarbeitung ohne Einwilligung erlaubt?", "Ja, wenn eine andere Rechtsgrundlage aus Art. 6 greift: Vertrag, rechtliche Pflicht, lebenswichtige Interessen, öffentliche Aufgabe oder berechtigtes Interesse."], ["Was bedeutet Rechenschaftspflicht?", "Du musst die Einhaltung der Grundsätze jederzeit nachweisen können (Art. 5 Abs. 2) – etwa mit Verarbeitungsverzeichnis, Verträgen und dokumentierten Abwägungen."]],
    body: `<p class="lede">Grundprinzip: Datenverarbeitung ist verboten – außer eine der sechs Erlaubnisse greift. Und sie muss sieben Grundsätze einhalten.</p>
<h2>Die 7 Grundsätze (Art. 5)</h2>
<dl class="facts"><dt>Rechtmäßigkeit & Transparenz</dt><dd>Nur mit Erlaubnis und offen erklärt.</dd>
<dt>Zweckbindung</dt><dd>Nur für den vorher festgelegten Zweck.</dd>
<dt>Datenminimierung</dt><dd>Nur so viele Daten wie wirklich nötig.</dd>
<dt>Richtigkeit</dt><dd>Daten aktuell und korrekt halten.</dd>
<dt>Speicherbegrenzung</dt><dd>Löschen, sobald der Zweck erfüllt ist.</dd>
<dt>Integrität & Vertraulichkeit</dt><dd>Daten vor Verlust und unbefugtem Zugriff schützen.</dd>
<dt>Rechenschaftspflicht</dt><dd>Einhaltung jederzeit nachweisen können.</dd></dl>
<p><b>Merkhilfe:</b> Nur so viel wie nötig, nur so lange wie nötig, nur wofür gesagt – sicher aufbewahrt und belegbar.</p>
<h2>Die 6 Rechtsgrundlagen (Art. 6 Abs. 1)</h2>
<ol><li><b>Einwilligung</b> – die Person stimmt freiwillig zu, z. B. bei der Newsletter-Anmeldung.</li>
<li><b>Vertrag</b> – nötig, um einen Vertrag zu erfüllen, z. B. die Lieferadresse.</li>
<li><b>Rechtliche Pflicht</b> – ein Gesetz verlangt es, z. B. Rechnungen aufbewahren.</li>
<li><b>Lebenswichtige Interessen</b> – Schutz von Leben und Gesundheit, z. B. im medizinischen Notfall.</li>
<li><b>Öffentliche Aufgabe</b> – Behörden erfüllen ihre Aufgaben, z. B. das Meldeamt.</li>
<li><b>Berechtigtes Interesse</b> – nach Abwägung, z. B. Betrugsprävention.</li></ol>
<h2>Auf der Website: Einwilligung ist oft Pflicht</h2>
<p>Für Cookies und das Auslesen von Endgeräten gilt zusätzlich § 25 TDDDG: Was nicht unbedingt erforderlich ist, braucht eine Einwilligung – unabhängig von Art. 6. Deshalb dürfen Analyse- und Marketing-Tools erst nach dem Klick auf „Akzeptieren“ laden. In unserer <a href="/studie/">Studie</a> hielt sich gut jede fünfte Website nicht daran.</p>
${merk("Ohne Rechtsgrundlage keine Verarbeitung. Und eine Einwilligung ist jederzeit widerrufbar – sie ist nicht automatisch die beste Grundlage.")}
${src([["Art. 5 und Art. 6 DSGVO", EURLEX], ["§ 25 TDDDG", "https://www.gesetze-im-internet.de/ttdsg/__25.html"]])}`,
  },
  {
    slug: "betroffenenrechte", title: "Deine Rechte nach der DSGVO: Auskunft, Löschung, Widerspruch & Co.", short: "Betroffenenrechte",
    desc: "Die acht wichtigsten Rechte betroffener Personen von Art. 15 bis Art. 77 DSGVO – und wie schnell Unternehmen antworten müssen.",
    faq: [["Wie schnell muss ein Unternehmen auf ein Auskunftsersuchen antworten?", "In der Regel innerhalb eines Monats (Art. 12 Abs. 3 DSGVO). Bei komplexen Anfragen ist eine Verlängerung um zwei weitere Monate möglich, muss aber begründet mitgeteilt werden."], ["Darf eine KI allein über mich entscheiden?", "Grundsätzlich nicht, wenn die Entscheidung rechtliche Wirkung hat oder dich erheblich beeinträchtigt (Art. 22 DSGVO) – es sei denn, eine der engen Ausnahmen greift."]],
    body: `<p class="lede">Die DSGVO gibt jedem Menschen konkrete Rechte gegenüber Unternehmen und Behörden. Unternehmen müssen in der Regel innerhalb eines Monats antworten (Art. 12 Abs. 3).</p>
<dl class="facts"><dt>Auskunft (Art. 15)</dt><dd>Erfahren, welche Daten gespeichert sind, woher sie stammen und wer sie bekommt.</dd>
<dt>Berichtigung (Art. 16)</dt><dd>Falsche Daten korrigieren lassen.</dd>
<dt>Löschung (Art. 17)</dt><dd>Das „Recht auf Vergessenwerden“.</dd>
<dt>Einschränkung (Art. 18)</dt><dd>Die Verarbeitung vorübergehend stoppen.</dd>
<dt>Datenübertragbarkeit (Art. 20)</dt><dd>Daten zum neuen Anbieter mitnehmen.</dd>
<dt>Widerspruch (Art. 21)</dt><dd>Zum Beispiel gegen Werbung – jederzeit.</dd>
<dt>Automatisierte Entscheidungen (Art. 22)</dt><dd>Kein Urteil allein durch Maschinen.</dd>
<dt>Beschwerde (Art. 77)</dt><dd>Bei der Aufsichtsbehörde melden.</dd></dl>
<h2>Für Unternehmen heißt das</h2>
<p>Lege fest, wer Anfragen annimmt, wie du die Identität prüfst und wo du die Daten findest. Ein einfacher Ablauf mit Fristenkontrolle verhindert, dass eine Anfrage liegen bleibt. In der Datenschutzerklärung müssen diese Rechte genannt sein – das prüft der <a href="/">Schnellcheck</a> automatisch.</p>
${merk("Das Recht nach Art. 22 wird mit KI besonders wichtig: Entscheidungen mit erheblicher Wirkung brauchen in der Regel einen Menschen.")}
${src([["Art. 12–22 und Art. 77 DSGVO", EURLEX]])}`,
  },
  {
    slug: "pflichten-fuer-unternehmen", title: "DSGVO-Pflichten für Unternehmen und Selbstständige: die 8 Bausteine", short: "Pflichten",
    desc: "Informieren, dokumentieren, absichern, Verträge, Pannen melden, Risiken prüfen, Privacy by Design, Datenschutzbeauftragter – die acht Pflichten mit Artikelangaben.",
    faq: [["Gilt die DSGVO auch für kleine Betriebe?", "Ja. Sie gilt unabhängig von der Unternehmensgröße – auch für Selbstständige und Vereine. Einige Pflichten wie der Datenschutzbeauftragte hängen aber von Größe und Tätigkeit ab."], ["Ab wann brauche ich einen Datenschutzbeauftragten?", "Nach Art. 37 DSGVO bei bestimmten Kerntätigkeiten, in Deutschland zusätzlich nach § 38 BDSG in der Regel ab 20 Personen, die ständig mit der automatisierten Verarbeitung personenbezogener Daten beschäftigt sind. Eine Streichung dieser nationalen Regel ist geplant, aber nicht beschlossen (Stand Dezember 2026)."]],
    body: `<p class="lede">Diese acht Pflichten sind das Gerüst jedes Datenschutzkonzepts. Welche davon dich betreffen, zeigt die <a href="/checkliste/">DSGVO-Checkliste für deine Branche</a>.</p>
<dl class="facts"><dt>Informieren</dt><dd>Datenschutzhinweise nach Art. 13/14, z. B. auf der Website.</dd>
<dt>Dokumentieren</dt><dd>Verzeichnis der Verarbeitungstätigkeiten (Art. 30).</dd>
<dt>Absichern</dt><dd>Technische und organisatorische Maßnahmen (Art. 32).</dd>
<dt>Verträge schließen</dt><dd>Auftragsverarbeitungsvertrag mit Dienstleistern (Art. 28).</dd>
<dt>Pannen melden</dt><dd>Datenpanne binnen 72 Stunden an die Behörde (Art. 33).</dd>
<dt>Risiken prüfen</dt><dd>Datenschutz-Folgenabschätzung bei hohem Risiko (Art. 35).</dd>
<dt>Datenschutz einbauen</dt><dd>Privacy by Design und by Default (Art. 25).</dd>
<dt>Beauftragte benennen</dt><dd>Datenschutzbeauftragter (Art. 37, in Deutschland zusätzlich § 38 BDSG).</dd></dl>
<h2>So ist Datenschutz im Unternehmen organisiert</h2>
<ol><li><b>Geschäftsführung</b> – trägt die Verantwortung.</li><li><b>Datenschutzbeauftragter</b> – berät und kontrolliert, weisungsfrei.</li><li><b>Koordinatoren</b> – Ansprechpartner in den Fachbereichen.</li><li><b>Alle Mitarbeitenden</b> – geschult und sensibilisiert.</li></ol>
<p>Werkzeuge im Alltag: Datenschutzmanagementsystem, Verarbeitungsverzeichnis, Löschkonzept, regelmäßige Schulungen, Audits und ein Notfallplan für Datenpannen. Es gibt kein „Konzernprivileg“: Auch Datenflüsse zwischen Tochterfirmen brauchen eine Rechtsgrundlage.</p>
<h2>Was sonst noch zu beachten ist</h2>
<ul><li><b>BDSG:</b> deutsches Ergänzungsgesetz, z. B. für Beschäftigtendaten.</li><li><b>TDDDG:</b> Cookies und Zugriff auf Endgeräte (§ 25) – der Grund für Cookie-Banner.</li><li><b>AI Act:</b> Regeln für KI-Systeme nach Risiko, Pflicht zur KI-Kompetenz.</li><li><b>NIS2:</b> Cybersicherheitspflichten für viele Unternehmen.</li><li><b>Data Act:</b> seit September 2025 Zugang zu Daten aus vernetzten Geräten.</li><li><b>Arbeitsrecht:</b> Der Betriebsrat bestimmt bei Überwachungstechnik mit (§ 87 BetrVG).</li></ul>
${merk("Datenschutz schützt Menschen, Datensicherheit schützt Daten und Systeme. Du brauchst beides.")}
${src([["DSGVO, Art. 13, 25, 28, 30, 32–37", EURLEX], ["§ 38 BDSG", "https://www.gesetze-im-internet.de/bdsg_2018/__38.html"], ["§ 87 BetrVG", "https://www.gesetze-im-internet.de/betrvg/__87.html"]])}`,
  },
  {
    slug: "datenpanne-72-stunden", title: "Datenpanne: Was in den 72 Stunden zu tun ist (Art. 33 DSGVO)", short: "Datenpanne",
    desc: "Entdecken, eindämmen, bewerten, melden, informieren, dokumentieren: der Ablauf bei einer Datenschutzverletzung Schritt für Schritt.",
    faq: [["Wann beginnt die 72-Stunden-Frist?", "Sobald die Panne bekannt wird – nicht erst, wenn sie vollständig aufgeklärt ist. Informationen können nachgereicht werden (Art. 33 Abs. 4)."], ["Muss jede Datenpanne gemeldet werden?", "An die Behörde nicht, wenn sie voraussichtlich zu keinem Risiko für die Betroffenen führt. Dokumentiert werden muss aber jede Panne (Art. 33 Abs. 5)."]],
    body: `<p class="lede">Eine falsch versendete E-Mail, ein verlorener Laptop, ein gehacktes Konto: Datenpannen passieren im Alltag. Entscheidend ist, was danach passiert.</p>
<ol class="timeline">
<li><b>Stunde 0 – Entdecken:</b> Panne erkennen und sofort intern melden.</li>
<li><b>Sofort – Eindämmen:</b> Schaden begrenzen, z. B. Zugänge sperren, Passwörter ändern.</li>
<li><b>Stunde 1–24 – Bewerten:</b> Welches Risiko besteht für die Betroffenen?</li>
<li><b>Bis Stunde 72 – Melden:</b> an die zuständige Aufsichtsbehörde (Art. 33).</li>
<li><b>Unverzüglich – Informieren:</b> Betroffene bei hohem Risiko benachrichtigen (Art. 34).</li>
<li><b>Immer – Dokumentieren:</b> Jede Panne festhalten, auch wenn sie nicht meldepflichtig ist.</li></ol>
<h2>Vorbereitung ist alles</h2>
<p>Lege vorher fest, wer intern Pannen entgegennimmt, wer bewertet und wer meldet. Halte die Meldeformulare deiner Landesdatenschutzbehörde griffbereit. Ein einseitiger Notfallplan reicht für kleine Betriebe oft aus – er gehört in jede <a href="/checkliste/">DSGVO-Checkliste</a>.</p>
${merk("Die 72-Stunden-Frist beginnt, sobald die Panne bekannt wird. Intern lieber einmal zu viel melden.")}
${src([["Art. 33 und 34 DSGVO", EURLEX], ["Datenschutzkonferenz (DSK)", "https://www.datenschutzkonferenz-online.de/"]])}`,
  },
  {
    slug: "bussgelder", title: "DSGVO-Bußgelder: Höhe, Rekordfälle und weitere Folgen", short: "Bußgelder",
    desc: "Bis 20 Mio. € oder 4 % des Jahresumsatzes: die höchsten DSGVO-Bußgelder (Meta, Amazon, TikTok), Schadensersatz nach Art. 82 und Abmahnungen.",
    faq: [["Wie hoch kann ein DSGVO-Bußgeld sein?", "Bis zu 20 Mio. € oder 4 % des weltweiten Jahresumsatzes, je nachdem, was höher ist – etwa bei Verstößen gegen Grundsätze, Betroffenenrechte oder Drittlandtransfers (Art. 83 Abs. 5)."], ["Werden auch kleine Betriebe bestraft?", "Ja. Behörden prüfen den Einzelfall und berücksichtigen Größe, Schwere und Kooperation. Für kleine Betriebe sind Schadensersatzforderungen und Abmahnungen oft das größere Risiko."]],
    body: `<p class="lede">Die DSGVO kennt Bußgelder bis 20 Mio. € oder 4 % des weltweiten Jahresumsatzes. Öffentlich bekannt sind seit 2018 rund 7 Mrd. € (CMS Enforcement Tracker, Stand Ende 2025).</p>
<h2>Die drei höchsten DSGVO-Bußgelder</h2>
<div class="bars"><div class="bar-row" tabindex="0" title="Meta (2023): 1.200 Mio. €"><span class="bl">Meta (2023) <small>Datentransfers in die USA</small></span><span class="bt"><i style="width:100%"></i></span><b>1.200 Mio. €</b></div>
<div class="bar-row" tabindex="0" title="Amazon (2021): 746 Mio. €"><span class="bl">Amazon (2021)</span><span class="bt"><i style="width:62.2%"></i></span><b>746 Mio. €</b></div>
<div class="bar-row" tabindex="0" title="TikTok (2025): 530 Mio. €"><span class="bl">TikTok (2025) <small>Datentransfers nach China</small></span><span class="bt"><i style="width:44.2%"></i></span><b>530 Mio. €</b></div></div>
<h2>Weitere Folgen</h2>
<ul><li><b>Schadensersatz für Betroffene (Art. 82)</b> – schon für immaterielle Schäden, etwa 100 € für ungefragt geladene Google Fonts (LG München I, 3 O 17493/20).</li><li><b>Abmahnungen und Anordnungen</b> durch Behörden, Verbände und Mitbewerber.</li><li><b>Vertrauens- und Imageverlust.</b></li></ul>
<h2>Fallbeispiel: ChatGPT in Italien</h2>
<ol class="timeline"><li><b>März 2023:</b> Die italienische Datenschutzbehörde sperrt ChatGPT vorübergehend; nach Nachbesserungen wird es wieder freigegeben.</li>
<li><b>Dezember 2024:</b> 15 Mio. € Bußgeld und die Pflicht zu einer sechsmonatigen Informationskampagne.</li>
<li><b>18. März 2026:</b> Das Gericht in Rom hebt Bußgeld und Anordnung auf.</li></ol>
${merk("Behörden prüfen den Einzelfall, und Bußgelder können vor Gericht angefochten werden. Bei vielen KI-Fragen ist die Rechtslage noch in Bewegung.")}
${src([["Art. 82, 83 DSGVO", EURLEX], ["CMS Enforcement Tracker", "https://www.enforcementtracker.com/"], ["Tribunale di Roma, Urteil vom 18.03.2026 (Bericht diritto.it)", "https://www.diritto.it/open-ai-annullata-la-sanzione-del-garante-privacy/"]])}`,
  },
  {
    slug: "dsgvo-und-ki", title: "DSGVO und KI: Was gilt für ChatGPT, Chatbots und KI-Tools?", short: "DSGVO & KI",
    desc: "Wo KI und DSGVO aufeinandertreffen, die großen Spannungsfelder, das Zusammenspiel mit dem AI Act und eine 5-Schritte-Prüfung für Kundendaten im KI-Chatbot.",
    faq: [["Darf ich Kundendaten in ChatGPT eingeben?", "Nur nach Prüfung: Rechtsgrundlage, Auftragsverarbeitungsvertrag (Business-Version), Training abgeschaltet und abgesicherter Drittlandtransfer. Am sichersten sind anonymisierte Daten oder Platzhalter wie „Kunde A“."], ["Ersetzt der AI Act die DSGVO?", "Nein. Der AI Act regelt KI-Systeme nach ihrem Risiko, die DSGVO schützt personenbezogene Daten – beide gelten nebeneinander."], ["Wann gelten die Hochrisiko-Pflichten des AI Act?", "Nach der Verschiebung durch die Verordnung (EU) 2026/1744 ab dem 2. Dezember 2027 für eigenständige Hochrisiko-Systeme (Anhang III) und ab dem 2. August 2028 für Hochrisiko-KI in Produkten."]],
    body: `<p class="lede">Sobald personenbezogene Daten im Spiel sind, gilt die DSGVO – auch beim Einsatz von KI. Es gibt keine KI-Ausnahme.</p>
<h2>Wo KI und DSGVO aufeinandertreffen</h2>
<ol><li><b>Training:</b> Personendaten in Trainingsdaten, oft aus dem Internet.</li><li><b>Modell:</b> Kann Daten „erinnern“ – ist nicht automatisch anonym (EDSA, Stellungnahme 28/2024).</li><li><b>Eingabe:</b> Prompts enthalten oft Kunden- oder Mitarbeiterdaten.</li><li><b>Ausgabe:</b> Falsche Aussagen über echte Personen sind möglich.</li><li><b>Entscheidung:</b> Entscheidet KI über Menschen, ist Art. 22 zu beachten.</li></ol>
<h2>Die großen Spannungsfelder</h2>
<div class="scroll"><table><thead><tr><th scope="col">DSGVO verlangt</th><th scope="col">KI braucht oder bewirkt</th></tr></thead><tbody>
<tr><td>Datenminimierung</td><td>„Mehr Daten = besseres Modell“</td></tr><tr><td>Zweckbindung</td><td>Allzweck-Modelle für viele Aufgaben</td></tr><tr><td>Transparenz</td><td>Entscheidungen als „Blackbox“</td></tr><tr><td>Recht auf Löschung</td><td>Vergessen im Modell ist schwierig</td></tr><tr><td>Richtigkeit</td><td>Halluzinationen über reale Personen</td></tr></tbody></table></div>
<h2>DSGVO und AI Act im Zusammenspiel</h2>
<p>Die DSGVO schützt personenbezogene Daten – mit oder ohne KI. Der AI Act regelt KI-Systeme nach ihrem Risiko: Verbote, Hochrisiko-Pflichten und Transparenz.</p>
<ol class="timeline"><li><b>01.08.2024</b> AI Act in Kraft</li><li><b>02.02.2025</b> Verbote und Pflicht zur KI-Kompetenz</li><li><b>02.08.2025</b> Regeln für Allzweck-KI-Modelle</li><li><b>02.08.2026</b> Transparenzpflichten, z. B. Kennzeichnung von Chatbots (<a href="/ratgeber/ki-chatbot-kennzeichnen">Ratgeber</a>)</li><li><b>02.12.2027</b> Hochrisiko-Systeme nach Anhang III (verschoben durch VO (EU) 2026/1744)</li><li><b>02.08.2028</b> Hochrisiko-KI in Produkten</li></ol>
<h2>Praxisfrage: Kundendaten im KI-Chatbot?</h2>
<ol><li><b>Personenbezug?</b> Enthält die Eingabe Daten über Menschen?</li><li><b>Rechtsgrundlage?</b> Ist die Nutzung nach Art. 6 erlaubt?</li><li><b>Vertrag?</b> Gibt es einen AV-Vertrag mit dem Anbieter?</li><li><b>Training?</b> Werden Eingaben zum Trainieren genutzt? Dann abschalten.</li><li><b>Speicherort?</b> Drittland wie die USA: Ist der Transfer abgesichert?</li></ol>
<p><b>So geht’s:</b> Daten anonymisieren oder Platzhalter nutzen („Kunde A“), Business-Version mit AV-Vertrag einsetzen, Training abschalten. <b>Vermeiden:</b> Namen, Gesundheitsdaten, Personalakten oder Kundenlisten in kostenlose Privat-Accounts kopieren.</p>
${merk("Was du nicht auf eine Postkarte schreiben würdest, gehört ohne Prüfung auch nicht in einen KI-Chatbot.")}
${src([["Verordnung (EU) 2024/1689 (AI Act)", "https://eur-lex.europa.eu/eli/reg/2024/1689/oj"], ["EU-Kommission: AI Omnibus tritt in Kraft", "https://digital-strategy.ec.europa.eu/de/news/ai-omnibus-enters-force"], ["EDSA (EDPB), Stellungnahme 28/2024 zu KI-Modellen", "https://www.edpb.europa.eu/"], ["Art. 22 DSGVO", EURLEX]])}`,
  },
  {
    slug: "mythen-und-fakten", title: "5 DSGVO-Mythen im Faktencheck", short: "Mythen & Fakten",
    desc: "„Wir sind zu klein für die DSGVO“, „Mit Einwilligung ist alles erlaubt“, „Ich habe nichts zu verbergen“ – fünf verbreitete Irrtümer und was wirklich gilt. Plus Vor- und Nachteile der DSGVO.",
    faq: [["Gilt die DSGVO auch für Papierakten?", "Ja, wenn sie geordnet sind – etwa Karteikarten, Ordner oder Personalakten (Art. 2 Abs. 1 DSGVO)."], ["Ist mit einer Einwilligung alles erlaubt?", "Nein. Einwilligungen sind jederzeit widerrufbar, müssen freiwillig und informiert sein und sind oft nicht die passende Rechtsgrundlage."]],
    body: `<p class="lede">Rund um die DSGVO halten sich hartnäckige Irrtümer. Hier ist, was wirklich gilt.</p>
<div class="scroll"><table><thead><tr><th scope="col">Mythos</th><th scope="col">Fakt</th></tr></thead><tbody>
<tr><td>„Wir sind zu klein für die DSGVO.“</td><td>Die DSGVO gilt unabhängig von der Unternehmensgröße – auch für Selbstständige und Vereine.</td></tr>
<tr><td>„Das betrifft nur Online-Daten.“</td><td>Auch geordnete Papierakten, Karteikarten und Ordner fallen darunter.</td></tr>
<tr><td>„Mit Einwilligung ist alles erlaubt.“</td><td>Einwilligungen sind jederzeit widerrufbar und oft nicht die passende Rechtsgrundlage.</td></tr>
<tr><td>„Firmendaten sind auch geschützt.“</td><td>Die DSGVO schützt nur natürliche Personen – nicht Unternehmen als solche.</td></tr>
<tr><td>„Ich habe nichts zu verbergen.“</td><td>Datenschutz schützt vor Missbrauch, Diskriminierung und Manipulation – nicht nur Geheimnisse.</td></tr></tbody></table></div>
<h2>Vor- und Nachteile der DSGVO</h2>
<div class="procon"><div><h3>Vorteile</h3><ul><li>Ein einheitliches Recht in ganz Europa</li><li>Starke Rechte und mehr Kontrolle für Bürgerinnen und Bürger</li><li>Vertrauen als Wettbewerbsvorteil</li><li>Weltweites Vorbild für Datenschutzgesetze</li><li>Mehr Bewusstsein für IT-Sicherheit</li></ul></div>
<div><h3>Nachteile & Kritik</h3><ul><li>Hoher Aufwand, besonders für kleine Betriebe</li><li>Unbestimmte Begriffe, Rechtsunsicherheit</li><li>Unterschiedliche Auslegung durch Behörden</li><li>„Cookie-Banner-Müdigkeit“ bei Nutzern</li><li>Spannungsfeld zu Innovation und KI</li></ul></div></div>
${merk("Die DSGVO gilt für alle, die mit Daten über Menschen arbeiten. Mit einer Checkliste für deine Situation wird sie überschaubar.")}
${src([["Art. 2 DSGVO", EURLEX], ["Datenschutzkonferenz: Kurzpapiere", "https://www.datenschutzkonferenz-online.de/kurzpapiere.html"]])}`,
  },
];
