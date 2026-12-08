import { useState } from 'react';
import SiteLayout, { useEnvoi } from '../components/SiteLayout';
import { reglagesSite, json } from '../lib/public';

export async function getServerSideProps({ res }) {
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
  return { props: json({ reglages: await reglagesSite() }) };
}

export default function Contact({ reglages: s }) {
  const [v, setV] = useState({ nom: '', contact: '', sujet: '', message: '', site_web: '' });
  const [etat, envoyer] = useEnvoi('contact');
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });
  return (
    <SiteLayout title="Contact" reglages={s}>
      <section className="s-page-head">
        <div className="site-wrap">
          <h1>Contact</h1>
          <p>Une question, un partenariat, une proposition ? Écrivez-nous.</p>
        </div>
      </section>
      <section className="s-section">
        <div className="site-wrap s-two">
          <div className="s-coord">
            <h2 className="s-h2">Nos coordonnées</h2>
            {s.adresse && <p>📍 {s.adresse}</p>}
            {s.telephone && <p>📞 <a href={'tel:' + s.telephone.replace(/[^\d+]/g, '')}>{s.telephone}</a></p>}
            {s.whatsapp && <p>💬 WhatsApp : {s.whatsapp}</p>}
            {s.email && <p>✉️ <a href={'mailto:' + s.email}>{s.email}</a></p>}
            <img src="/img/embleme.webp" alt="" className="s-coord-img" />
          </div>
          {etat.ok ? (
            <div className="s-merci"><h2>Message envoyé ✅</h2><p>Merci ! Nous vous répondons au plus vite.</p></div>
          ) : (
            <form className="s-form" onSubmit={(e) => { e.preventDefault(); envoyer(v); }}>
              <label>Prénom et nom *<input required value={v.nom} onChange={set('nom')} /></label>
              <label>Téléphone ou e-mail *<input required value={v.contact} onChange={set('contact')} /></label>
              <label>Sujet<input value={v.sujet} onChange={set('sujet')} /></label>
              <label>Message *<textarea required rows={6} value={v.message} onChange={set('message')} /></label>
              <input className="s-piege" tabIndex={-1} autoComplete="off" value={v.site_web} onChange={set('site_web')} aria-hidden="true" />
              {etat.err && <p className="s-err">{etat.err}</p>}
              <button className="s-btn gold" disabled={etat.busy}>{etat.busy ? 'Envoi…' : 'Envoyer'}</button>
            </form>
          )}
        </div>
      </section>
    </SiteLayout>
  );
}
