import { useState } from 'react';
import { api } from '../../lib/client';
import { Field, PageHead, run, toast } from '../ui';

export function ChangerCode({ me, onDone, onLogout }) {
  const [f, setF] = useState({ current: '', next: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  async function save(e) {
    e.preventDefault();
    if (f.next !== f.confirm) return toast('Les deux mots de passe ne sont pas identiques', 'error');
    setBusy(true);
    try { await run(() => api('auth/password', { method: 'POST', body: { current: f.current, next: f.next } }), 'Mot de passe enregistré. Bienvenue !'); onDone(); } catch { setBusy(false); }
  }
  return (
    <div className="auth" style={{ gridTemplateColumns: '1fr' }}>
      <div className="auth-form">
        <form className="auth-box" onSubmit={save}>
          <img src="/img/logo.webp" alt="Suquali Africa" style={{ width: 170, display: 'block', margin: '0 auto 18px' }} />
          <h2>Bienvenue {me.user.name.split(' ')[0]} !</h2>
          <div className="sub">Choisissez votre mot de passe personnel. Vous l'utiliserez à chaque connexion.</div>
          <Field label="Code provisoire reçu"><input inputMode="numeric" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} required autoComplete="current-password" /></Field>
          <Field label="Nouveau mot de passe (8 caractères minimum)"><input type="password" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} required minLength={8} autoComplete="new-password" /></Field>
          <Field label="Retapez le mot de passe"><input type="password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} required minLength={8} autoComplete="new-password" /></Field>
          <button className="btn primary" disabled={busy}>Enregistrer et entrer</button>
          <button type="button" className="btn" style={{ marginTop: 8 }} onClick={onLogout}>Se déconnecter</button>
        </form>
      </div>
    </div>
  );
}

export function MonCompte({ ctx }) {
  const [f, setF] = useState({ current: '', next: '', confirm: '' });
  async function save() {
    if (f.next !== f.confirm) return toast('Les deux mots de passe ne sont pas identiques', 'error');
    await run(() => api('auth/password', { method: 'POST', body: { current: f.current, next: f.next } }), 'Mot de passe changé');
    setF({ current: '', next: '', confirm: '' });
  }
  return (
    <>
      <PageHead title="Mon compte" sub={ctx.me.user.name + (ctx.me.user.nom_entreprise ? ' · ' + ctx.me.user.nom_entreprise : '')} />
      <div className="card card-pad" style={{ maxWidth: 480 }}>
        <h3>Changer mon mot de passe</h3>
        <Field label="Mot de passe actuel"><input type="password" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} /></Field>
        <div style={{ height: 10 }} />
        <Field label="Nouveau mot de passe"><input type="password" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} /></Field>
        <div style={{ height: 10 }} />
        <Field label="Retapez le nouveau mot de passe"><input type="password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} /></Field>
        <button className="btn primary" style={{ marginTop: 14 }} disabled={!f.current || f.next.length < 8} onClick={() => save().catch(() => {})}>Enregistrer</button>
        <p className="small muted">Identifiant de connexion : <b className="mono">{ctx.me.user.login}</b></p>
      </div>
    </>
  );
}
