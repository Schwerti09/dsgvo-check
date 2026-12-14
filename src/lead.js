// Vormerken-Formular auf /preise/ und /agenturen/. Kein Tracking; sendet nur an /api/lead.
"use strict";
(() => {
  const f = document.getElementById("lead-form");
  if (!f) return;
  const $ = (id) => document.getElementById(id);
  const plan = $("lf-plan"), dom = $("lf-dom"), msg = $("lf-msg"), btn = f.querySelector("button[type=submit]");
  const q = new URLSearchParams(location.search);
  const showDom = () => { dom.hidden = plan.value !== "agentur"; };
  const pick = (id) => { if ([...plan.options].some((o) => o.value === id)) { plan.value = id; showDom(); } };
  if (q.get("paket")) pick(q.get("paket"));
  if (q.get("site")) $("lf-site").value = q.get("site").slice(0, 200);
  plan.addEventListener("change", showDom);
  // "Vormerken" auf einer Paketkarte: Paket übernehmen, zum Formular, Fokus ins E-Mail-Feld
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-plan]");
    if (!a) return;
    e.preventDefault();
    pick(a.dataset.plan);
    const u = new URL(location.href); u.searchParams.set("paket", a.dataset.plan); u.hash = "vormerken"; history.replaceState(null, "", u);
    f.closest("section").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    setTimeout(() => $("lf-email").focus({ preventScroll: true }), 400);
  });
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("lf-email"), consent = $("lf-consent");
    if (!email.checkValidity()) { msg.textContent = "Bitte gib eine gültige E-Mail-Adresse ein."; email.focus(); return; }
    if (!consent.checked) { msg.textContent = "Bitte bestätige, dass wir dir zum Start schreiben dürfen."; consent.focus(); return; }
    btn.disabled = true; msg.textContent = "Wird gespeichert …";
    try {
      const r = await fetch("/api/lead", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.value, plan: plan.value, site: $("lf-site").value, domains: $("lf-domains").value, website_url: $("lf-hp").value, consent: consent.checked }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Das hat nicht geklappt. Bitte später noch einmal versuchen.");
      f.innerHTML = `<p class="lf-done" tabindex="-1">✓ Vorgemerkt! Wir schreiben dir an <b></b>, sobald „${plan.options[plan.selectedIndex].text.split(" – ")[0]}“ startet.</p>`;
      f.querySelector("b").textContent = email.value;
      f.querySelector(".lf-done").focus();
    } catch (err) { msg.textContent = err.message; btn.disabled = false; }
  });
})();

// Kontaktformular auf /kontakt/
(() => {
  const f = document.getElementById("contact-form");
  if (!f) return;
  const $ = (id) => document.getElementById(id);
  const msg = $("cf-msg"), text = $("cf-text"), count = $("cf-count"), btn = f.querySelector("button[type=submit]");
  const q = new URLSearchParams(location.search);
  if (q.get("thema")) { const o = [...$("cf-topic").options].find((x) => x.value === q.get("thema")); if (o) o.selected = true; }
  text.addEventListener("input", () => { count.textContent = text.value.length + " / 4000"; });
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("cf-email");
    if (!email.checkValidity()) { msg.textContent = "Bitte gib eine gültige E-Mail-Adresse ein, damit wir antworten können."; email.focus(); return; }
    if (text.value.trim().length < 10) { msg.textContent = "Bitte schreib uns ein paar Worte mehr (mindestens 10 Zeichen)."; text.focus(); return; }
    btn.disabled = true; msg.textContent = "Wird gesendet …";
    try {
      const r = await fetch("/api/contact", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ topic: $("cf-topic").value, name: $("cf-name").value, email: email.value, text: text.value, website_url: $("cf-hp").value }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Das hat nicht geklappt. Bitte später noch einmal versuchen.");
      f.innerHTML = '<p class="lf-done" tabindex="-1">✓ Danke! Deine Nachricht ist angekommen. Wir antworten an <b></b>.</p>';
      f.querySelector("b").textContent = email.value;
      f.querySelector(".lf-done").focus();
    } catch (err) { msg.textContent = err.message; btn.disabled = false; }
  });
})();
