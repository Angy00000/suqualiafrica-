import { handler, fail, str, photoOk, journal } from '../../../lib/api';
import { q, one } from '../../../lib/db';

// Espace de l'entrepreneur : sa fiche, son parcours et sa vitrine sur le site
export default handler(async (req, res, user) => {
  const bid = user.beneficiaire_id;
  if (!bid) fail('Réservé aux entrepreneurs accompagnés', 403);

  if (req.method === 'GET') {
    const b = await one(`SELECT b.id, b.numero, b.nom_entreprise, b.porteur, b.telephone, b.email, b.secteur, b.region, b.commune, b.forme_juridique,
        b.ninea, b.rccm, b.etape, b.formalise, b.date_entree, b.vitrine_publiee, b.vitrine_description, b.vitrine_produits, b.vitrine_contact,
        b.vitrine_photo, u.name AS conseiller, u.phone AS conseiller_tel
      FROM beneficiaires b LEFT JOIN users u ON u.id=b.conseiller_id WHERE b.id=$1`, [bid]);
    // Le suivi visible par l'entrepreneur : dates, type et prochaine étape (le détail reste à l'équipe)
    const suivis = await q('SELECT id, date_suivi, type, prochaine_action FROM suivis WHERE beneficiaire_id=$1 ORDER BY date_suivi DESC, id DESC LIMIT 20', [bid]);
    const formations = await q(`SELECT f.titre, f.date_debut, f.lieu, i.present FROM inscriptions i JOIN formations f ON f.id=i.formation_id
      WHERE i.beneficiaire_id=$1 ORDER BY f.date_debut DESC`, [bid]);
    return { ...b, suivis, formations };
  }

  if (req.method === 'PUT') {
    const b = req.body || {};
    await q(`UPDATE beneficiaires SET vitrine_description=$2, vitrine_produits=$3, vitrine_contact=$4,
        vitrine_photo=CASE WHEN $5::boolean THEN $6 ELSE vitrine_photo END, email=COALESCE($7,email), updated_at=now() WHERE id=$1`,
    [bid, str(b.vitrine_description, 3000), str(b.vitrine_produits, 2000), str(b.vitrine_contact, 200),
      b.vitrine_photo !== undefined, b.vitrine_photo === null ? null : photoOk(b.vitrine_photo), str(b.email, 120)]);
    await journal(user, 'vitrine modifiée', 'beneficiaires', bid);
    return { ok: true };
  }

  fail('Méthode non supportée', 405);
}, { module: 'mon' });

export const config = { api: { bodyParser: { sizeLimit: '2mb' } } };
