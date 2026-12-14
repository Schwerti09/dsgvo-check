// Studie: Domains einer Stichprobe mit dem Schnellcheck messen. Rohdaten nur lokal (study/raw, nicht im Repo).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { collect } from "../lib/scanner.mjs";
import { analyze } from "../lib/analyze.mjs";
const S = JSON.parse(readFileSync(new URL("./samples.json", import.meta.url)));
const only = process.argv[2];
const jobs = Object.entries(S).filter(([k]) => !only || k === only).flatMap(([k, v]) => v.domains.map((d) => [k, d]));
const PAR = +process.env.PAR || 3;
mkdirSync(new URL("./raw/", import.meta.url), { recursive: true });
let i = 0, n = 0;
async function worker() {
  while (i < jobs.length) {
    const [seg, d] = jobs[i++];
    const f = new URL(`./raw/${seg}__${d}.json`, import.meta.url);
    if (existsSync(f)) { n++; continue; }
    const t = Date.now();
    try {
      const ev = await Promise.race([collect("https://" + d + "/", {}), new Promise((_, rj) => setTimeout(() => rj(new Error("timeout")), 180000))]);
      const r = analyze(ev);
      delete r.shot;
      writeFileSync(f, JSON.stringify({ seg, domain: d, at: new Date().toISOString(), r }));
      console.log(`[${++n}/${jobs.length}] ${d} ${r.mode} ${r.grade} ${((Date.now() - t) / 1000).toFixed(0)}s`);
    } catch (e) {
      writeFileSync(f, JSON.stringify({ seg, domain: d, at: new Date().toISOString(), error: String(e.message || e).slice(0, 200) }));
      console.log(`[${++n}/${jobs.length}] ${d} FEHLER ${e.message}`);
    }
  }
}
await Promise.all(Array.from({ length: PAR }, worker));
console.log("fertig");
