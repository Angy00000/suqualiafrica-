import { handler, fail, str, n, bool, isDate, journal } from '../../../lib/api';
import { q, one } from '../../../lib/db';
import { can } from '../../../lib/perms';
import { has } from '../../../lib/labels';

function nettoyer(b) {
  const titre = str(b.titre, 200);
  if (!titre) fail('Indiquez le titre de la formation');
  if (!isDate(b.date_debut)) fail('Indiquez la date');
  return [titre, has('theme', b.theme) ? b.theme : 'autre', b.date_debut, str(b.heure, 40), str(b.lieu, 200), str(b.description, 3000),
    n(b.places) > 0 ? Math.round(n(b.places)) : null, b.publique === undefined ? true : bool(b.publique),
    has('statut_formation', b.statut) ? b.statut : 'prevue'];
}

// Formations : l'équipe les gère, les entrepreneurs les voient et s'y inscrivent
export default handler(async (req, res, user) => {
  if (!can(user.role, 'formations')) fail('Accès refusé pour votre rôle', 403);
  const ecrit = can(user.role, 'formations', 'w');
  const [id, sous, iid] = req.query.p || [];
  const m = req.method;

  if (!id && m === 'GET') {
    return q(`SELECT f.*, (SELECT count(*)::int FROM inscriptions i WHERE i.formation_id=f.id) AS inscrits,
        (SELECT count(*)::int FROM inscriptions i WHERE i.formation_id=f.id AND i.present) AS presents,
        EXISTS (SELECT 1 FROM inscriptions i WHERE i.formation_id=f.id AND i.beneficiaire_id=$1) AS inscrit_moi
      FROM formations f ORDER BY (f.date_debut >= current_date) DESC, CASE WHEN f.date_debut >= current_date THEN f.date_debut END, f.date_debut DESC`,
    [user.beneficiaire_id || 0]);
  }

  if (!id && m === 'POST') {
    if (!ecrit) fail('Réservé à l\'équipe Suquali', 403);
    const f = await one(`INSERT INTO formations (titre, theme, date_debut, heure, lieu, description, places, publique, statut)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`, nettoyer(req.body || {}));
    await journal(user, 'formation créée', 'formations', f.id);
    return f;
  }

  const fid = Number(id);
  const f = await one('SELECT * FROM formations WHERE id=$1', [fid]);
  if (!f) fail('Formation introuvable', 404);

  // Un entrepreneur s'inscrit ou se désinscrit lui-même
  if (sous === 'moi') {
    if (!user.beneficiaire_id) fail('Réservé aux entrepreneurs accompagnés', 403);
    if (m === 'POST') {
      if (f.statut !== 'prevue' || f.date_debut < new Date().toISOString().slice(0, 10)) fail('Les inscriptions sont closes');
      const r = await one('SELECT count(*)::int AS n FROM inscriptions WHERE formation_id=$1', [fid]);
      if (f.places && r.n >= f.places) fail('Formation complète');
      const b = await one('SELECT porteur, telephone, nom_entreprise FROM beneficiaires WHERE id=$1', [user.beneficiaire_id]);
      await q(`INSERT INTO inscriptions (formation_id, beneficiaire_id, nom, telephone, entreprise, source)
        SELECT $1,$2,$3,$4,$5,'espace' WHERE NOT EXISTS (SELECT 1 FROM inscriptions WHERE formation_id=$1 AND beneficiaire_id=$2)`,
      [fid, user.beneficiaire_id, b.porteur, b.telephone, b.nom_entreprise]);
      return { ok: true };
    }
    if (m === 'DELETE') {
      await q('DELETE FROM inscriptions WHERE formation_id=$1 AND beneficiaire_id=$2', [fid, user.beneficiaire_id]);
      return { ok: true };
    }
  }

  if (!ecrit) fail('Réservé à l\'équipe Suquali', 403);

  if (!sous) {
    if (m === 'GET') {
      const inscriptions = await q(`SELECT i.*, b.nom_entreprise AS fiche FROM inscriptions i LEFT JOIN beneficiaires b ON b.id=i.beneficiaire_id
        WHERE i.formation_id=$1 ORDER BY i.nom`, [fid]);
      return { ...f, inscriptions };
    }
    if (m === 'PUT') {
      const v = nettoyer({ ...f, ...req.body });
      return one(`UPDATE formations SET titre=$2, theme=$3, date_debut=$4, heure=$5, lieu=$6, description=$7, places=$8, publique=$9, statut=$10
        WHERE id=$1 RETURNING *`, [fid, ...v]);
    }
    if (m === 'DELETE') {
      await q('DELETE FROM formations WHERE id=$1', [fid]);
      await journal(user, 'formation supprimée', 'formations', fid, { titre: f.titre });
      return { ok: true };
    }
  }

  if (sous === 'inscriptions') {
    if (m === 'POST') {
      const b = req.body || {};
      if (b.beneficiaire_id) {
        const be = await one('SELECT id, porteur, telephone, nom_entreprise FROM beneficiaires WHERE id=$1', [Number(b.beneficiaire_id)]);
        if (!be) fail('Bénéficiaire introuvable');
        await q(`INSERT INTO inscriptions (formation_id, beneficiaire_id, nom, telephone, entreprise)
          SELECT $1,$2,$3,$4,$5 WHERE NOT EXISTS (SELECT 1 FROM inscriptions WHERE formation_id=$1 AND beneficiaire_id=$2)`,
        [fid, be.id, be.porteur, be.telephone, be.nom_entreprise]);
      } else {
        if (!str(b.nom)) fail('Indiquez le nom du participant');
        await q('INSERT INTO inscriptions (formation_id, nom, telephone, entreprise) VALUES ($1,$2,$3,$4)', [fid, str(b.nom, 120), str(b.telephone, 30), str(b.entreprise, 160)]);
      }
      return { ok: true };
    }
    const ins = await one('SELECT * FROM inscriptions WHERE id=$1 AND formation_id=$2', [Number(iid), fid]);
    if (!ins) fail('Inscription introuvable', 404);
    if (m === 'PUT') {
      const b = req.body || {};
      await q('UPDATE inscriptions SET present=$2, beneficiaire_id=COALESCE($3, beneficiaire_id) WHERE id=$1',
        [ins.id, typeof b.present === 'boolean' ? b.present : null, Number(b.beneficiaire_id) || null]);
      return { ok: true };
    }
    if (m === 'DELETE') {
      await q('DELETE FROM inscriptions WHERE id=$1', [ins.id]);
      return { ok: true };
    }
  }

  fail('Action inconnue', 404);
});
