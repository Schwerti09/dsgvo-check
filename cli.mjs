#!/usr/bin/env node
// Kommandozeile für eigene Seiten und Kundenprojekte.
//   node cli.mjs beispiel.de                 → Bericht im Terminal
//   node cli.mjs beispiel.de --json out.json → vollständiges Ergebnis als JSON
//   node cli.mjs --list domains.txt --csv audit.csv → mehrere Domains nacheinander, Übersicht als CSV
//   --no-browser  → nur Quelltext (ohne Chrome)
import { readFile, writeFile } from "node:fs/promises";
import { collect } from "./lib/scanner.mjs";
import { analyze, CAT_LABEL } from "./lib/analyze.mjs";

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const flag = (name) => args.includes(name);
const tty = process.stdout.isTTY;
const c = (code, s) => (tty ? `\x1b[${code}m${s}\x1b[0m` : s);
const SEV = { critical: ["31;1", "KRITISCH"], warn: ["33;1", "PRÜFEN  "], info: ["34", "HINWEIS "], ok: ["32", "OK      "] };

async function scanOne(target, verbose) {
  const ev = await collect(target, { browser: !flag("--no-browser"), onStep: (s) => verbose && process.stderr.write(c("2", `  … ${s}\n`)) });
  const r = analyze(ev);
  r.scannedAt = new Date().toISOString();
  return r;
}

function print(r) {
  console.log(`\n${c("1", r.host)}  Note ${c("1", r.grade)}  (${r.score}/100)  ${r.mode === "browser" ? "gemessen im Browser" : "nur Quelltext"}${r.cmp ? "  Consent-Tool: " + r.cmp : ""}`);
  console.log(Object.entries(r.scores).map(([k, v]) => `${CAT_LABEL[k]}: ${v ?? "–"}`).join("   "));
  if (r.note) console.log(c("33", r.note));
  for (const x of r.findings.filter((x) => x.severity !== "ok")) {
    const [code, label] = SEV[x.severity];
    console.log(`\n${c(code, label)} ${x.title}`);
    if (x.detail) console.log(c("2", "         " + x.detail));
    if (x.fix) console.log("         → " + x.fix);
  }
  console.log("");
}

const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

if (flag("--list")) {
  const list = (await readFile(opt("--list"), "utf8")).split(/\r?\n/).map((s) => s.trim()).filter((s) => s && !s.startsWith("#"));
  const rows = [["Domain", "Note", "Punkte", "Einwilligung", "Rechtstexte", "Sicherheit", "Barrierefreiheit", "Kritisch", "Prüfen", "Consent-Tool", "Wichtigste Punkte"]];
  for (const [i, d] of list.entries()) {
    process.stderr.write(`[${i + 1}/${list.length}] ${d} … `);
    try {
      const r = await scanOne(d, false);
      rows.push([r.host, r.grade, r.score, r.scores.consent, r.scores.legal, r.scores.security, r.scores.a11y ?? "", r.counts.critical, r.counts.warn, r.cmp || "", r.findings.filter((x) => x.severity === "critical").slice(0, 4).map((x) => x.title).join(" | ")]);
      process.stderr.write(`${r.grade} (${r.score})\n`);
    } catch (e) { rows.push([d, "Fehler", "", "", "", "", "", "", "", "", e.message]); process.stderr.write("Fehler: " + e.message + "\n"); }
  }
  const out = opt("--csv") || "audit.csv";
  await writeFile(out, "﻿" + rows.map((r) => r.map(csvCell).join(";")).join("\r\n"));
  console.log(`CSV geschrieben: ${out}`);
} else {
  const target = args.find((a) => !a.startsWith("--") && a !== opt("--json"));
  if (!target) { console.log("Aufruf: node cli.mjs beispiel.de [--json datei.json] [--no-browser]\n        node cli.mjs --list domains.txt [--csv audit.csv]"); process.exit(1); }
  try {
    const r = await scanOne(target, true);
    print(r);
    if (opt("--json")) { await writeFile(opt("--json"), JSON.stringify(r, null, 2)); console.log("JSON geschrieben: " + opt("--json")); }
    process.exitCode = r.counts.critical ? 2 : 0;
  } catch (e) { console.error(c("31", "Fehler: " + e.message)); process.exit(1); }
}
