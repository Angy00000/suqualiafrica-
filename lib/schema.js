// Schéma de la base. Tout est en « IF NOT EXISTS » : on peut le relancer sans risque.
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id serial PRIMARY KEY,
  name text NOT NULL,
  login text NOT NULL UNIQUE,
  phone text,
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'consultation',
  beneficiaire_id int,
  active boolean NOT NULL DEFAULT true,
  doit_changer boolean NOT NULL DEFAULT false,
  session_version int NOT NULL DEFAULT 0,
  last_login timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS settings (
  key text PRIMARY KEY,
  value text
);

CREATE TABLE IF NOT EXISTS counters (
  key text PRIMARY KEY,
  value int NOT NULL
);

CREATE TABLE IF NOT EXISTS login_attempts (
  cle text PRIMARY KEY,
  nb int NOT NULL DEFAULT 0,
  premier timestamptz NOT NULL DEFAULT now(),
  bloque_jusqua timestamptz
);

CREATE TABLE IF NOT EXISTS journal (
  id serial PRIMARY KEY,
  user_id int,
  user_name text,
  action text NOT NULL,
  objet text,
  objet_id text,
  details jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Demandes d'accompagnement reçues depuis le site
CREATE TABLE IF NOT EXISTS demandes (
  id serial PRIMARY KEY,
  nom text NOT NULL,
  telephone text NOT NULL,
  email text,
  entreprise text,
  secteur text,
  region text,
  sexe text,
  tranche_age text,
  besoin text,
  message text,
  statut text NOT NULL DEFAULT 'nouvelle',      -- nouvelle, contactee, acceptee, refusee
  beneficiaire_id int,
  traite_par text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Entreprises et initiatives accompagnées
CREATE TABLE IF NOT EXISTS beneficiaires (
  id serial PRIMARY KEY,
  numero text UNIQUE,
  nom_entreprise text NOT NULL,
  porteur text NOT NULL,
  sexe text,                                     -- F, H
  tranche_age text,                              -- moins_25, 25_35, 36_50, plus_50
  telephone text,
  email text,
  secteur text NOT NULL DEFAULT 'autre',
  region text,
  commune text,
  forme_juridique text NOT NULL DEFAULT 'informel',
  ninea text,
  rccm text,
  etape text NOT NULL DEFAULT 'diagnostic',      -- diagnostic, structuration, renforcement, outils, croissance, autonome
  formalise boolean NOT NULL DEFAULT false,
  date_formalisation date,
  emplois_depart int NOT NULL DEFAULT 0,
  emplois_actuels int NOT NULL DEFAULT 0,
  financement_obtenu boolean NOT NULL DEFAULT false,
  montant_financement numeric(14,2) NOT NULL DEFAULT 0,
  conseiller_id int REFERENCES users(id) ON DELETE SET NULL,
  date_entree date NOT NULL DEFAULT current_date,
  actif boolean NOT NULL DEFAULT true,
  notes text,
  -- Vitrine publique (site internet)
  vitrine_publiee boolean NOT NULL DEFAULT false,
  vitrine_description text,
  vitrine_produits text,
  vitrine_contact text,
  vitrine_photo text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS benef_etape ON beneficiaires(etape);

-- Suivi de l'accompagnement (visites, appels, diagnostics)
CREATE TABLE IF NOT EXISTS suivis (
  id serial PRIMARY KEY,
  beneficiaire_id int NOT NULL REFERENCES beneficiaires(id) ON DELETE CASCADE,
  date_suivi date NOT NULL DEFAULT current_date,
  type text NOT NULL DEFAULT 'visite',           -- diagnostic, visite, appel, formation, autre
  resume text NOT NULL,
  prochaine_action text,
  user_id int,
  user_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS suivis_benef ON suivis(beneficiaire_id);

-- Réseau interne (et actualités publiques du site)
CREATE TABLE IF NOT EXISTS posts (
  id serial PRIMARY KEY,
  type text NOT NULL DEFAULT 'info',
  titre text,
  contenu text NOT NULL,
  photos jsonb NOT NULL DEFAULT '[]',
  statut text NOT NULL DEFAULT 'publie',         -- a_valider, publie, refuse
  public boolean NOT NULL DEFAULT false,         -- affiché aussi sur le site internet
  epingle boolean NOT NULL DEFAULT false,
  auteur_id int,
  auteur_nom text,
  auteur_entreprise text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS commentaires (
  id serial PRIMARY KEY,
  post_id int NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  auteur_id int,
  auteur_nom text,
  contenu text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS com_post ON commentaires(post_id);

-- Formations et événements
CREATE TABLE IF NOT EXISTS formations (
  id serial PRIMARY KEY,
  titre text NOT NULL,
  theme text NOT NULL DEFAULT 'gestion',
  date_debut date NOT NULL,
  heure text,
  lieu text,
  description text,
  places int,
  publique boolean NOT NULL DEFAULT true,        -- inscription ouverte depuis le site
  statut text NOT NULL DEFAULT 'prevue',         -- prevue, terminee, annulee
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS inscriptions (
  id serial PRIMARY KEY,
  formation_id int NOT NULL REFERENCES formations(id) ON DELETE CASCADE,
  beneficiaire_id int REFERENCES beneficiaires(id) ON DELETE SET NULL,
  nom text NOT NULL,
  telephone text,
  entreprise text,
  present boolean,
  source text NOT NULL DEFAULT 'espace',         -- site, espace
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS insc_formation ON inscriptions(formation_id);

-- Ressources (guides, modèles, liens)
CREATE TABLE IF NOT EXISTS ressources (
  id serial PRIMARY KEY,
  titre text NOT NULL,
  categorie text NOT NULL DEFAULT 'guide',
  description text,
  lien text,
  publique boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Messages du formulaire de contact
CREATE TABLE IF NOT EXISTS messages (
  id serial PRIMARY KEY,
  nom text NOT NULL,
  contact text NOT NULL,
  sujet text,
  message text NOT NULL,
  lu boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
`;
