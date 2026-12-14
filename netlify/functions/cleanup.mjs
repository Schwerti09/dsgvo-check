// Täglich: alte Ergebnisse, Screenshots und Rate-Limit-Hashes löschen (RETENTION_DAYS, Standard 30).
import { getStoreAuto } from "../../lib/store.mjs";
import { cleanup } from "../../lib/jobs.mjs";

export const config = { schedule: "@daily" };

export default async () => {
  const n = await cleanup(await getStoreAuto(), { budgetMs: 22_000 });
  console.log(`[cleanup] ${n} Einträge gelöscht`);
};
