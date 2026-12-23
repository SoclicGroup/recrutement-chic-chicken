/* Parcours du candidat : étapes, contrôles, caisse, envoi */
import { esc, age, pad, DAY, isoDay, telDigits, telOk, telFmt, avsOk, avsFmt, mailOk, mailHint, tidyName, clone, uuid, shuffled, parseNum, fmtCHF, cap } from "./util.js";
import * as D from "./data.js";
import { S, render, toast, hook } from "./state.js";
import { logo, ic, T, b, chips, choix, inp, area, sel, field, fc, fi, fa, fs, coche, bandeau, val, LOGO_C, LOGO_K } from "./ui.js";
import { qs, phrase } from "./score.js";
import { saveDraft, dropDraft, enqueue, flush } from "./store.js";
import { longueur } from "./sign.js";

const R = "draft.answers.";
const A = () => S.draft.answers;
export const nouveauTest = () => {
  const h = crypto.getRandomValues(new Uint32Array(6)), s = i => h[i] % 3;
  return { id: uuid(), resto: "", poste: "", responsable: "", arrivee: "", calcI: 0, answers: { telInd: "+41", serie: { fr: s(1), en: s(2), calc: s(3), cuis: s(4), situ: s(5) }, graine: h[0] % 1e6 } };
};
const ordre = (k, i, n) => shuffled(n, (A().graine || 1) * 31 + k.charCodeAt(0) * 977 + k.length * 13 + i);
const autres = () => S.draft.lg || [];
const suisse = () => A().nationalite === "Suisse";
const avsVu = () => suisse() || A().permis === "Nationalité suisse" || A().permis === "Permis G (frontalier)";
const qcm = (k, chemin) => `<div class="qs">${qs(A(), k).map((q, i) => field(R + chemin + "." + i, (i + 1) + ". " + T(q.q), choix(R + chemin + "." + i, q.o, ordre(k, i, q.o.length)), { groupe: true })).join("")}</div>`;
const SANS = { spellcheck: "false", autocorrect: "off", autocapitalize: "off", d: { test: "1" } };
const mois = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

/* ---------- Étapes ---------- */
const CH = "Choisissez une réponse.", RE = "À remplir.";
export const STEPS = [
  {
    k: "vous", t: "Vos informations", d: 4,
    r() {
      const a = A(), ag = age(a.naissance), min = ag != null && ag < 18, an = new Date().getFullYear(), h = mailHint(a.email);
      return `<div class="g2">${fi(R + "prenom", "Prénom", { autocapitalize: "words" })}${fi(R + "nom", "Nom", { autocapitalize: "words" })}
        ${field(R + "telSaisi", "Téléphone", `<div class="tel">${`<select class="t" data-m="${R}telInd" aria-label="Indicatif du pays">${[["+41", "+41"], ["+33", "+33"], ["", "Autre"]].map(([v, l]) => `<option value="${v}"${(a.telInd ?? "+41") === v ? " selected" : ""}>${l}</option>`).join("")}</select>`}${inp(R + "telSaisi", { type: "tel", inputmode: "tel", placeholder: a.telInd === "+33" ? "06 12 34 56 78" : a.telInd === "" ? "+351 912 345 678" : "076 123 45 67" })}</div>`)}
        ${field(R + "email", "E-mail", inp(R + "email", { type: "email", inputmode: "email", autocapitalize: "none", spellcheck: "false" }) + (h ? `<button type="button" class="b xs doux" data-a="mailOk" data-v="${esc(h)}">Corriger en ${esc(h)}</button>` : ""), { opt: true })}</div>
      ${field(R + "naissance", "Date de naissance", `<div class="nais">${sel("draft.nais.j", [...Array(31)].map((_, i) => String(i + 1)), { ph: "Jour", lab: "Jour de naissance" })}${sel("draft.nais.m", mois.map((m, i) => [String(i + 1), cap(m)]), { ph: "Mois", lab: "Mois de naissance" })}${sel("draft.nais.a", [...Array(66)].map((_, i) => String(an - 14 - i)), { ph: "Année", lab: "Année de naissance" })}</div>${min && !S.errs?.[R + "naissance"] ? `<div class="ferr" role="alert">${ic("alerte")}<span>Il faut avoir au moins 18 ans pour postuler.</span></div>` : ""}`, { groupe: true, aide: "18 ans au minimum", cls: min ? "bad mineur" : "" })}
      <div class="bloc"><h2>Adresse de domicile</h2>
        ${fi(R + "adresse", "Rue et numéro", { placeholder: "Rue de Carouge 12" })}
        <div class="g2">${fi(R + "npa", "Code postal (NPA)", { inputmode: "numeric", placeholder: "1205", maxlength: 10, d: { rr: "1" } })}${fi(R + "ville", "Ville", { placeholder: "Genève" })}</div>
        ${fc(R + "pays", "Pays", ["Suisse", "France", "Autre"])}${a.pays === "Autre" ? fi(R + "paysAutre", "Quel pays ?") : ""}</div>
      ${fc(R + "sexe", "Vous êtes", ["Homme", "Femme"])}
      <div class="g2">${fs(R + "nationalite", "Nationalité", [{ g: "Les plus fréquentes", o: D.NATIONS_FREQ }, { g: "Autres pays", o: [...D.NATIONS_PLUS, ["Autre", "Autre pays"]] }])}${a.nationalite === "Autre" ? fi(R + "nationaliteAutre", "Quelle nationalité ?") : ""}</div>
      ${a.nationalite && !suisse() ? fc(R + "permis", "Permis de séjour ou de travail", D.PERMIS) : ""}
      ${avsVu() ? field(R + "avs", "Numéro AVS", `<div style="max-width:340px">${inp(R + "avs", { inputmode: "numeric", placeholder: "756.1234.5678.97", maxlength: 16, d: { fmt: "avs" }, disabled: a.avsPlusTard ? "" : null })}</div>${coche(R + "avsPlusTard", a.permis === "Permis G (frontalier)" ? "Je ne l'ai pas sur moi, ou je n'en ai pas encore" : "Je ne l'ai pas sur moi", { cls: "nue" })}`, { aide: "13 chiffres, sur la carte d'assurance maladie suisse ou la carte AVS." }) : ""}
      ${fc(R + "trajet", "Temps de trajet jusqu'au restaurant", [["- de 15 min", "Moins de 15 min"], ["15–30 min", "15 à 30 min"], ["30–45 min", "30 à 45 min"], ["+ de 45 min", "Plus de 45 min"]])}
      ${fc(R + "transport", "Moyen de transport", ["TPG / train", "Vélo / trottinette", "Voiture / scooter", "À pied"])}`;
    },
    v(E) {
      const a = A(), n = p => R + p;
      for (const p of ["prenom", "nom", "adresse", "npa", "ville"]) if (!String(a[p] || "").trim()) E[n(p)] = RE;
      if (!String(a.telSaisi || "").trim()) E[n("telSaisi")] = RE; else if (!telOk(a.telInd ?? "+41", a.telSaisi)) E[n("telSaisi")] = a.telInd === "" ? "Écrivez le numéro avec l'indicatif, par exemple +351 912 345 678." : "Ce numéro n'est pas complet.";
      if (String(a.email || "").trim() && !mailOk(a.email)) E[n("email")] = "Cette adresse e-mail n'est pas complète.";
      const g = age(a.naissance); if (!a.naissance) E[n("naissance")] = S.draft.nais?.j && S.draft.nais?.m && S.draft.nais?.a ? "Cette date n'existe pas." : "Choisissez le jour, le mois et l'année."; else if (g < 18) E[n("naissance")] = "Il faut avoir au moins 18 ans pour postuler.";
      if (!a.pays) E[n("pays")] = CH; else if (a.pays === "Autre" && !String(a.paysAutre || "").trim()) E[n("paysAutre")] = RE;
      const z = String(a.npa || "").trim(); if (z && a.pays === "Suisse" && !/^[1-9]\d{3}$/.test(z)) E[n("npa")] = "Un code postal suisse a 4 chiffres."; if (z && a.pays === "France" && !/^\d{5}$/.test(z)) E[n("npa")] = "Un code postal français a 5 chiffres.";
      for (const p of ["sexe", "nationalite", "trajet", "transport"]) if (!a[p]) E[n(p)] = CH;
      if (a.nationalite === "Autre" && !String(a.nationaliteAutre || "").trim()) E[n("nationaliteAutre")] = RE;
      if (a.nationalite && !suisse() && !a.permis) E[n("permis")] = CH;
      if (avsVu() && !a.avsPlusTard && !avsOk(a.avs)) E[n("avs")] = String(a.avs || "").trim() ? "Ce numéro n'est pas juste : recopiez les 13 chiffres de la carte, il commence par 756." : "Écrivez le numéro ou cochez la case en dessous.";
    }
  }, {
    k: "dispo", t: "Vos disponibilités", d: 2,
    r() {
      const d = A().dispo || {}, q = R + "dispo.";
      return `${fc(q + "taux", "Taux de travail souhaité", ["100 %", "80 %", "50–60 %", "Extra / heures", "Je suis flexible"])}
      ${field(q + "jours", "Jours disponibles", chips(q + "jours", D.JOURS, { multi: true, plus: `<button type="button" class="b" data-a="tousJours">${(d.jours || []).length === 7 ? "Tout enlever" : "Tous les jours"}</button>` }), { groupe: true })}
      ${fc(q + "creneaux", "Créneaux possibles", D.CRENEAUX)}${fc(q + "weekend", "Disponible le week-end ?", ["Oui", "Non"])}
      ${fc(q + "emploi", "Avez-vous un emploi en ce moment ?", ["Oui, à plein temps", "Oui, à temps partiel", "Non"])}
      ${d.emploi && d.emploi !== "Non" ? fc(q + "preavis", "Délai de préavis", ["Aucun", "1 semaine", "1 mois", "2 mois", "3 mois"]) + fc(q + "parallele", "Garderiez-vous cet emploi en parallèle ?", ["Oui", "Non"]) : ""}
      ${fc(q + "libre", "Quand pouvez-vous commencer ?", ["Tout de suite", "Dans 1 à 2 semaines", "Dans 1 mois", "Plus tard"])}
      ${fc(q + "vacances", "Vacances dans les 6 prochains mois ?", ["Oui, déjà prévues", "Peut-être, pas encore fixées", "Non"])}
      ${d.vacances === "Oui, déjà prévues" ? fi(q + "vacancesDates", "À quelles dates ?", { placeholder: "du 15 au 30 juillet" }) : ""}
      ${fa(q + "contraintes", "Avez-vous des contraintes d'horaires ?", { placeholder: "Études, autre emploi, garde d'enfants, trajets…" }, { opt: true })}`;
    },
    v(E) {
      const d = A().dispo || {}, q = R + "dispo.";
      for (const p of ["taux", "creneaux", "weekend", "emploi", "libre", "vacances", ...(d.emploi && d.emploi !== "Non" ? ["preavis", "parallele"] : [])]) if (!d[p]) E[q + p] = CH;
      if (!(d.jours || []).length) E[q + "jours"] = "Choisissez au moins un jour."; if (d.vacances === "Oui, déjà prévues" && !String(d.vacancesDates || "").trim()) E[q + "vacancesDates"] = RE;
    }
  }, {
    k: "exp", t: "Votre expérience", d: 2,
    r() {
      const e = A().exp || {}, q = R + "exp.", ex = e.duree && e.duree !== "Aucune";
      return `${fc(q + "duree", "Combien d'expérience avez-vous en restauration ?", D.EXP_DUREES)}
      ${ex ? fc(q + "fastfood", "Avez-vous déjà travaillé dans un fast-food ?", ["Oui", "Non"]) + fc(q + "cuisine", "Avez-vous déjà travaillé en cuisine (friteuse, préparation) ?", ["Oui", "Non"]) : ""}
      ${fc(q + "caisse", "Avez-vous déjà tenu une caisse enregistreuse ?", ["Oui", "Non"])}
      <div class="g2">${fi(q + "employeur", "Dernier employeur", {}, { opt: true })}${fi(q + "poste", "Votre poste", {}, { opt: true })}</div>
      ${fa(q + "depart", "Pourquoi avez-vous quitté, ou voulez-vous quitter, ce poste ?", {}, { opt: true })}
      ${fc(q + "haccp", "Avez-vous suivi une formation d'hygiène (HACCP) ?", ["Oui, avec attestation", "Oui, sans attestation", "Non"])}
      ${fi(q + "reference", "Une personne à appeler pour une référence", { placeholder: "Ancien chef : nom, entreprise, téléphone", d: { rr: "1" } }, { opt: true })}
      ${String(e.reference || "").trim() ? fc(q + "refAccord", "Êtes-vous d'accord que nous l'appelions ?", ["Oui", "Non"]) : ""}`;
    },
    v(E) {
      const e = A().exp || {}, q = R + "exp.";
      for (const p of ["duree", "caisse", "haccp", ...(e.duree && e.duree !== "Aucune" ? ["fastfood", "cuisine"] : []), ...(String(e.reference || "").trim() ? ["refAccord"] : [])]) if (!e[p]) E[q + p] = CH;
    }
  }, {
    k: "langues", t: "Vos langues", d: 1, i: "Soyez honnête : il y a un petit test ensuite, à l'écrit et à l'oral.",
    r() {
      const q = R + "langues.";
      return `${fc(q + "Français", "Français", D.NIVEAUX)}${fc(q + "Anglais", "Anglais", [["Non", "Je ne le parle pas"], ...D.NIVEAUX])}
      ${field("draft.lg", "Parlez-vous d'autres langues ?", chips("draft.lg", [...D.LANGS.slice(0, -1), ["Autre", "Autre langue"]], { multi: true }), { groupe: true, opt: true, aide: "Touchez toutes les langues que vous parlez." })}
      ${autres().length ? `<div class="bloc">${autres().map(l => (l === "Autre" ? fi(R + "autreLangue", "Quelle autre langue ?") : "") + fc(q + l, "Votre niveau : " + T(l === "Autre" ? A().autreLangue || "autre langue" : l.toLowerCase()), D.NIVEAUX)).join("")}</div>` : ""}`;
    },
    v(E) { const l = A().langues || {}; for (const k of ["Français", "Anglais", ...autres()]) if (!l[k]) E[R + "langues." + k] = CH; if (autres().includes("Autre") && !String(A().autreLangue || "").trim()) E[R + "autreLangue"] = RE; }
  }, {
    k: "fr", t: "Français", d: 4, test: 1,
    r: () => `${qcm("fr", "fr.q")}
      ${field(R + "fr.t1", "6. Recopiez cette phrase en corrigeant les fautes", `<p class="phrase">${esc(phrase(A()).f)}</p>${area(R + "fr.t1", SANS)}`)}
      ${field(R + "fr.t2", "7. Présentez-vous et dites pourquoi vous voulez travailler chez Chic Chicken", area(R + "fr.t2", { ...SANS, autocapitalize: "sentences", rows: 7 }), { aide: "3 à 5 phrases." })}`,
    v(E) { oubli(E, "fr", "fr.q"); for (const p of ["t1", "t2"]) if (!String(A().fr?.[p] || "").trim()) E[R + "fr." + p] = RE; }
  }, {
    k: "en", t: "English", d: 3, test: 1,
    r: () => `${qcm("en", "en.q")}
      ${field(R + "en.t1", "6. Write 2 or 3 sentences in English: who are you, and why do you want this job?", area(R + "en.t1", { ...SANS, autocapitalize: "sentences", rows: 5 }), { opt: A().langues?.Anglais === "Non", aide: "Écrivez ce que vous pouvez. Si vous ne parlez pas anglais, laissez vide." })}`,
    v(E) { oubli(E, "en", "en.q"); if (["Langue maternelle", "Courant", "Moyen"].includes(A().langues?.Anglais) && !String(A().en?.t1 || "").trim()) E[R + "en.t1"] = "Vous avez dit parler anglais : écrivez au moins une phrase."; }
  }, {
    k: "autres", t: "Vos autres langues", d: 2, test: 1, si: () => autres().length > 0,
    i: "Traduisez cette phrase dans chaque langue. Vous pouvez écrire en lettres latines.",
    r: () => `<p class="phrase">« Bonjour, bienvenue chez Chic Chicken. Qu'est-ce que je vous sers ? Sur place ou à emporter ? »</p>
      ${autres().map(l => field(R + "autres." + l, T(l === "Autre" ? cap(A().autreLangue || "Autre langue") : l), area(R + "autres." + l, { ...SANS, dir: "auto", disabled: A().autresNon?.[l] ? "" : null }) + coche(R + "autresNon." + l, "Je la parle, mais je ne l'écris pas", { cls: "nue" }))).join("")}`,
    v(E) { for (const l of autres()) if (!A().autresNon?.[l] && !String(A().autres?.[l] || "").trim()) E[R + "autres." + l] = "Écrivez la traduction ou cochez la case."; }
  }, {
    k: "calc", t: "À la caisse", d: 3, test: 1, si: () => S.draft.poste !== "Aide-cuisine", caisse: 1, r: caisse, v() { }
  }, {
    k: "cuis", t: "En cuisine", d: 3, test: 1, si: () => S.draft.poste === "Aide-cuisine", r: () => qcm("cuis", "ktest"), v(E) { oubli(E, "cuis", "ktest"); }
  }, {
    k: "situ", t: "Que faites-vous ?", d: 2, test: 1, i: "Choisissez la réponse qui vous ressemble le plus au travail.", r: () => qcm("situ", "situ"), v(E) { oubli(E, "situ", "situ"); }
  }, {
    k: "tenue", t: "Tenue et hygiène", d: 1, i: "Au comptoir comme en cuisine, les règles sont les mêmes pour toute l'équipe.",
    r() {
      const a = A(), r = a.regles || {}, q = R + "regles.", on = (k, l, k2, l2, o2) => fc(q + k, l, ["Oui", "Non"]) + (r[k] === "Oui" ? `<div class="bloc">${fc(q + k2, l2, o2 || ["Oui", "Non"])}</div>` : "");
      return `${a.sexe === "Homme" ? on("barbe", "Avez-vous une barbe ?", "barbeAction", "Pour le service, elle doit être rasée, ou courte sous un cache-barbe. Êtes-vous d'accord ?", ["Oui, je la rase", "Oui, courte avec cache-barbe", "Non"]) : ""}
      ${on("piercing", "Avez-vous des piercings visibles ?", "piercingOk", "Acceptez-vous de les enlever pendant le service ?")}
      ${on("tatouage", "Avez-vous des tatouages visibles (mains, bras, cou, visage) ?", "tatouageOk", "Acceptez-vous de les couvrir pendant le service ?")}
      ${on("cheveux", "Avez-vous les cheveux longs ?", "cheveuxOk", "Acceptez-vous de les attacher sous la casquette ou un filet ?")}
      ${[["uniforme", "Porter l'uniforme et la casquette fournis"], ["ongles", "Ongles courts, sans vernis ni faux ongles"], ["bijoux", "Pas de bague, de montre ni de bracelet pendant le service"]].map(([k, l]) => fc(q + k, l, ["J'accepte", "Je refuse"])).join("")}`;
    },
    v(E) {
      const a = A(), r = a.regles || {}, q = ["piercing", "tatouage", "cheveux", "uniforme", "ongles", "bijoux"]; if (a.sexe === "Homme") { q.unshift("barbe"); if (r.barbe === "Oui") q.push("barbeAction"); }
      for (const k of ["piercing", "tatouage", "cheveux"]) if (r[k] === "Oui") q.push(k + "Ok"); for (const k of q) if (!r[k]) E[R + "regles." + k] = CH;
    }
  }, {
    k: "motiv", t: "Votre motivation", d: 2,
    r() {
      const m = A().motiv || {}, q = R + "motiv.";
      return `${fc(q + "duree", "Combien de temps pensez-vous rester chez nous ?", ["Moins de 6 mois", "6 mois à 1 an", "1 à 2 ans", "Plus de 2 ans"])}
      ${fc(q + "source", "Comment avez-vous connu cette offre ?", D.SOURCES)}${m.source === "Bouche-à-oreille" ? fi(q + "recoPar", "Qui vous en a parlé ?", { placeholder: "Prénom, restaurant" }, { opt: true }) : ""}
      ${fa(q + "important", "Qu'est-ce qui compte le plus pour vous dans un travail ?", {}, { opt: true })}
      ${fi(q + "produit", "Connaissez-vous Chic Chicken ? Quel est votre produit préféré ?", {}, { opt: true })}
      ${fa(q + "question", "Avez-vous une question pour nous ?", {}, { opt: true })}`;
    },
    v(E) { const m = A().motiv || {}; for (const p of ["duree", "source"]) if (!m[p]) E[R + "motiv." + p] = CH; }
  }, {
    k: "sign", t: "Signature", d: 1,
    r() {
      const a = A(), ed = S.draft.corrige;
      return `<div class="bloc"><h2>Nous vous répondrons ici</h2>${ed ? `<div class="g2">${field(R + "telSaisi", "Téléphone", inp(R + "telSaisi", { type: "tel", inputmode: "tel" }))}${field(R + "email", "E-mail", inp(R + "email", { type: "email", inputmode: "email", autocapitalize: "none", spellcheck: "false" }), { opt: true })}</div>`
        : `<div class="contact"><div><b>${esc(telFmt(telDigits(a.telInd ?? "+41", a.telSaisi)))}</b>${a.email ? `<b>${esc(a.email)}</b>` : `<span class="gris">Pas d'e-mail</span>`}</div>${b("Corriger", "corrige", { ic: "crayon" })}</div>`}</div>
      ${field(R + "attest", "", coche(R + "attest", "Je certifie que mes réponses sont exactes et que j'ai répondu seul·e, sans aide."), { groupe: true })}
      ${field(R + "signature", "Signez avec le doigt dans le cadre", `<div class="sig"><canvas id="sig" data-garde="1" aria-label="Zone de signature"></canvas></div><div class="rang entre"><span class="gris">${esc(((a.prenom || "") + " " + (a.nom || "")).trim())}, le ${new Date().toLocaleDateString("fr-CH")}</span>${a.signature ? b("Effacer", "sigClear", { cls: "xs", ic: "gomme" }) : ""}</div>`, { groupe: true })}`;
    },
    v(E) {
      const a = A(); if (!telOk(a.telInd ?? "+41", a.telSaisi)) E[R + "telSaisi"] = "Ce numéro n'est pas complet."; if (String(a.email || "").trim() && !mailOk(a.email)) E[R + "email"] = "Cette adresse e-mail n'est pas complète.";
      if (E[R + "telSaisi"] || E[R + "email"]) S.draft.corrige = true;
      if (!a.attest) E[R + "attest"] = "Cochez la case pour terminer."; if (longueur(a.signature) < 60) E[R + "signature"] = "Signez dans le cadre pour terminer.";
    }
  }
];
function oubli(E, k, chemin) { qs(A(), k).forEach((q, i) => { const v = val(R + chemin + "." + i); if (v == null || v === "") E[R + chemin + "." + i] = CH; }); }
export const etapes = () => STEPS.filter(s => !s.si || s.si());
export const etape = () => { const E = etapes(); return E[Math.max(0, Math.min(S.step, E.length - 1))]; };

/* ---------- Caisse : une question à la fois, ticket + pavé numérique ---------- */
const Q_CAISSE = { total: ["Quel est le total ?", "Total"], rendu: ['Combien <span class="nb">rendez-vous</span> au client ?', "À rendre"], remise: ["Combien le client doit-il payer ?", "À payer"], partage: ["Combien paie chaque personne ?", "Par personne"] };
function caisse() {
  const a = A(), Q = qs(a, "calc"), i = Math.min(S.draft.calcI || 0, Q.length - 1), q = Q[i], v = String(a.calc?.a?.[i] ?? ""), [quoi, nom] = Q_CAISSE[q.t], l = (x, y, c = "") => `<div class="l ${c}"><span>${x}</span><span>${y}</span></div>`, f = fmtCHF;
  const lignes = q.t === "total" ? q.l.map(([n, x, p]) => l(n + " × " + x, "à " + f(p))).join("") : q.t === "rendu" ? l("Total", f(q.v)) + l("Reçu du client", f(q.r)) : q.t === "remise" ? l("Commande", f(q.v)) + l("Rabais", "− " + q.p + " %") : l("Total", f(q.v)) + l("Partagé entre", q.n + " personnes");
  const e = S.errs?.["draft.caisse"];
  return `<div class="pas" aria-label="Questions">${Q.map((_, k) => { const x = a.calc?.a?.[k], s = a.calc?.passe?.[k]; return `<button type="button" data-a="calcVa" data-i="${k}" class="${k === i ? "la" : ""} ${x ? "fait" : s ? "saute" : ""}" aria-label="Question ${k + 1}"${k > i && !x && !s && k > (S.draft.calcMax || 0) ? " disabled" : ""}>${k + 1}</button>`; }).join("")}</div>
  <div class="caisse"><div><h2 style="margin-bottom:16px;font-size:25px">${quoi}</h2><div class="papier"><div class="ticket" style="filter:none"><div class="tt"><svg viewBox="28 26 444 802" height="30" width="17" aria-hidden="true"><path d="${LOGO_C}"/><path fill="#ED1E24" d="${LOGO_K}"/></svg>Chic Chicken</div>${lignes}${l(nom, "?", "tot")}</div></div></div>
  <div><div class="ecran${e ? " bad" : ""}" aria-live="polite"><small>CHF</small><b>${esc(v) || "&nbsp;"}</b></div>${e ? `<div class="ferr" style="margin-top:10px">${ic("alerte")}<span>${e}</span></div>` : ""}
  <div class="touches">${["7", "8", "9", "4", "5", "6", "1", "2", "3", "0", "."].map(n => `<button type="button" data-a="touche" data-n="${n}"${n === "." ? ' aria-label="point"' : ""}>${n}</button>`).join("")}<button type="button" data-a="touche" data-n="x" aria-label="Effacer">${ic("retour", 28)}</button><button type="button" class="val" data-a="calcOk">Valider</button></div></div></div>`;
}
export function touche(n) {
  const a = A(), i = S.draft.calcI || 0; a.calc = a.calc || {}; a.calc.a = a.calc.a || {}; let v = String(a.calc.a[i] ?? "");
  if (n === "x") v = v.slice(0, -1); else if (n === ".") { if (!v.includes(".")) v = (v || "0") + "."; } else if (v.includes(".") ? v.split(".")[1].length < 2 : v.replace(/^0/, "").length < 4) v = v === "0" ? n : v + n;
  a.calc.a[i] = v; S.errs = null; saveDraft(); render();
}
export function calcOk(passe) {
  const a = A(), n = qs(a, "calc").length, i = S.draft.calcI || 0; a.calc = a.calc || {}; a.calc.a = a.calc.a || {}; a.calc.passe = a.calc.passe || {};
  if (!passe && parseNum(a.calc.a[i]) == null) { S.errs = { "draft.caisse": "Tapez un montant." }; render(); return; }
  if (passe) { a.calc.a[i] = ""; a.calc.passe[i] = true; } else delete a.calc.passe[i];
  S.errs = null; S.draft.calcMax = Math.max(S.draft.calcMax || 0, i + 1);
  if (i < n - 1) { S.draft.calcI = i + 1; saveDraft(); render(); } else suivant();
}

/* ---------- Navigation ---------- */
let entree = Date.now();
const noteTemps = () => { if (!S.draft) return; const k = etape().k, a = A(); a.temps = a.temps || {}; a.temps[k] = Math.round((a.temps[k] || 0) + Math.min(1800e3, Date.now() - entree) / 1000); entree = Date.now(); };
export const reprendTemps = () => { entree = Date.now(); };
export const pauseTemps = () => { if (S.view === "cand" && S.draft) noteTemps(); };
export function suivant() {
  const s = etape(), E = {}; if (s.k === "vous") avantVous(); s.v(E); const n = Object.keys(E).length;
  if (n) { S.errs = E; S.errTop = n === 1 ? "Il reste 1 point à compléter" : "Il reste " + n + " points à compléter"; render(); hook.erreur(); return; }
  S.errs = null; noteTemps();
  if (S.step < etapes().length - 1) { S.step++; saveDraft(true); render(); window.scrollTo(0, 0); } else finir();
}
export function retour() {
  if (etape().caisse && (S.draft.calcI || 0) > 0) { S.draft.calcI--; S.errs = null; saveDraft(); render(); return; }
  if (S.step > 0) { noteTemps(); S.step--; S.errs = null; saveDraft(true); render(); window.scrollTo(0, 0); }
}
function avantVous() { const a = A(); a.prenom = tidyName(a.prenom); a.nom = tidyName(a.nom); if (a.email) a.email = String(a.email).trim(); if (suisse()) a.permis = "Nationalité suisse"; }

/* Réponses devenues sans objet (choix changé en cours de route) : enlevées avant l'envoi */
export function epure(src, lg, poste) {
  const a = clone(src), d = a.dispo || {}, r = a.regles || {}, e = a.exp || {};
  a.v = 2; a.tel = telFmt(telDigits(a.telInd ?? "+41", a.telSaisi)); delete a.telInd; delete a.telSaisi;
  for (const k of ["prenom", "nom", "email", "adresse", "npa", "ville"]) if (a[k] != null) a[k] = String(a[k]).trim();
  if (a.nationalite === "Suisse") a.permis = "Nationalité suisse"; if (a.nationalite !== "Autre") delete a.nationaliteAutre; if (a.pays !== "Autre") delete a.paysAutre;
  if (a.permis !== "Nationalité suisse" && a.permis !== "Permis G (frontalier)") { delete a.avs; delete a.avsPlusTard; } else if (a.avsPlusTard) delete a.avs; else { delete a.avsPlusTard; a.avs = avsFmt(a.avs); }
  if (d.vacances !== "Oui, déjà prévues") delete d.vacancesDates; if (!d.emploi || d.emploi === "Non") { delete d.preavis; delete d.parallele; }
  if (d.jours) d.jours = D.JOURS.filter(j => d.jours.includes(j));
  if (e.duree === "Aucune") { e.fastfood = "Non"; e.cuisine = "Non"; } if (!String(e.reference || "").trim()) delete e.refAccord;
  const L = a.langues || {}, ok = new Set(["Français", "Anglais", ...(lg || [])]); for (const o of [L, a.autres || {}, a.autresNon || {}]) for (const k of Object.keys(o)) if (!ok.has(k) || !o[k]) delete o[k];
  for (const k of Object.keys(a.autresNon || {})) if (a.autres) delete a.autres[k]; if (!ok.has("Autre")) delete a.autreLangue;
  if (a.sexe !== "Homme") { delete r.barbe; delete r.barbeAction; } else if (r.barbe !== "Oui") delete r.barbeAction;
  for (const k of ["piercing", "tatouage", "cheveux"]) if (r[k] !== "Oui") delete r[k + "Ok"];
  if (a.motiv && a.motiv.source !== "Bouche-à-oreille") delete a.motiv.recoPar;
  if (poste === "Aide-cuisine") delete a.calc; else delete a.ktest; if (a.calc) delete a.calc.passe;
  return a;
}
export function dossier(incomplet) {
  const x = S.draft, a = epure(x.answers, x.lg, x.poste); if (incomplet) a.incomplet = incomplet;
  const c = { v: 2, createdAt: Date.now(), resto: x.resto, poste: x.poste, responsable: String(x.responsable || "").trim(), statut: "nouveau", answers: a }; if (x.arrivee) c.arrivee = x.arrivee; return c;
}
/* Fin du test : le dossier est d'abord mis en sûreté sur la tablette, puis envoyé */
export function finir(incomplet) {
  const id = S.draft.id, doc = dossier(incomplet), prenom = A().prenom || "";
  enqueue(id, doc); S.fini = { id, prenom, nom: ((A().prenom || "") + " " + (A().nom || "")).trim() }; S.draft = null; S.errs = null; dropDraft(); flush(true);
  return S.fini;
}

/* ---------- Écrans ---------- */
export function vueCand() {
  const E = etapes(), s = etape(), i = E.indexOf(s), der = i === E.length - 1;
  return `<header class="tete"><div class="in">${logo(44)}<div class="ou">Étape ${i + 1} sur ${E.length}</div>${b("Quitter", "quitter", { cls: "xs nu", ic: "cadenas" })}</div>
    <div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="${E.length}" aria-valuenow="${i + 1}" aria-label="Avancement">${E.map((_, k) => `<i class="${k < i ? "fait" : k === i ? "la" : ""}"></i>`).join("")}</div></header>
  <main class="corps ${s.caisse ? "serre" : ""}" id="etape-${s.k}"><h1>${T(s.t)}</h1>${s.i ? `<p class="intro">${s.i}</p>` : ""}${s.r()}</main>
  <footer class="pied"><div class="in">${i > 0 || (s.caisse && S.draft.calcI > 0) ? b("Retour", "retour", { ic: "g" }) : "<span></span>"}${S.errs && !S.errs["draft.caisse"] && Object.keys(S.errs).length ? `<span class="manque" role="alert">${S.errTop}</span>` : ""}${s.caisse ? b("Je ne sais pas", "calcPasse", { fin: "d" }) : b(der ? "Terminer" : "Continuer", "suivant", { cls: "rouge", fin: der ? "ok" : "d" })}</div></footer>`;
}
export function vueIntro() {
  const cu = S.draft.poste === "Aide-cuisine", L = [["Vos informations, disponibilités et expérience", 8], ["Français et anglais", 7], [cu ? "Questions de cuisine et d'hygiène" : "Calcul à la caisse", 3], ["Situations, tenue et motivation", 5], ["Signature", 1]];
  return `<header class="tete"><div class="in">${logo(44)}<div class="ou">${esc(S.draft.poste)}<small>${esc(S.draft.resto === D.RESTO_NC ? "Restaurant à définir" : S.draft.resto)}</small></div>${b("Quitter", "quitter", { cls: "xs nu", ic: "cadenas" })}</div></header>
  <main class="corps" id="intro"><h1>Bienvenue chez Chic Chicken</h1><p class="intro">Merci d'être là. Voici ce qui vous attend, à votre rythme.</p>
    <ul class="duree">${L.map(([t, m]) => `<li><span>${t}</span><span>${m} min</span></li>`).join("")}</ul>
    <p class="regle">${ic("user", 30)}<span>Répondez seul·e, sans téléphone ni calculatrice. Il n'y a pas de piège.</span></p>
    <div class="field" style="gap:14px"><h2>Protection de vos données</h2>
    ${field(R + "consent", "", coche(R + "consent", "<b>J'accepte</b> que Chic Chicken Suisse SA utilise mes réponses et mes documents uniquement pour ce recrutement. Ils sont conservés au maximum 6 mois après ma candidature, sauf si je suis engagé·e, puis supprimés."), { groupe: true })}
    ${coche(R + "consentVivier", "J'accepte aussi que mon dossier soit gardé 6 mois de plus et d'être recontacté·e si un autre poste se libère. <span class=\"gris\">(facultatif)</span>")}</div></main>
  <footer class="pied"><div class="in"><span></span>${b("Commencer", "commencer", { cls: "rouge", fin: "d" })}</div></footer>`;
}
export function vuePrepa() {
  const noms = S.set.noms || [];
  return `<header class="tete"><div class="in">${logo(44)}<div class="ou">Nouvel entretien<small>À remplir par le responsable</small></div>${b("Annuler", "accueil", { cls: "xs nu" })}</div></header>
  <main class="corps" id="prepa"><h1>Préparer la tablette</h1>
    ${fc("draft.resto", "Restaurant", [...D.RESTOS, D.RESTO_NC])}${fc("draft.poste", "Poste", D.POSTES)}
    ${field("draft.responsable", "Responsable de l'entretien", (noms.length ? chips("draft.responsable", noms) : "") + inp("draft.responsable", { placeholder: noms.length ? "ou un autre nom" : "Votre nom", autocapitalize: "words" }))}
    ${fc("draft.arrivee", "La personne est arrivée…", D.ARRIVEE.map(x => x[0]), { opt: true })}</main>
  <footer class="pied"><div class="in"><span></span>${b("Donner la tablette au candidat", "donner", { cls: "rouge", fin: "d" })}</div></footer>`;
}
export function vPrepa() {
  const E = {}, x = S.draft; if (!x.resto) E["draft.resto"] = CH; if (!x.poste) E["draft.poste"] = CH; if (!String(x.responsable || "").trim()) E["draft.responsable"] = RE;
  const n = Object.keys(E).length; if (n) { S.errs = E; S.errTop = ""; render(); hook.erreur(); return false; } S.errs = null; return true;
}
export const vueFini = () => `<div class="plein-ecran fini"><span class="tuile">${logo(92)}</span><h1>Merci${S.fini?.prenom ? " " + esc(S.fini.prenom) : ""} !</h1><p>C'est terminé. Rendez la tablette au responsable.</p>${b("Je suis le responsable", "finiRH", { cls: "blanc xl", ic: "cadenas" })}</div>`;
