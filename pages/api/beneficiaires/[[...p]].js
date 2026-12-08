import bcrypt from 'bcryptjs';
import { handler, fail, str, isDate, journal, phoneLogin, codeProvisoire } from '../../../lib/api';
import { CHAMPS, nettoyer, creerBeneficiaire } from '../../../lib/beneficiaires';
import { q, one, tx } from '../../../lib/db';
import { has } from '../../../lib/labels';

export default handler(async (req, res, user) => {
  const [id, sous, sid] = req.query.p || [];
  const m = req.method;

  if (!id && m === 'GET') {
    const { recherche, etape, secteur, region, statut } = req.query;
    const w = []; const p = [];
    if (str(recherche)) { p.push('%' + str(recherche) + '%'); w.push(`(b.nom_entreprise ILIKE $${p.length} OR b.porteur ILIKE $${p.length} OR b.telephone ILIKE $${p.length} OR b.numero ILIKE $${p.length})`); }
    if (etape) { p.push(etape); w.push(`b.etape=$${p.length}`); }
    if (secteur) { p.push(secteur); w.push(`b.secteur=$${p.length}`); }
    if (region) { p.push(region); w.push(`b.region=$${p.length}`); }
    if (statut === 'formalise') w.push('b.formalise');
    if (statut === 'informel') w.push('NOT b.formalise');
    if (statut === 'inactif') w.push('NOT b.actif'); else w.push('b.actif');
    return q(`SELECT b.id, b.numero, b.nom_entreprise, b.porteur, b.sexe, b.tranche_age, b.telephone, b.secteur, b.region, b.forme_juridique, b.etape,
        b.formalise, b.emplois_actuels, b.financement_obtenu, b.vitrine_publiee, b.date_entree, u.name AS conseiller,
        (SELECT max(date_suivi) FROM suivis s WHERE s.beneficiaire_id=b.id) AS dernier_suivi
      FROM beneficiaires b LEFT JOIN users u ON u.id=b.conseiller_id
      WHERE ${w.join(' AND ')} ORDER BY b.nom_entreprise LIMIT 2000`, p);
  }

  // Liste des conseillers pour l'affectation des fiches
  if (id === 'conseillers' && m === 'GET') {
    return q("SELECT id, name FROM users WHERE active AND role IN ('admin','direction','conseiller') ORDER BY name");
  }

  if (!id && m === 'POST') {
    const f = nettoyer(req.body || {});
    if (!f.conseiller_id && user.role === 'conseiller') f.conseiller_id = user.id;
    const b = await tx((t) => creerBeneficiaire(t, f));
    await journal(user, 'bénéficiaire créé', 'beneficiaires', b.id, { nom: b.nom_entreprise });
    return b;
  }

  const bid = Number(id);
  if (!bid) fail('Fiche introuvable', 404);

  if (!sous) {
    if (m === 'GET') {
      const b = await one('SELECT b.*, u.name AS conseiller FROM beneficiaires b LEFT JOIN users u ON u.id=b.conseiller_id WHERE b.id=$1', [bid]);
      if (!b) fail('Fiche introuvable', 404);
      const suivis = await q('SELECT * FROM suivis WHERE beneficiaire_id=$1 ORDER BY date_suivi DESC, id DESC', [bid]);
      const formations = await q(`SELECT i.id, i.present, f.titre, f.date_debut FROM inscriptions i JOIN formations f ON f.id=i.formation_id
        WHERE i.beneficiaire_id=$1 ORDER BY f.date_debut DESC`, [bid]);
      const compte = await one('SELECT id, login, active, last_login, doit_changer FROM users WHERE beneficiaire_id=$1', [bid]);
      return { ...b, suivis, formations, compte };
    }
    if (m === 'PUT') {
      const f = nettoyer(req.body || {}, true);
      const keys = Object.keys(f).filter((k) => CHAMPS.includes(k));
      if (!keys.length) fail('Rien à modifier');
      const b = await one(`UPDATE beneficiaires SET ${keys.map((k, i) => `${k}=$${i + 2}`).join(',')}, updated_at=now() WHERE id=$1 RETURNING *`,
        [bid, ...keys.map((k) => f[k])]);
      if (!b) fail('Fiche introuvable', 404);
      await journal(user, 'bénéficiaire modifié', 'beneficiaires', bid, { champs: keys });
      return b;
    }
    if (m === 'DELETE') {
      if (!['admin', 'direction'].includes(user.role)) fail('Seule la direction peut supprimer une fiche', 403);
      await tx(async (t) => {
        await t.q('DELETE FROM users WHERE beneficiaire_id=$1', [bid]);
        await t.q('UPDATE demandes SET beneficiaire_id=NULL WHERE beneficiaire_id=$1', [bid]);
        await t.q('DELETE FROM beneficiaires WHERE id=$1', [bid]);
      });
      await journal(user, 'bénéficiaire supprimé', 'beneficiaires', bid);
      return { ok: true };
    }
  }

  if (sous === 'suivis') {
    if (m === 'POST') {
      const b = req.body || {};
      const resume = str(b.resume, 3000);
      if (!resume) fail('Décrivez le suivi');
      const s = await one(`INSERT INTO suivis (beneficiaire_id, date_suivi, type, resume, prochaine_action, user_id, user_name)
        VALUES ($1, COALESCE($2::date, current_date), $3, $4, $5, $6, $7) RETURNING *`,
      [bid, isDate(b.date_suivi) ? b.date_suivi : null, has('type_suivi', b.type) ? b.type : 'visite', resume, str(b.prochaine_action, 500), user.id, user.name]);
      if (has('etape', b.etape)) await q('UPDATE beneficiaires SET etape=$2, updated_at=now() WHERE id=$1', [bid, b.etape]);
      return s;
    }
    if (m === 'DELETE' && sid) {
      await q('DELETE FROM suivis WHERE id=$1 AND beneficiaire_id=$2', [Number(sid), bid]);
      return { ok: true };
    }
  }

  // Compte de l'entrepreneur dans l'espace (réseau, sa fiche, sa vitrine)
  if (sous === 'compte' && m === 'POST') {
    const b = await one('SELECT * FROM beneficiaires WHERE id=$1', [bid]);
    if (!b) fail('Fiche introuvable', 404);
    const login = phoneLogin(b.telephone);
    if (login.length < 7) fail("Ajoutez d'abord un numéro de téléphone valide sur la fiche");
    const code = codeProvisoire();
    const hash = await bcrypt.hash(code, 10);
    const exist = await one('SELECT id FROM users WHERE beneficiaire_id=$1', [bid]);
    if (exist) {
      await q('UPDATE users SET password_hash=$2, doit_changer=true, active=true, session_version=session_version+1 WHERE id=$1', [exist.id, hash]);
    } else {
      const autre = await one('SELECT id FROM users WHERE login=$1', [login]);
      if (autre) fail('Ce numéro sert déjà d\'identifiant à un autre compte');
      await q(`INSERT INTO users (name, login, phone, password_hash, role, beneficiaire_id, doit_changer) VALUES ($1,$2,$3,$4,'entrepreneur',$5,true)`,
        [b.porteur, login, b.telephone, hash, bid]);
    }
    await journal(user, exist ? 'code entrepreneur renouvelé' : 'compte entrepreneur créé', 'beneficiaires', bid);
    return { login, code, telephone: b.telephone, porteur: b.porteur };
  }
  if (sous === 'compte' && m === 'DELETE') {
    await q('UPDATE users SET active=false, session_version=session_version+1 WHERE beneficiaire_id=$1', [bid]);
    return { ok: true };
  }

  fail('Action inconnue', 404);
}, { module: 'beneficiaires' });

export const config = { api: { bodyParser: { sizeLimit: '2mb' } } };
