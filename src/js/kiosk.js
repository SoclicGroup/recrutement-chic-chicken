/* Tablette en libre-service : verrouillage, plein écran, bouton retour, inactivité, code */
import { S, render, toast, candView, rhView } from "./state.js";
import { api } from "./api.js";
import { fmtDur } from "./util.js";
import { ic, b, logo, T } from "./ui.js";
import { saveDraft, saveOralDraft } from "./store.js";
import { pauseTemps, reprendTemps } from "./cand.js";

/* ---------- Code ----------
   o : { titre, sous, garde (garder le code pour l'espace RH), ok(), non(), secours:{ txt, apres (ms), fait() } } */
let pause = 0, faux = 0;
export function demandeCode(o) { S.pin = { ...o, net: false, netAt: 0 }; S.pinVal = ""; S.pinErr = ""; S.pinBusy = false; render(); }
export function fermeCode() { const f = S.pin?.non; S.pin = null; S.pinVal = ""; S.pinErr = ""; render(); if (f) f(); }
export async function toucheCode(k) {
  if (!S.pin || S.pinBusy) return;
  if (k === "b") { S.pinVal = S.pinVal.slice(0, -1); render(); return; }
  if (Date.now() < pause) { render(); return; }
  if (!/^\d$/.test(k) || S.pinVal.length >= 4) return;
  S.pinVal += k; S.pinErr = ""; if (S.pinVal.length < 4) { render(); return; }
  const code = S.pinVal, o = S.pin; S.pinBusy = true; render();
  const r = await api.check(code, !!o.garde); S.pinBusy = false; S.pinVal = "";
  if (S.pin !== o) { if (r.ok && o.garde) api.forget(); return; }
  if (r.ok) { faux = 0; S.pin = null; S.net = true; o.ok(); return; }
  if (r.error === "net") { S.net = false; S.pin.net = true; S.pin.netAt = S.pin.netAt || Date.now(); S.pinErr = "Pas de connexion : le code ne peut pas être vérifié."; }
  else if (r.error === "locked") { S.pinErr = "Trop de codes faux. Réessayez dans 15 minutes."; pause = Date.now() + 30e3; }
  else { faux++; S.pinErr = "Code faux."; if (faux >= 3) pause = Date.now() + 30e3 * Math.min(4, faux - 2); }
  render();
}
export function vueCode() {
  const o = S.pin; if (!o) return ""; const att = Math.ceil((pause - Date.now()) / 1000), sec = o.secours, reste = sec && o.net ? Math.ceil((o.netAt + sec.apres - Date.now()) / 1000) : null;
  const corps = `<div class="code"><h2>${o.titre || "Code du responsable"}</h2><div class="pts" aria-hidden="true">${[0, 1, 2, 3].map(i => `<i class="${i < S.pinVal.length ? "on" : ""}"></i>`).join("")}</div>
    <div class="cmsg ${S.pinErr ? "bad" : ""}" role="status">${S.pinBusy ? "Vérification…" : att > 0 ? (S.pinErr ? S.pinErr + " " : "") + "Nouvel essai dans " + att + " s." : S.pinErr || o.sous || ""}</div>
    <div class="clav">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-pin="${n}">${n}</button>`).join("")}${o.fixe ? "<span></span>" : `<button type="button" data-a="codeNon" aria-label="Annuler">${ic("x", 28)}</button>`}<button type="button" data-pin="0">0</button><button type="button" data-pin="b" aria-label="Effacer">${ic("retour", 28)}</button></div>
    ${reste != null ? (reste > 0 ? `<p class="petit">Sans connexion, vous pourrez continuer dans ${reste} s.</p>` : b(sec.txt, "codeSecours", { cls: "xs" })) : ""}${o.bas || ""}</div>`;
  return o.noir ? `<div class="plein-ecran noir" role="dialog" aria-modal="true" aria-label="Code">${o.haut || ""}${corps}</div>` : `<div class="voile" role="dialog" aria-modal="true" aria-label="Code"><div class="fen etroite">${corps}</div></div>`;
}

/* ---------- Test verrouillé ---------- */
export function verrouille(raison) { if (!candView() || S.kiosk.locked) return; try { document.activeElement?.blur(); } catch (e) { } pauseTemps(); S.pin = null; S.modal = null; S.kiosk = { locked: true, reason: raison, at: Date.now() }; avertit(0); saveDraft(true); render(); }
export function reprise(sansCode) {
  const a = S.draft?.answers; if (a && sansCode) (a.reprises = a.reprises || []).push({ t: Date.now(), sansCode: true });
  S.kiosk = { locked: false, reason: "", at: 0 }; S.pin = null; der = Date.now(); pleinEcran(); eveille(); reprendTemps(); saveDraft(true); render();
}
export const codeReprise = () => demandeCode({ titre: "Reprendre le test", sous: "Code du responsable", noir: true, ok: () => reprise(false), secours: { txt: "Continuer sans connexion", apres: 60e3, fait: () => reprise(true) } });
export const vueVerrou = () => `<div class="plein-ecran noir" role="dialog" aria-modal="true" aria-label="Écran verrouillé">${logo(110, "#fff")}<h1>Écran verrouillé</h1><p>${T(S.kiosk.reason)}</p><p>Appelez le responsable : vos réponses sont gardées.</p>${b("Déverrouiller", "deverrouille", { cls: "blanc", ic: "cadenas" })}</div>`;

/* ---------- Plein écran et écran allumé ---------- */
let fs = false, veille = null;
/* iPad : Safari sort du plein écran dès qu'on tape au clavier, on ne le demande donc pas. L'app posée sur l'écran d'accueil y est déjà. */
export const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
export function pleinEcran() { if (ios || matchMedia("(display-mode:fullscreen)").matches) return; try { const e = document.documentElement; if (!document.fullscreenElement && e.requestFullscreen) e.requestFullscreen({ navigationUI: "hide" }).then(() => { fs = true; }).catch(() => { }); } catch (e) { } }
export function quittePlein() { fs = false; try { if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); } catch (e) { } }
export async function eveille() { try { if (navigator.wakeLock && !veille) { veille = await navigator.wakeLock.request("screen"); veille.addEventListener("release", () => { veille = null; }); } } catch (e) { } }
export function dort() { try { veille?.release(); } catch (e) { } veille = null; }

/* ---------- Bouton « retour » de la tablette : il ne fait plus sortir de l'app ---------- */
export function garde() { try { if (!history.state?.garde) history.pushState({ garde: 1 }, ""); } catch (e) { } }
let surRetour = () => { }; export const onRetour = f => { surRetour = f; };
window.addEventListener("popstate", () => { if (candView() || S.view === "fini" || S.view === "prepa" || rhView()) { surRetour(); setTimeout(garde, 0); } });

/* ---------- Inactivité ---------- */
const CAND = 4 * 60e3, RH = 5 * 60e3, ORAL = 12 * 60e3, PREV = 60e3;
let der = Date.now(), parti = 0, inactif = null;
export const actif = () => { der = Date.now(); };
function avertit(s) {
  if (!inactif) { inactif = document.createElement("div"); inactif.className = "inactif"; inactif.setAttribute("role", "alert"); inactif.hidden = true; document.body.appendChild(inactif); }
  inactif.hidden = !s; if (s) inactif.textContent = "Toujours là ? Touchez l’écran. Verrouillage dans " + s + " s.";
}
let verrouRH = () => { }; export const onVerrouRH = f => { verrouRH = f; };
["pointerdown", "keydown", "input", "wheel", "touchstart"].forEach(t => document.addEventListener(t, () => { der = Date.now(); if (inactif && !inactif.hidden) avertit(0); }, { capture: true, passive: true }));
function controle() {
  const i = Date.now() - der;
  if (candView() && !S.kiosk.locked) { if (i > CAND + PREV) verrouille("Pas d'activité depuis plusieurs minutes."); else if (i > CAND) avertit(Math.ceil((CAND + PREV - i) / 1000)); }
  else if (S.rh.on && !S.rh.locked && i > (S.view === "oral" ? ORAL : RH)) { saveOralDraft(); verrouRH(); }
  else if (["apres", "retrouve"].includes(S.modal?.k) && i > 2 * 60e3) { S.modal = null; api.forget(); render(); }
  if (S.pin && (Date.now() < pause + 1500 || S.pin.net)) render();
}
setInterval(controle, 1000);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { if (candView()) { parti = Date.now(); pauseTemps(); saveDraft(true); } if (S.oral) saveOralDraft(); return; }
  controle();
  if (!candView()) { parti = 0; return; }
  eveille(); reprendTemps();
  if (parti) { const s = Math.max(1, Math.round((Date.now() - parti) / 1000)), a = S.draft.answers; (a.sorties = a.sorties || []).push({ t: parti, s }); parti = 0; if (S.kiosk.locked) { saveDraft(true); return; } verrouille("L'application a été quittée pendant " + fmtDur(s) + "."); }
});
document.addEventListener("fullscreenchange", () => { if (document.fullscreenElement) { fs = true; return; } if (fs && candView() && !S.kiosk.locked) { fs = false; verrouille("Le plein écran a été quitté."); } else fs = false; });
for (const t of ["paste", "drop"]) document.addEventListener(t, e => { if (candView()) { e.preventDefault(); toast("Le copier-coller est désactivé pendant le test."); } }, true);
for (const t of ["copy", "cut", "contextmenu", "dragstart"]) document.addEventListener(t, e => { if (candView() || S.view === "fini") e.preventDefault(); }, true);
window.addEventListener("beforeunload", e => { if (candView() && !S.kiosk.locked && !S.recharge) { saveDraft(true); e.preventDefault(); e.returnValue = ""; } });
window.addEventListener("pagehide", () => { saveDraft(true); saveOralDraft(); });
export const installee = () => matchMedia("(display-mode:standalone),(display-mode:fullscreen)").matches || navigator.standalone === true;
