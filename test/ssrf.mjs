// SSRF-Schutz: interne Ziele müssen abgelehnt werden (ohne UNSAFE-Variablen ausführen).
import { okUrl, isPrivateIp, normalizeInput } from "../lib/net.mjs";
const bad = ["http://localhost/", "http://127.0.0.1/", "http://[::1]/", "http://169.254.169.254/latest/meta-data", "http://10.0.0.5/", "http://192.168.1.1/", "http://2130706433/", "http://0x7f.0.0.1/", "http://[::ffff:127.0.0.1]/", "http://100.64.0.1/", "http://example.com:8080/", "http://user:pw@example.com/", "ftp://example.com/", "http://[fd00::1]/", "http://metadata.google.internal/", "http://foo.local/"];
const problems = [];
for (const u of bad) { let ok; try { ok = await okUrl(new URL(u)); } catch { ok = false; } if (ok) problems.push("erlaubt: " + u); }
for (const ip of ["8.8.8.8", "2a00:1450:4001::200e", "2001:4860:4860::8888"]) if (isPrivateIp(ip)) problems.push("fälschlich privat: " + ip);
for (const input of ["", "javascript:alert(1)", "nicht gültig", "x".repeat(3000)]) { try { normalizeInput(input); problems.push("Eingabe akzeptiert: " + input.slice(0, 30)); } catch {} }
if (normalizeInput("Beispiel.de/pfad#x").href !== "https://beispiel.de/pfad") problems.push("Normalisierung falsch");
if (problems.length) { console.error("✗ SSRF:\n  " + problems.join("\n  ")); process.exit(1); }
console.log(`✓ SSRF-Schutz: ${bad.length} interne/unerlaubte Ziele abgelehnt, öffentliche IPs erlaubt, Eingaben geprüft`);
