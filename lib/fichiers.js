import { fail } from './api';

// Types de fichiers acceptés : le type enregistré vient de l'extension, jamais de ce que le navigateur annonce
const TYPES = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};
export const MAX_OCTETS = 3 * 1024 * 1024;

// Signatures des formats, pour refuser un fichier déguisé
function signatureOk(ext, buf) {
  const h = buf.subarray(0, 8);
  const is = (...b) => b.every((x, i) => h[i] === x);
  if (ext === 'pdf') return is(0x25, 0x50, 0x44, 0x46);
  if (ext === 'png') return is(0x89, 0x50, 0x4e, 0x47);
  if (ext === 'jpg' || ext === 'jpeg') return is(0xff, 0xd8, 0xff);
  if (ext === 'webp') return is(0x52, 0x49, 0x46, 0x46);
  if (['docx', 'xlsx', 'pptx'].includes(ext)) return is(0x50, 0x4b, 0x03, 0x04);
  if (['doc', 'xls', 'ppt'].includes(ext)) return is(0xd0, 0xcf, 0x11, 0xe0);
  return false;
}

// Fichier envoyé par le navigateur : { nom, data: 'data:…;base64,…' }
export function lireFichier(f) {
  if (!f || !f.nom || !f.data) return null;
  const nom = String(f.nom).replace(/[^\p{L}\p{N} ._()-]/gu, '_').slice(0, 120);
  const ext = (nom.split('.').pop() || '').toLowerCase();
  const type = TYPES[ext];
  if (!type) fail('Type de fichier non accepté (PDF, image, Word, Excel ou PowerPoint)');
  const m = /^data:[^;,]*;base64,([A-Za-z0-9+/=]+)$/.exec(String(f.data));
  if (!m) fail('Fichier illisible');
  const buf = Buffer.from(m[1], 'base64');
  if (buf.length > MAX_OCTETS) fail('Fichier trop lourd (3 Mo au plus)');
  if (!signatureOk(ext, buf)) fail('Le contenu du fichier ne correspond pas à son extension');
  return { nom, type, buf, taille: buf.length };
}

// Envoi d'un fichier stocké : images et PDF s'ouvrent dans le navigateur, le reste se télécharge
export function envoyerFichier(res, d) {
  const inline = /^(image\/|application\/pdf)/.test(d.fichier_type);
  res.setHeader('Content-Type', d.fichier_type);
  res.setHeader('Content-Length', d.fichier.length);
  res.setHeader('Content-Disposition', `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(d.fichier_nom)}`);
  res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox");
  res.setHeader('Cache-Control', 'private, no-store');
  res.status(200).send(d.fichier);
}
