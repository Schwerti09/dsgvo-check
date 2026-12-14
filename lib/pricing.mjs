// Pakete und Preise. Preise sind Startpreise für Unternehmen, netto; hier zentral änderbar.
// status "now" = heute verfügbar, "soon" = Vormerken (Start geplant).
export const PLANS = [
  {
    id: "free", name: "Schnellcheck", price: "0 €", unit: "kostenlos", status: "now", for: "Für einen ersten Blick",
    features: ["Startseite im echten Browser messen", "Cookie-Banner: „Ablehnen“ und „Akzeptieren“ getestet", "Impressum und Datenschutzerklärung gelesen", "Barrierefreiheit nach WCAG 2.2", "Bericht mit Code zum Beheben"],
    cta: ["Jetzt prüfen", "/"],
  },
  {
    id: "check", name: "Ausführlicher Check", price: "79 €", unit: "einmalig", status: "soon", for: "Für den Relaunch oder vor dem Start",
    features: ["Startseite plus bis zu 10 Unterseiten: Formulare, Checkout, Kontakt, Karriere", "Bericht als PDF, mit deinem Firmennamen", "Schritt-für-Schritt-Anleitung zu jedem Fund", "Nachprüfung nach 30 Tagen inklusive"],
  },
  {
    id: "monitoring", name: "Monitoring", price: "24 €", unit: "pro Monat", status: "soon", featured: true, for: "Für Unternehmen mit eigener Website",
    features: ["Wöchentliche Messung deiner Domain im echten Browser", "E-Mail, sobald ein neuer Tracker auftaucht oder die Note fällt", "Verlauf: was neu ist, was behoben wurde", "Jeder Lauf als Aufzeichnung „Agent in Aktion“", "Monatsbericht als PDF für deine Unterlagen"],
  },
  {
    id: "agentur", name: "Agentur", price: "ab 199 €", unit: "pro Monat", status: "soon", for: "Für Webagenturen und Betreuer vieler Seiten",
    features: ["Bis zu 25 Kunden-Domains, weitere auf Anfrage", "Übersicht aller Kunden mit Ampel", "PDF-Berichte mit deinem Logo", "Alarm pro Kunde, bevor der Kunde es merkt", "Eine Rechnung für alle Domains"],
  },
];
export const PLAN_IDS = PLANS.filter((p) => p.status === "soon").map((p) => p.id);

export const PRICING_FAQ = [
  ["Warum Monitoring statt einmal prüfen?", "Websites ändern sich laufend: ein neues Plugin, ein Update des Cookie-Tools, ein eingebettetes Video. Viele Probleme entstehen erst Wochen nach dem Start. Das Monitoring misst jede Woche neu und meldet sich, sobald sich etwas verschlechtert."],
  ["Ist das eine Rechtsberatung?", "Nein. Der Check misst technisch, was deine Website lädt und was in deinen Rechtstexten steht. Ob ein Fund im Einzelfall ein Rechtsverstoß ist, beurteilt eine Anwältin oder ein Anwalt. Unsere Berichte geben dafür eine belastbare Grundlage mit Beweisen."],
  ["Für wen sind die Pakete?", "Für Unternehmen, Selbstständige und Agenturen. Die Preise verstehen sich netto zuzüglich Umsatzsteuer."],
  ["Was passiert, wenn ich mich vormerke?", "Wir speichern deine E-Mail-Adresse, das gewünschte Paket und optional deine Domain. Wenn das Paket startet, schreiben wir dir genau einmal – kein Newsletter, keine Weitergabe. Danach löschen wir den Eintrag, spätestens nach 12 Monaten."],
  ["Kann ich den kostenlosen Check weiter nutzen?", "Ja. Der Schnellcheck bleibt kostenlos und ohne Anmeldung."],
];
