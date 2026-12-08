import { handler } from '../../lib/api';
import { can } from '../../lib/perms';
import { q, one } from '../../lib/db';

// Tableau de bord et indicateurs d'impact
export default handler(async (req, res, user) => {
  const total = await one(`SELECT
      count(*)::int AS accompagnes,
      count(*) FILTER (WHERE formalise)::int AS formalises,
      count(*) FILTER (WHERE sexe='F')::int AS femmes,
      count(*) FILTER (WHERE tranche_age IN ('moins_25','25_35'))::int AS jeunes,
      COALESCE(sum(emplois_actuels),0)::int AS emplois,
      COALESCE(sum(GREATEST(emplois_actuels - emplois_depart, 0)),0)::int AS emplois_crees,
      count(*) FILTER (WHERE financement_obtenu)::int AS finances,
      COALESCE(sum(montant_financement),0)::float AS montant_finance,
      count(*) FILTER (WHERE vitrine_publiee)::int AS vitrines
    FROM beneficiaires WHERE actif`);
  const parEtape = await q('SELECT etape, count(*)::int AS n FROM beneficiaires WHERE actif GROUP BY etape');
  const parSecteur = await q('SELECT secteur, count(*)::int AS n FROM beneficiaires WHERE actif GROUP BY secteur ORDER BY n DESC');
  const parRegion = await q("SELECT COALESCE(region,'inconnue') AS region, count(*)::int AS n FROM beneficiaires WHERE actif GROUP BY 1 ORDER BY n DESC");
  const demandes = await one("SELECT count(*) FILTER (WHERE statut='nouvelle')::int AS nouvelles, count(*)::int AS total FROM demandes");
  const messages = await one('SELECT count(*) FILTER (WHERE NOT lu)::int AS non_lus FROM messages');
  const aValider = await one("SELECT count(*)::int AS n FROM posts WHERE statut='a_valider'");
  const formations = await q(`SELECT f.id, f.titre, f.date_debut, f.lieu, (SELECT count(*)::int FROM inscriptions i WHERE i.formation_id=f.id) AS inscrits, f.places
    FROM formations f WHERE f.statut='prevue' AND f.date_debut >= current_date ORDER BY f.date_debut LIMIT 5`);
  const formes = await one('SELECT count(*) FILTER (WHERE present)::int AS n FROM inscriptions');
  const sansSuivi = await q(`SELECT b.id, b.nom_entreprise, b.porteur, b.etape, max(s.date_suivi) AS dernier
    FROM beneficiaires b LEFT JOIN suivis s ON s.beneficiaire_id=b.id WHERE b.actif AND b.etape<>'autonome'
    GROUP BY b.id HAVING max(s.date_suivi) IS NULL OR max(s.date_suivi) < current_date - 30 ORDER BY max(s.date_suivi) NULLS FIRST LIMIT 8`);
  const prochaines = await q(`SELECT DISTINCT ON (s.beneficiaire_id) s.beneficiaire_id, s.prochaine_action, s.date_suivi, b.nom_entreprise
    FROM suivis s JOIN beneficiaires b ON b.id=s.beneficiaire_id WHERE b.actif AND s.prochaine_action IS NOT NULL
    ORDER BY s.beneficiaire_id, s.date_suivi DESC, s.id DESC LIMIT 8`);
  const finances = can(user.role, 'finances') ? await one(`SELECT
      COALESCE(sum(CASE WHEN sens='entree' THEN montant ELSE -montant END) FILTER (WHERE NOT annule),0)::float AS solde,
      COALESCE(sum(montant) FILTER (WHERE NOT annule AND sens='entree' AND date_trunc('month',date_op)=date_trunc('month',current_date)),0)::float AS entrees_mois,
      COALESCE(sum(montant) FILTER (WHERE NOT annule AND sens='sortie' AND date_trunc('month',date_op)=date_trunc('month',current_date)),0)::float AS sorties_mois
    FROM operations`) : null;
  const mesTaches = can(user.role, 'taches') ? await q(`SELECT id, titre, echeance, priorite, statut FROM taches
    WHERE responsable_id=$1 AND statut<>'termine' ORDER BY echeance NULLS LAST LIMIT 8`, [user.id]) : [];
  const enRetard = can(user.role, 'taches') ? (await one("SELECT count(*)::int AS n FROM taches WHERE statut<>'termine' AND echeance < current_date")).n : 0;
  return { finances, mesTaches, enRetard, total, parEtape, parSecteur, parRegion, demandes, messages, aValider: aValider.n, formations, formes: formes.n, sansSuivi, prochaines };
}, { module: 'tableau' });
