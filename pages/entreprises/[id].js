import Link from 'next/link';
import SiteLayout from '../../components/SiteLayout';
import { reglagesSite, entreprise, json } from '../../lib/public';
import { label } from '../../lib/labels';

export async function getServerSideProps({ params, res }) {
  const [reglages, e] = await Promise.all([reglagesSite(), entreprise(params.id)]);
  if (!e) return { notFound: true };
  res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=600');
  return { props: json({ reglages, e }) };
}

// Lien de contact : un numéro devient un lien WhatsApp, une adresse e-mail un lien mail
function Contact({ v }) {
  const d = String(v).replace(/\D/g, '');
  if (/@/.test(v)) return <a href={'mailto:' + v}>{v}</a>;
  if (d.length >= 9 && d.length <= 13) {
    const n = d.length === 9 ? '221' + d : d.replace(/^00/, '');
    return <a href={'https://wa.me/' + n} target="_blank" rel="noreferrer">{v} (WhatsApp)</a>;
  }
  return <span>{v}</span>;
}

export default function Fiche({ reglages, e }) {
  return (
    <SiteLayout title={e.nom_entreprise} reglages={reglages} description={e.vitrine_description?.slice(0, 160)}>
      <section className="s-section">
        <div className="site-wrap">
          <Link href="/entreprises" className="s-retour">← Toutes les entreprises</Link>
          <div className="s-fiche">
            {e.vitrine_photo ? <img src={e.vitrine_photo} alt={e.nom_entreprise} /> : <div className="s-ent-ph big">{e.nom_entreprise[0]}</div>}
            <div>
              <span className="s-tag">{label('secteur', e.secteur)}</span>
              <h1>{e.nom_entreprise}</h1>
              <p className="s-meta">Porté par {e.porteur}{e.commune ? ` · ${e.commune}` : ''}{e.region ? `, ${label('region', e.region)}` : ''}</p>
              {e.vitrine_description && <p className="s-pre">{e.vitrine_description}</p>}
              {e.vitrine_produits && <><h3>Produits et services</h3><p className="s-pre">{e.vitrine_produits}</p></>}
              {e.vitrine_contact && <p className="s-contact">📞 <Contact v={e.vitrine_contact} /></p>}
            </div>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
