// Utilitaires côté navigateur
export async function api(path, { method = 'GET', body, params } = {}) {
  let url = '/api/' + path.replace(/^\/?(api\/)?/, '');
  if (params) {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''));
    if (qs.toString()) url += (url.includes('?') ? '&' : '?') + qs.toString();
  }
  let res;
  try {
    res = await fetch(url, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      credentials: 'same-origin',
    });
  } catch {
    const e = new Error('Pas de connexion internet');
    e.offline = true;
    throw e;
  }
  if (res.status === 503 && res.headers.get('x-offline')) {
    const e = new Error('Pas de connexion internet');
    e.offline = true;
    throw e;
  }
  let data = null;
  try { data = await res.json(); } catch { data = null; }
  if (res.status === 401 && typeof window !== 'undefined' && !path.includes('auth/')) {
    window.location.href = '/connexion';
    throw new Error('Session expirée');
  }
  if (!res.ok) throw new Error((data && data.error) || 'Erreur serveur');
  return data;
}

const nf0 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
export const money = (v) => `${nf0.format(Math.round(Number(v) || 0))} FCFA`;
export const int = (v) => nf0.format(Number(v) || 0);
export const date = (v) => {
  if (!v) return '';
  const s = String(v);
  const d = s.length === 10 ? new Date(s + 'T00:00:00') : new Date(s);
  return isNaN(d) ? s : d.toLocaleDateString('fr-FR');
};
export const datetime = (v) => (v ? new Date(v).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '');
export const today = () => new Date().toISOString().slice(0, 10);
export const thisMonth = () => today().slice(0, 7);
export const dateLongue = (d = new Date()) => `${d.getDate()} ${MOIS[d.getMonth()]} ${d.getFullYear()}`;
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const monthLabel = (m) => {
  if (!m || !/^\d{4}-\d{2}$/.test(m)) return m || '';
  const [y, mo] = m.split('-').map(Number);
  return `${MOIS[mo - 1]} ${y}`;
};
export const shiftMonth = (m, delta) => {
  const [y, mo] = m.split('-').map(Number);
  const d = new Date(Date.UTC(y, mo - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
};

export { label, opts } from './labels';

// Numéro au format international pour WhatsApp (Sénégal par défaut)
export function waNumber(tel) {
  let d = String(tel || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('00')) d = d.slice(2);
  if (d.length === 9) d = '221' + d;
  return d;
}
export function waLink(tel, text) {
  const n = waNumber(tel);
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}

export function exportCSV(filename, columns, rows) {
  const esc = (v) => {
    const s = v == null ? '' : String(v);
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = columns.map((c) => esc(c.l)).join(';');
  const body = rows.map((r) => columns.map((c) => esc(c.v ? c.v(r) : r[c.k])).join(';')).join('\n');
  const blob = new Blob(['﻿' + head + '\n' + body], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename + '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// Petit stockage sur l'appareil (protégé : certains navigateurs le refusent)
export const store = {
  get(k, d = null) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* plein ou refusé */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* ignoré */ } },
};
export const uid = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
