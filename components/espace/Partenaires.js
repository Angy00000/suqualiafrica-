import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { api, money, date, label, opts, today } from '../../lib/client';
import { useData, Loading, PageHead, Badge, Modal, Field, Select, run, EmptyArt } from '../ui';
import { ListeDocuments } from './Documents';

const TON_STATUT = { prospect: 'gray', en_discussion: 'amber', actif: 'green', ancien: 'gray' };
const TON_PROJET = { en_preparation: 'gray', soumis: 'amber', en_cours: 'blue', termine: 'green', refuse: 'red' };

export function PartenaireForm({ initial, onClose, onSaved }) {
  const [f, setF] = useState({ nom: '', type: 'bailleur', statut: 'prospect', contact_nom: '', contact_fonction: '', telephone: '', email: '', site: '', notes: '', ...initial });
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? e.target.value : e });
  return (
    <Modal wide title={initial?.id ? 'Modifier le partenaire' : 'Nouveau partenaire'} onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Annuler</button><button className="btn primary" onClick={() => run(() => api(initial?.id ? 'partenaires/' + initial.id : 'partenaires', { method: initial?.id ? 'PUT' : 'POST', body: f }), 'Partenaire enregistré').then(onSaved)}>Enregistrer</button></>}>
      <div className="form-grid">
        <Field label="Nom *" full><input value={f.nom} onChange={set('nom')} /></Field>
        <Field label="Type"><Select value={f.type} onChange={set('type')} options={opts('type_partenaire')} /></Field>
        <Field label="Où en est la relation ?"><Select value={f.statut} onChange={set('statut')} options={opts('statut_partenaire')} /></Field>
        <Field label="Personne de contact"><input value={f.contact_nom || ''} onChange={set('contact_nom')} /></Field>
        <Field label="Fonction"><input value={f.contact_fonction || ''} onChange={set('contact_fonction')} /></Field>
        <Field label="Téléphone"><input value={f.telephone || ''} onChange={set('telephone')} /></Field>
        <Field label="E-mail"><input value={f.email || ''} onChange={set('email')} /></Field>
        <Field label="Site internet" full><input value={f.site || ''} onChange={set('site')} placeholder="https://…" /></Field>
        <Field label="Notes (historique des échanges, conditions, prochaines étapes)" full><textarea rows={4} value={f.notes || ''} onChange={set('notes')} /></Field>
      </div>
    </Modal>
  );
}

export function ProjetForm({ initial, onClose, onSaved }) {
  const [f, setF] = useState({ titre: '', partenaire_id: '', statut: 'en_preparation', date_debut: today(), date_fin: '', budget: '', responsable_id: '', description: '', ...initial });
  const { data: partenaires } = useData(() => api('partenaires'));
  const { data: equipe } = useData(() => api('taches/equipe').catch(() => []));
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? e.target.value : e });
  return (
    <Modal wide title={initial?.id ? 'Modifier le projet' : 'Nouveau projet'} onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Annuler</button><button className="btn primary" onClick={() => run(() => api(initial?.id ? 'projets/' + initial.id : 'projets', { method: initial?.id ? 'PUT' : 'POST', body: f }), 'Projet enregistré').then(onSaved)}>Enregistrer</button></>}>
      <div className="form-grid">
        <Field label="Titre *" full><input value={f.titre} onChange={set('titre')} /></Field>
        <Field label="Partenaire / financeur"><Select value={f.partenaire_id || ''} onChange={set('partenaire_id')} empty="Aucun" options={(partenaires || []).map((p) => [String(p.id), p.nom])} /></Field>
        <Field label="Statut"><Select value={f.statut} onChange={set('statut')} options={opts('statut_projet')} /></Field>
        <Field label="Début"><input type="date" value={f.date_debut || ''} onChange={set('date_debut')} /></Field>
        <Field label="Fin"><input type="date" value={f.date_fin || ''} onChange={set('date_fin')} /></Field>
        <Field label="Budget (FCFA)"><input type="number" min="0" value={f.budget || ''} onChange={set('budget')} /></Field>
        <Field label="Responsable"><Select value={f.responsable_id || ''} onChange={set('responsable_id')} empty="—" options={(equipe || []).map((u) => [String(u.id), u.name])} /></Field>
        <Field label="Description, objectifs, bénéficiaires visés" full><textarea rows={5} value={f.description || ''} onChange={set('description')} /></Field>
      </div>
    </Modal>
  );
}

function FichePartenaire({ ctx, id }) {
  const router = useRouter();
  const { data: p, error, reload } = useData(() => api('partenaires/' + id), [id]);
  const [edit, setEdit] = useState(false);
  if (!p) return <Loading error={error} />;
  const w = ctx.canWrite('partenaires');
  return (
    <>
      <Link href="/espace/partenaires" className="small">← Partenaires</Link>
      <PageHead title={p.nom} sub={label('type_partenaire', p.type)}>
        {w && <button className="btn" onClick={() => setEdit(true)}>Modifier</button>}
        {['admin', 'direction'].includes(ctx.role) && <button className="btn danger" onClick={() => confirm(`Supprimer ${p.nom} ?`) && run(() => api('partenaires/' + p.id, { method: 'DELETE' }), 'Supprimé').then(() => router.push('/espace/partenaires'))}>Supprimer</button>}
      </PageHead>
      <div className="two">
        <div className="grid">
          <div className="card">
            <div className="card-head"><h3>Projets</h3></div>
            {p.projets.length === 0 ? <div className="empty">Aucun projet avec ce partenaire.</div> : (
              <div className="table-wrap"><table className="t"><tbody>
                {p.projets.map((x) => <tr key={x.id} className="click" onClick={() => router.push('/espace/projets/' + x.id)}><td><b>{x.titre}</b><div className="small muted">{date(x.date_debut)}{x.date_fin ? ' → ' + date(x.date_fin) : ''}</div></td><td><Badge tone={TON_PROJET[x.statut]}>{label('statut_projet', x.statut)}</Badge></td><td className="num">{money(x.budget)}</td></tr>)}
              </tbody></table></div>
            )}
          </div>
          {p.versements && (
            <div className="card">
              <div className="card-head"><h3>Fonds reçus</h3><b>{money(p.versements.reduce((s, v) => s + Number(v.montant), 0))}</b></div>
              {p.versements.length === 0 ? <div className="empty">Aucun versement enregistré.</div> : (
                <div className="table-wrap"><table className="t"><tbody>
                  {p.versements.map((v) => <tr key={v.id}><td className="small">{date(v.date_op)}<div className="mono muted">{v.numero}</div></td><td>{v.libelle}</td><td className="num strong">{money(v.montant)}</td></tr>)}
                </tbody></table></div>
              )}
            </div>
          )}
          <ListeDocuments ctx={ctx} docs={p.documents} partenaire_id={p.id} onChange={reload} />
        </div>
        <div className="card card-pad">
          <h3>Contact <Badge tone={TON_STATUT[p.statut]}>{label('statut_partenaire', p.statut)}</Badge></h3>
          <dl className="kv">
            <dt>Personne</dt><dd>{p.contact_nom || '—'}{p.contact_fonction ? ` (${p.contact_fonction})` : ''}</dd>
            <dt>Téléphone</dt><dd>{p.telephone ? <a href={'tel:' + p.telephone}>{p.telephone}</a> : '—'}</dd>
            <dt>E-mail</dt><dd>{p.email ? <a href={'mailto:' + p.email}>{p.email}</a> : '—'}</dd>
            <dt>Site</dt><dd>{p.site ? <a href={p.site} target="_blank" rel="noreferrer">{p.site}</a> : '—'}</dd>
          </dl>
          {p.notes && <><h4 style={{ marginBottom: 4 }}>Notes</h4><div className="small" style={{ whiteSpace: 'pre-wrap' }}>{p.notes}</div></>}
        </div>
      </div>
      {edit && <PartenaireForm initial={p} onClose={() => setEdit(false)} onSaved={() => { setEdit(false); reload(); }} />}
    </>
  );
}

export default function Partenaires({ ctx, id }) {
  const router = useRouter();
  const { data, error, reload } = useData(() => api('partenaires'));
  const [nouveau, setNouveau] = useState(false);
  if (id) return <FichePartenaire ctx={ctx} id={id} />;
  return (
    <>
      <PageHead title="Partenaires" sub="Institutions, bailleurs, ONG et entreprises avec qui nous travaillons">
        {ctx.canWrite('partenaires') && <button className="btn primary" onClick={() => setNouveau(true)}>+ Partenaire</button>}
      </PageHead>
      {!data ? <Loading error={error} /> : data.length === 0 ? <div className="card"><EmptyArt>Aucun partenaire enregistré. Commencez par ceux que vous voulez approcher.</EmptyArt></div> : (
        <div className="card"><div className="table-wrap"><table className="t">
          <thead><tr><th>Partenaire</th><th>Relation</th><th className="hide-mobile">Contact</th><th className="num">Projets</th>{data[0].recu !== null && <th className="num hide-mobile">Reçu</th>}</tr></thead>
          <tbody>
            {data.map((p) => (
              <tr key={p.id} className="click" onClick={() => router.push('/espace/partenaires/' + p.id)}>
                <td><b>{p.nom}</b><div className="small muted">{label('type_partenaire', p.type)}</div></td>
                <td><Badge tone={TON_STATUT[p.statut]}>{label('statut_partenaire', p.statut)}</Badge></td>
                <td className="hide-mobile small">{p.contact_nom || '—'}<div className="muted">{p.telephone || p.email || ''}</div></td>
                <td className="num">{p.nb_projets}</td>
                {p.recu !== null && <td className="num hide-mobile">{money(p.recu)}</td>}
              </tr>
            ))}
          </tbody>
        </table></div></div>
      )}
      {nouveau && <PartenaireForm onClose={() => setNouveau(false)} onSaved={(p) => router.push('/espace/partenaires/' + p.id)} />}
    </>
  );
}

export { TON_PROJET };
