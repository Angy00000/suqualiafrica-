import { fail, str, n, bool, isDate, nextNumber, photoOk } from './api';
import { has } from './labels';

export const CHAMPS = ['nom_entreprise', 'porteur', 'sexe', 'tranche_age', 'telephone', 'email', 'secteur', 'region', 'commune', 'forme_juridique',
  'ninea', 'rccm', 'etape', 'formalise', 'date_formalisation', 'emplois_depart', 'emplois_actuels', 'financement_obtenu', 'montant_financement',
  'conseiller_id', 'date_entree', 'actif', 'notes', 'vitrine_publiee', 'vitrine_description', 'vitrine_produits', 'vitrine_contact', 'vitrine_photo'];

// Contrôle et nettoyage d'une fiche
export function nettoyer(b, partiel = false) {
  const f = {};
  const pick = (k, list) => { if (b[k] !== undefined) f[k] = b[k] && has(list, b[k]) ? b[k] : null; };
  for (const k of ['nom_entreprise', 'porteur', 'telephone', 'email', 'commune', 'ninea', 'rccm', 'vitrine_contact']) if (b[k] !== undefined) f[k] = str(b[k], 200);
  for (const k of ['notes', 'vitrine_description', 'vitrine_produits']) if (b[k] !== undefined) f[k] = str(b[k], 4000);
  pick('sexe', 'sexe'); pick('tranche_age', 'tranche_age'); pick('region', 'region');
  if (b.secteur !== undefined) f.secteur = has('secteur', b.secteur) ? b.secteur : 'autre';
  if (b.forme_juridique !== undefined) f.forme_juridique = has('forme', b.forme_juridique) ? b.forme_juridique : 'informel';
  if (b.etape !== undefined) f.etape = has('etape', b.etape) ? b.etape : 'diagnostic';
  for (const k of ['formalise', 'financement_obtenu', 'actif', 'vitrine_publiee']) if (b[k] !== undefined) f[k] = bool(b[k]);
  for (const k of ['emplois_depart', 'emplois_actuels']) if (b[k] !== undefined) f[k] = Math.max(0, Math.round(n(b[k])));
  if (b.montant_financement !== undefined) f.montant_financement = Math.max(0, n(b.montant_financement));
  for (const k of ['date_formalisation', 'date_entree']) if (b[k] !== undefined) f[k] = isDate(b[k]) ? b[k] : null;
  if (b.conseiller_id !== undefined) f.conseiller_id = Number(b.conseiller_id) || null;
  if (b.vitrine_photo !== undefined) f.vitrine_photo = photoOk(b.vitrine_photo);
  if (f.date_entree === null) delete f.date_entree;
  if (!partiel || f.nom_entreprise !== undefined) if (!f.nom_entreprise) fail("Indiquez le nom de l'entreprise ou de l'initiative");
  if (!partiel || f.porteur !== undefined) if (!f.porteur) fail('Indiquez le nom du porteur ou de la porteuse');
  if (f.formalise && f.forme_juridique === 'informel') fail('Une entreprise formalisée doit avoir une forme juridique');
  return f;
}

export async function creerBeneficiaire(t, f) {
  const numero = await nextNumber(t, 'SQA');
  const keys = Object.keys(f).filter((k) => CHAMPS.includes(k));
  return t.one(`INSERT INTO beneficiaires (numero, ${keys.join(',')}) VALUES ($1, ${keys.map((_, i) => '$' + (i + 2)).join(',')}) RETURNING *`,
    [numero, ...keys.map((k) => f[k])]);
}
