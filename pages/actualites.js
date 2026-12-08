import SiteLayout from '../components/SiteLayout';
import { reglagesSite, actualites, json } from '../lib/public';

export async function getServerSideProps({ res }) {
  res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=600');
  const [reglages, actus] = await Promise.all([reglagesSite(), actualites(40)]);
  return { props: json({ reglages, actus }) };
}

export default function Actualites({ reglages, actus }) {
  return (
    <SiteLayout title="Actualités" reglages={reglages}>
      <section className="s-page-head">
        <div className="site-wrap">
          <h1>Actualités</h1>
          <p>La vie du réseau Suquali Africa : formations, réussites, opportunités et événements.</p>
        </div>
      </section>
      <section className="s-section">
        <div className="site-wrap s-actus">
          {actus.length === 0 && <p className="s-vide">Les premières actualités arrivent bientôt.</p>}
          {actus.map((a) => (
            <article key={a.id} id={'a' + a.id} className="s-actu">
              <p className="s-meta">{new Date(a.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                {a.auteur_entreprise ? ` · ${a.auteur_entreprise}` : ''}</p>
              {a.titre && <h2>{a.titre}</h2>}
              <p className="s-pre">{a.contenu}</p>
              {a.photos?.length > 0 && <div className="s-actu-photos">{a.photos.map((p, i) => <img key={i} src={p} alt="" />)}</div>}
            </article>
          ))}
        </div>
      </section>
    </SiteLayout>
  );
}
