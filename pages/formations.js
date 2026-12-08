import { useState } from 'react';
import SiteLayout, { useEnvoi } from '../components/SiteLayout';
import { reglagesSite, formationsAVenir, ressourcesPubliques, json } from '../lib/public';
import { label } from '../lib/labels';

export async function getServerSideProps({ res }) {
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  const [reglages, forms, ress] = await Promise.all([reglagesSite(), formationsAVenir(), ressourcesPubliques()]);
  return { props: json({ reglages, forms, ress }) };
}

function Inscription({ f }) {
  const [ouvert, setOuvert] = useState(false);
  const [v, setV] = useState({ nom: '', telephone: '', entreprise: '', site_web: '' });
  const [etat, envoyer] = useEnvoi('inscription');
  const complet = f.places && f.inscrits >= f.places;
  if (etat.ok) return <p className="s-ok">✅ Inscription enregistrée. Nous vous recontacterons avant la formation.</p>;
  if (complet) return <p className="s-meta"><b>Complet</b></p>;
  if (!ouvert) return <button className="s-btn" onClick={() => setOuvert(true)}>Je m'inscris</button>;
  return (
    <form className="s-form small" onSubmit={(e) => { e.preventDefault(); envoyer({ ...v, formation_id: f.id }); }}>
      <input required placeholder="Prénom et nom" value={v.nom} onChange={(e) => setV({ ...v, nom: e.target.value })} />
      <input required type="tel" placeholder="Téléphone (WhatsApp)" value={v.telephone} onChange={(e) => setV({ ...v, telephone: e.target.value })} />
      <input placeholder="Entreprise ou activité (facultatif)" value={v.entreprise} onChange={(e) => setV({ ...v, entreprise: e.target.value })} />
      <input className="s-piege" tabIndex={-1} autoComplete="off" value={v.site_web} onChange={(e) => setV({ ...v, site_web: e.target.value })} aria-hidden="true" />
      {etat.err && <p className="s-err">{etat.err}</p>}
      <button className="s-btn" disabled={etat.busy}>{etat.busy ? 'Envoi…' : 'Valider mon inscription'}</button>
    </form>
  );
}

export default function Formations({ reglages, forms, ress }) {
  return (
    <SiteLayout title="Formations" reglages={reglages}>
      <section className="s-page-head">
        <div className="site-wrap">
          <h1>Formations</h1>
          <p>Gestion, prix de revient, qualité et hygiène, vente, financement : des formations courtes et pratiques, en français et en wolof.</p>
        </div>
      </section>
      <section className="s-section">
        <div className="site-wrap">
          {forms.length === 0 && <p className="s-vide">Aucune formation n'est programmée pour le moment. Suivez nos actualités ou écrivez-nous pour être prévenu.</p>}
          <div className="s-forms">
            {forms.map((f) => (
              <div key={f.id} id={'f' + f.id} className="s-card s-form-card">
                <div className="s-date">
                  <b>{new Date(f.date_debut + 'T00:00:00').getDate()}</b>
                  <span>{new Date(f.date_debut + 'T00:00:00').toLocaleDateString('fr-FR', { month: 'short' })}</span>
                </div>
                <div className="s-form-body">
                  <span className="s-tag">{label('theme', f.theme)}</span>
                  <h3>{f.titre}</h3>
                  <p className="s-meta">{new Date(f.date_debut + 'T00:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                    {f.heure ? ` · ${f.heure}` : ''}{f.lieu ? ` · 📍 ${f.lieu}` : ''}
                    {f.places ? ` · ${Math.max(0, f.places - f.inscrits)} place(s) restante(s)` : ''}</p>
                  {f.description && <p className="s-pre">{f.description}</p>}
                  <Inscription f={f} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      {ress.length > 0 && (
        <section className="s-section alt">
          <div className="site-wrap">
            <h2 className="s-h2">Ressources gratuites</h2>
            <div className="s-cards3">
              {ress.map((r) => (
                <a key={r.id} href={r.lien || '#'} target="_blank" rel="noreferrer" className="s-card s-card-link">
                  <span className="s-tag">{label('cat_ressource', r.categorie)}</span>
                  <h3>{r.titre}</h3>
                  {r.description && <p>{r.description}</p>}
                </a>
              ))}
            </div>
          </div>
        </section>
      )}
    </SiteLayout>
  );
}
