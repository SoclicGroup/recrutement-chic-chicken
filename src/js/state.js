/* État de l'application (une seule source pour tout l'affichage) */
import { startOfWeek, mem } from "./util.js";
export const S = {
  view: "home", step: 0, draft: null, errs: null, errTop: "",
  resume: null,                       // test interrompu retrouvé au démarrage
  oral: null, oralId: null,           // évaluation orale en cours
  kiosk: { locked: false, reason: "", at: 0 },
  pin: null, pinVal: "", pinErr: "", pinBusy: false,
  modal: null, toast: "", net: navigator.onLine !== false,
  rh: {
    on: false, locked: false, demo: false, list: [], status: "idle", at: 0, id: null, tab: "resume", last: "afaire", sel: [],
    f: { q: "", statut: "", resto: "", poste: "", sort: "score", presto: "", vresto: "", vposte: "" }, week: startOfWeek(new Date())
  },
  form: {},                           // saisies en cours dans l'espace RH (essai, message, réglages…)
  busy: {},
  set: { noms: [], restos: {}, tpl: {}, telRh: "", ...mem.get("reglages", {}) }
};
export const saveSet = () => mem.set("reglages", S.set);
/* render() est branché au démarrage, pour éviter les importations en boucle */
export const hook = { render: () => { }, toast: () => { } };
export const render = () => hook.render();
export const toast = (m, t) => hook.toast(m, t);
export const candView = () => (S.view === "cand" || S.view === "intro") && !!S.draft;
export const rhView = () => ["afaire", "liste", "planning", "vivier", "stats", "detail", "compare", "reglages", "oral"].includes(S.view);
