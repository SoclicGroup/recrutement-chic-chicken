/* Messages prêts à envoyer au candidat (WhatsApp, SMS, e-mail). Rien ne part tout seul. */
import { S, render, toast } from "./state.js";
import { esc, fmtLong, telIntl, mailOk, daysTo, telFmt, cap } from "./util.js";
import { RESTO_ADR } from "./data.js";
import { ic, b, T, field, sel, area, bandeau } from "./ui.js";
import { cur, patch, byId } from "./store.js";
import { nom, restoDe, embFaits } from "./score.js";

export const MODELES = [
  ["essai", "Convocation au jour d'essai", `Bonjour {prenom},

Merci pour votre entretien chez Chic Chicken. Nous vous proposons un jour d'essai :

{date}, de {debut} à {fin}
Chic Chicken {resto}, {adresse}
Sur place, demandez {responsable}.

{remarque}Prenez votre permis ou votre pièce d'identité. Venez avec un pantalon long et des chaussures fermées qui ne glissent pas.

Pouvez-vous nous confirmer que vous venez ?

À bientôt,
Chic Chicken`],
  ["rappel", "Rappel du jour d'essai", `Bonjour {prenom},

Petit rappel : votre jour d'essai chez Chic Chicken est {quand}, à {debut}.
{resto}, {adresse}

Si vous avez un empêchement, prévenez-nous dès que possible.

À bientôt,
Chic Chicken`],
  ["joindre", "Je n'arrive pas à vous joindre", `Bonjour {prenom},

J'ai essayé de vous appeler au sujet de votre candidature chez Chic Chicken. Quand pouvons-nous nous parler ?

Merci et à bientôt,
{moi}Chic Chicken`],
  ["embauche", "Bonne nouvelle : vous êtes engagé·e", `Bonjour {prenom},

Bonne nouvelle : nous aimerions vous engager chez Chic Chicken{chezResto}.{debutPrevu}

Pour préparer le contrat, apportez-nous s'il vous plaît :
- votre permis de séjour ou votre pièce d'identité
- votre carte d'assurance maladie ou AVS
- vos coordonnées bancaires (IBAN)

Appelez-nous si vous avez une question.

Bienvenue dans l'équipe,
Chic Chicken`],
  ["document", "Il manque un document", `Bonjour {prenom},

Pour avancer avec votre dossier chez Chic Chicken, il nous manque encore : {manque}.

Pouvez-vous nous l'apporter au restaurant ces prochains jours ?

Merci et à bientôt,
Chic Chicken`],
  ["vivier", "Pas de place maintenant (vivier)", `Bonjour {prenom},

Merci d'être venu·e nous rencontrer. Nous n'avons pas de place à vous proposer tout de suite, mais votre profil nous intéresse.

{accord}

Bonne suite et à bientôt,
Chic Chicken`],
  ["place", "Une place se libère", `Bonjour {prenom},

Vous étiez venu·e à un entretien chez Chic Chicken. Une place se libère : {poste}{chezResto}.

Êtes-vous toujours intéressé·e ? Si oui, quand pouvons-nous nous appeler ?

À bientôt,
Chic Chicken`],
  ["refus", "Réponse négative", `Bonjour {prenom},

Merci d'avoir pris le temps de venir nous rencontrer et de passer nos tests.

Nous n'allons pas donner suite à votre candidature. Ce n'est jamais une réponse agréable à recevoir, et nous vous souhaitons de trouver vite une place qui vous convient.

Meilleures salutations,
Chic Chicken`]
];
export const titreMsg = k => (MODELES.find(m => m[0] === k) || [])[1] || "Message";
const adr = r => S.set.restos?.[r]?.adr || RESTO_ADR[r] || "";

export function texte(c, k) {
  const m = MODELES.find(x => x[0] === k); if (!m) return ""; const e = c.essai || {}, r = k === "essai" || k === "rappel" ? e.resto || restoDe(c) : restoDe(c), n = daysTo(e.date), em = c.embauche || {}, a = c.answers;
  const v = {
    prenom: a.prenom || "", nom: a.nom || "", poste: (c.poste || "").toLowerCase(), date: cap(fmtLong(e.date)) || "[date]", quand: n === 0 ? "aujourd'hui" : n === 1 ? "demain" : fmtLong(e.date) || "[date]", debut: e.debut || "[heure]", fin: e.fin || "[heure]",
    resto: r || "[restaurant]", adresse: adr(r) || "[adresse]", chezResto: r ? " " + r : "", responsable: e.responsable || c.responsable || "le responsable", remarque: e.note ? e.note.trim().replace(/[^.!?]$/, "$&.") + "\n\n" : "",
    debutPrevu: em.debut ? "\nPremier jour prévu : " + fmtLong(em.debut) + "." : "", moi: c.responsable ? c.responsable + "\n" : "", manque: manque(c),
    accord: a.consentVivier || c.accordGarde ? "Comme vous nous l'avez permis, nous gardons votre dossier et nous vous recontactons dès qu'une place se libère." : "Êtes-vous d'accord que nous gardions votre dossier 6 mois de plus pour vous recontacter dès qu'une place se libère ?"
  };
  let t = String(S.set.tpl?.[k] || m[2]).replace(/\{(\w+)\}/g, (x, y) => (y in v ? v[y] : x)).replace(/\n{3,}/g, "\n\n").trim();
  if (S.set.telRh) t += "\n" + S.set.telRh; return t;
}
function manque(c) {
  const L = [], d = l => c.docs.some(x => x.label === l), it = c.embauche?.items || {};
  if (!d("Permis / pièce d'identité") && !it.permis) L.push("une copie de votre permis ou pièce d'identité"); if (!it.avs && !c.answers.avs) L.push("votre numéro AVS"); if (c.statut === "retenu" && !it.iban) L.push("vos coordonnées bancaires (IBAN)");
  return L.length ? (L.length > 1 ? L.slice(0, -1).join(", ") + " et " + L.at(-1) : L[0]) : "[document]";
}
/* Modèle proposé selon la situation */
export function conseil(c) {
  if (c.statut === "refuse") return "refus"; if (c.statut === "vivier") return "vivier"; if (c.statut === "retenu") return embFaits(c) ? "document" : "embauche";
  if (c.essai && (c.essai.resultat || "prevu") === "prevu" && daysTo(c.essai.date) >= 0) return Object.values(c.msg || {}).some(m => m?.t === "essai") ? "rappel" : "essai"; return "joindre";
}
export function ouvre(id, k) { const c = byId(id); if (!c) return; const t = k || conseil(c); S.modal = { k: "msg", id, t, txt: texte(c, t) }; S.errs = null; render(); }
export function changeModele(k) { const c = byId(S.modal?.id); if (c) { S.modal.t = k; S.modal.txt = texte(c, k); render(); } }

export function fenetre() {
  const M = S.modal, c = byId(M.id); if (!c) return ""; const tel = telIntl(c.answers.tel), mail = mailOk(c.answers.email) ? c.answers.email.trim() : "", txt = M.txt || "", trou = /\[(date|heure|restaurant|adresse|document)\]/.test(txt), u = encodeURIComponent(txt);
  const lien = (via, href, i, l) => `<a class="b plein" href="${esc(href)}" target="_blank" rel="noopener noreferrer" data-a="msgEnvoi" data-via="${via}">${ic(i)}${l}</a>`;
  return `<div class="fen" role="dialog" aria-modal="true" aria-label="Message à ${esc(nom(c))}"><div class="haut"><div><h2>Écrire à ${esc(c.answers.prenom || nom(c))}</h2><p class="gris num">${esc(tel ? telFmt(tel) : c.answers.tel || "Pas de téléphone")}${mail ? ", " + esc(mail) : ""}</p></div>${b("", "ferme", { cls: "carre nu", ic: "x", lab: "Fermer" })}</div>
    ${field("modal.t", "Message", sel("modal.t", MODELES.map(m => [m[0], m[1]]), { ph: null }))}
    ${field("modal.txt", "Texte (vous pouvez le changer)", area("modal.txt", { rows: 13, d: { live: "1" } }))}
    ${trou ? bandeau("a", "Complétez les parties entre crochets avant d'envoyer.", "crayon") : ""}
    <div class="rang">${tel ? lien("WhatsApp", "https://wa.me/" + tel + "?text=" + u, "wa", "WhatsApp") + lien("SMS", "sms:+" + tel + "?&body=" + u, "sms", "SMS") : ""}${mail ? lien("e-mail", "mailto:" + mail + "?subject=" + encodeURIComponent("Votre candidature chez Chic Chicken") + "&body=" + u, "mail", "E-mail") : ""}${b("Copier", "msgCopie", { ic: "copie" })}</div>
    <p class="petit gris">Le message s'ouvre dans l'application choisie : c'est vous qui l'envoyez.</p></div>`;
}
export async function note(via) {
  const M = S.modal; if (!M) return; const id = M.id, k = M.t;
  if (via === "copie") { try { await navigator.clipboard.writeText(M.txt); toast("Message copié"); } catch (e) { const t = document.getElementById("f-modal-txt"); t?.select(); toast("Sélectionné : copiez avec le clavier"); } }
  S.modal = null; render(); await patch(id, { msg: { [Date.now()]: { t: k, via } } }, { hist: titreMsg(k) + " (" + (via === "copie" ? "copié" : via) + ")" });
}
export { cur, T };
