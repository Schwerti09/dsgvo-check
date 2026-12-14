// Verwaltung: Vormerkungen und Kontaktanfragen anzeigen. Alle Inhalte stammen aus Formularen → nur maskiert ausgeben.
"use strict";
(() => {
  const form = document.getElementById("admin-login");
  if (!form) return;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const fmt = (d) => new Date(d).toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" });
  const KEY = "dsc:admin";
  const PLAN = { check: "Ausführlicher Check", monitoring: "Monitoring", agentur: "Agentur" };
  let key = sessionStorage.getItem(KEY) || "";
  async function load() {
    $("ad-msg").textContent = "Lade …";
    const r = await fetch("/api/admin", { headers: { "x-admin-key": key }, cache: "no-store" });
    if (r.status === 403) { sessionStorage.removeItem(KEY); $("ad-msg").textContent = "Schlüssel falsch."; return; }
    if (!r.ok) { $("ad-msg").textContent = "Fehler " + r.status; return; }
    const d = await r.json();
    sessionStorage.setItem(KEY, key);
    $("ad-msg").textContent = "";
    form.hidden = true;
    const byPlan = Object.entries(d.leads.reduce((a, l) => ((a[l.plan] = (a[l.plan] || 0) + 1), a), {}));
    $("ad-out").innerHTML = `
      <p class="ad-sum"><b>${d.messages.length}</b> Kontaktanfragen · <b>${d.leads.length}</b> Vormerkungen${byPlan.length ? " (" + byPlan.map(([p, n]) => `${esc(PLAN[p] || p)}: ${n}`).join(", ") + ")" : ""}
        <button type="button" class="btn quiet" data-ad="reload">Aktualisieren</button><button type="button" class="btn quiet" data-ad="logout">Abmelden</button></p>
      <h2>Kontaktanfragen <button type="button" class="btn quiet" data-csv="messages">CSV</button></h2>
      ${d.messages.length ? `<ul class="ad-msgs">${d.messages.map((m) => `<li><p class="ad-meta"><b>${esc(m.topic)}</b> · ${fmt(m.at)} · ${esc(m.name || "ohne Namen")} · <a href="mailto:${esc(m.email)}?subject=${encodeURIComponent("Re: " + m.topic)}">${esc(m.email)}</a></p><p class="ad-text">${esc(m.text)}</p></li>`).join("")}</ul>` : "<p>Noch keine Anfragen.</p>"}
      <h2>Vormerkungen <button type="button" class="btn quiet" data-csv="leads">CSV</button></h2>
      ${d.leads.length ? `<div class="scroll"><table><thead><tr><th>Datum</th><th>Paket</th><th>E-Mail</th><th>Domain</th><th>Domains</th></tr></thead><tbody>${d.leads.map((l) => `<tr><td>${fmt(l.at)}</td><td>${esc(PLAN[l.plan] || l.plan)}</td><td><a href="mailto:${esc(l.email)}">${esc(l.email)}</a></td><td>${esc(l.site || "–")}</td><td>${esc(l.domains || "–")}</td></tr>`).join("")}</tbody></table></div>` : "<p>Noch keine Vormerkungen.</p>"}`;
  }
  form.addEventListener("submit", (e) => { e.preventDefault(); key = $("ad-key").value.trim(); if (key) load(); });
  document.addEventListener("click", async (e) => {
    const t = e.target.closest("[data-ad],[data-csv]");
    if (!t) return;
    if (t.dataset.ad === "reload") load();
    if (t.dataset.ad === "logout") { sessionStorage.removeItem(KEY); key = ""; $("ad-out").innerHTML = ""; form.hidden = false; $("ad-key").value = ""; }
    if (t.dataset.csv) {
      const r = await fetch("/api/leads?type=" + t.dataset.csv, { headers: { "x-admin-key": key } });
      if (!r.ok) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await r.blob());
      a.download = (t.dataset.csv === "messages" ? "kontaktanfragen" : "vormerkungen") + "-" + new Date().toISOString().slice(0, 10) + ".csv";
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }
  });
  if (key) load();
})();
