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
  type_partenaire: { etat: 'État / ministère / agence', collectivite: 'Mairie / collectivité', bailleur: 'Bailleur / coopération', ong: 'ONG / fondation', entreprise: 'Entreprise', banque: 'Banque / microfinance', autre: 'Autre' },
  statut_partenaire: { prospect: 'À contacter', en_discussion: 'En discussion', actif: 'Partenaire actif', ancien: 'Ancien partenaire' },
  statut_projet: { en_preparation: 'En préparation', soumis: 'Soumis, en attente', en_cours: 'En cours', termine: 'Terminé', refuse: 'Refusé' },
  cat_entree: { subvention: 'Subvention / financement', prestation: 'Prestation de services', cotisation: 'Cotisation des membres', don: 'Don', apport: 'Apport des fondateurs', autre_entree: 'Autre entrée' },
  cat_sortie: { salaires: 'Salaires et indemnités', transport: 'Transport', formation: 'Formations et ateliers', materiel: 'Matériel et équipement', loyer: 'Loyer et charges', communication: 'Communication et internet', administratif: 'Frais administratifs et bancaires', appui: 'Appui aux bénéficiaires', autre_sortie: 'Autre dépense' },
  mode: { especes: 'Espèces', wave: 'Wave', orange_money: 'Orange Money', banque: 'Banque / virement', cheque: 'Chèque' },
  statut_tache: { a_faire: 'À faire', en_cours: 'En cours', termine: 'Terminé' },
  priorite: { basse: 'Basse', normale: 'Normale', haute: 'Haute' },
  cat_document: { statuts: 'Statuts et textes officiels', politique: 'Politiques et règlements', convention: 'Conventions et contrats', projet: 'Dossiers de projet', rapport: "Rapports d'activité", financier: 'Pièces financières', pv: 'Procès-verbaux', communication: 'Communication', autre: 'Autre' },
  cat_ressource: { guide: 'Guide', modele: 'Modèle à remplir', video: 'Vidéo', lien: 'Lien utile', officiel: 'Document officiel' },
};
export const ETAPES = Object.keys(LABELS.etape);
export const opts = (key) => Object.entries(LABELS[key]);
export const label = (key, v) => LABELS[key]?.[v] || v || '';
export const has = (key, v) => Object.prototype.hasOwnProperty.call(LABELS[key], v);
