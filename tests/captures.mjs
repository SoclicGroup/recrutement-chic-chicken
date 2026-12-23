/* Captures d'écran de tous les écrans, pour les regarder */
import { navigateur, serveur, contexte, page, zero, code, a, CAPT } from "./outils.mjs"; import { remplit } from "./remplit.mjs";
const quoi = process.argv[2] || "tout", s = await serveur(), n = await navigateur(); await zero();
const T = process.argv[3] === "nuit" ? { nuit: { w: 1280, h: 800, sombre: true }, nuitel: { w: 390, h: 844, mobile: true, dpr: 2, sombre: true } } : { pay: { w: 1280, h: 800 }, por: { w: 800, h: 1280 }, tel: { w: 390, h: 844, mobile: true, dpr: 2 } };
for (const [k, o] of Object.entries(T)) {
  const { ctx } = await contexte(n, o), { p, erreurs } = await page(ctx, s.url), c = async x => { await p.waitForTimeout(120); await p.screenshot({ path: `${CAPT}/${k}-${x}.png` }); }, cp = async x => { await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(120); await p.screenshot({ path: `${CAPT}/${k}-${x}.png`, fullPage: true }); };
  if (quoi === "tout" || quoi === "cand") { await c("01-accueil"); await a(p, "nouveau"); await c("02-prepa"); await remplit(p, { capture: c, pleine: cp, poste: k === "por" ? "Aide-cuisine" : "Équipier polyvalent" }); await c("30-fini"); await a(p, "finiRH"); await c("31-code"); await code(p); await p.waitForSelector(".fen"); await c("32-apres"); await a(p, "accueilFini"); }
  if (quoi === "tout" || quoi === "rh") {
    await a(p, "rh"); await c("40-code"); await code(p); await p.waitForSelector("#afaire"); if (await p.$('[data-a="demo"]')) { await c("41-vide"); await a(p, "demo"); } else { await a(p, "va", '[data-v="reglages"]'); await a(p, "demo"); }
    await cp("42-afaire"); for (const v of ["liste", "planning", "vivier", "stats", "reglages"]) { await a(p, "va", `[data-v="${v}"]`); await cp("43-" + v); }
    await a(p, "va", '[data-v="liste"]'); await a(p, "comp"); for (const i of [1, 2, 3]) await p.click(`.lg label:nth-child(${i})`); await c("44-comparer"); await a(p, "va", '[data-v="compare"]'); await cp("45-compare"); await a(p, "va", '[data-v="liste"]'); await a(p, "comp");
    await p.click("text=Karim Benali"); await cp("50-resume"); for (const t of ["tests", "reponses", "essai", "embauche", "documents", "histo"]) { await a(p, "tab", `[data-tab="${t}"]`); await cp("51-" + t); }
    await a(p, "msg", '[data-id="exemple-1"]'); await c("52-message"); await a(p, "ferme"); await a(p, "tab", '[data-tab="resume"]'); await p.click('[data-a="oral"]'); await cp("53-oral"); await a(p, "oralFerme"); await a(p, "refuser"); await c("54-refus"); await a(p, "ferme");
    await a(p, "va", '[data-v="liste"]'); await p.click("text=Marta Costa"); await a(p, "tab", '[data-tab="embauche"]'); await cp("55-embauche");
  }
  if (erreurs.length) console.log(k, erreurs); await ctx.close();
}
await n.close(); s.ferme(); process.exit(0);
