/* Zone de signature : enregistrée comme un tracé léger (et non une image) */
import { S, render } from "./state.js";
import { $ } from "./util.js";
import { saveDraft } from "./store.js";
const W = 600, H = 200; let trait = null;
const parse = d => (d ? d.split("M").filter(Boolean).map(s => s.split("L").map(p => p.trim().split(" ").map(Number))) : []);
export const longueur = d => parse(d).reduce((t, s) => t + s.slice(1).reduce((u, p, i) => u + Math.hypot(p[0] - s[i][0], p[1] - s[i][1]), 0), 0);
function dessine(cv) {
  const x = cv.getContext("2d"); x.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); x.clearRect(0, 0, W, H); x.lineWidth = 3; x.lineCap = x.lineJoin = "round"; x.strokeStyle = "#000";
  for (const s of [...parse(S.draft?.answers.signature), ...(trait ? [trait] : [])]) { x.beginPath(); s.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); if (s.length === 1) x.lineTo(s[0][0] + 0.1, s[0][1]); x.stroke(); }
}
export function branche() {
  const cv = $("#sig"); if (!cv) return; const r = cv.getBoundingClientRect(), k = Math.min(3, window.devicePixelRatio || 1), w = Math.round(r.width * k), h = Math.round(r.height * k);
  if (w && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; }
  dessine(cv); if (cv.dataset.pret) return; cv.dataset.pret = "1";
  const pos = e => { const b = cv.getBoundingClientRect(); return [Math.round(Math.max(0, Math.min(W, (e.clientX - b.left) / b.width * W))), Math.round(Math.max(0, Math.min(H, (e.clientY - b.top) / b.height * H)))]; };
  cv.addEventListener("pointerdown", e => { if (trait) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) { } trait = [pos(e)]; trait.pid = e.pointerId; dessine(cv); });
  cv.addEventListener("pointermove", e => { if (!trait || e.pointerId !== trait.pid) return; for (const ev of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = pos(ev), q = trait.at(-1); if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= 2.5) trait.push(p); } dessine(cv); });
  const fin = e => {
    if (!trait || e.pointerId !== trait.pid) return; const a = S.draft?.answers;
    const d = "M" + trait.map(p => p.join(" ")).join("L"); trait = null;
    if (a && (a.signature || "").length + d.length < 40000) { a.signature = (a.signature || "") + d; saveDraft(); }
    if (S.errs?.["draft.answers.signature"]) { delete S.errs["draft.answers.signature"]; } render();
  };
  cv.addEventListener("pointerup", fin); cv.addEventListener("pointercancel", fin);
}
window.addEventListener("resize", () => branche());
