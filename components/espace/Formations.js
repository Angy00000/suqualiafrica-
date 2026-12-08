import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { api, label, opts, date, today, waLink } from '../../lib/client';
import { useData, Loading, PageHead, Badge, EmptyArt, Modal, Field, Select, run } from '../ui';

function FormationForm({ initial, onClose, onSaved }) {
  const [f, setF] = useState({ titre: '', theme: 'gestion', date_debut: today(), heure: '', lieu: '', description: '', places: '', publique: true, statut: 'prevue', ...initial });
  const set = (k) => (v) => setF({ ...f, [k]: v });
  return (
    <Modal wide title={initial?.id ? 'Modifier la formation' : 'Nouvelle formation'} onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Annuler</button><button className="btn primary" onClick={() => run(() => api(initial?.id ? 'formations/' + initial.id : 'formations', { method: initial?.id ? 'PUT' : 'POST', body: f }), 'Formation enregistrée').then(onSaved)}>Enregistrer</button></>}>
      <div className="form-grid">
        <Field label="Titre *" full><input value={f.titre} onChange={(e) => set('titre')(e.target.value)} /></Field>
        <Field label="Thème"><Select value={f.theme} onChange={set('theme')} options={opts('theme')} /></Field>
        <Field label="Date *"><input type="date" value={f.date_debut} onChange={(e) => set('date_debut')(e.target.value)} /></Field>
        <Field label="Horaire"><input value={f.heure || ''} onChange={(e) => set('heure')(e.target.value)} placeholder="9 h – 13 h" /></Field>
        <Field label="Lieu"><input value={f.lieu || ''} onChange={(e) => set('lieu')(e.target.value)} /></Field>
        <Field label="Nombre de places"><input type="number" min="0" value={f.places || ''} onChange={(e) => set('places')(e.target.value)} placeholder="Sans limite" /></Field>
        <Field label="Statut"><Select value={f.statut} onChange={set('statut')} options={opts('statut_formation')} /></Field>
        <Field label="Inscriptions depuis le site" full><Select value={f.publique ? '1' : ''} onChange={(v) => set('publique')(v === '1')} options={[['1', 'Oui, affichée sur le site avec inscription en ligne'], ['', 'Non, formation interne']]} /></Field>
        <Field label="Description" full><textarea rows={4} value={f.description || ''} onChange={(e) => set('description')(e.target.value)} /></Field>
      </div>
    </Modal>
  );
}

function Fiche({ ctx, id }) {
  const router = useRouter();
  const { data: f, error, reload } = useData(() => api('formations/' + id), [id]);
  const [edit, setEdit] = useState(false);
  const [ajout, setAjout] = useState(false);
  const [n, setN] = useState({ nom: '', telephone: '', entreprise: '' });
  const { data: benefs } = useData(() => (ajout ? api('beneficiaires') : Promise.resolve([])), [ajout]);
  const [choix, setChoix] = useState('');
  if (!f) return <Loading error={error} />;
  const presence = (i, present) => run(() => api(`formations/${f.id}/inscriptions/${i.id}`, { method: 'PUT', body: { present } })).then(reload);
  async function ajouter() {
    await run(() => api(`formations/${f.id}/inscriptions`, { method: 'POST', body: choix ? { beneficiaire_id: choix } : n }), 'Participant ajouté');
    setN({ nom: '', telephone: '', entreprise: '' }); setChoix(''); setAjout(false); reload();
  }
  return (
    <>
      <Link href="/espace/formations" className="small">← Formations</Link>
      <PageHead title={f.titre} sub={`${label('theme', f.theme)} · ${date(f.date_debut)}${f.heure ? ' · ' + f.heure : ''}${f.lieu ? ' · ' + f.lieu : ''}`}>
        <button className="btn" onClick={() => setEdit(true)}>Modifier</button>
        <button className="btn danger" onClick={() => confirm('Supprimer cette formation et ses inscriptions ?') && run(() => api('formations/' + f.id, { method: 'DELETE' }), 'Supprimée').then(() => router.push('/espace/formations'))}>Supprimer</button>
      </PageHead>
      {f.description && <div className="card card-pad" style={{ marginBottom: 16, whiteSpace: 'pre-wrap' }}>{f.description}</div>}
      <div className="card">
        <div className="card-head"><h3>Participants ({f.inscriptions.length}{f.places ? ' / ' + f.places : ''})</h3><button className="btn small primary" onClick={() => setAjout(true)}>+ Ajouter</button></div>
        {f.inscriptions.length === 0 ? <div className="empty">Aucun inscrit pour le moment.</div> : (
          <div className="table-wrap"><table className="t">
            <thead><tr><th>Participant</th><th className="hide-mobile">Téléphone</th><th>Présence</th><th /></tr></thead>
            <tbody>
              {f.inscriptions.map((i) => (
                <tr key={i.id}>
                  <td><b>{i.nom}</b><div className="small muted">{i.fiche || i.entreprise || ''}{i.source === 'site' ? ' · inscrit sur le site' : ''}</div></td>
                  <td className="hide-mobile">{i.telephone ? <a target="_blank" rel="noreferrer" href={waLink(i.telephone, `Bonjour ${i.nom.split(' ')[0]}, rappel : formation « ${f.titre} » le ${date(f.date_debut)}${f.heure ? ' à ' + f.heure : ''}${f.lieu ? ', ' + f.lieu : ''}. Suquali Africa`)}>{i.telephone} 💬</a> : '—'}</td>
                  <td>
                    <div className="actions">
                      <button className={'btn small' + (i.present === true ? ' primary' : '')} onClick={() => presence(i, true)}>Présent</button>
                      <button className={'btn small' + (i.present === false ? ' danger' : '')} onClick={() => presence(i, false)}>Absent</button>
                    </div>
                  </td>
                  <td><button className="icon-btn" onClick={() => confirm('Retirer ce participant ?') && run(() => api(`formations/${f.id}/inscriptions/${i.id}`, { method: 'DELETE' })).then(reload)}>✕</button></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </div>
      {edit && <FormationForm initial={f} onClose={() => setEdit(false)} onSaved={() => { setEdit(false); reload(); }} />}
      {ajout && (
        <Modal title="Ajouter un participant" onClose={() => setAjout(false)}
          footer={<><button className="btn" onClick={() => setAjout(false)}>Annuler</button><button className="btn primary" disabled={!choix && !n.nom.trim()} onClick={ajouter}>Ajouter</button></>}>
          <Field label="Un bénéficiaire suivi"><Select value={choix} onChange={setChoix} empty="— Choisir —" options={(benefs || []).map((b) => [String(b.id), `${b.nom_entreprise} (${b.porteur})`])} /></Field>
          {!choix && (
            <>
              <p className="small muted">… ou une autre personne :</p>
              <div className="form-grid">
                <Field label="Nom"><input value={n.nom} onChange={(e) => setN({ ...n, nom: e.target.value })} /></Field>
                <Field label="Téléphone"><input value={n.telephone} onChange={(e) => setN({ ...n, telephone: e.target.value })} /></Field>
                <Field label="Entreprise" full><input value={n.entreprise} onChange={(e) => setN({ ...n, entreprise: e.target.value })} /></Field>
              </div>
            </>
          )}
        </Modal>
      )}
    </>
  );
}

export default function Formations({ ctx, id }) {
  const router = useRouter();
  const [nouveau, setNouveau] = useState(false);
  const { data, error, reload } = useData(() => api('formations'), []);
  const gere = ctx.canWrite('formations');
  if (id && gere) return <Fiche ctx={ctx} id={id} />;
  const auj = today();
  const inscrire = (f, oui) => run(() => api(`formations/${f.id}/moi`, { method: oui ? 'POST' : 'DELETE' }), oui ? 'Vous êtes inscrit' : 'Inscription annulée').then(reload);
  return (
    <>
      <PageHead title="Formations" sub={gere ? 'Programmez les formations, suivez les inscrits et les présences' : 'Les prochaines formations de Suquali Africa'}>
        {gere && <button className="btn primary" onClick={() => setNouveau(true)}>+ Nouvelle formation</button>}
      </PageHead>
      {!data ? <Loading error={error} /> : data.length === 0 ? <div className="card"><EmptyArt>Aucune formation programmée.</EmptyArt></div> : (
        <div className="grid">
          {data.map((f) => {
            const avenir = f.date_debut >= auj && f.statut === 'prevue';
            return (
              <div key={f.id} className="card card-pad" style={{ opacity: avenir ? 1 : 0.7, cursor: gere ? 'pointer' : 'default' }} onClick={() => gere && router.push('/espace/formations/' + f.id)}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                  <div>
                    <b style={{ fontSize: 16 }}>{f.titre}</b>
                    <div className="small muted">{label('theme', f.theme)} · {date(f.date_debut)}{f.heure ? ' · ' + f.heure : ''}{f.lieu ? ' · ' + f.lieu : ''}</div>
                  </div>
                  <div className="actions">
                    {f.statut !== 'prevue' && <Badge tone={f.statut === 'annulee' ? 'red' : 'gray'}>{label('statut_formation', f.statut)}</Badge>}
                    {gere && f.publique && avenir && <Badge tone="green">🌐 Inscriptions en ligne</Badge>}
                    {gere && <Badge tone="blue">{f.inscrits}{f.places ? '/' + f.places : ''} inscrits{f.presents ? ` · ${f.presents} présents` : ''}</Badge>}
                  </div>
                </div>
                {!gere && f.description && <p className="small" style={{ whiteSpace: 'pre-wrap' }}>{f.description}</p>}
                {!gere && ctx.me.user.beneficiaire_id && avenir && (
                  f.inscrit_moi
                    ? <div className="actions"><Badge tone="green">✓ Vous êtes inscrit</Badge><button className="btn small" onClick={() => inscrire(f, false)}>Annuler</button></div>
                    : <button className="btn small primary" disabled={f.places && f.inscrits >= f.places} onClick={() => inscrire(f, true)}>{f.places && f.inscrits >= f.places ? 'Complet' : "Je m'inscris"}</button>
                )}
              </div>
            );
          })}
        </div>
      )}
      {nouveau && <FormationForm onClose={() => setNouveau(false)} onSaved={(f) => router.push('/espace/formations/' + f.id)} />}
    </>
  );
}
