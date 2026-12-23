/* Espace RH : à faire, candidats, essais, vivier, statistiques, comparaison, réglages */
import { S } from "./state.js";
import { esc, plain, fmtDate, fmtShort, isoDay, plur, cap, r1, age, fmtDur, DAY, rel, isObj, tidyName } from "./util.js";
import * as D from "./data.js";
import { ic, b, T, logo, chips, inp, sel, area, field, fi, bandeau, sec } from "./ui.js";
import { scoreOf, alertes, aFaire, nom, statut, langs, langName, restoDe, nbJour, isCuis, creneau } from "./score.js";
import { expireAt, enAttente, flushBusy } from "./store.js";
import { MODELES } from "./messages.js";
import { VERSION } from "./version.js";

const ET_IC = { nouveau: "etoile", a_revoir: "question", essai: "cal", retenu: "ok", vivier: "signet", refuse: "x" };
export const etStatut = c => `<span class="et ${c.statut}">${ic(ET_IC[c.statut])}${T(statut(c.statut))}</span>`;
export const noteBloc = c => { const s = scoreOf(c); return `<span class="note" title="Note sur 100${s.fini ? "" : ", provisoire"}"><b>${s.pct}</b>${s.fini ? "" : "<small>provisoire</small>"}</span>`; };

/* ---------- Barre du haut ---------- */
const NAV = [["afaire", "À faire"], ["liste", "Candidats"], ["planning", "Essais"], ["vivier", "Vivier"], ["stats", "Statistiques"]];
export function barre(v) {
  const n = nbJour(), viv = S.rh.list.filter(c => c.statut === "vivier").length;
  return `<header class="barre"><div class="in"><button type="button" class="outil" style="width:auto;border-radius:10px;padding:0 6px" data-a="va" data-v="afaire" aria-label="À faire">${logo(38, "#fff")}</button><span class="pousse"></span>
    <nav aria-label="Espace RH">${NAV.map(([k, l]) => `<button type="button" data-a="va" data-v="${k}" class="${v === k ? "on" : ""}"${v === k ? ' aria-current="page"' : ""}>${l}${k === "afaire" && n ? ` <span class="pastille" title="À faire aujourd'hui">${n}</span>` : k === "vivier" && viv ? ` <span class="num" style="font-weight:500">${viv}</span>` : ""}</button>`).join("")}</nav>
    <button type="button" class="outil ${S.rh.status === "loading" ? "tourne" : ""}" data-a="actualise" aria-label="Actualiser" title="Actualiser">${ic("maj", 22)}</button><button type="button" class="outil" data-a="va" data-v="reglages" aria-label="Réglages" title="Réglages">${ic("regl", 22)}</button><button type="button" class="outil" data-a="ferme_rh" aria-label="Quitter l'espace RH" title="Quitter l'espace RH">${ic("cadenas", 22)}</button></div></header>
    ${S.rh.demo ? `<div class="exemples"><div class="in"><span>Exemples inventés<span class="long"> : rien n'est enregistré.</span></span>${b("Quitter les exemples", "demoFin", { cls: "xs" })}</div></div>` : ""}`;
}
const alerteRes = () => {
  const f = S.rh.demo ? [] : enAttente(), bad = f.filter(x => x.refus), att = f.length - bad.length; let h = "";
  if (S.rh.status === "ready" && !S.net && !S.rh.demo) h += bandeau("a", "Pas de connexion. Liste du " + fmtShort(S.rh.at) + " à " + new Date(S.rh.at).toLocaleTimeString("fr-CH", { hour: "2-digit", minute: "2-digit" }) + ".", "horsligne");
  if (att) h += bandeau("a", `<div class="rang entre"><span>${att > 1 ? att + " tests terminés attendent" : "Un test terminé attend"} d'être envoyé${att > 1 ? "s" : ""} depuis cette tablette.</span>${b(flushBusy() ? "Envoi…" : "Envoyer maintenant", "envoie", { cls: "xs", off: flushBusy() })}</div>`, "horloge");
  for (const x of bad) h += bandeau("r", `<div class="rang entre"><span>Le dossier de ${esc(nom({ answers: isObj(x.doc.answers) ? x.doc.answers : {} }))} n'a pas pu être enregistré dans la base.</span><span class="rang">${b("Télécharger une copie", "copieRefus", { cls: "xs", d: { id: x.id } })}${S.busy["copie" + x.id] ? b("Enlever de la tablette", "retireRefus", { cls: "xs", d: { id: x.id } }) : ""}</span></div>`, "alerte");
  return h;
};
function etat() {
  if (S.rh.status === "loading" && !S.rh.at && !S.rh.demo) return `<div class="vide"><h2>Chargement des dossiers…</h2></div>`;
  if (S.rh.status === "error") return `<div class="vide"><h2>Les dossiers ne se chargent pas</h2><p>Vérifiez la connexion internet de la tablette, puis réessayez. Rien n'est perdu.</p>${b("Réessayer", "actualise", { cls: "plein", ic: "maj" })}</div>`;
  if (!S.rh.list.length) return `<div class="vide"><h2>Aucun candidat pour l'instant</h2><p>Lancez un entretien : dès que le candidat a terminé, il apparaît ici avec sa note.</p><div class="rang" style="justify-content:center">${b("Nouvel entretien", "nouveau", { cls: "rouge", ic: "plus" })}${S.rh.demo ? "" : b("Voir avec des exemples", "demo", { ic: "oeil" })}</div></div>`;
  return "";
}

/* ---------- À faire ---------- */
const BT = { oral: "Noter", textes: "Noter", decider: "Décider", convoc: "Écrire", rappel: "Écrire", refus: "Écrire", accord: "Écrire", attente: "Écrire", bilan: "Remplir", embauche: "Continuer", planifier: "Planifier" };
export function vueAfaire() {
  const G = { jour: [], faire: [], bientot: [] };
  for (const c of S.rh.list) { const par = {}; for (const t of aFaire(c)) (par[t.g] = par[t.g] || []).push(t); for (const g in par) G[g].push([c, par[g]]); }
  const poids = { essai: 0, bilan: 1, convoc: 2, rappel: 2, finessai: 3 };
  G.jour.sort((x, y) => (poids[x[1][0].k] ?? 5) - (poids[y[1][0].k] ?? 5) || String(x[0].essai?.debut || "").localeCompare(String(y[0].essai?.debut || ""))); G.faire.sort((x, y) => x[0].createdAt - y[0].createdAt); G.bientot.sort((x, y) => String(x[0].essai?.date || "9").localeCompare(String(y[0].essai?.date || "9")));
  const bloc = (t, L, i) => (L.length ? `<section class="groupe"><h2>${t} <span class="gris num" style="font-weight:600">${L.length}</span></h2>${L.map(([c, ts]) => { const a = ts[0]; return `<div class="li tache"><div class="q">${ts.map(x => `<div>${T(x.txt)}</div>`).join("")}</div><button type="button" class="qui" data-a="ouvre" data-id="${esc(c.id)}"><b>${esc(nom(c))}</b><br><span class="gris petit">${esc([c.poste, restoDe(c)].filter(Boolean).join(", "))}</span></button>${b(BT[a.k] || "Ouvrir", "tache", { cls: "xs " + (i === 0 ? "plein" : ""), d: { id: c.id, k: a.act.a, tab: a.act.tab || "", t: a.act.t || "" } })}</div>`; }).join("")}</section>` : "");
  const tout = !G.jour.length && !G.faire.length;
  return barre("afaire") + `<main class="page" id="afaire"><div class="titre"><div><h1>À faire</h1><p class="gris">${cap(new Date().toLocaleDateString("fr-CH", { weekday: "long", day: "numeric", month: "long" }))}</p></div>${b("Nouvel entretien", "nouveau", { cls: "rouge", ic: "plus" })}</div>
    ${alerteRes()}${etat() || (tout ? `<div class="vide"><h2>Tout est à jour</h2><p>Rien à noter, à décider ou à envoyer aujourd'hui.</p></div>` : "") + bloc("Aujourd'hui", G.jour, 0) + bloc("À traiter", G.faire, 1) + bloc("Bientôt", G.bientot, 2)}</main>`;
}

/* ---------- Liste ---------- */
export function filtre() {
  const f = S.rh.f, q = plain(f.q).trim(), nq = q.replace(/\D/g, "");
  let L = S.rh.list.filter(c => (!f.statut || c.statut === f.statut) && (!f.resto || c.resto === f.resto || restoDe(c) === f.resto) && (!f.poste || c.poste === f.poste));
  if (q) L = L.filter(c => plain([nom(c), c.poste, c.resto, c.answers.email, c.answers.ville].join(" ")).includes(q) || (nq.length >= 3 && String(c.answers.tel || "").replace(/\D/g, "").includes(nq.replace(/^0/, ""))));
  return L.sort((x, y) => f.sort === "date" ? y.createdAt - x.createdAt : f.sort === "nom" ? nom(x).localeCompare(nom(y), "fr") : scoreOf(y).pct - scoreOf(x).pct || y.createdAt - x.createdAt);
}
function rangee(c, comp) {
  const al = alertes(c), bad = al.filter(x => x[0] === "bad").length, t = aFaire(c)[0], on = S.rh.sel.includes(c.id);
  const in_ = `${noteBloc(c)}<span><span class="nomc" style="display:block">${esc(nom(c))}</span><span class="met">${esc([c.poste, c.resto].filter(Boolean).join(", "))}<br>${fmtDate(c.createdAt)}</span></span>
    <span class="suite">${t ? `<span class="s1 ${t.g === "jour" ? "vite" : ""}">${T(t.txt)}</span>` : ""}${al.length ? `<span class="ets">${bad ? `<span class="et bad">${ic("x")}${plur(bad, "point bloquant", "points bloquants")}</span>` : ""}${al.length - bad ? `<span class="et warn">${al.length - bad} à surveiller</span>` : ""}</span>` : ""}</span><span class="stt">${etStatut(c)}</span>`;
  return comp ? `<label class="li cl cand comp" id="r-${esc(c.id)}"><input type="checkbox" style="width:24px;height:24px;margin:0" data-a-change="selec" data-id="${esc(c.id)}"${on ? " checked" : ""}${!on && S.rh.sel.length >= 3 ? " disabled" : ""}>${in_}</label>` : `<button type="button" class="li cand" id="r-${esc(c.id)}" data-a="ouvre" data-id="${esc(c.id)}">${in_}<span class="fl gris">${ic("d", 22)}</span></button>`;
}
export function vueListe() {
  const f = S.rh.f, L = filtre(), n = k => S.rh.list.filter(c => !k || c.statut === k).length, comp = S.rh.comp, e = etat();
  return barre("liste") + `<main class="page" id="liste"><div class="titre"><h1>Candidats</h1><div class="rang">${S.rh.list.length > 1 ? b(comp ? "Fin de la comparaison" : "Comparer", "comp", { cls: comp ? "plein" : "", ic: comp ? "" : "compare" }) : ""}${b("Nouvel entretien", "nouveau", { cls: "rouge", ic: "plus" })}</div></div>${alerteRes()}
    ${e || `<div class="onglets" role="group" aria-label="Statut">${[["", "Tous"], ...D.STATUTS].map(([k, l]) => `<button type="button" class="${f.statut === k ? "on" : ""}" aria-pressed="${f.statut === k}" data-a="fStatut" data-v="${k}">${T(l)} <small>${n(k)}</small></button>`).join("")}</div>
    <div class="filtres"><div class="rech">${ic("loupe")}${inp("rh.f.q", { type: "search", placeholder: "Nom, téléphone, ville…", "aria-label": "Rechercher", d: { live: "1" } })}</div>${sel("rh.f.resto", [...D.RESTOS, D.RESTO_NC], { ph: "Tous les restaurants", lab: "Restaurant" })}${sel("rh.f.poste", D.POSTES, { ph: "Tous les postes", lab: "Poste" })}${sel("rh.f.sort", [["score", "Meilleure note"], ["date", "Plus récent"], ["nom", "Nom de A à Z"]], { ph: null, lab: "Trier" })}</div>
    ${comp ? `<p class="gris">Cochez 2 ou 3 candidats.</p>` : ""}${L.length ? `<div class="lg">${L.map(c => rangee(c, comp)).join("")}</div><div class="rang entre"><span class="gris petit">${plur(L.length, "candidat")}</span>${b("Exporter pour Excel", "csv", { cls: "xs", ic: "dl" })}</div>` : `<div class="vide"><h2>Personne ne correspond</h2>${b("Enlever les filtres", "fZero")}</div>`}`}</main>
    ${comp && S.rh.sel.length ? `<div class="compbar"><span>${plur(S.rh.sel.length, "candidat")}</span>${b("Comparer", "va", { cls: "blanc xs", off: S.rh.sel.length < 2, d: { v: "compare" } })}</div>` : ""}`;
}

/* ---------- Comparaison ---------- */
export function vueCompare() {
  const L = S.rh.sel.map(id => S.rh.list.find(c => c.id === id)).filter(Boolean); if (L.length < 2) return vueListe();
  const mieux = (vs, sens = 1) => { const n = vs.map(v => (typeof v === "number" ? v * sens : -Infinity)), m = Math.max(...n); return n.map(v => v === m && isFinite(m) && n.some(x => x !== m)); };
  const lgn = (t, f, val) => { const g = val ? mieux(L.map(val)) : []; return `<tr><th scope="row">${t}</th>${L.map((c, i) => `<td class="${g[i] ? "mieux" : ""}">${f(c) || "—"}</td>`).join("")}</tr>`; };
  const P = (c, k) => scoreOf(c).P.find(p => p.k === k), LIB = ["Tout de suite", "Dans 1 à 2 semaines", "Dans 1 mois", "Plus tard"];
  const ligneP = (k, t) => lgn(t, c => { const p = P(c, k); return p.noted ? `<span class="num">${r1(p.got)} / ${p.max}</span>${p.noted < p.max ? ' <span class="gris">provisoire</span>' : ""}` : '<span class="gris">pas encore noté</span>'; }, c => { const p = P(c, k); return p.noted ? p.got : null; });
  return barre("liste") + `<main class="page" id="compare"><div class="titre"><h1>Comparer</h1>${b("Retour à la liste", "va", { ic: "g", d: { v: "liste" } })}</div><div class="tabw"><table class="cmp"><thead><tr><th></th>${L.map(c => `<th scope="col"><button type="button" class="qui" style="text-decoration:underline;text-underline-offset:4px;font-weight:750" data-a="ouvre" data-id="${esc(c.id)}">${esc(nom(c))}</button></th>`).join("")}</tr></thead><tbody>
    ${lgn("Note sur 100", c => noteBloc(c), c => scoreOf(c).pct)}${ligneP("test", L.every(isCuis) ? "Test cuisine" : L.some(isCuis) ? "Caisse ou cuisine" : "Calcul caisse")}${ligneP("fr", "Français")}${ligneP("en", "Anglais")}${ligneP("situ", "Situations, hygiène")}${ligneP("oral", "Oral")}
    ${lgn("Avis du responsable", c => esc(c.oral?.reco || ""))}${lgn("Poste", c => esc(c.poste))}${lgn("Expérience", c => esc(c.answers.exp.duree || ""), c => D.EXP_PTS[c.answers.exp.duree] ?? null)}${lgn("Peut commencer", c => esc(c.answers.dispo.libre || ""), c => { const i = LIB.indexOf(c.answers.dispo.libre); return i < 0 ? null : -i; })}
    ${lgn("Jours", c => (c.answers.dispo.jours.length === 7 ? "Tous les jours" : esc(c.answers.dispo.jours.join(", "))), c => c.answers.dispo.jours.length)}${lgn("Week-end", c => esc(c.answers.dispo.weekend || ""))}${lgn("Créneaux", c => esc(creneau(c.answers.dispo)))}${lgn("Taux souhaité", c => esc(c.answers.dispo.taux || ""))}
    ${lgn("Langues", c => langs(c.answers).map(([l]) => esc(cap(langName(c.answers, l)))).join(", "), c => langs(c.answers).length)}${lgn("Permis", c => esc(c.answers.permis || ""))}${lgn("Âge", c => (age(c.answers.naissance) != null ? age(c.answers.naissance) + " ans" : ""))}
    ${lgn("À surveiller", c => { const a = alertes(c); return a.length ? `<ul class="puces" style="gap:5px">${a.map(([t, m]) => `<li><span class="et ${t} long">${T(m)}</span></li>`).join("")}</ul>` : "Rien"; })}
    <tr><th></th>${L.map(c => `<td>${b("Ouvrir", "ouvre", { cls: "xs", d: { id: c.id } })}</td>`).join("")}</tr></tbody></table></div></main>`;
}

/* ---------- Planning ---------- */
export function vuePlanning() {
  const lun = S.rh.week, jours = [...Array(7)].map((_, i) => new Date(lun.getFullYear(), lun.getMonth(), lun.getDate() + i)), auj = isoDay(), f = S.rh.f, tous = S.rh.list.filter(c => c.essai?.date && (!f.presto || c.essai.resto === f.presto)), k0 = isoDay(jours[0]), k6 = isoDay(jours[6]);
  const par = (x, y) => (x.essai.date + (x.essai.debut || "")).localeCompare(y.essai.date + (y.essai.debut || "")), apres = tous.filter(c => c.essai.date > k6).sort(par).slice(0, 12), n = tous.filter(c => c.essai.date >= k0 && c.essai.date <= k6).length;
  const res = c => c.essai.resultat || "prevu", etR = c => (res(c) === "prevu" ? (c.essai.date < auj ? `<span class="et bad">Bilan à faire</span>` : "") : `<span class="et ${res(c) === "reussi" ? "ok" : "bad"}">${D.RESULTATS.find(r => r[0] === res(c))?.[1] || ""}</span>`);
  const mo = { day: "numeric", month: "long" };
  return barre("planning") + `<main class="page" id="planning"><div class="titre"><div><h1>Jours d'essai</h1><p class="gris">Du ${jours[0].toLocaleDateString("fr-CH", mo)} au ${jours[6].toLocaleDateString("fr-CH", { ...mo, year: "numeric" })}, ${n ? plur(n, "essai") : "aucun essai"}</p></div>
    <div class="rang">${sel("rh.f.presto", D.RESTOS, { ph: "Tous les restaurants", lab: "Restaurant" }).replace('class="t"', 'class="t" style="width:auto"')}${b("", "sem", { cls: "carre", ic: "g", lab: "Semaine précédente", d: { v: -1 } })}${b("Cette semaine", "sem", { d: { v: 0 } })}${b("", "sem", { cls: "carre", ic: "d", lab: "Semaine suivante", d: { v: 1 } })}</div></div>${alerteRes()}
    <div class="sem">${jours.map(d => { const k = isoDay(d), L = tous.filter(c => c.essai.date === k).sort(par); return `<div class="jour ${k === auj ? "auj" : ""}"><div class="jh"><span>${d.toLocaleDateString("fr-CH", { weekday: "short" }).replace(".", "")}</span><b>${d.getDate()}</b></div><div class="jc">${L.map(c => `<button type="button" class="rdv" data-a="ouvre" data-id="${esc(c.id)}" data-tab="essai"><span class="h">${esc(c.essai.debut || "")}${c.essai.fin ? "–" + esc(c.essai.fin) : ""}</span><b>${esc(nom(c))}</b><span class="gris">${esc([c.essai.resto, c.poste].filter(Boolean).join(", "))}</span>${etR(c)}</button>`).join("") || `<span class="rien gris petit">Libre</span>`}</div></div>`; }).join("")}</div>
    ${apres.length ? sec("Plus tard", `<div class="lg">${apres.map(c => `<button type="button" class="li" style="grid-template-columns:minmax(110px,170px) minmax(0,1fr)" data-a="ouvre" data-id="${esc(c.id)}" data-tab="essai"><b class="num">${fmtShort(c.essai.date)}, ${esc(c.essai.debut || "")}</b><span>${esc(nom(c))} <span class="gris">${esc(c.essai.resto || "")}</span></span></button>`).join("")}</div>`) : ""}
    ${!tous.length ? `<p class="gris">Pour ajouter un essai, ouvrez un candidat et choisissez « Jour d'essai ».</p>` : ""}</main>`;
}

/* ---------- Vivier ---------- */
export function vueVivier() {
  const f = S.rh.f, tous = S.rh.list.filter(c => c.statut === "vivier"), L = tous.filter(c => (!f.vresto || c.resto === f.vresto) && (!f.vposte || c.poste === f.vposte)).sort((x, y) => scoreOf(y).pct - scoreOf(x).pct);
  return barre("vivier") + `<main class="page" id="vivier"><div class="titre"><div><h1>Vivier</h1><p class="gris">De bons profils à rappeler quand une place se libère.</p></div>${tous.length > 1 ? `<div class="rang">${sel("rh.f.vresto", [...D.RESTOS, D.RESTO_NC], { ph: "Tous les restaurants", lab: "Restaurant" }).replace('class="t"', 'class="t" style="width:auto"')}${sel("rh.f.vposte", D.POSTES, { ph: "Tous les postes", lab: "Poste" }).replace('class="t"', 'class="t" style="width:auto"')}</div>` : ""}</div>${alerteRes()}
    ${S.rh.status === "error" ? etat() : L.length ? `<div class="lg">${L.map(c => { const a = c.answers, d = a.dispo; return `<div class="li viv">${noteBloc(c)}<button type="button" class="qui" data-a="ouvre" data-id="${esc(c.id)}"><span class="nomc">${esc(nom(c))}</span><span class="met" style="display:block">${esc([c.poste, c.resto].filter(Boolean).join(", "))}<br>${esc([d.weekend === "Non" ? "pas le week-end" : "week-end possible", creneau(d), d.taux].filter(Boolean).join(", "))}<br>${esc(langs(a).map(([l]) => cap(langName(a, l))).join(", "))}</span><span class="petit gris">Gardé jusqu'au ${fmtDate(expireAt(c))}${a.consentVivier || c.accordGarde ? "" : ", sans son accord"}</span></button>${b("Une place se libère", "msg", { cls: "xs plein", d: { id: c.id, t: "place" } })}</div>`; }).join("")}</div>`
      : `<div class="vide"><h2>${tous.length ? "Personne ne correspond" : "Le vivier est vide"}</h2><p>${tous.length ? "Changez les filtres." : "Quand un bon candidat n'a pas de place tout de suite, mettez-le en « Vivier » depuis sa fiche."}</p></div>`}</main>`;
}

/* ---------- Statistiques ---------- */
const barres = (L, tot) => { const mx = Math.max(1, ...L.map(x => x[1])); return `<div class="bars">${L.map(([l, n, x]) => `<div class="bar"><span>${T(l)}</span><div class="piste">${n ? `<i style="width:${n / mx * 100}%"></i>` : ""}</div><span class="v">${n}${x ? `<small> ${x}</small>` : tot ? `<small> ${Math.round(n / tot * 100)} %</small>` : ""}</span></div>`).join("")}</div>`; };
export function vueStats() {
  const L = S.rh.list, n = L.length, e = etat(), moy = n ? Math.round(L.reduce((s, c) => s + scoreOf(c).pct, 0) / n) : 0, ret = L.filter(c => c.statut === "retenu"), ess = L.filter(c => c.essai?.date), reu = ess.filter(c => c.essai.resultat === "reussi").length, faits = ess.filter(c => c.essai.resultat && c.essai.resultat !== "prevu").length;
  const par = (vals, f) => vals.map(v => [v, L.filter(c => f(c) === v).length]).sort((x, y) => y[1] - x[1]);
  const src = D.SOURCES.map(s => { const G = L.filter(c => c.answers.motiv.source === s); return [s, G.length, G.length ? "note " + Math.round(G.reduce((t, c) => t + scoreOf(c).pct, 0) / G.length) : ""]; }).sort((x, y) => y[1] - x[1]);
  const delais = ret.map(c => { const t = Object.entries(c.hist || {}).filter(([, v]) => /Retenu/.test(v)).map(([k]) => +k)[0]; return t && c.createdAt ? (t - c.createdAt) / DAY : null; }).filter(x => x != null && x >= 0), del = delais.length ? Math.round(delais.reduce((a, x) => a + x, 0) / delais.length) : null;
  const tps = L.map(c => Object.values(c.answers.temps || {}).reduce((s, x) => s + (+x || 0), 0)).filter(x => x > 120), tm = tps.length ? tps.sort((x, y) => x - y)[Math.floor(tps.length / 2)] : 0;
  return barre("stats") + `<main class="page" id="stats"><div><h1>Statistiques</h1><p class="gris">Sur les dossiers encore dans l'app. Les autres sont effacés après 6 mois.</p></div>${alerteRes()}
    ${e || `<div class="chif"><div><b>${n}</b>${n > 1 ? "candidats" : "candidat"}</div><div><b>${moy}</b>note moyenne sur 100</div><div><b>${ret.length}</b>${ret.length > 1 ? "personnes engagées" : "personne engagée"}${del != null ? `<br><span class="gris" style="font-weight:500">en ${plur(del, "jour")} en moyenne</span>` : ""}</div><div><b>${faits ? Math.round(reu / faits * 100) + " %" : "–"}</b>d'essais réussis<br><span class="gris" style="font-weight:500">${reu} sur ${faits}</span></div></div>
    <div class="cols"><div class="pile">${sec("Où en sont les candidats", barres(D.STATUTS.map(([k, l]) => [l, L.filter(c => c.statut === k).length]), n))}${sec("Par restaurant", barres(par([...D.RESTOS, D.RESTO_NC], c => c.resto), n))}</div>
    <div class="pile">${sec("Comment ils nous ont connus", barres(src) + `<p class="petit gris">La note est la moyenne des candidats venus par ce canal.</p>`)}${sec("Par poste", barres(par(D.POSTES, c => c.poste), n))}${tm ? `<p class="gris">Temps habituel pour faire le test : <b>${fmtDur(Math.round(tm / 60) * 60)}</b>.</p>` : ""}</div></div>`}</main>`;
}

/* ---------- Réglages ---------- */
export function vueReglages() {
  const s = S.set; if (!S.form.regl) S.form.regl = { noms: (s.noms || []).join(", "), telRh: s.telRh || "", adr: Object.fromEntries(D.RESTOS.map(r => [r, s.restos?.[r]?.adr || D.RESTO_ADR[r]])), tplK: "essai", tpl: s.tpl?.essai || MODELES[0][2], p1: "", p2: "" };
  const g = S.form.regl, os = /iPad|iPhone|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1 ? "ios" : "android";
  return barre("reglages") + `<main class="page" id="reglages"><h1>Réglages</h1><div class="cols"><div class="pile">
    ${sec("Code du responsable", `<p class="gris">Il ouvre l'espace RH et déverrouille la tablette. Après 8 codes faux, tout est bloqué 15 minutes.</p><div class="g2" style="gap:14px;max-width:420px">${fi("form.regl.p1", "Nouveau code", { type: "password", inputmode: "numeric", maxlength: 4, autocomplete: "new-password", placeholder: "4 chiffres" })}${fi("form.regl.p2", "Encore une fois", { type: "password", inputmode: "numeric", maxlength: 4, autocomplete: "new-password" })}</div><div>${b("Changer le code", "codeSave", { off: S.rh.demo })}</div>`)}
    ${sec("Responsables", `${field("form.regl.noms", "Noms proposés au début de l'entretien", inp("form.regl.noms", { placeholder: "Sarah, Karim, Julie", d: { regl: "1" } }), { aide: "Séparez les noms par une virgule." })}`)}
    ${sec("Dans les messages", `${field("form.regl.telRh", "Téléphone ajouté à la fin", inp("form.regl.telRh", { placeholder: "022 000 00 00", type: "tel", d: { regl: "1" } }), { opt: true })}${D.RESTOS.map(r => field("form.regl.adr." + r, "Adresse " + r, inp("form.regl.adr." + r, { d: { regl: "1" } }))).join("")}`)}
    ${sec("Modèles de messages", `${field("form.regl.tplK", "Message", sel("form.regl.tplK", MODELES.map(m => [m[0], m[1]]), { ph: null }))}${field("form.regl.tpl", "Texte", area("form.regl.tpl", { rows: 12, d: { regl: "1" } }), { aide: "Les mots entre accolades se remplissent tout seuls, par exemple {prenom} ou {date}." })}${s.tpl?.[g.tplK] ? `<div>${b("Reprendre le texte d'origine", "tplZero", { cls: "xs" })}</div>` : ""}`)}
    <p class="petit gris">Ces réglages (sauf le code) sont gardés sur cet appareil.</p></div><div class="pile">
    ${sec("Bloquer la tablette sur l'app", `<p>L'app se verrouille si le candidat la quitte. Pour qu'il ne puisse pas la quitter du tout, épinglez-la :</p>
      <details class="pli"${os === "android" ? " open" : ""}><summary>Tablette Android ou Samsung ${ic("bas")}</summary><div><ol style="margin:0;padding-left:22px;display:grid;gap:8px"><li>Paramètres, puis Sécurité et confidentialité, puis Autres paramètres de sécurité : activez « Épingler l'application » et « Demander le code avant de désépingler ».</li><li>Ouvrez l'app Recrutement, puis le bouton des applications récentes.</li><li>Touchez l'icône de l'app en haut de la vignette, puis « Épingler ».</li></ol></div></details>
      <details class="pli"${os === "ios" ? " open" : ""}><summary>iPad ${ic("bas")}</summary><div><ol style="margin:0;padding-left:22px;display:grid;gap:8px"><li>Réglages, puis Accessibilité, puis Accès guidé : activez-le et choisissez un code.</li><li>Dans l'app, appuyez trois fois sur le bouton du haut (ou le bouton principal), puis « Démarrer ».</li></ol></div></details>
      <details class="pli"><summary>Clavier : enlever la dictée et la traduction ${ic("bas")}</summary><div><p>Un candidat peut dicter ou traduire son texte avec le clavier. Dans les paramètres du clavier (Gboard ou Samsung), désactivez la saisie vocale, la traduction et les suggestions de mots. L'app signale aussi les textes arrivés d'un seul coup.</p></div></details>`)}
    ${sec("Découvrir l'app", `<p class="gris">Des candidats inventés pour essayer la note, les messages, le planning ou la comparaison. Rien n'est enregistré.</p><div>${S.rh.demo ? b("Quitter les exemples", "demoFin") : b("Voir avec des exemples", "demo", { ic: "oeil" })}</div>`)}
    ${sec("Application", `<p class="gris">Version ${esc(VERSION)}. Elle se met à jour toute seule quand la tablette est sur l'écran d'accueil.</p><div class="rang">${S.installe ? b("Installer sur cet appareil", "installe", { ic: "dl" }) : ""}${b("Recharger l'app", "recharge", { cls: "xs", ic: "maj" })}</div>`)}
    </div></div></main>`;
}

/* ---------- Fenêtres ---------- */
export function fenetreRH() {
  const M = S.modal, c = S.rh.list.find(x => x.id === M.id), non = b("Annuler", "ferme"), f = h => `<div class="fen" role="dialog" aria-modal="true">${h}</div>`;
  if (["refus", "suppr", "accord"].includes(M.k) && !c) return "";
  if (M.k === "refus") return f(`<h2>Refuser ${esc(nom(c))}</h2>${field("modal.motif", "Pour quelle raison ?", chips("modal.motif", D.REFUS), { groupe: true, aide: "Visible seulement ici. Le message au candidat vient ensuite, et il ne donne pas la raison." })}<div class="rang" style="justify-content:flex-end">${non}${b("Refuser", "refuse2", { cls: "plein", off: !M.motif })}</div>`);
  if (M.k === "suppr") return f(`<h2>Supprimer le dossier de ${esc(nom(c))} ?</h2><p>Les réponses, les notes et les documents seront effacés pour de bon.</p><div class="rang" style="justify-content:flex-end">${non}${b("Supprimer", "supprime2", { cls: "danger", ic: "poubelle" })}</div>`);
  if (M.k === "accord") return f(`<h2>${esc(c.answers.prenom || "Le candidat")} est d'accord ?</h2><p>Dans l'app, cette personne n'a pas donné son accord pour garder son dossier plus de 6 mois. Demandez-lui d'abord.</p><div class="rang" style="justify-content:flex-end">${non}${b("Oui, elle est d'accord", "prolonge2", { cls: "plein" })}</div>`);
  if (M.k === "docs") return f(`<h2>${M.ids.length > 1 ? "Effacer tous les documents" : "Effacer ce document"} ?</h2><p>${M.ids.length > 1 ? "Les " + M.ids.length + " fichiers seront effacés pour de bon." : "Il sera effacé pour de bon."}</p><div class="rang" style="justify-content:flex-end">${non}${b("Effacer", "docDel2", { cls: "danger", ic: "poubelle" })}</div>`);
  if (M.k === "quitter") return f(`<h2>Arrêter le test${S.draft?.answers.prenom ? " de " + esc(tidyName(S.draft.answers.prenom)) : ""} ?</h2><div style="display:grid;gap:10px">${b("Continuer le test", "ferme", { cls: "plein" })}${S.view === "cand" && S.draft?.answers.prenom && S.draft?.answers.nom ? b("Arrêter et garder ses réponses", "stopGarde") : ""}${b("Arrêter et tout effacer", "stopEfface", { cls: "danger", ic: "poubelle" })}</div>`);
  if (M.k === "retrouve") return f(`<h2>Test en cours${S.resume?.draft.answers.prenom ? " : " + esc(nom({ answers: { prenom: tidyName(S.resume.draft.answers.prenom), nom: tidyName(S.resume.draft.answers.nom) } })) : ""}</h2><p>Ce test n'a pas été terminé. Dernière réponse ${rel(isoDay(new Date(S.resume?.at || Date.now())))} à ${new Date(S.resume?.at || Date.now()).toLocaleTimeString("fr-CH", { hour: "2-digit", minute: "2-digit" })}.</p><div style="display:grid;gap:10px">${b("Reprendre le test", "reprendre", { cls: "plein" })}${b("Effacer ce test", "oublier", { cls: "danger", ic: "poubelle" })}</div>`);
  if (M.k === "apres") return f(`<h2>${esc(S.fini?.nom || "Test terminé")}</h2><p>${enAttente().some(x => x.id === S.fini?.id) ? "Le dossier est gardé sur la tablette et partira dès que la connexion revient." : "Le dossier est enregistré."}</p><div style="display:grid;gap:10px">${b("Noter l'oral maintenant", "oralFini", { cls: "plein", ic: "micro" })}${b("Plus tard, retour à l'accueil", "accueilFini")}</div>`);
  return "";
}
