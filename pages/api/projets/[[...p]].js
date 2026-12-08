import { handler, fail, str, n, isDate, journal } from '../../../lib/api';
import { q, one } from '../../../lib/db';
import { has } from '../../../lib/labels';
import { can } from '../../../lib/perms';

function nettoyer(b) {
  const titre = str(b.titre, 200);
  if (!titre) fail('Indiquez le titre du projet');
  if (isDate(b.date_debut) && isDate(b.date_fin) && b.date_fin < b.date_debut) fail('La date de fin est avant la date de début');
  return [titre, Number(b.partenaire_id) || null, has('statut_projet', b.statut) ? b.statut : 'en_preparation',
    isDate(b.date_debut) ? b.date_debut : null, isDate(b.date_fin) ? b.date_fin : null, Math.max(0, n(b.budget)),
    Number(b.responsable_id) || null, str(b.description, 6000)];
}

const FIN = `(SELECT COALESCE(sum(montant),0)::float FROM operations o WHERE o.projet_id=pr.id AND o.sens='entree' AND NOT o.annule) AS recu,
  (SELECT COALESCE(sum(montant),0)::float FROM operations o WHERE o.projet_id=pr.id AND o.sens='sortie' AND NOT o.annule) AS depense`;

// Projets financés ou à faire financer
export default handler(async (req, res, user) => {
  const [id] = req.query.p || [];
  const m = req.method;
  const voitFinances = can(user.role, 'finances');

  if (!id && m === 'GET') {
    return q(`SELECT pr.*, pa.nom AS partenaire, u.name AS responsable, ${voitFinances ? FIN : 'NULL AS recu, NULL AS depense'},
        (SELECT count(*)::int FROM taches t WHERE t.projet_id=pr.id AND t.statut<>'termine') AS taches_ouvertes
      FROM projets pr LEFT JOIN partenaires pa ON pa.id=pr.partenaire_id LEFT JOIN users u ON u.id=pr.responsable_id
      ORDER BY CASE pr.statut WHEN 'en_cours' THEN 0 WHEN 'soumis' THEN 1 WHEN 'en_preparation' THEN 2 ELSE 3 END, pr.created_at DESC`);
  }
  if (!id && m === 'POST') {
    const p = await one(`INSERT INTO projets (titre, partenaire_id, statut, date_debut, date_fin, budget, responsable_id, description)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`, nettoyer(req.body || {}));
    await journal(user, 'projet créé', 'projets', p.id, { titre: p.titre });
    return p;
  }

  const pid = Number(id);
  if (m === 'GET') {
    const p = await one(`SELECT pr.*, pa.nom AS partenaire, u.name AS responsable, ${voitFinances ? FIN : 'NULL AS recu, NULL AS depense'}
      FROM projets pr LEFT JOIN partenaires pa ON pa.id=pr.partenaire_id LEFT JOIN users u ON u.id=pr.responsable_id WHERE pr.id=$1`, [pid]);
    if (!p) fail('Projet introuvable', 404);
    const operations = voitFinances ? await q('SELECT id, numero, date_op, sens, categorie, montant, libelle, annule FROM operations WHERE projet_id=$1 ORDER BY date_op DESC, id DESC', [pid]) : null;
    const taches = await q('SELECT t.*, u.name AS responsable FROM taches t LEFT JOIN users u ON u.id=t.responsable_id WHERE t.projet_id=$1 ORDER BY t.statut=\'termine\', t.echeance NULLS LAST', [pid]);
    const documents = await q(`SELECT id, titre, categorie, lien, fichier_nom, taille, created_at FROM documents
      WHERE projet_id=$1 ${can(user.role, 'confidentiel') ? '' : 'AND NOT confidentiel'} ORDER BY created_at DESC`, [pid]);
    return { ...p, operations, taches, documents };
  }
  if (m === 'PUT') {
    const p = await one(`UPDATE projets SET titre=$2, partenaire_id=$3, statut=$4, date_debut=$5, date_fin=$6, budget=$7, responsable_id=$8, description=$9
      WHERE id=$1 RETURNING *`, [pid, ...nettoyer(req.body || {})]);
    if (!p) fail('Projet introuvable', 404);
    return p;
  }
  if (m === 'DELETE') {
    if (!['admin', 'direction'].includes(user.role)) fail('Seule la direction peut supprimer un projet', 403);
    await q('DELETE FROM projets WHERE id=$1', [pid]);
    await journal(user, 'projet supprimé', 'projets', pid);
    return { ok: true };
  }
  fail('Action inconnue', 404);
}, { module: 'partenaires' });
