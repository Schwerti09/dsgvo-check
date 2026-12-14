// GET /api/scan/:id  → Status und Ergebnis
// GET /api/shot/:id  → Screenshot (JPEG)
// GET /api/live/:id/:n → Bild n der Live-Ansicht (JPEG)
import { getStoreAuto } from "../../lib/store.mjs";
import { getJob, validId } from "../../lib/jobs.mjs";

export const config = { path: ["/api/scan/:id", "/api/shot/:id", "/api/live/:id/:n"], method: "GET" };

export default async (req, context) => {
  const id = context.params?.id;
  if (!validId(id)) return Response.json({ error: "Ungültige ID." }, { status: 400 });
  const store = await getStoreAuto();
  if (new URL(req.url).pathname.startsWith("/api/live/")) {
    const n = context.params?.n;
    if (!/^\d{1,2}$/.test(n || "")) return new Response("Ungültig", { status: 400 });
    const img = await store.getBin(`live/${id}/${+n}`);
    if (!img) return new Response("Nicht gefunden", { status: 404 });
    return new Response(img, { headers: { "content-type": "image/jpeg", "cache-control": "private, max-age=172800, immutable", "x-robots-tag": "noindex" } });
  }
  if (new URL(req.url).pathname.startsWith("/api/shot/")) {
    const img = await store.getBin("shot/" + id);
    if (!img) return new Response("Nicht gefunden", { status: 404 });
    return new Response(img, { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=604800, immutable", "x-robots-tag": "noindex" } });
  }
  const job = await getJob(id, { store });
  if (!job) return Response.json({ error: "Nicht gefunden." }, { status: 404 });
  return Response.json(job, { headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } });
};
