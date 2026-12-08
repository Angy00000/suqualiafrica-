import { useState } from 'react';
import SiteLayout, { useEnvoi } from '../components/SiteLayout';
import { reglagesSite, json } from '../lib/public';
import { opts } from '../lib/labels';

export async function getServerSideProps({ res }) {
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
  return { props: json({ reglages: await reglagesSite() }) };
}

const VIDE = { nom: '', telephone: '', email: '', entreprise: '', secteur: '', region: '', sexe: '', tranche_age: '', besoin: '', message: '', site_web: '' };

export default function Rejoindre({ reglages }) {
  const [v, setV] = useState(VIDE);
  const [etat, envoyer] = useEnvoi('demande');
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });
  return (
    <SiteLayout title="Se faire accompagner" reglages={reglages}>
      <section className="s-page-head">
        <div className="site-wrap">
          <h1>Se faire accompagner</h1>
          <p>Vous avez une activité, un groupement ou une idée de projet ? Remplissez ce formulaire : un conseiller Suquali Africa vous rappelle pour faire le point avec vous.</p>
        </div>
      </section>
      <section className="s-section">
        <div className="site-wrap s-form-wrap">
          {etat.ok ? (
            <div className="s-merci">
              <h2>Merci, votre demande est bien arrivée ✅</h2>
              <p>Un conseiller vous appellera au {v.telephone} dans les prochains jours. Gardez votre téléphone à portée de main !</p>
            </div>
          ) : (
            <form className="s-form" onSubmit={(e) => { e.preventDefault(); envoyer(v); }}>
              <div className="s-grid2">
                <label>Prénom et nom *<input required value={v.nom} onChange={set('nom')} /></label>
                <label>Téléphone (WhatsApp) *<input required type="tel" value={v.telephone} onChange={set('telephone')} placeholder="77 000 00 00" /></label>
                <label>E-mail<input type="email" value={v.email} onChange={set('email')} /></label>
                <label>Nom de l'entreprise, du groupement ou du projet<input value={v.entreprise} onChange={set('entreprise')} /></label>
                <label>Secteur d'activité
                  <select value={v.secteur} onChange={set('secteur')}><option value="">Choisir</option>{opts('secteur').map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                </label>
                <label>Région
                  <select value={v.region} onChange={set('region')}><option value="">Choisir</option>{opts('region').map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                </label>
                <label>Vous êtes
                  <select value={v.sexe} onChange={set('sexe')}><option value="">Choisir</option>{opts('sexe').map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                </label>
                <label>Votre âge
                  <select value={v.tranche_age} onChange={set('tranche_age')}><option value="">Choisir</option>{opts('tranche_age').map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                </label>
              </div>
              <label>Votre besoin principal
                <select value={v.besoin} onChange={set('besoin')}><option value="">Choisir</option>{opts('besoin').map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
              </label>
              <label>Parlez-nous de votre activité<textarea rows={5} value={v.message} onChange={set('message')} placeholder="Ce que vous faites, depuis quand, ce qui vous bloque…" /></label>
              <input className="s-piege" tabIndex={-1} autoComplete="off" value={v.site_web} onChange={set('site_web')} aria-hidden="true" />
              {etat.err && <p className="s-err">{etat.err}</p>}
              <p className="s-note">Vos informations servent uniquement à vous recontacter et à préparer votre accompagnement. Elles ne sont jamais publiées ni vendues.</p>
              <button className="s-btn gold" disabled={etat.busy}>{etat.busy ? 'Envoi…' : 'Envoyer ma demande'}</button>
            </form>
          )}
        </div>
      </section>
    </SiteLayout>
  );
}
