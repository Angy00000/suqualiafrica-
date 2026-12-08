import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import Link from 'next/link';
import { api } from '../../lib/client';
import { ROLES, can } from '../../lib/perms';
import { Loading } from '../../components/ui';
import Tableau from '../../components/espace/Tableau';
import Demandes from '../../components/espace/Demandes';
import Beneficiaires from '../../components/espace/Beneficiaires';
import BeneficiaireFiche from '../../components/espace/BeneficiaireFiche';
import Reseau from '../../components/espace/Reseau';
import Formations from '../../components/espace/Formations';
import Ressources from '../../components/espace/Ressources';
import MonEntreprise from '../../components/espace/MonEntreprise';
import Comptes from '../../components/espace/Comptes';
import Parametres from '../../components/espace/Parametres';
import Finances from '../../components/espace/Finances';
import Partenaires from '../../components/espace/Partenaires';
import Projets from '../../components/espace/Projets';
import Taches from '../../components/espace/Taches';
import Documents from '../../components/espace/Documents';
import { ChangerCode, MonCompte } from '../../components/espace/Acces';

const NAV = [
  { k: 'tableau', l: 'Tableau de bord', ic: '🏠', m: 'tableau', short: 'Accueil' },
  { k: 'mon', l: 'Mon entreprise', ic: '🏪', m: 'mon', short: 'Entreprise' },
  { k: 'reseau', l: 'Réseau Suquali', ic: '💬', m: 'reseau', short: 'Réseau' },
  { k: 'demandes', l: 'Demandes et messages', ic: '📥', m: 'demandes', short: 'Demandes' },
  { k: 'beneficiaires', l: 'Bénéficiaires', ic: '🌱', m: 'beneficiaires', short: 'Bénéf.' },
  { k: 'formations', l: 'Formations', ic: '🎓', m: 'formations', short: 'Formations' },
  { k: 'ressources', l: 'Ressources', ic: '📚', m: 'ressources' },
  { sep: 'Gestion interne' },
  { k: 'taches', l: 'Équipe et tâches', ic: '✅', m: 'taches' },
  { k: 'finances', l: 'Finances', ic: '💰', m: 'finances' },
  { k: 'partenaires', l: 'Partenaires', ic: '🤝', m: 'partenaires' },
  { k: 'projets', l: 'Projets', ic: '📌', m: 'partenaires' },
  { k: 'documents', l: 'Documents', ic: '🗂️', m: 'documents' },
  { sep: 'Administration' },
  { k: 'comptes', l: 'Comptes', ic: '🔐', m: 'comptes' },
  { k: 'parametres', l: 'Site et paramètres', ic: '⚙️', m: 'parametres' },
  { k: 'compte', l: 'Mon compte', ic: '👤', m: '*' },
];

export default function Espace() {
  const router = useRouter();
  const [me, setMe] = useState(null);
  const [err, setErr] = useState(null);
  const [open, setOpen] = useState(false);
  const slug = router.query.slug || [];

  const loadMe = () => api('auth/me').then(setMe).catch((e) => (e.message.includes('Non connecté') ? router.replace('/connexion') : setErr(e.message)));
  useEffect(() => { loadMe(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  useEffect(() => { setOpen(false); }, [router.asPath]);

  if (!me) return <div className="content"><Loading error={err} /></div>;
  const role = me.user.role;
  const allowed = (m) => m === '*' || can(role, m);
  async function logout() {
    await api('auth/logout').catch(() => {});
    router.replace('/connexion');
  }
  if (me.user.doit_changer) return <ChangerCode me={me} onDone={loadMe} onLogout={logout} />;

  const page = slug[0] || (role === 'entrepreneur' ? 'mon' : 'tableau');
  const items = NAV.filter((n, i) => {
    if (!n.sep) return allowed(n.m);
    const next = NAV.slice(i + 1);
    const end = next.findIndex((x) => x.sep);
    return (end < 0 ? next : next.slice(0, end)).some((x) => x.m !== '*' && allowed(x.m));
  });
  const cur = NAV.find((n) => n.k === page);
  const ok = cur && allowed(cur.m);
  const ctx = { me, role, canWrite: (m) => can(role, m, 'w'), can: (m) => can(role, m, 'r'), reloadMe: loadMe };

  let screen = <div className="empty">Page introuvable ou accès refusé pour votre rôle.</div>;
  if (ok) {
    if (page === 'tableau') screen = <Tableau ctx={ctx} />;
    if (page === 'mon') screen = <MonEntreprise ctx={ctx} />;
    if (page === 'reseau') screen = <Reseau ctx={ctx} />;
    if (page === 'demandes') screen = <Demandes ctx={ctx} />;
    if (page === 'beneficiaires') screen = slug[1] ? <BeneficiaireFiche ctx={ctx} id={slug[1]} /> : <Beneficiaires ctx={ctx} />;
    if (page === 'formations') screen = <Formations ctx={ctx} id={slug[1]} />;
    if (page === 'ressources') screen = <Ressources ctx={ctx} />;
    if (page === 'comptes') screen = <Comptes ctx={ctx} />;
    if (page === 'parametres') screen = <Parametres ctx={ctx} />;
    if (page === 'compte') screen = <MonCompte ctx={ctx} />;
    if (page === 'taches') screen = <Taches ctx={ctx} />;
    if (page === 'finances') screen = <Finances ctx={ctx} />;
    if (page === 'partenaires') screen = <Partenaires ctx={ctx} id={slug[1]} />;
    if (page === 'projets') screen = <Projets ctx={ctx} id={slug[1]} />;
    if (page === 'documents') screen = <Documents ctx={ctx} />;
  }
  const bottom = items.filter((n) => n.short).slice(0, 5);

  return (
    <div className="shell">
      <Head><title>{(cur?.l || 'Espace') + ' · Suquali Africa'}</title></Head>
      <aside className={'side' + (open ? ' open' : '')}>
        <div className="side-head">
          <Link href="/" className="side-logo" title="Voir le site"><img src="/img/logo.webp" alt="Suquali Africa" /></Link>
          <div className="side-sub">Espace de gestion</div>
        </div>
        <nav className="nav">
          {items.map((n, i) => (n.sep ? <div key={'s' + i} className="nav-sep">{n.sep}</div> : (
            <Link key={n.k} href={'/espace/' + n.k} className={page === n.k ? 'on' : ''}><span className="ic">{n.ic}</span>{n.l}</Link>
          )))}
        </nav>
        <div className="side-foot">
          <div className="who">{me.user.name}</div>
          <div className="role">{role === 'entrepreneur' ? me.user.nom_entreprise : ROLES[role]?.label}</div>
          <button onClick={logout}>Se déconnecter</button>
        </div>
      </aside>
      <div className="main">
        <div className="topbar">
          <button onClick={() => setOpen(true)} aria-label="Menu">☰</button>
          <div className="topbar-mark"><img src="/img/embleme.webp" alt="" /></div>
          <div className="t">{cur?.l || 'Suquali Africa'}</div>
        </div>
        <div className="content">{screen}</div>
        <nav className="bottom-nav">
          {bottom.map((n) => <Link key={n.k} href={'/espace/' + n.k} className={page === n.k ? 'on' : ''}><span className="ic">{n.ic}</span>{n.short}</Link>)}
        </nav>
      </div>
    </div>
  );
}
