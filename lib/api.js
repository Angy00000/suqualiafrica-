import { SignJWT, jwtVerify } from 'jose';
import { q, one } from './db';
import { can } from './perms';

// En production, le secret des sessions est obligatoire
if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET && process.env.NEXT_PHASE !== 'phase-production-build') {
  throw new Error('JWT_SECRET manquant : configurez le secret des sessions');
}
const secret = new TextEncoder().encode(process.env.JWT_SECRET || 'suquali-dev-secret-change-me');
const COOKIE = 'sqa_token';
const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';

export async function signToken(u) {
  return new SignJWT({ uid: u.id, sv: u.session_version || 0 }).setProtectedHeader({ alg: 'HS256' }).setExpirationTime('7d').sign(secret);
}
async function verifyToken(token) {
  if (!token) return null;
  try { return (await jwtVerify(token, secret)).payload; } catch { return null; }
}
export function setAuthCookie(res, token) {
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${7 * 86400}${secure}`);
}
export function clearAuthCookie(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`);
}

export function fail(message, status = 400) {
  const e = new Error(message);
  e.status = status;
  throw e;
}

// Utilisateur connecté (rôle relu en base : un changement s'applique tout de suite)
export async function currentUser(req) {
  const p = await verifyToken(req.cookies?.[COOKIE]);
  if (!p) return null;
  const u = await one(`SELECT u.id, u.name, u.login, u.role, u.active, u.beneficiaire_id, u.doit_changer, u.session_version, b.nom_entreprise
    FROM users u LEFT JOIN beneficiaires b ON b.id=u.beneficiaire_id WHERE u.id=$1`, [p.uid]);
  if (!u || !u.active) return null;
  if ((p.sv || 0) !== (u.session_version || 0)) return null;
  delete u.session_version;
  if (u.role === 'entrepreneur' && !u.beneficiaire_id) return null;
  return u;
}

// module : droit requis ; en écriture pour toute méthode autre que GET
export function handler(fn, opts = {}) {
  return async (req, res) => {
    try {
      // Protection CSRF : une modification ne peut venir que d'une page de ce site
      if (req.method !== 'GET' && req.method !== 'HEAD' && !sameOrigin(req)) fail('Requête refusée (origine inconnue)', 403);
      let user = null;
      if (!opts.public) {
        user = await currentUser(req);
        if (!user) return res.status(401).json({ error: 'Session expirée, reconnectez-vous' });
        if (user.doit_changer && !opts.allowTemp) fail("Changez d'abord votre code provisoire", 403);
        if (opts.module) {
          const mode = req.method === 'GET' ? 'r' : 'w';
          if (!can(user.role, opts.module, mode)) fail(mode === 'w' ? 'Votre rôle ne permet pas de modifier ici' : 'Accès refusé pour votre rôle', 403);
        }
      }
      const out = await fn(req, res, user);
      if (out !== undefined && !res.headersSent) res.status(200).json(out);
    } catch (e) {
      if (!e.status) console.error(e);
      let msg = e.message || 'Erreur';
      if (e.code === '23505') msg = 'Cette valeur existe déjà';
      if (e.code === '23503') msg = "Élément lié à d'autres données, suppression impossible";
      if (e.code === '22P02' || e.code === '22007' || e.code === '22008') msg = 'Valeur invalide';
      res.status(e.status || 400).json({ error: msg });
    }
  };
}

export function sameOrigin(req) {
  const src = req.headers.origin || req.headers.referer;
  if (!src) return true;
  try {
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    return new URL(src).host === host;
  } catch {
    return false;
  }
}

// Limitation des tentatives (connexion et formulaires publics), partagée entre les instances
const LIMITES = { login: { max: 5, min: 15 }, ip: { max: 30, min: 15 }, form: { max: 8, min: 60 } };
export function clientIp(req) {
  return String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket?.remoteAddress || 'inconnue';
}
export async function verifierBlocage(cles) {
  const r = await one('SELECT max(bloque_jusqua) AS jusqua FROM login_attempts WHERE cle = ANY($1) AND bloque_jusqua > now()', [cles]);
  if (r?.jusqua) {
    const min = Math.max(1, Math.ceil((new Date(r.jusqua) - Date.now()) / 60000));
    fail(`Trop d'essais. Réessayez dans ${min} minute${min > 1 ? 's' : ''}.`, 429);
  }
}
export async function noterEchec(cles) {
  for (const cle of cles) {
    const l = LIMITES[cle.split(':')[0]] || LIMITES.login;
    await q(`INSERT INTO login_attempts (cle, nb, premier) VALUES ($1, 1, now())
      ON CONFLICT (cle) DO UPDATE SET
        nb = CASE WHEN login_attempts.premier < now() - make_interval(mins => $3) THEN 1 ELSE login_attempts.nb + 1 END,
        premier = CASE WHEN login_attempts.premier < now() - make_interval(mins => $3) THEN now() ELSE login_attempts.premier END,
        bloque_jusqua = CASE WHEN login_attempts.premier >= now() - make_interval(mins => $3) AND login_attempts.nb + 1 >= $2
          THEN now() + make_interval(mins => $3) ELSE login_attempts.bloque_jusqua END`, [cle, l.max, l.min]);
  }
}
export async function effacerEchecs(cle) {
  await q('DELETE FROM login_attempts WHERE cle=$1', [cle]);
}
// Formulaires publics : au plus quelques envois par heure et par adresse
export async function limiterFormulaire(req) {
  const cle = 'form:' + clientIp(req);
  await verifierBlocage([cle]);
  await noterEchec([cle]);
}

export async function journal(user, action, objet, objetId, details) {
  try {
    await q('INSERT INTO journal (user_id,user_name,action,objet,objet_id,details) VALUES ($1,$2,$3,$4,$5,$6)',
      [user?.id || null, user?.name || null, action, objet || null, objetId == null ? null : String(objetId), details ? JSON.stringify(details) : null]);
  } catch (e) {
    console.error('journal', e.message);
  }
}

export async function nextNumber(t, prefix) {
  const year = new Date().getFullYear();
  const r = await t.one(
    'INSERT INTO counters (key,value) VALUES ($1,1) ON CONFLICT (key) DO UPDATE SET value=counters.value+1 RETURNING value',
    [`${prefix}-${year}`]
  );
  return `${prefix}-${year}-${String(r.value).padStart(4, '0')}`;
}

export const DEFAULT_SETTINGS = {
  nom_structure: 'Suquali Africa',
  slogan: 'Chaque initiative mérite de grandir',
  adresse: 'Dakar, Sénégal',
  telephone: '',
  whatsapp: '',
  email: '',
  facebook: '',
  linkedin: '',
  instagram: '',
  tiktok: '',
};

export async function getSettings() {
  const rows = await q('SELECT key, value FROM settings');
  const s = { ...DEFAULT_SETTINGS };
  for (const r of rows) s[r.key] = r.value ?? '';
  return s;
}

export const n = (v) => {
  const x = Number(String(v ?? '').replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(x) ? x : 0;
};
export const str = (v, max = 4000) => {
  const s = v == null ? '' : String(v).trim();
  return s === '' ? null : s.slice(0, max);
};
export const isDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || ''));
export const bool = (v) => v === true || v === 'true' || v === 1 || v === '1';

// Numéro de téléphone → identifiant (9 chiffres au Sénégal)
export function phoneLogin(v) {
  let d = String(v || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.length === 12 && d.startsWith('221')) d = d.slice(3);
  return d;
}
export function codeProvisoire() {
  const b = new Uint32Array(1);
  globalThis.crypto.getRandomValues(b);
  return String(100000 + (b[0] % 900000));
}

// Une photo envoyée depuis le navigateur : image JPEG/PNG/WebP en data URL, taille limitée
export function photoOk(p, maxKo = 900) {
  if (!p) return null;
  const s = String(p);
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s)) fail('Photo invalide');
  if (s.length > maxKo * 1370) fail('Photo trop lourde');
  return s;
}
