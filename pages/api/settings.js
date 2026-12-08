import { handler, fail, getSettings, DEFAULT_SETTINGS, str, journal } from '../../lib/api';
import { q } from '../../lib/db';

// Coordonnées et liens affichés sur le site
export default handler(async (req, res, user) => {
  if (req.method === 'GET') return getSettings();
  if (req.method === 'PUT') {
    const b = req.body || {};
    for (const k of Object.keys(DEFAULT_SETTINGS)) {
      if (b[k] === undefined) continue;
      const v = str(b[k], 300);
      if (['facebook', 'linkedin', 'instagram', 'tiktok'].includes(k) && v && !/^https:\/\//.test(v)) fail('Les liens des réseaux sociaux doivent commencer par https://');
      await q('INSERT INTO settings (key,value) VALUES ($1,$2) ON CONFLICT (key) DO UPDATE SET value=$2', [k, v]);
    }
    await journal(user, 'paramètres modifiés', 'settings', null);
    return getSettings();
  }
  fail('Méthode non supportée', 405);
}, { module: 'parametres' });
