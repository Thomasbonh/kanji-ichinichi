/* Cree la table de synchronisation sur la base Neon du projet.
   A lancer une seule fois : npm run init-db
   DATABASE_URL vient de .env.local (vercel env pull) ou de l'environnement. */
import { readFileSync } from 'node:fs';
import { neon } from '@neondatabase/serverless';

let url = process.env.DATABASE_URL;
if (!url) {
  try {
    const env = readFileSync(new URL('../.env.local', import.meta.url), 'utf8');
    const m = env.match(/^DATABASE_URL="?([^"\n\r]+)"?/m);
    if (m) url = m[1];
  } catch {}
}
if (!url) {
  console.error('DATABASE_URL introuvable. Lance d abord : vercel env pull');
  process.exit(1);
}

const sql = neon(url);
await sql`
  create table if not exists kanji_sync (
    code       text primary key,
    state      jsonb       not null,
    updated_at timestamptz not null default now()
  )
`;
const [{ count }] = await sql`select count(*)::int as count from kanji_sync`;
console.log('table kanji_sync prete, ' + count + ' carnet(s) enregistre(s)');
