import Link from 'next/link';
import SiteLayout from '../components/SiteLayout';
import { reglagesSite, chiffres, entreprises, actualites, formationsAVenir, json } from '../lib/public';
import { label } from '../lib/labels';

const DOMAINES = [
  ['🏛️', 'Formalisation', "Statut juridique, NINEA, registre de commerce, comptes simples : nous rendons l'entreprise visible et finançable."],
  ['👩🏾‍💼', 'Femmes entrepreneures', 'Appui aux GIE, groupements et coopératives : gestion, transformation, qualité des produits, vente.'],
  ['🚀', 'Jeunes entrepreneurs', 'Incubation, mentorat et montage de projets, jusqu\'à la rencontre avec les financeurs.'],
  ['🌱', 'Développement durable', 'Transformer sur place, réduire les pertes, valoriser les déchets, économiser l\'énergie.'],
];

const PARCOURS = [
  ['Diagnostic', "On vient vous voir et on fait le point avec vous sur votre activité."],
  ['Structuration', 'Choix du statut, démarches, ouverture de compte.'],
  ['Renforcement', 'Formations en gestion, prix de revient, qualité, hygiène.'],
  ['Outils et suivi', 'Des outils simples et un suivi chaque mois.'],
  ['Croissance', 'Accès aux marchés et aux financements.'],
];

export async function getServerSideProps({ res }) {
  res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=600');
  const [reglages, stats, ents, actus, forms] = await Promise.all([reglagesSite(), chiffres(), entreprises(), actualites(3), formationsAVenir()]);
  return { props: json({ reglages, stats, ents: ents.slice(0, 6), actus, forms: forms.slice(0, 3) }) };
}

export default function Accueil({ reglages, stats, ents, actus, forms }) {
  const montrerChiffres = stats && stats.accompagnes >= 10;
  return (
    <SiteLayout reglages={reglages}>
      <section className="s-hero">
        <div className="site-wrap s-hero-in">
          <div>
            <span className="s-kicker">Formalisation · Femmes · Jeunes · Développement durable</span>
            <h1>Chaque initiative<br />mérite de grandir.</h1>
            <p>Suquali Africa accompagne les petites entreprises et initiatives, en priorité celles des femmes et des jeunes, pour qu'elles deviennent solides, rentables et créatrices d'emplois. Quand les entreprises grandissent, le pays se développe.</p>
            <div className="s-hero-btns">
              <Link href="/rejoindre" className="s-btn gold">Se faire accompagner</Link>
              <Link href="/a-propos" className="s-btn ghost">Découvrir notre démarche</Link>
            </div>
          </div>
          <img src="/img/logo.webp" alt="Suquali Africa — Chaque initiative mérite de grandir" className="s-hero-logo" />
        </div>
      </section>

      <section className="s-band">
        <div className="site-wrap">
          <p className="s-mot"><b>Suquali</b>, en wolof, veut dire <b>« relever, faire grandir »</b>. Au Sénégal, la grande majorité des activités économiques restent informelles : elles font vivre des familles, mais elles restent fragiles. Nous allons chercher les entrepreneurs là où ils sont, dans les quartiers, les marchés et les groupements.</p>
        </div>
      </section>

      <section className="s-section">
        <div className="site-wrap">
          <h2 className="s-h2">Ce que nous faisons</h2>
          <div className="s-cards4">
            {DOMAINES.map(([ic, t, d]) => (
              <div key={t} className="s-card"><div className="s-ic">{ic}</div><h3>{t}</h3><p>{d}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="s-section alt">
        <div className="site-wrap">
          <h2 className="s-h2">Un parcours en cinq étapes</h2>
          <ol className="s-parcours">
            {PARCOURS.map(([t, d], i) => <li key={t}><span>{i + 1}</span><b>{t}</b><p>{d}</p></li>)}
          </ol>
        </div>
      </section>

      {montrerChiffres && (
        <section className="s-section">
          <div className="site-wrap">
            <h2 className="s-h2">Notre impact</h2>
            <div className="s-chiffres">
              <div><b>{stats.accompagnes}</b><span>entreprises accompagnées</span></div>
              <div><b>{stats.formalises}</b><span>entreprises formalisées</span></div>
              <div><b>{Math.round((stats.femmes / stats.accompagnes) * 100)} %</b><span>de femmes</span></div>
              <div><b>{stats.emplois}</b><span>emplois soutenus</span></div>
            </div>
          </div>
        </section>
      )}

      {forms.length > 0 && (
        <section className="s-section alt">
          <div className="site-wrap">
            <div className="s-head-row"><h2 className="s-h2">Prochaines formations</h2><Link href="/formations">Toutes les formations →</Link></div>
            <div className="s-cards3">
              {forms.map((f) => (
                <Link key={f.id} href={'/formations#f' + f.id} className="s-card s-card-link">
                  <span className="s-tag">{label('theme', f.theme)}</span>
                  <h3>{f.titre}</h3>
                  <p className="s-meta">📅 {new Date(f.date_debut + 'T00:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}{f.lieu ? ` · 📍 ${f.lieu}` : ''}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {ents.length > 0 && (
        <section className="s-section">
          <div className="site-wrap">
            <div className="s-head-row"><h2 className="s-h2">Ils grandissent avec nous</h2><Link href="/entreprises">Voir l'annuaire →</Link></div>
            <div className="s-cards3">
              {ents.map((e) => (
                <Link key={e.id} href={'/entreprises/' + e.id} className="s-card s-card-link s-ent">
                  {e.vitrine_photo ? <img src={e.vitrine_photo} alt="" /> : <div className="s-ent-ph">{e.nom_entreprise[0]}</div>}
                  <h3>{e.nom_entreprise}</h3>
                  <p className="s-meta">{label('secteur', e.secteur)}{e.region ? ' · ' + label('region', e.region) : ''}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {actus.length > 0 && (
        <section className="s-section alt">
          <div className="site-wrap">
            <div className="s-head-row"><h2 className="s-h2">Actualités</h2><Link href="/actualites">Toutes les actualités →</Link></div>
            <div className="s-cards3">
              {actus.map((a) => (
                <Link key={a.id} href={'/actualites#a' + a.id} className="s-card s-card-link">
                  {a.photos?.[0] && <img src={a.photos[0]} alt="" className="s-actu-img" />}
                  <h3>{a.titre || a.contenu.slice(0, 70)}</h3>
                  <p className="s-meta">{new Date(a.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="s-final">
        <div className="site-wrap">
          <h2>Vous avez une activité ou une idée ?</h2>
          <p>Commerce, transformation, couture, agriculture, services… Parlez-nous de votre projet : un conseiller vous rappelle.</p>
          <Link href="/rejoindre" className="s-btn gold">Faire ma demande</Link>
        </div>
      </section>
    </SiteLayout>
  );
}
