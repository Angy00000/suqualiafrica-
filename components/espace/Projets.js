import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { api, money, date, label } from '../../lib/client';
import { useData, Loading, PageHead, Badge, run, EmptyArt } from '../ui';
import { ProjetForm, TON_PROJET } from './Partenaires';
import { ListeDocuments } from './Documents';
import { TacheForm, LigneTache } from './Taches';

const pct = (a, b) => (b > 0 ? Math.min(100, Math.round((a / b) * 100)) : 0);

function Fiche({ ctx, id }) {
  const router = useRouter();
  const { data: p, error, reload } = useData(() => api('projets/' + id), [id]);
  const [edit, setEdit] = useState(false);
  const [tache, setTache] = useState(false);
  if (!p) return <Loading error={error} />;
  const w = ctx.canWrite('partenaires');
  return (
    <>
      <Link href="/espace/projets" className="small">← Projets</Link>
      <PageHead title={p.titre} sub={[p.partenaire, p.date_debut && `${date(p.date_debut)}${p.date_fin ? ' → ' + date(p.date_fin) : ''}`, p.responsable && 'Responsable : ' + p.responsable].filter(Boolean).join(' · ')}>
        <span style={{ alignSelf: 'center' }}><Badge tone={TON_PROJET[p.statut]}>{label('statut_projet', p.statut)}</Badge></span>
        {w && <button className="btn" onClick={() => setEdit(true)}>Modifier</button>}
        {['admin', 'direction'].includes(ctx.role) && <button className="btn danger" onClick={() => confirm('Supprimer ce projet ?') && run(() => api('projets/' + p.id, { method: 'DELETE' }), 'Supprimé').then(() => router.push('/espace/projets'))}>Supprimer</button>}
      </PageHead>
      {p.recu !== null && (
        <div className="stats">
          <div className="stat"><div className="stat-label">Budget</div><div className="stat-value">{money(p.budget)}</div></div>
          <div className="stat"><div className="stat-label">Reçu</div><div className="stat-value">{money(p.recu)}</div><div className="stat-sub">{pct(p.recu, p.budget)} % du budget</div></div>
          <div className="stat"><div className="stat-label">Dépensé</div><div className="stat-value">{money(p.depense)}</div><div className="stat-sub">{pct(p.depense, p.budget)} % du budget</div></div>
          <div className="stat"><div className="stat-label">Disponible</div><div className="stat-value">{money(p.recu - p.depense)}</div></div>
        </div>
      )}
      <div className="two">
        <div className="grid">
          <div className="card">
            <div className="card-head"><h3>Tâches</h3>{ctx.canWrite('taches') && <button className="btn small" onClick={() => setTache(true)}>+ Tâche</button>}</div>
            {p.taches.length === 0 ? <div className="empty">Aucune tâche liée.</div> : <div style={{ padding: '0 12px 12px' }}>{p.taches.map((t) => <LigneTache key={t.id} t={t} ctx={ctx} onChange={reload} />)}</div>}
          </div>
          {p.operations && (
            <div className="card">
              <div className="card-head"><h3>Opérations financières</h3><Link href={'/espace/finances?projet=' + p.id} className="small">Finances →</Link></div>
              {p.operations.length === 0 ? <div className="empty">Aucune opération rattachée à ce projet.</div> : (
                <div className="table-wrap"><table className="t"><tbody>
                  {p.operations.map((o) => <tr key={o.id} className={o.annule ? 'cancel' : ''}><td className="small">{date(o.date_op)}</td><td>{o.libelle}</td><td className="num strong" style={{ color: o.sens === 'entree' ? 'var(--green)' : 'var(--red)' }}>{o.sens === 'entree' ? '+' : '−'} {money(o.montant)}</td></tr>)}
                </tbody></table></div>
              )}
            </div>
          )}
        </div>
        <div className="grid">
          {p.description && <div className="card card-pad"><h3>Description</h3><div className="small" style={{ whiteSpace: 'pre-wrap' }}>{p.description}</div></div>}
          <ListeDocuments ctx={ctx} docs={p.documents} projet_id={p.id} onChange={reload} />
        </div>
      </div>
      {edit && <ProjetForm initial={p} onClose={() => setEdit(false)} onSaved={() => { setEdit(false); reload(); }} />}
      {tache && <TacheForm initial={{ projet_id: String(p.id) }} onClose={() => setTache(false)} onSaved={() => { setTache(false); reload(); }} />}
    </>
  );
}

export default function Projets({ ctx, id }) {
  const router = useRouter();
  const { data, error } = useData(() => api('projets'));
  const [nouveau, setNouveau] = useState(false);
  if (id) return <Fiche ctx={ctx} id={id} />;
  return (
    <>
      <PageHead title="Projets" sub="Les projets à faire financer et ceux en cours">
        {ctx.canWrite('partenaires') && <button className="btn primary" onClick={() => setNouveau(true)}>+ Projet</button>}
      </PageHead>
      {!data ? <Loading error={error} /> : data.length === 0 ? <div className="card"><EmptyArt>Aucun projet pour le moment.</EmptyArt></div> : (
        <div className="grid">
          {data.map((p) => (
            <div key={p.id} className="card card-pad" style={{ cursor: 'pointer' }} onClick={() => router.push('/espace/projets/' + p.id)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                <div><b style={{ fontSize: 16 }}>{p.titre}</b><div className="small muted">{[p.partenaire, p.responsable, p.date_fin && 'fin ' + date(p.date_fin)].filter(Boolean).join(' · ')}</div></div>
                <div className="actions"><Badge tone={TON_PROJET[p.statut]}>{label('statut_projet', p.statut)}</Badge>{p.taches_ouvertes > 0 && <Badge tone="blue">{p.taches_ouvertes} tâche(s)</Badge>}</div>
              </div>
              {p.recu !== null && Number(p.budget) > 0 && (
                <div style={{ marginTop: 10 }}>
                  <div className="bar-track"><div className="bar-fill" style={{ width: pct(p.depense, p.budget) + '%' }} /></div>
                  <div className="small muted" style={{ marginTop: 4 }}>Budget {money(p.budget)} · reçu {money(p.recu)} · dépensé {money(p.depense)}</div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      {nouveau && <ProjetForm onClose={() => setNouveau(false)} onSaved={(p) => router.push('/espace/projets/' + p.id)} />}
    </>
  );
}
