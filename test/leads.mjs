// Vormerk-Anfragen: Freischaltung, Prüfung der Eingaben, Honeypot, Rate-Limit, CSV-Export, Admin-Schlüssel.
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "dsc-leads-"));
process.env.STORE = "file";
process.env.DATA_DIR = dir;
const { getStoreAuto } = await import("../lib/store.mjs");
const { addLead, leadsEnabled, leadsCsv, adminOk } = await import("../lib/leads.mjs");
const store = await getStoreAuto();
const ok = { email: "Anna@Example.org", plan: "monitoring", site: "https://www.beispiel.de/kontakt", consent: true };
const rejects = async (body, re, opts = {}) => {
  await assert.rejects(addLead(body, { store, ip: "1.2.3.4", enabled: true, ...opts }), (e) => re.test(e.message));
};

try {
  assert.equal(leadsEnabled({ operator: { name: "", address: "x", email: "y" } }), false);
  assert.equal(leadsEnabled({ operator: { name: "A", address: "B", email: "c@d.de" } }), true);

  await rejects(ok, /noch nicht freigeschaltet/, { enabled: false });
  await rejects({ ...ok, email: "keine-mail" }, /gültige E-Mail/);
  await rejects({ ...ok, plan: "free" }, /Paket/);
  await rejects({ ...ok, consent: false }, /bestätige/);
  await rejects({ ...ok, site: "<script>" }, /ungültige Zeichen/);

  assert.deepEqual(await addLead({ ...ok, website_url: "spam" }, { store, ip: "9.9.9.9", enabled: true }), { ok: true });
  assert.equal((await store.list("lead/")).length, 0, "Honeypot darf nichts speichern");

  let notified = null;
  await addLead(ok, { store, ip: "1.2.3.4", enabled: true, notify: async (l) => { notified = l; } });
  const keys = await store.list("lead/");
  assert.equal(keys.length, 1);
  const saved = await store.getJSON(keys[0]);
  assert.equal(saved.email, "anna@example.org");
  assert.equal(saved.site, "www.beispiel.de");
  assert.equal(notified.plan, "monitoring");

  await addLead({ ...ok, email: "=cmd@evil.de", plan: "agentur", domains: "40" }, { store, ip: "5.5.5.5", enabled: true });
  const csv = await leadsCsv(store);
  assert.match(csv, /^datum;paket;email;domain;anzahl_domains\n/);
  assert.match(csv, /"'=cmd@evil\.de"/, "Formel-Injektion muss entschärft sein");
  assert.match(csv, /"40"/);

  // 5 Anfragen pro Anschluss und Stunde erlaubt, die sechste nicht
  for (let i = 0; i < 5; i++) await addLead(ok, { store, ip: "7.7.7.7", enabled: true });
  await assert.rejects(addLead(ok, { store, ip: "7.7.7.7", enabled: true }), (e) => e.status === 429);

  delete process.env.ADMIN_KEY;
  assert.equal(adminOk("irgendwas"), false, "ohne ADMIN_KEY kein Zugriff");
  process.env.ADMIN_KEY = "kurz";
  assert.equal(adminOk("kurz"), false, "zu kurzer Schlüssel wird nicht akzeptiert");
  process.env.ADMIN_KEY = "a".repeat(32);
  assert.equal(adminOk("a".repeat(32)), true);
  assert.equal(adminOk("b".repeat(32)), false);
  console.log("✓ Vormerken: Freischaltung, Eingabeprüfung, Honeypot, Rate-Limit, CSV ohne Formel-Injektion, Admin-Schlüssel");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
