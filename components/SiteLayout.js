import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useState } from 'react';

const MENU = [
  ['/', 'Accueil'],
  ['/a-propos', 'Qui sommes-nous'],
  ['/entreprises', 'Nos entreprises'],
  ['/formations', 'Formations'],
  ['/actualites', 'Actualités'],
  ['/contact', 'Contact'],
];

const tel = (v) => String(v || '').replace(/[^\d+]/g, '');
const wa = (v) => {
  let d = String(v || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.length === 9) d = '221' + d;
  return d;
};

export default function SiteLayout({ title, description, reglages = {}, children }) {
  const router = useRouter();
  const [ouvert, setOuvert] = useState(false);
  const s = reglages;
  const t = title ? `${title} · Suquali Africa` : 'Suquali Africa · Chaque initiative mérite de grandir';
  const reseaux = [['facebook', 'Facebook'], ['linkedin', 'LinkedIn'], ['instagram', 'Instagram'], ['tiktok', 'TikTok']].filter(([k]) => s[k]);
  return (
    <div className="site">
      <Head>
        <title>{t}</title>
        <meta name="description" content={description || "Suquali Africa accompagne les petites entreprises et initiatives, en priorité celles des femmes et des jeunes, vers la formalisation, la rentabilité et une croissance durable."} />
        <meta property="og:title" content={t} />
        <meta property="og:image" content="/img/logo.webp" />
      </Head>
      <header className="site-head">
        <div className="site-wrap site-head-in">
          <Link href="/" className="site-brand" aria-label="Accueil Suquali Africa">
            <img src="/img/embleme.webp" alt="" />
            <span><b>SUQUALI</b> <i>AFRICA</i></span>
          </Link>
          <button className="site-burger" onClick={() => setOuvert(!ouvert)} aria-label="Menu">☰</button>
          <nav className={'site-nav' + (ouvert ? ' open' : '')}>
            {MENU.map(([h, l]) => (
              <Link key={h} href={h} className={router.pathname === h || (h !== '/' && router.pathname.startsWith(h)) ? 'on' : ''} onClick={() => setOuvert(false)}>{l}</Link>
            ))}
            <Link href="/connexion" className="site-espace" onClick={() => setOuvert(false)}>Mon espace</Link>
            <Link href="/rejoindre" className="site-cta" onClick={() => setOuvert(false)}>Se faire accompagner</Link>
          </nav>
        </div>
      </header>
      <main>{children}</main>
      <footer className="site-foot">
        <div className="site-wrap site-foot-grid">
          <div>
            <img src="/img/logo.webp" alt="Suquali Africa" className="site-foot-logo" />
          </div>
          <div>
            <h4>Suquali Africa</h4>
            <p>Nous faisons grandir les petites entreprises et les initiatives locales, parce que leur réussite fait avancer tout le pays.</p>
            <p className="site-slogan">{s.slogan || 'Chaque initiative mérite de grandir'}</p>
          </div>
          <div>
            <h4>Nous joindre</h4>
            <ul>
              {s.adresse && <li>📍 {s.adresse}</li>}
              {s.telephone && <li>📞 <a href={'tel:' + tel(s.telephone)}>{s.telephone}</a></li>}
              {s.whatsapp && <li>💬 <a href={'https://wa.me/' + wa(s.whatsapp)} target="_blank" rel="noreferrer">WhatsApp</a></li>}
              {s.email && <li>✉️ <a href={'mailto:' + s.email}>{s.email}</a></li>}
              {reseaux.map(([k, l]) => <li key={k}><a href={s[k]} target="_blank" rel="noreferrer">{l}</a></li>)}
            </ul>
          </div>
          <div>
            <h4>Liens</h4>
            <ul>
              <li><Link href="/rejoindre">Demander un accompagnement</Link></li>
              <li><Link href="/formations">S'inscrire à une formation</Link></li>
              <li><Link href="/entreprises">Annuaire des entreprises</Link></li>
              <li><Link href="/connexion">Espace membres</Link></li>
            </ul>
          </div>
        </div>
        <div className="site-wrap site-copy">© {new Date().getFullYear()} Suquali Africa · Dakar, Sénégal</div>
      </footer>
    </div>
  );
}

// Petit formulaire du site : envoi, message de réussite ou d'erreur
export function useEnvoi(action) {
  const [etat, setEtat] = useState({ busy: false, ok: false, err: '' });
  async function envoyer(data) {
    setEtat({ busy: true, ok: false, err: '' });
    try {
      const r = await fetch('/api/public/' + action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "L'envoi n'a pas abouti, réessayez");
      setEtat({ busy: false, ok: true, err: '' });
      return j;
    } catch (e) {
      setEtat({ busy: false, ok: false, err: e.message === 'Failed to fetch' ? 'Pas de connexion internet' : e.message });
      return null;
    }
  }
  return [etat, envoyer, setEtat];
}
