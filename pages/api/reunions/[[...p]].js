import { handler, fail, str, isDate, journal } from '../../../lib/api';
import { q, one } from '../../../lib/db';

function nettoyer(b) {
  const titre = str(b.titre, 200);
  if (!titre) fail('Indiquez le titre de la réunion');
  if (!isDate(b.date_reunion)) fail('Indiquez la date');
  return [titre, b.date_reunion, str(b.heure, 40), str(b.lieu, 200), str(b.participants, 2000), str(b.ordre_du_jour, 4000),
    str(b.compte_rendu, 12000), str(b.decisions, 6000)];
}

// Réunions de l'équipe et leurs procès-verbaux
export default handler(async (req, res, user) => {
  const [id] = req.query.p || [];
  const m = req.method;
  if (!id && m === 'GET') return q('SELECT * FROM reunions ORDER BY date_reunion DESC, id DESC LIMIT 300');
  if (!id && m === 'POST') {
    const r = await one(`INSERT INTO reunions (titre, date_reunion, heure, lieu, participants, ordre_du_jour, compte_rendu, decisions, created_by)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`, [...nettoyer(req.body || {}), user.name]);
    await journal(user, 'réunion créée', 'reunions', r.id);
    return r;
  }
  const rid = Number(id);
  if (m === 'PUT') {
    const r = await one(`UPDATE reunions SET titre=$2, date_reunion=$3, heure=$4, lieu=$5, participants=$6, ordre_du_jour=$7, compte_rendu=$8, decisions=$9
      WHERE id=$1 RETURNING *`, [rid, ...nettoyer(req.body || {})]);
    if (!r) fail('Réunion introuvable', 404);
    return r;
  }
  if (m === 'DELETE') {
    if (!['admin', 'direction'].includes(user.role)) fail('Seule la direction peut supprimer une réunion', 403);
    await q('DELETE FROM reunions WHERE id=$1', [rid]);
    return { ok: true };
  }
  fail('Action inconnue', 404);
}, { module: 'taches' });
