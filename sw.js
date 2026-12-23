/* Fonctionnement hors connexion : la page vient du réseau si possible (4 s), sinon de la copie gardée ; le reste est fixe. */
const V = "2.0-c81604", C = "recrutement-" + V, FIXES = ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable-512.png","apple-touch-icon.png","assets/archivo-latin-ext.woff2","assets/archivo-latin.woff2","assets/bagel-latin-ext.woff2","assets/bagel-latin.woff2","assets/pdf-lib-1.17.1.min.js"];
const menage = async () => { for (const k of await caches.keys()) if (k !== C && k.startsWith("recrutement-")) await caches.delete(k); };
const garde = async (cle, r) => { try { await (await caches.open(C)).put(cle, r); } catch (e) { } };
const copie = async r => (await caches.open(C)).match(r, { ignoreSearch: true });
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(["./", ...FIXES].map(u => new Request(u, { cache: "reload" }))))); });
self.addEventListener("activate", e => e.waitUntil(menage().then(() => self.clients.claim())));
async function page(e) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 4000);
  try {
    const r = await fetch(e.request.url, { cache: "no-cache", redirect: "manual", signal: stop.signal });
    if (!r.ok || !/html/.test(r.headers.get("content-type") || "")) throw 0;
    e.waitUntil(garde("./", r.clone()).then(menage)); return r;
  } catch (x) { return (await copie("./")) || Response.error(); } finally { clearTimeout(t); }
}
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.endsWith("version.json")) return;
  if (e.request.mode === "navigate") { if (/^(index\.html)?$/.test(u.pathname.slice(new URL(self.registration.scope).pathname.length))) e.respondWith(page(e)); return; }
  e.respondWith(copie(e.request).then(m => m || fetch(e.request).then(r => { if (r.ok) e.waitUntil(garde(e.request, r.clone())); return r; })));
});
