/* Fiche d'un candidat : résumé, tests, réponses, essai, embauche, documents, historique */
import { S, render } from "./state.js";
import { esc, age, fmtDate, fmtDateTime, fmtShort, fmtLong, fmtDur, fmtCHF, parseNum, r1, getP, daysTo, addDays, isoDay, telIntl, telFmt, rel, DAY, plur, cap, isIso } from "./util.js";
import * as D from "./data.js";
import { ic, b, T, chips, inp, sel, area, field, fc, fi, fs, fa, coche, bandeau, kv, sec, note5, signature, val } from "./ui.js";
import { scoreOf, alertes, forces, aFaire, dups, nom, statut, isCuis, qs, juste, calcJuste, nbJustes, CHEMIN, phrase, evalPhrase, langs, langName, embList, embFaits, finEssai, restoDe, envoye, aEclaircir, creneau } from "./score.js";
import { cur, docUrl, docFailed, expireAt } from "./store.js";
import { barre, noteBloc, etStatut } from "./rh.js";
import { titreMsg } from "./messages.js";

const pays = a => (a.pays === "Autre" ? a.paysAutre || "Autre" : a.pays || "");
export const adresse = a => [a.adresse, [a.npa, a.ville].filter(Boolean).join(" "), pays(a)].filter(Boolean).join(", ") || a.commune || "";
export const nation = a => (a.nationalite === "Autre" ? a.nationaliteAutre || "Autre" : a.nationalite || "");
export const anciennete = e => e.duree || (+e.restoAns || +e.restoMois ? (+e.restoAns || 0) + " an(s) " + (+e.restoMois || 0) + " mois" : "");
const TRAJ = { "- de 15 min": "moins de 15 min", "15–30 min": "15 à 30 min", "30–45 min": "30 à 45 min", "+ de 45 min": "plus de 45 min" };
export const trajet = a => cap([TRAJ[a.trajet] || a.trajet, a.transport && String(a.transport).toLowerCase().replace("tpg", "TPG")].filter(Boolean).join(", "));
export const temps = a => { const t = Object.values(a.temps || {}).reduce((s, x) => s + (+x || 0), 0); return t || 0; };

const ONGLETS = [["resume", "Résumé"], ["tests", "Tests"], ["reponses", "Réponses"], ["essai", "Essai"], ["embauche", "Embauche"], ["documents", "Documents"], ["histo", "Historique"]];
export function vueFiche() {
  const c = cur(); if (!c) return barre("") + `<main class="page"><div class="vide"><h2>Ce dossier n'existe plus</h2><p>Il a été supprimé, ou n'est pas encore arrivé.</p>${b("Retour à la liste", "va", { d: { v: "liste" } })}</div></main>`;
  const a = c.answers, s = scoreOf(c), ag = age(a.naissance), tel = telIntl(a.tel), n = c.docs.length, nt = s.manque.filter(k => k !== "oral").length;
  const manque = s.fini ? "" : `<small>Provisoire : il reste ${[s.manque.includes("oral") && "l'oral", nt && (nt > 1 ? "2 textes" : "1 texte")].filter(Boolean).join(" et ")} à noter</small>`;
  return barre("") + `<main class="page" id="fiche">
    <div class="rang entre">${b(S.rh.last === "planning" ? "Essais" : S.rh.last === "vivier" ? "Vivier" : S.rh.last === "afaire" ? "À faire" : "Candidats", "va", { cls: "nu xs recul", ic: "g", d: { v: S.rh.last } })}${etStatut(c)}</div>
    <div class="fiche"><div style="display:grid;gap:12px"><h1>${esc(nom(c))}</h1>
      <div class="infos"><span>${ic("mallette", 18)}${esc(c.poste || "Poste à définir")}</span><span>${ic("lieu", 18)}${esc(restoDe(c) || "Restaurant à définir")}</span>${ag != null ? `<span>${ic("user", 18)}${ag} ans</span>` : ""}<span>${ic("cal", 18)}Entretien du ${fmtDate(c.createdAt)}${c.responsable ? " avec " + esc(c.responsable) : ""}</span></div></div>
      <div class="gros"><b>${s.pct}</b><span>/100</span>${manque}</div>
      <div class="rang">${tel ? `<a class="b xs" href="tel:+${tel}">${ic("tel", 18)}${esc(telFmt(tel))}</a>` : ""}${b("Écrire un message", "msg", { cls: "xs", ic: "wa", d: { id: c.id } })}${b(S.busy.pdf ? "Préparation…" : "Dossier PDF", "pdf", { cls: "xs", ic: "imprime", off: !!S.busy.pdf })}</div></div>
    ${prochaine(c)}
    <div class="onf" role="tablist">${ONGLETS.map(([k, l]) => `<button type="button" role="tab" aria-selected="${S.rh.tab === k}" class="${S.rh.tab === k ? "on" : ""}" data-a="tab" data-tab="${k}">${l}${k === "documents" && n ? ` <span class="num">${n}</span>` : ""}</button>`).join("")}</div>
    ${({ resume, tests, reponses, essai, embauche, documents, histo }[S.rh.tab] || resume)(c)}</main>`;
}

/* ---------- Prochaine étape ---------- */
function prochaine(c) {
  const T0 = aFaire(c).filter(t => !["expire", "attente"].includes(t.k)), t = T0[0], st = c.statut;
  const dec = (...l) => l.map(([x, a, cls, d]) => b(x, a, { cls: cls || "", d: { id: c.id, ...d } })).join("");
  if (!t) return st === "vivier" ? `<div class="prochain"><b>Gardé en réserve jusqu'au ${fmtDate(expireAt(c))}</b><div class="rang">${dec(["Une place se libère", "msg", "inv", { t: "place" }], ["Remettre dans les candidats", "statut", "", { v: "a_revoir" }])}</div></div>` : "";
  let act = "";
  if (t.k === "decider") act = c.essai?.resultat === "reussi" ? dec(["Engager", "statut", "inv", { v: "retenu" }], ["Vivier", "statut", "", { v: "vivier" }], ["Refuser", "refuser"]) : c.statut === "essai" ? dec(["Nouvel essai", "reessai", "inv"], ["Vivier", "statut", "", { v: "vivier" }], ["Refuser", "refuser"]) : dec(["Jour d'essai", "statut", "inv", { v: "essai" }], ["Vivier", "statut", "", { v: "vivier" }], ["Refuser", "refuser"]);
  else if (t.act.a === "oral") act = dec(["Noter l'oral", "oral", "inv"]); else if (t.act.a === "msg") act = dec(["Écrire le message", "msg", "inv", t.act.t ? { t: t.act.t } : {}]);
  else if (t.act.tab !== S.rh.tab) act = b("Ouvrir", "tab", { cls: "inv", d: { tab: t.act.tab } });
  const suite = T0.slice(1).map(x => x.txt.charAt(0).toLowerCase() + x.txt.slice(1)).join(", puis ");
  return `<div class="prochain"><div><b>${T(t.txt)}</b>${suite ? `<div class="petit" style="opacity:.8">Ensuite : ${T(suite)}</div>` : ""}</div>${act ? `<div class="rang">${act}</div>` : ""}</div>`;
}

/* ---------- Résumé ---------- */
export const barresScore = s => `<div class="bars">${s.P.map(p => `<div class="bar"><span>${p.label}</span><div class="piste">${p.noted ? `<i style="width:${(p.got / p.max * 100).toFixed(1)}%"></i>` : ""}${p.noted < p.max ? `<i class="att" style="left:${(p.got / p.max * 100).toFixed(1)}%;width:${((p.max - p.noted) / p.max * 100).toFixed(1)}%"></i>` : ""}</div><span class="v">${p.noted ? r1(p.got) : "–"}<small> / ${p.max}</small></span></div>`).join("")}</div>`;
function resume(c) {
  const a = c.answers, s = scoreOf(c), al = alertes(c), fo = forces(c), d = a.dispo, e = a.exp, o = c.oral, dp = dups(c), nt = c.notes || {}, ex = expireAt(c);
  return `<div class="cols"><div class="pile">
    ${al.length ? sec("À surveiller", `<ul class="puces">${al.map(([t, m]) => `<li><span class="et ${t} long">${ic(t === "bad" ? "x" : "alerte")}${T(m)}</span></li>`).join("")}</ul>`) : ""}
    ${fo.length ? sec("Points forts", `<ul class="puces">${fo.map(x => `<li>${ic("ok")}<span>${T(x)}</span></li>`).join("")}</ul>`) : ""}
    ${sec("Note sur 100", barresScore(s) + (s.fini ? "" : `<p class="petit gris">Les parties hachurées ne sont pas encore notées. La note provisoire est calculée sur les ${r1(s.noted)} points déjà notés.</p>`) + `<div class="rang">${b(o ? "Modifier l'oral" : "Noter l'oral", "oral", { cls: o ? "xs" : "xs plein", ic: "micro", d: { id: c.id } })}</div>`)}
    ${o ? sec("Avis du responsable", (o.reco ? `<p><span class="et ${o.reco === "Oui" ? "ok" : o.reco === "Non" ? "bad" : "warn"}">${ic(o.reco === "Oui" ? "pouce" : o.reco === "Non" ? "x" : "question")}À engager : ${esc(o.reco.toLowerCase())}</span></p>` : "") + (o.caractere.length ? `<div class="ets">${o.caractere.map(x => `<span class="et">${T(x)}</span>`).join("")}</div>` : "") + (o.commentaire ? `<p class="texte">${esc(o.commentaire)}</p>` : "")) : ""}
    </div><div class="pile">
    ${dp.length ? sec("Déjà postulé", `<div class="lg">${dp.map(x => `<button type="button" class="li" style="grid-template-columns:auto minmax(0,1fr) auto" data-a="ouvre" data-id="${esc(x.id)}">${noteBloc(x)}<span><b>${fmtDate(x.createdAt)}</b><span class="met" style="display:block">${esc([x.poste, x.resto].filter(Boolean).join(", "))}</span></span>${etStatut(x)}</button>`).join("")}</div>`) : ""}
    ${sec("L'essentiel", kv([["Disponible", esc([d.taux, creneau(d)].filter(Boolean).join(", "))], ["Jours", esc(d.jours.length === 7 ? "Tous les jours" : d.jours.join(", ")) + (d.weekend === "Non" ? " (pas le week-end)" : "")], ["Peut commencer", esc(d.libre) + (d.emploi && d.emploi !== "Non" && d.preavis && d.preavis !== "Aucun" ? "<br>Préavis : " + esc(d.preavis) : "")], ["Vacances", esc(d.vacances) + (d.vacancesDates ? "<br>" + esc(d.vacancesDates) : "")], ["Expérience", esc(anciennete(e))], ["Langues", langs(a).map(([l, v]) => esc(langName(a, l)) + ` <span class="gris">${esc(v.toLowerCase())}</span>`).join("<br>")], ["Nationalité", esc(nation(a))], ["Permis", esc(a.permis === "Nationalité suisse" ? "Pas besoin (suisse)" : a.permis)], ["Trajet", esc(trajet(a))]]))}
    ${sec("Notes internes", `${Object.entries(nt).sort((x, y) => y[0] - x[0]).filter(([, v]) => v && v.t).map(([ts, v]) => `<div><div class="petit gris">${fmtDateTime(+ts)}</div><p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(v.t)}</p></div>`).join("")}${area("form.note", { rows: 2, placeholder: "Ajouter une note pour l'équipe", "aria-label": "Nouvelle note" })}<div class="rang">${b("Ajouter", "noteAdd", { cls: "xs" })}<span class="petit gris">Restez factuel : le candidat a le droit de demander à voir son dossier.</span></div>`)}
    </div></div>
    ${sec("Décision", `<div class="chips">${D.STATUTS.map(([k, l]) => `<button type="button" class="b xs ${c.statut === k ? "plein" : ""}" data-a="${k === "refuse" ? "refuser" : "statut"}" data-id="${esc(c.id)}" data-v="${k}" aria-pressed="${c.statut === k}">${T(l)}</button>`).join("")}</div>${c.statut === "refuse" && c.motifRefus ? `<p>Motif : <b>${esc(c.motifRefus)}</b></p>` : ""}
      <p class="petit gris">${ex ? `Ce dossier sera supprimé automatiquement le <b>${fmtDate(ex)}</b>.` : "Dossier d'une personne engagée : il n'est pas supprimé automatiquement."}</p>${ex ? `<div class="rang">${b("Garder 6 mois de plus", "prolonge", { cls: "xs", d: { id: c.id } })}${b("Supprimer le dossier", "supprime", { cls: "xs danger", ic: "poubelle", d: { id: c.id } })}</div>` : `<div class="rang">${b("Supprimer le dossier", "supprime", { cls: "xs danger", ic: "poubelle", d: { id: c.id } })}</div>`}`)}`;
}

/* ---------- Tests ---------- */
const BFR = [["0", "Vide ou incompréhensible"], ["1", "Très difficile à lire"], ["2", "On comprend, beaucoup de fautes"], ["3", "Clair, quelques fautes"], ["4", "Clair, presque sans faute"]];
const BEN = [["0", "Pas en anglais"], ["1", "Quelques mots"], ["2", "On devine le sens"], ["3", "On comprend, avec des fautes"], ["4", "Clair"], ["5", "Très bon anglais"]];
const bareme = (k, B, cv) => `<div class="bareme" role="group">${B.map(([v, l]) => `<button type="button" class="${cv != null && +cv === +v ? "on" : ""}" aria-pressed="${cv != null && +cv === +v}" data-a="noteTexte" data-k="${k}" data-v="${v}"><b>${v}</b><span>${l}</span></button>`).join("")}</div>`;
const lig = (ok, q, r) => `<div><span class="mk ${ok ? "y" : "n"}">${ic(ok ? "ok" : "x")}</span><div><b style="font-weight:600">${T(q)}</b><div class="gris">${r}</div></div></div>`;
const pli = (t, res, html, ouvert) => `<details class="pli"${ouvert ? " open" : ""} data-garde-ouvert="1"><summary><span>${t}</span><span class="rang" style="gap:8px;flex-wrap:nowrap"><span class="num">${res}</span>${ic("bas")}</span></summary><div>${html}</div></details>`;
const qcm = (a, k) => `<div class="rep">${qs(a, k).map((q, i) => { const v = getP(a, CHEMIN[k] + "." + i), ok = juste(a, k, i); return lig(ok, q.q, (q.o[v] != null ? T(q.o[v]) : "Pas de réponse") + (ok ? "" : `<br>Attendu : <b>${T(q.o[q.a])}</b>`)); }).join("")}</div>`;
function tests(c) {
  const a = c.answers, m = c.manual || {}, p = evalPhrase(a), cu = isCuis(c), ph = phrase(a), tps = k => (a.temps?.[k] ? " en " + fmtDur(+a.temps[k]) : k === "calc" && a.calc.end > a.calc.start ? " en " + fmtDur(Math.round((a.calc.end - a.calc.start) / 1000)) : "");
  const jet = k => (a.dictee?.[k] || (typeof a.dictee === "string" && a.dictee.includes(k)) ? bandeau("a", "Une partie de ce texte est arrivée d'un seul coup (dictée ou clavier). À vérifier à l'oral.", "micro") : "");
  const an = m.frText != null && m.fr1 == null && m.fr2 == null;
  return `<div class="cols"><div class="pile">
    ${sec("Présentation en français", `<p class="texte">${esc(a.fr.t2 || "Rien écrit")}</p>${jet("fr2")}${an ? `<p class="petit gris">Noté avec l'ancienne version : ${esc(m.frText)} sur 8 pour les deux textes.</p>` : ""}${bareme("fr2", BFR, m.fr2)}`, m.fr2 != null || an ? `<span class="et ok">${ic("ok")}Noté</span>` : `<span class="et bad">À noter</span>`)}
    ${sec("Texte en anglais", `<p class="texte">${esc(a.en.t1 || "Rien écrit : 0 point")}</p>${jet("en")}${String(a.en.t1 || "").trim() ? bareme("enText", BEN, m.enText) : ""}`, !String(a.en.t1 || "").trim() ? "" : m.enText != null ? `<span class="et ok">${ic("ok")}Noté</span>` : `<span class="et bad">À noter</span>`)}
    </div><div class="pile">
    ${sec("Phrase à corriger", `<p class="petit gris">À corriger : ${esc(ph.f)}</p><p class="texte">${p.vide ? "Rien écrit" : esc(a.fr.t1)}</p>
      <p>${p.vide ? "" : `<b>${p.corr} ${p.corr > 1 ? "fautes corrigées" : "faute corrigée"} sur ${p.n}</b>${p.extra ? ", " + plur(p.extra, "nouvelle faute", "nouvelles fautes") : ""}.`} <span class="gris">Attendu : ${esc(ph.ok[0])}</span></p>
      ${an ? "" : `<p class="petit gris">Notée automatiquement, mot à mot. Vous pouvez changer la note :</p><div class="chips s">${[0, 1, 2, 3, 4].map(n => `<button type="button" class="b xs ${+(m.fr1 ?? p.note) === n ? "plein" : ""}" data-a="noteTexte" data-k="fr1" data-v="${n}">${n}</button>`).join("")}</div>`}`)}
    ${Object.keys(a.autres).length || Object.keys(a.autresNon).length ? sec("Autres langues", `<p class="petit gris">Phrase à traduire : « Bonjour, bienvenue chez Chic Chicken. Qu'est-ce que je vous sers ? Sur place ou à emporter ? »</p>${[...new Set([...Object.keys(a.autres), ...Object.keys(a.autresNon)])].map(l => `<div style="display:grid;gap:6px"><h3>${esc(cap(langName(a, l)))} <span class="gris" style="font-weight:500">${esc(String(a.langues[l] || "").toLowerCase())}${c.oral?.langues?.[l] ? ", oral " + esc(c.oral.langues[l]) + " sur 5" : ""}</span></h3><p class="texte" dir="auto">${a.autresNon[l] ? "La parle, mais ne l'écrit pas." : esc(a.autres[l])}</p></div>`).join("")}`) : ""}
    </div></div>
    ${sec("Questions, réponse par réponse", `<div>${cu ? pli("Cuisine et hygiène" + tps("cuis"), nbJustes(a, "cuis") + " / 8", qcm(a, "cuis")) : pli("Calcul à la caisse" + tps("calc"), nbJustes(a, "calc") + " / 8", `<div class="rep">${qs(a, "calc").map((q, i) => { const v = parseNum(a.calc.a[i]), ok = calcJuste(a, i); return lig(ok, D.calcText(q), (v == null ? "Pas de réponse" : "Réponse : " + fmtCHF(v)) + (ok ? "" : `<br>Attendu : <b>${fmtCHF(q.a)}</b>`)); }).join("")}</div>`)}
      ${pli("Situations et hygiène" + tps("situ"), nbJustes(a, "situ") + " / 6", qcm(a, "situ"))}${pli("Français" + tps("fr"), nbJustes(a, "fr") + " / 5", qcm(a, "fr"))}${pli("Anglais" + tps("en"), nbJustes(a, "en") + " / 5", qcm(a, "en"))}</div>`)}`;
}

/* ---------- Réponses ---------- */
function reponses(c) {
  const a = c.answers, d = a.dispo, e = a.exp, r = a.regles, m = a.motiv, ag = age(a.naissance), oui = (k, k2, t) => esc(r[k] || "") + (r[k] === "Oui" ? "<br>" + t + " : " + esc(String(r[k2] || "—").toLowerCase()) : ""), to = temps(a);
  return `<div class="cols"><div class="pile">
    ${sec("Identité", kv([["Date de naissance", a.naissance ? fmtDate(a.naissance) + (ag != null ? " (" + ag + " ans)" : "") : ""], ["Sexe", esc(a.sexe)], ["Nationalité", esc(nation(a))], ["Permis", esc(a.permis)], ["Numéro AVS", a.avs ? `<span class="num">${esc(a.avs)}</span>` : a.avsPlusTard ? "Pas donné, à demander" : undefined], ["Adresse", esc(adresse(a))], ["Téléphone", `<span class="num">${esc(a.tel)}</span>`], ["E-mail", esc(a.email)], ["Trajet", esc(trajet(a))]]))}
    ${sec("Disponibilités", kv([["Taux souhaité", esc(d.taux)], ["Jours", esc(d.jours.join(", "))], ["Créneaux", esc(cap(creneau(d)))], ["Week-end", esc(d.weekend)], ["Emploi actuel", esc(d.emploi)], ["Préavis", d.preavis ? esc(d.preavis) : undefined], ["Garde l'autre emploi", d.parallele ? esc(d.parallele) : undefined], ["Peut commencer", esc(d.libre)], ["Vacances", esc(d.vacances) + (d.vacancesDates ? "<br>" + esc(d.vacancesDates) : "")], ["Contraintes", d.contraintes ? esc(d.contraintes) : undefined]]))}
    </div><div class="pile">
    ${sec("Expérience", kv([["En restauration", esc(anciennete(e))], ["Fast-food", esc(e.fastfood)], ["Caisse", esc(e.caisse)], ["Cuisine", esc(e.cuisine)], ["Dernier employeur", esc(e.employeur)], ["Poste", esc(e.poste)], ["Raison du départ", esc(e.depart)], ["Formation d'hygiène", esc(e.haccp)], ["Référence", e.reference ? esc(e.reference) + (e.refAccord ? "<br>Accord pour appeler : " + esc(e.refAccord.toLowerCase()) : "") : ""]]))}
    ${sec("Tenue et hygiène", kv([["Barbe", a.sexe === "Homme" ? oui("barbe", "barbeAction", "Rasée ou couverte") : undefined], ["Piercings visibles", oui("piercing", "piercingOk", "Les enlève")], ["Tatouages visibles", oui("tatouage", "tatouageOk", "Les couvre")], ["Cheveux longs", oui("cheveux", "cheveuxOk", "Les attache")], ["Uniforme et casquette", T(r.uniforme)], ["Ongles courts", T(r.ongles)], ["Pas de bijoux", T(r.bijoux)]]))}
    ${sec("Motivation", kv([["Pense rester", esc(m.duree)], ["A connu l'offre par", esc(m.source) + (m.recoPar ? "<br>" + esc(m.recoPar) : "")], ["Compte le plus", esc(m.important)], ["Produit préféré", esc(m.produit)], ["Sa question", esc(m.question)]]))}
    ${sec("Accords et signature", kv([["Données personnelles", a.consent ? "Accepté le " + fmtDate(a.consentAt || c.createdAt) : "Pas d'accord enregistré"], ["Être recontacté", a.consentVivier ? "Oui" : "Non"], ["Réponses exactes", a.attest ? "Certifié" : "Non signé"], ["Temps du test", to ? fmtDur(to) : a.consentAt && c.createdAt > a.consentAt ? fmtDur(Math.round((c.createdAt - a.consentAt) / 1000)) : ""], ["App quittée", a.sorties.length ? a.sorties.length + " fois (" + a.sorties.map(x => fmtDur(x.s)).join(", ") + ")" : "Jamais"], ["Repris sans code", a.reprises.length ? a.reprises.length + " fois, hors connexion" : undefined], ["Test arrêté avant la fin", a.incomplet ? "À l'étape « " + esc(a.incomplet) + " »" : undefined]]) + signature(a.signature))}
    </div></div>`;
}

/* ---------- Essai ---------- */
const H = [...Array(33)].map((_, i) => { const m = 7 * 60 + i * 30; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); });
export function formEssai(c, neuf) {
  if (!neuf && S.form.essai?.id === c.id) return; const e = (!neuf && c.essai) || {};
  S.form.essai = { id: c.id, date: e.date || "", debut: e.debut || c.essai?.debut || "11:00", fin: e.fin || c.essai?.fin || "15:00", resto: e.resto || c.essai?.resto || restoDe(c) || "", responsable: e.responsable || c.essai?.responsable || c.responsable || "", note: e.note || "" };
}
function permisInfo(c) {
  const a = c.answers, p = a.permis;
  if (p === "Aucun permis") return D.UE_AELE.includes(a.nationalite) ? "Citoyen·ne de l'UE/AELE sans permis suisse : pour un emploi de 3 mois au maximum, l'annonce en ligne doit être faite au plus tard la veille du premier jour. Au-delà, il faut une autorisation." : "Sans autorisation de travail, cette personne ne peut pas travailler, même pour un essai.";
  if (["Demande en cours", "Permis N", "Permis F", "Permis S", "Permis L"].includes(p)) return p + " : vérifiez avant l'essai que la personne a le droit de travailler, et s'il faut l'annoncer."; return "";
}
function essai(c) {
  formEssai(c); const e = c.essai, f = "form.essai.", x = S.form.essai, n = e ? daysTo(e.date) : null, passe = n != null && n <= 0, pi = permisInfo(c), a = c.answers, ref = c.ref || {};
  const modif = !e || ["date", "debut", "fin", "resto", "responsable", "note"].some(k => String(x[k] || "") !== String(e[k] || ""));
  const res = e?.resultat || "prevu", cr = D.BILAN.slice(); cr.splice(2, 0, D.BILAN_POSTE[c.poste] || D.BILAN_POSTE.defaut);
  const conflit = x.date ? S.rh.list.filter(y => y.id !== c.id && y.essai?.date === x.date && y.essai.resto === x.resto && (y.essai.resultat || "prevu") === "prevu") : [];
  return `<div class="cols"><div class="pile">
    ${sec(e ? "Jour d'essai" : "Planifier le jour d'essai", `<div class="g2" style="gap:16px">${fi(f + "date", "Date", { type: "date", d: { rr: "1" } })}${fs(f + "resto", "Restaurant", D.RESTOS)}${fs(f + "debut", "De", H.includes(x.debut) ? H : [x.debut, ...H], { ph: null })}${fs(f + "fin", "À", H.includes(x.fin) ? H : [x.fin, ...H], { ph: null })}</div>
      ${fi(f + "responsable", "Demander sur place")}${fi(f + "note", "Remarque pour le candidat", { placeholder: "Entrée par l'arrière, demander Sarah…" }, { opt: true })}
      ${x.date && dayPasse(x.date) && !e ? bandeau("a", "Cette date est déjà passée.", "alerte") : ""}${conflit.length ? bandeau("g", "Le même jour à " + esc(x.resto) + " : " + conflit.map(y => esc(nom(y)) + " (" + esc(y.essai.debut || "") + ")").join(", ") + ".", "users") : ""}
      <div class="rang">${b(e ? "Enregistrer les changements" : "Planifier l'essai", "essaiSave", { cls: modif ? "plein" : "", off: !modif })}${e ? b("Annuler l'essai", "essaiDel", { cls: "danger", d: { id: c.id } }) : ""}</div>
      ${e && !modif && res === "prevu" && n >= 0 ? `<div class="rang">${b(envoye(c, "essai", e.planAt || 0) ? "Renvoyer la convocation" : "Envoyer la convocation", "msg", { cls: envoye(c, "essai", e.planAt || 0) ? "xs" : "xs plein", ic: "envoi", d: { id: c.id, t: "essai" } })}${b("Mettre dans mon agenda", "ics", { cls: "xs", ic: "calplus" })}</div>` : ""}`, e ? `<span class="et ${res === "reussi" ? "ok" : res === "prevu" ? "essai" : "bad"}">${cap(rel(e.date))}, ${esc(D.RESULTATS.find(r => r[0] === res)?.[1].toLowerCase())}</span>` : "")}
    ${sec("Avant l'essai", `${pi ? bandeau("a", pi + (/annonce en ligne|l'annoncer/.test(pi) ? ` <a href="https://www.sem.admin.ch/sem/fr/home/themen/fza_schweiz-eu-efta/meldeverfahren.html" target="_blank" rel="noopener noreferrer">Annonce en ligne (SEM)</a>` : ""), "alerte") : ""}
      ${e ? coche("c.essai.verif.permis", "Permis ou pièce d'identité vu et valable") + (pi ? coche("c.essai.verif.annonce", "Annonce ou autorisation en ordre") : "") : ""}
      <p class="petit gris">Si la personne travaille vraiment pendant l'essai, ces heures se paient et l'entreprise doit l'assurer contre les accidents.</p>`)}
    </div><div class="pile">
    ${e && passe ? sec("Bilan de l'essai", `${field("c.essai.resultat", "Comment ça s'est passé ?", chips("c.essai.resultat", D.RESULTATS.filter(r => r[0] !== "prevu")), { groupe: true })}
      ${res === "absent" ? "" : `<div>${cr.map(([k, l, h]) => note5("c.essai.bilan." + k, l, h)).join("")}</div>${fc("c.essai.bilan.avisEquipe", "L'équipe veut continuer avec cette personne ?", ["Oui", "Peut-être", "Non"])}
      <div style="max-width:200px">${fi("c.essai.bilan.heures", "Heures travaillées", { inputmode: "decimal", placeholder: "4" })}</div>`}${fa("c.essai.bilan.commentaire", "Commentaire", { rows: 3 }, { opt: true })}`, `<span class="petit gris">Enregistré au fur et à mesure</span>`) : ""}
    ${a.exp.reference ? sec("Appel de référence", `<p><b>${esc(a.exp.reference)}</b></p>${a.exp.refAccord === "Oui" ? "" : bandeau("a", a.exp.refAccord === "Non" ? "Le candidat ne veut pas que cette personne soit appelée." : "Demandez d'abord l'accord du candidat.", "alerte")}
      ${a.exp.refAccord === "Non" ? "" : `${fi("c.ref.qui", "Personne jointe", { placeholder: "Nom, fonction" })}${fi("c.ref.quoi", "Poste occupé et durée", { placeholder: "Équipier, 8 mois" })}${fc("c.ref.ponctuel", "À l'heure ?", ["Toujours", "En général", "Souvent en retard"])}${fc("c.ref.equipe", "Avec l'équipe et les clients ?", ["Très bien", "Correct", "Difficile"])}${fc("c.ref.reprendre", "Vous l'engageriez de nouveau ?", ["Oui", "Avec réserve", "Non"])}${fa("c.ref.commentaire", "Ce qui a été dit", { rows: 3 }, { opt: true })}<p class="petit gris">Posez seulement des questions sur le travail.</p>`}`, ref.reprendre ? `<span class="et ${ref.reprendre === "Oui" ? "ok" : ref.reprendre === "Non" ? "bad" : "warn"}">Le reprendrait : ${esc(ref.reprendre.toLowerCase())}</span>` : "") : ""}
    </div></div>`;
}
const dayPasse = d => daysTo(d) < 0;

/* ---------- Embauche ---------- */
function embauche(c) {
  if (c.statut !== "retenu") return `<div class="vide"><h2>Pas encore engagé·e</h2><p>Quand vous engagez cette personne, vous trouvez ici la checklist, les dates importantes et la fiche d'engagement à imprimer.</p>${b("Engager " + esc(c.answers.prenom || "cette personne"), "statut", { cls: "plein", d: { id: c.id, v: "retenu" } })}</div>`;
  const em = c.embauche || {}, L = embList(c), f = embFaits(c), fin = finEssai(em), etr = c.answers.permis !== "Nationalité suisse", p = "c.embauche.", sal = parseNum(em.salaire), nf = daysTo(fin);
  return `<div class="cols"><div class="pile">
    ${sec("Contrat", `<div class="g2" style="gap:16px">${fi(p + "debut", "Premier jour", { type: "date" })}${field(p + "resto", "Restaurant", sel(p + "resto", D.RESTOS))}${fi(p + "taux", "Taux et contrat", { placeholder: "80 %, durée indéterminée" })}${fi(p + "salaire", "Salaire horaire brut", { inputmode: "decimal", placeholder: "CHF" })}</div>
      ${sal != null && sal < 24.73 && (em.debut || "") >= "2027-01-01" && em.debut < "2028-01-01" ? bandeau("r", "Sous le salaire minimum genevois de 2027 : 24.73 CHF de l'heure.", "alerte") : ""}
      ${fc(p + "essaiDuree", "Temps d'essai", D.ESSAI_DUREES, { aide: "Sans accord écrit, la convention de la restauration prévoit 14 jours. Jusqu'à 3 mois si c'est dans le contrat." })}
      ${fin ? `<p><b>Dernier jour du temps d'essai : ${fmtLong(fin)}</b> <span class="gris">(${esc(em.essaiDuree || "14 jours")})</span></p>` + (nf != null && nf <= 5 ? coche(p + "essaiFini", "Point fait avec la personne") : "") : ""}
      ${etr ? `<div style="max-width:260px">${fi(p + "permisFin", "Permis valable jusqu'au", { type: "date" })}</div>` : ""}`)}
    ${em.debut ? sec("Suivi après l'embauche", `<div class="lg">${D.SUIVI.map(([k, l, j]) => { const d = addDays(em.debut, j), x = c.suivi?.[k]; return `<div style="padding:12px 0;border-bottom:1px solid var(--ligne);display:grid;gap:9px"><div class="rang entre"><b>${l}</b><span class="gris petit">${fmtShort(d)}</span></div>${daysTo(d) > 7 && !x ? "" : chips("c.suivi." + k + ".avis", ["Très bien", "Bien", "À surveiller", "Parti·e"], { cls: "s" }) + inp("c.suivi." + k + ".note", { placeholder: "Remarque", "aria-label": "Remarque " + l })}</div>`; }).join("")}</div>`) : ""}
    </div><div class="pile">
    ${sec("Checklist", `<div style="display:grid;gap:8px">${L.map(([k, l, docs]) => coche(p + "items." + k, T(l) + (docs && c.docs.some(d => docs.includes(d.label)) ? ` <span class="et ok" style="margin-left:4px">document joint</span>` : "") + (k === "avs" && c.answers.avs ? ` <span class="gris num">${esc(c.answers.avs)}</span>` : ""))).join("")}</div>`, `<span class="et ${f === L.length ? "ok" : "warn"} num">${f} sur ${L.length}</span>`)}
    ${sec("Fiche d'engagement", `<p class="petit gris">Pour la comptabilité ou la fiduciaire. Ces questions se posent seulement maintenant, une fois la personne engagée.</p>
      ${fc(p + "etatCivil", "État civil", D.ETAT_CIVIL)}<div class="g2" style="gap:16px">${fi(p + "enfants", "Enfants à charge", { inputmode: "numeric", placeholder: "0" })}${fi(p + "urgence", "Personne à prévenir en cas d'urgence", { placeholder: "Nom, téléphone" })}</div>
      <div class="rang">${b(S.busy.fiche ? "Préparation…" : "Imprimer la fiche d'engagement", "ficheEng", { ic: "imprime", cls: "plein", off: !!S.busy.fiche })}</div><p class="petit gris">L'IBAN se remplit à la main sur la feuille : il n'est pas enregistré dans l'app.</p>`)}
    </div></div>`;
}

/* ---------- Documents ---------- */
function documents(c) {
  return sec("Documents", `<div class="rang" style="align-items:end"><div style="min-width:240px;flex:0 1 320px">${field("form.docType", "Type de document", sel("form.docType", D.DOC_TYPES, { ph: null }))}</div>
    <label class="b plein" style="${S.busy.doc ? "opacity:.5;pointer-events:none" : ""}">${ic("photo")}${S.busy.doc ? "Envoi en cours…" : "Prendre une photo ou choisir un fichier"}<input class="sr" type="file" accept="image/*,application/pdf" multiple data-fichier="1"${S.busy.doc ? " disabled" : ""}></label></div>
    <p class="petit gris">Photo ou PDF de 5 Mo au maximum.</p>
    ${c.docs.length ? `<div class="docs">${c.docs.map(d => { const img = d.ct.startsWith("image/"), u = img ? docUrl(d.id) : ""; return `<div class="docu"><button type="button" class="vue" data-a="docVoir" data-id="${esc(d.id)}" aria-label="Ouvrir ${esc(d.label)}">${img ? (u ? `<img src="${u}" alt="">` : docFailed(d.id) ? "Réessayer" : "Chargement…") : `<span style="display:grid;justify-items:center;gap:8px">${ic("doc", 40)}PDF</span>`}</button><div class="bas"><span><b>${T(d.label)}</b><span class="gris">${fmtDate(d.date)}</span></span>${b("", "docDel", { cls: "carre nu xs", ic: "poubelle", lab: "Effacer " + d.label, d: { id: d.id } })}</div></div>`; }).join("")}</div>
      ${["refuse"].includes(c.statut) ? `<div>${b("Effacer tous les documents", "docDelTous", { cls: "danger xs", ic: "poubelle" })}</div>` : ""}` : `<div class="vide" style="border-bottom:0"><p>Pas encore de document. Prenez en photo le CV, le permis ou un certificat de travail.</p></div>`}`);
}

/* ---------- Historique ---------- */
function histo(c) {
  const h = [...Object.entries(c.hist || {}).map(([t, x]) => [+t, typeof x === "string" ? x : ""]), [c.createdAt, "Test terminé sur la tablette"], ...(c.oral?.date && !Object.values(c.hist || {}).some(x => /oral/i.test(String(x))) ? [[c.oral.date, "Entretien oral noté"]] : [])].filter(x => x[0] && x[1]).sort((x, y) => y[0] - x[0]);
  return sec("Historique", `<div class="lg">${h.map(([t, x]) => `<div class="li" style="grid-template-columns:minmax(120px,170px) minmax(0,1fr)"><span class="gris num">${fmtDateTime(t)}</span><span style="font-weight:600">${T(x)}</span></div>`).join("")}</div>`);
}

/* ---------- Évaluation orale ---------- */
export function vueOral() {
  const c = cur(); if (!c || !S.oral) return vueFiche(); const a = c.answers, pts = aEclaircir(c), L = langs(a).filter(([l]) => l !== "Français"), cu = isCuis(c), nb = D.ORAL.filter(([k]) => S.oral[k]).length;
  return `<header class="barre"><div class="in"><b style="flex:1;font-size:17px">Entretien oral : ${esc(nom(c))}</b>${b("Fermer", "oralFerme", { cls: "xs nu" })}</div></header>
  <main class="page" style="max-width:860px" id="oral"><p class="gris">Gardez l'écran vers vous : le candidat ne doit pas voir ces notes.</p>
    ${pts.length ? sec("À éclaircir avec " + esc(a.prenom || "le candidat"), `<ul class="puces">${pts.map(p => `<li>${ic("question")}<span>${T(p)}</span></li>`).join("")}</ul>`) : ""}
    ${sec("À demander à voix haute", `<ul class="puces">${["Présentez-vous en quelques phrases.", cu ? "Racontez un service où tout est allé de travers. Qu'avez-vous fait ?" : "Racontez une fois où un client était mécontent. Qu'avez-vous fait ?", "Pourquoi Chic Chicken, et pas un autre restaurant ?", cu ? "Le ticket arrive : 3 burgers et 2 frites. Expliquez dans quel ordre vous travaillez." : "Jeu de rôle : « Bonjour, un menu burger, on mange sur place. » Prenez la commande et encaissez."].map(x => `<li>${ic("micro")}<span>${x}</span></li>`).join("")}</ul>`)}
    ${sec("Notes de 1 à 5", `<div>${D.ORAL.map(([k, l, h]) => note5("oral." + k, l, h)).join("")}</div>`, `<span class="gris num">${nb} sur ${D.ORAL.length}</span>`)}
    ${L.length ? sec("Langues à l'oral", `<p class="gris">Demandez de se présenter et d'accueillir un client dans chaque langue.</p><div>${L.map(([l, v]) => note5("oral.langues." + l, cap(langName(a, l)), "Niveau déclaré : " + v.toLowerCase())).join("")}</div>`) : ""}
    ${fc("oral.arrivee", "La personne est arrivée…", D.ARRIVEE.map(x => x[0]))}
    ${fc("oral.caractere", "Son caractère", D.CARACTERE, { multi: true, aide: "Plusieurs choix possibles." })}
    ${fc("oral.reco", "Faut-il l'engager ?", ["Oui", "Peut-être", "Non"])}
    ${fa("oral.commentaire", "Commentaire", { rows: 4 }, { opt: true })}
    ${S.errs?.oral ? bandeau("r", S.errs.oral, "alerte") : ""}</main>
  <footer class="pied"><div class="in" style="max-width:804px"><span class="petit gris">Gardé sur cette tablette tant que ce n'est pas enregistré.</span>${b(S.busy.oral ? "Enregistrement…" : "Enregistrer", "oralSave", { cls: "rouge", off: !!S.busy.oral })}</div></footer>`;
}
export { isIso, val, titreMsg, statut, DAY, isoDay, render };
