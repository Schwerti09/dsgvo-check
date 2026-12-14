// Speicher-Abstraktion: Netlify Blobs (Frankfurt) auf Netlify, Dateisystem auf eigenem Server.
import { mkdir, readFile, writeFile, rm, readdir, rename } from "node:fs/promises";
import { join, dirname, resolve } from "node:path";

const safeKey = (k) => {
  if (!/^[a-z0-9][a-z0-9._\-/]{0,200}$/i.test(k) || k.includes("..")) throw new Error("Ungültiger Schlüssel: " + k);
  return k;
};

let seq = 0;
function fileStore(dir = process.env.DATA_DIR || "./data") {
  const root = resolve(dir);
  const p = (k) => join(root, safeKey(k));
  return {
    kind: "file",
    async getJSON(k) { try { return JSON.parse(await readFile(p(k) + ".json", "utf8")); } catch { return null; } },
    // Atomar schreiben (temporäre Datei + Umbenennen), damit gleichzeitiges Lesen nie eine halbe Datei sieht
    async setJSON(k, v) { await mkdir(dirname(p(k)), { recursive: true }); const tmp = p(k) + "." + process.pid + "." + (++seq) + ".tmp"; const data = JSON.stringify(v); await writeFile(tmp, data);
      try { await rename(tmp, p(k) + ".json"); } catch { await rm(tmp, { force: true }); await writeFile(p(k) + ".json", data); } }, // Windows: Ziel kurz gesperrt
    async getBin(k) { try { return await readFile(p(k) + ".bin"); } catch { return null; } },
    async setBin(k, buf) { await mkdir(dirname(p(k)), { recursive: true }); await writeFile(p(k) + ".bin", buf); },
    async del(k) { await rm(p(k) + ".json", { force: true }); await rm(p(k) + ".bin", { force: true }); },
    async list(prefix) {
      const base = join(root, safeKey(prefix.replace(/\/$/, "")));
      const out = [];
      const walk = async (d, rel) => {
        let ents = [];
        try { ents = await readdir(d, { withFileTypes: true }); } catch { return; }
        for (const e of ents) {
          if (e.isDirectory()) await walk(join(d, e.name), rel + e.name + "/");
          else if (!e.name.endsWith(".tmp")) out.push(rel + e.name.replace(/\.(json|bin)$/, ""));
        }
      };
      await walk(base, prefix.replace(/\/?$/, "/"));
      return [...new Set(out)];
    },
  };
}

async function netlifyStore() {
  const { getStore } = await import("@netlify/blobs");
  const s = getStore({ name: process.env.BLOBS_STORE || "dsgvo-scans", consistency: "strong", region: process.env.BLOBS_REGION || "eu-central-1" });
  return {
    kind: "netlify",
    getJSON: (k) => s.get(safeKey(k), { type: "json" }).catch(() => null),
    setJSON: (k, v) => s.setJSON(safeKey(k), v),
    async getBin(k) { const b = await s.get(safeKey(k), { type: "arrayBuffer" }).catch(() => null); return b ? Buffer.from(b) : null; },
    setBin: (k, buf) => s.set(safeKey(k), buf),
    del: (k) => s.delete(safeKey(k)),
    async list(prefix) {
      const out = [];
      for await (const page of s.list({ prefix, paginate: true })) { for (const b of page.blobs) out.push(b.key); if (out.length > 5000) break; }
      return out;
    },
  };
}

let cached = null;
export async function getStoreAuto() {
  const want = process.env.STORE || (globalThis.netlifyBlobsContext || process.env.NETLIFY_BLOBS_CONTEXT || globalThis.Netlify ? "netlify" : "file");
  if (cached?.kind === want) return cached;
  cached = want === "netlify" ? await netlifyStore() : fileStore();
  return cached;
}
