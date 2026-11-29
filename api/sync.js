/* Synchronisation de la progression entre appareils.
 *
 * Un seul point d'entree : POST /api/sync { code, state }.
 * L'appareil envoie son etat, le serveur le fusionne avec celui qui est stocke
 * et renvoie le resultat fusionne, que l'appareil adopte. Les deux appareils
 * convergent donc sans qu'aucun ne puisse ecraser le travail de l'autre.
 *
 * Stockage : table kanji_sync d'une base Postgres Neon (voir scripts/init-db.mjs).
 * DATABASE_URL est injectee par l'integration Vercel et ne quitte jamais le serveur.
 */

const CODE_RE = /^[a-z0-9]{12}$/;
const MAX_CARDS = 500;
const MAX_DAYS = 2000;
const MAX_BOX = 6;

function num(v, d = 0) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : d;
}

/* On ne stocke jamais ce que le client envoie tel quel : tout est recopie
   champ par champ, avec des bornes. */
function cleanState(s) {
  if (!s || typeof s !== 'object' || !s.cards || typeof s.cards !== 'object') return null;

  const cards = {};
  let n = 0;
  for (const [id, c] of Object.entries(s.cards)) {
    if (n >= MAX_CARDS) break;
    if (!/^\d{1,4}$/.test(id) || !c || typeof c !== 'object') continue;
    cards[id] = {
      seen: !!c.seen,
      box: Math.min(MAX_BOX, num(c.box)),
      due: num(c.due),
      lapses: num(c.lapses),
      ctx: num(c.ctx),
      reps: num(c.reps),
    };
    n++;
  }

  const days = {};
  let d = 0;
  if (s.days && typeof s.days === 'object') {
    for (const [key, v] of Object.entries(s.days)) {
      if (d >= MAX_DAYS) break;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !v || typeof v !== 'object') continue;
      days[key] = { a: num(v.a), n: num(v.n) };
      d++;
    }
  }

  return {
    v: 2,
    cards,
    days,
    answers: num(s.answers),
    goal: Math.max(5, Math.min(200, num(s.goal, 20))),
    autoplay: !!s.autoplay,
  };
}

/* Fusion carte par carte : on garde la version la plus travaillee.
   Plus de repetitions l'emporte ; a egalite, l'echeance la plus lointaine. */
function mergeStates(stored, incoming) {
  if (!stored) return incoming;

  const cards = Object.assign({}, stored.cards);
  for (const [id, c] of Object.entries(incoming.cards)) {
    const a = cards[id];
    if (!a) { cards[id] = c; continue; }
    if (c.reps !== a.reps) cards[id] = c.reps > a.reps ? c : a;
    else if (c.due !== a.due) cards[id] = c.due > a.due ? c : a;
    else cards[id] = c.box >= a.box ? c : a;
  }

  const days = Object.assign({}, stored.days);
  for (const [key, v] of Object.entries(incoming.days)) {
    const a = days[key];
    days[key] = a ? { a: Math.max(a.a, v.a), n: Math.max(a.n, v.n) } : v;
  }

  return {
    v: 2,
    cards,
    days,
    answers: Math.max(stored.answers, incoming.answers),
    /* les reglages suivent l'appareil que l'on est en train d'utiliser */
    goal: incoming.goal,
    autoplay: incoming.autoplay,
  };
}

/* Coeur de la synchro, independant du transport et du stockage :
   `store` expose read(code) et write(code, state). Teste directement. */
async function handleSync(store, body) {
  if (!body || typeof body !== 'object') {
    return { status: 400, body: { error: 'requete illisible' } };
  }

  const code = String(body.code || '').toLowerCase();
  if (!CODE_RE.test(code)) {
    return { status: 400, body: { error: 'code de synchronisation invalide' } };
  }

  const incoming = cleanState(body.state);
  if (!incoming) {
    return { status: 400, body: { error: 'progression illisible' } };
  }

  let merged;
  try {
    const stored = cleanState(await store.read(code));
    merged = mergeStates(stored, incoming);
    await store.write(code, merged);
  } catch {
    return { status: 502, body: { error: 'base de synchronisation indisponible' } };
  }

  return { status: 200, body: { state: merged, at: Date.now() } };
}

/* Stockage reel : Postgres (Neon). */
function neonStore() {
  const { neon } = require('@neondatabase/serverless');
  const sql = neon(process.env.DATABASE_URL);
  return {
    async read(code) {
      const rows = await sql`select state from kanji_sync where code = ${code}`;
      return rows[0] ? rows[0].state : null;
    },
    async write(code, state) {
      await sql`
        insert into kanji_sync (code, state, updated_at)
        values (${code}, ${JSON.stringify(state)}::jsonb, now())
        on conflict (code) do update
          set state = excluded.state, updated_at = now()
      `;
    },
  };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'methode non supportee' });
    return;
  }
  if (!process.env.DATABASE_URL) {
    res.status(503).json({ error: 'synchronisation non configuree sur le serveur' });
    return;
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = null; }
  }

  const out = await handleSync(neonStore(), body);
  res.status(out.status).json(out.body);
};

module.exports.handleSync = handleSync;
module.exports.cleanState = cleanState;
module.exports.mergeStates = mergeStates;
