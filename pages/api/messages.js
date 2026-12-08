import { handler, fail } from '../../lib/api';
import { q } from '../../lib/db';

// Messages envoyés depuis la page Contact du site
export default handler(async (req) => {
  if (req.method === 'GET') return q('SELECT * FROM messages ORDER BY lu, created_at DESC LIMIT 500');
  if (req.method === 'PUT') {
    await q('UPDATE messages SET lu=$2 WHERE id=$1', [Number(req.body?.id) || 0, req.body?.lu !== false]);
    return { ok: true };
  }
  fail('Méthode non supportée', 405);
}, { module: 'messages' });
