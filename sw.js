/* Fonctionnement hors connexion : la page vient du réseau si possible (4 s), sinon de la copie gardée ; le reste est fixe. */
const V = "2.0-1dfb3b", C = "recrutement-" + V, FIXES = ["manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable-512.png","apple-touch-icon.png","assets/archivo-latin-ext.woff2","assets/archivo-latin.woff2","assets/bagel-latin-ext.woff2","assets/bagel-latin.woff2","assets/pdf-lib-1.17.1.min.js"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(["./", ...FIXES].map(u => new Request(u, { cache: "reload" }))))); });
self.addEventListener("activate", e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== C && k.startsWith("recrutement-")) await caches.delete(k); await self.clients.claim(); })()));
const copie = async r => (await caches.match(r, { ignoreSearch: true })) || Response.error();
async function page(req) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 4000);
  try { const r = await fetch(req.url, { cache: "no-cache", redirect: "manual", signal: stop.signal }); if (!r.ok || !/html/.test(r.headers.get("content-type") || "")) throw 0; const cp = r.clone(); caches.open(C).then(c => c.put("./", cp)).catch(() => {}); return r; }
  catch (e) { return copie("./"); } finally { clearTimeout(t); }
}
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.endsWith("version.json")) return;
  if (e.request.mode === "navigate") { e.respondWith(page(e.request)); return; }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(m => m || fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)).catch(() => {}); } return r; })));
});
