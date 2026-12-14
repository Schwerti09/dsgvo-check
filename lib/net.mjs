// Netzwerk-Schutz (SSRF) und sicheres Fetch mit manuellen Weiterleitungen.
// Jede Adresse, jede Weiterleitung und jeder Browser-Request wird gegen interne Netze geprüft.
import dns from "node:dns/promises";
import net from "node:net";

export const UA_BOT = "Mozilla/5.0 (compatible; DSGVO-Schnellcheck/5.0)";

// Nur für lokale Tests. Niemals in Produktion setzen.
const UNSAFE_PRIVATE = process.env.UNSAFE_ALLOW_PRIVATE_TARGETS === "1";
if (UNSAFE_PRIVATE) console.warn("[net] WARNUNG: UNSAFE_ALLOW_PRIVATE_TARGETS=1 – interne Adressen sind erlaubt (nur für Tests!)");

export function isPrivateIp(ip) {
  if (net.isIPv4(ip))
    return /^(0\.|10\.|127\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|192\.0\.0\.|192\.0\.2\.|192\.88\.99\.|192\.168\.|198\.1[89]\.|198\.51\.100\.|203\.0\.113\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|2(2[4-9]|[3-5]\d)\.)/.test(ip);
  const v = ip.toLowerCase().replace(/^\[|\]$/g, "");
  // ::ffff:… (IPv4-mapped), Loopback, ULA, Link-Local, Multicast, NAT64, Teredo, 6to4, Doku-Prefix
  return /^(::$|::1$|::ffff:|f[cd]|fe[89ab]|ff|64:ff9b:|100::|2001:0{0,4}:|2001:db8|2002:)/.test(v);
}

const hostCache = new Map();
export async function okHost(host) {
  if (UNSAFE_PRIVATE) return true;
  const h = String(host || "").replace(/^\[|\]$/g, "").toLowerCase();
  if (!h || h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal")) return false;
  if (net.isIP(h)) return !isPrivateIp(h);
  const hit = hostCache.get(h);
  if (hit && Date.now() - hit.t < 60_000) return hit.ok;
  let ok = false;
  try {
    const a = await dns.lookup(h, { all: true, verbatim: true });
    ok = a.length > 0 && a.every((x) => !isPrivateIp(x.address));
  } catch { ok = false; }
  hostCache.set(h, { ok, t: Date.now() });
  if (hostCache.size > 5000) hostCache.clear();
  return ok;
}

export async function okUrl(u) {
  const url = u instanceof URL ? u : new URL(u);
  if (!/^https?:$/.test(url.protocol)) return false;
  if (url.username || url.password) return false;
  if (!UNSAFE_PRIVATE && !["", "80", "443"].includes(url.port)) return false;
  return okHost(url.hostname);
}

export class ScanError extends Error {
  constructor(msg, { final = false, code = "scan" } = {}) { super(msg); this.final = final; this.code = code; }
}

// Fetch mit Prüfung jeder Weiterleitung. Gibt die letzte Antwort und die Kette zurück.
export async function safeFetch(start, { method = "GET", timeout = 8000, maxRedirects = 5, headers = {} } = {}) {
  let u = String(start);
  const chain = [];
  for (let i = 0; i <= maxRedirects; i++) {
    const url = new URL(u);
    if (!(await okUrl(url))) throw new ScanError("Adresse nicht erlaubt.", { final: true, code: "blocked" });
    const res = await fetch(url, { method, redirect: "manual", signal: AbortSignal.timeout(timeout), headers: { "user-agent": UA_BOT, "accept-language": "de-DE,de;q=0.9", ...headers } });
    chain.push({ url: url.href, status: res.status });
    const loc = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && loc) { u = new URL(loc, url).href; try { await res.body?.cancel(); } catch {} continue; }
    return { res, url: url.href, chain };
  }
  throw new ScanError("Zu viele Weiterleitungen.", { code: "redirects" });
}

export function normalizeInput(input) {
  const raw = String(input || "").trim();
  if (!raw) throw new ScanError("Bitte eine Domain oder URL eingeben.", { final: true, code: "input" });
  if (raw.length > 2000) throw new ScanError("Die Adresse ist zu lang.", { final: true, code: "input" });
  let url;
  try { url = new URL(/^https?:\/\//i.test(raw) ? raw : "https://" + raw); }
  catch { throw new ScanError("Das sieht nicht nach einer gültigen Adresse aus.", { final: true, code: "input" }); }
  if (!/^https?:$/.test(url.protocol)) throw new ScanError("Nur http(s)-Adressen sind erlaubt.", { final: true, code: "input" });
  if (!UNSAFE_PRIVATE && !/\.[a-z]{2,}$/i.test(url.hostname) && !net.isIP(url.hostname)) throw new ScanError("Bitte eine öffentliche Domain eingeben (z. B. beispiel.de).", { final: true, code: "input" });
  url.hash = "";
  return url;
}

export const bareHost = (h) => String(h || "").toLowerCase().replace(/^www\./, "");

// Registrierbare Domain grob bestimmen (für "Erstanbieter vs. Drittanbieter").
const TWO_LEVEL = /\.(co|com|org|net|gov|ac|or|ne)\.[a-z]{2}$/i;
export function siteOf(host) {
  const h = bareHost(host);
  if (net.isIP(h)) return h;
  const parts = h.split(".");
  return parts.slice(TWO_LEVEL.test(h) ? -3 : -2).join(".");
}
