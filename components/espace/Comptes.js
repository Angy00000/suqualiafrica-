import { useState } from 'react';
import { api, datetime, waLink } from '../../lib/client';
import { ROLES } from '../../lib/perms';
import { useData, Loading, PageHead, Badge, Modal, Field, Select, run } from '../ui';

const EQUIPE = ['admin', 'direction', 'tresorier', 'conseiller', 'consultation'];

export default function Comptes({ ctx }) {
  const { data, error, reload } = useData(() => api('users'));
  const [nouveau, setNouveau] = useState(null);
  const [code, setCode] = useState(null);
  const [vue, setVue] = useState('equipe');
  if (!data) return <Loading error={error} />;
  const liste = data.filter((u) => (vue === 'equipe' ? u.role !== 'entrepreneur' : u.role === 'entrepreneur'));
  const roles = EQUIPE.filter((r) => r !== 'admin' || ctx.role === 'admin').map((r) => [r, ROLES[r].label]);

  async function creer() {
    const r = await run(() => api('users', { method: 'POST', body: nouveau }), 'Compte créé');
    setCode({ ...r, phone: nouveau.phone, name: nouveau.name }); setNouveau(null); reload();
  }
  async function reset(u) {
    if (!confirm(`Donner un nouveau code provisoire à ${u.name} ?`)) return;
    const r = await run(() => api('users/' + u.id, { method: 'PUT', body: { reset: true } }));
    setCode({ ...r, phone: u.phone, name: u.name });
  }
  const maj = (u, body) => run(() => api('users/' + u.id, { method: 'PUT', body }), 'Compte modifié').then(reload);

  return (
    <>
      <PageHead title="Comptes" sub="Qui peut se connecter à l'espace">
        {vue === 'equipe' && <button className="btn primary" onClick={() => setNouveau({ name: '', login: '', phone: '', role: 'conseiller' })}>+ Membre de l'équipe</button>}
      </PageHead>
      <div className="tabs">
        <a href="#" className={vue === 'equipe' ? 'on' : ''} onClick={(e) => { e.preventDefault(); setVue('equipe'); }}>Équipe</a>
        <a href="#" className={vue === 'entrepreneurs' ? 'on' : ''} onClick={(e) => { e.preventDefault(); setVue('entrepreneurs'); }}>Entrepreneurs</a>
      </div>
      {vue === 'entrepreneurs' && <p className="small muted">Les accès des entrepreneurs se créent depuis leur fiche bénéficiaire.</p>}
      <div className="card"><div className="table-wrap"><table className="t">
        <thead><tr><th>Nom</th><th>Identifiant</th><th>Rôle</th><th className="hide-mobile">Dernière connexion</th><th /></tr></thead>
        <tbody>
          {liste.map((u) => (
            <tr key={u.id} style={{ opacity: u.active ? 1 : 0.5 }}>
              <td><b>{u.name}</b>{u.nom_entreprise && <div className="small muted">{u.nom_entreprise}</div>}</td>
              <td className="mono">{u.login}</td>
              <td>
                {u.role === 'entrepreneur' || u.id === ctx.me.user.id ? <Badge tone="gray">{ROLES[u.role]?.label}</Badge> : (
                  <Select value={u.role} onChange={(r) => maj(u, { role: r })} options={u.role === 'admin' && ctx.role !== 'admin' ? [['admin', ROLES.admin.label]] : roles} />
                )}
              </td>
              <td className="hide-mobile small">{u.doit_changer ? <Badge tone="amber">Code provisoire</Badge> : u.last_login ? datetime(u.last_login) : '—'}</td>
              <td>
                {u.id !== ctx.me.user.id && u.role !== 'entrepreneur' && (
                  <div className="actions">
                    <button className="btn small" onClick={() => reset(u)}>Nouveau code</button>
                    <button className="btn small" onClick={() => maj(u, { active: !u.active })}>{u.active ? 'Désactiver' : 'Réactiver'}</button>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table></div></div>
      {nouveau && (
        <Modal title="Nouveau membre de l'équipe" onClose={() => setNouveau(null)}
          footer={<><button className="btn" onClick={() => setNouveau(null)}>Annuler</button><button className="btn primary" onClick={creer}>Créer</button></>}>
          <div className="form-grid">
            <Field label="Nom complet" full><input value={nouveau.name} onChange={(e) => setNouveau({ ...nouveau, name: e.target.value })} /></Field>
            <Field label="Identifiant" hint="Ex. : fatou.diop"><input autoCapitalize="none" value={nouveau.login} onChange={(e) => setNouveau({ ...nouveau, login: e.target.value.toLowerCase() })} /></Field>
            <Field label="Téléphone"><input value={nouveau.phone} onChange={(e) => setNouveau({ ...nouveau, phone: e.target.value })} /></Field>
            <Field label="Rôle" full hint={ROLES[nouveau.role]?.desc}><Select value={nouveau.role} onChange={(r) => setNouveau({ ...nouveau, role: r })} options={roles} /></Field>
          </div>
        </Modal>
      )}
      {code && (
        <Modal title="Code provisoire" onClose={() => setCode(null)}
          footer={<><button className="btn" onClick={() => setCode(null)}>Fermer</button>{code.phone && <a className="btn primary" target="_blank" rel="noreferrer" href={waLink(code.phone, `Bonjour ${code.name.split(' ')[0]}, voici ton accès à l'espace Suquali Africa.\n${window.location.origin}/connexion\nIdentifiant : ${code.login}\nCode provisoire : ${code.code}`)}>💬 Envoyer sur WhatsApp</a>}</>}>
          <p>Identifiant : <b className="mono">{code.login}</b></p>
          <p>Code provisoire : <b className="mono" style={{ fontSize: 22 }}>{code.code}</b></p>
          <p className="small muted">Ce code ne s'affichera plus. La personne choisira son mot de passe à la première connexion.</p>
        </Modal>
      )}
    </>
  );
}
