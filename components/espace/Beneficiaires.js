import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { api, label, opts, date, exportCSV, today } from '../../lib/client';
import { useData, Loading, PageHead, Badge, EmptyArt, Modal, Field, Select, run, useForm } from '../ui';

export const VIDE = {
  nom_entreprise: '', porteur: '', sexe: '', tranche_age: '', telephone: '', email: '', secteur: 'autre', region: 'dakar', commune: '',
  forme_juridique: 'informel', ninea: '', rccm: '', etape: 'diagnostic', formalise: false, date_formalisation: '', emplois_depart: 0,
  emplois_actuels: 0, financement_obtenu: false, montant_financement: 0, conseiller_id: '', date_entree: today(), notes: '',
};

// Formulaire de la fiche (création et modification)
export function BeneficiaireForm({ initial, onClose, onSaved }) {
  const [f, set] = useForm({ ...VIDE, ...initial });
  const [busy, setBusy] = useState(false);
  const { data: conseillers } = useData(() => api('beneficiaires/conseillers'));
  async function save() {
    setBusy(true);
    try {
      const r = await run(() => api(initial?.id ? 'beneficiaires/' + initial.id : 'beneficiaires', { method: initial?.id ? 'PUT' : 'POST', body: f }), 'Fiche enregistrée');
      onSaved(r);
    } catch { setBusy(false); }
  }
  return (
    <Modal wide title={initial?.id ? 'Modifier la fiche' : 'Nouveau bénéficiaire'} onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Annuler</button><button className="btn primary" disabled={busy} onClick={save}>Enregistrer</button></>}>
      <div className="form-grid">
        <Field label="Entreprise, groupement ou projet *"><input value={f.nom_entreprise} onChange={(e) => set('nom_entreprise', e.target.value)} /></Field>
        <Field label="Porteur ou porteuse *"><input value={f.porteur} onChange={(e) => set('porteur', e.target.value)} /></Field>
        <Field label="Sexe"><Select value={f.sexe} onChange={(v) => set('sexe', v)} empty="—" options={opts('sexe')} /></Field>
        <Field label="Âge"><Select value={f.tranche_age} onChange={(v) => set('tranche_age', v)} empty="—" options={opts('tranche_age')} /></Field>
        <Field label="Téléphone"><input inputMode="tel" value={f.telephone || ''} onChange={(e) => set('telephone', e.target.value)} /></Field>
        <Field label="E-mail"><input type="email" value={f.email || ''} onChange={(e) => set('email', e.target.value)} /></Field>
        <Field label="Secteur"><Select value={f.secteur} onChange={(v) => set('secteur', v)} options={opts('secteur')} /></Field>
        <Field label="Région"><Select value={f.region} onChange={(v) => set('region', v)} empty="—" options={opts('region')} /></Field>
        <Field label="Commune ou quartier"><input value={f.commune || ''} onChange={(e) => set('commune', e.target.value)} /></Field>
        <Field label="Conseiller"><Select value={f.conseiller_id || ''} onChange={(v) => set('conseiller_id', v)} empty="Non affecté" options={(conseillers || []).map((c) => [String(c.id), c.name])} /></Field>
        <Field label="Étape du parcours"><Select value={f.etape} onChange={(v) => set('etape', v)} options={opts('etape')} /></Field>
        <Field label="Date d'entrée"><input type="date" value={f.date_entree || ''} onChange={(e) => set('date_entree', e.target.value)} /></Field>
        <Field label="Forme juridique"><Select value={f.forme_juridique} onChange={(v) => set('forme_juridique', v)} options={opts('forme')} /></Field>
        <Field label="Formalisée ?">
          <Select value={f.formalise ? '1' : ''} onChange={(v) => set('formalise', v === '1')} options={[['', 'Non, pas encore'], ['1', 'Oui, entreprise formalisée']]} />
        </Field>
        {f.formalise && <Field label="Date de formalisation"><input type="date" value={f.date_formalisation || ''} onChange={(e) => set('date_formalisation', e.target.value)} /></Field>}
        <Field label="NINEA"><input value={f.ninea || ''} onChange={(e) => set('ninea', e.target.value)} /></Field>
        <Field label="RCCM"><input value={f.rccm || ''} onChange={(e) => set('rccm', e.target.value)} /></Field>
        <Field label="Emplois à l'entrée"><input type="number" min="0" value={f.emplois_depart} onChange={(e) => set('emplois_depart', e.target.value)} /></Field>
        <Field label="Emplois aujourd'hui"><input type="number" min="0" value={f.emplois_actuels} onChange={(e) => set('emplois_actuels', e.target.value)} /></Field>
        <Field label="Financement obtenu ?"><Select value={f.financement_obtenu ? '1' : ''} onChange={(v) => set('financement_obtenu', v === '1')} options={[['', 'Non'], ['1', 'Oui']]} /></Field>
        {f.financement_obtenu && <Field label="Montant obtenu (FCFA)"><input type="number" min="0" value={f.montant_financement} onChange={(e) => set('montant_financement', e.target.value)} /></Field>}
        <Field label="Notes internes" full><textarea rows={3} value={f.notes || ''} onChange={(e) => set('notes', e.target.value)} /></Field>
      </div>
    </Modal>
  );
}

const TON_ETAPE = { diagnostic: 'gray', structuration: 'blue', renforcement: 'blue', outils: 'amber', croissance: 'green', autonome: 'green' };

export default function Beneficiaires({ ctx }) {
  const router = useRouter();
  const [filtres, setFiltres] = useState({ recherche: '', etape: '', secteur: '', region: '', statut: '' });
  const [rech, setRech] = useState('');
  const [nouveau, setNouveau] = useState(false);
  const { data, error } = useData(() => api('beneficiaires', { params: filtres }), [JSON.stringify(filtres)]);
  useEffect(() => { const t = setTimeout(() => setFiltres((f) => ({ ...f, recherche: rech })), 300); return () => clearTimeout(t); }, [rech]);
  useEffect(() => { if (router.query.nouveau) setNouveau(true); }, [router.query.nouveau]);
  const setF = (k) => (v) => setFiltres((f) => ({ ...f, [k]: v }));

  function exporter() {
    exportCSV('beneficiaires-suquali', [
      { l: 'Numéro', k: 'numero' }, { l: 'Entreprise', k: 'nom_entreprise' }, { l: 'Porteur', k: 'porteur' }, { l: 'Sexe', v: (r) => label('sexe', r.sexe) },
      { l: 'Âge', v: (r) => label('tranche_age', r.tranche_age) }, { l: 'Téléphone', k: 'telephone' }, { l: 'Secteur', v: (r) => label('secteur', r.secteur) },
      { l: 'Région', v: (r) => label('region', r.region) }, { l: 'Forme', v: (r) => label('forme', r.forme_juridique) }, { l: 'Étape', v: (r) => label('etape', r.etape) },
      { l: 'Formalisée', v: (r) => (r.formalise ? 'Oui' : 'Non') }, { l: 'Emplois', k: 'emplois_actuels' }, { l: 'Financement', v: (r) => (r.financement_obtenu ? 'Oui' : 'Non') },
      { l: 'Conseiller', k: 'conseiller' }, { l: 'Entrée', k: 'date_entree' }, { l: 'Dernier suivi', k: 'dernier_suivi' },
    ], data || []);
  }

  return (
    <>
      <PageHead title="Bénéficiaires" sub="Les entreprises et initiatives accompagnées">
        <button className="btn" onClick={exporter} disabled={!data?.length}>⬇ Exporter</button>
        {ctx.canWrite('beneficiaires') && <button className="btn primary" onClick={() => setNouveau(true)}>+ Nouveau</button>}
      </PageHead>
      <div className="toolbar" style={{ marginBottom: 14, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <input type="search" placeholder="Nom, porteur, téléphone, numéro…" value={rech} onChange={(e) => setRech(e.target.value)} style={{ flex: 1, minWidth: 200 }} />
        <Select value={filtres.etape} onChange={setF('etape')} empty="Toutes les étapes" options={opts('etape')} />
        <Select value={filtres.secteur} onChange={setF('secteur')} empty="Tous les secteurs" options={opts('secteur')} />
        <Select value={filtres.region} onChange={setF('region')} empty="Toutes les régions" options={opts('region')} />
        <Select value={filtres.statut} onChange={setF('statut')} empty="Actifs" options={[['formalise', 'Formalisés'], ['informel', 'Encore informels'], ['inactif', 'Sortis / inactifs']]} />
      </div>
      {!data ? <Loading error={error} /> : data.length === 0 ? (
        <div className="card"><EmptyArt action={ctx.canWrite('beneficiaires') && <button className="btn primary" onClick={() => setNouveau(true)}>Ajouter le premier</button>}>Aucun bénéficiaire ne correspond.</EmptyArt></div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="t">
              <thead><tr><th>Entreprise</th><th className="hide-mobile">Secteur</th><th>Étape</th><th className="hide-mobile">Statut</th><th className="hide-mobile">Conseiller</th><th className="hide-mobile">Dernier suivi</th></tr></thead>
              <tbody>
                {data.map((b) => (
                  <tr key={b.id} className="click" onClick={() => router.push('/espace/beneficiaires/' + b.id)}>
                    <td><b>{b.nom_entreprise}</b><div className="small muted">{b.porteur}{b.sexe === 'F' ? ' · 👩🏾' : ''}{['moins_25', '25_35'].includes(b.tranche_age) ? ' · jeune' : ''}</div></td>
                    <td className="hide-mobile">{label('secteur', b.secteur)}<div className="small muted">{label('region', b.region)}</div></td>
                    <td><Badge tone={TON_ETAPE[b.etape]}>{label('etape', b.etape)}</Badge></td>
                    <td className="hide-mobile">{b.formalise ? <Badge tone="green">{label('forme', b.forme_juridique)}</Badge> : <Badge tone="gray">Informel</Badge>}{b.vitrine_publiee ? ' 🌐' : ''}</td>
                    <td className="hide-mobile small">{b.conseiller || '—'}</td>
                    <td className="hide-mobile small">{b.dernier_suivi ? date(b.dernier_suivi) : <span className="muted">Aucun</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="small muted" style={{ padding: '10px 14px' }}>{data.length} fiche(s)</div>
        </div>
      )}
      {nouveau && <BeneficiaireForm onClose={() => setNouveau(false)} onSaved={(b) => router.push('/espace/beneficiaires/' + b.id)} />}
    </>
  );
}
