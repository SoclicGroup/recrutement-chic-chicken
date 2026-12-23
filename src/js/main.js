/* Démarrage, affichage et actions */
import morphdom from "morphdom";
import { $, esc, typo, setP, getP, isObj, clone, age, pad, dayOf, avsFmt, fmtDate, isoDay, download, fileSlug, startOfWeek, mem, DAY, tidyName } from "./util.js";
import * as D from "./data.js";
import { S, saveSet, hook, render, toast, candView, rhView } from "./state.js";
import { api } from "./api.js";
import { load, patch, remove, byId, cur, onRelock, forgetDocs, docBlob, docRetry, docFailed, addDocs, delDocs, enAttente, flush, file, retire, saveDraft, dropDraft, findDraft, oralDraft, saveOralDraft, menage, expireAt } from "./store.js";
import { logo, ic, b } from "./ui.js";
import { scoreOf, alertes, nom, statut, langs, langName, restoDe } from "./score.js";
import { nouveauTest, vueCand, vueIntro, vuePrepa, vueFini, vPrepa, suivant, retour, touche, calcOk, finir, etape, reprendTemps } from "./cand.js";
import { demandeCode, fermeCode, toucheCode, vueCode, vueVerrou, codeReprise, reprise, pleinEcran, quittePlein, eveille, dort, garde, onRetour, onVerrouRH, actif, ios, installee } from "./kiosk.js";
import { branche } from "./sign.js";
import { vueAfaire, vueListe, vuePlanning, vueVivier, vueStats, vueCompare, vueReglages, fenetreRH, filtre } from "./rh.js";
import { vueFiche, vueOral, formEssai, adresse, nation } from "./fiche.js";
import { ouvre as ouvreMsg, changeModele, fenetre as fenetreMsg, note as noteMsg, MODELES } from "./messages.js";
import { exemples } from "./demo.js";
import { dossierPdf, fichePdf } from "./pdf.js";
import { VERSION } from "./version.js";

/* ---------- Accueil ---------- */
function vueAccueil() {
  const f = enAttente(), bad = f.filter(x => x.refus).length;
  const etat = !S.net ? `<p class="regle petit" style="font-size:17px">${ic("horsligne", 22)}<span>Pas de connexion. Un test peut commencer, il sera envoyé plus tard.</span></p>` : bad ? `<p class="regle petit" style="font-size:17px">${ic("alerte", 22)}<span>Un dossier n'a pas pu être enregistré : ouvrez l'espace RH.</span></p>` : f.length ? `<p class="regle petit" style="font-size:17px">${ic("horloge", 22)}<span>${f.length > 1 ? f.length + " tests sont en cours d'envoi." : "Un test est en cours d'envoi."}</span></p>` : "";
  return `<main class="accueil" id="accueil">${logo(0, "#000", "geant")}<h1>Recrute&shy;ment</h1><div class="actes">${b("Nouvel entretien", "nouveau", { cls: "rouge xl", fin: "d" })}${b("Espace RH", "rh", { cls: "plein xl", fin: "cadenas" })}</div><div class="bas">${etat}${S.installe && !etat ? b("Installer l'app sur cet appareil", "installe", { cls: "nu", ic: "dl" }) : ""}</div></main>`;
}
const vueRetrouve = () => `<div class="plein-ecran noir">${logo(110, "#fff")}<h1>Un test est en cours</h1><p>${S.resume?.draft.answers.prenom ? esc(tidyName(S.resume.draft.answers.prenom)) + ", appelez" : "Appelez"} le responsable : vos réponses sont gardées.</p>${b("Je suis le responsable", "retrouve", { cls: "blanc", ic: "cadenas" })}</div>`;

/* ---------- Affichage ---------- */
const VUES = { home: vueAccueil, retrouve: vueRetrouve, prepa: vuePrepa, intro: vueIntro, cand: vueCand, fini: vueFini, afaire: vueAfaire, liste: vueListe, planning: vuePlanning, vivier: vueVivier, stats: vueStats, compare: vueCompare, reglages: vueReglages, detail: vueFiche, oral: vueOral };
let casse = 0;
function affiche() {
  const verrou = S.kiosk.locked && candView(), rhV = S.rh.on && S.rh.locked; let h;
  try {
    h = rhV ? "" : verrou ? (S.pin ? "" : vueVerrou()) : (VUES[S.view] || vueAccueil)();
    let fen = ""; if (S.modal && !verrou && !rhV) { fen = S.modal.k === "vue" ? visionneuse() : S.modal.k === "msg" ? fenetreMsg() : fenetreRH(); if (!fen) S.modal = null; else if (S.modal.k !== "vue") fen = `<div class="voile">${fen}</div>`; }
    h = `<div class="vue"${(S.modal || S.pin) && !verrou ? " inert" : ""}>${h}</div>${fen}${vueCode()}`; casse = 0;
  } catch (e) {
    console.error(e); saveDraft(true); saveOralDraft(); if (casse++ > 2) return;
    h = `<div class="vue"><main class="page"><div class="vide"><h2>Cet écran ne s'affiche pas</h2><p>Rien n'est perdu : les réponses sont gardées sur la tablette.</p><div class="rang" style="justify-content:center">${S.rh.on ? b("Retour aux candidats", "va", { cls: "plein", d: { v: "liste" } }) : ""}${b("Recharger", "recharge", { ic: "maj" })}</div></div></main></div>`;
  }
  document.documentElement.dataset.m = rhView() && !rhV ? "rh" : "cand";
  morphdom($("#app"), `<div id="app">${typo(h)}</div>`, {
    onBeforeElUpdated(de, vers) {
      if (de.dataset?.garde) return false;
      if (de === document.activeElement && (de.tagName === "TEXTAREA" || (de.tagName === "INPUT" && !["radio", "checkbox"].includes(de.type)))) vers.value = de.value;
      if (de.tagName === "DETAILS" && de.open) vers.open = true;
      return true;
    }
  });
  if (S.view === "cand") branche();
  /* sur téléphone, l'onglet choisi reste visible dans sa rangée */
  for (const [q, i] of [[".onf", "[aria-selected=true]"], [".barre nav", ".on"], [".onglets", ".on"]]) { const r = $(q), o = r?.querySelector(i), k = o && q + o.textContent; if (o && r.dataset.vu !== k) { r.dataset.vu = k; const a = o.offsetLeft - r.offsetLeft; if (a < r.scrollLeft || a + o.offsetWidth > r.scrollLeft + r.clientWidth) r.scrollLeft = a - 40; } }
}
hook.render = affiche;
let tToast = 0;
hook.toast = (m, t) => { let e = $(".toast"); if (!e) { e = document.createElement("div"); e.setAttribute("role", "status"); document.body.appendChild(e); } e.className = "toast" + (t ? " " + t : ""); e.textContent = m.replace(/(\p{L})'(?=\p{L})/gu, "$1’").replace(/ ([?!:;])/g, "\u00a0$1"); clearTimeout(tToast); tToast = setTimeout(() => e.remove(), t === "bad" ? 6000 : 2600); };
hook.erreur = () => { const e = $(".field.bad, .ecran.bad"); if (e) e.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); };
function va(v) { S.view = v; S.errs = null; S.modal = null; render(); window.scrollTo(0, 0); }

/* ---------- Documents : visionneuse ---------- */
function visionneuse() { const u = S.modal.url; return `<div class="vis" role="dialog" aria-modal="true" aria-label="${esc(S.modal.nom)}"><div class="h"><span>${esc(S.modal.nom)}</span><span class="rang">${b(S.modal.zoom ? "Réduire" : "Agrandir", "docZoom", { cls: "xs", ic: "loupe" })}${b("Fermer", "ferme", { cls: "xs", ic: "x" })}</span></div><div class="z">${u ? `<img src="${u}" alt="${esc(S.modal.nom)}" class="${S.modal.zoom ? "zoom" : ""}">` : "<p>Chargement…</p>"}</div></div>`; }
async function docVoir(id) {
  const c = cur(), d = c?.docs.find(x => x.id === id); if (!d) return; if (docFailed(id)) { docRetry(id); return; }
  if (d.ct.startsWith("image/")) { S.modal = { k: "vue", nom: d.label, url: "" }; render(); const m = S.modal; try { m.url = URL.createObjectURL(await docBlob(id)); } catch (e) { if (S.modal === m) S.modal = null; toast("Le document ne se charge pas. Réessayez.", "bad"); } render(); return; }
  try { toast("Ouverture du PDF…"); const w = navigator.pdfViewerEnabled && !(ios && installee()) ? window.open("", "_blank") : null, bl = await docBlob(id); if (w) { try { w.opener = null; } catch (e) { } w.location = URL.createObjectURL(bl); } else download(fileSlug(nom(c) + "-" + d.label) + ".pdf", bl); } catch (e) { toast("Le document ne se charge pas. Réessayez.", "bad"); }
}

/* ---------- Espace RH : ouvrir, verrouiller, quitter ---------- */
function entreRH(v) { S.rh.on = true; S.rh.locked = false; S.fini = null; actif(); va(v || "afaire"); return load(); }
function quitteRH() {
  saveOralDraft(); api.forget(); forgetDocs(); Object.assign(S.rh, { on: false, locked: false, demo: false, list: [], status: "idle", at: 0, id: null, tab: "resume", last: "afaire", sel: [], comp: false });
  Object.assign(S.rh.f, { q: "", statut: "", resto: "", poste: "", sort: "score", presto: "", vresto: "", vposte: "" }); S.rh.week = startOfWeek(new Date()); S.oral = null; S.oralId = null; S.form = {}; S.pin = null; va("home");
}
function verrouRH(erreur) {
  if (!S.rh.on || S.rh.locked) return; saveOralDraft(); api.forget(); try { document.activeElement?.blur(); } catch (e) { } S.rh.locked = true;
  demandeCode({ titre: "Espace RH verrouillé", sous: erreur === "bad_pin" ? "Le code a changé. Entrez le nouveau." : "Votre travail est gardé.", noir: true, fixe: true, garde: true, haut: logo(84, "#fff"), bas: b("Quitter l'espace RH", "quitteVerrou", { cls: "xs" }), ok: () => { S.rh.locked = false; actif(); render(); load({ quiet: true }); } });
}
onVerrouRH(() => verrouRH()); onRelock(e => verrouRH(e));
async function changeStatut(id, v) {
  const c = byId(id); if (!c || c.statut === v) { if (c && v === "essai") { S.rh.id = id; S.rh.tab = "essai"; va("detail"); } return; }
  const p = { statut: v }, now = Date.now(), fin = c.createdAt + D.KEEP_DAYS * DAY;
  if (v === "vivier") { p.vivierAt = now; if (c.answers.consentVivier || c.accordGarde) p.keepFrom = Math.max(c.keepFrom || 0, Math.min(now, fin)); }
  /* une personne engagée qui repart : 30 jours avant l'effacement, jamais la nuit même */
  if (c.statut === "retenu" && (c.keepFrom || c.createdAt) + D.KEEP_DAYS * DAY < now + 30 * DAY) p.keepFrom = now - (D.KEEP_DAYS - 30) * DAY;
  if (v === "retenu") p.embauche = { resto: c.embauche?.resto || restoDe(c) }; if (v !== "refuse" && c.motifRefus) p.motifRefus = "";
  S.rh.id = id; if (S.view !== "detail") { S.rh.last = rhView() ? S.view : "liste"; S.view = "detail"; } if (v === "essai" || v === "retenu") { S.rh.tab = v === "essai" ? "essai" : "embauche"; window.scrollTo(0, 0); }
  await patch(id, p, { hist: "Statut : " + statut(v), ok: v === "vivier" ? "Ajouté au vivier" : "Statut : " + statut(v) });
}
function ouvreFiche(id, tab) { if (["afaire", "liste", "planning", "vivier"].includes(S.view)) S.rh.last = S.view; else if (S.view === "compare") S.rh.last = "liste"; S.rh.id = id; S.rh.tab = tab || "resume"; S.form = { ...S.form, essai: null, note: "", docType: D.DOC_TYPES[0] }; va("detail"); }
function ouvreOral(id) { const c = byId(id); if (!c) return; if (["afaire", "liste", "planning", "vivier"].includes(S.view)) S.rh.last = S.view; S.rh.id = id; S.oralId = id; const o = oralDraft(id) || clone(c.oral) || {}; S.oral = { ...o, langues: isObj(o.langues) ? o.langues : {}, caractere: o.caractere || [], arrivee: o.arrivee || c.arrivee || "" }; va("oral"); }

/* ---------- Actions ---------- */
const ACT = {
  accueil() { S.draft = null; dropDraft(); va("home"); },
  nouveau() { if (S.rh.on) quitteRH(); S.draft = nouveauTest(); S.fini = null; va("prepa"); },
  donner() { if (!vPrepa()) return; const n = String(S.draft.responsable).trim(); S.draft.responsable = n; if (n && !S.set.noms.includes(n)) { S.set.noms = [...S.set.noms, n].slice(-12); saveSet(); } S.kiosk = { locked: false, reason: "", at: 0 }; S.step = 0; actif(); pleinEcran(); eveille(); va("intro"); saveDraft(true); },
  commencer() { const a = S.draft.answers; if (!a.consent) { S.errs = { "draft.answers.consent": "Cochez « J'accepte » pour commencer." }; render(); hook.erreur(); return; } a.consentAt = Date.now(); S.step = 0; pleinEcran(); eveille(); reprendTemps(); va("cand"); saveDraft(true); },
  suivant() { suivant(); if (S.fini && !S.draft) termine(); }, retour,
  touche: d => touche(d.n), calcOk() { calcOk(); }, calcPasse() { calcOk(true); }, calcVa(d) { S.draft.calcI = +d.i; S.errs = null; saveDraft(); render(); },
  tousJours() { const a = S.draft.answers; a.dispo = a.dispo || {}; a.dispo.jours = (a.dispo.jours || []).length === 7 ? [] : [...D.JOURS]; if (S.errs) delete S.errs["draft.answers.dispo.jours"]; saveDraft(); render(); },
  mailOk(d) { S.draft.answers.email = d.v; saveDraft(); render(); }, corrige() { S.draft.corrige = true; render(); }, sigClear() { S.draft.answers.signature = ""; saveDraft(); render(); },
  quitter() { demandeCode({ titre: "Arrêter le test", sous: "Code du responsable", ok: () => { S.modal = { k: "quitter" }; render(); } }); },
  stopGarde() { const t = etape().t; S.modal = null; finir(t); libere(); toast("Réponses gardées"); }, stopEfface() { S.draft = null; dropDraft(); libere(); },
  deverrouille: codeReprise, codeNon: fermeCode, codeSecours() { S.pin?.secours?.fait(); },
  retrouve() { demandeCode({ titre: "Test en cours", sous: "Code du responsable", noir: true, ok: () => { S.modal = { k: "retrouve" }; render(); }, secours: { txt: "Reprendre le test sans connexion", apres: 60e3, fait: () => repriseTest(true) } }); },
  reprendre() { repriseTest(false); }, oublier() { S.resume = null; dropDraft(); va("home"); },
  finiRH() { demandeCode({ titre: "Code du responsable", noir: true, garde: true, ok: () => { S.modal = { k: "apres" }; render(); }, secours: { txt: "Revenir à l'accueil", apres: 5e3, fait: libere } }); },
  async oralFini() { const id = S.fini?.id; S.modal = null; quittePlein(); dort(); await entreRH("afaire"); if (byId(id)) ouvreOral(id); else if (S.view === "afaire") toast("Le dossier n'est pas encore arrivé. Notez l'oral dès que la connexion revient.", "bad"); },
  accueilFini() { api.forget(); libere(); },
  rh() { if (S.rh.on) { va(S.rh.last); return; } demandeCode({ titre: "Espace RH", garde: true, ok: () => entreRH() }); },
  va(d) { if (["afaire", "liste", "planning", "vivier"].includes(d.v)) S.rh.last = d.v; if (d.v === "reglages") S.form.regl = null; va(d.v); if (Date.now() - S.rh.at > 90e3) load({ quiet: true }); },
  ferme_rh: quitteRH, quitteVerrou: quitteRH, actualise() { load(); }, envoie() { flush(true).then(() => load({ quiet: true })); render(); },
  copieRefus(d) { const x = file().find(y => y.id === d.id); if (x) download("dossier-" + fileSlug((x.doc.answers?.prenom || "") + "-" + (x.doc.answers?.nom || "")) + ".json", JSON.stringify(x, null, 1), "application/json"); S.busy["copie" + d.id] = true; render(); }, retireRefus: d => retire(d.id),
  ouvre: d => ouvreFiche(d.id, d.tab), tache(d) { if (d.k === "oral") ouvreOral(d.id); else if (d.k === "msg") ouvreMsg(d.id, d.t); else ouvreFiche(d.id, d.tab); },
  tab(d) { const o = $(".onf"), haut = o ? parseFloat(getComputedStyle(o).top) || 0 : 0, colle = o && o.getBoundingClientRect().top <= haut + 2; S.rh.tab = d.tab; render(); if (colle) { const av = $(".onf").previousElementSibling; window.scrollTo(0, window.scrollY + av.getBoundingClientRect().bottom + 26 - haut); } },
  fStatut(d) { S.rh.f.statut = d.v; render(); }, fZero() { Object.assign(S.rh.f, { q: "", statut: "", resto: "", poste: "" }); render(); }, comp() { S.rh.comp = !S.rh.comp; S.rh.sel = []; render(); },
  sem(d) { const w = S.rh.week, n = +d.v; S.rh.week = n ? new Date(w.getFullYear(), w.getMonth(), w.getDate() + 7 * n) : startOfWeek(new Date()); render(); },
  oral: d => ouvreOral(d.id || S.rh.id), oralFerme() { saveOralDraft(); S.oral = null; S.oralId = null; va("detail"); }, oralSave,
  statut: d => changeStatut(d.id || S.rh.id, d.v), refuser(d) { S.modal = { k: "refus", id: d.id || S.rh.id, motif: byId(d.id || S.rh.id)?.motifRefus || "" }; render(); },
  async refuse2() { const { id, motif } = S.modal; S.modal = null; if (await patch(id, { statut: "refuse", motifRefus: motif }, { hist: "Statut : Refusé (" + motif + ")" })) ouvreMsg(id, "refus"); },
  reessai() { const c = cur(); formEssai(c, true); S.rh.tab = "essai"; render(); window.scrollTo(0, 0); },
  msg: d => ouvreMsg(d.id || S.rh.id, d.t), msgCopie: () => noteMsg("copie"), msgEnvoi(d) { const v = d.via; setTimeout(() => noteMsg(v), 400); return "lien"; }, ferme() { S.modal = null; render(); },
  prolonge(d) { const c = byId(d.id); if (c.answers.consentVivier && (c.keepFrom || 0) < c.createdAt + D.KEEP_DAYS * DAY - DAY) patch(c.id, { keepFrom: Math.min(Date.now(), c.createdAt + D.KEEP_DAYS * DAY) }, { hist: "Dossier gardé plus longtemps", ok: "Dossier gardé plus longtemps" }); else { S.modal = { k: "accord", id: d.id }; render(); } },
  prolonge2() { const id = S.modal.id; S.modal = null; patch(id, { keepFrom: Date.now(), accordGarde: Date.now() }, { hist: "Dossier gardé 6 mois de plus, avec son accord", ok: "Dossier gardé 6 mois de plus" }); },
  supprime(d) { S.modal = { k: "suppr", id: d.id }; render(); }, async supprime2() { const id = S.modal.id; S.modal = null; render(); if (await remove(id)) { toast("Dossier supprimé"); va(S.rh.last === "detail" ? "liste" : S.rh.last); } else render(); },
  noteTexte(d) { patch(S.rh.id, { manual: { [d.k]: +d.v } }); }, noteAdd() { const t = String(S.form.note || "").trim(); if (!t) return; S.form.note = ""; const e = document.getElementById("f-form-note"); if (e) e.value = ""; patch(S.rh.id, { notes: { [Date.now()]: { t } } }); },
  async essaiSave() { const c = cur(), f = S.form.essai; if (!f.date) { toast("Choisissez la date de l'essai.", "bad"); return; } if (!f.resto) { toast("Choisissez le restaurant.", "bad"); return; } if (f.fin <= f.debut) { toast("L'heure de fin doit être après le début.", "bad"); return; }
    const change = !c.essai || ["date", "debut", "resto"].some(k => c.essai[k] !== f[k]), neuf = c.essai && (c.essai.resultat || "prevu") !== "prevu" && c.essai.date !== f.date, p = { essai: { date: f.date, debut: f.debut, fin: f.fin, resto: f.resto, responsable: String(f.responsable || "").trim(), note: String(f.note || "").trim(), resultat: c.essai && !neuf ? c.essai.resultat || "prevu" : "prevu" } };
    if (change) p.essai.planAt = Date.now(); if (neuf) p.essai.bilan = null; if (["nouveau", "a_revoir", "vivier", "refuse"].includes(c.statut)) p.statut = "essai"; if (await patch(c.id, p, { hist: "Essai prévu le " + fmtDate(f.date) + " à " + f.debut + ", " + f.resto, ok: change ? "Essai planifié" : "Essai mis à jour" })) { S.form.essai = null; render(); } },
  async essaiDel(d) { const c = byId(d.id), p = { essai: null }; if (c.statut === "essai") p.statut = "a_revoir"; S.form.essai = null; await patch(c.id, p, { hist: "Essai annulé", ok: "Essai annulé" }); S.form.essai = null; render(); },
  ics() { const c = cur(), e = c.essai, z = s => s.replace(/[,;\\]/g, "\\$&").replace(/\n/g, "\\n"), t = h => e.date.replace(/-/g, "") + "T" + h.replace(":", "") + "00"; download("essai-" + fileSlug(nom(c)) + ".ics", ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Chic Chicken//Recrutement//FR", "BEGIN:VEVENT", "UID:" + c.id + "@recrutement", "DTSTAMP:" + new Date().toISOString().replace(/[-:]|\.\d+/g, ""), "DTSTART:" + t(e.debut || "11:00"), "DTEND:" + t(e.fin || "15:00"), "SUMMARY:" + z("Essai : " + nom(c) + " (" + c.poste + ")"), "LOCATION:" + z("Chic Chicken " + (e.resto || "")), "DESCRIPTION:" + z("Avec " + (e.responsable || "") + "\nTél. " + (c.answers.tel || "")), "BEGIN:VALARM", "TRIGGER:-PT1H", "ACTION:DISPLAY", "DESCRIPTION:Essai", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n"), "text/calendar"); },
  docVoir: d => docVoir(d.id), docZoom() { S.modal.zoom = !S.modal.zoom; render(); }, docDel(d) { S.modal = { k: "docs", ids: [d.id] }; render(); }, docDelTous() { S.modal = { k: "docs", ids: cur().docs.map(d => d.id) }; render(); }, async docDel2() { const ids = S.modal.ids; S.modal = null; if (await delDocs(cur(), ids)) toast(ids.length > 1 ? "Documents effacés" : "Document effacé"); },
  async pdf() { const c = cur(); if (!c || S.busy.pdf) return; S.busy.pdf = true; render(); try { const { bytes, manque } = await dossierPdf(c); download("dossier-" + fileSlug(nom(c)) + ".pdf", bytes, "application/pdf"); toast(manque.length ? "PDF prêt, sans : " + manque.join(", ") : "PDF prêt", manque.length ? "bad" : ""); } catch (e) { console.error(e); toast("Le PDF n'a pas pu être créé. Rechargez l'app et réessayez.", "bad"); } S.busy.pdf = false; render(); },
  async ficheEng() { const c = cur(); S.busy.fiche = true; render(); try { const x = await fichePdf(c); download("engagement-" + fileSlug(nom(c)) + ".pdf", x, "application/pdf"); toast("Fiche prête"); } catch (e) { console.error(e); toast("La fiche n'a pas pu être créée. Rechargez l'app et réessayez.", "bad"); } S.busy.fiche = false; render(); },
  csv: exportCsv,
  async codeSave() { const g = S.form.regl; if (!/^\d{4}$/.test(g.p1)) { toast("Le code doit avoir 4 chiffres.", "bad"); return; } if (g.p1 !== g.p2) { toast("Les deux codes ne sont pas les mêmes.", "bad"); return; } try { await api.setPin(g.p1); for (const i of ["p1", "p2"]) { g[i] = ""; const e = document.getElementById("f-form-regl-" + i); if (e) e.value = ""; } document.activeElement?.blur(); render(); toast("Code changé"); } catch (e) { if (e.code === "auth") verrouRH(e.error); else toast(e.code === "net" ? "Pas de connexion : le code n'est pas changé." : "Le code n'est pas changé. Réessayez.", "bad"); } },
  tplZero() { const g = S.form.regl; delete S.set.tpl[g.tplK]; saveSet(); g.tpl = MODELES.find(m => m[0] === g.tplK)[2]; render(); toast("Texte d'origine repris"); },
  demo() { S.rh.demo = true; S.rh.list = exemples(); S.rh.status = "ready"; S.rh.at = Date.now(); S.rh.sel = []; S.rh.last = "afaire"; va("afaire"); },
  demoFin() { forgetDocs(); S.rh.demo = false; S.rh.list = []; S.rh.status = "idle"; S.rh.at = 0; S.rh.sel = []; S.rh.comp = false; S.rh.id = null; S.oral = null; S.rh.last = "afaire"; va("afaire"); load(); },
  async installe() { const e = S.installe; if (!e) return; S.installe = null; e.prompt(); render(); }, recharge() { saveDraft(true); saveOralDraft(); S.recharge = true; location.reload(); }
};
function termine() { va("fini"); }
function libere() { S.kiosk = { locked: false, reason: "", at: 0 }; S.fini = null; S.pin = null; S.modal = null; S.draft = null; quittePlein(); dort(); va("home"); }
function repriseTest(sans) { const t = S.resume; if (!t) { va("home"); return; } S.draft = t.draft; S.step = t.step || 0; S.resume = null; S.modal = null; S.view = t.view === "intro" ? "intro" : "cand"; reprise(sans); window.scrollTo(0, 0); }
async function oralSave() {
  const id = S.oralId, o = S.oral; if (!D.ORAL.some(([k]) => o[k])) { S.errs = { oral: "Donnez au moins une note avant d'enregistrer." }; render(); return; }
  S.busy.oral = true; render(); const L = {}; for (const [k, v] of Object.entries(o.langues || {})) if (v) L[k] = v;
  const ok = await patch(id, { oral: { ...o, langues: L, date: Date.now() } }, { hist: "Entretien oral noté", ok: "Évaluation enregistrée" }); S.busy.oral = false;
  if (ok) { mem.del("oral." + id); S.oral = null; S.oralId = null; S.rh.tab = "resume"; va("detail"); } else render();
}
function exportCsv() {
  const q = v => { let t = String(v ?? ""); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; }, a = c => c.answers;
  const cols = [["Nom", nom], ["Téléphone", c => a(c).tel], ["E-mail", c => a(c).email], ["Adresse", c => adresse(a(c))], ["Date de naissance", c => (a(c).naissance ? fmtDate(a(c).naissance) : "")], ["Âge", c => age(a(c).naissance)], ["Nationalité", c => nation(a(c))], ["Permis", c => a(c).permis], ["Numéro AVS", c => a(c).avs], ["Poste", c => c.poste], ["Restaurant", c => c.resto], ["Date de l'entretien", c => fmtDate(c.createdAt)], ["Note sur 100", c => scoreOf(c).pct], ["Note provisoire", c => (scoreOf(c).fini ? "non" : "oui")], ["Statut", c => statut(c.statut)], ["Motif de refus", c => c.motifRefus], ["Avis du responsable", c => c.oral?.reco], ["Expérience", c => a(c).exp.duree], ["Langues", c => langs(a(c)).map(([l, v]) => langName(a(c), l) + " (" + v + ")").join(", ")], ["Jours", c => a(c).dispo.jours.join(" ")], ["Créneaux", c => a(c).dispo.creneaux], ["Week-end", c => a(c).dispo.weekend], ["Peut commencer", c => a(c).dispo.libre], ["Jour d'essai", c => (c.essai ? fmtDate(c.essai.date) : "")], ["Résultat de l'essai", c => (c.essai ? D.RESULTATS.find(r => r[0] === (c.essai.resultat || "prevu"))?.[1] : "")], ["À surveiller", c => alertes(c).map(x => x[1]).join(", ")], ["Suppression prévue", c => (expireAt(c) ? fmtDate(expireAt(c)) : "")]];
  download("candidats-chic-chicken-" + isoDay() + ".csv", "\ufeff" + [cols.map(c => q(c[0])).join(";"), ...filtre().map(c => cols.map(x => q(x[1](c))).join(";"))].join("\r\n"), "text/csv;charset=utf-8");
}

/* ---------- Événements ---------- */
document.addEventListener("click", ev => {
  const p = ev.target.closest("[data-pin]"); if (p) { toucheCode(p.dataset.pin); return; }
  const e = ev.target.closest("[data-a]"), l = ev.target.closest("a[href]"); if (S.view !== "home") garde();
  if (S.rh.demo && l && /^(tel:|sms:|mailto:|https:\/\/wa\.me)/.test(l.getAttribute("href"))) { ev.preventDefault(); toast("Exemple : rien n'est envoyé."); if (e) ACT.ferme(); return; }
  if (!e || e.disabled) return; const f = ACT[e.dataset.a]; if (!f) return; if (e.tagName !== "A") ev.preventDefault(); f({ ...e.dataset });
});
const nid = (p, v) => p.split(".").reduceRight((o, k) => ({ [k]: o }), v);
function lu(el) {
  const p = el.dataset.m; if (el.dataset.multi) { const L = (getP(S, p) || []).filter(x => x !== el.value); if (el.checked) L.push(el.value); return L; }
  if (el.type === "checkbox") return el.checked; return el.dataset.num ? +el.value : el.value;
}
function range(el) {
  const p = el.dataset.m, v = lu(el);
  if (p.startsWith("c.")) { const q = p.slice(2), avant = getP(cur(), q); if (String(avant ?? "") === String(v ?? "")) return; const o = {}; if (q === "essai.resultat") o.hist = "Essai : " + (D.RESULTATS.find(r => r[0] === v)?.[1] || v); if (/^suivi\.\w+\.avis$/.test(q)) o.hist = "Suivi : " + v; if (/^embauche\.items\./.test(q) && v === true) o.hist = "Embauche : " + (D.EMB.find(x => x[0] === q.split(".")[2])?.[1] || ""); patch(S.rh.id, nid(q, typeof v === "string" ? v.trim() : v), o); return; }
  setP(S, p, v); if (S.errs) delete S.errs[p]; apres(p, v, el); if (S.draft) saveDraft(); if (S.oral) { saveOralDraft(); if (S.errs) delete S.errs.oral; }
}
function apres(p, v) {
  const a = S.draft?.answers;
  if (p.startsWith("draft.nais.")) { const { j, m, a: an } = S.draft.nais, d = j && m && an ? an + "-" + pad(m) + "-" + pad(j) : "", x = dayOf(d); a.naissance = x && x.getDate() === +j ? d : ""; if (S.errs) delete S.errs["draft.answers.naissance"]; }
  if (p === "draft.answers.npa") { const z = String(v).trim(); if (D.NPA[z] && !String(a.ville || "").trim()) { a.ville = D.NPA[z]; if (S.errs) delete S.errs["draft.answers.ville"]; } if (!a.pays && /^\d{4,5}$/.test(z)) { a.pays = z.length === 4 ? "Suisse" : "France"; if (S.errs) delete S.errs["draft.answers.pays"]; } }
  if (p === "draft.answers.telInd" && S.errs) delete S.errs["draft.answers.telSaisi"];
  if (p === "draft.answers.telSaisi" && /^\s*0?6/.test(v) && a.telInd === "+41" && String(v).replace(/\D/g, "").length >= 10) a.telInd = "+33";
  if (p === "draft.answers.avsPlusTard" && S.errs) delete S.errs["draft.answers.avs"];
  if (p.startsWith("draft.answers.autresNon.") && S.errs) delete S.errs["draft.answers.autres." + p.slice(24)];
  if (p === "modal.t") changeModele(v);
  if (p === "form.regl.tplK") S.form.regl.tpl = S.set.tpl?.[v] || MODELES.find(m => m[0] === v)[2];
  if (p.startsWith("form.regl.") && !/\.(p1|p2|tplK)$/.test(p)) {
    const g = S.form.regl; S.set.noms = [...new Set(g.noms.split(",").map(x => x.trim()).filter(Boolean))].slice(0, 12); S.set.telRh = g.telRh.trim(); S.set.restos = Object.fromEntries(D.RESTOS.map(r => [r, { adr: String(g.adr[r] || "").trim() }]).filter(([r, x]) => x.adr && x.adr !== D.RESTO_ADR[r]));
    S.set.tpl = S.set.tpl || {}; const o = MODELES.find(m => m[0] === g.tplK)[2]; if (g.tpl.trim() && g.tpl !== o) S.set.tpl[g.tplK] = g.tpl; else delete S.set.tpl[g.tplK]; saveSet(); toast("Réglage enregistré");
  }
}
document.addEventListener("input", ev => {
  const el = ev.target, p = el.dataset?.m; if (!p || ["radio", "checkbox"].includes(el.type) || el.tagName === "SELECT") return;
  if (el.dataset.fmt === "avs") { const pos = el.value.slice(0, el.selectionStart).replace(/\D/g, "").length, f = avsFmt(el.value); if (f !== el.value) { el.value = f; let i = 0, n = 0; while (i < f.length && n < pos) { if (/\d/.test(f[i])) n++; i++; } if (f[i] === "." && pos && ev.inputType !== "deleteContentBackward") i++; el.setSelectionRange(i, i); } }
  if (el.dataset.test) dictee(el, p); if (p.startsWith("c.") || el.dataset.regl) { if (el.dataset.regl) setP(S, p, el.value); return; }
  const err = S.errs?.[p]; setP(S, p, el.value); if (S.draft) saveDraft(); if (S.oral) saveOralDraft(); if (err) { delete S.errs[p]; render(); } else if (el.dataset.live) render();
});
document.addEventListener("change", ev => {
  const el = ev.target; if (el.dataset?.fichier) { envoiDocs(el); return; } if (el.dataset?.aChange === "selec") { const i = el.dataset.id; S.rh.sel = el.checked ? [...S.rh.sel, i].slice(-3) : S.rh.sel.filter(x => x !== i); render(); return; }
  if (!el.dataset?.m) return; range(el); if (!el.dataset.m.startsWith("c.")) render();
});
async function envoiDocs(el) { const c = cur(), f = [...(el.files || [])]; el.value = ""; if (!c || !f.length) return; S.busy.doc = true; render(); const err = await addDocs(c, f, S.form.docType || D.DOC_TYPES[0]); S.busy.doc = false; render(); toast(err || (f.length > 1 ? "Documents ajoutés" : "Document ajouté"), err ? "bad" : ""); }
/* En plein écran, certains Android posent le clavier par-dessus la page : on remonte le champ dans la moitié haute */
const tactile = matchMedia("(pointer:coarse)"), saisie = e => e?.matches?.('textarea,input:not([type=radio],[type=checkbox],[type=file],[type=date])'); let tSaisie = 0;
document.addEventListener("focusin", ev => { const e = ev.target; if (!tactile.matches || !saisie(e)) return; clearTimeout(tSaisie); document.documentElement.classList.add("saisie"); tSaisie = setTimeout(() => { if (document.activeElement !== e) return; const r = e.getBoundingClientRect(), h = Math.min(window.innerHeight * 0.5, window.visualViewport?.height || 1e4); if (r.bottom > h || r.top < 100) (e.closest(".fen") || window).scrollBy({ top: r.top - 150, behavior: "smooth" }); }, 320); });
document.addEventListener("focusout", () => { clearTimeout(tSaisie); tSaisie = setTimeout(() => { if (!saisie(document.activeElement)) document.documentElement.classList.remove("saisie"); }, 200); });
/* Texte arrivé d'un seul coup (dictée, traduction, texte tout prêt du clavier) : simplement signalé à la RH */
const lon = new WeakMap(); document.addEventListener("focusin", e => { if (e.target.dataset?.test) lon.set(e.target, e.target.value); });
function dictee(el, p) {
  const av = lon.get(el) ?? "", ap = el.value; lon.set(el, ap); let i = 0; while (i < av.length && av[i] === ap[i]) i++; const plus = ap.length - av.length, mis = ap.slice(i, i + Math.max(0, plus));
  if (plus >= 16 && mis.trim().split(/\s+/).length >= 3) { const a = S.draft?.answers; if (!a) return; const k = p.endsWith("fr.t1") ? "fr1" : p.endsWith("fr.t2") ? "fr2" : p.endsWith("en.t1") ? "en" : "autres"; a.dictee = a.dictee || {}; a.dictee[k] = (a.dictee[k] || 0) + 1; }
}
document.addEventListener("keydown", ev => {
  if (S.pin) { if (/^\d$/.test(ev.key)) { ev.preventDefault(); toucheCode(ev.key); } else if (ev.key === "Backspace") { ev.preventDefault(); toucheCode("b"); } else if (ev.key === "Escape" && !S.pin.fixe) fermeCode(); return; }
  if (ev.key === "Escape" && S.modal && !["retrouve", "apres"].includes(S.modal.k)) { ACT.ferme(); return; }
  const sai = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "");
  if (S.view === "cand" && !S.kiosk.locked && !S.modal && !sai && etape().caisse) { if (/^\d$/.test(ev.key)) touche(ev.key); else if (ev.key === "." || ev.key === ",") touche("."); else if (ev.key === "Backspace") { ev.preventDefault(); touche("x"); } else if (ev.key === "Enter" && document.activeElement?.tagName !== "BUTTON") { calcOk(); } return; }
  if (ev.key === "Enter" && ev.target.tagName === "INPUT" && !["radio", "checkbox"].includes(ev.target.type)) ev.target.blur();
});
onRetour(() => {
  if (S.kiosk.locked && candView()) return; if (S.pin && !S.pin.fixe) { fermeCode(); return; } if (S.pin) return; if (S.modal) { if (!["retrouve", "apres"].includes(S.modal.k)) ACT.ferme(); return; }
  if (S.view === "cand") { if (S.step > 0 || S.draft.calcI) retour(); } else if (S.view === "prepa") ACT.accueil(); else if (S.view === "oral") ACT.oralFerme(); else if (S.view === "detail") va(S.rh.last); else if (S.view === "compare") va("liste"); else if (rhView() && S.view !== "afaire") { S.rh.last = "afaire"; va("afaire"); }
});

/* ---------- Réseau, envois en attente, mise à jour ---------- */
window.addEventListener("online", () => { S.net = true; flush(true); if (S.rh.on && !S.rh.locked) load({ quiet: true }); render(); }); window.addEventListener("offline", () => { S.net = false; render(); });
setInterval(() => { const n = enAttente().length; if (n && navigator.onLine !== false) flush().then(() => { if (enAttente().length < n && S.rh.on && !S.rh.locked) load({ quiet: true }); }); if (S.rh.on && !S.rh.locked && !S.rh.demo && !document.hidden && Date.now() - S.rh.at > 5 * 60e3) load({ quiet: true }); }, 15e3);
document.addEventListener("visibilitychange", () => { if (!document.hidden) { if (S.rh.on && !S.rh.locked && !S.rh.demo && Date.now() - S.rh.at > 60e3) load({ quiet: true }); versionNeuve(); } });
let vuV = 0;
async function versionNeuve() {
  if (VERSION === "dev" || S.view !== "home" || S.pin || Date.now() - vuV < 10 * 60e3 || navigator.onLine === false) return; vuV = Date.now();
  try { const v = (await (await fetch("version.json", { cache: "no-store" })).json()).v; if (v && v !== VERSION && S.view === "home" && !S.pin && mem.get("maj") !== v) { mem.set("maj", v); location.reload(); } } catch (e) { }
}
setInterval(versionNeuve, 11 * 60e3);
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); S.installe = e; if (S.view === "home") render(); }); window.addEventListener("appinstalled", () => { S.installe = null; render(); });
window.addEventListener("error", () => { saveDraft(true); saveOralDraft(); });

/* ---------- Démarrage ---------- */
Object.defineProperty(S, "c", { get: cur });
menage(); S.resume = findDraft(); if (S.resume) S.view = "retrouve";
render(); flush(true); setTimeout(versionNeuve, 4000);
if ("serviceWorker" in navigator && VERSION !== "dev") window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => { }));
try { navigator.storage?.persist?.(); } catch (e) { }
