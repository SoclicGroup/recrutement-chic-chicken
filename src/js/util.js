/* Petites fonctions partagées */
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const ENT = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ENT[c]);
/* Valeur d'un champ : l'espace avant une ponctuation est protégé, pour que la mise en forme du texte (typo) ne touche jamais une saisie. */
export const escVal = v => esc(v).replace(/ (?=[?!:;»])/g, "&#32;").replace(/« /g, "«&#32;");
/* Texte fixe de l'app : apostrophes et espaces insécables. N'agit que sur le texte entre les balises. */
export const typo = html => html.replace(/>([^<]+)(?=<)/g, (m, t) => ">" + t
  .replace(/([\p{L}])'(?=[\p{L}«])/gu, "$1’").replace(/ ([?!:;»])/g, "\u00a0$1").replace(/« /g, "«\u00a0"));

export const isObj = v => v != null && typeof v === "object" && !Array.isArray(v);
export const getP = (o, p) => p.split(".").reduce((a, k) => (a == null ? a : a[k]), o);
export function setP(o, p, v) {
  const ks = p.split("."); let a = o;
  ks.slice(0, -1).forEach(k => { if (a[k] == null || typeof a[k] !== "object") a[k] = {}; a = a[k]; });
  a[ks.at(-1)] = v;
}
export const clone = o => (o == null ? o : JSON.parse(JSON.stringify(o)));
/* Même règle que la fonction de fusion côté base : objets fusionnés, listes et valeurs remplacées. */
export function merge(a, b) {
  if (!isObj(a) || !isObj(b)) return clone(b);
  const r = { ...a };
  for (const [k, v] of Object.entries(b)) r[k] = isObj(v) && isObj(a[k]) ? merge(a[k], v) : clone(v);
  return r;
}
export const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
  const r = crypto.getRandomValues(new Uint8Array(1))[0] & 15; return (c === "x" ? r : (r & 3) | 8).toString(16);
}));

/* ---------- Dates ---------- */
export const DAY = 864e5;
export const pad = n => String(n).padStart(2, "0");
export const isoDay = (d = new Date()) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
export const isIso = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(new Date(s + "T12:00:00"));
export const dayOf = iso => (isIso(iso) ? new Date(iso + "T12:00:00") : null);
export const addDays = (iso, n) => { const d = dayOf(iso); if (!d) return ""; d.setDate(d.getDate() + n); return isoDay(d); };
export function addMonths(iso, n) {
  const d = dayOf(iso); if (!d) return ""; const j = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(j, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return isoDay(d);
}
export const daysTo = iso => { const d = dayOf(iso); if (!d) return null; return Math.round((d - dayOf(isoDay())) / DAY); };
export function startOfWeek(d) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }
export const fmtDate = t => { const d = typeof t === "string" ? dayOf(t) : t ? new Date(t) : null; return d && !isNaN(d) ? d.toLocaleDateString("fr-CH", { day: "2-digit", month: "2-digit", year: "numeric" }) : "—"; };
export const fmtShort = t => { const d = typeof t === "string" ? dayOf(t) : t ? new Date(t) : null; return d && !isNaN(d) ? d.toLocaleDateString("fr-CH", { weekday: "short", day: "numeric", month: "short" }).replace(/\.(?= |$)/g, "").replace(",", "") : ""; };
export const fmtLong = t => { const d = typeof t === "string" ? dayOf(t) : t ? new Date(t) : null; return d && !isNaN(d) ? d.toLocaleDateString("fr-CH", { weekday: "long", day: "numeric", month: "long" }) : ""; };
export const fmtDateTime = t => (t ? new Date(t).toLocaleString("fr-CH", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).replace(",", "") : "");
export const fmtDur = s => (s < 60 ? Math.round(s) + " s" : Math.floor(s / 60) + " min" + (Math.round(s % 60) ? " " + pad(Math.round(s % 60)) + " s" : ""));
export function age(iso) {
  const b = dayOf(iso); if (!b) return null; const n = new Date();
  let a = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--;
  return a;
}
/* « aujourd'hui », « demain », « il y a 3 jours »… */
export function rel(iso) {
  const n = daysTo(iso); if (n == null) return "";
  if (n === 0) return "aujourd'hui"; if (n === 1) return "demain"; if (n === -1) return "hier";
  return n > 0 ? (n < 7 ? "dans " + n + " jours" : fmtShort(iso)) : n > -7 ? "il y a " + -n + " jours" : fmtShort(iso);
}

/* ---------- Nombres et textes ---------- */
export const fmtCHF = n => Number(n).toFixed(2);
export const r1 = n => String(Math.round(n * 10) / 10).replace(".", ",");
export const parseNum = s => { if (s == null || String(s).trim() === "") return null; const n = parseFloat(String(s).replace(/[^\d,.\-]/g, "").replace(",", ".")); return isNaN(n) ? null : n; };
export const plur = (n, un, des) => n + " " + (n > 1 ? des || un + "s" : un);
export const plain = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/ł/g, "l");
export const cap = s => { s = String(s || ""); return s.charAt(0).toUpperCase() + s.slice(1); };
/* « jean-PIERRE  de la tour » → « Jean-Pierre de la Tour » seulement si tout est en minuscules ou en majuscules */
export function tidyName(s) {
  s = String(s || "").replace(/\s+/g, " ").trim(); if (!s) return s;
  if (s !== s.toLowerCase() && s !== s.toUpperCase()) return s;
  return s.toLowerCase().replace(/(^|[\s'’-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
}

/* ---------- Téléphone ---------- */
export const PAYS_TEL = [["+41", "Suisse +41"], ["+33", "France +33"], ["", "Autre pays"]];
export function telDigits(ind, v) {
  let t = String(v || "").trim(); const plus = /^(\+|00)/.test(t); let d = t.replace(/\D/g, "");
  if (plus) { if (/^00/.test(t)) d = d.slice(2); return d; }
  if (!ind) return d;
  const cc = ind.slice(1); d = d.replace(/^0/, ""); if (d.startsWith(cc) && d.length > 9) d = d.slice(cc.length).replace(/^0/, "");
  return cc + d;
}
export function telOk(ind, v) {
  const d = telDigits(ind, v);
  if (d.startsWith("41")) return /^41[1-9]\d{8}$/.test(d);
  if (d.startsWith("33")) return /^33[1-9]\d{8}$/.test(d);
  return d.length >= 8 && d.length <= 15 && (!!ind || /^\s*(\+|00)/.test(String(v)));
}
export function telFmt(d) {
  d = String(d || "").replace(/\D/g, "");
  if (/^41\d{9}$/.test(d)) return "+41 " + d.slice(2, 4) + " " + d.slice(4, 7) + " " + d.slice(7, 9) + " " + d.slice(9);
  if (/^33\d{9}$/.test(d)) return "+33 " + d.slice(2, 3) + " " + d.slice(3).replace(/(\d\d)(?=\d)/g, "$1 ");
  return d ? "+" + d : "";
}
/* Numéro international d'un ancien dossier (« 076 123 45 67 ») pour appeler ou écrire */
export function telIntl(v) {
  const t = String(v || "").trim(); if (!t) return "";
  if (/^(\+|00)/.test(t)) return telDigits("", t);
  const d = t.replace(/\D/g, ""); if (/^06\d{8}$/.test(d)) return "33" + d.slice(1);
  return /^0\d{9}$/.test(d) ? "41" + d.slice(1) : d;
}

/* ---------- Numéro AVS (756 + 9 chiffres + clé de contrôle) ---------- */
export const avsDigits = v => String(v || "").replace(/\D/g, "").slice(0, 13);
export const avsFmt = v => { const d = avsDigits(v); return [d.slice(0, 3), d.slice(3, 7), d.slice(7, 11), d.slice(11, 13)].filter(Boolean).join("."); };
export function avsOk(v) {
  const d = avsDigits(v); if (!/^756\d{10}$/.test(d)) return false;
  const s = [...d.slice(0, 12)].reduce((t, c, i) => t + +c * (i % 2 ? 3 : 1), 0); return (10 - (s % 10)) % 10 === +d[12];
}

/* ---------- E-mail ---------- */
export const mailOk = v => /^[^\s@<>"']+@[^\s@<>"']+\.[A-Za-z]{2,}$/.test(String(v || "").trim());
const DOMS = ["gmail.com", "hotmail.com", "outlook.com", "bluewin.ch", "icloud.com", "yahoo.fr", "yahoo.com", "hotmail.fr", "outlook.fr", "live.fr", "live.com", "orange.fr", "free.fr", "laposte.net", "gmx.ch", "sunrise.ch", "protonmail.com", "proton.me"];
function lev(a, b) { const p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let q = i - 1; p[0] = i; for (let j = 1; j <= b.length; j++) { const t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, q + (a[i - 1] === b[j - 1] ? 0 : 1)); q = t; } } return p[b.length]; }
export function mailHint(v) {
  const m = String(v || "").trim().toLowerCase().match(/^([^@\s]+)@([^@\s]+)$/); if (!m || DOMS.includes(m[2])) return "";
  const best = DOMS.map(d => [lev(m[2], d), d]).sort((a, b) => a[0] - b[0])[0]; return best[0] > 0 && best[0] <= 2 ? m[1] + "@" + best[1] : "";
}

/* ---------- Tirage reproductible (séries de questions, ordre des réponses) ---------- */
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function shuffled(n, seed) { const r = rng(seed), a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ---------- Mémoire de l'appareil (peut être refusée : on continue sans) ---------- */
export const mem = {
  get(k, d = null) { try { const v = localStorage.getItem("rcc." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem("rcc." + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem("rcc." + k); } catch (e) { } },
  keys() { try { return Object.keys(localStorage).filter(k => k.startsWith("rcc.")).map(k => k.slice(4)); } catch (e) { return []; } }
};

export function download(name, data, type = "application/octet-stream") {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.rel = "noopener";
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 20000);
}
export const fileSlug = s => plain(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "candidat";
