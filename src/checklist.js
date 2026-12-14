// DSGVO-Checklisten-Generator – Client. Geführt: erst die nächsten 3 Schritte, Themen zugeklappt.
// Fortschritt bleibt nur im Browser (localStorage).
"use strict";
(() => {
  const el = document.getElementById("ck-data");
  if (!el) return;
  const { modules, branches } = JSON.parse(el.textContent);
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const PRIO = { 1: "Sofort", 2: "Wichtig", 3: "Später" };
  const MIN = { "5 Min": 5, "15 Min": 15, "30 Min": 30, "1 Std": 60, "1–2 Std": 90, "Projekt": 240 };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const KEY = "dsc:ck";
  const load = () => { try { return new Set(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch { return new Set(); } };
  const save = (s) => { try { localStorage.setItem(KEY, JSON.stringify([...s])); } catch {} };
  let done = load();
  const root = $("#ck");
  const out = $("#ck-out");
  const q = new URLSearchParams(location.search);
  let branch = branches.find((b) => b.slug === (q.get("b") || root.dataset.branch)) || null;
  let active = new Set(q.get("m") ? q.get("m").split(",") : branch ? branch.modules : root.dataset.branch === "" ? [] : ["basis"]);
  let openOnly = false, fitOpen = false;
  const openMods = new Set();

  // Freitext → Branche: ganze Wörter oder Wortanfänge, kurze Stichwörter nur exakt
  const norm = (s) => s.toLowerCase().normalize("NFC").replace(/[^a-zäöüß0-9 -]/g, " ");
  function detect(text) {
    const words = norm(text).split(/[\s-]+/).filter(Boolean);
    const joined = " " + words.join(" ") + " ";
    let best = null, bestScore = 0;
    for (const b of branches) {
      let s = 0;
      for (const k of b.kw) {
        if (k.length <= 3) { if (words.includes(k)) s += 2; }
        else if (joined.includes(" " + k) || words.some((w) => w.length >= 4 && (w.startsWith(k) || k.startsWith(w) && w.length >= 5))) s += k.includes(" ") ? 3 : 2;
        else if (words.some((w) => w.length >= 6 && w.includes(k))) s += 1;
      }
      if (s > bestScore) { best = b; bestScore = s; }
    }
    return best;
  }

  const mods = () => modules.filter((m) => m.always || active.has(m.id));
  const tasks = () => mods().flatMap((m) => m.items.map((i) => ({ ...i, key: m.id + "." + i.id, mod: m })));
  const hours = (min) => (min < 60 ? `${min} Min` : `${(Math.round(min / 30) / 2).toLocaleString("de-DE")} Std`);
  // Reihenfolge: Dringlichkeit, dann kurze Aufgaben zuerst (schnelle Erfolge), dann Themenreihenfolge
  const nextTasks = (n) => tasks().filter((t) => !done.has(t.key)).sort((a, b) => a.p - b.p || MIN[a.e] - MIN[b.e]).slice(0, n);

  const how = (i) => i.d || i.law || i.link ? `<details class="ck-how"><summary>Wie geht das?</summary><p>${i.d ? esc(i.d) + " " : ""}${i.law ? `<span class="law">${esc(i.law)}</span>` : ""}${i.link ? ` <a href="${esc(i.link)}">${i.link === "/" ? "Jetzt prüfen" : "Mehr dazu"}</a>` : ""}</p></details>` : "";
  const tags = (i) => `<span class="ck-tags"><span class="prio p${i.p}">${PRIO[i.p]}</span><span class="eff" title="geschätzter Aufwand">⏱ ${esc(i.e)}</span></span>`;
  const item = (i, key, extra = "") => { const d = done.has(key); return `<li class="ck-item${d ? " done" : ""}" data-key="${key}"${openOnly && d && !extra ? " hidden" : ""}><label><input type="checkbox" data-id="${key}"${d ? " checked" : ""}><span class="ck-t">${esc(i.t)}</span></label>${tags(i)}${extra}${how(i)}</li>`; };

  function nextBox() {
    const all = tasks(), next = nextTasks(3);
    if (!all.length) return "";
    if (!next.length) return `<section class="ck-next fin" id="ck-next"><h2>Geschafft! 🎉</h2><p>Alle ${all.length} Aufgaben sind abgehakt. Prüfe die Punkte einmal im Jahr – und deine Website nach jeder Änderung mit dem <a href="/">Schnellcheck</a>.</p></section>`;
    return `<section class="ck-next" id="ck-next" aria-labelledby="ck-next-h"><h2 id="ck-next-h">Deine nächsten ${next.length > 1 ? next.length + " Schritte" : "Schritt"}</h2><p class="muted">Das Dringendste zuerst, kurze Aufgaben vorne. Abhaken – dann rückt der nächste Schritt nach.</p>
      <ol class="ck-list">${next.map((t) => item(t, t.key, `<span class="ck-in">${esc(t.mod.icon)} ${esc(t.mod.title)}</span>`)).join("")}</ol></section>`;
  }

  function modSummary(m) {
    const keys = m.items.map((i) => m.id + "." + i.id), n = keys.filter((k) => done.has(k)).length;
    const urgent = m.items.filter((i) => i.p === 1 && !done.has(m.id + "." + i.id)).length, pct = Math.round((n / keys.length) * 100);
    return `<span class="ck-ic" aria-hidden="true">${esc(m.icon)}</span><span class="ck-mt">${esc(m.title)}</span>
      ${n === keys.length ? `<span class="ok">✓ erledigt</span>` : urgent ? `<span class="prio p1">${urgent} sofort</span>` : ""}
      <span class="ck-mbar" aria-hidden="true"><i style="width:${pct}%"></i></span><small>${n}/${keys.length}</small>`;
  }

  function dash() {
    const all = tasks(), open = all.filter((t) => !done.has(t.key)), n = all.length - open.length;
    const pct = all.length ? Math.round((n / all.length) * 100) : 0, C = 2 * Math.PI * 34;
    const quick = open.filter((t) => MIN[t.e] <= 30).length, urgent = open.filter((t) => t.p === 1).length;
    const urgentMin = open.filter((t) => t.p === 1).reduce((s, t) => s + MIN[t.e], 0);
    return `<div class="ck-ring" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="Fortschritt"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34" class="bg"/><circle cx="40" cy="40" r="34" class="fg" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - pct / 100)).toFixed(1)}"/></svg><b>${pct} %</b></div>
      <div class="ck-stats"><p class="ck-sum"><b>${n} von ${all.length}</b> erledigt${branch ? ` · ${esc(branch.name)}` : ""}</p>
      <ul class="ck-facts">${urgent ? `<li><span class="prio p1">${urgent} sofort</span> zusammen ca. <b>${hours(urgentMin)}</b></li>` : ""}${quick ? `<li><b>${quick}</b> schnelle Erfolge unter 30 Min.</li>` : ""}</ul></div>`;
  }

  function render() {
    const ms = mods();
    if (!ms.length) { out.innerHTML = ""; return; }
    const extra = modules.filter((m) => !m.always);
    out.innerHTML = `
      <div class="ck-head" id="ck-head"><div class="ck-dash" id="ck-dash">${dash()}</div>
        <div class="ck-tools"><button type="button" class="btn quiet" data-ck="share">Link kopieren</button><button type="button" class="btn quiet" data-ck="print">Drucken / PDF</button><button type="button" class="btn quiet" data-ck="reset">Zurücksetzen</button></div></div>
      <p class="ck-toast" id="ck-toast" role="status" aria-live="polite"></p>
      <div id="ck-nextwrap">${nextBox()}</div>
      <details class="ck-fit" id="ck-fit"${fitOpen ? " open" : ""}><summary>Passt die Auswahl? <b>${ms.length} Themen</b> aktiv – <span class="lnk">anpassen</span></summary>
        <p class="muted">Kurz beantworten – die Checkliste passt sich sofort an. Die Grundpflichten gelten immer.</p>
        <ul class="ck-qs">${extra.map((m) => `<li><label class="ck-q"><span>${esc(m.q || m.title)}</span><input type="checkbox" role="switch" data-mod="${m.id}"${active.has(m.id) ? " checked" : ""}><span class="sw" aria-hidden="true"><i>Ja</i><i>Nein</i></span></label></li>`).join("")}</ul></details>
      <div class="ck-allhead"><h2>Alle Themen</h2><label class="ck-switch"><input type="checkbox" id="ck-open"${openOnly ? " checked" : ""}> Erledigte ausblenden</label></div>
      ${ms.map((m) => `<details class="ck-mod${m.items.every((i) => done.has(m.id + "." + i.id)) ? " complete" : ""}" id="m-${m.id}" data-mod-id="${m.id}"${openMods.has(m.id) ? " open" : ""}><summary>${modSummary(m)}</summary>
        ${m.intro ? `<p class="ck-intro">${esc(m.intro)}</p>` : ""}<ul class="ck-list">${[...m.items].sort((a, b) => a.p - b.p).map((i) => item(i, m.id + "." + i.id)).join("")}</ul></details>`).join("")}
      <p class="muted">Dein Fortschritt wird nur in diesem Browser gespeichert. Die Checkliste ist eine Orientierung und ersetzt keine Rechtsberatung.</p>`;
  }

  let toastT;
  function toast(msg) { const t = $("#ck-toast"); if (!t) return; t.textContent = msg; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 3500); }

  // Nach einem Häkchen nur Zahlen, Themenköpfe und die Schritte-Box erneuern – die Liste bleibt stehen
  let nextT;
  function update(c) {
    const key = c.dataset.id, on = c.checked, inNext = !!c.closest("#ck-next");
    out.querySelectorAll(`input[data-id="${key}"]`).forEach((x) => { x.checked = on; const li = x.closest("li"); li.classList.toggle("done", on); if (openOnly && on && !x.closest("#ck-next")) setTimeout(() => { li.hidden = true; }, 600); });
    $("#ck-dash").innerHTML = dash();
    const m = modules.find((x) => x.id === key.split(".")[0]), sec = $("#m-" + m.id);
    const wasDone = sec.classList.contains("complete"), isDone = m.items.every((i) => done.has(m.id + "." + i.id));
    sec.querySelector("summary").innerHTML = modSummary(m); sec.classList.toggle("complete", isDone);
    if (on && tasks().every((t) => done.has(t.key))) toast("Alles erledigt – stark! 🎉");
    else if (isDone && !wasDone) toast(`✓ Thema „${m.title}“ komplett erledigt!`);
    clearTimeout(nextT);
    nextT = setTimeout(() => {
      $("#ck-nextwrap").innerHTML = nextBox();
      if (inNext) ($("#ck-next input[data-id]") || $("#ck-next h2"))?.focus({ preventScroll: true });
    }, on && inNext ? (reduce ? 0 : 650) : 0);
  }

  function choose(b, fromInput) {
    branch = b;
    active = new Set(b ? b.modules : ["basis"]);
    fitOpen = !b; openMods.clear();
    const res = $("#ck-result");
    if (res) res.innerHTML = b ? `Erkannt: <b>${esc(b.name)}</b> – ${b.modules.length} Themen. <a href="/checkliste/${b.slug}">Eigene Seite für ${esc(b.name)}</a>` : fromInput ? "Keine Branche erkannt – beantworte unten kurz, was auf dich zutrifft." : "";
    const u = new URL(location.href); u.search = b ? "?b=" + b.slug : ""; history.replaceState(null, "", u);
    render();
    out.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }

  $("#ck-form")?.addEventListener("submit", (e) => { e.preventDefault(); const v = $("#ck-q").value.trim(); if (v) choose(detect(v), true); });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-pick]");
    if (b) { e.preventDefault(); choose(branches.find((x) => x.slug === b.dataset.pick), false); return; }
    const t = e.target.closest("[data-ck]");
    if (!t) return;
    if (t.dataset.ck === "print") print();
    if (t.dataset.ck === "reset" && confirm("Alle Häkchen in dieser Checkliste entfernen?")) { tasks().forEach((x) => done.delete(x.key)); save(done); render(); }
    if (t.dataset.ck === "share") {
      const u = new URL(location.origin + "/checkliste/"); if (branch) u.searchParams.set("b", branch.slug); u.searchParams.set("m", [...active].join(","));
      navigator.clipboard?.writeText(u.href).then(() => { t.textContent = "Kopiert"; setTimeout(() => (t.textContent = "Link kopieren"), 2000); }, () => prompt("Link kopieren:", u.href));
    }
  });
  out.addEventListener("toggle", (e) => {
    const d = e.target;
    if (d.dataset?.modId) d.open ? openMods.add(d.dataset.modId) : openMods.delete(d.dataset.modId);
    if (d.id === "ck-fit") fitOpen = d.open;
  }, true);
  out.addEventListener("change", (e) => {
    const c = e.target;
    if (c.dataset.id) { c.checked ? done.add(c.dataset.id) : done.delete(c.dataset.id); save(done); update(c); }
    else if (c.dataset.mod) {
      c.checked ? active.add(c.dataset.mod) : active.delete(c.dataset.mod);
      const u = new URL(location.href); u.search = (branch ? "?b=" + branch.slug + "&" : "?") + "m=" + [...active].join(","); history.replaceState(null, "", u);
      const y = scrollY; render(); scrollTo(0, y); $(`input[data-mod="${c.dataset.mod}"]`)?.focus({ preventScroll: true });
    }
    else if (c.id === "ck-open") { openOnly = c.checked; render(); $("#ck-open")?.focus({ preventScroll: true }); }
  });
  // Drucken: alle Themen und Erklärungen aufklappen, danach alten Zustand wiederherstellen
  let closed = [];
  addEventListener("beforeprint", () => { closed = [...out.querySelectorAll("details:not([open])")]; closed.forEach((d) => (d.open = true)); });
  addEventListener("afterprint", () => { closed.forEach((d) => (d.open = false)); closed = []; });

  if (q.get("q")) { const i = $("#ck-q"); if (i) i.value = q.get("q"); choose(detect(q.get("q")), true); }
  else if (branch || q.get("m") || root.dataset.branch) render();
})();
