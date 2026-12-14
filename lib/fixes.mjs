// Code-Schnipsel zum Beheben. Werden im Ergebnis und auf den SEO-Seiten genutzt.
// Jede Funktion liefert eine Liste von Varianten: { label, code }

const gateByCmp = (src, service) => {
  const name = service?.name || "Dienst";
  const v = [];
  v.push({ label: "Cookiebot", code: `<script type="text/plain" data-cookieconsent="statistics" src="${src}"></script>\n<!-- Kategorie anpassen: preferences, statistics oder marketing -->` });
  v.push({ label: "Usercentrics", code: `<script type="text/plain" data-usercentrics="${name}" src="${src}"></script>\n<!-- Name muss exakt dem Dienst in Usercentrics entsprechen -->` });
  v.push({ label: "OneTrust", code: `<script type="text/plain" class="optanon-category-C0002" src="${src}"></script>\n<!-- C0002 = Leistung/Statistik, C0004 = Marketing (je nach Konfiguration) -->` });
  v.push({ label: "Klaro", code: `<script type="text/plain" data-type="application/javascript" data-name="${service?.id || "dienst"}" data-src="${src}"></script>` });
  v.push({ label: "consentmanager", code: `<script type="text/plain" class="cmplazyload" data-cmp-vendor="VENDOR_ID" data-cmp-src="${src}"></script>` });
  v.push({ label: "Ohne Consent-Tool (Prinzip)", code: `<script>\n// Erst nach Zustimmung nachladen – Beispiel mit eigenem Event "consent:statistik"\nwindow.addEventListener("consent:statistik", () => {\n  const s = document.createElement("script");\n  s.src = "${src}"; s.async = true;\n  document.head.append(s);\n}, { once: true });\n</script>` });
  return v;
};

export const SNIPPETS = {
  "google-fonts": () => [
    { label: "CSS", code: `/* 1. Schriftdateien (woff2) herunterladen, z. B. mit google-webfonts-helper\n   2. In /fonts/ ablegen  3. <link href="https://fonts.googleapis.com/..."> entfernen */\n@font-face {\n  font-family: "Roboto";\n  src: url("/fonts/roboto-v30-latin-regular.woff2") format("woff2");\n  font-weight: 400;\n  font-style: normal;\n  font-display: swap;\n}` },
    { label: "WordPress", code: `// functions.php: Google Fonts aus Theme und Plugins entfernen (danach lokal einbinden)\nadd_action('wp_enqueue_scripts', function () {\n  global $wp_styles;\n  foreach ($wp_styles->registered as $handle => $style) {\n    if (is_string($style->src) && str_contains($style->src, 'fonts.googleapis.com')) wp_dequeue_style($handle);\n  }\n}, 100);` },
  ],
  youtube: () => [
    { label: "HTML + JS", code: `<button class="yt" data-id="VIDEO_ID">▶ Video laden – dabei werden Daten an YouTube (Google) übertragen</button>\n<script>\ndocument.querySelectorAll(".yt").forEach(b => b.addEventListener("click", () => {\n  const f = document.createElement("iframe");\n  f.src = "https://www.youtube-nocookie.com/embed/" + b.dataset.id + "?autoplay=1";\n  f.width = 560; f.height = 315; f.allow = "autoplay; encrypted-media"; f.allowFullscreen = true;\n  f.title = "YouTube-Video";\n  b.replaceWith(f);\n}));\n</script>` },
  ],
  "two-click": () => [
    { label: "HTML + JS", code: `<div class="embed" data-src="https://EINBETTUNGS-URL">\n  <p>Dieser Inhalt wird von einem Drittanbieter geladen. Dabei wird deine IP-Adresse übertragen.</p>\n  <button type="button">Inhalt laden</button>\n</div>\n<script>\ndocument.querySelectorAll(".embed").forEach(box => box.querySelector("button").addEventListener("click", () => {\n  const f = document.createElement("iframe");\n  f.src = box.dataset.src; f.loading = "lazy"; f.width = "100%"; f.height = 400; f.title = "Eingebetteter Inhalt";\n  box.replaceWith(f);\n}));\n</script>` },
  ],
  maps: () => [
    { label: "Statisch + Klick", code: `<a class="map" href="https://www.openstreetmap.org/?mlat=53.596&mlon=7.207#map=16/53.596/7.207" target="_blank" rel="noopener">\n  <img src="/img/karte.webp" alt="Karte: So findest du uns" width="600" height="300">\n</a>\n<button type="button" id="mapload">Interaktive Karte laden (Daten gehen an den Kartenanbieter)</button>\n<script>\ndocument.getElementById("mapload").addEventListener("click", e => {\n  const f = document.createElement("iframe");\n  f.src = "https://www.google.com/maps/embed?pb=DEIN_EMBED_CODE"; f.width = 600; f.height = 300; f.title = "Karte";\n  e.target.replaceWith(f);\n});\n</script>` },
  ],
  "self-host": () => [
    { label: "Vorher / Nachher", code: `<!-- vorher -->\n<script src="https://cdn.jsdelivr.net/npm/paket@1.2.3/dist/paket.min.js"></script>\n<!-- nachher: Datei herunterladen, unter /vendor/ ablegen -->\n<script src="/vendor/paket.min.js" defer></script>` },
  ],
  "wp-emoji": () => [
    { label: "functions.php", code: `remove_action('wp_head', 'print_emoji_detection_script', 7);\nremove_action('admin_print_scripts', 'print_emoji_detection_script');\nremove_action('wp_print_styles', 'print_emoji_styles');\nremove_action('admin_print_styles', 'print_emoji_styles');\nadd_filter('emoji_svg_url', '__return_false');` },
  ],
  "ga-basic": () => [
    { label: "Consent Mode Basic", code: `<script>\n// 1. Standard: alles abgelehnt – noch KEIN Google-Skript laden\nwindow.dataLayer = window.dataLayer || [];\nfunction gtag(){ dataLayer.push(arguments); }\ngtag("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" });\n\n// 2. Erst nach Zustimmung im Consent-Tool:\nfunction onConsentStatistik() {\n  gtag("consent", "update", { analytics_storage: "granted" });\n  const s = document.createElement("script");\n  s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=G-XXXXXXX";\n  document.head.append(s);\n  gtag("js", new Date()); gtag("config", "G-XXXXXXX");\n}\n</script>` },
  ],
  "chat-gate": () => [
    { label: "Chat erst nach Klick", code: `<button type="button" id="chat-start" aria-label="Chat starten">💬 Chat starten</button>\n<p class="hinweis">Der Chat wird von einem externen Anbieter geladen. Antworten können von einer KI erzeugt werden.</p>\n<script>\ndocument.getElementById("chat-start").addEventListener("click", () => {\n  const s = document.createElement("script");\n  s.src = "https://ANBIETER/widget.js"; s.async = true;\n  document.body.append(s);\n}, { once: true });\n</script>` },
  ],
  "security-headers": () => [
    { label: "Apache (.htaccess)", code: `<IfModule mod_headers.c>\n  Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains"\n  Header always set Referrer-Policy "strict-origin-when-cross-origin"\n  Header always set X-Content-Type-Options "nosniff"\n  Header always set Permissions-Policy "camera=(), microphone=(), geolocation=()"\n  Header always set Content-Security-Policy-Report-Only "default-src 'self'"\n</IfModule>` },
    { label: "nginx", code: `add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;\nadd_header Referrer-Policy "strict-origin-when-cross-origin" always;\nadd_header X-Content-Type-Options "nosniff" always;\nadd_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;\nadd_header Content-Security-Policy-Report-Only "default-src 'self'" always;` },
    { label: "Netlify (netlify.toml)", code: `[[headers]]\n  for = "/*"\n  [headers.values]\n    Strict-Transport-Security = "max-age=31536000; includeSubDomains"\n    Referrer-Policy = "strict-origin-when-cross-origin"\n    X-Content-Type-Options = "nosniff"\n    Permissions-Policy = "camera=(), microphone=(), geolocation=()"` },
  ],
  "https-redirect": () => [
    { label: "Apache (.htaccess)", code: `RewriteEngine On\nRewriteCond %{HTTPS} off\nRewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]` },
    { label: "nginx", code: `server {\n  listen 80;\n  server_name beispiel.de www.beispiel.de;\n  return 301 https://$host$request_uri;\n}` },
  ],
  "form-privacy": () => [
    { label: "HTML", code: `<p class="form-hinweis">\n  Mit dem Absenden verarbeiten wir deine Angaben, um deine Anfrage zu beantworten.\n  Mehr dazu in der <a href="/datenschutz">Datenschutzerklärung</a>.\n</p>` },
  ],
  "consent-banner": () => [
    { label: "Prinzip", code: `<!-- Erste Ebene: gleichwertige Buttons, gleiche Größe, Farbe und Position -->\n<div role="dialog" aria-labelledby="cb-titel" class="cookie-banner">\n  <h2 id="cb-titel">Datenschutz-Einstellungen</h2>\n  <p>Wir nutzen Dienste für Statistik und Marketing nur mit deiner Einwilligung. <a href="/datenschutz">Details</a></p>\n  <button type="button" data-consent="none">Alle ablehnen</button>\n  <button type="button" data-consent="all">Alle akzeptieren</button>\n  <button type="button" data-consent="settings">Einstellungen</button>\n</div>` },
  ],
};

export function snippetsFor(key, { service, src } = {}) {
  if (key === "gate") return gateByCmp(src || "https://DIENST/script.js", service);
  const f = SNIPPETS[key];
  return f ? f({ service }) : null;
}

// Für Tracker passend zum erkannten Consent-Tool den richtigen Schnipsel zuerst zeigen
export function gateSnippets(service, src, cmp) {
  const all = gateByCmp(src, service);
  if (!cmp) return all;
  const i = all.findIndex((x) => cmp.toLowerCase().includes(x.label.toLowerCase()));
  return i > 0 ? [all[i], ...all.slice(0, i), ...all.slice(i + 1)] : all;
}
