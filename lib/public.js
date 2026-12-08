// Données que le site internet affiche, lues directement dans la base de l'espace de gestion.
// Tout ce qui sort d'ici est public : ne jamais y mettre de téléphone, de note interne ni de chiffre d'une entreprise.
import { q, one } from './db';
import { getSettings, DEFAULT_SETTINGS } from './api';

async function sur(fn, defaut) {
  try { return await fn(); } catch (e) { console.error('site', e.message); return defaut; }
}

export const reglagesSite = () => sur(async () => {
  const s = await getSettings();
  const pub = {};
  for (const k of Object.keys(DEFAULT_SETTINGS)) pub[k] = s[k] || '';
  return pub;
}, { ...DEFAULT_SETTINGS });

export const chiffres = () => sur(async () => {
  const r = await one(`SELECT
      count(*)::int AS accompagnes,
      count(*) FILTER (WHERE formalise)::int AS formalises,
      count(*) FILTER (WHERE sexe='F')::int AS femmes,
      count(*) FILTER (WHERE tranche_age IN ('moins_25','25_35'))::int AS jeunes,
      COALESCE(sum(emplois_actuels),0)::int AS emplois,
      count(*) FILTER (WHERE financement_obtenu)::int AS finances
    FROM beneficiaires`);
  const f = await one(`SELECT count(DISTINCT i.id)::int AS formes FROM inscriptions i JOIN formations fo ON fo.id=i.formation_id WHERE i.present IS TRUE`);
  return { ...r, formes: f?.formes || 0 };
}, null);

const VITRINE = `id, nom_entreprise, porteur, secteur, region, commune, forme_juridique, vitrine_description, vitrine_produits, vitrine_contact, vitrine_photo`;

export const entreprises = () => sur(() => q(`SELECT ${VITRINE} FROM beneficiaires WHERE vitrine_publiee AND actif ORDER BY nom_entreprise`), []);

export const entreprise = (id) => sur(() => one(`SELECT ${VITRINE} FROM beneficiaires WHERE id=$1 AND vitrine_publiee AND actif`, [Number(id) || 0]), null);

export const actualites = (limite = 30) => sur(() => q(`SELECT id, type, titre, contenu, photos, auteur_nom, auteur_entreprise, created_at
  FROM posts WHERE public AND statut='publie' ORDER BY epingle DESC, created_at DESC LIMIT $1`, [limite]), []);

export const formationsAVenir = () => sur(() => q(`SELECT f.id, f.titre, f.theme, f.date_debut, f.heure, f.lieu, f.description, f.places,
    (SELECT count(*)::int FROM inscriptions i WHERE i.formation_id=f.id) AS inscrits
  FROM formations f WHERE f.publique AND f.statut='prevue' AND f.date_debut >= current_date ORDER BY f.date_debut`), []);

export const ressourcesPubliques = () => sur(() => q(`SELECT id, titre, categorie, description, lien FROM ressources WHERE publique ORDER BY categorie, titre`), []);

// Les dates et nombres de la base ne passent pas tels quels dans les props de Next.js
export const json = (x) => JSON.parse(JSON.stringify(x ?? null));
