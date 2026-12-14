// Vormerk-Anfragen für Pakete: prüfen, speichern, abrufen. Keine Werbeliste – eine Nachricht zum Start, dann löschen.
import { createHash, timingSafeEqual } from "node:crypto";
import { newId } from "./jobs.mjs";
import { PLAN_IDS } from "./pricing.mjs";

export const LEAD_DAYS = 365;
const PER_HOUR = 5;
const EMAIL = /^[^\s@<>"',;]{1,64}@[^\s@<>"',;]{1,190}\.[a-z]{2,24}$/i;
const hash = (s) => createHash("sha256").update(s + (process.env.RL_SALT || "dsgvo-schnellcheck")).digest("hex").slice(0, 24);

export class LeadError extends Error { constructor(msg, status = 400) { super(msg); this.status = status; } }

// Betreiberdaten müssen stehen, sonst gibt es keinen Verantwortlichen für die Datenschutzerklärung
export const leadsEnabled = (cfg) => !!(cfg?.operator?.name && cfg.operator.address && cfg.operator.email);

export function cleanLead(b) {
  const email = String(b?.email || "").trim().toLowerCase();
  if (!EMAIL.test(email)) throw new LeadError("Bitte gib eine gültige E-Mail-Adresse ein.");
  const plan = String(b?.plan || "");
  if (!PLAN_IDS.includes(plan)) throw new LeadError("Bitte wähle ein Paket.");
  let site = String(b?.site || "").trim().slice(0, 200);
  if (site && !/^[a-z0-9äöüß.\-:/]+$/i.test(site)) throw new LeadError("Die Domain enthält ungültige Zeichen.");
  site = site.replace(/^https?:\/\//i, "").replace(/\/.*$/, "").toLowerCase();
  const domains = Math.min(Math.max(parseInt(b?.domains, 10) || 0, 0), 10000);
  if (b?.consent !== true) throw new LeadError("Bitte bestätige, dass wir dir zum Start schreiben dürfen.");
  return { email, plan, site, domains };
}

export async function addLead(body, { store, ip, enabled, notify }) {
  if (!enabled) throw new LeadError("Vormerken ist noch nicht freigeschaltet.", 503);
  // Honeypot: Bots füllen das versteckte Feld aus – still annehmen, nichts speichern
  if (body?.website_url) return { ok: true };
  const lead = cleanLead(body);
  const k = `lrl/${new Date().toISOString().slice(0, 13)}/${hash(ip || "unknown")}`;
  const n = ((await store.getJSON(k))?.n || 0) + 1;
  if (n > PER_HOUR) throw new LeadError("Zu viele Anfragen. Bitte später noch einmal versuchen.", 429);
  await store.setJSON(k, { n });
  const id = newId();
  await store.setJSON("lead/" + id, { id, at: new Date().toISOString(), ...lead });
  if (notify) await notify(lead).catch(() => {});
  return { ok: true };
}

export function adminOk(given) {
  const want = process.env.ADMIN_KEY || "";
  if (want.length < 16 || !given) return false;
  const a = Buffer.from(String(given)), b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function leadsCsv(store) {
  const rows = [];
  for (const key of await store.list("lead/")) { const l = await store.getJSON(key); if (l) rows.push(l); }
  rows.sort((a, b) => (a.at < b.at ? 1 : -1));
  // Tabellenprogramme werten =, +, -, @ am Anfang als Formel: entschärfen
  const q = (v) => { let t = String(v ?? ""); if (/^[=+\-@]/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"`; };
  return ["datum;paket;email;domain;anzahl_domains", ...rows.map((r) => [r.at, r.plan, r.email, r.site, r.domains || ""].map(q).join(";"))].join("\n") + "\n";
}

// Optionaler Hinweis an den Betreiber (Slack, Discord, Teams, ntfy …)
export function webhookNotify() {
  const hook = process.env.LEAD_WEBHOOK || process.env.ALERT_WEBHOOK;
  if (!hook) return null;
  return async (l) => {
    const text = `DSGVO-Schnellcheck: neue Vormerkung „${l.plan}“${l.site ? " (" + l.site + ")" : ""}${l.domains ? ", " + l.domains + " Domains" : ""}`;
    await fetch(hook, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, content: text }), signal: AbortSignal.timeout(6000) });
  };
}
