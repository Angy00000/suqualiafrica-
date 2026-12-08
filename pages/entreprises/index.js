import Link from 'next/link';
import { useState } from 'react';
import SiteLayout from '../../components/SiteLayout';
import { reglagesSite, entreprises, json } from '../../lib/public';
import { label, opts } from '../../lib/labels';

export async function getServerSideProps({ res }) {
  res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=600');
  const [reglages, ents] = await Promise.all([reglagesSite(), entreprises()]);
  return { props: json({ reglages, ents }) };
}

export default function Annuaire({ reglages, ents }) {
  const [rech, setRech] = useState('');
  const [secteur, setSecteur] = useState('');
  const liste = ents.filter((e) => (!secteur || e.secteur === secteur)
    && (!rech || `${e.nom_entreprise} ${e.vitrine_produits || ''} ${e.commune || ''}`.toLowerCase().includes(rech.toLowerCase())));
  const secteurs = opts('secteur').filter(([k]) => ents.some((e) => e.secteur === k));
  return (
    <SiteLayout title="Nos entreprises" reglages={reglages} description="Annuaire des entreprises accompagnées par Suquali Africa : produits, services et contacts.">
      <section className="s-page-head">
        <div className="site-wrap">
          <h1>Nos entreprises</h1>
          <p>Les entreprises et initiatives accompagnées par Suquali Africa. Achetez local, faites-leur confiance.</p>
        </div>
      </section>
      <section className="s-section">
        <div className="site-wrap">
          {ents.length === 0 ? (
            <p className="s-vide">L'annuaire se remplit au fil des accompagnements. Revenez bientôt !</p>
          ) : (
            <>
              <div className="s-filtres">
                <input type="search" placeholder="Rechercher un produit, une entreprise…" value={rech} onChange={(e) => setRech(e.target.value)} />
                <select value={secteur} onChange={(e) => setSecteur(e.target.value)}>
                  <option value="">Tous les secteurs</option>
                  {secteurs.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
              </div>
              <div className="s-cards3">
                {liste.map((e) => (
                  <Link key={e.id} href={'/entreprises/' + e.id} className="s-card s-card-link s-ent">
                    {e.vitrine_photo ? <img src={e.vitrine_photo} alt="" /> : <div className="s-ent-ph">{e.nom_entreprise[0]}</div>}
                    <h3>{e.nom_entreprise}</h3>
                    <p className="s-meta">{label('secteur', e.secteur)}{e.region ? ' · ' + label('region', e.region) : ''}</p>
                    {e.vitrine_description && <p>{e.vitrine_description.slice(0, 120)}{e.vitrine_description.length > 120 ? '…' : ''}</p>}
                  </Link>
                ))}
              </div>
              {liste.length === 0 && <p className="s-vide">Aucune entreprise ne correspond à votre recherche.</p>}
            </>
          )}
        </div>
      </section>
    </SiteLayout>
  );
}
