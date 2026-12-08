import { handler, fail, str, journal } from '../../../lib/api';
import { q, one } from '../../../lib/db';
import { has } from '../../../lib/labels';
import { can } from '../../../lib/perms';

function nettoyer(b) {
  const nom = str(b.nom, 200);
  if (!nom) fail('Indiquez le nom du partenaire');
  const site = str(b.site, 300);
  if (site && !/^https?:\/\//.test(site)) fail('Le site doit commencer par http:// ou https://');
  return [nom, has('type_partenaire', b.type) ? b.type : 'autre', has('statut_partenaire', b.statut) ? b.statut : 'prospect',
    str(b.contact_nom, 120), str(b.contact_fonction, 120), str(b.telephone, 40), str(b.email, 120), site, str(b.notes, 4000)];
}

// Partenaires : institutions, bailleurs, ONG, entreprises
export default handler(async (req, res, user) => {
  const [id] = req.query.p || [];
  const m = req.method;
  const voitFinances = can(user.role, 'finances');

  if (!id && m === 'GET') {
    return q(`SELECT pa.*, (SELECT count(*)::int FROM projets pr WHERE pr.partenaire_id=pa.id) AS nb_projets,
        ${voitFinances ? `(SELECT COALESCE(sum(o.montant),0)::float FROM operations o WHERE o.sens='entree' AND NOT o.annule
          AND (o.partenaire_id=pa.id OR o.projet_id IN (SELECT id FROM projets WHERE partenaire_id=pa.id)))` : 'NULL'} AS recu
      FROM partenaires pa ORDER BY CASE pa.statut WHEN 'actif' THEN 0 WHEN 'en_discussion' THEN 1 WHEN 'prospect' THEN 2 ELSE 3 END, pa.nom`);
  }
  if (!id && m === 'POST') {
    const p = await one(`INSERT INTO partenaires (nom, type, statut, contact_nom, contact_fonction, telephone, email, site, notes)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`, nettoyer(req.body || {}));
    await journal(user, 'partenaire créé', 'partenaires', p.id, { nom: p.nom });
    return p;
  }

  const pid = Number(id);
  if (m === 'GET') {
    const p = await one('SELECT * FROM partenaires WHERE id=$1', [pid]);
    if (!p) fail('Partenaire introuvable', 404);
    const projets = await q('SELECT id, titre, statut, budget, date_debut, date_fin FROM projets WHERE partenaire_id=$1 ORDER BY created_at DESC', [pid]);
    const documents = await q(`SELECT id, titre, categorie, lien, fichier_nom, taille, created_at FROM documents
      WHERE partenaire_id=$1 ${can(user.role, 'confidentiel') ? '' : 'AND NOT confidentiel'} ORDER BY created_at DESC`, [pid]);
    const versements = voitFinances ? await q(`SELECT o.id, o.numero, o.date_op, o.montant, o.libelle FROM operations o
      WHERE o.sens='entree' AND NOT o.annule AND (o.partenaire_id=$1 OR o.projet_id IN (SELECT id FROM projets WHERE partenaire_id=$1)) ORDER BY o.date_op DESC`, [pid]) : null;
    return { ...p, projets, documents, versements };
  }
  if (m === 'PUT') {
    const p = await one(`UPDATE partenaires SET nom=$2, type=$3, statut=$4, contact_nom=$5, contact_fonction=$6, telephone=$7, email=$8, site=$9, notes=$10
      WHERE id=$1 RETURNING *`, [pid, ...nettoyer(req.body || {})]);
    if (!p) fail('Partenaire introuvable', 404);
    return p;
  }
  if (m === 'DELETE') {
    if (!['admin', 'direction'].includes(user.role)) fail('Seule la direction peut supprimer un partenaire', 403);
    await q('DELETE FROM partenaires WHERE id=$1', [pid]);
    await journal(user, 'partenaire supprimé', 'partenaires', pid);
    return { ok: true };
  }
  fail('Action inconnue', 404);
}, { module: 'partenaires' });
