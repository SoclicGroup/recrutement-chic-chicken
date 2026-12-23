/* Échanges avec la base (Supabase). Tout passe par des fonctions qui vérifient le code côté serveur ;
   sans code, la seule chose permise est de déposer un nouveau dossier. */
const BASE = "https://oqchxcofsfqbnvafwgpr.supabase.co/rest/v1/";
const KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9xY2h4Y29mc2ZxYm52YWZ3Z3ByIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMyMDUxNDIsImV4cCI6MjEwODc4MTE0Mn0.uURgaBfxnbHzCf71WB6o5Ikzer0sJGE9bDTNWcc-6nI"; // clé publique, prévue pour être dans la page
let pin = null;

async function call(path, body, { prefer, timeout = 15000 } = {}) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), timeout);
  try {
    const r = await fetch(BASE + path, {
      method: "POST", body: JSON.stringify(body), signal: ctl.signal, cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer",
      headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json", ...(prefer ? { Prefer: prefer } : {}) }
    });
    const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) { }
    if (r.ok) return { status: r.status, j };
    /* 5xx, 429, 408 ou page d'un wifi public : à réessayer plus tard */
    throw { code: r.status >= 500 || r.status === 429 || r.status === 408 || !j ? "net" : "refus", status: r.status, db: j && j.code, message: j && j.message };
  } catch (e) { if (e && e.code && typeof e.code === "string") throw e; throw { code: "net", message: String((e && e.message) || e) }; }
  finally { clearTimeout(t); }
}
async function rpc(fn, args, opt) {
  const { j } = await call("rpc/" + fn, args, opt);
  if (!j || typeof j !== "object" || !("ok" in j)) throw { code: "net", message: "réponse illisible" };
  return j;
}
async function secure(fn, args, opt, cle = pin) {
  if (!cle) throw { code: "auth", error: "bad_pin" };
  const r = await rpc(fn, { p_pin: cle, ...args }, opt);
  if (!r.ok) throw { code: r.error === "bad_pin" || r.error === "locked" ? "auth" : "refus", error: r.error };
  return r;
}
export const api = {
  get open() { return !!pin; },
  get cle() { return pin; },
  forget() { pin = null; },
  /* Vérifie un code. keep = le garder en mémoire pour l'espace RH. */
  async check(code, keep) {
    try { const r = await rpc("recrut_check", { p_pin: code }, { timeout: 12000 }); if (r.ok && keep) pin = code; return r.ok ? { ok: true } : { ok: false, error: r.error }; }
    catch (e) { return { ok: false, error: "net" }; }
  },
  async list() { const r = await secure("recrut_list", {}, { timeout: 30000 }); return Array.isArray(r.rows) ? r.rows : []; },
  patch: (id, p, cle) => secure("recrut_patch", { p_id: id, p_patch: p }, undefined, cle),
  remove: id => secure("recrut_delete", { p_id: id }),
  async setPin(n) { const r = await secure("recrut_set_pin", { p_new: n }); pin = n; return r; },
  docAdd: (cand, label, name, ct, data) => secure("recrut_doc_add", { p_cand: cand, p_label: label, p_name: name, p_ct: ct, p_data: data }, { timeout: 90000 }),
  docGet: id => secure("recrut_doc_get", { p_id: id }, { timeout: 60000 }),
  docDel: id => secure("recrut_doc_del", { p_id: id }),
  /* Dépôt d'un dossier. Succès seulement si la base répond « créé » (201) ou « déjà là » (renvoi du même dossier). */
  async deposer(id, doc) {
    try { const r = await call("recrut_candidats", { id, doc }, { prefer: "return=minimal", timeout: 25000 }); if (r.status !== 201) throw { code: "net", message: "réponse inattendue " + r.status }; }
    catch (e) { if (e.status === 409 && e.db === "23505") return; throw e; }
  }
};
