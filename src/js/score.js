/* Note sur 100, alertes, doublons et « à faire » */
import { getP, parseNum, plain, age, DAY, daysTo, addDays, addMonths, rel, fmtShort, isIso, plur } from "./util.js";
import { FR, EN, CALC, SITU, CUISINE, PHRASES, PHRASE_V1, EXP_PTS, ORAL, ARRIVEE, STATUTS, EMB, UE_AELE, SUIVI, RESTO_NC } from "./data.js";
import { S } from "./state.js";
import { expireAt } from "./store.js";

export const isCuis = c => c.poste === "Aide-cuisine";
export const nom = c => ((c.answers?.prenom || "") + " " + (c.answers?.nom || "")).trim() || "Sans nom";
export const statut = k => STATUTS.find(s => s[0] === k)?.[1] || "Nouveau";
const BANQUE = { fr: FR, en: EN, calc: CALC, cuis: CUISINE, situ: SITU };
export const serie = (a, k) => { const n = +(a.serie?.[k] ?? 0); return n >= 0 && n < 3 ? Math.floor(n) : 0; };
export const qs = (a, k) => BANQUE[k][serie(a, k)];
export const CHEMIN = { fr: "fr.q", en: "en.q", cuis: "ktest", situ: "situ" };
export const juste = (a, k, i) => { const q = qs(a, k)[i], v = getP(a, CHEMIN[k] + "." + i); return v != null && v !== "" && String(v) === String(q.a); };
export const nbJustes = (a, k) => k === "calc" ? qs(a, k).filter((q, i) => calcJuste(a, i)).length : qs(a, k).filter((q, i) => juste(a, k, i)).length;
export const calcJuste = (a, i) => { const v = parseNum(getP(a, "calc.a." + i)); return v != null && Math.abs(v - qs(a, "calc")[i].a) < 0.011; };
export const langName = (a, k) => (k === "Autre" ? a.autreLangue || "Autre langue" : k);
export const creneau = d => ({ "Les deux": "matin et soir", "Matin (ouverture)": "matin (ouverture)", "Soir (fermeture)": "soir (fermeture)" }[d.creneaux] || d.creneaux || "");
const RANG = ["Langue maternelle", "Courant", "Moyen", "Débutant"], rg = ([l, v]) => (l === "Français" ? -2 : l === "Anglais" ? -1 : RANG.indexOf(v));
export const langs = a => Object.entries(a.langues || {}).filter(([, v]) => v && v !== "Non").sort((x, y) => rg(x) - rg(y));

/* ---------- Phrase à corriger : comparée mot à mot à la version juste ---------- */
export const phrase = a => (a.serie?.fr != null ? PHRASES[serie(a, "fr")] : PHRASE_V1);
const mots = t => String(t || "").toLowerCase().replace(/[’`´]/g, "'").replace(/plaît/g, "plait").replace(/désolée/g, "désolé").replace(/[^\p{L}\d' ]+/gu, " ").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
export function evalPhrase(a) {
  const p = phrase(a), juste = mots(p.ok[0]), faux = mots(p.f), rep = mots(a.fr?.t1);
  const cibles = juste.map((m, i) => m !== faux[i]);
  if (!rep.length) return { note: 0, corr: 0, n: p.n, extra: 0, vide: true, mots: [] };
  /* plus longue suite commune entre la version juste et la réponse */
  const L = Array.from({ length: juste.length + 1 }, () => new Uint16Array(rep.length + 1));
  for (let i = juste.length - 1; i >= 0; i--) for (let j = rep.length - 1; j >= 0; j--) L[i][j] = juste[i] === rep[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const okJ = new Set(), okR = new Set(); let i = 0, j = 0;
  while (i < juste.length && j < rep.length) { if (juste[i] === rep[j]) { okJ.add(i); okR.add(j); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
  const corr = cibles.filter((c, k) => c && okJ.has(k)).length, extra = cibles.filter((c, k) => !c && !okJ.has(k)).length;
  return { note: Math.max(0, Math.min(4, Math.round(4 * corr / p.n) - extra)), corr, n: p.n, extra, mots: rep.map((m, k) => [m, okR.has(k)]) };
}

/* ---------- Note sur 100 ---------- */
const memo = new WeakMap();
export function scoreOf(c) {
  if (memo.has(c)) return memo.get(c);
  const a = c.answers, m = c.manual || {}, P = [];
  const add = (k, label, max, parts) => { const faits = parts.filter(p => p.v != null); P.push({ k, label, max, got: faits.reduce((s, p) => s + p.v, 0), noted: faits.reduce((s, p) => s + p.max, 0), parts }); };
  const borne = (v, mx) => (v == null || v === "" || isNaN(+v) ? null : Math.min(mx, Math.max(0, +v)));
  if (isCuis(c)) add("test", "Test cuisine", 20, [{ v: nbJustes(a, "cuis") * 2.5, max: 20 }]); else add("test", "Calcul caisse", 20, [{ v: nbJustes(a, "calc") * 2.5, max: 20 }]);
  const ancien = borne(m.frText, 8); // dossiers notés avec la première version
  const fr1 = borne(m.fr1, 4) ?? (ancien != null ? ancien / 2 : evalPhrase(a).note), fr2 = borne(m.fr2, 4) ?? (ancien != null ? ancien / 2 : String(a.fr.t2 || "").trim() ? null : 0);
  add("fr", "Français", 15, [{ v: nbJustes(a, "fr") * 1.4, max: 7 }, { v: fr1, max: 4 }, { v: fr2, max: 4, k: "fr2" }]);
  const en = borne(m.enText, 5) ?? (String(a.en.t1 || "").trim() ? null : 0);
  add("en", "Anglais", 10, [{ v: nbJustes(a, "en"), max: 5 }, { v: en, max: 5, k: "enText" }]);
  add("situ", "Situations et hygiène", 15, [{ v: nbJustes(a, "situ") * 2.5, max: 15 }]);
  const mois = (+a.exp.restoAns || 0) * 12 + (+a.exp.restoMois || 0);
  let e = a.exp.duree ? EXP_PTS[a.exp.duree] ?? 0 : mois <= 0 ? 0 : mois < 6 ? 3 : mois < 12 ? 5 : mois < 24 ? 7 : 9; if ((isCuis(c) ? a.exp.cuisine : a.exp.caisse) === "Oui") e += 1;
  add("exp", "Expérience", 10, [{ v: Math.min(10, e), max: 10 }]);
  const d = a.dispo; let ds = 0; const cr = String(d.creneaux || "");
  if (/^Oui/.test(d.weekend || "")) ds += 3; if (cr === "Les deux" || /Soir|Fermeture/.test(cr)) ds += 2;
  ds += d.jours.length >= 5 ? 2 : d.jours.length >= 3 ? 1 : 0; ds += { "Tout de suite": 2, "Dans 1 à 2 semaines": 1.5, "Dans 1 mois": 1 }[d.libre] || 0; if (d.vacances === "Non") ds += 1;
  add("dispo", "Disponibilité", 10, [{ v: Math.min(10, ds), max: 10 }]);
  const o = c.oral || {}, vals = ORAL.map(([k]) => +o[k]).filter(v => v >= 1 && v <= 5), arr = ARRIVEE.find(x => x[0] === (o.arrivee || c.arrivee)); if (vals.length && arr) vals.push(arr[1]);
  add("oral", "Entretien oral", 20, [{ v: vals.length ? vals.reduce((x, y) => x + y, 0) / vals.length / 5 * 20 : null, max: 20, k: "oral" }]);
  const got = P.reduce((s, p) => s + p.got, 0), noted = P.reduce((s, p) => s + p.noted, 0);
  const r = { P, got, noted, fini: noted > 99.9, pct: noted ? Math.round(got / noted * 100) : 0, manque: P.flatMap(p => p.parts).filter(p => p.v == null).map(p => p.k) };
  memo.set(c, r); return r;
}
export const textesA = c => scoreOf(c).manque.filter(k => k !== "oral");

/* ---------- Doublons (téléphone, e-mail, ou nom + naissance) ---------- */
let dupList = null, dupIdx = null;
const cles = c => { const a = c.answers, t = String(a.tel || "").replace(/\D/g, "").slice(-9), em = String(a.email || "").trim().toLowerCase(), n = plain((a.prenom || "") + (a.nom || "")).replace(/[^a-z]/g, ""); return [t.length >= 9 && "t" + t, em.includes("@") && "e" + em, n && a.naissance && "n" + n + a.naissance].filter(Boolean); };
export function dups(c) {
  if (dupList !== S.rh.list) { dupList = S.rh.list; dupIdx = new Map(); for (const x of dupList) for (const k of cles(x)) { if (!dupIdx.has(k)) dupIdx.set(k, new Set()); dupIdx.get(k).add(x); } }
  const r = new Set(); for (const k of cles(c)) for (const x of dupIdx.get(k) || []) if (x.id !== c.id) r.add(x); return [...r].sort((p, q) => q.createdAt - p.createdAt);
}

/* ---------- Alertes : ["bad" | "warn", texte] ---------- */
export function alertes(c) {
  const a = c.answers, r = a.regles, L = [], bad = t => L.push(["bad", t]), warn = t => L.push(["warn", t]), ag = age(a.naissance);
  if (ag != null && ag < 18) bad("Moins de 18 ans");
  if (a.permis === "Aucun permis") UE_AELE.includes(a.nationalite) ? warn("UE/AELE sans permis : démarches à faire") : bad("Pas d'autorisation de travail");
  else if (["Demande en cours", "Permis N", "Permis F", "Permis S", "Permis L"].includes(a.permis)) warn(a.permis === "Demande en cours" ? "Permis en cours de demande" : a.permis + " à vérifier");
  if (a.sexe === "Homme" && r.barbe === "Oui" && r.barbeAction === "Non") bad("Refuse de raser ou couvrir la barbe");
  if (r.piercing === "Oui" && r.piercingOk === "Non") bad("Refuse d'enlever les piercings");
  if (r.tatouage === "Oui" && r.tatouageOk === "Non") bad("Refuse de couvrir les tatouages");
  if (r.cheveux === "Oui" && r.cheveuxOk === "Non") bad("Refuse d'attacher les cheveux");
  if (r.uniforme === "Je refuse") bad("Refuse l'uniforme"); if (r.ongles === "Je refuse") bad("Refuse la règle des ongles"); if (r.bijoux === "Je refuse") bad("Refuse d'enlever les bijoux");
  if (a.dispo.weekend === "Non") warn("Pas disponible le week-end");
  if (a.dispo.vacances === "Oui, déjà prévues") warn("Vacances prévues" + (a.dispo.vacancesDates ? " : " + a.dispo.vacancesDates : ""));
  if (a.avsPlusTard) warn("Numéro AVS à demander");
  if (nbJustes(a, isCuis(c) ? "cuis" : "calc") < 4) warn(isCuis(c) ? "Test cuisine faible" : "Calcul faible");
  if (nbJustes(a, "situ") < 3) warn("Situations et hygiène faibles");
  if (a.sorties.length) warn("A quitté l'app " + a.sorties.length + " fois pendant le test");
  if (Object.values(a.dictee || {}).some(n => +n > 0)) warn("Texte peut-être dicté : à vérifier à l'oral");
  if (a.incomplet) warn("Test arrêté avant la fin");
  const o = c.oral?.arrivee || c.arrivee || ""; if (/^Retard/.test(o)) warn(o.replace("Retard de", "En retard de"));
  if (c.statut === "vivier" && !a.consentVivier && !c.accordGarde) warn("Vivier sans accord du candidat");
  const dp = dups(c); if (dp.length) warn("Déjà postulé " + (dp.length > 1 ? dp.length + " fois" : "une fois"));
  return L;
}
/* ---------- Points forts ---------- */
export function forces(c) {
  const a = c.answers, s = scoreOf(c), L = [], t = k => s.P.find(p => p.k === k), r = p => (p.noted ? p.got / p.noted : 0);
  if (r(t("test")) >= 0.85) L.push(isCuis(c) ? "Très bon en cuisine et hygiène" : "Très bon en calcul de caisse");
  if (r(t("situ")) >= 0.99) L.push("Bonnes réactions en situation");
  if (r(t("fr")) >= 0.85) L.push("Français solide"); if (r(t("en")) >= 0.8) L.push("Anglais solide");
  if (["1 à 2 ans", "2 à 5 ans", "Plus de 5 ans"].includes(a.exp.duree)) L.push(a.exp.duree + " en restauration");
  if (a.exp.haccp === "Oui, avec attestation") L.push("Attestation d'hygiène");
  if (/^Oui/.test(a.dispo.weekend || "") && a.dispo.jours.length >= 6) L.push("Disponible toute la semaine"); if (a.dispo.libre === "Tout de suite") L.push("Libre tout de suite");
  const n = langs(a).filter(([, v]) => v !== "Débutant").length; if (n >= 3) L.push("Parle " + n + " langues");
  if (t("oral").noted && r(t("oral")) >= 0.85) L.push("Excellent à l'oral"); if (c.oral?.reco === "Oui") L.push("Recommandé par " + (c.responsable || "le responsable"));
  return L;
}
/* ---------- Points à éclaircir à l'oral ---------- */
export function aEclaircir(c) {
  const a = c.answers, d = a.dispo, e = a.exp, L = [];
  if (d.weekend === "Non" && d.jours.some(j => j === "Sam" || j === "Dim")) L.push("A coché samedi ou dimanche, mais « Non » pour le week-end.");
  else if (d.weekend === "Non") L.push("Pas disponible le week-end : est-ce définitif ?");
  if (d.libre === "Tout de suite" && d.emploi && d.emploi !== "Non" && !["Aucun", undefined, ""].includes(d.preavis)) L.push("Se dit libre tout de suite, mais a un préavis (" + d.preavis + ").");
  if (d.emploi && d.emploi !== "Non" && d.parallele === "Oui") L.push("Veut garder son autre emploi : quels horaires exactement ?");
  if (d.vacances === "Oui, déjà prévues") L.push("Vacances prévues" + (d.vacancesDates ? " (" + d.vacancesDates + ")" : "") + " : peuvent-elles bouger ?");
  if (a.trajet === "+ de 45 min" || (a.trajet === "30–45 min" && a.transport === "TPG / train")) L.push("Trajet long : comment rentrer après la fermeture ?");
  if (e.duree && e.duree !== "Aucune" && !e.depart) L.push("Pourquoi a quitté ou veut quitter son dernier poste ?");
  if (e.reference && a.exp.refAccord !== "Oui") L.push("Référence indiquée : pouvons-nous l'appeler ?");
  if (a.motiv.duree === "Moins de 6 mois") L.push("Pense rester moins de 6 mois : pourquoi ?");
  for (const [t, m] of alertes(c)) if (t === "bad") L.push(m + ".");
  if (a.avsPlusTard) L.push("Numéro AVS pas donné : demander la carte.");
  if (a.sorties.length) L.push("A quitté l'app " + a.sorties.length + " fois pendant le test : que s'est-il passé ?");
  if (nbJustes(a, "situ") < 4) L.push("Situations : " + nbJustes(a, "situ") + " bonnes réponses sur 6. Reprendre une situation à voix haute.");
  if (a.motiv.question) L.push("Sa question : « " + a.motiv.question + " »");
  return L;
}

/* ---------- Embauche ---------- */
export const embList = c => EMB.filter(x => !x[3] || x[3](c));
export const embFaits = c => embList(c).filter(x => c.embauche?.items?.[x[0]]).length;
export function finEssai(em) {
  if (!em || !isIso(em.debut)) return ""; const d = em.essaiDuree || "14 jours", m = /^(\d) mois/.exec(d);
  return m ? addDays(addMonths(em.debut, +m[1]), -1) : addDays(em.debut, 13);
}
export const restoDe = c => c.embauche?.resto || c.essai?.resto || (c.resto && c.resto !== RESTO_NC ? c.resto : "");

/* ---------- À faire ---------- */
export const envoye = (c, t, depuis = 0) => Object.entries(c.msg || {}).some(([ts, m]) => m && m.t === t && +ts >= depuis);
export function aFaire(c) {
  const T = [], add = (g, k, txt, act) => T.push({ g, k, txt, act }), st = c.statut, a = c.answers, jours = Math.floor((Date.now() - c.createdAt) / DAY);
  if (["nouveau", "a_revoir", "essai"].includes(st)) {
    if (!c.oral) add("faire", "oral", "Noter l'oral", { a: "oral" });
    const n = textesA(c).length; if (n) add("faire", "textes", n > 1 ? "Noter les 2 textes" : "Noter le texte", { a: "tab", tab: "tests" });
    if (st !== "essai" && !T.length) add("faire", "decider", "Décider de la suite", { a: "tab", tab: "resume" });
    if (st !== "essai" && jours >= 5 && !Object.keys(c.msg || {}).length) add("faire", "attente", "Attend une réponse depuis " + jours + " jours", { a: "msg" });
  }
  if (st === "essai") {
    const e = c.essai;
    if (!e) add("faire", "planifier", "Choisir la date de l'essai", { a: "tab", tab: "essai" });
    else {
      const n = daysTo(e.date), res = e.resultat || "prevu", lieu = [e.debut, e.resto].filter(Boolean).join(", ");
      if (res === "prevu") {
        if (n < 0) add("jour", "bilan", "Faire le bilan de l'essai (" + rel(e.date) + ")", { a: "tab", tab: "essai" });
        else {
          if (!envoye(c, "essai", e.planAt || 0)) add(n <= 1 ? "jour" : "faire", "convoc", "Envoyer la convocation", { a: "msg", t: "essai" });
          else if (n === 1 && !envoye(c, "rappel", e.planAt || 0)) add("jour", "rappel", "Envoyer le rappel pour demain", { a: "msg", t: "rappel" });
          add(n === 0 ? "jour" : "bientot", "essai", "Essai " + rel(e.date) + (lieu ? " : " + lieu : ""), { a: "tab", tab: "essai" });
        }
      } else add("faire", "decider", res === "reussi" ? "Essai réussi : l'engager ?" : "Essai " + (res === "absent" ? "manqué" : "pas concluant") + " : décider", { a: "tab", tab: "resume" });
    }
  }
  if (st === "retenu") {
    const em = c.embauche || {}, L = embList(c), f = embFaits(c), n = daysTo(em.debut);
    if (f < L.length) add(n != null && n <= 3 ? "jour" : "faire", "embauche", "Finir l'embauche (" + f + " sur " + L.length + ")", { a: "tab", tab: "embauche" });
    const fin = finEssai(em), nf = daysTo(fin); if (nf != null && nf >= 0 && nf <= 5 && !em.essaiFini) add("jour", "finessai", "Temps d'essai : dernier jour " + rel(fin), { a: "tab", tab: "embauche" });
    const np = daysTo(em.permisFin); if (np != null && np <= 60) add(np <= 14 ? "jour" : "faire", "permis", np < 0 ? "Permis expiré depuis le " + fmtShort(em.permisFin) : "Permis valable jusqu'au " + fmtShort(em.permisFin), { a: "tab", tab: "embauche" });
    if (em.debut) for (const [k, l, j] of SUIVI) { const x = daysTo(addDays(em.debut, j)); if (x <= 0 && x > -45 && !c.suivi?.[k]) { add("faire", "suivi", "Faire le point : " + l, { a: "tab", tab: "embauche" }); break; } }
  }
  if (st === "refuse" && !envoye(c, "refus") && jours < 60) add("faire", "refus", "Envoyer la réponse", { a: "msg", t: "refus" });
  if (st === "vivier" && !a.consentVivier && !c.accordGarde && !envoye(c, "vivier")) add("faire", "accord", "Demander son accord pour le vivier", { a: "msg", t: "vivier" });
  const ex = expireAt(c); if (ex && ex - Date.now() < 14 * DAY) add("bientot", "expire", "Dossier supprimé " + (ex < Date.now() + DAY ? "cette nuit" : "le " + fmtShort(ex)), { a: "tab", tab: "resume" });
  return T;
}
export const nbJour = () => S.rh.list.reduce((n, c) => n + (aFaire(c).some(t => t.g === "jour") ? 1 : 0), 0);
export { plur };
