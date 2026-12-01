# Kanji Ichinichi

> **Projet personnel.** La seule donnée stockée côté serveur est la progression des cartes, rattachée à un code aléatoire de 12 caractères (aucun nom, aucun email). L'accès à la base passe par la variable d'environnement `DATABASE_URL`, absente de ce dépôt.

![Kanji Ichinichi : une session de découverte](docs/screenshot.png)

**Démo** : https://kanji-ichinichi.vercel.app · **Stack** : HTML / CSS / JavaScript sans framework · fonction serverless Vercel · Postgres (Neon).

- Sessions courtes : découvrir, réviser, tout mélanger ; objectif quotidien et série de jours.
- Synchronisation entre appareils par un simple code aléatoire, sans compte ni email.

Flashcards pour les 105 kanji du JLPT N5, avec une phrase d'exemple par kanji.

En ligne : https://kanji-ichinichi.vercel.app

- `dist/` : le site statique (HTML, CSS, JS), sans étape de build.
- `api/sync.js` : fonction serverless Vercel qui synchronise la progression (variable d'environnement `DATABASE_URL`).
- `scripts/init-db.mjs` : crée la table utilisée par la synchronisation.
- `test/` : tests de la fonction de synchronisation (`npm test`).
