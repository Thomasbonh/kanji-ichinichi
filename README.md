# Kanji Ichinichi

Flashcards pour les 105 kanji du JLPT N5, avec une phrase d'exemple par kanji.

En ligne : https://kanji-ichinichi.vercel.app

- `dist/` : le site statique (HTML, CSS, JS), sans étape de build.
- `api/sync.js` : fonction serverless Vercel qui synchronise la progression (variable d'environnement `DATABASE_URL`).
- `scripts/init-db.mjs` : crée la table utilisée par la synchronisation.
- `test/` : tests de la fonction de synchronisation (`npm test`).
