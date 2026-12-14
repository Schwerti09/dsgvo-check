// Hintergrund-Funktion (bis 15 Minuten): führt einen wartenden Scan aus.
// Startet nur Jobs im Status "queued" – direkte Aufrufe mit fremden IDs bewirken nichts.
import { getStoreAuto } from "../../lib/store.mjs";
import { runJob, validId } from "../../lib/jobs.mjs";

export const config = { path: "/api/_run", method: "POST", background: true };

export default async (req) => {
  const { id } = await req.json().catch(() => ({}));
  if (!validId(id)) return;
  await runJob(id, { store: await getStoreAuto() });
};
