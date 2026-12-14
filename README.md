# DSGVO-Schnellcheck v5 Deluxe

Domain eingeben → die Seite wird in einem echten Browser geöffnet und in **drei Phasen** gemessen:

1. **Erster Aufruf**: alles, was vor jeder Entscheidung lädt (Anfragen, Cookies, localStorage, Screenshot, einmal durchscrollen)
2. **„Ablehnen“** klicken (notfalls über die zweite Ebene): Laufen Tracker weiter, werden Cookies gesetzt?
3. **„Akzeptieren“** in einer frischen Sitzung: Welche Dienste starten korrekt erst nach Zustimmung?

Dazu: Impressum und Datenschutzerklärung lesen und mit den gemessenen Diensten abgleichen, Banner-Gestaltung messen (Ablehnen auf erster Ebene, Größenverhältnis, vorausgewählte Häkchen), Google Consent Mode erkennen, Sicherheit, Barrierefreiheit (axe-core, WCAG 2.2 AA) und KI-Chat-Widgets.

## Neu gegenüber v4

| Bereich | v4 | v5 |
|---|---|---|
| Ablauf | synchron, eine Anfrage | Hintergrund-Job + Polling, Fortschrittsanzeige, Teilen-Link `?id=` |
| Messung | vor Einwilligung, Ablehnen (nur 1. Ebene) | + Scrollen, + 2. Ebene, + Akzeptieren-Sitzung, + iFrames/Shadow DOM, + localStorage |
| Banner | Buttons vorhanden? | + Größenverhältnis/Textlink („Nudging“), + vorausgewählte Häkchen |
| Dienste | 12 | 65, ein Katalog für Scanner, Bericht und SEO-Seiten |
| Rechtstexte | Pflichtangaben, Dienste-Abgleich | + TMG/TTDSG/RStV veraltet, OS-Plattform-Link, Privacy Shield, Drittland, Stand-Datum, eingeklappte Abschnitte |
| Neu | – | Consent Mode (gcs), KI-Chat (Art. 50 KI-VO), BFSG/axe-core, Mixed Content, HTTP→HTTPS |
| Code-Fixes | 5 Schnipsel | passend zum erkannten Consent-Tool (Cookiebot, Usercentrics, OneTrust, Klaro, consentmanager), Server-Varianten |
| Bericht | Note + Liste | Prüfstempel, 4 Teilnoten, Messprotokoll, Filter, erledigt-Haken, Vergleich mit letzter Prüfung, PDF mit „Bericht für“, JSON |
| Betrieb | Netlify | Netlify **oder** eigener Server/Docker (deutsche IP), CLI mit CSV-Batch, wöchentliches Monitoring mit Webhook |
| SEO | 4 Seiten | 65 Dienste-Seiten + 14 Ratgeber + Übersichten, FAQ- und Breadcrumb-Schema |
| Eigene Seite | – | keine externen Ressourcen, Schriften lokal, strikte CSP ohne `unsafe-inline` für Skripte |

## Aufbau

```
lib/net.mjs        SSRF-Schutz (DNS, Weiterleitungen, jeder Browser-Request), Eingabeprüfung
lib/catalog.mjs    65 Dienste + Consent-Tools (eine Quelle für alles)
lib/scanner.mjs    Beweise sammeln: Browser (2 Sitzungen) oder Quelltext-Fallback
lib/analyze.mjs    Befunde, Teilnoten, Note
lib/fixes.mjs      Code-Schnipsel
lib/jobs.mjs       Jobs, Rate-Limit, Cache, Verlauf, Vergleich, Alarm, Aufräumen
lib/store.mjs      Netlify Blobs (Frankfurt) oder Dateisystem
lib/guides.mjs     Ratgeber-Texte
netlify/functions  scan-start, scan-run (Background), scan-status, cleanup (täglich), watch (wöchentlich)
server.mjs         eigener Server mit Warteschlange
cli.mjs            Kommandozeile, CSV-Batch
build.mjs          statische Seiten nach public/
src/               index.html, app.js, style.css, config.json, Schriften, Demo
test/              Testseite mit bekannten Verstößen + Tests
```

## Variante A: Netlify

1. Repo pushen, mit Netlify verbinden. Build-Befehl und Functions stehen in `netlify.toml`.
2. Umgebungsvariablen setzen (siehe `.env.example`), mindestens:
   - `BROWSER_WS` – Remote-Browser, **EU-Region**: `wss://production-ams.browserless.io?token=…` (oder `production-lon`). Ohne Wert gibt es nur den Quelltext-Modus.
   - `RL_SALT` – beliebiger geheimer Wert für das Rate-Limit-Hashing.
3. `src/config.json` → `operator` ausfüllen (Impressum/Datenschutz werden daraus erzeugt, sonst bleiben sie `noindex`-Vorlagen). Optional `offer.url` (dein Angebot) und `partners` (Affiliate, als „Anzeige“ markiert).
4. Deployen. Die Scan-Daten liegen in Netlify Blobs, Region `eu-central-1`.

Hinweise:
- Background Functions (bis 15 Min.) sind laut Netlify-Doku auf den Credit-Plänen inkl. Free verfügbar. Ohne sie: `RUN_MODE=sync` (Scan in der Anfrage, max. 60 s).
- Die Functions-Region ist standardmäßig Ohio; für die Messung zählt aber der Standort des Browsers (`BROWSER_WS`). Die Region `fra` für Functions gibt es ab Pro.

## Variante B: eigener Server (empfohlen für Messungen aus Deutschland)

```bash
npm ci
CHROME_PATH=/usr/bin/google-chrome SITE_URL=https://deine-domain.de node build.mjs
CHROME_PATH=/usr/bin/google-chrome node server.mjs      # Port 8080
```

Docker (Image-Version passt zu `playwright-core` 1.66.0):

```bash
docker build --build-arg SITE_URL=https://deine-domain.de -t dsgvo-check .
docker run -d --init --ipc=host -p 8080:8080 -v dsgvo-data:/data -e RL_SALT=… dsgvo-check
```

Der Container führt Chrome als Nicht-root aus. Startet Chrome nicht, das Seccomp-Profil von Playwright verwenden oder notfalls `CHROME_NO_SANDBOX=1` setzen (schwächere Isolation). Den Container in ein Netz ohne Zugriff auf interne Dienste stellen: Der SSRF-Schutz prüft DNS vor jedem Request, gegen DNS-Rebinding hilft zusätzlich die Netz-Isolation.

## CLI

```bash
node cli.mjs beispiel.de                       # Bericht im Terminal, Exit-Code 2 bei kritischen Funden
node cli.mjs beispiel.de --json bericht.json
node cli.mjs --list kunden.txt --csv audit.csv # mehrere Domains, Übersicht für Excel
node cli.mjs beispiel.de --no-browser          # nur Quelltext
```

## Monitoring

`WATCH_DOMAINS="seite1.de, kunde2.de"` und `ALERT_WEBHOOK` (Slack, Discord, Make, n8n) setzen. Jeden Montag 05:00 UTC werden die Domains zeitversetzt neu geprüft; bei neuen kritischen/prüfenswerten Funden oder sinkender Punktzahl geht eine Nachricht raus (inkl. „behoben“-Liste und Link zum Bericht).

## Tests

```bash
CHROME_PATH=/usr/bin/google-chrome npm test       # SSRF, Browser-Messung gegen Testseite (23 erwartete Befunde), Netlify-Adapter
CHROME_PATH=/usr/bin/google-chrome npm run test:e2e  # Oberfläche: Scan, Filter, Code-Tabs, erledigt-Haken, Vergleich, mobil, Dark Mode, 404
npm run demo                                        # Beispielbericht (/?demo) neu erzeugen
```

Die Tests laufen offline: Drittanbieter werden über `UNSAFE_STUB_THIRD_PARTY=1` lokal beantwortet, `UNSAFE_ALLOW_PRIVATE_TARGETS=1` erlaubt die lokale Testseite. **Beide Variablen nie in Produktion setzen.**

## Datenschutz des Tools selbst

Keine Cookies, kein Tracking, keine externen Ressourcen. Gespeichert werden geprüfte Adresse, Ergebnis und Screenshot (Standard 30 Tage, `RETENTION_DAYS`). Für das Rate-Limit wird die IP mit `RL_SALT` gehasht und stündlich rotiert; die tägliche Aufräum-Funktion löscht alte Hashes. Ergebnisseiten sind `noindex`.

## Grenzen

- Technischer Check, keine Rechtsberatung. Formulierungen bleiben bewusst vorsichtig („möglicherweise“, „prüfen“).
- Geprüft werden Startseite, Impressum und Datenschutzerklärung – keine Unterseiten, kein Checkout.
- Banner-Erkennung ist heuristisch (Buttontexte, Banner-Kontext, iFrames, offenes Shadow DOM). Exotische Banner können durchrutschen; dann sagt der Bericht das.
- Ob cookielose Pings (Consent Mode Advanced) ohne Einwilligung zulässig sind, ist umstritten; der Check meldet sie und empfiehlt Basic.
- axe-core findet nur einen Teil der WCAG-Anforderungen.
- Der realistische Browser-User-Agent kann per `SCAN_UA=bot` auf eine offene Kennung umgestellt werden; manche Consent-Tools zeigen Bots aber keinen Banner.
