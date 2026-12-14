// POST /api/lead   { email, plan, site?, domains?, consent }  → Vormerkung speichern
// GET  /api/leads?key=ADMIN_KEY                                → alle Vormerkungen als CSV (nur Betreiber)
import cfg from "../../src/config.json" with { type: "json" };
import { getStoreAuto } from "../../lib/store.mjs";
import { addLead, leadsEnabled, adminOk, leadsCsv, webhookNotify } from "../../lib/leads.mjs";

export const config = { path: ["/api/lead", "/api/leads"], method: ["POST", "GET"] };

export default async (req, context) => {
  const store = await getStoreAuto();
  const url = new URL(req.url);
  const h = { "cache-control": "no-store", "x-robots-tag": "noindex" };
  if (url.pathname === "/api/leads") {
    if (req.method !== "GET" || !adminOk(url.searchParams.get("key"))) return new Response("Nicht erlaubt", { status: 403, headers: h });
    return new Response(await leadsCsv(store), { headers: { ...h, "content-type": "text/csv; charset=utf-8", "content-disposition": "attachment; filename=vormerkungen.csv" } });
  }
  if (req.method !== "POST") return Response.json({ error: "Nur POST." }, { status: 405, headers: h });
  try {
    const body = await req.json().catch(() => ({}));
    const r = await addLead(body, { store, ip: context.ip || req.headers.get("x-nf-client-connection-ip"), enabled: leadsEnabled(cfg), notify: webhookNotify() });
    return Response.json(r, { headers: h });
  } catch (e) {
    return Response.json({ error: e.status ? e.message : "Speichern fehlgeschlagen." }, { status: e.status || 500, headers: h });
  }
};
