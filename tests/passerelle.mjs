/* Petit remplaçant de l'API Supabase, branché sur la base locale (même SQL et mêmes droits « anon » qu'en production) */
import pg from "pg";
export const PG = { host: process.env.PGHOST || "/home/claude/outils/pg", port: +(process.env.PGPORT || 55432), user: "postgres", database: "postgres" };
export const pool = new pg.Pool({ ...PG, max: 4 });
export const sql = (t, v) => pool.query(t, v);
const ARGS = { recrut_check: ["p_pin"], recrut_list: ["p_pin"], recrut_patch: ["p_pin", "p_id", "p_patch"], recrut_delete: ["p_pin", "p_id"], recrut_set_pin: ["p_pin", "p_new"], recrut_doc_add: ["p_pin", "p_cand", "p_label", "p_name", "p_ct", "p_data"], recrut_doc_get: ["p_pin", "p_id"], recrut_doc_del: ["p_pin", "p_id"] };
const rep = (status, o) => ({ status, body: o === undefined ? "" : JSON.stringify(o) });
export async function traite(chemin, tetes, corps) {
  if (!tetes.apikey || !tetes.authorization) return rep(401, { message: "No API key found in request" });
  const c = await pool.connect();
  try {
    await c.query("begin"); await c.query("set local role anon"); const j = JSON.parse(corps || "{}"); let r;
    const f = /\/rest\/v1\/rpc\/(\w+)$/.exec(chemin);
    if (f) { const a = ARGS[f[1]]; if (!a || Object.keys(j).sort().join() !== [...a].sort().join()) { await c.query("rollback"); return rep(404, { code: "PGRST202", message: "Could not find the function" }); } r = rep(200, (await c.query(`select public.${f[1]}(${a.map((x, i) => `${x} => $${i + 1}`).join(", ")}) as r`, a.map(x => (x === "p_patch" ? JSON.stringify(j[x]) : j[x])))).rows[0].r); }
    else if (/\/rest\/v1\/recrut_candidats$/.test(chemin)) { await c.query("insert into public.recrut_candidats(id,doc) values ($1,$2)", [j.id, JSON.stringify(j.doc)]); r = rep(201); }
    else { await c.query("rollback"); return rep(404, { message: "not found" }); }
    await c.query("commit"); return r;
  } catch (e) { await c.query("rollback").catch(() => { }); return rep(e.code === "23505" ? 409 : e.code === "42501" ? 401 : 400, { code: e.code, message: e.message }); }
  finally { c.release(); }
}
