// Wöchentliches Monitoring (montags 05:00 UTC): prüft WATCH_DOMAINS neu und meldet Verschlechterungen an ALERT_WEBHOOK.
// Die Scans werden zeitversetzt gestartet (WATCH_GAP_SECONDS), damit der Browser-Dienst nicht überlastet wird.
import { getStoreAuto } from "../../lib/store.mjs";
import { startWatch } from "../../lib/jobs.mjs";

export const config = { schedule: "0 5 * * 1" };

export default async (req, context) => {
  const origin = (context?.site?.url || process.env.URL || "").replace(/\/$/, "");
  if (!origin || !process.env.WATCH_DOMAINS) return;
  const store = await getStoreAuto();
  const jobs = await startWatch({ store, trigger: async (id) => {
    const r = await fetch(origin + "/api/_run", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) });
    if (r.status !== 202 && !r.ok) throw new Error("Status " + r.status);
  } });
  console.log(`[watch] ${jobs.length} Scans gestartet`);
};
