// Libellés partagés entre le site, l'espace de gestion et l'API
export const LABELS = {
  secteur: {
    agroalimentaire: 'Agroalimentaire et transformation', agriculture: 'Agriculture et élevage', commerce: 'Commerce',
    artisanat: 'Artisanat', couture: 'Couture et mode', beaute: 'Beauté et cosmétique', restauration: 'Restauration',
    services: 'Services', numerique: 'Numérique', btp: 'BTP et construction', transport: 'Transport et logistique',
    environnement: 'Environnement et recyclage', autre: 'Autre',
  },
  region: {
    dakar: 'Dakar', thies: 'Thiès', diourbel: 'Diourbel', fatick: 'Fatick', kaffrine: 'Kaffrine', kaolack: 'Kaolack',
    kedougou: 'Kédougou', kolda: 'Kolda', louga: 'Louga', matam: 'Matam', saint_louis: 'Saint-Louis', sedhiou: 'Sédhiou',
    tambacounda: 'Tambacounda', ziguinchor: 'Ziguinchor', autre_pays: 'Hors Sénégal',
  },
  forme: { informel: 'Informel', entreprise_individuelle: 'Entreprise individuelle', gie: 'GIE', suarl: 'SUARL', sarl: 'SARL', sas: 'SAS', cooperative: 'Coopérative', association: 'Association' },
  etape: {
    diagnostic: '1. Diagnostic', structuration: '2. Structuration', renforcement: '3. Renforcement', outils: '4. Outils et suivi',
    croissance: '5. Croissance', autonome: 'Autonome',
  },
  sexe: { F: 'Femme', H: 'Homme' },
  tranche_age: { moins_25: 'Moins de 25 ans', '25_35': '25 à 35 ans', '36_50': '36 à 50 ans', plus_50: 'Plus de 50 ans' },
  besoin: {
    formalisation: 'Formaliser mon activité', gestion: 'Mieux gérer (comptes, prix, stocks)', qualite: 'Qualité, hygiène, autorisations',
    vente: 'Vendre plus', financement: 'Trouver un financement', idee: 'Lancer mon idée de projet', autre: 'Autre',
  },
  statut_demande: { nouvelle: 'Nouvelle', contactee: 'Contactée', acceptee: 'Acceptée', refusee: 'Sans suite' },
  type_suivi: { diagnostic: 'Diagnostic', visite: 'Visite', appel: 'Appel', formation: 'Formation', financement: 'Financement', autre: 'Autre' },
  theme: { gestion: 'Gestion et comptabilité', formalisation: 'Formalisation', qualite: 'Qualité et hygiène', marketing: 'Marketing et vente', financement: 'Financement', numerique: 'Numérique', leadership: 'Leadership', environnement: 'Environnement', autre: 'Autre' },
  statut_formation: { prevue: 'Prévue', terminee: 'Terminée', annulee: 'Annulée' },
  cat_ressource: { guide: 'Guide', modele: 'Modèle à remplir', video: 'Vidéo', lien: 'Lien utile', officiel: 'Document officiel' },
};
export const ETAPES = Object.keys(LABELS.etape);
export const opts = (key) => Object.entries(LABELS[key]);
export const label = (key, v) => LABELS[key]?.[v] || v || '';
export const has = (key, v) => Object.prototype.hasOwnProperty.call(LABELS[key], v);
