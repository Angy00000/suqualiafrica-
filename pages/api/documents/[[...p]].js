import { handler, fail, str, bool, journal } from '../../../lib/api';
import { q, one } from '../../../lib/db';
import { has } from '../../../lib/labels';
import { can } from '../../../lib/perms';
import { lireFichier, envoyerFichier } from '../../../lib/fichiers';

// Documents de Suquali Africa : liens ou fichiers stockés. Les documents confidentiels sont réservés à la direction et aux finances.
export default handler(async (req, res, user) => {
  const [id, sous] = req.query.p || [];
  const m = req.method;
  const conf = can(user.role, 'confidentiel');

  if (!id && m === 'GET') {
    return q(`SELECT d.id, d.titre, d.categorie, d.lien, d.fichier_nom, d.taille, d.confidentiel, d.user_name, d.created_at,
        d.partenaire_id, d.projet_id, pa.nom AS partenaire, pr.titre AS projet
      FROM documents d LEFT JOIN partenaires pa ON pa.id=d.partenaire_id LEFT JOIN projets pr ON pr.id=d.projet_id
      ${conf ? '' : 'WHERE NOT d.confidentiel'} ORDER BY d.created_at DESC LIMIT 1000`);
  }

  if (!id && m === 'POST') {
    if (!can(user.role, 'documents', 'w')) fail('Votre rôle ne permet pas d\'ajouter un document', 403);
    const b = req.body || {};
    const titre = str(b.titre, 200);
    if (!titre) fail('Indiquez le titre du document');
    const lien = str(b.lien, 1000);
    if (lien && !/^https?:\/\//.test(lien)) fail('Le lien doit commencer par http:// ou https://');
    const f = lireFichier(b.fichier);
    if (!lien && !f) fail('Ajoutez un fichier ou un lien');
    const d = await one(`INSERT INTO documents (titre, categorie, lien, fichier, fichier_nom, fichier_type, taille, partenaire_id, projet_id, confidentiel, user_name)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id, titre`,
    [titre, has('cat_document', b.categorie) ? b.categorie : 'autre', lien, f?.buf || null, f?.nom || null, f?.type || null, f?.taille || null,
      Number(b.partenaire_id) || null, Number(b.projet_id) || null, conf && bool(b.confidentiel), user.name]);
    await journal(user, 'document ajouté', 'documents', d.id, { titre });
    return d;
  }

  const d = await one('SELECT * FROM documents WHERE id=$1', [Number(id)]);
  if (!d || (d.confidentiel && !conf)) fail('Document introuvable', 404);

  if (sous === 'fichier' && m === 'GET') {
    if (!d.fichier) fail('Ce document est un lien, pas un fichier', 404);
    return envoyerFichier(res, d);
  }
  if (!sous && m === 'DELETE') {
    if (!can(user.role, 'documents', 'w')) fail('Votre rôle ne permet pas de supprimer un document', 403);
    if (d.categorie === 'financier' && await one('SELECT 1 FROM operations WHERE piece_id=$1', [d.id])) fail('Pièce liée à une opération financière : elle ne peut pas être supprimée');
    await q('DELETE FROM documents WHERE id=$1', [d.id]);
    await journal(user, 'document supprimé', 'documents', d.id, { titre: d.titre });
    return { ok: true };
  }
  fail('Action inconnue', 404);
}, { module: 'documents' });

export const config = { api: { bodyParser: { sizeLimit: '4.5mb' } } };
