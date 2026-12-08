import { handler, fail, str, isDate } from '../../../lib/api';
import { q, one } from '../../../lib/db';
import { has } from '../../../lib/labels';

// Tâches de l'équipe
export default handler(async (req, res, user) => {
  const [id] = req.query.p || [];
  const m = req.method;

  if (id === 'equipe' && m === 'GET') {
    return q("SELECT id, name FROM users WHERE active AND role <> 'entrepreneur' ORDER BY name");
  }

  if (!id && m === 'GET') {
    const w = ['true']; const p = [];
    if (req.query.mes === '1') { p.push(user.id); w.push(`t.responsable_id=$${p.length}`); }
    if (req.query.statut === 'ouvertes') w.push("t.statut<>'termine'");
    return q(`SELECT t.*, u.name AS responsable, pr.titre AS projet FROM taches t
      LEFT JOIN users u ON u.id=t.responsable_id LEFT JOIN projets pr ON pr.id=t.projet_id
      WHERE ${w.join(' AND ')} ORDER BY t.statut='termine', t.termine_le DESC NULLS FIRST, t.echeance NULLS LAST, t.id DESC LIMIT 500`, p);
  }

  const champs = (b, ancien = {}) => {
    const titre = str(b.titre ?? ancien.titre, 300);
    if (!titre) fail('Indiquez la tâche');
    const statut = has('statut_tache', b.statut) ? b.statut : (ancien.statut || 'a_faire');
    return [titre, str(b.description !== undefined ? b.description : ancien.description, 3000),
      Number(b.responsable_id !== undefined ? b.responsable_id : ancien.responsable_id) || null,
      isDate(b.echeance) ? b.echeance : b.echeance === undefined ? ancien.echeance || null : null,
      has('priorite', b.priorite) ? b.priorite : (ancien.priorite || 'normale'), statut,
      Number(b.projet_id !== undefined ? b.projet_id : ancien.projet_id) || null];
  };

  if (!id && m === 'POST') {
    return one(`INSERT INTO taches (titre, description, responsable_id, echeance, priorite, statut, projet_id, cree_par)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`, [...champs(req.body || {}), user.name]);
  }

  const t = await one('SELECT * FROM taches WHERE id=$1', [Number(id)]);
  if (!t) fail('Tâche introuvable', 404);
  if (m === 'PUT') {
    const v = champs(req.body || {}, t);
    return one(`UPDATE taches SET titre=$2, description=$3, responsable_id=$4, echeance=$5, priorite=$6, statut=$7, projet_id=$8,
      termine_le = CASE WHEN $7='termine' THEN COALESCE(termine_le, now()) ELSE NULL END WHERE id=$1 RETURNING *`, [t.id, ...v]);
  }
  if (m === 'DELETE') {
    await q('DELETE FROM taches WHERE id=$1', [t.id]);
    return { ok: true };
  }
  fail('Action inconnue', 404);
}, { module: 'taches' });
