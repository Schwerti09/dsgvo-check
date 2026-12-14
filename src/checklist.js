// DSGVO-Checklisten-Generator – Client. Fortschritt bleibt nur im Browser (localStorage).
"use strict";
(() => {
  const el = document.getElementById("ck-data");
  if (!el) return;
  const { modules, branches } = JSON.parse(el.textContent);
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const KEY = "dsc:ck";
  const load = () => { try { return new Set(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch { return new Set(); } };
  const save = (s) => { try { localStorage.setItem(KEY, JSON.stringify([...s])); } catch {} };
  let done = load();
  const root = $("#ck");
  const out = $("#ck-out");
  const q = new URLSearchParams(location.search);
  let branch = branches.find((b) => b.slug === (q.get("b") || root.dataset.branch)) || null;
  let active = new Set(q.get("m") ? q.get("m").split(",") : branch ? branch.modules : root.dataset.branch === "" ? [] : ["basis"]);
  let openOnly = false;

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

  function render() {
    const mods = modules.filter((m) => m.always || active.has(m.id));
    const ids = mods.flatMap((m) => m.items.map((i) => m.id + "." + i.id));
    const n = ids.filter((id) => done.has(id)).length;
    const pct = ids.length ? Math.round((n / ids.length) * 100) : 0;
    out.innerHTML = `
      <div class="ck-head" id="ck-head">
        <div class="ck-prog" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="Fortschritt"><b>${pct} %</b><span>${n} von ${ids.length} Aufgaben erledigt${branch ? " · " + esc(branch.name) : ""}</span><div class="bar"><i style="width:${pct}%"></i></div></div>
        <div class="ck-tools"><label class="ck-switch"><input type="checkbox" id="ck-open"${openOnly ? " checked" : ""}> Nur offene zeigen</label>
          <button type="button" class="btn quiet" data-ck="share">Link kopieren</button><button type="button" class="btn quiet" data-ck="print">Drucken / PDF</button><button type="button" class="btn quiet" data-ck="reset">Zurücksetzen</button></div>
      </div>
      <fieldset class="ck-chips"><legend>Bereiche – passt etwas nicht? An- oder abwählen:</legend>
        ${modules.filter((m) => !m.always).map((m) => `<label class="chip"><input type="checkbox" data-mod="${m.id}"${active.has(m.id) ? " checked" : ""}><span>${esc(m.icon)} ${esc(m.title)}</span></label>`).join("")}
      </fieldset>
      ${mods.map((m) => {
        const mi = m.items.map((i) => m.id + "." + i.id), mn = mi.filter((id) => done.has(id)).length;
        return `<section class="ck-mod${mn === mi.length ? " complete" : ""}" id="m-${m.id}"><h2><span class="ck-ic" aria-hidden="true">${esc(m.icon)}</span>${esc(m.title)} <small>${mn}/${mi.length}</small></h2>${m.intro ? `<p>${esc(m.intro)}</p>` : ""}
          <ul class="ck-list">${m.items.map((i) => { const id = m.id + "." + i.id, d = done.has(id); return `<li class="${d ? "done" : ""}"${openOnly && d ? " hidden" : ""}><label><input type="checkbox" data-id="${id}"${d ? " checked" : ""}><span class="ck-t">${esc(i.t)}</span></label>
            ${i.d || i.law || i.link ? `<p class="ck-d">${i.d ? esc(i.d) + " " : ""}${i.law ? `<span class="law">${esc(i.law)}</span>` : ""}${i.link ? ` <a href="${esc(i.link)}">${i.link === "/" ? "Jetzt prüfen" : "Mehr dazu"}</a>` : ""}</p>` : ""}</li>`; }).join("")}</ul></section>`;
      }).join("")}
      <p class="muted">Dein Fortschritt wird nur in diesem Browser gespeichert. Die Checkliste ist eine Orientierung und ersetzt keine Rechtsberatung.</p>`;
    const head = $("#ck-head");
    if (head) head.dataset.pct = pct;
  }

  // Nach einem Häkchen nur Zähler aktualisieren – Fokus und Scrollposition bleiben erhalten
  function update(c) {
    const li = c.closest("li"); li.classList.toggle("done", c.checked);
    if (openOnly && c.checked) setTimeout(() => { li.hidden = true; }, 600);
    const all = [...out.querySelectorAll("input[data-id]")], n = all.filter((x) => x.checked).length;
    const pct = all.length ? Math.round((n / all.length) * 100) : 0;
    const prog = out.querySelector(".ck-prog");
    prog.setAttribute("aria-valuenow", pct); prog.querySelector("b").textContent = pct + " %";
    prog.querySelector("span").textContent = `${n} von ${all.length} Aufgaben erledigt${branch ? " · " + branch.name : ""}`;
    prog.querySelector(".bar i").style.width = pct + "%";
    const sec = c.closest(".ck-mod"), mi = [...sec.querySelectorAll("input[data-id]")], mn = mi.filter((x) => x.checked).length;
    sec.querySelector("h2 small").textContent = mn + "/" + mi.length; sec.classList.toggle("complete", mn === mi.length);
  }

  function choose(b, fromInput) {
    branch = b;
    active = new Set(b ? b.modules : ["basis"]);
    const res = $("#ck-result");
    if (res) res.innerHTML = b ? `Erkannt: <b>${esc(b.name)}</b> – ${b.modules.length} Bereiche. <a href="/checkliste/${b.slug}">Eigene Seite für ${esc(b.name)}</a>` : fromInput ? "Keine Branche erkannt – wähle unten die passenden Bereiche aus." : "";
    const u = new URL(location.href); u.search = b ? "?b=" + b.slug : ""; history.replaceState(null, "", u);
    render();
    out.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }

  $("#ck-form")?.addEventListener("submit", (e) => { e.preventDefault(); const v = $("#ck-q").value.trim(); if (v) choose(detect(v), true); });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-pick]");
    if (b) { e.preventDefault(); choose(branches.find((x) => x.slug === b.dataset.pick), false); return; }
    const t = e.target.closest("[data-ck]");
    if (!t) return;
    if (t.dataset.ck === "print") print();
    if (t.dataset.ck === "reset" && confirm("Alle Häkchen in dieser Checkliste entfernen?")) { out.querySelectorAll("[data-id]").forEach((c) => done.delete(c.dataset.id)); save(done); render(); }
    if (t.dataset.ck === "share") {
      const u = new URL(location.origin + "/checkliste/"); if (branch) u.searchParams.set("b", branch.slug); u.searchParams.set("m", [...active].join(","));
      navigator.clipboard?.writeText(u.href).then(() => { t.textContent = "Kopiert"; setTimeout(() => (t.textContent = "Link kopieren"), 2000); }, () => prompt("Link kopieren:", u.href));
    }
  });
  out.addEventListener("change", (e) => {
    const c = e.target;
    if (c.dataset.id) { c.checked ? done.add(c.dataset.id) : done.delete(c.dataset.id); save(done); update(c); }
    else if (c.dataset.mod) { c.checked ? active.add(c.dataset.mod) : active.delete(c.dataset.mod); const y = scrollY; render(); scrollTo(0, y); }
    else if (c.id === "ck-open") { openOnly = c.checked; render(); }
  });
  if (q.get("q")) { const i = $("#ck-q"); if (i) i.value = q.get("q"); choose(detect(q.get("q")), true); }
  else if (branch || q.get("m") || root.dataset.branch) render();
})();
