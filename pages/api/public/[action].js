import { handler, fail, str, limiterFormulaire, phoneLogin } from '../../../lib/api';
import { q, one } from '../../../lib/db';
import { has } from '../../../lib/labels';

// Formulaires du site internet : demande d'accompagnement, inscription à une formation, contact
export default handler(async (req) => {
  const { action } = req.query;
  if (req.method !== 'POST') fail('Méthode non supportée', 405);
  const b = req.body || {};
  // Champ piège invisible : rempli seulement par les robots
  if (str(b.site_web)) return { ok: true };

  const tel = str(b.telephone, 30);
  const nom = str(b.nom, 120);

  if (action === 'demande') {
    if (!nom || !tel || phoneLogin(tel).length < 7) fail('Indiquez votre nom et un numéro de téléphone valide');
    await limiterFormulaire(req);
    const pick = (k, v) => (v && has(k, v) ? v : null);
    await q(`INSERT INTO demandes (nom, telephone, email, entreprise, secteur, region, sexe, tranche_age, besoin, message)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [nom, tel, str(b.email, 120), str(b.entreprise, 160), pick('secteur', b.secteur), pick('region', b.region), pick('sexe', b.sexe),
      pick('tranche_age', b.tranche_age), pick('besoin', b.besoin), str(b.message, 2000)]);
    return { ok: true };
  }

  if (action === 'inscription') {
    if (!nom || !tel || phoneLogin(tel).length < 7) fail('Indiquez votre nom et un numéro de téléphone valide');
    const f = await one(`SELECT f.id, f.places, (SELECT count(*)::int FROM inscriptions i WHERE i.formation_id=f.id) AS inscrits
      FROM formations f WHERE f.id=$1 AND f.publique AND f.statut='prevue' AND f.date_debut >= current_date`, [Number(b.formation_id) || 0]);
    if (!f) fail("Cette formation n'est plus ouverte aux inscriptions");
    if (f.places && f.inscrits >= f.places) fail('Désolé, cette formation est complète');
    const deja = await one(`SELECT 1 FROM inscriptions WHERE formation_id=$1 AND right(regexp_replace(COALESCE(telephone,''),'\\D','','g'),9)=right($2,9)`, [f.id, phoneLogin(tel)]);
    if (deja) return { ok: true, deja: true };
    await limiterFormulaire(req);
    await q('INSERT INTO inscriptions (formation_id, nom, telephone, entreprise, source) VALUES ($1,$2,$3,$4,\'site\')', [f.id, nom, tel, str(b.entreprise, 160)]);
    return { ok: true };
  }

  if (action === 'contact') {
    const contact = str(b.contact, 120);
    const message = str(b.message, 3000);
    if (!nom || !contact || !message) fail('Remplissez votre nom, un moyen de vous joindre et votre message');
    await limiterFormulaire(req);
    await q('INSERT INTO messages (nom, contact, sujet, message) VALUES ($1,$2,$3,$4)', [nom, contact, str(b.sujet, 160), message]);
    return { ok: true };
  }

  fail('Action inconnue', 404);
}, { public: true });
