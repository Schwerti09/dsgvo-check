// POST /api/scan  { url, fresh }  →  202 { id, cached }
import { getStoreAuto } from "../../lib/store.mjs";
import { startJob, runJob } from "../../lib/jobs.mjs";

export const config = { path: "/api/scan", method: ["POST", "GET"] };

export default async (req, context) => {
  let input, fresh = false;
  if (req.method === "POST") {
    const b = await req.json().catch(() => ({}));
    input = b.url; fresh = !!b.fresh;
  } else {
    const q = new URL(req.url).searchParams;
    input = q.get("url"); fresh = q.get("fresh") === "1";
  }
  const store = await getStoreAuto();
  const origin = new URL(req.url).origin;
  // RUN_MODE=sync nur für Pläne ohne Background Functions: Scan läuft dann in dieser Anfrage (max. 60 s)
  const sync = process.env.RUN_MODE === "sync";
  const trigger = sync
    ? (id) => runJob(id, { store })
    : async (id) => {
        const r = await fetch(origin + "/api/_run", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) });
        if (r.status !== 202 && !r.ok) throw new Error("Status " + r.status);
      };
  try {
    const r = await startJob({ input, ip: context.ip || req.headers.get("x-nf-client-connection-ip"), fresh }, { store, trigger });
    return Response.json(r, { status: 202, headers: { "cache-control": "no-store" } });
  } catch (e) {
    return Response.json({ error: e.message, code: e.code || "error" }, { status: e.code === "rate" ? 429 : 400 });
  }
};
