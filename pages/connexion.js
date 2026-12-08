import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import Head from 'next/head';
import { api } from '../lib/client';

// Connexion à l'espace de gestion (équipe et entrepreneurs accompagnés)
export default function Connexion() {
  const router = useRouter();
  const [status, setStatus] = useState(null);
  const [f, setF] = useState({ login: '', password: '', name: '', phone: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  useEffect(() => {
    api('auth/me').then(() => router.replace('/espace')).catch(() => {
      api('auth/status').then(setStatus).catch((e) => setErr(e.message));
    });
  }, [router]);

  async function submit(e) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      await api(status?.needsSetup ? 'auth/setup' : 'auth/login', { method: 'POST', body: f });
      router.replace('/espace');
    } catch (e2) {
      setErr(e2.message);
      setBusy(false);
    }
  }

  const setup = status?.needsSetup;
  return (
    <div className="auth">
      <Head><title>Mon espace · Suquali Africa</title></Head>
      <div className="auth-art">
        <Link href="/" className="auth-logo"><img src="/img/logo.webp" alt="Suquali Africa" /></Link>
        <div>
          <div className="auth-tag">Espace Suquali Africa</div>
          <h1>Ensemble, faisons grandir chaque initiative.</h1>
          <p className="hide-small">Le suivi des entreprises accompagnées, le réseau des entrepreneurs, les formations et les ressources, au même endroit.</p>
        </div>
        <Link href="/" className="brand-sub hide-small" style={{ color: '#b9d8c4' }}>← Retour au site</Link>
      </div>
      <div className="auth-form">
        <form className="auth-box" onSubmit={submit}>
          <img src="/img/embleme.webp" alt="" className="auth-mobile-logo" />
          {!status && !err ? <div className="muted">Chargement…</div> : (
            <>
              <h2>{setup ? 'Installation' : 'Connexion'}</h2>
              <div className="sub">{setup ? 'Créez le premier compte administrateur.' : 'Entrez votre identifiant ou votre numéro de téléphone, et votre mot de passe.'}</div>
              {setup && (
                <>
                  <label className="field"><span className="field-label">Votre nom complet</span><input value={f.name} onChange={set('name')} required /></label>
                  <label className="field"><span className="field-label">Téléphone</span><input value={f.phone} onChange={set('phone')} inputMode="tel" /></label>
                </>
              )}
              <label className="field"><span className="field-label">{setup ? 'Identifiant' : 'Identifiant ou numéro de téléphone'}</span><input value={f.login} onChange={set('login')} autoCapitalize="none" autoComplete="username" required /></label>
              <label className="field"><span className="field-label">Mot de passe</span><input type="password" value={f.password} onChange={set('password')} autoComplete={setup ? 'new-password' : 'current-password'} required /></label>
              {err && <div className="err">{err}</div>}
              <button className="btn primary" disabled={busy}>{busy ? 'Patientez…' : setup ? 'Créer le compte et commencer' : 'Se connecter'}</button>
              {!setup && <p className="small muted">Vous êtes accompagné par Suquali Africa ? Votre conseiller vous donne un code provisoire pour votre première connexion.</p>}
            </>
          )}
        </form>
      </div>
    </div>
  );
}
