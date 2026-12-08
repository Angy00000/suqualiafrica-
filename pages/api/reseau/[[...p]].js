import { handler, fail, str, bool, photoOk } from '../../../lib/api';
import { q, one } from '../../../lib/db';
import { can } from '../../../lib/perms';

const TYPES = ['info', 'formation', 'opportunite', 'produit', 'question', 'evenement', 'reussite'];

// Réseau Suquali : fil d'actualité interne. Une publication marquée « publique » s'affiche aussi sur le site.
export default handler(async (req, res, user) => {
  const [id, sous] = req.query.p || [];
  const m = req.method;
  const moderateur = can(user.role, 'moderation', 'w');

  if (id === 'compteurs' && m === 'GET') {
    const r = await one("SELECT count(*) FILTER (WHERE statut='a_valider')::int AS a_valider FROM posts");
    return { a_valider: moderateur ? r.a_valider : 0 };
  }

  if (!id && m === 'GET') {
    const filtre = req.query.filtre;
    const w = [];
    const p = [user.id];
    if (moderateur) {
      if (filtre === 'a_valider') w.push("p.statut='a_valider'");
      else if (filtre === 'public') w.push("p.statut='publie' AND p.public");
      else w.push("(p.statut='publie' OR p.statut='a_valider')");
    } else {
      w.push("(p.statut='publie' OR p.auteur_id=$1)");
    }
    const posts = await q(`SELECT p.*, (p.auteur_id=$1) AS mien,
        COALESCE((SELECT json_agg(c ORDER BY c.created_at) FROM commentaires c WHERE c.post_id=p.id), '[]') AS commentaires
      FROM posts p WHERE ${w.join(' AND ')} ORDER BY p.epingle DESC, p.created_at DESC LIMIT 100`, p);
    return posts;
  }

  if (!id && m === 'POST') {
    const b = req.body || {};
    const contenu = str(b.contenu, 5000);
    if (!contenu) fail('Écrivez votre message');
    const photos = (Array.isArray(b.photos) ? b.photos : []).slice(0, 4).map((x) => photoOk(x));
    const statut = moderateur ? 'publie' : 'a_valider';
    const pub = moderateur && bool(b.public);
    return one(`INSERT INTO posts (type, titre, contenu, photos, statut, public, auteur_id, auteur_nom, auteur_entreprise)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [TYPES.includes(b.type) ? b.type : 'info', str(b.titre, 160), contenu, JSON.stringify(photos), statut, pub, user.id, user.name, user.nom_entreprise || null]);
  }

  const pid = Number(id);
  const post = await one('SELECT * FROM posts WHERE id=$1', [pid]);
  if (!post) fail('Publication introuvable', 404);
  const visible = post.statut === 'publie' || post.auteur_id === user.id || moderateur;
  if (!visible) fail('Publication introuvable', 404);

  if (sous === 'commentaires' && m === 'POST') {
    if (post.statut !== 'publie') fail('On ne peut commenter qu\'une publication validée');
    const contenu = str(req.body?.contenu, 2000);
    if (!contenu) fail('Écrivez votre commentaire');
    return one('INSERT INTO commentaires (post_id, auteur_id, auteur_nom, contenu) VALUES ($1,$2,$3,$4) RETURNING *', [pid, user.id, user.name, contenu]);
  }
  if (sous === 'commentaires' && m === 'DELETE') {
    const c = await one('SELECT * FROM commentaires WHERE id=$1 AND post_id=$2', [Number(req.query.cid), pid]);
    if (!c) fail('Commentaire introuvable', 404);
    if (c.auteur_id !== user.id && !moderateur) fail('Vous ne pouvez supprimer que vos commentaires', 403);
    await q('DELETE FROM commentaires WHERE id=$1', [c.id]);
    return { ok: true };
  }

  // Modération : valider, refuser, mettre sur le site, épingler
  if (!sous && m === 'PUT') {
    if (!moderateur) fail('Réservé à l\'équipe Suquali', 403);
    const b = req.body || {};
    const statut = ['publie', 'refuse', 'a_valider'].includes(b.statut) ? b.statut : null;
    await q(`UPDATE posts SET statut=COALESCE($2,statut), public=COALESCE($3,public), epingle=COALESCE($4,epingle) WHERE id=$1`,
      [pid, statut, typeof b.public === 'boolean' ? b.public : null, typeof b.epingle === 'boolean' ? b.epingle : null]);
    return { ok: true };
  }

  if (!sous && m === 'DELETE') {
    if (post.auteur_id !== user.id && !moderateur) fail('Vous ne pouvez supprimer que vos publications', 403);
    await q('DELETE FROM posts WHERE id=$1', [pid]);
    return { ok: true };
  }

  fail('Action inconnue', 404);
}, { module: 'reseau' });

export const config = { api: { bodyParser: { sizeLimit: '5mb' } } };
