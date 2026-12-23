/* Éléments d'interface réutilisés partout.
   data-m = chemin dans l'état S où la saisie est rangée ; data-a = action au toucher. */
import { esc, escVal, getP } from "./util.js";
import { ICONES } from "./icons.js";
import { S } from "./state.js";

/* Logo tracé en vectoriel à partir du fichier fourni (C noir ou blanc, crête rouge) */
export const LOGO_C = "M384.7 289.5C365.6 307.7 339.3 322.6 316.6 328C288.4 334.8 249.7 321.9 223.9 297.3L219.2 292.8L212.9 294.8C116 324.7 50.6 405.2 33.8 515C31.2 532.5 30.6 574.3 32.8 592C45.5 694.1 101.5 766.8 192.5 799.3C258.7 823 333.8 827.1 402 810.9C415.3 807.7 438 800.5 454 794L436 676C383.5 698.7 317.7 698.1 270.4 675C229.7 655.2 203.2 612.2 197.9 557.5C192.6 503.2 222.1 443.8 266.2 420C285.2 409.8 321.6 402 350.6 402C371 402 396.5 406.2 417.2 412.9L429.1 417L454.8 296.9L392.8 281.9Z";
export const LOGO_K = "M394.3 32.1C368.4 35.4 348.5 46.8 321.3 73.8C313.1 81.8 302 92.1 296.5 96.7L286.5 104.9 284.8 97.9C275 58.3 227.3 45.8 197.9 75.2C184.4 88.8 176.9 115 173.8 159.7L172.7 175.9 167.7 171.4C149.8 155.3 115.9 146.4 101.2 153.9C77.8 165.8 88.7 225.7 119.9 257.1C137.2 274.4 151.4 277.8 179.5 271.3C207.7 264.8 220.6 267.6 238.5 284C262.6 306 293 317.7 312.9 312.6C333.8 307.2 363.4 286.9 389.1 260.2C438.1 209.4 467.2 149.7 467.4 99.5C467.5 80.9 466.6 76.2 460.7 64C448.3 38.6 426.1 27.9 394.3 32.1Z";
export const logo = (h, c = "#000", cls = "") => `<svg class="logo ${cls}" viewBox="28 26 444 802" ${h ? `height="${h}" width="${Math.round(h * 444 / 802)}"` : ""} role="img" aria-label="Chic Chicken"><path fill="${c}" d="${LOGO_C}"/><path fill="#ED1E24" d="${LOGO_K}"/></svg>`;
export const ic = (n, s = 20) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[n] || ""}</svg>`;
/* Texte affiché avec apostrophes typographiques (jamais pour ce que le candidat a écrit) */
export const T = v => esc(v).replace(/(\p{L})&#39;(?=\p{L})/gu, "$1’");
export const at = o => Object.entries(o || {}).map(([k, v]) => (v == null || v === false ? "" : ` ${k}="${esc(v)}"`)).join("");
/* Bouton : b("Texte", "action", { cls, ic, d:{id:…}, off }) */
export const b = (txt, a, { cls = "", ic: i = "", fin = "", d = {}, off = false, lab = "", type = "button" } = {}) =>
  `<button type="${type}" class="b ${cls}" data-a="${a}"${at(Object.fromEntries(Object.entries(d).map(([k, v]) => ["data-" + k, v])))}${lab ? ` aria-label="${esc(lab)}"` : ""}${off ? " disabled" : ""}>${i ? ic(i) : ""}${txt}${fin ? ic(fin) : ""}</button>`;

export const val = p => getP(S, p);
const pid = p => "f-" + p.replace(/[^\w]+/g, "-");
const paires = o => (Array.isArray(o) ? o : [o, o]);
export function chips(p, opts, { multi = false, cls = "", sauve = "", plus = "" } = {}) {
  const cur = val(p);
  return `<div class="chips ${cls}" role="${multi ? "group" : "radiogroup"}" aria-labelledby="${pid(p)}-l">${opts.map(paires).map(([v, l]) => `<label class="chip"><input type="${multi ? "checkbox" : "radio"}" name="${esc(p)}" data-m="${esc(p)}"${multi ? ' data-multi="1"' : ""}${sauve ? ` data-s="${sauve}"` : ""} value="${esc(v)}"${(multi ? (cur || []).includes(v) : String(cur ?? "") === String(v)) ? " checked" : ""}><span>${T(l)}</span></label>`).join("")}${plus}</div>`;
}
export function choix(p, opts, ordre) {
  const cur = val(p), o = ordre || opts.map((_, i) => i), court = Math.max(...opts.map(x => x.length)) <= 26;
  return `<div class="lchoix ${court ? "court" : ""}" role="radiogroup" aria-labelledby="${pid(p)}-l">${o.map(i => `<label class="choix"><input type="radio" name="${esc(p)}" data-m="${esc(p)}" value="${i}"${String(cur ?? "") === String(i) ? " checked" : ""}><span>${T(opts[i])}</span></label>`).join("")}</div>`;
}
export const inp = (p, { type = "text", d = {}, ...a } = {}) => `<input class="t" id="${pid(p)}" type="${type}" data-m="${esc(p)}" value="${escVal(val(p) ?? "")}"${at({ autocomplete: "off", maxlength: 200, ...a })}${at(Object.fromEntries(Object.entries(d).map(([k, v]) => ["data-" + k, v])))}>`;
export const area = (p, { d = {}, ...a } = {}) => `<textarea class="t" id="${pid(p)}" data-m="${esc(p)}"${at({ autocomplete: "off", maxlength: 3000, ...a })}${at(Object.fromEntries(Object.entries(d).map(([k, v]) => ["data-" + k, v])))}>${escVal(val(p) ?? "")}</textarea>`;
export function sel(p, opts, { ph = "Choisir…", sauve = "", lab = "" } = {}) {
  const cur = val(p) ?? "", op = o => { const [v, l] = paires(o); return `<option value="${esc(v)}"${String(cur) === String(v) ? " selected" : ""}>${T(l)}</option>`; };
  const gr = opts[0] && opts[0].g ? opts.map(g => `<optgroup label="${T(g.g)}">${g.o.map(op).join("")}</optgroup>`).join("") : opts.map(op).join("");
  return `<select class="t" id="${pid(p)}" data-m="${esc(p)}"${sauve ? ` data-s="${sauve}"` : ""}${lab ? ` aria-label="${esc(lab)}"` : ""}>${ph !== null ? `<option value="">${T(ph)}</option>` : ""}${gr}</select>`;
}
/* Champ : titre, aide, contenu, message d'erreur. p sert à retrouver la question oubliée. */
export function field(p, label, html, { opt = false, aide = "", cls = "", groupe = false } = {}) {
  const e = S.errs && S.errs[p];
  const tag = groupe ? "div" : "label", lien = groupe ? ` id="${pid(p)}-l"` : ` for="${pid(p)}"`;
  return `<div class="field ${cls}${e ? " bad" : ""}" data-field="${esc(p)}">${label ? `<${tag} class="lab"${lien}>${label}${opt ? ' <span class="opt">(facultatif)</span>' : ""}</${tag}>` : ""}${aide ? `<div class="aide">${aide}</div>` : ""}${html}${e ? `<div class="ferr" role="alert">${ic("alerte")}<span>${e}</span></div>` : ""}</div>`;
}
export const fc = (p, label, opts, o = {}) => field(p, label, chips(p, opts, o), { ...o, groupe: true });
export const fi = (p, label, o = {}, f = {}) => field(p, label, inp(p, o), f);
export const fa = (p, label, o = {}, f = {}) => field(p, label, area(p, o), f);
export const fs = (p, label, opts, o = {}, f = {}) => field(p, label, sel(p, opts, o), f);
export const coche = (p, html, { cls = "", sauve = "" } = {}) => `<label class="coche ${cls}"><input type="checkbox" data-m="${esc(p)}"${sauve ? ` data-s="${sauve}"` : ""}${val(p) ? " checked" : ""}><span>${html}</span></label>`;
export const bandeau = (t, html, i = "info") => `<div class="bandeau ${t}">${ic(i)}<div>${html}</div></div>`;
export const kv = rows => `<dl class="kv">${rows.filter(r => r && r[1] !== undefined).map(([k, v]) => `<dt>${k}</dt><dd>${v === "" || v == null ? "—" : v}</dd>`).join("")}</dl>`;
export const sec = (titre, corps, droite = "") => `<section class="sec"><div class="st"><h2>${titre}</h2>${droite}</div>${corps}</section>`;
/* Note de 1 à 5, une ligne par critère */
export const note5 = (p, lab, hint = "", sauve = "") => { const cur = val(p); return `<div class="notes5"><div><div class="lab">${T(lab)}</div>${hint ? `<div class="aide">${T(hint)}</div>` : ""}</div><div class="n5" role="radiogroup" aria-label="${esc(lab)}">${[1, 2, 3, 4, 5].map(n => `<label><input type="radio" name="${esc(p)}" data-m="${esc(p)}" data-num="1"${sauve ? ` data-s="${sauve}"` : ""} value="${n}"${+cur === n ? " checked" : ""} aria-label="${n} sur 5"><span>${n}</span></label>`).join("")}</div></div>`; };
/* Signature : tracé (nouveaux dossiers) ou image (première version) */
export const sigOk = s => typeof s === "string" && /^[ML\d .-]{5,60000}$/.test(s);
export const signature = s => (sigOk(s) ? `<svg class="sigv" viewBox="0 0 600 200" role="img" aria-label="Signature du candidat"><path d="${s}" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>` : /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(s || "") ? `<img class="sigv" src="${s}" alt="Signature du candidat">` : "");
