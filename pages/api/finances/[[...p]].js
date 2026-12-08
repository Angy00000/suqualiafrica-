import { handler, fail, str, n, isDate, journal, nextNumber } from '../../../lib/api';
import { q, one, tx } from '../../../lib/db';
import { has } from '../../../lib/labels';
import { lireFichier } from '../../../lib/fichiers';

// Caisse et comptes de Suquali Africa. Une opération ne se supprime jamais : on l'annule avec un motif.
export default handler(async (req, res, user) => {
  const [id, action] = req.query.p || [];
  const m = req.method;

  if (!id && m === 'GET') {
    const { debut, fin, sens, categorie, projet_id, mode } = req.query;
    const w = ['true']; const p = [];
    if (isDate(debut)) { p.push(debut); w.push(`o.date_op >= $${p.length}`); }
    if (isDate(fin)) { p.push(fin); w.push(`o.date_op <= $${p.length}`); }
    if (sens === 'entree' || sens === 'sortie') { p.push(sens); w.push(`o.sens=$${p.length}`); }
    if (str(categorie)) { p.push(categorie); w.push(`o.categorie=$${p.length}`); }
    if (has('mode', mode)) { p.push(mode); w.push(`o.mode=$${p.length}`); }
    if (Number(projet_id)) { p.push(Number(projet_id)); w.push(`o.projet_id=$${p.length}`); }
    const operations = await q(`SELECT o.*, pr.titre AS projet, pa.nom AS partenaire FROM operations o
      LEFT JOIN projets pr ON pr.id=o.projet_id LEFT JOIN partenaires pa ON pa.id=o.partenaire_id
      WHERE ${w.join(' AND ')} ORDER BY o.date_op DESC, o.id DESC LIMIT 2000`, p);
    const periode = await one(`SELECT COALESCE(sum(montant) FILTER (WHERE sens='entree'),0)::float AS entrees,
        COALESCE(sum(montant) FILTER (WHERE sens='sortie'),0)::float AS sorties
      FROM operations o WHERE NOT annule AND ${w.join(' AND ')}`, p);
    const soldes = await q(`SELECT mode, COALESCE(sum(CASE WHEN sens='entree' THEN montant ELSE -montant END),0)::float AS solde
      FROM operations WHERE NOT annule GROUP BY mode`);
    const solde = soldes.reduce((s, x) => s + x.solde, 0);
    return { operations, periode, soldes, solde };
  }

  if (!id && m === 'POST') {
    const b = req.body || {};
    const sens = b.sens === 'sortie' ? 'sortie' : 'entree';
    const montant = n(b.montant);
    if (!(montant > 0)) fail('Indiquez un montant');
    const libelle = str(b.libelle, 300);
    if (!libelle) fail("Indiquez l'objet de l'opération");
    const cat = has(sens === 'entree' ? 'cat_entree' : 'cat_sortie', b.categorie) ? b.categorie : (sens === 'entree' ? 'autre_entree' : 'autre_sortie');
    const fichier = lireFichier(b.piece);
    const op = await tx(async (t) => {
      const numero = await nextNumber(t, sens === 'entree' ? 'REC' : 'DEP');
      let pieceId = null;
      if (fichier) {
        const d = await t.one(`INSERT INTO documents (titre, categorie, fichier, fichier_nom, fichier_type, taille, projet_id, confidentiel, user_name)
          VALUES ($1,'financier',$2,$3,$4,$5,$6,true,$7) RETURNING id`,
        [`Pièce ${numero} — ${libelle}`.slice(0, 200), fichier.buf, fichier.nom, fichier.type, fichier.taille, Number(b.projet_id) || null, user.name]);
        pieceId = d.id;
      }
      return t.one(`INSERT INTO operations (numero, date_op, sens, categorie, montant, mode, libelle, tiers, projet_id, partenaire_id, piece_id, user_id, user_name)
        VALUES ($1, COALESCE($2::date, current_date), $3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
      [numero, isDate(b.date_op) ? b.date_op : null, sens, cat, montant, has('mode', b.mode) ? b.mode : 'especes', libelle, str(b.tiers, 160),
        Number(b.projet_id) || null, Number(b.partenaire_id) || null, pieceId, user.id, user.name]);
    });
    await journal(user, sens === 'entree' ? 'recette enregistrée' : 'dépense enregistrée', 'operations', op.id, { numero: op.numero, montant });
    return op;
  }

  if (id && action === 'annuler' && m === 'POST') {
    const motif = str(req.body?.motif, 300);
    if (!motif) fail("Indiquez le motif de l'annulation");
    const op = await one('UPDATE operations SET annule=true, motif_annulation=$2 WHERE id=$1 AND NOT annule RETURNING numero', [Number(id), `${motif} (par ${user.name})`]);
    if (!op) fail('Opération introuvable ou déjà annulée');
    await journal(user, 'opération annulée', 'operations', id, { numero: op.numero, motif });
    return { ok: true };
  }

  fail('Action inconnue', 404);
}, { module: 'finances' });

export const config = { api: { bodyParser: { sizeLimit: '4.5mb' } } };
