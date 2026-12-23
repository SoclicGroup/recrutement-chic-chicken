/* Joue le candidat de l'accueil préparé jusqu'à « Merci » */
import { a } from "./outils.mjs";
export const R = "draft.answers.";
export const coche = (p, m, v) => p.click(`label:has(> input[name="${m}"][value="${v}"])`);
export const ecrit = (p, m, v) => p.fill(`[data-m="${m}"]`, v);
export async function signe(p) { await p.$eval("#sig", e => e.scrollIntoView({ block: "center", behavior: "instant" })); const b = await (await p.$("#sig")).boundingBox(); await p.mouse.move(b.x + 40, b.y + b.height / 2); await p.mouse.down(); for (let i = 1; i < 30; i++) await p.mouse.move(b.x + 40 + i * 7, b.y + b.height / 2 + Math.sin(i / 2) * 26); await p.mouse.up(); }
export async function tape(p, v) { for (const c of String(v)) await p.click(`.touches [data-n="${c}"]`); await a(p, "calcOk"); }
const suite = p => a(p, "suivant");
export async function prepare(p, { resto = "Cornavin", poste = "Équipier polyvalent", resp = "Sarah" } = {}) { await coche(p, "draft.resto", resto); await coche(p, "draft.poste", poste); await p.fill('input.t[data-m="draft.responsable"]', resp); await a(p, "donner"); await p.waitForSelector("#intro"); }
export async function vous(p, x = {}) {
  const v = { prenom: "sofia", nom: "ALMEIDA", tel: "076 123 45 67", email: "sofia@gmail.com", j: "12", m: "4", an: "2001", rue: "Rue de Carouge 40", npa: "1205", sexe: "Femme", nat: "Suisse", avs: "7569217076985", ...x };
  await ecrit(p, R + "prenom", v.prenom); await ecrit(p, R + "nom", v.nom); await ecrit(p, R + "telSaisi", v.tel); if (v.email) await ecrit(p, R + "email", v.email);
  await p.selectOption('[data-m="draft.nais.j"]', v.j); await p.selectOption('[data-m="draft.nais.m"]', v.m); await p.selectOption('[data-m="draft.nais.a"]', v.an);
  await ecrit(p, R + "adresse", v.rue); await ecrit(p, R + "npa", v.npa); await p.press(`[data-m="${R}npa"]`, "Tab"); if (v.ville) await ecrit(p, R + "ville", v.ville); if (v.pays) await coche(p, R + "pays", v.pays);
  await coche(p, R + "sexe", v.sexe); await p.selectOption(`[data-m="${R}nationalite"]`, v.nat); if (v.permis) await coche(p, R + "permis", v.permis); if (v.avs) { await p.click(`[data-m="${R}avs"]`); await p.keyboard.type(v.avs); } else if (v.avsNon) await p.click(`label:has(> [data-m="${R}avsPlusTard"])`);
  await coche(p, R + "trajet", "15–30 min"); await coche(p, R + "transport", "TPG / train");
}
export async function dispo(p) { for (const [k, v] of [["taux", "100 %"], ["creneaux", "Les deux"], ["weekend", "Oui"], ["emploi", "Non"], ["libre", "Tout de suite"], ["vacances", "Non"]]) await coche(p, R + "dispo." + k, v); await a(p, "tousJours"); }
export async function exp(p) { for (const [k, v] of [["duree", "1 à 2 ans"], ["fastfood", "Oui"], ["cuisine", "Non"], ["caisse", "Oui"], ["haccp", "Non"]]) await coche(p, R + "exp." + k, v); }
/* Choisit la bonne réponse (ou une fausse si faux contient l'index) en lisant l'ordre d'origine */
export async function qcm(p, k, ch, faux = []) { const q = await p.evaluate(ch2 => [...new Set([...document.querySelectorAll('.choix input')].map(i => i.name))].filter(n => n.includes(ch2)), ch); const { qs } = await banque(p, k); for (let i = 0; i < q.length; i++) await coche(p, q[i], faux.includes(i) ? (qs[i].a + 1) % 3 : qs[i].a); return qs; }
import * as D from "../src/js/data.js";
export async function banque(p, k) { const s = await p.evaluate(() => JSON.parse(localStorage.getItem("rcc.test")).draft.answers.serie); return { s, qs: { fr: D.FR, en: D.EN, calc: D.CALC, cuis: D.CUISINE, situ: D.SITU }[k][s[k]], ph: D.PHRASES[s.fr] }; }
export async function remplit(p, { capture = async () => { }, pleine = async () => { }, faux = {}, langue = "Espagnol", v = {}, avantFin = async () => { }, ...pr } = {}) {
  await prepare(p, pr); await pleine("03-intro"); await p.click(`label:has(> [data-m="${R}consent"])`); await p.click(`label:has(> [data-m="${R}consentVivier"])`); await a(p, "commencer"); await p.waitForSelector("#etape-vous");
  await suite(p); await capture("04-vous-erreurs"); await vous(p, v); await pleine("05-vous"); await suite(p); await p.waitForSelector("#etape-dispo"); await dispo(p); await pleine("06-dispo"); await suite(p); await p.waitForSelector("#etape-exp"); await exp(p); await pleine("07-exp"); await suite(p);
  await p.waitForSelector("#etape-langues"); await coche(p, R + "langues.Français", "Courant"); await coche(p, R + "langues.Anglais", "Moyen"); if (langue) { await coche(p, "draft.lg", langue); await coche(p, R + "langues." + langue, "Langue maternelle"); } await pleine("08-langues"); await suite(p);
  await p.waitForSelector("#etape-fr"); await p.waitForTimeout(300); await qcm(p, "fr", "fr.q", faux.fr); const { ph } = await banque(p, "fr"); await ecrit(p, R + "fr.t1", ph.ok[0]); await ecrit(p, R + "fr.t2", "Je m'appelle Sofia et j'aime le contact avec les clients. Je veux travailler chez Chic Chicken."); await pleine("09-fr"); await suite(p);
  await p.waitForSelector("#etape-en"); await qcm(p, "en", "en.q", faux.en); await ecrit(p, R + "en.t1", "Hello, my name is Sofia. I like people."); await pleine("10-en"); await suite(p);
  if (langue) { await p.waitForSelector("#etape-autres"); await ecrit(p, R + "autres." + langue, "Hola, bienvenido a Chic Chicken."); await pleine("11-autres"); await suite(p); }
  if (pr.poste === "Aide-cuisine") { await p.waitForSelector("#etape-cuis"); await qcm(p, "cuis", "ktest", faux.cuis); await pleine("12-cuis"); await suite(p); }
  else { await p.waitForSelector("#etape-calc"); const { qs } = await banque(p, "calc"); for (let i = 0; i < 8; i++) { if (i === 4) { await p.click('.touches [data-n="3"]'); await capture("12-caisse"); await p.click('.touches [data-n="x"]'); } if (i === 1) await capture("13-caisse-rendu"); await tape(p, ((faux.calc || []).includes(i) ? qs[i].a + 1 : qs[i].a).toFixed(2)); } }
  await p.waitForSelector("#etape-situ"); await qcm(p, "situ", "situ", faux.situ); await pleine("14-situ"); await suite(p);
  await p.waitForSelector("#etape-tenue"); const h = (v.sexe || "Femme") === "Homme"; for (const [k, x] of [...(h ? [["barbe", "Oui"], ["barbeAction", "Oui, je la rase"]] : []), ["piercing", "Non"], ["tatouage", "Oui"], ["tatouageOk", "Oui"], ["cheveux", h ? "Non" : "Oui"], ...(h ? [] : [["cheveuxOk", "Oui"]]), ["uniforme", "J'accepte"], ["ongles", "J'accepte"], ["bijoux", "J'accepte"]]) await coche(p, R + "regles." + k, x); await pleine("15-tenue"); await suite(p);
  await p.waitForSelector("#etape-motiv"); await coche(p, R + "motiv.duree", "1 à 2 ans"); await coche(p, R + "motiv.source", "Bouche-à-oreille"); await ecrit(p, R + "motiv.recoPar", "Karim, Cornavin"); await pleine("16-motiv"); await suite(p);
  await p.waitForSelector("#etape-sign"); await p.click(`label:has(> [data-m="${R}attest"])`); await signe(p); await p.waitForTimeout(80); await pleine("17-sign"); await avantFin(); await suite(p); await p.waitForSelector(".plein-ecran.fini");
}
