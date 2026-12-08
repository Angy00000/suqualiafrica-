import bcrypt from 'bcryptjs';
import { handler, fail, str, journal, codeProvisoire } from '../../../lib/api';
import { q, one } from '../../../lib/db';

const ROLES_EQUIPE = ['admin', 'direction', 'tresorier', 'conseiller', 'consultation'];

// Comptes de l'équipe (les comptes entrepreneurs se créent depuis la fiche du bénéficiaire)
export default handler(async (req, res, user) => {
  const [id] = req.query.p || [];
  const m = req.method;

  if (!id && m === 'GET') {
    return q(`SELECT u.id, u.name, u.login, u.phone, u.role, u.active, u.last_login, u.doit_changer, b.nom_entreprise
      FROM users u LEFT JOIN beneficiaires b ON b.id=u.beneficiaire_id ORDER BY (u.role='entrepreneur'), u.name`);
  }

  if (!id && m === 'POST') {
    const b = req.body || {};
    const login = String(b.login || '').trim().toLowerCase();
    if (!str(b.name) || !/^[a-z0-9._-]{3,40}$/.test(login)) fail('Nom et identifiant (lettres, chiffres, point ou tiret) obligatoires');
    if (!ROLES_EQUIPE.includes(b.role)) fail('Rôle invalide');
    if (b.role === 'admin' && user.role !== 'admin') fail('Seul un administrateur peut créer un administrateur', 403);
    const code = codeProvisoire();
    const u = await one(`INSERT INTO users (name, login, phone, password_hash, role, doit_changer) VALUES ($1,$2,$3,$4,$5,true) RETURNING id`,
      [str(b.name, 120), login, str(b.phone, 30), await bcrypt.hash(code, 10), b.role]);
    await journal(user, 'compte créé', 'users', u.id, { login, role: b.role });
    return { id: u.id, login, code };
  }

  const uid = Number(id);
  const cible = await one('SELECT * FROM users WHERE id=$1', [uid]);
  if (!cible) fail('Compte introuvable', 404);
  if (cible.role === 'admin' && user.role !== 'admin') fail('Seul un administrateur peut modifier un administrateur', 403);

  if (m === 'PUT') {
    const b = req.body || {};
    if (b.reset) {
      const code = codeProvisoire();
      await q('UPDATE users SET password_hash=$2, doit_changer=true, session_version=session_version+1 WHERE id=$1', [uid, await bcrypt.hash(code, 10)]);
      await journal(user, 'code réinitialisé', 'users', uid);
      return { login: cible.login, code };
    }
    if (uid === user.id && (b.active === false || (b.role && b.role !== cible.role))) fail('Vous ne pouvez pas désactiver ou changer votre propre compte');
    if (b.role !== undefined) {
      if (cible.role === 'entrepreneur' || !ROLES_EQUIPE.includes(b.role)) fail('Rôle invalide');
      if (b.role === 'admin' && user.role !== 'admin') fail('Seul un administrateur peut nommer un administrateur', 403);
    }
    await q(`UPDATE users SET name=COALESCE($2,name), phone=COALESCE($3,phone), role=COALESCE($4,role),
      active=COALESCE($5,active), session_version=session_version + CASE WHEN $5 IS FALSE OR ($4 IS NOT NULL AND $4<>role) THEN 1 ELSE 0 END WHERE id=$1`,
    [uid, str(b.name, 120), str(b.phone, 30), b.role || null, typeof b.active === 'boolean' ? b.active : null]);
    await journal(user, 'compte modifié', 'users', uid, { role: b.role, active: b.active });
    return { ok: true };
  }

  fail('Méthode non supportée', 405);
}, { module: 'comptes' });

