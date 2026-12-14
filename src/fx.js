// Visuelle Effekte (rein dekorativ, keine Daten, keine externen Ressourcen).
(() => {
  "use strict";
  const d = document, root = d.documentElement;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(pointer: fine)").matches;
  root.classList.add("fx");
  const net = { mx: -999, my: -999, boost: 0 };

  const ready = (fn) => (d.readyState === "loading" ? d.addEventListener("DOMContentLoaded", fn) : fn());

  ready(() => {
    // Kopfzeile beim Scrollen verdichten
    const top = d.querySelector(".top");
    const onScroll = () => top && top.classList.toggle("scrolled", scrollY > 8);
    addEventListener("scroll", onScroll, { passive: true }); onScroll();

    // Einblenden beim Scrollen
    const targets = d.querySelectorAll("main h2, #intro > p, .method li, .cols, .codebox, .cta, .facts, .article > p, .article > ul, .article > ol, .hub > *, .stats .stat, .disclaimer");
    if (!still && "IntersectionObserver" in window) {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("on"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
      targets.forEach((el) => {
        const sib = el.parentElement ? [...el.parentElement.children].filter((c) => c.classList.contains("rv")).length : 0;
        el.classList.add("rv"); el.style.setProperty("--d", Math.min(sib, 4) * 0.08 + "s"); io.observe(el);
      });
    }

    // Zähler hochlaufen lassen
    d.querySelectorAll("[data-count]").forEach((el) => {
      const end = parseInt(el.dataset.count, 10); if (!end || still) return;
      const suffix = el.dataset.suffix || ""; const t0 = performance.now(), dur = 1400;
      const step = (t) => { const p = Math.min(1, (t - t0) / dur); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 4))) + suffix; if (p < 1) requestAnimationFrame(step); };
      el.textContent = "0" + suffix; requestAnimationFrame(step);
    });

    // Platzhalter mit wechselnden Beispiel-Domains
    const u = d.getElementById("u");
    if (u && !still) {
      const list = ["deine-domain.de", "shop-beispiel.de", "praxis-muster.de", "agentur.berlin", "mein-verein.org"];
      let i = 0, ch = 0, del = false;
      const tick = () => {
        if (d.activeElement !== u && !u.value) {
          const w = list[i];
          ch += del ? -1 : 1; u.placeholder = w.slice(0, ch) || "​";
          if (!del && ch === w.length) { del = true; return setTimeout(tick, 1800); }
          if (del && ch === 0) { del = false; i = (i + 1) % list.length; }
        }
        setTimeout(tick, del ? 40 : 85);
      };
      setTimeout(tick, 1600);
    }

    // Schockwelle beim Absenden
    d.addEventListener("submit", (e) => {
      if (still) return;
      const b = e.target.querySelector(".btn"); if (!b) return;
      const r = b.getBoundingClientRect(); const s = d.createElement("div");
      s.className = "shock"; s.style.left = r.left + r.width / 2 + "px"; s.style.top = r.top + r.height / 2 + "px";
      d.body.appendChild(s); setTimeout(() => s.remove(), 1000);
      net.boost = 1;
    }, true);

    if (fine && !still) {
      // Lichtkegel folgt dem Zeiger
      let mx = innerWidth / 2, my = innerHeight / 4, raf = 0;
      addEventListener("pointermove", (e) => {
        mx = e.clientX; my = e.clientY; net.mx = mx; net.my = my;
        if (!raf) raf = requestAnimationFrame(() => { root.style.setProperty("--mx", mx + "px"); root.style.setProperty("--my", my + "px"); raf = 0; });
      }, { passive: true });

      // 3D-Neigung der Karten
      d.querySelectorAll(".method li").forEach((c) => {
        c.addEventListener("pointermove", (e) => {
          const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
          c.style.setProperty("--rx", (x - 0.5) * 12 + "deg"); c.style.setProperty("--ry", (0.5 - y) * 12 + "deg");
          c.style.setProperty("--lx", x * 100 + "%"); c.style.setProperty("--ly", y * 100 + "%");
        });
        c.addEventListener("pointerleave", () => { c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); });
      });

      // Magnetischer Button
      d.querySelectorAll(".check .btn").forEach((b) => {
        b.addEventListener("pointermove", (e) => {
          const r = b.getBoundingClientRect();
          b.style.setProperty("--bx", (e.clientX - r.left - r.width / 2) * 0.18 + "px"); b.style.setProperty("--by", (e.clientY - r.top - r.height / 2) * 0.3 + "px");
        });
        b.addEventListener("pointerleave", () => { b.style.setProperty("--bx", "0px"); b.style.setProperty("--by", "0px"); });
      });
    }

    if (!still) startNet();
  });

  // Partikelnetz: kleine "Datenpakete", die sich verbinden; beim Scan schneller
  function startNet() {
    const c = d.createElement("canvas"); c.className = "fx-net"; c.setAttribute("aria-hidden", "true");
    d.body.prepend(c);
    const x = c.getContext("2d"); if (!x) return;
    let W, H, dpr, pts = [], run = true, frame = 0, scanning = false;
    const cols = ["108,212,255", "155,123,255", "255,92,214"];
    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
      c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(90, Math.round((W * H) / 20000));
      pts = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35, r: Math.random() * 1.6 + 0.6, c: cols[(Math.random() * 3) | 0] }));
    };
    size(); addEventListener("resize", size);
    d.addEventListener("visibilitychange", () => { run = !d.hidden; if (run) requestAnimationFrame(draw); });
    const L = 130;
    function draw() {
      if (!run) return;
      if (++frame % 30 === 0) scanning = !!d.querySelector("#out .progress");
      const sp = (scanning ? 4 : 1) + net.boost * 8; net.boost *= 0.95;
      x.clearRect(0, 0, W, H);
      for (const p of pts) {
        p.x += p.vx * sp; p.y += p.vy * sp;
        if (p.x < -10) p.x = W + 10; else if (p.x > W + 10) p.x = -10;
        if (p.y < -10) p.y = H + 10; else if (p.y > H + 10) p.y = -10;
      }
      x.lineWidth = 1;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        for (let j = i + 1; j < pts.length; j++) {
          const b = pts[j], dx = a.x - b.x, dy = a.y - b.y, q = dx * dx + dy * dy;
          if (q < L * L) { x.strokeStyle = `rgba(${a.c},${(1 - Math.sqrt(q) / L) * 0.22})`; x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke(); }
        }
        const mx = a.x - net.mx, my = a.y - net.my, m = mx * mx + my * my;
        if (m < 190 * 190) { x.strokeStyle = `rgba(${a.c},${(1 - Math.sqrt(m) / 190) * 0.55})`; x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(net.mx, net.my); x.stroke(); }
        x.fillStyle = `rgba(${a.c},.9)`; x.beginPath(); x.arc(a.x, a.y, a.r, 0, 6.283); x.fill();
      }
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }
})();

// Kopieren-Buttons auf Unterseiten (auf der Startseite übernimmt app.js)
document.addEventListener("click", async (e) => {
  const t = e.target.closest("button.copy[data-copy]");
  if (!t || document.getElementById("cfg")) return;
  const label = t.textContent, src = document.querySelector(t.dataset.copy);
  try { await navigator.clipboard.writeText(src.textContent); t.textContent = "Kopiert"; } catch { t.textContent = "Bitte manuell kopieren"; }
  setTimeout(() => (t.textContent = label), 2000);
});
