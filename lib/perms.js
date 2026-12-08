// Rôles et droits — partagé entre le serveur et l'interface.
// 'w' = lecture + écriture, 'r' = lecture seule.
export const ROLES = {
  admin: { label: 'Administrateur', desc: 'Accès à tout, comptes et paramètres' },
  direction: { label: 'Direction', desc: 'Accès à tout, gère les comptes' },
  conseiller: { label: 'Conseiller / animateur', desc: 'Bénéficiaires, suivis, formations, réseau, demandes' },
  consultation: { label: 'Consultation', desc: 'Lecture seule (partenaires, membres du conseil)' },
  entrepreneur: { label: 'Entrepreneur accompagné', desc: 'Réseau, son entreprise et sa vitrine, formations et ressources' },
};

const TOUT = { tableau: 'w', demandes: 'w', beneficiaires: 'w', reseau: 'w', moderation: 'w', formations: 'w', ressources: 'w', messages: 'w', comptes: 'w', parametres: 'w', journal: 'r' };
const RIGHTS = {
  admin: TOUT,
  direction: TOUT,
  conseiller: { tableau: 'r', demandes: 'w', beneficiaires: 'w', reseau: 'w', moderation: 'w', formations: 'w', ressources: 'w', messages: 'r' },
  consultation: { tableau: 'r', beneficiaires: 'r', reseau: 'r', formations: 'r', ressources: 'r' },
  entrepreneur: { reseau: 'w', mon: 'w', formations: 'r', ressources: 'r' },
};

export function can(role, module, mode = 'r') {
  const r = RIGHTS[role]?.[module];
  if (!r) return false;
  return mode === 'r' ? true : r === 'w';
}

export const isStaff = (role) => role && role !== 'entrepreneur';
