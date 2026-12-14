// DSGVO-Schnellcheck v5 – Client. Kein Framework, keine Drittanbieter.
"use strict";
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
let CFG = {};
try { CFG = JSON.parse($("#cfg")?.textContent || "{}"); } catch {}

const SEV = { critical: "Kritisch", warn: "Prüfen", info: "Hinweis", ok: "In Ordnung" };
const CAT = { consent: "Einwilligung & Tracking", legal: "Rechtstexte", security: "Sicherheit", a11y: "Barrierefreiheit" };
const PROOF = { browser: "gemessen im Browser", source: "aus dem Quelltext", read: "Text gelesen" };
const STEPS_BROWSER = [["queued", "In der Warteschlange"], ["open", "Seite im Browser öffnen"], ["banner", "Consent-Banner suchen und durchscrollen"], ["reject", "„Ablehnen“ testen"], ["a11y", "Barrierefreiheit prüfen"], ["legal", "Impressum und Datenschutzerklärung lesen"], ["extras", "HTTPS prüfen"], ["analyze", "Auswerten"]];
const STEPS_SOURCE = [["queued", "In der Warteschlange"], ["source", "Quelltext laden"], ["legal", "Impressum und Datenschutzerklärung lesen"], ["extras", "HTTPS prüfen"], ["analyze", "Auswerten"]];

const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const fmtDate = (d) => new Date(d).toLocaleString("de-DE", { dateStyle: "medium", timeStyle: "short" });
const color = (n) => (n == null ? "var(--ink-2)" : n >= 90 ? "var(--green)" : n >= 60 ? "var(--amber)" : "var(--red)");

let current = null;
let pollCtl = null;

// ---------- Ablauf ----------
async function start(url, fresh) {
  if (pollCtl) pollCtl.abort();
  endChat();
  setBusy(true);
  $("#intro")?.setAttribute("hidden", "");
  showProgress("queued", "browser");
  try {
    const r = await fetch("/api/scan", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url, fresh }) });
    const d = await r.json().catch(() => ({ error: "Der Server hat nicht verständlich geantwortet." }));
    if (!r.ok || d.error) throw new Error(d.error || "Der Scan konnte nicht gestartet werden.");
    history.replaceState(null, "", "?id=" + d.id);
    await poll(d.id);
  } catch (e) { showError(e.message, url); }
  setBusy(false);
}

async function poll(id) {
  pollCtl = new AbortController();
  const signal = pollCtl.signal;
  const t0 = Date.now();
  let wait = 1200;
  while (!signal.aborted && Date.now() - t0 < 6 * 60_000) {
    let d;
    try { const r = await fetch("/api/scan/" + encodeURIComponent(id), { signal, cache: "no-store" }); d = await r.json(); if (r.status === 404) throw new Error("Dieses Ergebnis gibt es nicht (mehr). Ergebnisse werden nach einiger Zeit gelöscht."); }
    catch (e) { if (signal.aborted) return; if (/gibt es nicht/.test(e.message)) return showError(e.message); d = null; }
    if (d?.status === "done") return render(d.result);
    if (d?.status === "error") return showError(d.error, d.host);
    if (d) showProgress(d.step, d.step === "source" ? "source" : "browser", d.host);
    await new Promise((r) => setTimeout(r, wait));
    wait = Math.min(wait * 1.25, 3000);
  }
  if (!signal.aborted) showError("Der Scan dauert ungewöhnlich lange. Lade die Seite in einer Minute neu – das Ergebnis bleibt unter diesem Link erreichbar.");
}

function setBusy(b) { const g = $("#go"); if (g) { g.disabled = b; g.textContent = b ? "Wird geprüft …" : "Website prüfen"; } }

// ---------- Live-Chat während der Messung ----------
const CHAT = {
  queued: (h) => [`Alles klar, ich prüfe ${h || "deine Website"}. Du bist gleich dran – ich starte dafür einen frischen Browser ohne Cookies, wie bei einem neuen Besucher.`],
  open: (h) => [`${h || "Die Seite"} ist geöffnet. Ab jetzt protokolliere ich jede einzelne Anfrage, jedes Cookie und den lokalen Speicher – noch bevor jemand irgendetwas anklickt.`],
  banner: () => ["Ich suche den Cookie-Banner und scrolle einmal durch die Seite. Viele Tracker und Videos laden erst beim Scrollen nach.", "Jetzt schaue ich, ob „Ablehnen“ gleichwertig neben „Akzeptieren“ steht und ob Häkchen schon vorausgewählt sind."],
  reject: () => ["Ich klicke auf „Ablehnen“ und beobachte, ob danach trotzdem Daten an Google, Meta & Co. fließen. Das ist der Punkt, an dem die meisten Seiten durchfallen.", "Parallel öffne ich eine zweite, frische Sitzung und klicke „Akzeptieren“ – so sehe ich, welche Dienste korrekt erst nach dem Okay starten."],
  a11y: () => ["Barrierefreiheit: Ich lasse einen automatischen Test nach WCAG 2.2 über die Startseite laufen (Kontraste, Alternativtexte, Beschriftungen)."],
  source: (h) => [`Ich lade den Quelltext von ${h || "der Seite"} und suche nach eingebundenen Diensten.`],
  legal: () => ["Jetzt lese ich Impressum und Datenschutzerklärung: Pflichtangaben nach § 5 DDG und Art. 13 DSGVO, veraltete Verweise wie TMG oder Privacy Shield.", "Jeder gemessene Dienst wird mit der Datenschutzerklärung abgeglichen – steht drin, was wirklich lädt?"],
  extras: () => ["Kurzer Sicherheitscheck: Leitet http:// sauber auf https:// um, sind die wichtigen Sicherheits-Header gesetzt?"],
  analyze: () => ["Ich werte alles aus und gewichte die Funde. Gleich hast du deinen Bericht mit Beweisen und Code zum Beheben."],
};
let chat = null;
const mmss = (ms) => { const s = Math.round(ms / 1000); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };

function scrollToOut() {
  const el = $("#out");
  if (!el) return;
  const y = el.getBoundingClientRect().top + scrollY - 90;
  scrollTo({ top: Math.max(0, y), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}

function showProgress(step, mode, host) {
  const steps = mode === "source" ? STEPS_SOURCE : STEPS_BROWSER;
  const i = Math.max(0, steps.findIndex(([k]) => k === step));
  document.body.classList.add("scanning");
  if (!chat || !$("#out .chat")) {
    clearInterval(chat?.timer);
    chat = { t0: Date.now(), posted: new Set(), host };
    $("#out").innerHTML = `<section class="chat" aria-label="Live-Protokoll der Prüfung">
      <header class="chat-head"><span class="live"><i></i>Live</span><b class="chat-title">${host ? esc(host) + " wird geprüft" : "Prüfung läuft"}</b><span class="chat-time" aria-hidden="true">0:00</span></header>
      <div class="chat-bar" aria-hidden="true"><i></i></div>
      <ol class="chat-log" role="log" aria-live="polite"></ol>
      <div class="chat-typing" aria-hidden="true"><span></span><span></span><span></span><em></em></div>
    </section>`;
    chat.timer = setInterval(() => { const t = $("#out .chat-time"); if (t) t.textContent = mmss(Date.now() - chat.t0); else clearInterval(chat.timer); }, 1000);
    scrollToOut();
  }
  if (host && !chat.host) { chat.host = host; const t = $("#out .chat-title"); if (t) t.textContent = host + " wird geprüft"; }
  const log = $("#out .chat-log");
  for (let j = 0; j <= i; j++) {
    const k = steps[j][0];
    if (chat.posted.has(k)) continue;
    chat.posted.add(k);
    if (j < i) addMsg(log, "✓ " + steps[j][1], "sys");
    else (CHAT[k]?.(chat.host) || [steps[j][1]]).forEach((m, n) => setTimeout(() => addMsg(log, m), n * 1600));
  }
  const bar = $("#out .chat-bar i");
  if (bar) bar.style.width = Math.round(((i + 0.5) / steps.length) * 100) + "%";
  const ty = $("#out .chat-typing em");
  if (ty) ty.textContent = steps[i][1] + " …";
}

function addMsg(log, text, cls = "") {
  if (!log?.isConnected) return;
  const li = document.createElement("li");
  li.className = "msg " + cls;
  li.innerHTML = `<span class="who">${cls === "sys" ? "" : "Scanner"}</span><p>${esc(text)}</p><time>${mmss(Date.now() - (chat?.t0 || Date.now()))}</time>`;
  log.append(li);
  log.scrollTop = log.scrollHeight;
  const r = log.closest(".chat").getBoundingClientRect();
  if (r.bottom > innerHeight) scrollBy({ top: r.bottom - innerHeight + 24, behavior: "smooth" });
}

function endChat() { clearInterval(chat?.timer); chat = null; document.body.classList.remove("scanning"); }

function showError(msg, url) {
  endChat();
  $("#out").innerHTML = `<div class="notice err" role="alert"><p><b>${esc(msg)}</b></p>${url ? `<button class="btn quiet" type="button" data-retry="${esc(url)}">Noch einmal versuchen</button>` : ""}</div>`;
  $("#intro")?.removeAttribute("hidden");
}

// ---------- Bericht ----------
function render(r) {
  const wasScanning = !!chat;
  endChat();
  current = r;
  const bad = r.findings.filter((x) => x.severity === "critical" || x.severity === "warn");
  const info = r.findings.filter((x) => x.severity === "info");
  const ok = r.findings.filter((x) => x.severity === "ok");
  const measured = r.mode === "browser";
  const gradeCls = r.grade === "?" ? "g-q" : "g-" + r.grade;
  const crit = r.counts.critical, warn = r.counts.warn;
  const sum = crit + warn === 0 ? "Keine offenen Punkte gefunden." : `${crit ? crit + " kritisch" : ""}${crit && warn ? ", " : ""}${warn ? warn + " zum Prüfen" : ""}.`;
  document.title = `Note ${r.grade} für ${r.host} – DSGVO-Schnellcheck`;
  const done = store.get("dsc:done:" + r.id) || {};
  const cats = [...new Set(bad.map((x) => x.cat))];

  $("#out").innerHTML = `
  <article class="report" aria-labelledby="rh">
    <div class="head">
      <div class="stamp ${gradeCls} land" role="img" aria-label="${r.grade === "?" ? "Keine Note, nur Quelltext geprüft" : "Note " + esc(r.grade)}"><b>${esc(r.grade)}</b><span>${measured ? r.score + " / 100" : "vorläufig"}</span></div>
      <div>
        <h2 id="rh">${esc(r.host)}</h2>
        <p class="sum">${sum}</p>
        <p>${measured ? "Gemessen im echten Browser" : "Nur der Quelltext wurde geprüft, darum gibt es keine Note"}, ${fmtDate(r.scannedAt)}${r.cmp ? `. Consent-Tool: ${esc(r.cmp)}` : ""}.</p>
        ${r.prev ? `<p>Letzte Prüfung ${fmtDate(r.prev.at)}: Note ${esc(r.prev.grade)} (${r.prev.score}).</p>` : ""}
      </div>
    </div>
    <div class="meters">${["consent", "legal", "security", "a11y"].map((k) => {
      const v = r.scores?.[k];
      return `<div class="meter"><b>${v == null ? "–" : v}</b><div class="bar"><i style="width:${v ?? 0}%;--c:${color(v)}"></i></div>${CAT[k]}</div>`;
    }).join("")}</div>
    ${r.note ? `<p class="notice">${esc(r.note)}</p>` : ""}

    ${measured ? renderLog(r) : ""}

    ${bad.length ? `<h2>Zuerst beheben</h2>
      ${cats.length > 1 ? `<div class="filters" role="group" aria-label="Nach Bereich filtern"><button type="button" aria-pressed="true" data-filter="">Alle (${bad.length})</button>${cats.map((c) => `<button type="button" aria-pressed="false" data-filter="${c}">${CAT[c]} (${bad.filter((x) => x.cat === c).length})</button>`).join("")}</div>` : ""}
      <ul class="findings" id="bad">${bad.map((x) => item(x, done)).join("")}</ul>` : `<h2>Keine offenen Punkte gefunden</h2><p>Für die geprüften Bereiche wurde nichts Kritisches gemessen. Prüfe trotzdem Unterseiten, Formulare und den Checkout.</p>`}
    ${offerBlock(bad)}
    ${partnerBlock(bad)}
    ${r.fixed?.length ? `<h2>Seit der letzten Prüfung behoben</h2><ul class="fixed">${r.fixed.map((x) => `<li>${esc(x.title)}</li>`).join("")}</ul>` : ""}
    ${info.length ? `<h2>Weitere Hinweise</h2><ul class="findings">${info.map((x) => item(x, done)).join("")}</ul>` : ""}
    ${ok.length ? `<details><summary class="oksum"><h2>In Ordnung (${ok.length})</h2></summary><ul class="findings">${ok.map((x) => item(x, done, true)).join("")}</ul></details>` : ""}

    ${r.shot ? `<h2>So sah die Seite vor jedem Klick aus</h2><figure class="shot"><img src="${esc(r.shot)}" alt="Startseite von ${esc(r.host)} beim ersten Aufruf, vor jeder Entscheidung im Cookie-Banner" loading="lazy" width="1366" height="860"><figcaption>Screenshot aus der Messung, Fenster 1366 × 860 Pixel.</figcaption></figure>` : ""}
    ${renderServices(r)}
    ${renderCookies(r)}
    ${r.history?.length > 1 ? `<h2>Verlauf</h2><div class="scroll"><table><thead><tr><th>Datum</th><th>Note</th><th>Punkte</th></tr></thead><tbody>${r.history.map((h) => `<tr><td>${fmtDate(h.at)}</td><td>${esc(h.grade)}</td><td>${h.score}</td></tr>`).join("")}</tbody></table></div>` : ""}

    <div class="actions">
      <button class="btn" type="button" data-act="print">Als PDF sichern</button>
      <button class="btn quiet" type="button" data-act="link">Link kopieren</button>
      <button class="btn quiet" type="button" data-act="json">Daten als JSON</button>
      <button class="btn quiet" type="button" data-act="again">Neu prüfen</button>
      <label>Bericht für <input type="text" id="client" placeholder="Kunde oder Agentur" value="${esc(store.get("dsc:client") || "")}"></label>
    </div>
    <p class="muted">Technischer Check, keine Rechtsberatung. Geprüft wurden Startseite, Impressum und Datenschutzerklärung. Unterseiten, Checkout und Formulare nach dem Absenden können weitere Dienste laden.</p>
  </article>`;
  $("#u").value = r.host;
  $("#intro")?.setAttribute("hidden", "");
  document.body.classList.add("has-report");
  updatePrintHead();
  if (wasScanning) scrollToOut();
}

function renderLog(r) {
  const col = (title, sub, list, emptyText, neutral = false) => {
    const third = (list || []).filter((h) => !h.first);
    const first = (list || []).filter((h) => h.first).reduce((s, h) => s + h.n, 0);
    return `<section><h3>${title}</h3><p class="sub">${sub}</p>${list == null ? `<p class="muted">${emptyText}</p>` : `<ul>${third.map((h) => `<li class="${neutral ? "" : h.lvl === "critical" ? "bad" : h.lvl === "warn" ? "mid" : ""}"><span class="h">${esc(h.host)}</span><span class="s">${h.service ? esc(h.service) + ", " : ""}${h.n === 1 ? "1 Anfrage" : h.n + " Anfragen"}</span></li>`).join("")}${first ? `<li class="first"><span class="h">eigene Domain</span><span class="s">${first === 1 ? "1 Anfrage" : first + " Anfragen"}</span></li>` : ""}</ul>${neutral || third.some((h) => h.lvl === "critical" || h.lvl === "warn") ? "" : `<p class="empty">Keine bekannten Tracker</p>`}`}</section>`;
  };
  return `<h2>Messprotokoll</h2>
  <div class="log">
    ${col("Vor der Entscheidung", "Erster Aufruf, ohne Klick im Banner", r.network.pre, "")}
    ${col("Nach „Ablehnen“", r.rejectTest?.clicked ? (r.rejectTest.layer === 2 ? "Abgelehnt über die zweite Ebene" : "Ablehnen-Button geklickt") : "", r.rejectTest?.clicked ? r.network.reject : null, r.rejectTest ? "Ablehnen ließ sich nicht automatisch klicken." : "Kein Ablehnen-Button gefunden, darum nicht getestet.")}
    ${col("Nach „Akzeptieren“", r.acceptTest?.clicked ? "Neue Sitzung, Zustimmen geklickt. Hier dürfen Dienste laden." : "", r.acceptTest?.clicked ? r.network.accept : null, "Kein Akzeptieren-Button gefunden, darum nicht getestet.", true)}
  </div>`;
}

function renderServices(r) {
  if (!r.services?.length) return "";
  const ph = { pre: "vor der Entscheidung", reject: "nach Ablehnen", accept: "nach Zustimmen" };
  return `<h2>Erkannte Dienste</h2><div class="scroll"><table><thead><tr><th>Dienst</th><th>Bereich</th><th>Datenfluss</th><th>Gemessen</th></tr></thead><tbody>
    ${r.services.map((s) => `<tr><td><a href="/dienste/${esc(s.id)}">${esc(s.name)}</a></td><td>${esc(s.cat)}</td><td>${esc(s.region)}</td><td class="${s.phases.includes("pre") || s.phases.includes("reject") ? "bad" : ""}">${s.phases.map((p) => ph[p]).join(", ")}</td></tr>`).join("")}
  </tbody></table></div>`;
}

function renderCookies(r) {
  const c = r.cookies?.pre || [];
  const ls = r.storage?.local || [];
  if (!c.length && !ls.length) return r.mode === "browser" ? `<h2>Cookies beim ersten Aufruf</h2><p>Keine Cookies und keine Einträge im lokalen Speicher vor der Entscheidung.</p>` : "";
  const days = (e) => (e > 0 ? Math.max(0, Math.round((e * 1000 - Date.now()) / 864e5)) + " Tage" : "Sitzung");
  return `<h2>Cookies und Speicher beim ersten Aufruf</h2><div class="scroll"><table><thead><tr><th>Name</th><th>Domain</th><th>Laufzeit</th><th>Einordnung</th></tr></thead><tbody>
    ${c.map((x) => `<tr><td><code>${esc(x.n)}</code></td><td>${esc(x.d)}</td><td>${days(x.e)}</td><td class="${x.tracker ? "bad" : ""}">${x.tracker ? "Tracking" : x.third ? "Drittanbieter" : "eigene Domain"}</td></tr>`).join("")}
    ${ls.map((k) => `<tr><td><code>${esc(k)}</code></td><td>localStorage</td><td>dauerhaft</td><td>Speicherzugriff</td></tr>`).join("")}
  </tbody></table></div>`;
}

function item(x, done, compact) {
  const href = x.guide ? `/ratgeber/${x.guide}` : x.service ? `/dienste/${x.service}` : null;
  const isDone = !!done[x.id];
  const code = x.code?.length ? `<details><summary>Code zum Beheben</summary>
    ${x.code.length > 1 ? `<div class="tabs" role="tablist">${x.code.map((v, i) => `<button type="button" role="tab" aria-selected="${i === 0}" data-tab="${i}">${esc(v.label)}</button>`).join("")}</div>` : ""}
    ${x.code.map((v, i) => `<div class="variant"${i ? " hidden" : ""}><pre>${esc(v.code)}</pre><button class="copy" type="button">Code kopieren</button></div>`).join("")}</details>` : "";
  return `<li class="finding ${x.severity}${isDone ? " done-mark" : ""}" data-cat="${x.cat}" data-id="${esc(x.id)}">
    ${compact || x.severity === "ok" || x.severity === "info" ? "" : `<label class="tick noprint"><input type="checkbox" data-done ${isDone ? "checked" : ""}> erledigt</label>`}
    <div class="meta"><span class="sev">${SEV[x.severity]}</span><span>${CAT[x.cat]}</span><span>${PROOF[x.proof] || ""}</span>${x.isNew ? `<span class="new">Neu</span>` : ""}</div>
    <h3>${esc(x.title)}</h3>
    ${x.detail ? `<p>${esc(x.detail)}</p>` : ""}
    ${x.law ? `<p class="law">Grundlage: ${esc(x.law)}</p>` : ""}
    ${x.fix && !compact ? `<p class="fix"><b>So behebst du es:</b> ${esc(x.fix)}${href ? ` <a href="${href}">Anleitung lesen</a>` : ""}</p>` : ""}
    ${x.evidence?.length ? `<details><summary>Beweis ansehen</summary><pre>${esc(x.evidence.join("\n"))}</pre></details>` : ""}
    ${compact ? "" : code}
  </li>`;
}

function offerBlock(bad) {
  const o = CFG.offer;
  if (!o?.url || !bad.length) return "";
  return `<aside class="offer"><h3>${esc(o.title || "Hilfe beim Beheben")}</h3><p>${esc(o.text || "")}</p><a class="btn" href="${esc(o.url)}" rel="noopener">${esc(o.button || "Anfragen")}</a></aside>`;
}
function partnerBlock(bad) {
  const ps = (CFG.partners || []).filter((p) => p.url && p.name && bad.some((x) => (p.cats || []).includes(x.cat)));
  return ps.map((p) => `<p class="ad">Anzeige: <a href="${esc(p.url)}" rel="sponsored noopener" target="_blank">${esc(p.name)}</a> – ${esc(p.text || "")}</p>`).join("");
}

function updatePrintHead() {
  const who = ($("#client")?.value || "").trim();
  store.set("dsc:client", who);
  const h = $("#print-head");
  if (h && current) h.innerHTML = `<p><b>Prüfbericht${who ? " für " + esc(who) : ""}</b><br>${esc(current.host)}, ${fmtDate(current.scannedAt)}. Erstellt mit DSGVO-Schnellcheck.</p>`;
}

// ---------- Interaktion ----------
document.addEventListener("click", async (e) => {
  const t = e.target.closest("button, [data-retry]");
  if (!t) return;
  if (t.matches(".copy")) {
    const src = t.dataset.copy ? $(t.dataset.copy) : t.previousElementSibling;
    try { await navigator.clipboard.writeText(src.textContent); t.textContent = "Kopiert"; } catch { t.textContent = "Bitte manuell kopieren"; }
    setTimeout(() => (t.textContent = "Code kopieren"), 2000);
  } else if (t.dataset.filter !== undefined) {
    $$("[data-filter]").forEach((b) => b.setAttribute("aria-pressed", String(b === t)));
    $$("#bad .finding").forEach((li) => (li.hidden = !!t.dataset.filter && li.dataset.cat !== t.dataset.filter));
  } else if (t.dataset.tab !== undefined) {
    const box = t.closest("details");
    $$("[data-tab]", box).forEach((b) => b.setAttribute("aria-selected", String(b === t)));
    $$(".variant", box).forEach((v, i) => (v.hidden = i !== +t.dataset.tab));
  } else if (t.dataset.retry) start(t.dataset.retry, true);
  else if (t.dataset.act === "print") { updatePrintHead(); $$("details").forEach((d) => (d.open = true)); print(); }
  else if (t.dataset.act === "link") { try { await navigator.clipboard.writeText(location.href); t.textContent = "Link kopiert"; } catch { t.textContent = location.href; } }
  else if (t.dataset.act === "json" && current) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(current, null, 2)], { type: "application/json" }));
    a.download = `dsgvo-check-${current.host}-${current.scannedAt.slice(0, 10)}.json`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  } else if (t.dataset.act === "again" && current) start(current.input || current.finalUrl || current.host, true);
});
document.addEventListener("change", (e) => {
  if (e.target.matches("[data-done]") && current) {
    const li = e.target.closest(".finding");
    const d = store.get("dsc:done:" + current.id) || {};
    if (e.target.checked) d[li.dataset.id] = 1; else delete d[li.dataset.id];
    store.set("dsc:done:" + current.id, d);
    li.classList.toggle("done-mark", e.target.checked);
  }
});
document.addEventListener("input", (e) => { if (e.target.id === "client") updatePrintHead(); });
window.addEventListener("beforeprint", () => { updatePrintHead(); $$("details").forEach((d) => (d.open = true)); });

document.addEventListener("DOMContentLoaded", () => {
  $("#f")?.addEventListener("submit", (e) => { e.preventDefault(); const v = $("#u").value.trim(); if (v) start(v, $("#fresh")?.checked); });
  const q = new URLSearchParams(location.search);
  if (q.has("demo")) {
    fetch("/demo.json").then((r) => r.json()).then(render).catch(() => showError("Das Beispiel konnte nicht geladen werden."));
  } else if (q.get("id")) {
    $("#intro")?.setAttribute("hidden", "");
    showProgress("queued", "browser");
    poll(q.get("id"));
  } else if (q.get("url")) {
    $("#u").value = q.get("url");
    start(q.get("url"), false);
  }
});
