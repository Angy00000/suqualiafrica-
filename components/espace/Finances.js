import { useState } from 'react';
import { useRouter } from 'next/router';
import { api, money, date, today, label, opts, exportCSV } from '../../lib/client';
import { lireFichierLocal } from '../../lib/photo';
import { useData, Loading, PageHead, Stat, Modal, Field, Select, run, toast, EmptyArt } from '../ui';

const debutMois = () => today().slice(0, 8) + '01';

function Operation({ sens, projets, partenaires, onClose, onSaved }) {
  const [f, setF] = useState({ sens, date_op: today(), montant: '', mode: 'especes', categorie: '', libelle: '', tiers: '', projet_id: '', partenaire_id: '', piece: null });
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  async function piece(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try { setF((x) => ({ ...x, piece: null })); set('piece')(await lireFichierLocal(file)); } catch (er) { toast(er.message, 'error'); }
  }
  async function save() {
    setBusy(true);
    try { await run(() => api('finances', { method: 'POST', body: f }), sens === 'entree' ? 'Recette enregistrée' : 'Dépense enregistrée'); onSaved(); } catch { setBusy(false); }
  }
  return (
    <Modal title={sens === 'entree' ? 'Nouvelle recette' : 'Nouvelle dépense'} onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Annuler</button><button className="btn primary" disabled={busy || !f.montant || !f.libelle.trim()} onClick={save}>{busy ? 'Envoi…' : 'Enregistrer'}</button></>}>
      <div className="form-grid">
        <Field label="Date"><input type="date" value={f.date_op} onChange={(e) => set('date_op')(e.target.value)} /></Field>
        <Field label="Montant (FCFA) *"><input type="number" min="0" inputMode="numeric" value={f.montant} onChange={(e) => set('montant')(e.target.value)} /></Field>
        <Field label="Objet *" full><input value={f.libelle} onChange={(e) => set('libelle')(e.target.value)} placeholder={sens === 'entree' ? 'Ex. : 1re tranche convention…' : 'Ex. : location de salle, formation du 15…'} /></Field>
        <Field label="Catégorie"><Select value={f.categorie} onChange={set('categorie')} empty="—" options={opts(sens === 'entree' ? 'cat_entree' : 'cat_sortie')} /></Field>
        <Field label="Mode"><Select value={f.mode} onChange={set('mode')} options={opts('mode')} /></Field>
        <Field label={sens === 'entree' ? 'Reçu de' : 'Payé à'}><input value={f.tiers} onChange={(e) => set('tiers')(e.target.value)} /></Field>
        <Field label="Projet"><Select value={f.projet_id} onChange={set('projet_id')} empty="Aucun" options={(projets || []).map((p) => [String(p.id), p.titre])} /></Field>
        {sens === 'entree' && <Field label="Partenaire" full><Select value={f.partenaire_id} onChange={set('partenaire_id')} empty="Aucun" options={(partenaires || []).map((p) => [String(p.id), p.nom])} /></Field>}
        <Field label="Pièce justificative (facture, reçu, photo)" full>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <label className="btn small">📎 {f.piece ? 'Changer' : 'Joindre'}<input type="file" accept=".pdf,image/*,.doc,.docx,.xls,.xlsx" onChange={piece} style={{ display: 'none' }} /></label>
            {f.piece && <span className="small">{f.piece.nom}</span>}
          </div>
        </Field>
      </div>
    </Modal>
  );
}

export default function Finances({ ctx }) {
  const router = useRouter();
  const [filtres, setFiltres] = useState({ debut: router.query.projet ? '' : debutMois(), fin: today(), sens: '', mode: '', projet_id: router.query.projet || '' });
  const { data, error, reload } = useData(() => api('finances', { params: filtres }), [JSON.stringify(filtres)]);
  const { data: projets } = useData(() => api('projets'));
  const { data: partenaires } = useData(() => api('partenaires'));
  const [modal, setModal] = useState(null);
  const w = ctx.canWrite('finances');
  const setF = (k) => (v) => setFiltres((f) => ({ ...f, [k]: v }));

  async function annuler(o) {
    const motif = prompt(`Annuler ${o.numero} (${money(o.montant)}) ? Indiquez le motif :`);
    if (!motif) return;
    await run(() => api(`finances/${o.id}/annuler`, { method: 'POST', body: { motif } }), 'Opération annulée');
    reload();
  }
  function exporter() {
    exportCSV(`finances-${filtres.debut}-${filtres.fin}`, [
      { l: 'Numéro', k: 'numero' }, { l: 'Date', k: 'date_op' }, { l: 'Sens', v: (o) => (o.sens === 'entree' ? 'Recette' : 'Dépense') },
      { l: 'Catégorie', v: (o) => label(o.sens === 'entree' ? 'cat_entree' : 'cat_sortie', o.categorie) }, { l: 'Objet', k: 'libelle' }, { l: 'Tiers', k: 'tiers' },
      { l: 'Projet', k: 'projet' }, { l: 'Mode', v: (o) => label('mode', o.mode) }, { l: 'Montant', v: (o) => (o.sens === 'entree' ? o.montant : -o.montant) },
      { l: 'Annulée', v: (o) => (o.annule ? 'Oui : ' + o.motif_annulation : '') }, { l: 'Saisi par', k: 'user_name' },
    ], data?.operations || []);
  }

  return (
    <>
      <PageHead title="Finances" sub="Recettes, dépenses et pièces justificatives de Suquali Africa">
        <button className="btn" onClick={exporter} disabled={!data?.operations?.length}>⬇ Exporter</button>
        {w && <button className="btn" onClick={() => setModal('sortie')}>− Dépense</button>}
        {w && <button className="btn primary" onClick={() => setModal('entree')}>+ Recette</button>}
      </PageHead>
      {!data ? <Loading error={error} /> : (
        <>
          <div className="stats">
            <Stat tone={data.solde < 0 ? 'red' : 'green'} label="Solde total" value={money(data.solde)} sub={data.soldes.filter((s) => s.solde).map((s) => `${label('mode', s.mode)} ${money(s.solde)}`).join(' · ') || 'Aucune opération'} />
            <Stat label="Recettes de la période" value={money(data.periode.entrees)} />
            <Stat label="Dépenses de la période" value={money(data.periode.sorties)} />
            <Stat label="Résultat de la période" value={money(data.periode.entrees - data.periode.sorties)} />
          </div>
          <div className="toolbar" style={{ marginBottom: 14, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="small muted">Du</span><input type="date" value={filtres.debut} onChange={(e) => setF('debut')(e.target.value)} />
            <span className="small muted">au</span><input type="date" value={filtres.fin} onChange={(e) => setF('fin')(e.target.value)} />
            <Select value={filtres.sens} onChange={setF('sens')} empty="Recettes et dépenses" options={[['entree', 'Recettes'], ['sortie', 'Dépenses']]} />
            <Select value={filtres.mode} onChange={setF('mode')} empty="Tous les modes" options={opts('mode')} />
            <Select value={filtres.projet_id} onChange={setF('projet_id')} empty="Tous les projets" options={(projets || []).map((p) => [String(p.id), p.titre])} />
          </div>
          {data.operations.length === 0 ? <div className="card"><EmptyArt>Aucune opération sur cette période.</EmptyArt></div> : (
            <div className="card"><div className="table-wrap"><table className="t">
              <thead><tr><th>Date</th><th>Objet</th><th className="hide-mobile">Catégorie</th><th className="hide-mobile">Mode</th><th className="num">Montant</th><th /></tr></thead>
              <tbody>
                {data.operations.map((o) => (
                  <tr key={o.id} className={o.annule ? 'cancel' : ''}>
                    <td className="small">{date(o.date_op)}<div className="mono muted">{o.numero}</div></td>
                    <td>{o.libelle}<div className="small muted">{[o.tiers, o.projet].filter(Boolean).join(' · ')}{o.annule ? ` · Annulée : ${o.motif_annulation}` : ''}</div></td>
                    <td className="hide-mobile small">{label(o.sens === 'entree' ? 'cat_entree' : 'cat_sortie', o.categorie)}</td>
                    <td className="hide-mobile small">{label('mode', o.mode)}</td>
                    <td className="num strong" style={{ color: o.sens === 'entree' ? 'var(--green)' : 'var(--red)' }}>{o.sens === 'entree' ? '+' : '−'} {money(o.montant)}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {o.piece_id && <a className="icon-btn" title="Pièce justificative" href={`/api/documents/${o.piece_id}/fichier`} target="_blank" rel="noreferrer">📎</a>}
                      {w && !o.annule && <button className="icon-btn" title="Annuler" onClick={() => annuler(o)}>⊘</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div></div>
          )}
          <p className="small muted">Une opération ne se supprime pas : en cas d'erreur, on l'annule avec un motif et on la saisit à nouveau. Tout reste tracé.</p>
        </>
      )}
      {modal && <Operation sens={modal} projets={projets} partenaires={partenaires} onClose={() => setModal(null)} onSaved={() => { setModal(null); reload(); }} />}
    </>
  );
}
