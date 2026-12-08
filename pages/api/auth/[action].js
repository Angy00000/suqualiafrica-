import bcrypt from 'bcryptjs';
import { handler, fail, signToken, setAuthCookie, clearAuthCookie, currentUser, journal, getSettings, str, phoneLogin, clientIp, verifierBlocage, noterEchec, effacerEchecs } from '../../../lib/api';
import { q, one } from '../../../lib/db';

const MIN_MDP = 8;

export default handler(async (req, res) => {
  const { action } = req.query;

  if (action === 'status') {
    const c = await one('SELECT count(*)::int AS n FROM users');
    const s = await getSettings();
    return { needsSetup: c.n === 0, nom_structure: s.nom_structure };
  }

  if (action === 'me') {
    const u = await currentUser(req);
    if (!u) fail('Non connecté', 401);
    return { user: u, settings: await getSettings() };
  }

  if (action === 'logout') {
    clearAuthCookie(res);
    return { ok: true };
  }

  if (req.method !== 'POST') fail('Méthode non supportée', 405);
  const b = req.body || {};

  // Premier lancement : création du compte administrateur (uniquement s'il n'existe aucun compte)
  if (action === 'setup') {
    const login = String(b.login || '').trim().toLowerCase();
    if (!str(b.name) || !login) fail('Renseignez le nom et l\'identifiant');
    if (!b.password || b.password.length < MIN_MDP) fail(`Mot de passe : ${MIN_MDP} caractères minimum`);
    const hash = await bcrypt.hash(b.password, 10);
    const u = await one(
      `INSERT INTO users (name, login, phone, password_hash, role)
       SELECT $1,$2,$3,$4,'admin' WHERE NOT EXISTS (SELECT 1 FROM users) RETURNING id, name, role`,
      [str(b.name), login, str(b.phone), hash]);
    // (le compte créé a la version de session 0)
    if (!u) fail('Le logiciel est déjà installé. Connectez-vous.', 409);
    setAuthCookie(res, await signToken(u));
    await journal(u, 'installation', 'users', u.id);
    return { ok: true };
  }

  if (action === 'login') {
    const login = String(b.login || '').trim().toLowerCase().slice(0, 100);
    if (!login) fail('Indiquez votre identifiant');
    const cles = ['login:' + login, 'ip:' + clientIp(req)];
    await verifierBlocage(cles);
    // On peut se connecter avec son identifiant ou son numéro de téléphone (avec ou sans espaces, +221…)
    const tel = phoneLogin(login);
    // 1) identifiant exact, 2) numéro utilisé comme identifiant (entrepreneurs), 3) numéro de téléphone du compte (s'il n'appartient qu'à un seul compte)
    let u = await one('SELECT * FROM users WHERE login=$1 OR ($2 <> \'\' AND login=$2) ORDER BY (login=$1) DESC LIMIT 1', [login, tel.length >= 7 ? tel : '']);
    if (!u && tel.length >= 7) {
      const parTel = await q(`SELECT * FROM users WHERE right(regexp_replace(COALESCE(phone,''), '\\D', '', 'g'), 9) = right($1, 9)`, [tel]);
      if (parTel.length === 1) u = parTel[0];
    }
    const ok = !!u && (await bcrypt.compare(String(b.password || ''), u.password_hash));
    if (!ok) {
      await noterEchec(cles);
      await journal(null, 'connexion refusée', 'users', u?.id ?? null, { identifiant: login.slice(0, 40) });
      fail('Identifiant ou mot de passe incorrect', 401);
    }
    if (!u.active) fail('Compte désactivé. Contactez Suquali Africa.', 403);
    await effacerEchecs(cles[0]);
    await q('UPDATE users SET last_login=now() WHERE id=$1', [u.id]);
    setAuthCookie(res, await signToken(u));
    await journal(u, 'connexion', 'users', u.id);
    return { ok: true };
  }

  if (action === 'password') {
    const me = await currentUser(req);
    if (!me) fail('Non connecté', 401);
    const u = await one('SELECT * FROM users WHERE id=$1', [me.id]);
    const cles = ['login:' + u.login];
    await verifierBlocage(cles);
    if (!(await bcrypt.compare(String(b.current || ''), u.password_hash))) { await noterEchec(cles); fail('Mot de passe actuel incorrect'); }
    if (!b.next || b.next.length < MIN_MDP) fail(`Nouveau mot de passe : ${MIN_MDP} caractères minimum`);
    if (b.next === b.current) fail('Choisissez un mot de passe différent du code provisoire');
    // Nouvelle version de session : les autres appareils connectés avec l'ancien mot de passe sont déconnectés
    const nu = await one('UPDATE users SET password_hash=$1, doit_changer=false, session_version=session_version+1 WHERE id=$2 RETURNING id, session_version',
      [await bcrypt.hash(b.next, 10), u.id]);
    setAuthCookie(res, await signToken(nu));
    await journal(me, 'mot de passe changé', 'users', u.id);
    return { ok: true };
  }

  fail('Action inconnue', 404);
}, { public: true });
