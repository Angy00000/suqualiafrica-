import { useRouter } from 'next/router';
import { api, datetime, label, opts, waLink } from '../../lib/client';
import { useData, Loading, PageHead, Badge, EmptyArt, run, Select } from '../ui';
import { useState } from 'react';

const TON = { nouvelle: 'amber', contactee: 'blue', acceptee: 'green', refusee: 'gray' };

function Messages({ ctx }) {
  const { data, error, reload } = useData(() => api('messages'));
  if (!data) return <Loading error={error} />;
  if (data.length === 0) return <div className="card"><EmptyArt>Aucun message reçu depuis la page Contact.</EmptyArt></div>;
  return (
    <div className="grid">
      {data.map((m) => (
        <div key={m.id} className="card card-pad" style={{ opacity: m.lu ? 0.75 : 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
            <div><b>{m.nom}</b> · <span className="mono">{m.contact}</span>{m.sujet ? <> · <i>{m.sujet}</i></> : null}</div>
            <div className="small muted">{datetime(m.created_at)}</div>
          </div>
          <p style={{ whiteSpace: 'pre-wrap', marginBottom: 8 }}>{m.message}</p>
          {ctx.canWrite('messages') && (
            <button className="btn small" onClick={() => run(() => api('messages', { method: 'PUT', body: { id: m.id, lu: !m.lu } })).then(reload)}>{m.lu ? 'Marquer non lu' : '✓ Marquer comme lu'}</button>
          )}
        </div>
      ))}
    </div>
  );
}

export default function Demandes({ ctx }) {
  const router = useRouter();
  const vue = router.query.vue === 'messages' && ctx.can('messages') ? 'messages' : 'demandes';
  const [statut, setStatut] = useState('');
  const { data, error, reload } = useData(() => api('demandes', { params: { statut } }), [statut]);
  const aller = (v) => router.push({ pathname: router.pathname, query: { ...router.query, vue: v } }, undefined, { shallow: true });

  async function accepter(d) {
    const r = await run(() => api(`demandes/${d.id}/accepter`, { method: 'POST' }), 'Fiche bénéficiaire créée');
    router.push('/espace/beneficiaires/' + r.beneficiaire_id);
  }
  async function changer(d, s) {
    await run(() => api('demandes/' + d.id, { method: 'PUT', body: { statut: s } }));
    reload();
  }

  return (
    <>
      <PageHead title="Demandes et messages" sub="Ce qui arrive depuis le site internet" />
      <div className="tabs">
        <a href="#" className={vue === 'demandes' ? 'on' : ''} onClick={(e) => { e.preventDefault(); aller('demandes'); }}>Demandes d'accompagnement</a>
        {ctx.can('messages') && <a href="#" className={vue === 'messages' ? 'on' : ''} onClick={(e) => { e.preventDefault(); aller('messages'); }}>Messages de contact</a>}
      </div>
      {vue === 'messages' ? <Messages ctx={ctx} /> : (
        <>
          <div className="toolbar" style={{ marginBottom: 14 }}>
            <Select value={statut} onChange={setStatut} empty="Toutes les demandes" options={opts('statut_demande')} />
          </div>
          {!data ? <Loading error={error} /> : data.length === 0 ? <div className="card"><EmptyArt>Aucune demande pour le moment. Elles arrivent depuis la page « Se faire accompagner » du site.</EmptyArt></div> : (
            <div className="grid">
              {data.map((d) => (
                <div key={d.id} className="card card-pad">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                    <div>
                      <b style={{ fontSize: 16 }}>{d.nom}</b>{d.entreprise ? <> · {d.entreprise}</> : null}
                      <div className="small muted">
                        {[label('secteur', d.secteur), label('region', d.region), label('sexe', d.sexe), label('tranche_age', d.tranche_age)].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <Badge tone={TON[d.statut]}>{label('statut_demande', d.statut)}</Badge>
                      <div className="small muted" style={{ marginTop: 4 }}>{datetime(d.created_at)}</div>
                    </div>
                  </div>
                  {d.besoin && <p style={{ margin: '10px 0 4px' }}><b>Besoin :</b> {label('besoin', d.besoin)}</p>}
                  {d.message && <p style={{ whiteSpace: 'pre-wrap', margin: '6px 0' }}>{d.message}</p>}
                  <div className="actions" style={{ marginTop: 10 }}>
                    <a className="btn small" href={'tel:' + d.telephone}>📞 {d.telephone}</a>
                    <a className="btn small" target="_blank" rel="noreferrer" href={waLink(d.telephone, `Bonjour ${d.nom.split(' ')[0]}, ici Suquali Africa. Nous avons bien reçu votre demande d'accompagnement. Quand pouvons-nous vous appeler ?`)}>💬 WhatsApp</a>
                    {d.email && <a className="btn small" href={'mailto:' + d.email}>✉️ E-mail</a>}
                    {ctx.canWrite('demandes') && d.statut !== 'acceptee' && (
                      <>
                        {d.statut === 'nouvelle' && <button className="btn small" onClick={() => changer(d, 'contactee')}>Marquer contactée</button>}
                        <button className="btn small primary" onClick={() => accepter(d)}>✓ Accepter et créer la fiche</button>
                        {d.statut !== 'refusee' && <button className="btn small" onClick={() => changer(d, 'refusee')}>Sans suite</button>}
                      </>
                    )}
                    {d.beneficiaire_id && <button className="btn small" onClick={() => router.push('/espace/beneficiaires/' + d.beneficiaire_id)}>Voir la fiche →</button>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
