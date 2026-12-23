/* Dossiers : lecture, enregistrement, documents, file d'envoi et brouillons gardés sur la tablette */
import { isObj, clone, merge, uuid, mem, DAY, isIso } from "./util.js";
import { STATUTS, KEEP_DAYS } from "./data.js";
import { S, render, toast } from "./state.js";
import { api } from "./api.js";

/* ---------- Mise au propre d'un dossier lu dans la base ----------
   N'importe qui peut déposer un dossier : rien n'est supposé bien formé. */
function clean(v, d = 0) {
  if (v == null || typeof v === "boolean") return v ?? null;
  if (typeof v === "number") return isFinite(v) ? v : null;
  if (typeof v === "string") return v.length > 90000 ? v.slice(0, 90000) : v;
  if (d > 7) return null;
  if (Array.isArray(v)) return v.slice(0, 300).map(x => clean(x, d + 1));
  if (typeof v === "object") { const o = {}; for (const [k, x] of Object.entries(v).slice(0, 300)) if (k !== "__proto__" && k !== "constructor") o[k] = clean(x, d + 1); return o; }
  return null;
}
const O = v => (isObj(v) ? v : {});
const flat = v => (Array.isArray(v) ? v.filter(x => typeof x !== "object").join(", ") : isObj(v) ? "" : v);
const plats = o => { for (const k of Object.keys(o)) if (typeof o[k] === "object" && o[k] !== null) o[k] = flat(o[k]); return o; };
const nombre = v => (typeof v === "number" && v > 0 && v < 4e12 ? v : 0);
export function norm(id, doc) {
  const c = clean(isObj(doc) ? doc : {}), a = (c.answers = O(c.answers));
  c.id = String(id);
  for (const k of ["resto", "poste", "responsable", "motifRefus", "arrivee"]) if (c[k] != null) c[k] = String(flat(c[k])).slice(0, 200);
  if (!STATUTS.some(s => s[0] === c.statut)) c.statut = "nouveau";
  c.createdAt = nombre(c.createdAt); c.keepFrom = nombre(c.keepFrom);
  const nest = ["dispo", "exp", "langues", "fr", "en", "autres", "autresNon", "calc", "ktest", "situ", "regles", "motiv", "temps", "serie", "dictee"];
  for (const k of nest) a[k] = O(a[k]);
  const jours = Array.isArray(a.dispo.jours) ? a.dispo.jours.filter(x => typeof x === "string").slice(0, 7) : [];
  const listes = {}; for (const k of ["sorties", "reprises"]) listes[k] = Array.isArray(a[k]) ? a[k].filter(isObj).slice(0, 100).map(x => ({ t: nombre(x.t), s: Math.max(0, +x.s || 0), sansCode: !!x.sansCode })) : [];
  a.fr.q = plats(O(a.fr.q)); a.en.q = plats(O(a.en.q)); a.calc.a = plats(O(a.calc.a));
  for (const k of ["dispo", "exp", "langues", "autres", "autresNon", "ktest", "situ", "regles", "motiv", "temps", "serie", "dictee"]) plats(a[k]);
  for (const [o, sauf] of [[a.fr, ["q"]], [a.en, ["q"]], [a.calc, ["a"]], [a, [...nest, "sorties", "reprises"]]]) for (const k of Object.keys(o)) if (!sauf.includes(k) && typeof o[k] === "object" && o[k] !== null) o[k] = flat(o[k]);
  a.dispo.jours = jours; Object.assign(a, listes);
  for (const k of ["manual", "oral", "essai", "embauche", "ref", "notes", "msg", "hist", "suivi"]) c[k] = isObj(c[k]) ? c[k] : null;
  if (c.oral) { c.oral.caractere = Array.isArray(c.oral.caractere) ? c.oral.caractere.filter(x => typeof x === "string") : []; c.oral.langues = O(c.oral.langues); }
  if (c.essai) { if (!isIso(c.essai.date)) c.essai = null; else c.essai.bilan = isObj(c.essai.bilan) ? c.essai.bilan : null; }
  if (c.embauche) { c.embauche.items = O(c.embauche.items); for (const k of ["debut", "finEssai", "permisFin"]) if (c.embauche[k] && !isIso(c.embauche[k])) c.embauche[k] = ""; }
  c.docs = Array.isArray(c.docs) ? c.docs.filter(x => isObj(x) && typeof x.id === "string").map(x => ({ ...x, label: String(flat(x.label) || "Document"), ct: String(flat(x.ct) || "") })) : [];
  return c;
}

/* ---------- Liste ---------- */
export const byId = id => S.rh.list.find(c => c.id === id);
export const cur = () => byId(S.rh.id);
let loading = null;
export function load({ quiet = false } = {}) {
  if (S.rh.demo) return Promise.resolve();
  if (loading) return loading;
  if (!quiet || S.rh.status !== "ready") { S.rh.status = "loading"; render(); }
  loading = (async () => {
    try {
      await flush();
      await Promise.allSettled(Object.values(chain));
      let rows, m; do { m = mut; rows = await api.list(); await Promise.allSettled(Object.values(chain)); } while (m !== mut); // une modification pendant la lecture : on relit
      if (S.rh.demo || !S.rh.on) return;
      const next = []; for (const r of rows) { try { next.push(norm(r.id, r.doc)); } catch (e) { } }
      /* on garde l'objet existant si rien n'a changé : pas de clignotement, scores déjà calculés */
      const old = new Map(S.rh.list.map(c => [c.id, [c, JSON.stringify(c)]])); let same = old.size === next.length;
      S.rh.list = next.map(c => { const o = old.get(c.id); if (o && o[1] === JSON.stringify(c)) return o[0]; same = false; return c; });
      const change = !same || S.rh.status !== "ready"; S.rh.status = "ready"; S.rh.at = Date.now(); S.net = true;
      if (change) render();
    } catch (e) {
      if (e.code === "auth") { relock(e.error); return; }
      if (e.code === "net") S.net = false;
      if (S.rh.status !== "ready" || !S.rh.at) S.rh.status = "error"; render();
    }
  })().finally(() => { loading = null; });
  return loading;
}
let relock = () => { }; export const onRelock = f => { relock = f; };

/* ---------- Modifications ----------
   Affichées tout de suite, envoyées dans l'ordre, annulées à l'écran si la base refuse. */
const chain = {}, enRoute = {}; let mut = 0;
const swap = (id, c) => { S.rh.list = S.rh.list.map(x => (x.id === id ? c : x)); };
const nu = ({ id, ...doc }) => doc;
/* Ce que l'écran montre : le dossier confirmé par la base, plus les modifications encore en route */
const montre = (id, f) => { if (byId(id)) swap(id, norm(id, f.L.reduce(merge, f.base))); };
export async function patch(id, p, { hist = "", ok = "" } = {}) {
  const avant = byId(id); if (!avant) return false;
  if (hist) p = { ...p, hist: { [Date.now()]: hist } };
  if (S.rh.demo) { swap(id, norm(id, merge(nu(avant), p))); render(); if (ok) toast(ok); return true; }
  const f = (enRoute[id] = enRoute[id] || { base: nu(avant), L: [] }); f.L.push(p); montre(id, f); render();
  mut++; const cle = api.cle; // retenu maintenant : l'espace RH peut se verrouiller pendant l'envoi
  const run = (chain[id] || Promise.resolve()).catch(() => { }).then(() => api.patch(id, p, cle)); chain[id] = run;
  const fini = bon => { f.L.splice(f.L.indexOf(p), 1); if (bon) f.base = merge(f.base, p); else montre(id, f); if (!f.L.length) delete enRoute[id]; };
  try { await run; fini(true); S.net = true; if (ok) toast(ok); return true; }
  catch (e) {
    fini(false);
    if (e.code === "auth") { relock(e.error); return false; }
    if (e.code === "net") S.net = false;
    render();
    toast(e.error === "not_found" ? "Ce dossier n'existe plus." : e.code === "net" ? "Pas de connexion : la modification n'est pas enregistrée." : "La modification n'est pas enregistrée. Réessayez.", "bad");
    if (e.code !== "net") load({ quiet: true });
    return false;
  } finally { if (chain[id] === run) delete chain[id]; }
}
export async function remove(id) {
  if (!S.rh.demo) {
    try { mut++; await Promise.allSettled([chain[id]]); await api.remove(id); }
    catch (e) { if (e.code === "auth") relock(e.error); toast(e.code === "net" ? "Pas de connexion : le dossier n'est pas supprimé." : "Le dossier n'est pas supprimé. Réessayez.", "bad"); return false; }
  }
  S.rh.list = S.rh.list.filter(c => c.id !== id); S.rh.sel = S.rh.sel.filter(x => x !== id); mem.del("oral." + id); return true;
}
export const expireAt = c => (c.statut === "retenu" ? null : (c.keepFrom || c.createdAt || Date.now()) + KEEP_DAYS * DAY);

/* ---------- Documents ---------- */
const blobs = new Map(), urls = new Map(), enCours = new Set(), rates = new Set();
export function forgetDocs() { blobs.clear(); urls.forEach(u => URL.revokeObjectURL(u)); urls.clear(); rates.clear(); }
export async function docBlob(id) {
  if (blobs.has(id)) return blobs.get(id);
  const r = await api.docGet(id), bin = atob(r.data), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  const b = new Blob([u], { type: r.ct }); blobs.set(id, b); return b;
}
export const docFailed = id => rates.has(id);
export function docRetry(id) { rates.delete(id); render(); }
/* Adresse locale d'une image ; "" tant qu'elle n'est pas arrivée */
export function docUrl(id) {
  if (urls.has(id)) return urls.get(id);
  if (!enCours.has(id) && !rates.has(id) && (api.open || blobs.has(id))) {
    enCours.add(id);
    docBlob(id).then(b => { urls.set(id, URL.createObjectURL(b)); }).catch(() => rates.add(id)).finally(() => { enCours.delete(id); render(); });
  }
  return "";
}
const MAX = 1600;
async function reduire(file) {
  const u = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko({ code: "format" }); i.src = u; });
    const k = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight)), cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.round(img.naturalWidth * k)); cv.height = Math.max(1, Math.round(img.naturalHeight * k));
    const x = cv.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(img, 0, 0, cv.width, cv.height);
    const out = (t, q) => new Promise(r => cv.toBlob(r, t, q));
    let b = await out("image/webp", 0.74); if (!b || b.type !== "image/webp") b = await out("image/jpeg", 0.74);
    if (!b) throw { code: "format" }; return b;
  } finally { URL.revokeObjectURL(u); }
}
const b64 = blob => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = () => ko({ code: "format" }); r.readAsDataURL(blob); });
export async function addDocs(c, files, label) {
  const added = []; let err = "";
  for (const f of files) {
    try {
      let blob = f, ct = f.type || "";
      if (/^image\//.test(ct) || /\.(heic|heif|jpe?g|png|webp)$/i.test(f.name || "")) { blob = await reduire(f); ct = blob.type; }
      else if (ct !== "application/pdf") throw { code: "format" };
      else if (blob.size > 5 * 1048576) throw { code: "lourd" };
      let id = "demo-" + uuid();
      if (!S.rh.demo) id = (await api.docAdd(c.id, label, String(f.name || "").slice(0, 120), ct, await b64(blob))).id;
      blobs.set(id, new Blob([blob], { type: ct })); added.push({ id, label, name: String(f.name || "").slice(0, 120), ct, date: Date.now() });
    } catch (e) {
      if (e.code === "auth") { relock(e.error); break; }
      err = { format: "Format non accepté : prenez une photo ou choisissez un PDF.", lourd: "PDF trop lourd (5 Mo au maximum).", net: "Pas de connexion : le document n'est pas envoyé." }[e.code] || (e.error === "too_large" ? "PDF trop lourd (5 Mo au maximum)." : "Le document n'est pas envoyé. Réessayez.");
    }
  }
  if (added.length) {
    const now = byId(c.id), ok = await patch(c.id, { docs: [...((now && now.docs) || []), ...added] }, { hist: "Document ajouté : " + label });
    if (!ok) { err = err || "Le document n'est pas rattaché au dossier. Réessayez."; if (!S.rh.demo) for (const d of added) api.docDel(d.id).catch(() => { }); }
  }
  return err;
}
export async function delDocs(c, ids) {
  if (!(await patch(c.id, { docs: c.docs.filter(d => !ids.includes(d.id)) }, { hist: ids.length > 1 ? "Documents effacés" : "Document effacé" }))) return false;
  for (const id of ids) { if (!S.rh.demo) try { await api.docDel(id); } catch (e) { } blobs.delete(id); if (urls.has(id)) { URL.revokeObjectURL(urls.get(id)); urls.delete(id); } }
  return true;
}

/* ---------- File d'envoi (test terminé, réseau absent ou lent) ---------- */
export const file = () => { const f = mem.get("file", []); return Array.isArray(f) ? f.filter(x => x && x.id && x.doc) : []; };
let mFile = null; // secours si la mémoire de l'appareil est refusée ou pleine
export function enqueue(id, doc) { const f = file().filter(x => x.id !== id); f.push({ id, doc, at: Date.now() }); if (!mem.set("file", f)) mFile = [...(mFile || []).filter(x => x.id !== id), { id, doc, at: Date.now() }]; }
export const enAttente = () => [...file(), ...(mFile || [])];
let flushing = null, essais = 0, prochain = 0;
export function flush(force = false) {
  if (flushing) return flushing; if (!enAttente().length) return Promise.resolve(true);
  if (!force && Date.now() < prochain) return Promise.resolve(false);
  flushing = (async () => {
    let ok = true;
    for (const x of enAttente()) {
      try { await api.deposer(x.id, x.doc); S.net = true; mem.set("file", file().filter(y => y.id !== x.id)); if (mFile) mFile = mFile.filter(y => y.id !== x.id); essais = 0; prochain = 0; }
      catch (e) {
        ok = false;
        if (e.code === "net") { S.net = false; essais++; prochain = Date.now() + Math.min(5 * 60e3, 10e3 * 2 ** Math.min(essais, 5)); break; }
        /* refus définitif : on garde le dossier et on le signale à la RH */
        mem.set("file", file().map(y => (y.id === x.id ? { ...y, refus: String(e.message || e.status || "refusé").slice(0, 200) } : y)));
        essais++; prochain = Date.now() + 5 * 60e3;
      }
    }
    return ok;
  })().finally(() => { flushing = null; render(); });
  return flushing;
}
export const flushBusy = () => !!flushing;
export function retire(id) { mem.set("file", file().filter(x => x.id !== id)); if (mFile) mFile = mFile.filter(x => x.id !== id); render(); }

/* ---------- Test en cours, gardé sur la tablette pendant 24 h au maximum ---------- */
let tSave = 0;
export function saveDraft(now = false) {
  clearTimeout(tSave);
  const go = () => { if (S.draft && (S.view === "cand" || S.view === "intro")) mem.set("test", { v: 2, at: Date.now(), view: S.view, step: S.step, draft: S.draft }); };
  now ? go() : (tSave = setTimeout(go, 250));
}
export function dropDraft() { clearTimeout(tSave); mem.del("test"); }
export function findDraft() { const t = mem.get("test"); if (!t || t.v !== 2 || !t.draft || !isObj(t.draft.answers) || !(Date.now() - t.at < DAY)) { mem.del("test"); return null; } return t; }
/* Évaluations orales commencées mais pas enregistrées */
export const saveOralDraft = () => { if (S.oral && S.oralId) mem.set("oral." + S.oralId, { at: Date.now(), oral: S.oral }); };
export const oralDraft = id => { const o = mem.get("oral." + id); return o && isObj(o.oral) ? clone(o.oral) : null; };
export function menage() { for (const k of mem.keys()) if (k.startsWith("oral.")) { const o = mem.get(k); if (!o || !(Date.now() - o.at < 7 * DAY)) mem.del(k); } }
