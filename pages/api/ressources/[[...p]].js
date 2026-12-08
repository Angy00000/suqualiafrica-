import { handler, fail, str, bool } from '../../../lib/api';
import { q, one } from '../../../lib/db';
import { can } from '../../../lib/perms';
import { has } from '../../../lib/labels';

function nettoyer(b) {
  const titre = str(b.titre, 200);
  if (!titre) fail('Indiquez le titre');
  const lien = str(b.lien, 1000);
  if (lien && !/^https?:\/\//.test(lien)) fail('Le lien doit commencer par http:// ou https://');
  return [titre, has('cat_ressource', b.categorie) ? b.categorie : 'guide', str(b.description, 2000), lien, bool(b.publique)];
}

// Ressources : guides, modèles, liens utiles pour les entrepreneurs
export default handler(async (req, res, user) => {
  if (!can(user.role, 'ressources')) fail('Accès refusé pour votre rôle', 403);
  const [id] = req.query.p || [];
  const m = req.method;
  if (!id && m === 'GET') return q('SELECT * FROM ressources ORDER BY categorie, titre');
  if (!can(user.role, 'ressources', 'w')) fail('Réservé à l\'équipe Suquali', 403);
  if (!id && m === 'POST') return one('INSERT INTO ressources (titre, categorie, description, lien, publique) VALUES ($1,$2,$3,$4,$5) RETURNING *', nettoyer(req.body || {}));
  const rid = Number(id);
  if (m === 'PUT') return one('UPDATE ressources SET titre=$2, categorie=$3, description=$4, lien=$5, publique=$6 WHERE id=$1 RETURNING *', [rid, ...nettoyer(req.body || {})]);
  if (m === 'DELETE') { await q('DELETE FROM ressources WHERE id=$1', [rid]); return { ok: true }; }
  fail('Action inconnue', 404);
});
