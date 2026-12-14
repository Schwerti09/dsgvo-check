// POST /api/lead     { email, plan, site?, domains?, consent }  → Vormerkung speichern
// POST /api/contact  { topic, name?, email, text }              → Kontaktanfrage speichern
// GET  /api/admin    (Header x-admin-key)                       → Vormerkungen und Anfragen als JSON (nur Betreiber)
// GET  /api/leads?type=leads|messages (Header x-admin-key oder ?key=) → CSV
import cfg from "../../src/config.json" with { type: "json" };
import { getStoreAuto } from "../../lib/store.mjs";
import { addLead, addMessage, leadsEnabled, adminOk, adminData, leadsCsv, messagesCsv, webhookNotify } from "../../lib/leads.mjs";

export const config = { path: ["/api/lead", "/api/contact", "/api/admin", "/api/leads"], method: ["POST", "GET"] };

export default async (req, context) => {
  const store = await getStoreAuto();
  const url = new URL(req.url);
  const h = { "cache-control": "no-store", "x-robots-tag": "noindex" };
  if (url.pathname === "/api/admin" || url.pathname === "/api/leads") {
    if (req.method !== "GET" || !adminOk(req.headers.get("x-admin-key") || url.searchParams.get("key"))) return Response.json({ error: "Schlüssel falsch." }, { status: 403, headers: h });
    if (url.pathname === "/api/admin") return Response.json(await adminData(store), { headers: h });
    const msgs = url.searchParams.get("type") === "messages";
    return new Response(msgs ? await messagesCsv(store) : await leadsCsv(store), { headers: { ...h, "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename=${msgs ? "kontaktanfragen" : "vormerkungen"}.csv` } });
  }
  if (req.method !== "POST") return Response.json({ error: "Nur POST." }, { status: 405, headers: h });
  try {
    const body = await req.json().catch(() => ({}));
    const opts = { store, ip: context.ip || req.headers.get("x-nf-client-connection-ip"), enabled: leadsEnabled(cfg), notify: webhookNotify() };
    return Response.json(url.pathname === "/api/contact" ? await addMessage(body, opts) : await addLead(body, opts), { headers: h });
  } catch (e) {
    return Response.json({ error: e.status ? e.message : "Speichern fehlgeschlagen." }, { status: e.status || 500, headers: h });
  }
};
