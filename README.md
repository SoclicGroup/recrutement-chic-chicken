# Recrutement Chic Chicken

App d'entretien pour les restaurants Chic Chicken : le candidat répond seul sur la tablette, le responsable voit la note dans l'espace RH, protégé par un code.

En ligne : https://soclicgroup.github.io/recrutement-chic-chicken/

## Où se trouve quoi

| Dossier | Contenu |
| --- | --- |
| `src/js/data.js` | Listes, questions, réponses attendues, barème |
| `src/js/cand.js` | Parcours du candidat |
| `src/js/rh.js`, `fiche.js`, `messages.js`, `pdf.js` | Espace RH, fiche, messages prêts, documents à imprimer |
| `src/js/score.js` | Note sur 100, points à surveiller, « à faire » |
| `src/js/store.js`, `api.js` | Sauvegarde sur la tablette, envoi, base de données (Supabase) |
| `src/js/kiosk.js` | Code, verrouillage, plein écran, inactivité |
| `src/style.css` | Apparence |
| `tests/` | Tests automatiques sur une base locale |

`index.html`, `sw.js`, `version.json` et `assets/` sont fabriqués par la construction : ne pas les modifier à la main.

## Changer quelque chose

```
npm install
npm run build
npm test
```

Les tests ont besoin de Google Chrome et d'une base Postgres locale préparée avec `tests/base-locale.sql` (réglages en haut de `tests/passerelle.mjs`). Ils ne touchent jamais la vraie base.

Pour publier : pousser sur `main`. Les tablettes prennent la nouvelle version toutes seules quand elles sont sur l'écran d'accueil.

## À ne jamais faire

- Écrire le code de l'espace RH dans ce dépôt : il est public.
- Mettre ici un dossier, une photo ou un document de candidat.
