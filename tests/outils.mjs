/* Navigateur de test : sert le dossier publié tel quel et détourne les appels à la base vers la passerelle locale */
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url"; import { chromium } from "playwright-core"; import { traite, sql } from "./passerelle.mjs";
export const RACINE = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), CODE = "4826", CAPT = path.join(RACINE, "tests/captures"); fs.mkdirSync(CAPT, { recursive: true });
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".woff2": "font/woff2" };
export function serveur(port = 0, racine = RACINE) {
  const s = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html"; const f = path.join(racine, p); if (!f.startsWith(racine) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404).end(); return; } r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream", "cache-control": "no-cache" }); fs.createReadStream(f).pipe(r); });
  return new Promise(ok => s.listen(port, "127.0.0.1", () => ok({ url: `http://localhost:${s.address().port}/`, ferme: () => s.close(), s })));
}
export const navigateur = () => chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox", "--disable-dev-shm-usage"] });
/* reseau : { ok:true } ; mettre ok=false pour couper, ou html=true pour simuler la page d'un wifi public */
export async function contexte(nav, { w = 1180, h = 820, sombre = false, tactile = true, dpr = 1, sw = false, mobile = false, ...o } = {}) {
  const reseau = { ok: true, html: false, lent: 0, appels: [] }, ctx = await nav.newContext({ viewport: { width: w, height: h }, colorScheme: sombre ? "dark" : "light", hasTouch: tactile, isMobile: mobile, deviceScaleFactor: dpr, locale: "fr-CH", timezoneId: "Europe/Zurich", serviceWorkers: sw ? "allow" : "block", acceptDownloads: true, ...o });
  await ctx.route("https://oqchxcofsfqbnvafwgpr.supabase.co/**", async route => {
    const q = route.request(), u = new URL(q.url()); reseau.appels.push(u.pathname.split("/").pop()); const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
    if (reseau.lent) await new Promise(r => setTimeout(r, reseau.lent)); if (!reseau.ok) return route.abort("internetdisconnected"); if (reseau.html) return route.fulfill({ status: 200, contentType: "text/html", headers: cors, body: "<html>Bienvenue sur le wifi</html>" }); if (q.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const r = await traite(u.pathname, q.headers(), q.postData()); await route.fulfill({ status: r.status, contentType: "application/json", headers: cors, body: r.body });
  });
  return { ctx, reseau };
}
export async function page(ctx, url) { const p = await ctx.newPage(), erreurs = []; p.on("pageerror", e => erreurs.push("pageerror " + e.message)); p.on("console", m => { if (m.type() === "error" && !/net::ERR|Failed to load resource/.test(m.text())) erreurs.push("console " + m.text()); }); await p.goto(url); await p.waitForSelector("#app .vue"); await p.evaluate(() => document.fonts.ready); return { p, erreurs }; }
export const vide = () => sql("truncate public.recrut_candidats, public.recrut_docs"); export { sql };
export const zero = async () => { await vide(); await sql("update public.recrut_private set pin_hash=extensions.crypt($1, extensions.gen_salt('bf',4)), fails=0, locked_until=null", [CODE]); };
export const code = async (p, c = CODE) => { for (const n of c) await p.click(`.clav [data-pin="${n}"]`); };
export const a = (p, n, x = "") => p.click(`[data-a="${n}"]${x}`);
export const voit = (p, t, o = {}) => p.getByText(t, o).first().waitFor({ timeout: 5000 });
