import { handler, fail, journal } from '../../../lib/api';
import { q, one, tx } from '../../../lib/db';
import { has } from '../../../lib/labels';
import { creerBeneficiaire } from '../../../lib/beneficiaires';

// Demandes d'accompagnement reçues depuis le site internet
export default handler(async (req, res, user) => {
  const [id, action] = req.query.p || [];
  const m = req.method;

  if (!id && m === 'GET') {
    const statut = req.query.statut;
    return q(`SELECT * FROM demandes ${has('statut_demande', statut) ? 'WHERE statut=$1' : ''} ORDER BY (statut='nouvelle') DESC, created_at DESC LIMIT 1000`,
      has('statut_demande', statut) ? [statut] : []);
  }

  const did = Number(id);
  const d = await one('SELECT * FROM demandes WHERE id=$1', [did]);
  if (!d) fail('Demande introuvable', 404);

  if (!action && m === 'PUT') {
    const statut = req.body?.statut;
    if (!has('statut_demande', statut) || statut === 'acceptee') fail('Statut invalide');
    await q('UPDATE demandes SET statut=$2, traite_par=$3 WHERE id=$1', [did, statut, user.name]);
    return { ok: true };
  }

  // Accepter : la demande devient une fiche bénéficiaire, à l'étape du diagnostic
  if (action === 'accepter' && m === 'POST') {
    if (d.beneficiaire_id) return { beneficiaire_id: d.beneficiaire_id };
    const b = await tx(async (t) => {
      const nb = await creerBeneficiaire(t, {
        nom_entreprise: d.entreprise || `Projet de ${d.nom}`, porteur: d.nom, telephone: d.telephone, email: d.email,
        secteur: d.secteur || 'autre', region: d.region, sexe: d.sexe, tranche_age: d.tranche_age,
        notes: [d.besoin ? `Besoin exprimé : ${d.besoin}` : '', d.message || ''].filter(Boolean).join('\n') || null,
        conseiller_id: user.role === 'conseiller' ? user.id : null,
      });
      await t.q("UPDATE demandes SET statut='acceptee', beneficiaire_id=$2, traite_par=$3 WHERE id=$1", [did, nb.id, user.name]);
      return nb;
    });
    await journal(user, 'demande acceptée', 'demandes', did, { beneficiaire: b.id });
    return { beneficiaire_id: b.id };
  }

  if (!action && m === 'DELETE') {
    if (!['admin', 'direction'].includes(user.role)) fail('Seule la direction peut supprimer une demande', 403);
    await q('DELETE FROM demandes WHERE id=$1', [did]);
    return { ok: true };
  }

  fail('Action inconnue', 404);
}, { module: 'demandes' });
