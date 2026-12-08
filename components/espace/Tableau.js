import Link from 'next/link';
import { api, int, money, date, label } from '../../lib/client';
import { useData, Loading, PageHead, Stat, Badge, EmptyArt } from '../ui';

const pct = (a, b) => (b ? `${Math.round((a / b) * 100)} %` : '—');

function Barres({ lignes, couleur }) {
  const max = Math.max(1, ...lignes.map((l) => l.n));
  return (
    <div className="bars">
      {lignes.map((l) => (
        <div className="bar-row" key={l.k}>
          <span>{l.l}</span>
          <div className="bar-track"><div className="bar-fill" style={{ width: `${(l.n / max) * 100}%`, background: couleur }} /></div>
          <span className="small strong" style={{ textAlign: 'right' }}>{l.n}</span>
        </div>
      ))}
    </div>
  );
}

export default function Tableau({ ctx }) {
  const { data: d, error } = useData(() => api('tableau'));
  if (!d) return <Loading error={error} />;
  const t = d.total;
  const etapes = Object.keys({ diagnostic: 1, structuration: 1, renforcement: 1, outils: 1, croissance: 1, autonome: 1 })
    .map((k) => ({ k, l: label('etape', k), n: d.parEtape.find((x) => x.etape === k)?.n || 0 }));
  return (
    <>
      <PageHead title={`Bonjour ${ctx.me.user.name.split(' ')[0]}`} sub="Où en sont les entreprises accompagnées par Suquali Africa">
        {ctx.canWrite('beneficiaires') && <Link href="/espace/beneficiaires?nouveau=1" className="btn primary">+ Nouveau bénéficiaire</Link>}
      </PageHead>

      {(d.demandes.nouvelles > 0 || d.messages.non_lus > 0 || d.aValider > 0) && (
        <div className="notice" style={{ marginBottom: 16, display: 'flex', gap: 14, flexWrap: 'wrap' }}>
          {d.demandes.nouvelles > 0 && <Link href="/espace/demandes">📥 <b>{d.demandes.nouvelles}</b> nouvelle(s) demande(s) d'accompagnement</Link>}
          {d.messages.non_lus > 0 && <Link href="/espace/demandes?vue=messages">✉️ <b>{d.messages.non_lus}</b> message(s) non lu(s)</Link>}
          {d.aValider > 0 && <Link href="/espace/reseau?filtre=a_valider">💬 <b>{d.aValider}</b> publication(s) à valider</Link>}
        </div>
      )}

      <div className="stats">
        <Stat label="Entreprises accompagnées" value={int(t.accompagnes)} sub={`${pct(t.femmes, t.accompagnes)} de femmes · ${pct(t.jeunes, t.accompagnes)} de jeunes`} />
        <Stat label="Entreprises formalisées" value={int(t.formalises)} sub={pct(t.formalises, t.accompagnes) + ' des accompagnées'} />
        <Stat label="Emplois soutenus" value={int(t.emplois)} sub={`${int(t.emplois_crees)} créés depuis l'entrée`} />
        <Stat label="Financements obtenus" value={int(t.finances)} sub={money(t.montant_finance)} />
      </div>

      {(d.finances || d.mesTaches.length > 0 || d.enRetard > 0) && (
        <div className="two" style={{ marginBottom: 16 }}>
          <div className="card">
            <div className="card-head"><h3>Mes tâches</h3><Link href="/espace/taches" className="small">Toutes les tâches{d.enRetard ? ` · ⚠️ ${d.enRetard} en retard` : ''}</Link></div>
            {d.mesTaches.length === 0 ? <div className="empty">Aucune tâche en cours pour vous.</div> : (
              <div className="table-wrap"><table className="t"><tbody>
                {d.mesTaches.map((x) => <tr key={x.id}><td>{x.titre}</td><td className="small">{x.echeance ? <span style={{ color: x.echeance < new Date().toISOString().slice(0, 10) ? 'var(--red)' : 'inherit' }}>{date(x.echeance)}</span> : '—'}</td></tr>)}
              </tbody></table></div>
            )}
          </div>
          {d.finances && (
            <div className="card card-pad">
              <h3>Finances</h3>
              <div className="stat-value" style={{ color: d.finances.solde < 0 ? 'var(--red)' : 'var(--green)' }}>{money(d.finances.solde)}</div>
              <div className="small muted">Solde disponible</div>
              <p className="small">Ce mois-ci : <b style={{ color: 'var(--green)' }}>+ {money(d.finances.entrees_mois)}</b> · <b style={{ color: 'var(--red)' }}>− {money(d.finances.sorties_mois)}</b></p>
              <Link href="/espace/finances" className="small">Voir les finances →</Link>
            </div>
          )}
        </div>
      )}

      <div className="two">
        <div className="grid">
          <div className="card card-pad">
            <h3>Parcours des bénéficiaires</h3>
            <Barres lignes={etapes} />
          </div>
          <div className="card">
            <div className="card-head"><h3>À relancer (pas de suivi depuis 30 jours)</h3></div>
            {d.sansSuivi.length === 0 ? <EmptyArt>Tout le monde a été suivi ce mois-ci.</EmptyArt> : (
              <div className="table-wrap"><table className="t"><tbody>
                {d.sansSuivi.map((b) => (
                  <tr key={b.id}>
                    <td><Link href={'/espace/beneficiaires/' + b.id} className="strong" style={{ color: 'inherit', textDecoration: 'none' }}>{b.nom_entreprise}</Link><div className="small muted">{b.porteur}</div></td>
                    <td><Badge tone="gray">{label('etape', b.etape)}</Badge></td>
                    <td className="small muted">{b.dernier ? 'Dernier : ' + date(b.dernier) : 'Jamais suivi'}</td>
                  </tr>
                ))}
              </tbody></table></div>
            )}
          </div>
          {d.prochaines.length > 0 && (
            <div className="card">
              <div className="card-head"><h3>Prochaines actions prévues</h3></div>
              <div className="table-wrap"><table className="t"><tbody>
                {d.prochaines.map((p) => (
                  <tr key={p.beneficiaire_id}>
                    <td><Link href={'/espace/beneficiaires/' + p.beneficiaire_id} className="strong" style={{ color: 'inherit', textDecoration: 'none' }}>{p.nom_entreprise}</Link></td>
                    <td>{p.prochaine_action}</td>
                  </tr>
                ))}
              </tbody></table></div>
            </div>
          )}
        </div>
        <div className="grid">
          <div className="card">
            <div className="card-head"><h3>Prochaines formations</h3><Link href="/espace/formations" className="small">Tout voir</Link></div>
            {d.formations.length === 0 ? <div className="empty">Aucune formation programmée.</div> : (
              <div className="table-wrap"><table className="t"><tbody>
                {d.formations.map((f) => (
                  <tr key={f.id}>
                    <td><Link href={'/espace/formations/' + f.id} className="strong" style={{ color: 'inherit', textDecoration: 'none' }}>{f.titre}</Link><div className="small muted">{date(f.date_debut)}{f.lieu ? ' · ' + f.lieu : ''}</div></td>
                    <td className="num">{f.inscrits}{f.places ? ' / ' + f.places : ''} inscrits</td>
                  </tr>
                ))}
              </tbody></table></div>
            )}
            <div className="small muted" style={{ padding: '0 16px 14px' }}>{int(d.formes)} participation(s) à une formation enregistrée(s) au total.</div>
          </div>
          <div className="card card-pad">
            <h3>Par secteur</h3>
            {d.parSecteur.length === 0 ? <div className="muted small">Aucun bénéficiaire.</div> : <Barres couleur="var(--accent)" lignes={d.parSecteur.map((s) => ({ k: s.secteur, l: label('secteur', s.secteur), n: s.n }))} />}
          </div>
          <div className="card card-pad">
            <h3>Par région</h3>
            {d.parRegion.length === 0 ? <div className="muted small">Aucun bénéficiaire.</div> : <Barres couleur="var(--brand-2)" lignes={d.parRegion.map((s) => ({ k: s.region, l: s.region === 'inconnue' ? 'Non renseignée' : label('region', s.region), n: s.n }))} />}
          </div>
          <div className="card card-pad small muted">🌐 {int(t.vitrines)} entreprise(s) visible(s) dans l'annuaire du site. <a href="/entreprises" target="_blank" rel="noreferrer">Voir le site</a></div>
        </div>
      </div>
    </>
  );
}
