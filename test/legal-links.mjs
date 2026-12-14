// Regressionstests: Welcher Link wird als Impressum gewählt?
import { legalLinks } from "../lib/scanner.mjs";
const cases = [
  ["Shop-Liste 'Anbieter' darf Impressum nicht verdrängen", [["https://x.de/anbieter", "anbieter"], ["https://x.de/impressum", "impressum"]], "https://x.de/impressum"],
  ["'Anbieter' als einziger Impressum-Link (Mercedes)", [["https://x.de/legal/privacy.html", "anbieter/datenschutz"], ["https://x.de/legal/copyright.html", "anbieter"], ["https://x.de/legal/legal-notice.html", "rechtliche hinweise"]], "https://x.de/legal/copyright.html"],
  ["Linktext 'Impressum / Verantwortlichkeiten' vor Kontakt unter /legal/ (BASF)", [["https://x.de/legal/contact", ""], ["https://x.de/legal/credits", "impressum / verantwortlichkeiten"]], "https://x.de/legal/credits"],
  ["Klassisch", [["https://x.de/datenschutz", "datenschutz"], ["https://x.de/impressum", "impressum"]], "https://x.de/impressum"],
];
let bad = 0;
for (const [name, links, want] of cases) { const got = legalLinks(links, "https://x.de/").impressum; if (got !== want) { bad++; console.log("✗", name, "→", got); } }
if (bad) { console.log(`✗ Impressum-Links: ${bad} Fehler`); process.exit(1); }
console.log(`✓ Impressum-Links: ${cases.length} Fälle richtig zugeordnet`);
