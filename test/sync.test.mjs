/* Tests de la synchronisation : fusion entre deux appareils et filtrage des entrees.
   Le stockage est remplace par une Map en memoire — aucune base n'est touchee.
   Lancer avec : npm test */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { handleSync } = require('../api/sync.js');

const db = new Map();
const store = {
  async read(code) { return db.has(code) ? db.get(code) : null; },
  async write(code, state) { db.set(code, state); },
};
const post = (body) => handleSync(store, body);

const CODE = 'abcdefghjkmn';
const card = (reps, box, due) => ({ seen: true, box, due, lapses: 0, ctx: 0, reps });
let pass = 0, fail = 0;
const check = (name, cond, extra) => {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra !== undefined ? '  -> ' + JSON.stringify(extra) : '')); }
};

console.log('\nAppareil A envoie sa progression (base vide)');
let r = await post({ code: CODE, state: {
  cards: { 0: card(3, 2, 5000), 5: card(1, 1, 3000) },
  days: { '2026-10-18': { a: 10, n: 5 } }, answers: 11, goal: 20, autoplay: false,
} });
check('accepte', r.status === 200, r.body);
check('carte 0 conservee', r.body.state.cards[0].reps === 3);

console.log('\nAppareil B (en retard sur la carte 0, en avance sur la 1)');
r = await post({ code: CODE, state: {
  cards: { 0: card(1, 1, 1000), 1: card(2, 1, 4000) },
  days: { '2026-10-18': { a: 4, n: 2 }, '2026-10-19': { a: 7, n: 3 } }, answers: 7, goal: 30, autoplay: true,
} });
const m = r.body.state;
check('carte 0 = la plus travaillee (A, 3 reps)', m.cards[0].reps === 3, m.cards[0]);
check('carte 1 recuperee de B', m.cards[1] && m.cards[1].reps === 2, m.cards[1]);
check('carte 5 de A pas perdue', m.cards[5] && m.cards[5].reps === 1, m.cards[5]);
check('jour partage = max', m.days['2026-10-18'].a === 10 && m.days['2026-10-18'].n === 5, m.days['2026-10-18']);
check('jour propre a B ajoute', m.days['2026-10-19'].a === 7, m.days['2026-10-19']);
check('total rappels = max', m.answers === 11, m.answers);
check('reglages suivent l appareil courant', m.goal === 30 && m.autoplay === true, { goal: m.goal, autoplay: m.autoplay });

console.log('\nAppareil A renvoie son ancien etat : il ne doit rien ecraser');
r = await post({ code: CODE, state: {
  cards: { 0: card(3, 2, 5000), 5: card(1, 1, 3000) },
  days: { '2026-10-18': { a: 10, n: 5 } }, answers: 11, goal: 20, autoplay: false,
} });
const m2 = r.body.state;
check('carte 1 de B toujours la', m2.cards[1] && m2.cards[1].reps === 2, m2.cards[1]);
check('jour de B toujours la', !!m2.days['2026-10-19'], m2.days);
check('total rappels conserve', m2.answers === 11, m2.answers);

console.log('\nUn appareil neuf qui rejoint le carnet recupere tout');
r = await post({ code: CODE, state: { cards: {}, days: {}, answers: 0, goal: 20, autoplay: false } });
check('rien n est efface par un appareil vide', Object.keys(r.body.state.cards).length === 3, Object.keys(r.body.state.cards));
check('historique conserve', r.body.state.answers === 11, r.body.state.answers);

console.log('\nEgalite de repetitions : l echeance la plus lointaine gagne');
db.clear();
await post({ code: CODE, state: { cards: { 0: card(2, 1, 1000) }, days: {}, answers: 2, goal: 20 } });
r = await post({ code: CODE, state: { cards: { 0: card(2, 3, 9000) }, days: {}, answers: 2, goal: 20 } });
check('echeance la plus lointaine retenue', r.body.state.cards[0].due === 9000, r.body.state.cards[0]);

console.log('\nEntrees invalides');
check('code trop court refuse', (await post({ code: 'abc', state: { cards: {} } })).status === 400);
check('code avec caracteres interdits refuse', (await post({ code: 'ABCDEF../x!!', state: { cards: {} } })).status === 400);
check('etat absent refuse', (await post({ code: CODE, state: null })).status === 400);
check('corps vide refuse', (await post(null)).status === 400);
db.clear();
r = await post({ code: CODE, state: { cards: { 0: { reps: -5, box: 999, due: 'x', seen: 1 } }, days: { 'pas-une-date': { a: 3 } }, answers: -2, goal: 9999 } });
const c = r.body.state.cards[0];
check('valeurs aberrantes bornees', c.reps === 0 && c.box === 6 && c.due === 0 && c.seen === true, c);
check('date invalide ignoree', !r.body.state.days['pas-une-date'], r.body.state.days);
check('objectif borne a 200', r.body.state.goal === 200, r.body.state.goal);

console.log('\nBase indisponible');
const ko = { read() { throw new Error('base coupee'); }, write() {} };
r = await handleSync(ko, { code: CODE, state: { cards: {}, days: {}, answers: 0 } });
check('erreur de base -> 502, pas de plantage', r.status === 502, r.body);

console.log('\n' + pass + ' tests passes, ' + fail + ' echecs');
process.exit(fail ? 1 : 0);
